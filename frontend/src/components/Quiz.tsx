import { useState } from 'react'
import { gradeLesson, type Answers, type Grade, type Lesson } from '../api.ts'
import { QuestionList } from './QuestionList.tsx'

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
      <QuestionList
        questions={lesson.quiz}
        answers={answers}
        results={grade?.results}
        disabled={status === 'sending'}
        onChange={(i, v) => setAnswers(answers.with(i, v))}
      />
      <div className="quiz-foot" role="status">
        {grade ? (
          <>
            <p>
              {grade.correct} dari {grade.total} benar.{' '}
              {passed ? 'Materi ini selesai.' : `Butuh minimal ${Math.ceil(lesson.quiz.length * PASS)} jawaban benar untuk menyelesaikan materi.`}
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
            <p>{status === 'failed' ? 'Jawaban gagal dikirim. Pilihan Anda masih tersimpan, coba lagi.' : `${answers.filter((a) => a !== null).length} dari ${answers.length} soal terjawab`}</p>
            <button key="submit" className="button primary" disabled={status === 'sending' || answers.includes(null)}>
              {status === 'sending' ? 'Memeriksa' : 'Periksa jawaban'}
            </button>
          </>
        )}
      </div>
    </form>
  )
}
