import { useState } from 'react'
import { coarse } from '../core'
import { BOOKS, LINKS, POSTS } from '../data'
import { sfx } from '../sound'
import { BookViewer } from './BookViewer'

export function Shelf() {
  const [on, setOn] = useState(1)
  const [post, setPost] = useState(1)
  const [view3d, setView3d] = useState<number | null>(null)
  const pick = (i: number) => { if (i !== on) sfx.snap(); setOn(i) }
  return (
    <section className="shelf" aria-label="Reading and writing">
      <div className="books">
        <h2>Currently inspired by</h2>
        <ul>
          {BOOKS.map((b, i) => (
            <li key={b.img} data-on={on === i} style={{ ['--c' as string]: b.c, ['--t' as string]: b.t, ['--h' as string]: `${b.h}%` }}>
              <button type="button" onPointerEnter={coarse ? undefined : () => pick(i)} onFocus={() => pick(i)} onClick={() => { pick(i); sfx.tick(); setView3d(i) }} aria-label={b.title}>
                <span className="vol"><span className="spine"><em>{b.title}</em></span><span className="face"><img src={`/desk/${b.img}.webp`} alt="" draggable={false} /></span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {view3d !== null && <BookViewer index={view3d} onIndex={i => { setView3d(i); setOn(i) }} onClose={() => setView3d(null)} />}
      <div className="posts">
        <h2>{LINKS.substack ? <a href={LINKS.substack} target="_blank" rel="noreferrer">Substack ↗</a> : 'Substack'} is where I share the thoughts that don’t fit into a portfolio.</h2>
        <div className="fan">
          {POSTS.map((p, i) => (
            <button type="button" key={p.title} data-pos={(i - post + 3) % 3} onClick={() => { sfx.tick(); setPost(post === i ? (i + 1) % 3 : i) }}>
              <img src="/photos/flutes.webp" alt="" draggable={false} />
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
