// Lembretes da Unyo por notificação (Web Push). O app inscreve o aparelho; o agendador do banco chama "tick"
// a cada 5 minutos e avisa as tarefas de hoje com horário próximo, a água e o "Como foi seu dia". As chaves VAPID nascem e ficam no próprio banco.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const ORIGINS = ["https://nicolascorrea-collab.github.io", "http://localhost:3000", "http://localhost:3010"];
const NAMES = ["Vivi", "Nico", "Lume", "Zuri", "Pipa", "Sol", "Juno"];
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

// Um aviso por horário e por dono: o meu remédio não apaga o de quem eu cuido, e a insistência substitui o primeiro.
const careTag = (key: string) => key.startsWith("remedio ") ? key.split(" ").slice(0, 3).join("-") + (key.endsWith(" c") ? "-c" : "") : key.split(" ")[0];

async function vapid() {
  const fresh = webpush.generateVAPIDKeys();
  const { data, error } = await admin.rpc("push_secret", { p_name: "vapid", p_default: JSON.stringify(fresh) });
  if (error || !data) throw new Error("vapid");
  const keys = JSON.parse(data);
  webpush.setVapidDetails("https://nicolascorrea-collab.github.io/unyo/", keys.publicKey, keys.privateKey);
  return keys.publicKey as string;
}

