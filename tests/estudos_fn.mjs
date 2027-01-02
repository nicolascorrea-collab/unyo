// Função "estudos" com Gemini e banco simulados: formato, limites, cobrança e devolução. Node 22.6+.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
let used = 0, refunds = 0, handler, limit = null, logged = true
globalThis.__cc = () => ({ auth: { getUser: async () => ({ data: { user: logged ? { id: 'u' } : null } }) }, rpc: async n => { if (n === 'use_ai') { if (limit) return { error: { code: limit } }; used++; return { data: 10 } } refunds++; return {} } })
globalThis.Deno = { env: { get: k => k === 'GEMINI_MODEL' ? undefined : 'x' }, serve: h => handler = h }
const src = 'const createClient=globalThis.__cc;' + readFileSync(new URL('../supabase/functions/estudos/index.ts', import.meta.url), 'utf8').replace(/^import .*$/gm, '') + '\nglobalThis.T={tidy}'
const file = join(mkdtempSync(join(tmpdir(), 'fn-')), 'f.mjs'); writeFileSync(file, stripTypeScriptTypes(src)); await import(file); console.error = () => {}
const { tidy } = T, q = (c, o = ['a', 'b', 'c', 'd']) => ({ pergunta: 'P', alternativas: o, correta: c, explicacao: 'e' }), one = (c, o) => tidy('questoes', { questoes: [q(c, o)] }, 5).questoes[0]
for (const bad of [null, '', true, 'B', 4, -1, undefined]) assert.equal(one(bad), undefined, 'correta ' + bad)
assert.equal(one('2').right, 2); assert.equal(one(0, ['a', 'a', 'b', 'c']), undefined)
assert.deepEqual(one(0, ['A) um', 'B) dois', 'C) três', 'D) quatro']).options, ['um', 'dois', 'três', 'quatro']); assert.equal(one(0, ['E. coli é bactéria', 'x', 'y', 'z']).options[0], 'E. coli é bactéria')
assert.deepEqual(tidy('horario', { aulas: [{ materia: 'A', dia: null, inicio: '08:00' }, { materia: 'B', dia: 1, inicio: '08:00:00' }, { materia: 'C', dia: 2, inicio: '8h30min' }] }, 1).aulas.map(a => [a.s, a.from]), [['B', '08:00'], ['C', '08:30']])
assert.equal(tidy('edital', { data: '2027-02-31', assuntos: [{ nome: 'a' }, { nome: 'A' }] }, 1).data, ''); assert.deepEqual(tidy('redacao', { competencias: [{ nota: 170 }, { nota: 999 }, { nota: -5 }, {}, { nota: 50 }] }, 1).five.map(x => x.v), [160, 200, 0, 0, 40])
const ok = o => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof o === 'string' ? o : JSON.stringify(o) }] } }] }))
const call = async (body, f = ok({})) => { used = refunds = 0; globalThis.fetch = f; const r = await handler(new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) })); return [r.status, used, refunds, await r.json()] }
const card = { titulo: 'T', cartoes: [{ pergunta: 'p', resposta: 'r' }], questoes: [] }
assert.deepEqual((await call({ mode: 'material', text: 'oi' }, ok(card))).slice(0, 3), [200, 1, 0])
assert.deepEqual((await call({ mode: 'material', images: ['AAAA'] }, ok({ titulo: '', cartoes: [], questoes: [], aviso: 'ilegível' }))).slice(0, 3), [200, 1, 1], 'só aviso não gasta')
for (const bad of ['nada', 'null', '{}']) assert.deepEqual((await call({ mode: 'material', text: 'oi' }, ok(bad))).slice(0, 3), [502, 1, 1])
assert.deepEqual((await call({ mode: 'material', text: 'oi' }, async () => new Response('{}', { status: 429 }))).slice(0, 3), [503, 1, 1])
for (const body of ['[]', 'null', '{', { mode: 'toString', text: 'a' }, { mode: 'material' }, { mode: 'redacao', topic: 'só tema' }, { mode: 'perguntar', topic: 'x' }, { mode: 'duvida', images: ['<svg>'] }]) { const r = await call(body); assert.equal(r[0], 400, JSON.stringify(body)); assert.equal(r[1], 0) }
assert.equal((await call({ mode: 'duvida', images: ['A'.repeat(4_300_000)] }))[0], 413); limit = '54000'; assert.equal((await call({ mode: 'material', text: 'oi' }))[0], 429); limit = null; logged = false; assert.equal((await call({ mode: 'material', text: 'oi' }))[0], 401)
console.log('OK · função estudos')
