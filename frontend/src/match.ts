// Pengenal suara sering menulis angka sebagai digit dan mengurai singkatan, jadi keduanya disamakan dulu.
// shortcut: hanya angka yang muncul di dialog, tambah bila materi memakai angka lain
const NUMBERS: Record<string, string> = { '1': 'one', '2': 'two', '3': 'three', '15': 'fifteen', '30': 'thirty' }

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bcannot\b|\bcan't\b/g, 'can not')
    .replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => NUMBERS[t] ?? t)
}

/** Menandai kata pada kalimat target yang terdengar, dengan memperhatikan urutannya (LCS). */
export function matchWords(target: string, heard: string): { word: string; hit: boolean }[] {
  const words = target.split(/\s+/)
  const a = words.flatMap((word, index) => tokens(word).map((token) => ({ token, index })))
  const b = tokens(heard)
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i].token === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])

  const missed = new Set<number>()
  for (let i = 0, j = 0; i < a.length; ) {
    if (j < b.length && a[i].token === b[j]) {
      i++
      j++
    } else if (j < b.length && lcs[i][j + 1] >= lcs[i + 1][j]) j++
    else missed.add(a[i++].index)
  }
  return words.map((word, index) => ({ word, hit: !missed.has(index) }))
}
