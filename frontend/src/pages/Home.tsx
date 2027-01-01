import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Course } from '../api.ts'
import { LayerStack } from '../components/LayerStack.tsx'
import type { Progress } from '../storage.ts'

const SHOWN = 6

const PREVIEWS = [
  { id: 'devops', note: 'Layer image Docker' },
  { id: 'toefl', note: 'Soal Structure' },
  { id: 'english', note: 'Dialog standup' },
]

export function Home({ courses, progress }: { courses: Course[]; progress: Progress }) {
  const [active, setActive] = useState('devops')
  const lessons = courses.flatMap((c) => c.lessons.map((lesson) => ({ key: `${c.id}/${lesson.id}`, lesson })))
  const last = lessons.find((l) => l.key === progress.last)
  const activeCourse = courses.find((c) => c.id === active)!
  const facts = [
    [lessons.length, 'materi dalam tiga jalur'],
    [lessons.reduce((n, l) => n + l.lesson.quiz.length, 0), 'soal kuis dengan pembahasan'],
    [lessons.reduce((n, l) => n + (l.lesson.dialog?.filter((d) => d.you).length ?? 0), 0), 'kalimat untuk latihan bicara'],
  ] as const

  return (
    <>
      <title>Titian: belajar DevOps, TOEFL, dan Inggris</title>
      <section className="band">
        <div className="rail hero">
          <h1>Belajar DevOps, sekaligus bahasa Inggris yang dipakai di pekerjaannya</h1>
          <div>
            <p className="lead">
              Baca materi singkat, kerjakan kuisnya, lalu latih bicara untuk standup, laporan insiden, dan wawancara.
              Semua penjelasan dalam bahasa Indonesia.
            </p>
            <div className="actions">
              {last ? (
                <Link to={`/${last.key}`} className="button primary large">Lanjutkan belajar</Link>
              ) : (
                <Link to="/devops/apa-itu-devops" className="button primary large">Mulai dari materi pertama</Link>
              )}
              <Link to="/simulasi" className="button large">Coba simulasi TOEFL</Link>
            </div>
            {last && <p className="muted small-text">Terakhir dibuka: {last.lesson.title}</p>}
          </div>
          <div className="showcase">
            <div className="showcase-side">
              <h2>Cuplikan tiap jalur</h2>
              <div className="showcase-tabs">
                {PREVIEWS.map((p) => (
                  <button key={p.id} aria-pressed={active === p.id} onClick={() => setActive(p.id)}>
                    <span className="node" data-on={active === p.id} />
                    {courses.find((c) => c.id === p.id)!.title}
                    <span className="muted">{p.note}</span>
                  </button>
                ))}
              </div>
              <p className="secondary">{activeCourse.tagline}</p>
              <Link to={`/${active}`} className="button">Lihat kurikulum</Link>
            </div>
            <div className="showcase-view">
              {active === 'devops' && <LayerStack />}
              {active === 'toefl' && <ToeflPreview />}
              {active === 'english' && <DialogPreview />}
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <dl className="rail facts">
          {facts.map(([value, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="band">
        <div className="rail curricula">
          <h2>Tiga jalur, bisa dimulai dari mana saja</h2>
          <div className="curricula-grid">
            {courses.map((c) => (
              <article key={c.id}>
                <h3>{c.title}</h3>
                <p className="secondary">{c.tagline}</p>
                <ol className="route">
                  {c.lessons.slice(0, SHOWN).map((l) => {
                    const done = progress.done.includes(`${c.id}/${l.id}`)
                    return (
                      <li key={l.id}>
                        <Link to={`/${c.id}/${l.id}`}>
                          <span className="node" data-on={done} />
                          <span>{l.title}</span>
                          {done && <span className="sr">, selesai</span>}
                        </Link>
                      </li>
                    )
                  })}
                </ol>
                {c.lessons.length > SHOWN && (
                  <Link to={`/${c.id}`} className="button small">Lihat semua {c.lessons.length} materi</Link>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="rail closing">
          <div>
            <h2>Latihan interview backend dan DevOps</h2>
            <p className="secondary">
              Jawab enam pertanyaan lewat obrolan. Pewawancara menggali bagian yang belum Anda sebut, dan
              pertanyaannya berganti tiap sesi.
            </p>
          </div>
          <Link to="/interview" className="button large">
            Mulai latihan <ArrowRight size={18} strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      <section className="band">
        <div className="rail closing">
          <div>
            <h2>Ukur kesiapan TOEFL dalam 20 menit</h2>
            <p className="secondary">
              Listening, Structure, dan Reading bergaya ITP dalam satu sesi berwaktu. Ada juga paket
              lengkap 140 soal yang isinya berbeda tiap nomor, dengan perkiraan skor. Setelah selesai, tiap soal dilengkapi pembahasan.
            </p>
          </div>
          <Link to="/simulasi" className="button large">
            Buka simulasi <ArrowRight size={18} strokeWidth={1.5} />
          </Link>
        </div>
      </section>
    </>
  )
}

function ToeflPreview() {
  return (
    <div className="preview-toefl">
      <p className="preview-prompt" lang="en">The paintings in the main hall ______ by a local artist in 1920.</p>
      {['was painted', 'painting', 'were painted', 'have painted'].map((o) => (
        <div key={o} className={`choice ${o === 'were painted' ? 'right' : ''}`}>
          <span lang="en">{o}</span>
          {o === 'were painted' && <Check size={18} strokeWidth={1.5} aria-label="Jawaban benar" />}
        </div>
      ))}
      <p className="explanation">Subjeknya "the paintings", jamak, dan lukisan itu dilukis, jadi verbanya pasif.</p>
    </div>
  )
}

function DialogPreview() {
  return (
    <div className="dialog preview-dialog">
      <ol>
        <li>
          <span className="speaker">Daniel</span>
          <p lang="en">Is anything blocking you?</p>
          <p className="translation">Ada yang menghambat?</p>
        </li>
        <li className="you">
          <span className="speaker">Anda</span>
          <p lang="en">Yes, I'm still waiting <mark>for</mark> access to the <mark>staging</mark> server.</p>
          <p className="translation">Contoh hasil rekaman: terdengar 8 dari 10 kata</p>
        </li>
      </ol>
    </div>
  )
}
