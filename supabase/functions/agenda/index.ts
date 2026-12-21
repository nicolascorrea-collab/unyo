// Agenda da Unyo para o calendário do celular (iPhone, Google Agenda, Outlook).
// A pessoa assina um link secreto; o calendário busca este arquivo .ics de tempos em tempos.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const NAMES = ["Vivi", "Nico", "Lume", "Zuri", "Pipa", "Sol", "Juno"];

// Texto seguro para o formato iCalendar.
const txt = (s: unknown) => String(s ?? "").replace(/[\\;,]/g, (m) => "\\" + m).replace(/\r?\n/g, "\\n").slice(0, 600);
// Linhas com mais de 75 caracteres são dobradas, como o formato pede.
const fold = (line: string) => line.match(/.{1,73}/gu)?.join("\r\n ") ?? line;
const ymd = (d: string) => d.replaceAll("-", "");
const next = (d: string) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
async function uid(s: string) {
  const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24) + "@unyo";
}

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f]{48}$/.test(token)) return new Response("Link inválido", { status: 404 });
  const { data, error } = await admin.rpc("cal_feed", { p_token: token });
  if (error || !data) return new Response("Link inválido", { status: 404 });

  const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const from = new Date(now.getTime() - 60 * 864e5).toISOString().slice(0, 10);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Unyo//Agenda//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Unyo", "X-WR-TIMEZONE:America/Sao_Paulo", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  const tasks = (Array.isArray(data.tasks) ? data.tasks : [])
    .filter((t: any) => /^\d{4}-\d{2}-\d{2}$/.test(t?.date ?? "") && t.date >= from && t?.name)
    .slice(-500);
  for (const t of tasks) {
    const who = NAMES[t.agent ?? 2] ?? "Unyo";
    lines.push("BEGIN:VEVENT", "UID:" + await uid(t.date + "|" + t.name + "|" + (t.created ?? "")), "DTSTAMP:" + stamp,
      "SUMMARY:" + txt((t.done ? "✓ " : "") + (t.prio ? "❗ " : "") + t.name), "DESCRIPTION:" + txt((t.notes ? t.notes + "\n\n" : "") + (Array.isArray(t.subs) && t.subs.length ? t.subs.map((x: any) => (x.done ? "☑ " : "☐ ") + x.t).join("\n") + "\n\n" : "") + who + " · Unyo" + (t.done ? " · concluída" : "")));
    if (t.place) lines.push("LOCATION:" + txt(t.place));
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time ?? "")) {
      const start = ymd(t.date) + "T" + t.time.replace(":", "") + "00";
      const [h, m] = t.time.split(":").map(Number), end = new Date(Date.UTC(2000, 0, 1, h, m + 30));
      const endDay = end.getUTCDate() > 1 ? ymd(next(t.date)) : ymd(t.date);
      lines.push("DTSTART;TZID=America/Sao_Paulo:" + start, "DTEND;TZID=America/Sao_Paulo:" + endDay + "T" + end.toISOString().slice(11, 16).replace(":", "") + "00",
        ...(t.remind === "off" ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(t.name), "TRIGGER:-PT" + (Number.isInteger(t.remind) ? Math.min(t.remind, 10080) : 10) + "M", "END:VALARM"]));
    } else {
      lines.push("DTSTART;VALUE=DATE:" + ymd(t.date), "DTEND;VALUE=DATE:" + ymd(next(t.date)), "TRANSP:TRANSPARENT");
    }
    lines.push("END:VEVENT");
  }
  // Hábitos com horário viram eventos que se repetem nos dias escolhidos.
  const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const first = now.toISOString().slice(0, 10);
  for (const h of (Array.isArray(data.habits) ? data.habits : []).slice(0, 60)) {
    if (!h?.name || !/^([01]\d|2[0-3]):[0-5]\d$/.test(h.time ?? "")) continue;
    const freq = Array.isArray(h.freq) && h.freq.length ? h.freq.filter((d: number) => d >= 0 && d <= 6) : [0, 1, 2, 3, 4, 5, 6];
    const [hh, mm] = h.time.split(":").map(Number), end = new Date(Date.UTC(2000, 0, 1, hh, mm + 30));
    const endTime = end.getUTCDate() > 1 ? "235900" : end.toISOString().slice(11, 16).replace(":", "") + "00";
    const who = NAMES[h.agent ?? 0] ?? "Unyo";
    // O primeiro dia precisa ser um dos dias escolhidos, senão alguns calendários mostram um evento a mais.
    let start = first;
    for (let k = 0; k < 7 && !freq.includes(new Date(start + "T12:00:00Z").getUTCDay()); k++) start = next(start);
    lines.push("BEGIN:VEVENT", "UID:" + await uid("habit|" + h.name), "DTSTAMP:" + stamp, "SUMMARY:" + txt(h.name),
      "DESCRIPTION:" + txt((h.target ? "Meta: " + h.target + " " + (h.unit ?? "") + "\n" : "") + (h.notes ? h.notes + "\n\n" : "") + "Hábito · " + who + " · Unyo"),
      "DTSTART;TZID=America/Sao_Paulo:" + ymd(start) + "T" + h.time.replace(":", "") + "00",
      "DTEND;TZID=America/Sao_Paulo:" + ymd(start) + "T" + endTime,
      "RRULE:FREQ=WEEKLY;BYDAY=" + freq.map((d: number) => DAYS[d]).join(","),
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(h.name), "TRIGGER:-PT5M", "END:VALARM", "END:VEVENT");
  }
  // Family e Business: tarefas que estão com você e compromissos da família (aniversários repetem todo ano).
  for (const g of (Array.isArray(data.groups) ? data.groups : []).slice(0, 4)) {
    const label = g.kind === "family" ? "Family" : "Business";
    for (const t of (Array.isArray(g.tasks) ? g.tasks : []).slice(-200)) {
      if (!t?.name || !/^\d{4}-\d{2}-\d{2}$/.test(t.date ?? "") || t.date < from) continue;
      lines.push("BEGIN:VEVENT", "UID:" + await uid("grp|" + (t.id ?? t.name) + "|" + t.date), "DTSTAMP:" + stamp,
        "SUMMARY:" + txt((t.done ? "✓ " : "") + t.name), "DESCRIPTION:" + txt((t.notes ? t.notes + "\n\n" : "") + label + " · " + (g.name ?? "") + " · Unyo"));
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time ?? "")) {
        const [h, m] = t.time.split(":").map(Number), end = new Date(Date.UTC(2000, 0, 1, h, m + 30));
        const endDay = end.getUTCDate() > 1 ? ymd(next(t.date)) : ymd(t.date);
        lines.push("DTSTART;TZID=America/Sao_Paulo:" + ymd(t.date) + "T" + t.time.replace(":", "") + "00", "DTEND;TZID=America/Sao_Paulo:" + endDay + "T" + end.toISOString().slice(11, 16).replace(":", "") + "00");
      } else lines.push("DTSTART;VALUE=DATE:" + ymd(t.date), "DTEND;VALUE=DATE:" + ymd(next(t.date)), "TRANSP:TRANSPARENT");
      lines.push("END:VEVENT");
    }
    for (const e of (Array.isArray(g.events) ? g.events : []).slice(0, 200)) {
      if (!e?.name || !/^\d{4}-\d{2}-\d{2}$/.test(e.date ?? "") || (!e.yearly && e.date < from)) continue;
      lines.push("BEGIN:VEVENT", "UID:" + await uid("fam|" + (e.id ?? e.name)), "DTSTAMP:" + stamp, "SUMMARY:" + txt(e.name),
        "DESCRIPTION:" + txt(label + " · " + (g.name ?? "") + " · Unyo"));
      if (e.yearly) lines.push("RRULE:FREQ=YEARLY");
      if (e.place) lines.push("LOCATION:" + txt(e.place));
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time ?? "")) {
        const [h, m] = e.time.split(":").map(Number), end = new Date(Date.UTC(2000, 0, 1, h, m + 60));
        const endDay = end.getUTCDate() > 1 ? ymd(next(e.date)) : ymd(e.date);
        lines.push("DTSTART;TZID=America/Sao_Paulo:" + ymd(e.date) + "T" + e.time.replace(":", "") + "00", "DTEND;TZID=America/Sao_Paulo:" + endDay + "T" + end.toISOString().slice(11, 16).replace(":", "") + "00",
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(e.name), "TRIGGER:-PT30M", "END:VALARM");
      } else lines.push("DTSTART;VALUE=DATE:" + ymd(e.date), "DTEND;VALUE=DATE:" + ymd(next(e.date)), "TRANSP:TRANSPARENT");
      lines.push("END:VEVENT");
    }
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300", "Content-Disposition": 'inline; filename="unyo.ics"' },
  });
});
