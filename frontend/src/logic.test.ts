import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchWords } from './match.ts'
import { parseProgress, parseSession, secondsLeft } from './storage.ts'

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
  const session = { deadline: 1000, answers: [0, null] }
  assert.deepEqual(parseSession(JSON.stringify(session), 2), session)
  assert.equal(parseSession(JSON.stringify(session), 3), null)
  assert.equal(parseSession('{"deadline":1000,"answers":[0,"1"]}', 2), null)
  assert.equal(parseSession('{"answers":[0,1]}', 2), null)
  assert.equal(parseSession('rusak', 2), null)
})

test('sisa waktu mengikuti waktu berakhir dan tidak negatif', () => {
  assert.equal(secondsLeft(10_000, 9_500), 1)
  assert.equal(secondsLeft(10_000, 10_000), 0)
  assert.equal(secondsLeft(10_000, 99_000), 0)
})
