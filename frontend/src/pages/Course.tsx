import { Link, useParams } from 'react-router'
import type { Course } from '../api.ts'
import { NotFound } from '../App.tsx'
import type { Progress } from '../storage.ts'

export function CoursePage({ courses, progress }: { courses: Course[]; progress: Progress }) {
  const { courseId } = useParams()
  const course = courses.find((c) => c.id === courseId)
  if (!course) return <NotFound />

  const isDone = (id: string) => progress.done.includes(`${course.id}/${id}`)
  const doneCount = course.lessons.filter((l) => isDone(l.id)).length
  const next = course.lessons.find((l) => !isDone(l.id))
  const modules = [...new Set(course.lessons.map((l) => l.module))]

  return (
    <div className="rail page course">
      <title>{`${course.title} | Titian`}</title>
      <aside>
        <h1>{course.title}</h1>
        <p className="secondary">{course.tagline}</p>
        <div className="span" aria-hidden="true">
          {course.lessons.map((l) => <span key={l.id} className="node" data-on={isDone(l.id)} />)}
        </div>
        <p className="muted">{doneCount} dari {course.lessons.length} materi selesai</p>
        {next ? (
          <Link to={`/${course.id}/${next.id}`} className="button primary">
            {doneCount ? 'Lanjut ke materi berikutnya' : 'Mulai jalur ini'}
          </Link>
        ) : (
          <p>Semua materi di jalur ini sudah selesai</p>
        )}
        {course.id === 'toefl' && <Link to="/simulasi" className="button">Buka simulasi</Link>}
      </aside>
      <div className="modules">
        {modules.map((module) => (
          <section key={module ?? course.id}>
            {module && <h2>{module}</h2>}
            <ol className="lesson-list">
              {course.lessons.filter((l) => l.module === module).map((l) => (
                <li key={l.id}>
                  <Link to={`/${course.id}/${l.id}`}>
                    <span className="node" data-on={isDone(l.id)} />
                    <span className="lesson-text">
                      <strong>{l.title}</strong>
                      <span className="secondary">{l.summary}</span>
                    </span>
                    <span className="mono muted">{isDone(l.id) ? 'Selesai' : `${l.minutes} menit`}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
