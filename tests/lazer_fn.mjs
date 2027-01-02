// Função "lazer" com Gemini, banco e previsão simulados. Node 22.6+.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
let used = 0, refunds = 0, handler, member = true, key = 'x'
globalThis.__cc = () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u' } } }) }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: member ? { user_id: 'u' } : null }) }) }) }), rpc: async n => { if (n === 'use_ai') { used++; return { data: 10 } } refunds++; return {} } })
globalThis.Deno = { env: { get: k => k === 'GEMINI_MODEL' ? undefined : k === 'GEMINI_API_KEY' ? key : 'x' }, serve: h => handler = h }
const src = 'const createClient=globalThis.__cc;' + readFileSync(new URL('../supabase/functions/lazer/index.ts', import.meta.url), 'utf8').replace(/^import .*$/gm, '') + '\nglobalThis.T={tidy,weather}'
const file = join(mkdtempSync(join(tmpdir(), 'fn-')), 'f.mjs'); writeFileSync(file, stripTypeScriptTypes(src)); await import(file); console.error = () => {}
const { tidy, weather } = T, ok = o => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof o === 'string' ? o : JSON.stringify(o) }] } }] }))
const call = async (body, f = ok({})) => { used = refunds = 0; globalThis.fetch = f; const r = await handler(new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) })); return [r.status, used, refunds, await r.json()] }
// Conta: centavos, diferença visível e nada inventado
const c = tidy('conta', { itens: [{ nome: 'Pizza', qtd: 1, valor: 62.9 }, { nome: 'Suco', qtd: 2, valor: 18 }, { nome: '', valor: 9 }, { nome: 'Ruim', valor: -3 }], servico: 8.09, desconto: 0, total: 89 }, 1); assert.deepEqual([c.items.length, c.items[0].v, c.service, c.total, c.diff], [2, 6290, 809, 8900, 1]); assert.equal(tidy('conta', { itens: [{ nome: 'a', valor: 10 }], total: null }, 1).total, 1000)
// Roteiro: ordena por hora, corta dias a mais e horas impossíveis
const r = tidy('roteiro', { dias: [{ tema: 'A', paradas: [{ nome: 'b', hora: '14h', minutos: 60, custo: 10.5 }, { nome: 'a', hora: '9:00', minutos: 9999 }, { nome: 'x', hora: '25:00' }] }, { tema: 'B', paradas: [] }, { tema: 'C', paradas: [{ nome: 'c', hora: '10:00' }] }, { tema: 'D', paradas: [{ nome: 'd', hora: '10:00' }] }] }, 2); assert.deepEqual(r.dias.map(d => d.stops.map(s => s.t + s.h + s.min)), [['a09:0060', 'b14:0060'], ['c10:0060']]); assert.equal(r.dias[0].stops[1].cost, 1050)
assert.equal(tidy('reserva', { itens: [{ tipo: 'passagem', nome: 'Voo', codigo: 'AB<1>2', data: '2027-02-30' }] }, 1).itens[0].code, 'AB12'); assert.equal(tidy('reserva', { itens: [{ nome: 'Voo', data: '2027-02-30' }] }, 1).itens[0].date, ''); assert.equal(tidy('ideias', { ideias: [{ titulo: 't', passos: ['a'], tipo: 'X', fora: 'sim', custo: null }] }, 1).ideias[0].out, false)
// Previsão: partes do dia no fuso da pessoa, máximo e chuva
const hours = Array.from({ length: 48 }, (_, i) => ({ time: new Date(Date.UTC(2027, 0, 2, 3 + i)).toISOString(), data: { instant: { details: { air_temperature: 20 + i % 24 / 2 } }, next_1_hours: { summary: { symbol_code: i % 24 === 20 ? 'heavyrainandthunder' : 'clearsky_day' }, details: { precipitation_amount: i % 24 === 20 ? 4 : 0 } } } }))
const w = weather(hours, 'America/Sao_Paulo'); assert.equal(w[0].date, '2027-01-02'); assert.deepEqual([w[0].min, w[0].max, w[0].mm], [20, 32, 4]); assert.deepEqual([w[0].parts.n.wet, w[0].parts.n.storm, w[0].parts.m.wet, w[0].parts.m.sun], [true, true, false, true]); assert.equal(weather(hours, 'Nada/Errado').length > 0, true)
let hits = 0; const met = async (u, o) => { hits++; assert.ok(/^Unyo\//.test(o.headers['User-Agent'])); assert.ok(/lat=-23\.55&lon=-46\.63$/.test(String(u))); return new Response(JSON.stringify({ properties: { timeseries: hours } })) }
const first = await call({ mode: 'tempo', lat: -23.5505, lon: -46.6333, zone: 'America/Sao_Paulo' }, met); assert.deepEqual(first.slice(0, 3), [200, 0, 0]); await call({ mode: 'tempo', lat: -23.5505, lon: -46.6333, zone: 'America/Sao_Paulo' }, met); assert.equal(hits, 1, 'guarda por 3 horas')
for (const bad of [{ lat: 91, lon: 0 }, { lat: 'x', lon: 1 }, {}]) assert.equal((await call({ mode: 'tempo', ...bad }, met))[0], 400); assert.equal((await call({ mode: 'tempo', lat: 1, lon: 1 }, async () => new Response('', { status: 403 })))[0], 502)
const city = await call({ mode: 'cidade', topic: 'Niterói' }, async () => new Response(JSON.stringify([{ name: 'Niterói', display_name: 'Niterói, Região Geográfica Imediata, Rio de Janeiro, Brasil', lat: '-22.8832', lon: '-43.1034' }]))); assert.deepEqual(city[3].cidades[0], { name: 'Niterói', where: 'Rio de Janeiro, Brasil', lat: -22.88, lon: -43.1 }); member = false; assert.equal((await call({ mode: 'cidade', topic: 'Rio' }))[0], 403); member = true
// Cobrança e entradas
assert.deepEqual((await call({ mode: 'mesa', topic: 'Casal' }, ok({ cartas: [{ texto: 'a' }, { texto: 'b' }, { texto: 'c' }] }))).slice(0, 3), [200, 1, 0]); assert.deepEqual((await call({ mode: 'conta', images: ['AAAA'] }, ok({ itens: [], total: 0, aviso: 'não é conta' }))).slice(0, 3), [200, 1, 1]); assert.deepEqual((await call({ mode: 'lista', text: 'oi' }, ok('nada'))).slice(0, 3), [502, 1, 1])
for (const body of ['[]', 'null', { mode: 'constructor' }, { mode: 'conta', text: 'x' }, { mode: 'roteiro' }, { mode: 'ideias', topic: 'x' }, { mode: 'lista' }, { mode: 'retro' }]) { const r = await call(body); assert.equal(r[0], 400, JSON.stringify(body)); assert.equal(r[1], 0) }
key = ''; assert.equal((await call({ mode: 'mesa', topic: 'a' }))[0], 503)
console.log('OK · função lazer')
