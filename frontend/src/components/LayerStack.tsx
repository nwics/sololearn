import { useState } from 'react'

// Dari atas ke bawah. "Mulai" adalah indeks layer terbawah yang ikut dibangun ulang.
const LAYERS = ['COPY . .', 'RUN npm ci', 'COPY package*.json ./', 'FROM node:22-alpine']
const CHANGES = [
  { file: 'server.js', from: 0 },
  { file: 'package.json', from: 2 },
  { file: 'node:22-alpine', from: 3 },
]
const CX = 160
const HW = 148
const HH = 60
const DEPTH = 14
const STEP = 60

export function LayerStack() {
  const [change, setChange] = useState(CHANGES[0])
  const rebuilt = (i: number) => i <= change.from

  return (
    <div className="layers">
      <div className="layers-pick" role="group" aria-label="File yang diubah">
        <span className="secondary">Anda mengubah</span>
        {CHANGES.map((c) => (
          <button key={c.file} className="key mono" aria-pressed={c === change} onClick={() => setChange(c)}>
            {c.file}
          </button>
        ))}
      </div>
      <div className="layers-view">
        <svg width="320" height="336" viewBox="0 0 320 336" aria-hidden="true">
          {LAYERS.map((_, i) => LAYERS.length - 1 - i).map((i) => {
            const y = 68 + i * STEP
            const left = CX - HW
            const right = CX + HW
            return (
              <g key={i} className={rebuilt(i) ? 'slab rebuilt' : 'slab'}>
                <path className="side-l" d={`M${left} ${y}L${CX} ${y + HH}v${DEPTH}L${left} ${y + DEPTH}z`} />
                <path className="side-r" d={`M${right} ${y}L${CX} ${y + HH}v${DEPTH}L${right} ${y + DEPTH}z`} />
                <path className="top" d={`M${CX} ${y - HH}L${right} ${y}L${CX} ${y + HH}L${left} ${y}z`} />
              </g>
            )
          })}
        </svg>
        <ol aria-live="polite">
          {LAYERS.map((layer, i) => (
            <li key={layer}>
              <code>{layer}</code>
              <span className={rebuilt(i) ? 'state rebuilt' : 'state'}>{rebuilt(i) ? 'Dibangun ulang' : 'Dari cache'}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
