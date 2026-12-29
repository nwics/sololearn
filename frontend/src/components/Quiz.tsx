import { useState } from 'react'
import { gradeLesson, type Answers, type Grade, type Lesson } from '../api.ts'
import { Choices } from './Choices.tsx'

const PASS = 0.6

export function Quiz({ courseId, lesson, onPass }: { courseId: string; lesson: Lesson; onPass: () => void }) {
  const empty: Answers = lesson.quiz.map(() => null)
  const [answers, setAnswers] = useState(empty)
  const [grade, setGrade] = useState<Grade>()
  const [status, setStatus] = useState<'ready' | 'sending' | 'failed'>('ready')
  const passed = grade && grade.correct / grade.total >= PASS

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    try {
      const result = await gradeLesson(courseId, lesson.id, answers)
      setGrade(result)
      setStatus('ready')
      if (result.correct / result.total >= PASS) onPass()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <form className="quiz" onSubmit={submit}>
      <h2>Uji pemahaman</h2>
      {lesson.quiz.map((q, i) => (
        <Choices
          key={i}
          name={`q${i}`}
          number={i + 1}
          question={q}
          value={answers[i]}
          result={grade?.results[i]}
          disabled={status === 'sending'}
          onChange={(v) => setAnswers(answers.with(i, v))}
        />
      ))}
      <div className="quiz-foot" role="status">
        {grade ? (
          <>
            <p>
              {grade.correct} dari {grade.total} benar.{' '}
              {passed ? 'Materi ini selesai.' : 'Butuh minimal 2 jawaban benar untuk menyelesaikan materi.'}
            </p>
            <button
              key="reset"
              type="button"
              className="button"
              onClick={() => {
                setGrade(undefined)
                setAnswers(empty)
              }}
            >
              Ulangi kuis
            </button>
          </>
        ) : (
          <>
            <p>{status === 'failed' ? 'Jawaban gagal dikirim. Pilihan Anda masih tersimpan, coba lagi.' : 'Pilih satu jawaban untuk tiap soal'}</p>
            <button key="submit" className="button primary" disabled={status === 'sending' || answers.includes(null)}>
              {status === 'sending' ? 'Memeriksa' : 'Periksa jawaban'}
            </button>
          </>
        )}
      </div>
    </form>
  )
}
