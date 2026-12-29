// Kisaran konversi ITP Level 1 yang diterbitkan Kasetsart University Language Testing Institute:
// https://kulti.human.ku.ac.th/en/index.php/toefl-itp-structure/
// Tabel resmi ETS berbeda untuk tiap versi tes dan tidak dipublikasikan, jadi hasilnya hanya perkiraan.
// Tiap baris: jumlah benar minimal, lalu skor terendah dan tertinggi di kisaran itu.
type Row = [from: number, low: number, high: number]
const LISTENING: Row[] = [
  [0, 31, 31], [6, 31, 32], [9, 33, 35], [12, 37, 40], [15, 41, 42], [18, 43, 44], [21, 45, 46], [24, 47, 48],
  [27, 48, 49], [30, 50, 51], [33, 51, 53], [36, 53, 55], [39, 55, 57], [42, 58, 60], [45, 61, 63], [48, 64, 68],
]
// Sumbernya berhenti di 38 benar. Di sini baris teratas dipakai untuk 36 sampai 40.
const STRUCTURE: Row[] = [
  [0, 31, 31], [9, 34, 38], [12, 39, 42], [15, 42, 44], [18, 45, 47], [21, 48, 49], [24, 50, 52], [27, 53, 55],
  [30, 56, 58], [33, 59, 61], [36, 63, 68],
]
const READING: Row[] = [
  [0, 31, 31], [12, 32, 37], [15, 39, 42], [18, 43, 45], [21, 45, 47], [24, 48, 49], [27, 49, 51], [30, 51, 52],
  [33, 53, 54], [36, 54, 56], [39, 56, 58], [42, 58, 60], [45, 61, 63], [48, 65, 67],
]
const TABLES = [
  { questions: 50, rows: LISTENING },
  { questions: 40, rows: STRUCTURE },
  { questions: 50, rows: READING },
]

// Batas skor total Level 1 menurut pemetaan ETS ke CEFR.
const LEVELS = [[627, 'C1'], [543, 'B2'], [460, 'B1'], [337, 'A2']] as const

export type Score = { total: number; low: number; high: number; sections: number[]; level?: string }

const total = (sections: number[]) => Math.round((sections.reduce((a, b) => a + b, 0) * 10) / 3)

/** Hanya untuk set seukuran ITP Level 1 (50, 40, 50 soal). Set lain tidak punya padanan skor. */
export function estimateScore(parts: { correct: number; total: number }[]): Score | undefined {
  if (parts.length !== TABLES.length || parts.some((p, i) => p.total !== TABLES[i].questions)) return
  const found = parts.map(({ correct }, i) => {
    const { rows, questions } = TABLES[i]
    const at = rows.findLastIndex(([from]) => correct >= from)
    const [from, low, high] = rows[at]
    const last = (rows[at + 1]?.[0] ?? questions + 1) - 1
    return { low, high, value: Math.round(low + ((correct - from) / (last - from)) * (high - low)) }
  })
  const sections = found.map((f) => f.value)
  const score = total(sections)
  return {
    total: score,
    low: total(found.map((f) => f.low)),
    high: total(found.map((f) => f.high)),
    sections,
    level: LEVELS.find(([cut]) => score >= cut)?.[1],
  }
}
