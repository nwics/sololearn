import type { InterviewQuestion, Review, Turn } from './api.ts'

export type Track = 'backend' | 'devops' | 'gabungan'
/** log bergantian: pewawancara, Anda, pewawancara, dan seterusnya. review ada bila pertanyaannya selesai. */
export type Item = { id: string; log: string[]; review?: Review }
export type Interview = { track: Track; voice: boolean; items: Item[] }

export const PER_SESSION = 6

function shuffle<T>(list: T[], random: () => number): T[] {
  return list.map((value) => ({ value, key: random() })).sort((a, b) => a.key - b.key).map((x) => x.value)
}

/** Soal yang belum pernah keluar selalu didahulukan, lalu yang paling lama. Topiknya dibuat beragam. */
export function pickQuestions(bank: InterviewQuestion[], track: Track, seen: string[], random = Math.random) {
  const tracks = track === 'gabungan' ? ['backend', 'devops'] : [track]
  const picked = tracks.flatMap((t) => {
    const left = shuffle(bank.filter((q) => q.track === t), random)
    const chosen: InterviewQuestion[] = []
    while (chosen.length < PER_SESSION / tracks.length && left.length) {
      const used = (q: InterviewQuestion) => chosen.filter((c) => c.topic === q.topic).length
      left.sort((a, b) => seen.indexOf(a.id) - seen.indexOf(b.id) || used(a) - used(b))
      chosen.push(left.shift()!)
    }
    return chosen
  })
  return shuffle(picked, random).sort((a, b) => a.level - b.level)
}

/** Riwayat soal, yang paling lama di depan. */
export const markSeen = (seen: string[], ids: string[]) => [...seen.filter((id) => !ids.includes(id)), ...ids]

export function parseSeen(raw: string | null): string[] {
  try {
    const value = JSON.parse(raw ?? '')
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** Sesi yang rusak atau memuat soal yang sudah tidak ada dibuang. */
export function parseInterview(raw: string | null, bank: InterviewQuestion[]): Interview | null {
  try {
    const value = JSON.parse(raw ?? '') as Interview
    const valid =
      ['backend', 'devops', 'gabungan'].includes(value.track) &&
      value.items.length > 0 &&
      value.items.every(
        (item) =>
          bank.some((q) => q.id === item.id) &&
          item.log.length > 0 &&
          item.log.every((text) => typeof text === 'string') &&
          (!item.review || item.review.points.every((p) => typeof p.label === 'string')),
      )
    return valid ? value : null
  } catch {
    return null
  }
}

export function toTurns(log: string[]): Turn[] {
  const turns: Turn[] = []
  for (let i = 1; i < log.length; i += 2) turns.push({ asked: log[i - 1], answer: log[i] })
  return turns
}
