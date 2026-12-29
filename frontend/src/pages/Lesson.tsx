import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import type { Course } from '../api.ts'
import { NotFound } from '../App.tsx'
import { Dialog } from '../components/Dialog.tsx'
import { Quiz } from '../components/Quiz.tsx'
import type { Progress } from '../storage.ts'

type Props = {
  courses: Course[]
  progress: Progress
  onVisit: (key: string) => void
  onComplete: (key: string) => void
}

// Materi memakai `kode` di dalam kalimat dan baris kosong sebagai pemisah paragraf.
function Body({ text }: { text: string }) {
  return text.split('\n\n').map((paragraph, i) => (
    <p key={i}>{paragraph.split('`').map((part, j) => (j % 2 ? <code key={j}>{part}</code> : part))}</p>
  ))
}

export function LessonPage({ courses, progress, onVisit, onComplete }: Props) {
  const { courseId, lessonId } = useParams()
  const course = courses.find((c) => c.id === courseId)
  const index = course?.lessons.findIndex((l) => l.id === lessonId) ?? -1
  const lesson = course?.lessons[index]
  const key = `${courseId}/${lessonId}`

  useEffect(() => {
    if (lesson) onVisit(key)
  }, [lesson, key, onVisit])

  if (!course || !lesson) return <NotFound />
  const previous = course.lessons[index - 1]
  const next = course.lessons[index + 1]

  return (
    <div className="rail lesson">
      <title>{`${lesson.title} | Titian`}</title>
      <nav className="lesson-nav" aria-label={`Materi ${course.title}`}>
        <Link to={`/${course.id}`} className="lesson-nav-title">{course.title}</Link>
        <ol className="route">
          {course.lessons.map((l) => {
            const done = progress.done.includes(`${course.id}/${l.id}`)
            return (
              <li key={l.id}>
                <Link to={`/${course.id}/${l.id}`} aria-current={l === lesson ? 'page' : undefined}>
                  <span className="node" data-on={done} />
                  <span>{l.title}</span>
                  {done && <span className="sr">, selesai</span>}
                </Link>
              </li>
            )
          })}
        </ol>
      </nav>
      <article key={key} className="lesson-body">
        <p className="muted">
          <Link to={`/${course.id}`} className="back">{course.title}</Link>, materi {index + 1} dari {course.lessons.length}, {lesson.minutes} menit
        </p>
        <h1>{lesson.title}</h1>
        <p className="lead">{lesson.summary}</p>
        {lesson.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <Body text={s.body} />
            {s.code && <pre tabIndex={0}><code>{s.code}</code></pre>}
          </section>
        ))}
        {lesson.dialog && <Dialog lines={lesson.dialog} />}
        <Quiz courseId={course.id} lesson={lesson} onPass={() => onComplete(key)} />
        <nav className="pager" aria-label="Pindah materi">
          {previous && (
            <Link to={`/${course.id}/${previous.id}`} className="button">
              <ArrowLeft size={16} strokeWidth={1.5} /> {previous.title}
            </Link>
          )}
          {next && (
            <Link to={`/${course.id}/${next.id}`} className="button next">
              {next.title} <ArrowRight size={16} strokeWidth={1.5} />
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}
