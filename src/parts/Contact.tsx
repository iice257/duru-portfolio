import { useRef, useState } from 'react'
import CurvedLoop from '../bits/CurvedLoop'
import Magnet from '../bits/Magnet'
import VariableProximity from '../bits/VariableProximity'
import { coarse, view } from '../core'
import { EMAIL } from '../data'
import { useNear, useTick } from '../hooks'
import { MONO_WORD } from '../mono'
import { sfx } from '../sound'
import { Game } from './Game'
import { Seal } from './Seal'

type Stamp = { id: number; x: number; y: number; r: number; o: boolean }

export function Contact({ onTop }: { onTop: () => void }) {
  const [stamps, setStamps] = useState<Stamp[]>([])
  const [copied, setCopied] = useState(false)
  const pad = useRef<HTMLElement>(null), ghost = useRef<HTMLDivElement>(null)
  const n = useRef(0)
  const [loopRef, near] = useNear<HTMLDivElement>()
  const copy = () => navigator.clipboard?.writeText(EMAIL).then(() => { setCopied(true); sfx.snap(); setTimeout(() => setCopied(false), 1600) }, () => {})

  // the seal rides along under the cursor, ready to come down
  useTick(() => {
    if (coarse || !ghost.current) return
    const r = pad.current!.getBoundingClientRect()
    if (r.top > view.h || r.bottom < 0) return
    const t = document.elementFromPoint(view.px, view.py)
    const inside = !!t && pad.current!.contains(t) && !t.closest('a,button')
    ghost.current.dataset.on = String(inside)
    if (inside) ghost.current.style.transform = `translate3d(${view.px - r.left}px,${view.py - r.top}px,0)`
  })
  const stamp = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a,button')) return
    const r = pad.current!.getBoundingClientRect()
    const id = ++n.current
    setStamps(s => [...s.slice(-13), { id, x: e.clientX - r.left, y: e.clientY - r.top, r: Math.random() * 60 - 30, o: id % 4 === 0 }])
    sfx.stamp()
  }

  return (
    <section id="contact" className="contact" aria-label="Contact">
      <section className="pad" ref={pad} onClick={stamp}>
        {stamps.map(s => <span key={s.id} className="stamp" data-o={s.o} style={{ left: s.x, top: s.y, ['--r' as string]: `${s.r}deg` }}><Seal /></span>)}
        {!coarse && <div className="ghost" ref={ghost} data-on="false"><Seal /></div>}
        <p className="pre">Every great project starts with a conversation.</p>
        <h2><VariableProximity label="your move" fromFontVariationSettings="'wght' 640" toFontVariationSettings="'wght' 200" radius={260} falloff="gaussian" /></h2>
        <div className="reach">
          <Magnet padding={50} magnetStrength={4}><a className="pill dark" href={`mailto:${EMAIL}`}>Reach out</a></Magnet>
          <button type="button" className="mail" onClick={copy} aria-label="Copy the email address">
            {copied ? 'copied' : EMAIL}
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="1.6" /><path d="M11 3.2A1.4 1.4 0 0 0 9.6 2H3.6A1.6 1.6 0 0 0 2 3.6v6A1.4 1.4 0 0 0 3.2 11" /></svg>
          </button>
        </div>
        <p className="geo">6.4654° N | 3.4064°</p>
      </section>
      <Game />
      <div className="loop" ref={loopRef}>
        {near && <CurvedLoop marqueeText="C’est fini ✦ " speed={1.6} curveAmount={view.phone ? 120 : 190} fontSize={view.phone ? 150 : 96} fontWeight={650} separator="✦" separatorColor="#f7931e" interactive scrollBoost={1} />}
      </div>
      <footer>
        <svg className="half" viewBox="9 9.5 330.25 83.25" role="img" aria-label="Duru"><path d={MONO_WORD} fill="currentColor" fillRule="evenodd" /></svg>
        <div className="foot">
          <p>End of transmission. Thanks for stopping by.</p>
          <button type="button" onClick={() => { sfx.snap(); onTop() }}>Back to Top ↑</button>
          <p>Concept version. Not a live contact page.</p>
        </div>
      </footer>
    </section>
  )
}
