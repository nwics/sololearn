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

export function Choices({ name, lang, number, question, value, result, disabled, onChange, children }: Props) {
  return (
    <fieldset className="question">
      <legend>
        <span className="mono muted">{number}</span>
        <span lang={lang}>{question.prompt}</span>
      </legend>
      {children}
      {question.options.map((option, i) => {
        const state = !result ? '' : i === result.answer ? 'right' : i === value ? 'wrong' : ''
        return (
          <label key={option} className={`choice ${state}`}>
            <input type="radio" name={name} checked={value === i} disabled={disabled || Boolean(result)} onChange={() => onChange(i)} />
            <span lang={lang}>{option}</span>
            {state === 'right' && <Check size={18} strokeWidth={1.5} aria-label="Jawaban benar" />}
            {state === 'wrong' && <X size={18} strokeWidth={1.5} aria-label="Jawaban Anda, salah" />}
          </label>
        )
      })}
      {result && (
        <p className="explanation">
          {value === null && 'Tidak dijawab. '}
          {result.explanation}
        </p>
      )}
    </fieldset>
  )
}