async function deliver(sub: { endpoint: string; p256dh: string; auth: string }, payload: unknown) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 900 });
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    // Aparelho que desinstalou ou recusou: sai da lista.
    if (code === 404 || code === 410) await admin.rpc("push_unsubscribe", { p_user: null, p_endpoint: sub.endpoint });
    else console.error("push", code, String((e as Error).message).slice(0, 200));
    return false;
  }
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return out(405, { error: "method" });
  // deno-lint-ignore no-explicit-any
  let body: any;
  try { body = await req.json(); } catch { return out(400, { error: "json" }); }

  // Agendador do banco: confere o segredo que o próprio banco gerou.
  if (body.action === "tick") {
    const { data: secret } = await admin.rpc("push_secret", { p_name: "cron" });
    if (!secret || req.headers.get("x-cron-secret") !== secret) return out(401, { error: "cron" });
    await vapid();
    const { data: due, error } = await admin.rpc("push_due", { p_minutes: 5 });
    if (error) return out(500, { error: "due" });
    // Busca apenas as preferências, em lotes. Sem preferências, mantém os avisos existentes.
    const prefs = new Map<string, Record<string, boolean>>();
    async function loadPrefs(rows: {user_id:string}[] | null) {
      const ids = [...new Set((rows ?? []).map(r => r.user_id))].filter(id => !prefs.has(id));
      for (let i = 0; i < ids.length; i += 80) {
        const batch = ids.slice(i, i + 80);
        const { data, error } = await admin.from("states").select("user_id,settings:payload->inbox->prefs").in("user_id", batch);
        if (error) { console.error("push prefs", error.code); continue; }
        for (const row of data ?? []) prefs.set(row.user_id, row.settings ?? {});
      }
    }
    let sent = 0;
    await loadPrefs(due);
    for (const d of due ?? []) {
      if (!prefs.has(d.user_id) || prefs.get(d.user_id)?.task === false) continue;
      const ok = await deliver(d, { title: NAMES[d.agent] ?? "Juno", body: d.hhmm + " · " + d.name, tag: d.key, url: "./#rotina" });
      if (ok) sent++;
      await admin.rpc("push_mark", { p_user: d.user_id, p_key: d.key });
    }
    // Água e "Como foi seu dia", conforme o que a pessoa ligou no tour da Vivi.
    const { data: care } = await admin.rpc("push_care", { p_minutes: 5 });
    await loadPrefs(care);
    for (const d of care ?? []) {
      if (!prefs.has(d.user_id) || prefs.get(d.user_id)?.health === false) continue;
      if (await deliver(d, { title: "Vivi", body: d.name, tag: careTag(d.key), url: d.key.startsWith("remedio") ? "./#saude/1" : "./#saude" })) sent++;
      await admin.rpc("push_mark", { p_user: d.user_id, p_key: d.key });
    }
    // Hábitos com horário, nos dias da semana escolhidos.
    const { data: hab } = await admin.rpc("push_habits", { p_minutes: 5 });
    await loadPrefs(hab);
    for (const d of hab ?? []) {
      if (!prefs.has(d.user_id) || prefs.get(d.user_id)?.habit === false) continue;
      if (await deliver(d, { title: NAMES[d.agent] ?? "Vivi", body: d.hhmm + " · " + d.name, tag: d.key, url: "./#rotina" })) sent++;
      await admin.rpc("push_mark", { p_user: d.user_id, p_key: d.key });
    }
    // Um resumo das contas de ontem em atraso, de hoje e de daqui a três dias.
    // A tela bloqueada nunca recebe descrições de compras, nomes nem valores.
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const local = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const date = [local.year, local.month, local.day].join("-");
    if (local.hour === "09") {
      const { data: accounts, error: errorFinance } = await admin.rpc("unyo_finance_due", { p_day: date });
      if (errorFinance) console.error("unyo_finance_due", errorFinance.code);
      await loadPrefs(accounts);
      for (const account of accounts ?? []) {
        if (!prefs.has(account.user_id) || prefs.get(account.user_id)?.finance === false) continue;
        const { data: subs, error: subError } = await admin.rpc("push_subs_of", { p_user: account.user_id });
        if (subError) continue;
        const stages = [account.overdue && "em atraso", account.today && "hoje", account.upcoming && "em 3 dias"].filter(Boolean);
        const summary = (account.card ? "Fatura e vencimentos" : "Vencimentos") + " · " + stages.join(" · ");
        let delivered = false;
        for (const sub of subs ?? []) {
          if (await deliver(sub, { title: "Nico", body: summary, tag: "nico-" + date, url: "./#financas/2" })) { delivered = true; sent++; }
        }
        if (delivered || !subs?.length) {
          const marked = await admin.from("unyo_finance_notified").upsert({ user_id: account.user_id, sent_on: date });
          if (marked.error) console.error("unyo_finance_notified", marked.error.code);
        }
      }
    }
    return out(200, { sent });
  }

  // Pedidos do app: só membros logados.
  const auth = req.headers.get("Authorization") ?? "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: who } = await db.auth.getUser();
  if (!who?.user) return out(401, { error: "login" });
  const { data: member } = await db.from("members").select("user_id").eq("user_id", who.user.id).maybeSingle();
  if (!member) return out(403, { error: "convite" });
  const uid = who.user.id;

  if (body.action === "key") return out(200, { key: await vapid() });
  if (body.action === "subscribe") {
    const s = body.subscription;
    if (!s?.endpoint?.startsWith("https://") || !s.keys?.p256dh || !s.keys?.auth || s.endpoint.length > 1000) return out(400, { error: "inscricao" });
    const { error } = await admin.rpc("push_subscribe", { p_user: uid, p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
    return error ? out(500, { error: "salvar" }) : out(200, { ok: true });
  }
  if (body.action === "unsubscribe") {
    await admin.rpc("push_unsubscribe", { p_user: uid, p_endpoint: String(body.endpoint ?? "") });
    return out(200, { ok: true });
  }
  if (body.action === "test") {
    await vapid();
    const { data: subs } = await admin.rpc("push_subs_of", { p_user: uid });
    let sent = 0;
    for (const s of subs ?? []) if (await deliver(s, { title: "Juno", body: "Lembretes ligados! Eu aviso quando uma tarefa com horário estiver chegando.", tag: "teste", url: "./" })) sent++;
    return out(200, { sent });
  }
  // Avisos do Family e do Business: só para pessoas do mesmo grupo, com limite por hora.
  if (body.action === "group") {
    const kind = body.kind === "business" ? "business" : "family";
    const { data: peers } = await db.rpc("group_peers", { p_kind: kind });
    const allowed = new Set((peers ?? []).map((p: unknown) => String(typeof p === "string" ? p : (p as { group_peers?: string }).group_peers)));
    const to = (Array.isArray(body.to) ? body.to : []).map(String).filter((id: string) => allowed.has(id)).slice(0, 20);
    const text = String(body.text ?? "").replace(/\s+/g, " ").trim().slice(0, 140);
    if (!to.length || !text) return out(200, { sent: 0 });
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("group_push_log").select("*", { count: "exact", head: true }).eq("user_id", uid).gte("at", since);
    if ((count ?? 0) >= 60) return out(429, { error: "limite" });
    await admin.from("group_push_log").insert({ user_id: uid });
    await vapid();
    let sent = 0;
    for (const id of to) {
      const { data: subs } = await admin.rpc("push_subs_of", { p_user: id });
      for (const s of subs ?? []) if (await deliver(s, { title: kind === "family" ? "Family" : "Business", body: text, tag: "grupo-" + kind + "-" + String(body.tag ?? "").slice(0, 40), url: "./" })) sent++;
    }
    return out(200, { sent });
  }
  return out(400, { error: "acao" });
});
