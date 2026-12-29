import type { Answers } from './api.ts'

export type Progress = { done: string[]; last?: string }
export type Session = { id: string; number: number; deadline: number; answers: Answers }

export function parseProgress(raw: string | null): Progress {
  try {
    const value = JSON.parse(raw ?? '')
    if (!Array.isArray(value.done)) return { done: [] }
    return {
      done: value.done.filter((d: unknown) => typeof d === 'string'),
      last: typeof value.last === 'string' ? value.last : undefined,
    }
  } catch {
    return { done: [] }
  }
}

/** Nomor paket lengkap, 1 sampai 9999. Nilai rusak dianggap 1. */
export function parseNumber(raw: unknown): number {
  const number = Number(raw)
  return Number.isInteger(number) && number >= 1 && number <= 9999 ? number : 1
}

/** Sesi yang rusak atau tidak cocok dengan jumlah soal paketnya sekarang dibuang. */
export function parseSession(raw: string | null, counts: Record<string, number>): Session | null {
  try {
    const { id, number, deadline, answers } = JSON.parse(raw ?? '')
    const valid =
      parseNumber(number) === number &&
      Number.isFinite(deadline) &&
      Array.isArray(answers) &&
      answers.length === counts[id] &&
      answers.every((a) => a === null || (Number.isInteger(a) && a >= 0))
    return valid ? { id, number, deadline, answers } : null
  } catch {
    return null
  }
}

export const secondsLeft = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000))

// Storage bisa diblokir browser. Aplikasi tetap jalan, hanya tidak mengingat.
export function read(kind: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[kind].getItem(key)
  } catch {
    return null
  }
}

export function write(kind: 'localStorage' | 'sessionStorage', key: string, value: unknown) {
  try {
    if (value === null) window[kind].removeItem(key)
    else window[kind].setItem(key, JSON.stringify(value))
  } catch {
    // lihat catatan di atas
  }
}
