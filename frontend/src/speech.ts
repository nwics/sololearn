let playing: SpeechSynthesisUtterance[] = [] // referensi disimpan karena Chrome bisa membuangnya sebelum selesai
let settle: (() => void) | undefined

function voicesFor(language: string): Promise<SpeechSynthesisVoice[]> {
  const find = () => speechSynthesis.getVoices().filter((v) => v.lang.startsWith(language))
  if (find().length) return Promise.resolve(find())
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      speechSynthesis.removeEventListener('voiceschanged', finish)
      resolve(find())
    }
    const timer = setTimeout(finish, 1500)
    speechSynthesis.addEventListener('voiceschanged', finish)
  })
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  settle?.()
  settle = undefined
}

/** Membacakan kalimat dengan dua suara bergantian. Gagal bila browser tidak punya suara untuk bahasanya. */
export async function speak(lines: string[], language: 'en' | 'id' = 'en'): Promise<void> {
  stopSpeaking()
  if (!('speechSynthesis' in window)) throw new Error('unsupported')
  let cancelled = false
  settle = () => (cancelled = true)
  const voices = await voicesFor(language)
  if (cancelled) return
  if (!voices.length) throw new Error('no-voice')

  return new Promise((resolve, reject) => {
    const notStarted = setTimeout(() => {
      speechSynthesis.cancel()
      reject(new Error('not-started'))
    }, 5000)
    settle = () => {
      clearTimeout(notStarted)
      resolve()
    }
    // Dibacakan per kalimat karena Chrome bisa memotong ucapan yang panjang.
    const parts = lines.flatMap((line, i) =>
      line.split(/(?<=[.?!])(?<!Dr\.) (?=[A-Z])/).map((text) => ({ text, low: lines.length > 1 && i % 2 === 0 })),
    )
    playing = parts.map(({ text, low }, i) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.voice = voices[0]
      utterance.lang = voices[0].lang
      utterance.rate = 0.92
      utterance.pitch = low ? 0.7 : 1.15
      utterance.onstart = () => clearTimeout(notStarted)
      utterance.onerror = (e) => {
        clearTimeout(notStarted)
        if (e.error === 'canceled' || e.error === 'interrupted') resolve()
        else reject(new Error(e.error))
      }
      if (i === parts.length - 1) utterance.onend = () => resolve()
      return utterance
    })
    playing.forEach((u) => speechSynthesis.speak(u))
  })
}

// TypeScript belum menyediakan tipe untuk API ini.
type Recognition = {
  lang: string
  continuous: boolean
  onresult: (e: { resultIndex: number; results: ({ transcript: string }[] & { isFinal: boolean })[] }) => void
  onerror: (e: { error: string }) => void
  onend: () => void
  start(): void
  stop(): void
  abort(): void
}
const w = window as unknown as Record<string, (new () => Recognition) | undefined>
const RecognitionApi = w.SpeechRecognition ?? w.webkitSpeechRecognition
export const canListen = Boolean(RecognitionApi)

const MESSAGES: Record<string, string> = {
  'not-allowed': 'Mikrofon ditolak. Izinkan mikrofon di pengaturan browser, lalu coba lagi.',
  'audio-capture': 'Mikrofon tidak ditemukan. Periksa sambungannya, lalu coba lagi.',
  'no-speech': 'Tidak ada suara yang terdengar. Coba lagi lebih dekat ke mikrofon.',
  network: 'Layanan pengenal suara tidak bisa dihubungi. Periksa internet, lalu coba lagi.',
}

/** Mengembalikan fungsi untuk membatalkan. onDone selalu dipanggil tepat sekali kecuali dibatalkan. */
export function listen(onDone: (result: { heard: string } | { error: string }) => void): () => void {
  const recognition = new RecognitionApi!()
  let finished = false
  const done = (result: { heard: string } | { error: string }) => {
    if (finished) return
    finished = true
    onDone(result)
  }
  recognition.lang = 'en-US'
  recognition.onresult = (e) => done({ heard: e.results[0][0].transcript })
  recognition.onerror = (e) => done({ error: MESSAGES[e.error] ?? 'Rekaman gagal. Coba lagi.' })
  recognition.onend = () => done({ error: MESSAGES['no-speech'] })
  try {
    recognition.start()
  } catch {
    done({ error: 'Rekaman gagal. Coba lagi.' })
  }
  return () => {
    finished = true
    recognition.abort()
  }
}

/** Mendikte jawaban panjang berbahasa Indonesia. onText dipanggil tiap ada potongan kalimat yang selesai. */
export function dictate(onText: (text: string) => void, onEnd: (error?: string) => void) {
  const recognition = new RecognitionApi!()
  let error: string | undefined
  let discarded = false
  recognition.lang = 'id-ID'
  recognition.continuous = true
  recognition.onresult = (e) => {
    if (discarded) return
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim())
    }
  }
  recognition.onerror = (e) => (error = MESSAGES[e.error] ?? 'Rekaman gagal. Coba lagi.')
  recognition.onend = () => !discarded && onEnd(error)
  try {
    recognition.start()
  } catch {
    onEnd('Rekaman gagal. Coba lagi.')
  }
  return {
    /** Berhenti, tetapi ucapan terakhir tetap dikirim. */
    stop: () => recognition.stop(),
    discard: () => {
      discarded = true
      recognition.abort()
    },
  }
}
