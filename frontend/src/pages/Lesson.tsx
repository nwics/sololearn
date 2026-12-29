import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import type { Course } from '../api.ts'
import { NotFound } from '../App.tsx'
import { Code } from '../components/Code.tsx'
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
const inline = (text: string) => text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))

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
        <div>
          <Link to={`/${course.id}`} className="lesson-nav-title">{course.title}</Link>
          {lesson.module && <p className="muted">{lesson.module}</p>}
          <ol className="route">
            {course.lessons.filter((l) => l.module === lesson.module).map((l) => {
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
        </div>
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
            {s.body.split('\n\n').map((paragraph) => <p key={paragraph}>{inline(paragraph)}</p>)}
            {s.list && <ul className="points">{s.list.map((item) => <li key={item}>{inline(item)}</li>)}</ul>}
            {s.files?.map((f) => <Code key={f.path} label={f.path} text={f.content} />)}
            {s.code && <Code text={s.code} />}
            {s.output && (
              <>
                <p className="output-label">Hasil yang diharapkan</p>
                <pre tabIndex={0} className="output">{s.output}</pre>
              </>
            )}
          </section>
        ))}
        {lesson.dialog && <Dialog lines={lesson.dialog} />}
        {lesson.sources && (
          <section className="sources">
            <h2>Sumber rujukan</h2>
            <p>
              Topiknya mengikuti sumber di bawah, penjelasannya ditulis sendiri oleh Titian. Semua sumber berbahasa
              Inggris dan sebagian kursusnya berbayar. Titian tidak berafiliasi dengan mereka.
            </p>
            <ul>
              {lesson.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    <span>{s.topic}</span>
                    <span className="muted">{s.name}</span>
                    <ExternalLink size={16} strokeWidth={1.5} aria-label="Buka di tab baru" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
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
