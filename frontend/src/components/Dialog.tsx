import { Mic, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Line } from '../api.ts'
import { matchWords } from '../match.ts'
import { canListen, listen, speak, stopSpeaking } from '../speech.ts'

export function Dialog({ lines }: { lines: Line[] }) {
  const [heard, setHeard] = useState<Record<number, string>>({})
  const [recording, setRecording] = useState<number>()
  const [message, setMessage] = useState('')
  const cancel = useRef<() => void>(undefined)

  useEffect(
    () => () => {
      cancel.current?.()
      stopSpeaking()
    },
    [],
  )

  function play(text: string) {
    cancel.current?.()
    setRecording(undefined)
    setMessage('')
    speak([text]).catch(() =>
      setMessage('Browser ini tidak punya suara bahasa Inggris. Anda tetap bisa membaca dan mengucapkan dialognya.'),
    )
  }

  function record(i: number) {
    cancel.current?.()
    if (recording === i) return setRecording(undefined)
    stopSpeaking()
    setMessage('')
    setRecording(i)
    cancel.current = listen((result) => {
      setRecording(undefined)
      if ('error' in result) setMessage(result.error)
      else setHeard((h) => ({ ...h, [i]: result.heard }))
    })
  }

  return (
    <section className="dialog" aria-labelledby="dialog-title">
      <h2 id="dialog-title">Latihan dialog</h2>
      <p className="secondary">
        {canListen
          ? 'Dengarkan lawan bicara, lalu rekam giliran Anda. Kata yang tidak terdengar akan ditandai. Browser mungkin mengirim rekaman ke layanan pengenal suaranya.'
          : 'Dengarkan lawan bicara, lalu ucapkan giliran Anda. Perekaman tersedia di Chrome dan Edge.'}
      </p>
      <p className="dialog-message" role="status">{message}</p>
      <ol>
        {lines.map((line, i) => {
          const words = heard[i] === undefined ? undefined : matchWords(line.text, heard[i])
          return (
            <li key={i} className={line.you ? 'you' : ''}>
              <span className="speaker">{line.speaker}</span>
              <p lang="en">
                {words
                  ? words.map((w, j) => (
                      <span key={j}>
                        {w.hit ? w.word : <mark>{w.word}</mark>}{' '}
                      </span>
                    ))
                  : line.text}
              </p>
              <p className="translation">{line.translation}</p>
              {words && (
                <p className="translation">
                  Terdengar {words.filter((w) => w.hit).length} dari {words.length} kata: <span lang="en">{heard[i]}</span>
                </p>
              )}
              <div className="line-actions">
                <button className="button small" onClick={() => play(line.text)} aria-label={`Dengarkan: ${line.text}`}>
                  <Volume2 size={16} strokeWidth={1.5} /> Dengarkan
                </button>
                {line.you && canListen && (
                  <button
                    className={`button small ${recording === i ? 'recording' : ''}`}
                    onClick={() => record(i)}
                    aria-label={`${recording === i ? 'Berhenti merekam' : 'Rekam'}: ${line.text}`}
                  >
                    <Mic size={16} strokeWidth={1.5} /> {recording === i ? 'Mendengarkan' : words ? 'Rekam lagi' : 'Rekam'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
