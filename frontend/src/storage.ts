import type { Answers } from './api.ts'

export type Progress = { done: string[]; last?: string }
export type Session = { deadline: number; answers: Answers }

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

/** Sesi yang rusak atau tidak cocok dengan jumlah soal sekarang dibuang. */
export function parseSession(raw: string | null, questionCount: number): Session | null {
  try {
    const { deadline, answers } = JSON.parse(raw ?? '')
    const valid =
      Number.isFinite(deadline) &&
      Array.isArray(answers) &&
      answers.length === questionCount &&
      answers.every((a) => a === null || (Number.isInteger(a) && a >= 0))
    return valid ? { deadline, answers } : null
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
