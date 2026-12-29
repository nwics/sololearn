import { useCallback, useEffect, useRef, useState } from 'react'
import { getSimulations, gradeSimulation, type Grade, type Simulation } from '../api.ts'
import { QuestionList } from '../components/QuestionList.tsx'
import { estimateScore } from '../score.ts'
import { stopSpeaking } from '../speech.ts'
import { parseNumber, parseSession, read, secondsLeft, write, type Session } from '../storage.ts'

const KEY = 'titian-simulation'
const NUMBER_KEY = 'titian-paket' // nomor paket lengkap yang belum dikerjakan

// Sesi yang sedang berjalan harus memuat ulang nomor paketnya sendiri.
function firstNumber() {
  try {
    const { number } = JSON.parse(read('sessionStorage', KEY) ?? '')
    if (parseNumber(number) === number) return number
  } catch {
    // tidak ada sesi
  }
  return parseNumber(read('localStorage', NUMBER_KEY))
}

export function SimulationPage() {
  const [simulations, setSimulations] = useState<Simulation[]>()
  const [failed, setFailed] = useState(false)
  const [number, setNumber] = useState(firstNumber)
  const load = useCallback(() => {
    let current = true
    setFailed(false)
    setSimulations(undefined)
    getSimulations(number).then(
      (s) => current && setSimulations(s),
      () => current && setFailed(true),
    )
    return () => { current = false }
  }, [number])
  useEffect(load, [load])

  if (simulations)
    return (
      <>
        <title>Simulasi TOEFL | Titian</title>
        <Test simulations={simulations} number={number} onNumber={setNumber} />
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

const countOf = (sections: Simulation['sections']) => sections.reduce((n, s) => n + s.questions.length, 0)

type TestProps = { simulations: Simulation[]; number: number; onNumber: (number: number) => void }

function Test({ simulations, number, onNumber }: TestProps) {
  const [session, setSession] = useState<Session | null>(() =>
    parseSession(read('sessionStorage', KEY), Object.fromEntries(simulations.map((s) => [s.id, countOf(s.sections)]))),
  )
  const [onlyWrong, setOnlyWrong] = useState(false)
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
      setGrade(await gradeSimulation(session.id, session.number, session.answers))
      if (session.id === 'lengkap') write('localStorage', NUMBER_KEY, session.number + 1)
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

  function start({ id, minutes, sections }: Simulation) {
    autoSent.current = false
    setGrade(undefined)
    setOnlyWrong(false)
    setStatus('ready')
    setTab(0)
    setNow(Date.now())
    setSession({ id, number, deadline: Date.now() + minutes * 60_000, answers: Array(countOf(sections)).fill(null) })
    window.scrollTo(0, 0)
  }

  function next() {
    setSession(null)
    setGrade(undefined)
    onNumber(parseNumber(read('localStorage', NUMBER_KEY)))
    window.scrollTo(0, 0)
  }

  if (!session)
    return (
      <div className="rail page sim-intro">
        <h1>Simulasi bergaya TOEFL ITP</h1>
        <p className="lead">
          Paket singkat untuk mengenali seksi yang perlu dilatih. Paket lengkap mengikuti jumlah soal dan waktu ITP
          Level 1 dan memberi perkiraan skor 310 sampai 677. Tiap nomor paket lengkap berisi soal yang berbeda.
        </p>
        <div className="sim-packs">
          {simulations.map((p) => (
            <section key={p.id}>
              <h2>{p.title}{p.id === 'lengkap' && ` nomor ${number}`}</h2>
              <p className="secondary">{countOf(p.sections)} soal dalam {p.minutes} menit</p>
              <ul className="sim-parts">
                {p.sections.map((s) => (
                  <li key={s.title}><span>{s.title}</span><span className="mono muted">{s.questions.length} soal</span></li>
                ))}
              </ul>
              <button className="button primary large" onClick={() => start(p)}>Mulai {p.title.toLowerCase()}</button>
              {p.id === 'lengkap' && (
                <form
                  className="pick"
                  onSubmit={(e) => {
                    e.preventDefault()
                    onNumber(parseNumber(new FormData(e.currentTarget).get('nomor')))
                  }}
                >
                  <label htmlFor="nomor">Buka nomor lain</label>
                  <input id="nomor" name="nomor" type="number" min={1} max={9999} required defaultValue={number} />
                  <button className="button small">Buka</button>
                </form>
              )}
            </section>
          ))}
        </div>
        <ul className="rules">
          <li>Anda bebas berpindah seksi dan memutar ulang audio</li>
          <li>Jawaban salah tidak mengurangi nilai</li>
          <li>Saat waktu habis, jawaban dikirim otomatis</li>
        </ul>
      </div>
    )

  const simulation = simulations.find((s) => s.id === session.id)!
  const { sections } = simulation
  const offsets = sections.map((_, i) => countOf(sections.slice(0, i)))
  const section = sections[tab]
  const parts = grade && sections.map((s, i) => ({
    correct: grade.results.slice(offsets[i], offsets[i] + s.questions.length).filter((r) => r.correct).length,
    total: s.questions.length,
  }))
  const score = parts && estimateScore(parts)
  const unanswered = session.answers.filter((a) => a === null).length
  const locked = expired || status === 'submitting'

  return (
    <div className="rail page sim">
      {grade && parts ? (
        <header className="sim-result">
          <div className="score">
            <h1 ref={resultTitle} tabIndex={-1}>
              {score ? `Perkiraan skor ${score.total}` : `${grade.correct} dari ${grade.total} jawaban benar`}
            </h1>
            {score ? (
              <>
                <p>
                  Paket nomor {number}. Kisaran {score.low} sampai {score.high}, {score.level ? `setara level ${score.level}` : 'di bawah level A2'}.{' '}
                  {grade.correct} dari {grade.total} jawaban benar.
                </p>
                <p className="muted">
                  Dihitung dari{' '}
                  <a className="back" href="https://kulti.human.ku.ac.th/en/index.php/toefl-itp-structure/" target="_blank" rel="noreferrer">
                    tabel kisaran Universitas Kasetsart
                  </a>
                  . Tabel resmi ETS berbeda untuk tiap versi tes, jadi skor tes asli bisa berbeda. Skor ini paling berarti
                  pada percobaan pertama, sebelum Anda membaca kuncinya.
                </p>
              </>
            ) : (
              <p className="muted">Paket ini terlalu pendek untuk dihitung skornya. Kerjakan paket lengkap untuk mendapat perkiraan skor.</p>
            )}
          </div>
          <dl className="facts">
            {sections.map((s, i) => (
              <div key={s.title}>
                <dt>{s.title}</dt>
                <dd>
                  {score ? score.sections[i] : parts[i].correct}
                  {score ? (
                    <span className="muted score-count">{parts[i].correct} dari {parts[i].total} benar</span>
                  ) : (
                    <span className="muted"> / {parts[i].total}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <button className="button" onClick={() => start(simulation)}>Ulangi {simulation.title.toLowerCase()}</button>
            <button className="button" onClick={next}>{score ? 'Ke paket berikutnya' : 'Pilih paket lain'}</button>
          </div>
          {grade.correct < grade.total && (
            <label className="check">
              <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
              Tampilkan hanya soal yang salah
            </label>
          )}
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
      <div className="sim-section">
        <p className="secondary">{section.instruction}</p>
        {onlyWrong && grade?.results.slice(offsets[tab], offsets[tab] + section.questions.length).every((r) => r.correct) && (
          <p>Semua jawaban di seksi ini benar.</p>
        )}
        <QuestionList
          key={tab}
          questions={section.questions}
          offset={offsets[tab]}
          answers={session.answers}
          results={grade?.results}
          onlyWrong={onlyWrong}
          lang="en"
          disabled={locked}
          onChange={(n, v) => setSession({ ...session, answers: session.answers.with(n, v) })}
        />
      </div>
      {tab < sections.length - 1 && (
        <button className="button" onClick={() => { setTab(tab + 1); window.scrollTo(0, 0) }}>
          Lanjut ke {sections[tab + 1].title}
        </button>
      )}
    </div>
  )
}
