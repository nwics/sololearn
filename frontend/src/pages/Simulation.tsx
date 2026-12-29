import { Volume2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getSimulation, gradeSimulation, type Grade, type Simulation } from '../api.ts'
import { Choices } from '../components/Choices.tsx'
import { speak, stopSpeaking } from '../speech.ts'
import { parseSession, read, secondsLeft, write, type Session } from '../storage.ts'

const KEY = 'titian-simulation'

export function SimulationPage() {
  const [simulation, setSimulation] = useState<Simulation>()
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    setFailed(false)
    getSimulation().then(setSimulation, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (simulation)
    return (
      <>
        <title>Simulasi TOEFL | Titian</title>
        <Test simulation={simulation} />
      </>
    )
  return failed ? (
    <div className="rail page notice" role="alert">
      <h1>Simulasi gagal dimuat</h1>
      <p>Server tidak merespons. Periksa sambungan Anda, lalu coba lagi.</p>
      <button className="button primary" onClick={load}>Coba lagi</button>
    </div>
  ) : (
    <div className="rail page notice" role="status">Memuat simulasi</div>
  )
}

function Test({ simulation }: { simulation: Simulation }) {
  const { sections, minutes } = simulation
  const count = sections.reduce((n, s) => n + s.questions.length, 0)
  const offsets = sections.map((_, i) => sections.slice(0, i).reduce((n, s) => n + s.questions.length, 0))

  const [session, setSession] = useState<Session | null>(() => parseSession(read('sessionStorage', KEY), count))
  const [status, setStatus] = useState<'ready' | 'submitting' | 'failed'>('ready')
  const [grade, setGrade] = useState<Grade>()
  const [tab, setTab] = useState(0)
  const [now, setNow] = useState(Date.now)
  const inFlight = useRef(false)
  const autoSent = useRef(false)
  const resultTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => write('sessionStorage', KEY, grade ? null : session), [session, grade])
  useEffect(() => stopSpeaking, [tab])

  const running = session !== null && !grade
  const left = session ? secondsLeft(session.deadline, now) : 0
  const expired = running && left === 0

  const submit = useCallback(async () => {
    if (!session || inFlight.current) return
    inFlight.current = true
    stopSpeaking()
    setStatus('submitting')
    try {
      setGrade(await gradeSimulation(session.answers))
      setStatus('ready')
      setTab(0)
      window.scrollTo(0, 0)
    } catch {
      setStatus('failed')
    } finally {
      inFlight.current = false
    }
  }, [session])

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [running])
  // Kirim otomatis sekali saat waktu habis. Setelah gagal, pengguna yang mengirim ulang.
  useEffect(() => {
    if (!expired || autoSent.current || status === 'submitting') return
    autoSent.current = true
    submit()
  }, [expired, status, submit])

  useEffect(() => {
    if (grade) resultTitle.current?.focus({ preventScroll: true })
  }, [grade])

  function start() {
    autoSent.current = false
    setGrade(undefined)
    setStatus('ready')
    setTab(0)
    setNow(Date.now())
    setSession({ deadline: Date.now() + minutes * 60_000, answers: Array(count).fill(null) })
    window.scrollTo(0, 0)
  }

  if (!session)
    return (
      <div className="rail page sim-intro">
        <h1>Simulasi bergaya TOEFL ITP</h1>
        <p className="lead">
          {count} soal dalam {minutes} menit. Versi pendek ini untuk mengenali seksi mana yang perlu dilatih, bukan untuk
          memperkirakan skor resmi.
        </p>
        <ul className="sim-parts">
          {sections.map((s) => (
            <li key={s.title}><span>{s.title}</span><span className="mono muted">{s.questions.length} soal</span></li>
          ))}
        </ul>
        <ul className="rules">
          <li>Anda bebas berpindah seksi dan memutar ulang audio</li>
          <li>Jawaban salah tidak mengurangi nilai</li>
          <li>Saat waktu habis, jawaban dikirim otomatis</li>
        </ul>
        <button className="button primary large" onClick={start}>Mulai simulasi</button>
      </div>
    )

  const section = sections[tab]
  const unanswered = session.answers.filter((a) => a === null).length
  const locked = expired || status === 'submitting'

  return (
    <div className="rail page sim">
      {grade ? (
        <header className="sim-result">
          <h1 ref={resultTitle} tabIndex={-1}>{grade.correct} dari {grade.total} jawaban benar</h1>
          <dl className="facts">
            {sections.map((s, i) => (
              <div key={s.title}>
                <dt>{s.title}</dt>
                <dd>
                  {grade.results.slice(offsets[i], offsets[i] + s.questions.length).filter((r) => r.correct).length}
                  <span className="muted"> / {s.questions.length}</span>
                </dd>
              </div>
            ))}
          </dl>
          <button className="button" onClick={start}>Ulangi simulasi</button>
        </header>
      ) : (
        <header className="sim-bar">
          <h1>Simulasi TOEFL</h1>
          <p className="muted">{unanswered ? `${unanswered} soal belum dijawab` : 'Semua soal terjawab'}</p>
          <span className={`mono timer ${left <= 60 ? 'low' : ''}`} role="timer">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </span>
          <button className="button primary" onClick={submit} disabled={status === 'submitting'}>
            {status === 'submitting' ? 'Mengirim' : status === 'failed' ? 'Kirim ulang' : 'Kirim jawaban'}
          </button>
        </header>
      )}
      <p className="sr" role="status">{running && left <= 60 && left > 0 ? 'Waktu tersisa kurang dari satu menit' : ''}</p>
      {status === 'failed' && (
        <p className="sim-error" role="alert">Jawaban gagal dikirim. Jawaban Anda masih tersimpan, tekan Kirim ulang.</p>
      )}
      <div className="tabs" role="group" aria-label="Seksi">
        {sections.map((s, i) => (
          <button key={s.title} aria-pressed={i === tab} onClick={() => setTab(i)}>{s.title}</button>
        ))}
      </div>
      <div className={section.passage ? 'sim-section with-passage' : 'sim-section'}>
        {section.passage && (
          <div className="passage" lang="en" tabIndex={0} aria-label="Teks bacaan" role="region">
            {section.passage.split('\n\n').map((p) => <p key={p}>{p}</p>)}
          </div>
        )}
        <div>
          <p className="secondary">{section.instruction}</p>
          {section.questions.map((q, i) => {
            const n = offsets[tab] + i
            return (
              <Choices
                key={n}
                name={`s${n}`}
                lang="en"
                number={n + 1}
                question={q}
                value={session.answers[n]}
                result={grade?.results[n]}
                disabled={locked}
                onChange={(v) => setSession({ ...session, answers: session.answers.with(n, v) })}
              >
                {q.audio && <Audio lines={q.audio} reveal={Boolean(grade)} />}
              </Choices>
            )
          })}
        </div>
      </div>
      {tab < sections.length - 1 && (
        <button className="button" onClick={() => { setTab(tab + 1); window.scrollTo(0, 0) }}>
          Lanjut ke {sections[tab + 1].title}
        </button>
      )}
    </div>
  )
}

function Audio({ lines, reveal }: { lines: string[]; reveal: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const play = () => {
    setPlaying(true)
    speak(lines).catch(() => setFailed(true)).finally(() => setPlaying(false))
  }
  return (
    <div className="audio">
      <button type="button" className="button small" onClick={play}>
        <Volume2 size={16} strokeWidth={1.5} /> {playing ? 'Memutar' : 'Putar percakapan'}
      </button>
      {failed && <p className="muted">Browser ini tidak bisa memutar suara bahasa Inggris, jadi transkripnya ditampilkan.</p>}
      {(failed || reveal) && (
        <div className="transcript" lang="en">
          {lines.map((l, i) => <p key={l}>{i % 2 ? 'Woman' : 'Man'}: {l}</p>)}
        </div>
      )}
    </div>
  )
}
