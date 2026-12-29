import { Square, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { speak, stopSpeaking } from '../speech.ts'

/** Satu baris berarti ceramah. Lebih dari satu berarti percakapan, laki-laki lebih dulu. */
export function Audio({ lines, reveal }: { lines: string[]; reveal: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => stopSpeaking, [])
  const play = () => {
    setPlaying(true)
    speak(lines).catch(() => setFailed(true)).finally(() => setPlaying(false))
  }
  const label = lines.length > 1 ? 'Putar percakapan' : 'Putar ceramah'
  return (
    <div className="audio">
      <button type="button" className="button small" onClick={playing ? stopSpeaking : play}>
        {playing ? <Square size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
        {playing ? 'Hentikan' : label}
      </button>
      {failed && <p className="muted">Browser ini tidak bisa memutar suara bahasa Inggris, jadi transkripnya ditampilkan.</p>}
      {(failed || reveal) && (
        <div className="transcript" lang="en">
          {lines.map((l, i) => <p key={l}>{lines.length > 1 && (i % 2 ? 'Woman: ' : 'Man: ')}{l}</p>)}
        </div>
      )}
    </div>
  )
}
