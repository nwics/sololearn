import { Mic, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { answerInterview, getInterview, type InterviewQuestion } from '../api.ts'
import { markSeen, parseInterview, parseSeen, pickQuestions, toTurns, type Interview, type Track } from '../interview.ts'
import { canListen, dictate, speak, stopSpeaking } from '../speech.ts'
import { read, write } from '../storage.ts'

const SESSION_KEY = 'titian-interview'
const SEEN_KEY = 'titian-interview-seen'

const TRACKS: { id: Track; title: string; about: string }[] = [
  { id: 'gabungan', title: 'Gabungan', about: '3 pertanyaan backend dan 3 pertanyaan DevOps' },
  { id: 'backend', title: 'Backend', about: 'API, database, cache, antrean, keamanan, dan arsitektur' },
  { id: 'devops', title: 'DevOps', about: 'Linux, container, CI/CD, Kubernetes, cloud, dan insiden' },
]
const LEVELS = ['', 'Dasar', 'Menengah', 'Lanjut']
const trackName = (q: InterviewQuestion) => (q.track === 'devops' ? 'DevOps' : 'Backend')

export function InterviewPage() {
  const [bank, setBank] = useState<InterviewQuestion[]>()
  const [failed, setFailed] = useState(false)
  const [session, setSession] = useState<Interview | null>(null)
  const [reporting, setReporting] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    getInterview().then(
      (value) => {
        setBank(value)
        setSession(parseInterview(read('sessionStorage', SESSION_KEY), value))
      },
      () => setFailed(true),
    )
  }, [])
  useEffect(load, [load])
  useEffect(() => stopSpeaking, [])

  function save(next: Interview | null) {
    setSession(next)
    write('sessionStorage', SESSION_KEY, next)
  }

  function start(track: Track) {
    const seen = parseSeen(read('localStorage', SEEN_KEY))
    const questions = pickQuestions(bank!, track, seen)
    write('localStorage', SEEN_KEY, markSeen(seen, questions.map((q) => q.id)))
    setReporting(false)
    window.scrollTo(0, 0)
    save({ track, voice: session?.voice ?? false, items: questions.map((q) => ({ id: q.id, log: [q.prompt] })) })
  }

  function end() {
    if (!window.confirm('Akhiri sesi ini? Pertanyaan yang belum selesai tidak ikut dinilai.')) return
    stopSpeaking()
    const items = session!.items.filter((item) => item.review)
    save(items.length ? { ...session!, items } : null)
    setReporting(items.length > 0)
  }

  if (!bank) {
    return (
      <div className="rail page notice" role={failed ? 'alert' : 'status'}>
        <title>Latihan interview | Titian</title>
        {failed ? (
          <>
            <h1>Pertanyaan gagal dimuat</h1>
            <p>Periksa sambungan Anda, lalu coba lagi.</p>
            <button className="button primary" onClick={load}>Coba lagi</button>
          </>
        ) : (
          'Memuat pertanyaan'
        )}
      </div>
    )
  }
  if (!session) return <Intro onStart={start} />
  if (reporting) {
    return <Report session={session} bank={bank} onChange={save} onRestart={() => start(session.track)} onLeave={() => save(null)} />
  }
  return <Chat session={session} bank={bank} onChange={save} onEnd={end} onReport={() => setReporting(true)} />
}

