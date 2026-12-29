import type { Answers, Question, Result } from '../api.ts'
import { groupQuestions } from '../questions.ts'
import { Audio } from './Audio.tsx'
import { Choices } from './Choices.tsx'

type Props = {
  questions: Question[]
  /** Urutan soal pertama di daftar ini terhadap seluruh jawaban. */
  offset?: number
  answers: Answers
  results?: Result[]
  onlyWrong?: boolean
  lang?: string
  disabled?: boolean
  onChange: (index: number, value: number) => void
}

export function QuestionList({ questions, offset = 0, answers, results, onlyWrong, lang, disabled, onChange }: Props) {
  const groups = groupQuestions(questions)
    .map((g) => ({ ...g, indexes: g.indexes.filter((i) => !(onlyWrong && results?.[offset + i].correct)) }))
    .filter((g) => g.indexes.length)

  return groups.map((g) => {
    const list = g.indexes.map((i) => {
      const n = offset + i
      const { audio } = questions[i]
      return (
        <Choices
          key={n}
          name={`soal${n}`}
          lang={lang}
          number={n + 1}
          question={questions[i]}
          value={answers[n]}
          result={results?.[n]}
          disabled={disabled}
          onChange={(v) => onChange(n, v)}
        >
          {audio && <Audio lines={audio} reveal={Boolean(results)} />}
        </Choices>
      )
    })
    const key = g.passage ?? g.talk?.[0] ?? 'lepas'
    if (g.passage)
      return (
        <div key={key} className="group with-passage">
          <div className="passage" lang="en" tabIndex={0} aria-label="Teks bacaan" role="region">
            {g.passage.split('\n\n').map((p) => <p key={p}>{p}</p>)}
          </div>
          <div>{list}</div>
        </div>
      )
    if (g.talk)
      return (
        <div key={key} className="group">
          <p className="secondary">
            Rekaman ini untuk {g.indexes.length} soal di bawah
          </p>
          <Audio lines={g.talk} reveal={Boolean(results)} />
          {list}
        </div>
      )
    return <div key={key} className="group">{list}</div>
  })
}
