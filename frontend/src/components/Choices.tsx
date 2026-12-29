import { Check, X } from 'lucide-react'
import type { Question, Result } from '../api.ts'

type Props = {
  name: string
  lang?: string
  number: number
  question: Question
  value: number | null
  result?: Result
  disabled?: boolean
  onChange: (value: number) => void
  children?: React.ReactNode
}

// Bagian [seperti ini] di soal Written Expression digarisbawahi dan diberi huruf pilihannya.
const marked = (prompt: string) =>
  prompt.split(/\[(.+?)\]/).map((part, i) =>
    i % 2 ? <span key={i} className="part"><u>{part}</u><sub>{'ABCD'[(i - 1) / 2]}</sub></span> : part,
  )

export function Choices({ name, lang, number, question, value, result, disabled, onChange, children }: Props) {
  return (
    <fieldset className="question">
      <legend>
        <span className="mono muted">{number}</span>
        <span lang={lang}>{marked(question.prompt)}</span>
      </legend>
      {children}
      {question.options.map((option, i) => {
        const state = !result ? '' : i === result.answer ? 'right' : i === value ? 'wrong' : ''
        return (
          <label key={option} className={`choice ${state}`}>
            <input type="radio" name={name} checked={value === i} disabled={disabled || Boolean(result)} onChange={() => onChange(i)} />
            <span>
              <span lang={lang}>{option}</span>
              {result?.notes?.[i] && <span className="note">{result.notes[i]}</span>}
            </span>
            {state === 'right' && <Check size={18} strokeWidth={1.5} aria-label="Jawaban benar" />}
            {state === 'wrong' && <X size={18} strokeWidth={1.5} aria-label="Jawaban Anda, salah" />}
          </label>
        )
      })}
      {result && (
        <div className="explanation">
          {value === null && <p>Tidak dijawab.</p>}
          {result.explanation.split('\n\n').map((p) => <p key={p}>{p}</p>)}
        </div>
      )}
    </fieldset>
  )
}