function Intro({ onStart }: { onStart: (track: Track) => void }) {
  const [track, setTrack] = useState<Track>('gabungan')
  return (
    <div className="rail page sim-intro">
      <title>Latihan interview | Titian</title>
      <h1>Latihan interview teknikal</h1>
      <p className="lead">
        Jawab enam pertanyaan lewat obrolan, seperti di interview sungguhan. Pewawancara menggali bagian yang belum
        Anda sebut, lalu hasilnya dibahas di akhir.
      </p>
      <fieldset className="interview-tracks">
        <legend className="sr">Pilih bidang</legend>
        {TRACKS.map((t) => (
          <label key={t.id} className="choice">
            <input type="radio" name="track" checked={track === t.id} onChange={() => setTrack(t.id)} />
            <span>
              {t.title}
              <span className="note">{t.about}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button className="button primary large" onClick={() => onStart(track)}>Mulai interview</button>
      <ul className="rules">
        <li>Pertanyaannya berganti tiap sesi. Yang sudah keluar baru muncul lagi setelah semuanya habis.</li>
        <li>Tidak tahu jawabannya? Ketik "lewat" untuk pindah ke pertanyaan berikutnya.</li>
        <li>Penilainya mencocokkan kata kunci, jadi bisa meleset. Anda bisa mengoreksinya di hasil akhir.</li>
        {canListen && <li>Anda bisa menjawab dengan suara. Browser mungkin mengirim rekaman ke layanan pengenal suaranya.</li>}
      </ul>
    </div>
  )
}

type ChatProps = {
  session: Interview
  bank: InterviewQuestion[]
  onChange: (next: Interview) => void
  onEnd: () => void
  onReport: () => void
}

function Chat({ session, bank, onChange, onEnd, onReport }: ChatProps) {
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState<string>()
  const [message, setMessage] = useState('')
  const [recording, setRecording] = useState(false)
  const recorder = useRef<ReturnType<typeof dictate>>(undefined)
  const bottom = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const alive = useRef(true)

  const { items, voice } = session
  const open = items.findIndex((item) => !item.review)
  const finished = open === -1
  const shown = finished ? items : items.slice(0, open + 1)
  const current = shown[shown.length - 1]
  const question = bank.find((q) => q.id === current.id)!
  const spoken = current.log[current.log.length - 1]

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      recorder.current?.discard()
    }
  }, [])
  useEffect(() => bottom.current?.scrollIntoView({ block: 'end' }), [spoken, pending])
  useEffect(() => input.current?.focus({ preventScroll: true }), [spoken])
  useEffect(() => {
    if (!voice) return stopSpeaking()
    speak([spoken], 'id').catch(() => setMessage('Browser ini tidak punya suara bahasa Indonesia, jadi pertanyaannya tidak bisa dibacakan.'))
  }, [voice, spoken])

  async function send(text: string) {
    const answer = text.trim()
    if (!answer || pending !== undefined || finished) return
    recorder.current?.discard()
    setRecording(false)
    stopSpeaking()
    setDraft('')
    setMessage('')
    setPending(answer)
    const log = [...current.log, answer]
    try {
      const reply = await answerInterview(current.id, toTurns(log))
      if (!alive.current) return
      const item = { ...current, log: [...log, reply.text], review: reply.review }
      onChange({ ...session, items: items.map((old, i) => (i === open ? item : old)) })
    } catch {
      if (!alive.current) return
      setDraft(answer)
      setMessage('Jawaban gagal dikirim. Periksa sambungan Anda, lalu kirim lagi.')
    }
    setPending(undefined)
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    void send(draft)
  }

  function record() {
    if (recording) return recorder.current?.stop()
    stopSpeaking()
    setMessage('')
    setRecording(true)
    recorder.current = dictate(
      (heard) => setDraft((d) => `${d} ${heard}`.trim()),
      (error) => {
        setRecording(false)
        if (error) setMessage(error)
      },
    )
  }

  return (
    <div className="rail page sim interview">
      <title>Sesi interview | Titian</title>
      <div className="sim-bar">
        <h1>Interview</h1>
        <p className="secondary">
          Pertanyaan {shown.length} dari {items.length}
          <span className="interview-topic">, {trackName(question)} {question.topic}</span>
        </p>
        <button className="button small" aria-pressed={voice} disabled={pending !== undefined} onClick={() => onChange({ ...session, voice: !voice })}>
          {voice ? <Volume2 size={16} strokeWidth={1.5} /> : <VolumeX size={16} strokeWidth={1.5} />} Bacakan
        </button>
        {!finished && <button className="button small" disabled={pending !== undefined} onClick={onEnd}>Akhiri</button>}
      </div>

      <div className="dialog chat" role="log" aria-label="Percakapan interview">
        {shown.map((item, i) => {
          const q = bank.find((b) => b.id === item.id)!
          return (
            <section key={item.id}>
              <h2 className="muted">Pertanyaan {i + 1}: {trackName(q)}, {q.topic}, {LEVELS[q.level].toLowerCase()}</h2>
              <ol>
                {item.log.map((text, j) => <Bubble key={j} you={j % 2 === 1} text={text} />)}
                {item === current && pending !== undefined && (
                  <>
                    <Bubble you text={pending} />
                    <li className="muted typing">Pewawancara sedang menimbang jawaban Anda</li>
                  </>
                )}
              </ol>
            </section>
          )
        })}
      </div>

      {finished ? (
        <div className="composer">
          <p role="status">{message || 'Semua pertanyaan sudah selesai.'}</p>
          <button className="button primary large" onClick={onReport}>Lihat hasil</button>
        </div>
      ) : (
        <form className="composer" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(draft) }}>
          {message && <p className="composer-message" role="alert">{message}</p>}
          <textarea
            ref={input}
            aria-label="Jawaban Anda"
            placeholder={recording ? 'Mendengarkan' : 'Tulis jawaban Anda'}
            rows={3}
            maxLength={4000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <div className="composer-actions">
            {canListen && (
              <button type="button" className={`button small ${recording ? 'recording' : ''}`} disabled={pending !== undefined} onClick={record}>
                <Mic size={16} strokeWidth={1.5} /> {recording ? 'Selesai bicara' : 'Jawab dengan suara'}
              </button>
            )}
            <button type="button" className="button small" disabled={pending !== undefined} onClick={() => send('Lewat')}>Lewati</button>
            <button className="button small primary" disabled={pending !== undefined || !draft.trim()}>Kirim</button>
          </div>
        </form>
      )}
      <div ref={bottom} />
    </div>
  )
}

