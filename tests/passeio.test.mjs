// Contas do Lazer: divisão, acertos, Pix, folgas, amigo secreto e escolha. node tests/passeio.test.mjs
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const file = join(mkdtempSync(join(tmpdir(), 'passeio-')), 'p.cjs'); writeFileSync(file, readFileSync(new URL('../public/app/passeio.js', import.meta.url)))
const P = createRequire(import.meta.url)(file), sum = a => a.reduce((x, y) => x + y, 0)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Divisão fecha sempre, com qualquer peso
assert.deepEqual(P.share(100, [1, 1, 1]), [34, 33, 33]); assert.deepEqual(P.share(1000, [50, 30, 20]), [500, 300, 200]); assert.deepEqual(P.share(5, [0, 1, 1]), [0, 3, 2]); assert.deepEqual(P.share(100, [0, 0]), [0, 0])
for (let k = 0; k < 400; k++) { const n = 1 + Math.floor(rnd() * 12), w = Array.from({ length: n }, () => Math.floor(rnd() * 5)), t = Math.floor(rnd() * 1e6); if (!sum(w)) continue; const s = P.share(t, w); assert.equal(sum(s), t); assert.ok(s.every((v, i) => w[i] ? v >= 0 : v === 0)) }
// Por item, com 10% e desconto na mesma proporção
assert.deepEqual(P.byItems([{ v: 6000, who: [0] }, { v: 4000, who: [1, 2] }], 11000, 3), [6600, 2200, 2200]); assert.deepEqual(P.byItems([{ v: 3000, who: [] }], 3300, 3), [1100, 1100, 1100]); assert.equal(sum(P.byItems([{ v: 3333, who: [0, 1] }, { v: 1, who: [2] }], 3500, 3)), 3500)
// Acertos: zera todo mundo com no máximo n-1 transferências; dado antigo continua igual
for (let k = 0; k < 300; k++) { const n = 2 + Math.floor(rnd() * 8), rec = Array.from({ length: 6 }, () => ({ amount: 1 + Math.floor(rnd() * 50000), from: Math.floor(rnd() * n) })); const r = P.settle(n, rec), b = r.balances.slice(); assert.equal(sum(b), 0); for (const m of r.moves) { assert.ok(m.amount > 0 && m.from !== m.to); b[m.from] += m.amount; b[m.to] -= m.amount } assert.ok(b.every(v => v === 0)); assert.ok(r.moves.length <= n - 1) }
assert.deepEqual(P.settle(3, [{ amount: 10000, from: 0, participants: [1, 2] }]).balances, [10000, -5000, -5000]); assert.deepEqual(P.settle(2, [{ amount: 1000, from: 0, parts: [300, 700] }, { amount: 700, from: 1, to: 0 }]).moves, [])
// Pix: exemplo do manual do Banco Central confere pelo CRC; chaves reconhecidas e inválidas recusadas
assert.equal(P.crc('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304'), '1D3D')
const code = P.pix({ key: '123e4567-e12b-12d1-a456-426655440000', name: 'José da Conceição', city: 'São Paulo', cents: 20834, text: 'Paraty: sua parte' })
assert.ok(code.includes('5406208.34') && code.includes('5917Jose da Conceicao') && code.includes('6009Sao Paulo') && code.slice(-4) === P.crc(code.slice(0, -4)))
{ let i = 0, ok = true; while (i < code.length) { const n = +code.slice(i + 2, i + 4); if (!(n > 0)) { ok = false; break } i += 4 + n } assert.ok(ok && i === code.length, 'campos do código') }
for (const [k, v] of [['ana@x.com', 'E-mail'], ['(11) 98765-4321', 'Celular'], ['+5511987654321', 'Celular'], ['529.982.247-25', 'CPF'], ['11.222.333/0001-81', 'CNPJ']]) assert.equal(P.pixKey(k)?.kind, v, k)
for (const k of ['', 'abc', '111.111.111-11', '123', '529.982.247-26', 'a@b']) assert.equal(P.pixKey(k), null, k); assert.equal(P.pixKey('52998224725', 'celular').key, '+5552998224725'); assert.equal(P.pixKey('52998224725', 'cpf').key, '52998224725'); assert.equal(P.pixKey('52998224725'), null, 'ambíguo pede o tipo'); assert.equal(P.pix({ key: 'x', cents: 100 }), ''); assert.ok(P.pix({ key: 'a'.repeat(60) + '@b.com.br', name: 'A', city: 'B', cents: 1, text: 'z'.repeat(90) }).length)
// Folgas de 2027
assert.equal(P.easter(2027), '2027-03-28'); assert.equal(P.easter(2026), '2026-04-05'); const h = Object.fromEntries(P.holidays(2027).map(x => [x.name, x.date])); assert.equal(h.Carnaval, '2027-02-09'); assert.equal(h['Corpus Christi'], '2027-05-27'); assert.equal(h['Sexta-feira Santa'], '2027-03-26')
const b = P.breaks('2027-01-02', 20).filter(x => x.from < '2028'), get = n => b.find(x => x.name === n); assert.deepEqual([get('Carnaval').from, get('Carnaval').to, get('Carnaval').bridge.length], ['2027-02-06', '2027-02-09', 0]); assert.deepEqual([get('Sexta-feira Santa').from, get('Sexta-feira Santa').to], ['2027-03-26', '2027-03-28'])
assert.deepEqual([get('Independência').from, get('Independência').bridge], ['2027-09-04', ['2027-09-06']]); assert.deepEqual(get('Tiradentes').bridge, ['2027-04-22', '2027-04-23']); assert.ok(!get('Dia do Trabalho'), 'sábado não vira folga'); assert.ok(b.every(x => x.total === P.days(x.from, x.to) + 1 && x.from >= '2027-01-02'))
// Amigo secreto
for (let k = 0; k < 200; k++) { const n = 3 + Math.floor(rnd() * 15), t = P.draw(Array(n).fill('x'), [[0, 1]], rnd); if (n > 3) { assert.equal(new Set(t).size, n); assert.ok(t.every((v, i) => v !== i) && t[0] !== 1 && t[1] !== 0) } } assert.equal(P.draw(['a', 'b'], []), null); assert.equal(P.draw(['a', 'b', 'c'], [[0, 1], [0, 2]]), null)
// Mala e escolha
const bag = P.packing({ nights: 3, kind: 'praia', min: 22, max: 31, rain: true, kids: true }).flatMap(x => x.items).join('|'); assert.ok(/Camisetas · 4/.test(bag) && /banho/.test(bag) && /Guarda-chuva/.test(bag) && /crianças/.test(bag) && !/Casaco quente/.test(bag))
const ideas = [{ id: 0, tag: 'A', min: 60, cost: 0, out: 1, who: '12' }, { id: 1, tag: 'B', min: 30, cost: 3000, out: 0, who: '3' }, { id: 2, tag: 'B', min: 120, cost: 0, out: 0, who: '123' }]
assert.deepEqual(P.rank(ideas, { minutes: 60 }).map(x => x.id).sort(), [0, 1]); assert.equal(P.rank(ideas, { wet: true })[0].id !== 0, true); assert.deepEqual(P.rank(ideas, { who: '3', cents: 0 }).map(x => x.id), [2]); assert.equal(P.rank(ideas, { likes: ['B'] })[0].tag, 'B'); assert.equal(P.rank(ideas, { place: 'fora' }).length, 1)
console.log('OK · contas do Lazer')

{
  const names = P.partsOf({ amount: 10000, parts: [3333, 6667, 0] }, 4); assert.deepEqual(names, [3333, 6667, 0, 0])
  const many = P.byItems(Array.from({ length: 14 }, (_, i) => ({ v: 1000 + i * 37, who: [] })), 14000 + 37 * 91, 3); assert.ok(Math.max(...many) - Math.min(...many) <= 1)
  const ideas = [{ tag: 'a', min: 10, cost: 0, when: 'mt' }, { tag: 'b', min: 10, cost: 0, when: 'n' }]; assert.equal(P.rank(ideas, { hour: 0 })[0].tag, 'b')
  assert.equal(P.pixKey('joão@x.com', 'email'), null); assert.equal(P.pixKey('021 98765-4321', 'celular').key, '+5521987654321')
  assert.equal(P.pixKey('12.ABC.345/01DE-35', 'cnpj')?.key, '12ABC34501DE35'); assert.equal(P.pixKey('12.ABC.345/01DE-36', 'cnpj'), null); assert.equal(P.pixKey('11.222.333/0001-81', 'cnpj').key, '11222333000181')
}
console.log('OK · achados da revisão')
