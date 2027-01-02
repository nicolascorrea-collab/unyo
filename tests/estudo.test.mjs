// Contas de Estudos. FSRS conferido contra a biblioteca ts-fsrs 5 (valores gravados abaixo).
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = mkdtempSync(join(tmpdir(), 'estudo-')), file = join(dir, 'estudo.cjs')
writeFileSync(file, readFileSync(new URL('../public/app/estudo.js', import.meta.url)))
const E = createRequire(import.meta.url)(file), T = '2027-01-02'
const near = (a, b, e = .02) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), a + ' ≠ ' + b)
export const walk = grades => { const c = { next: T, step: 0 }, out = []; let d = T; for (const [gap, g] of grades) { d = E.add(d, gap); E.grade(c, g, d); out.push([c.s, c.d]) } return out }
const ref = JSON.parse(readFileSync(new URL('./estudo_fsrs.json', import.meta.url)))
for (const { steps, expect } of ref) walk(steps).forEach(([s, d], i) => { near(s, expect[i][0]); near(d, expect[i][1]) })
// Botões sempre em ordem e errado volta hoje
for (const c of [{ next: T, step: 0 }, { next: T, step: 3 }, { next: T, s: 40, d: 8, last: '2026-11-20' }]) { const p = E.preview(c, T).map(x => x.gap); assert.equal(p[0], 0); assert.ok(p[1] >= 1 && p[1] <= p[2] && p[2] < p[3], p.join()) }
// Errou e acertou no mesmo dia: volta amanhã
{ const c = { next: T, step: 0 }; E.grade(c, 1, T); assert.equal(c.next, T); E.grade(c, 3, T); assert.equal(c.next, '2027-01-03'); assert.equal(c.miss, 1) }
// Cartão antigo guarda o progresso; novo é novo
assert.equal(E.isNew({ next: T, step: 0 }), true); assert.equal(E.memory({ next: T, step: 3 }).s, 14)
// Prova marcada: nunca passa do dia, e a véspera ainda revisa
for (const left of [1, 2, 5, 20, 60]) { const exam = E.add(T, left); for (const x of E.preview({ next: T, s: 90, d: 3, last: '2026-10-01' }, T, exam)) assert.ok(x.gap < left || left === 1 && x.gap <= 1) }
// Fila: esquecendo primeiro, novos até o limite
const q = E.queue([{ id: 1, next: T, step: 0 }, { id: 2, next: T, s: 30, d: 5, last: '2026-12-20' }, { id: 3, next: T, s: 2, d: 5, last: '2026-12-20' }, { id: 4, next: T, step: 0 }, { id: 5, next: '2027-02-01', step: 0 }], T, 1)
assert.deepEqual(q.map(c => c.id), [3, 2, 1])
// Plano: cabe no tempo, não repete dia, respeita a semana, avisa o que ficou fora
const topics = Array.from({ length: 12 }, (_, i) => ({ t: 'T' + i, level: i % 3 }))
const p = E.plan({ topics, from: T, exam: '2027-02-06', week: [1, 2, 3, 4, 5], minutes: 60 })
assert.equal(p.left.length, 0); assert.ok(p.days.every(d => d.minutes <= 60 && d.date >= T && d.date < '2027-02-06' && ![0, 6].includes(new Date(d.date + 'T12:00Z').getUTCDay())))
for (const x of topics) { const at = k => p.days.find(d => d.items.some(i => i.t === x.t && i.kind === k))?.date; assert.ok(at('learn') && (!at('review') || at('review') > at('learn')), x.t) }
assert.equal(new Set(p.days.map(d => d.date)).size, p.days.length); assert.equal(p.days.at(-1).items.at(-1).kind, 'final')
const tight = E.plan({ topics, from: T, exam: '2027-01-05', week: [], minutes: 30 }); assert.ok(tight.left.length > 0 && tight.days.every(d => d.minutes <= 30))
const done = E.plan({ topics: topics.map(x => ({ ...x, done: true })), from: T, exam: '2027-02-06', minutes: 60 }); assert.ok(!done.days.some(d => d.items.some(i => i.kind === 'learn')))
assert.equal(E.plan({ topics, from: T, exam: T, minutes: 60 }).days.length, 0)
assert.ok(E.plan({ topics: [{ t: 'Um', level: 0 }], from: T, exam: E.add(T, 1), minutes: 25 }).days[0].items[0].t === 'Um')
// Notas: peso, sobra e impossível
assert.equal(E.grades([{ v: 7, w: 1 }, { v: null, w: 1 }], 6).need, 5); assert.equal(E.grades([{ v: 2, w: 3 }, { v: null, w: 1 }], 6).status, 'hard')
assert.equal(E.grades([{ v: 9, w: 3 }, { v: null, w: 1 }], 6).status, 'safe'); assert.equal(E.grades([{ v: 6, w: 1 }, { v: 6, w: 2 }], 6).status, 'passed'); assert.equal(E.grades([], 6).status, 'empty')
assert.equal(E.grades([{ v: 6.1, w: 1 }, { v: 5.9, w: 1 }], 6).status, 'passed')
assert.deepEqual(E.absences(60, 25, 4), { allowed: 15, left: 11 }); assert.equal(E.absences(0, 25, 1), null)
// Busca: página certa, com plural e acento
const body = '\n\n[Pág. 1] A fotossíntese ocorre nos cloroplastos. Ela usa luz.\n\n[Pág. 2] A mitose gera duas células iguais. As fases são prófase, metáfase, anáfase e telófase.\n\n[Pág. 3] A Revolução Francesa começou em 1789.'
assert.equal(E.find(body, 'quais são as fases da mitose?')[0].page, 2); assert.equal(E.find(body, 'revolucoes francesas')[0].page, 3); assert.equal(E.find(body, 'que é isso').length, 0)
assert.ok(E.chunks('palavra '.repeat(2000)).every(c => c.text.length <= 1130))
// Importar e exportar
assert.deepEqual(E.parse('#separator:tab\n#html:true\nCapital da França\tParis\n<b>2+2</b>\t4<br>quatro'), [{ question: 'Capital da França', answer: 'Paris', topic: '' }, { question: '2+2', answer: '4\nquatro', topic: '' }])
assert.equal(E.parse('Pergunta;Resposta;Matéria\n"a; b";"c ""d""";Bio')[0].answer, 'c "d"'); assert.equal(E.parse('dog - cachorro\ncat - gato').length, 2)
const one = t => E.parse(t)[0]
assert.deepEqual([one('mitose - divisão em duas células, iguais').question, one('mitose - divisão em duas células, iguais').answer], ['mitose', 'divisão em duas células, iguais'])
assert.equal(one('desigualdade - x < -3 ou x > 3').answer, 'x < -3 ou x > 3'); assert.equal(one('Revolução Francesa - 1789 - 1799').answer, '1789 - 1799')
assert.equal(one('Capitais;Curitiba; Florianópolis; Porto Alegre').answer, 'Curitiba; Florianópolis; Porto Alegre'); assert.equal(E.parse('a;"b sem fim\nc;d\ne;f\ng;h').length, 4)
assert.equal(E.parse(Array.from({ length: 1800 }, (_, i) => 'p' + i + '\tr' + i).join('\n')).length, 1800); assert.equal(E.parse(E.csv([{ question: '-2', answer: '=1+1', topic: '' }]))[0].question, '-2')
{ const p = E.plan({ topics: Array.from({ length: 20 }, (_, i) => ({ t: 'T' + i, level: 1 })), from: T, exam: E.add(T, 30), week: [1, 2, 3, 4, 5], minutes: 40 }); assert.equal(p.left.length, 0); assert.ok(p.days.flatMap(d => d.items).filter(i => i.kind === 'review').length >= 10); assert.ok(p.days.every(d => d.minutes <= 40)) }
for (const days of [1, 2, 3, 7, 300]) for (const n of [1, 80]) for (const minutes of [10, 60]) { const p = E.plan({ topics: Array.from({ length: n }, (_, i) => ({ t: 'T' + i, level: i % 3 })), from: T, exam: E.add(T, days), week: [], minutes }); assert.ok(p.days.every(d => d.minutes <= minutes && d.items.length)); assert.equal(p.days.flatMap(d => d.items).filter(i => i.kind === 'learn').length + p.left.length, n) }
const back = E.parse(E.csv([{ question: 'a;"b"', answer: 'c\nd', topic: 'X' }])); assert.deepEqual(back, [{ question: 'a;"b"', answer: 'c\nd', topic: 'X' }])
console.log('OK · contas de Estudos')
