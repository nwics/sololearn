import { useState } from 'react'

export function Code({ text, label }: { text: string; label?: string }) {
  const [status, setStatus] = useState('Salin')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Tersalin')
    } catch {
      // Clipboard hanya tersedia lewat HTTPS atau localhost.
      setStatus('Gagal, salin manual')
    }
    setTimeout(() => setStatus('Salin'), 2000)
  }

  return (
    <div className="code">
      <div className="code-head">
        <span className={label && 'mono'}>{label ?? 'Terminal'}</span>
        <button onClick={copy} aria-live="polite">
          {status}
          <span className="sr"> {label ?? 'kode'}</span>
        </button>
      </div>
      <pre tabIndex={0}><code>{text}</code></pre>
    </div>
  )
}
