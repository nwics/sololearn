import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { getCourses, type Course } from './api.ts'
import { CoursePage } from './pages/Course.tsx'
import { Home } from './pages/Home.tsx'
import { InterviewPage } from './pages/Interview.tsx'
import { LessonPage } from './pages/Lesson.tsx'
import { SimulationPage } from './pages/Simulation.tsx'
import { parseProgress, read, write, type Progress } from './storage.ts'

const PROGRESS_KEY = 'titian-progress'

// Tab lain bisa sudah menambah progres, jadi gabungkan dulu dengan yang tersimpan.
const withStored = (p: Progress): Progress => ({
  ...p,
  done: [...new Set([...parseProgress(read('localStorage', PROGRESS_KEY)).done, ...p.done])],
})

export function App() {
  const [courses, setCourses] = useState<Course[]>()
  const [failed, setFailed] = useState(false)
  const [progress, setProgress] = useState(() => parseProgress(read('localStorage', PROGRESS_KEY)))
  const { pathname } = useLocation()

  const load = useCallback(() => {
    setFailed(false)
    getCourses().then(setCourses, () => setFailed(true))
  }, [])
  useEffect(load, [load])
  useEffect(() => write('localStorage', PROGRESS_KEY, progress), [progress])
  const shownPath = useRef(pathname)
  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    window.scrollTo(0, 0)
    document.getElementById('konten')?.focus({ preventScroll: true })
  }, [pathname])

  const visit = useCallback((key: string) => setProgress((p) => ({ ...withStored(p), last: key })), [])
  const complete = useCallback(
    (key: string) => setProgress((p) => withStored(p.done.includes(key) ? p : { ...p, done: [...p.done, key] })),
    [],
  )

  return (
    <>
      <a className="skip" href="#konten" onClick={(e) => {
        e.preventDefault()
        document.getElementById('konten')?.focus()
      }}>
        Lewati ke konten
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="logo">
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 17h20M6 17V8h12v9" fill="none" stroke="currentColor" strokeWidth="1.75" />
              <path d="M4 6h4v4H4zM16 6h4v4h-4z" fill="var(--accent-ink)" />
            </svg>
            Titian
          </Link>
          <nav aria-label="Utama">
            <NavLink to="/devops">DevOps</NavLink>
            <NavLink to="/toefl">TOEFL</NavLink>
            <NavLink to="/english">Inggris</NavLink>
            <NavLink to="/interview">Interview</NavLink>
          </nav>
          <Link to="/simulasi" className="button small">Simulasi TOEFL</Link>
        </div>
      </header>
      <main id="konten" tabIndex={-1}>
        {courses ? (
          <Routes>
            <Route path="/" element={<Home courses={courses} progress={progress} />} />
            <Route path="/simulasi" element={<SimulationPage />} />
            <Route path="/interview" element={<InterviewPage />} />
            <Route path="/:courseId" element={<CoursePage courses={courses} progress={progress} />} />
            <Route
              path="/:courseId/:lessonId"
              element={<LessonPage courses={courses} progress={progress} onVisit={visit} onComplete={complete} />}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        ) : failed ? (
          <div className="rail page notice" role="alert">
            <title>Titian</title>
            <h1>Materi gagal dimuat</h1>
            <p>Server tidak merespons. Periksa sambungan Anda, lalu coba lagi.</p>
            <button className="button primary" onClick={load}>Coba lagi</button>
          </div>
        ) : (
          <div className="rail page notice" role="status">
            <title>Titian</title>
            Memuat materi
          </div>
        )}
      </main>
      <footer>
        <div className="rail foot">
          <p>Progres belajar tersimpan di browser ini</p>
          <p>TOEFL adalah merek dagang ETS. Titian tidak berafiliasi dengan ETS.</p>
        </div>
      </footer>
    </>
  )
}

export function NotFound() {
  return (
    <div className="rail page notice">
      <title>Halaman tidak ditemukan | Titian</title>
      <h1>Halaman tidak ditemukan</h1>
      <p>Tautannya mungkin salah atau materinya sudah dipindah.</p>
      <Link to="/" className="button primary">Ke beranda</Link>
    </div>
  )
}
