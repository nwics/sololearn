import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchWords } from './match.ts'
import { groupQuestions } from './questions.ts'
import { estimateScore } from './score.ts'
import { parseNumber, parseProgress, parseSession, secondsLeft } from './storage.ts'

const missed = (target: string, heard: string) =>
  matchWords(target, heard).filter((w) => !w.hit).map((w) => w.word)

test('kalimat yang sama cocok walau beda tanda baca, singkatan, dan angka', () => {
  assert.deepEqual(missed("Yes, I'm still waiting.", 'yes I am still waiting'), [])
  assert.deepEqual(missed('Some customers cannot check out.', "some customers can't check out"), [])
  assert.deepEqual(missed('Deployments now take fifteen minutes.', 'deployments now take 15 minutes'), [])
})

test('angka satu cocok', () => {
  assert.deepEqual(missed('How about we start with one service?', 'how about we start with 1 service'), [])
})

test('kata yang hilang, salah, atau tertukar ditandai', () => {
  assert.deepEqual(missed('I worked there for three years.', 'I work there three years'), ['worked', 'for'])
  assert.equal(missed('see your point', 'point your see').length, 2)
  assert.deepEqual(missed('Got it.', ''), ['Got', 'it.'])
})

test('kata tambahan tidak merusak pencocokan', () => {
  assert.deepEqual(missed('I will update the schedule.', 'okay I will uh update the schedule now'), [])
})

test('progres rusak dianggap kosong', () => {
  for (const raw of [null, '', '{', 'null', '[]', '{"done":3}']) assert.deepEqual(parseProgress(raw), { done: [] })
  assert.deepEqual(parseProgress('{"done":["a/b",1],"last":"a/b"}'), { done: ['a/b'], last: 'a/b' })
})

test('sesi hanya dipulihkan bila utuh dan jumlah soalnya cocok', () => {
  const session = { id: 'a', number: 3, deadline: 1000, answers: [0, null] }
  assert.deepEqual(parseSession(JSON.stringify(session), { a: 2 }), session)
  assert.equal(parseSession(JSON.stringify(session), { a: 3 }), null)
  assert.equal(parseSession(JSON.stringify(session), { b: 2 }), null)
  assert.equal(parseSession('{"id":"a","number":1,"deadline":1000,"answers":[0,"1"]}', { a: 2 }), null)
  assert.equal(parseSession('{"id":"a","number":1,"answers":[0,1]}', { a: 2 }), null)
  assert.equal(parseSession(JSON.stringify({ ...session, number: 0 }), { a: 2 }), null)
  assert.equal(parseSession('rusak', { a: 2 }), null)
})

test('sisa waktu mengikuti waktu berakhir dan tidak negatif', () => {
  assert.equal(secondsLeft(10_000, 9_500), 1)
  assert.equal(secondsLeft(10_000, 10_000), 0)
  assert.equal(secondsLeft(10_000, 99_000), 0)
})

test('teks dan rekaman bersama berlaku sampai teks berikutnya', () => {
  const q = (more = {}) => ({ prompt: 'p', options: [], ...more })
  const groups = groupQuestions([q(), q(), q({ talk: ['a'] }), q(), q({ passage: 'b' }), q()])
  assert.deepEqual(groups.map((g) => g.indexes), [[0, 1], [2, 3], [4, 5]])
  assert.deepEqual(groups.map((g) => g.talk?.[0] ?? g.passage), [undefined, 'a', 'b'])
  assert.deepEqual(groupQuestions([]), [])
})

test('perkiraan skor mengikuti rentang ITP Level 1', () => {
  const score = (l: number, s: number, r: number) =>
    estimateScore([{ correct: l, total: 50 }, { correct: s, total: 40 }, { correct: r, total: 50 }])
  assert.deepEqual(score(0, 0, 0), { total: 310, low: 310, high: 310, sections: [31, 31, 31], level: undefined })
  assert.equal(score(50, 40, 50)?.total, 677)
  assert.equal(score(50, 40, 50)?.level, 'C1')
  assert.deepEqual(score(30, 24, 30), { total: 503, low: 503, high: 517, sections: [50, 50, 51], level: 'B1' })
  assert.equal(estimateScore([{ correct: 6, total: 6 }, { correct: 8, total: 8 }, { correct: 6, total: 6 }]), undefined)
})

test('menambah jawaban benar tidak pernah menurunkan skor', () => {
  for (const [i, max] of [50, 40, 50].entries()) {
    const at = (n: number) => estimateScore([50, 40, 50].map((t, j) => ({ correct: j === i ? n : 0, total: t })))!
    for (let n = 1; n <= max; n++) assert.ok(at(n).sections[i] >= at(n - 1).sections[i], `seksi ${i}, ${n} benar`)
    for (let n = 0; n <= max; n++) assert.ok(at(n).low <= at(n).total && at(n).total <= at(n).high)
  }
})

test('nomor paket di luar batas dianggap 1', () => {
  for (const raw of [null, '', 'x', '0', '-2', '1.5', '10000', undefined]) assert.equal(parseNumber(raw), 1)
  assert.equal(parseNumber('9999'), 9999)
})