function Bubble({ you = false, text }: { you?: boolean; text: string }) {
  return (
    <li className={you ? 'you' : ''}>
      <span className="speaker">{you ? 'Anda' : 'Pewawancara'}</span>
      <p>{text}</p>
    </li>
  )
}

type ReportProps = {
  session: Interview
  bank: InterviewQuestion[]
  onChange: (next: Interview) => void
  onRestart: () => void
  onLeave: () => void
}

function Report({ session, bank, onChange, onRestart, onLeave }: ReportProps) {
  const rows = session.items.map((item) => ({ item, review: item.review!, question: bank.find((q) => q.id === item.id)! }))
  const points = rows.flatMap((r) => r.review.points.map((p) => ({ ...p, track: r.question.track })))
  const count = (list: { covered: boolean }[]) => list.filter((p) => p.covered).length
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [])

  function toggle(id: string, index: number) {
    onChange({
      ...session,
      items: session.items.map((item) =>
        item.id === id
          ? { ...item, review: { ...item.review!, points: item.review!.points.map((p, i) => (i === index ? { ...p, covered: !p.covered } : p)) } }
          : item,
      ),
    })
  }

  return (
    <div className="rail page sim-result">
      <title>Hasil interview | Titian</title>
      <div className="score">
        <h1 ref={heading} tabIndex={-1}>Anda menyebut {count(points)} dari {points.length} poin yang dicari</h1>
        <p className="lead">Centang atau hapus centang sebuah poin bila penilaiannya keliru. Angka di atas ikut berubah.</p>
      </div>
      {session.track === 'gabungan' && (
        <dl className="facts">
          {(['backend', 'devops'] as const).map((track) => {
            const own = points.filter((p) => p.track === track)
            return own.length > 0 && (
              <div key={track}>
                <dt>{track === 'devops' ? 'DevOps' : 'Backend'}</dt>
                <dd>{count(own)} <span className="muted">dari {own.length}</span></dd>
              </div>
            )
          })}
        </dl>
      )}
      <div className="actions">
        <button className="button primary" onClick={onRestart}>Sesi baru, pertanyaan lain</button>
        <button className="button" onClick={onLeave}>Ganti bidang</button>
      </div>
      <ol className="interview-review">
        {rows.map(({ item, review, question }) => (
          <li key={item.id}>
            <p className="muted">{trackName(question)}, {question.topic}, {LEVELS[question.level].toLowerCase()}</p>
            <h2>{question.prompt}</h2>
            <ul>
              {review.points.map((p, i) => (
                <li key={p.label}>
                  <label className="check">
                    <input type="checkbox" checked={p.covered} onChange={() => toggle(item.id, i)} /> {p.label}
                  </label>
                </li>
              ))}
            </ul>
            <h3>Contoh jawaban</h3>
            <p className="secondary">{review.answer}</p>
            <details>
              <summary>Lihat jawaban Anda</summary>
              {toTurns(item.log).map((t, i) => <p key={i} className="secondary">{t.answer}</p>)}
            </details>
          </li>
        ))}
      </ol>
    </div>
  )
}
