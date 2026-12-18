// A wheel of photos driven by a record. Scratch the record and the photos go with it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import VariableProximity from '../bits/VariableProximity'
import { clamp, coarse, lenis, reduced, store, view } from '../core'
import { LINKS } from '../data'
import { useSeen, useTick } from '../hooks'
import { autoSound, music, sfx, toggleSound } from '../sound'
import { Lightbox, type Shot } from './Lightbox'
import { Mono, Ring } from './Seal'

const PH: [string, number][] = [['mirror', 0.56], ['desk', 0.75], ['warning', 1.32], ['laptop', 0.56], ['watch', 0.82], ['font', 1.36], ['gym', 0.56], ['room', 0.56], ['mic', 1.3], ['plates', 0.62]]
const ALL = [...PH, ...PH]
const RPM = (33.3 / 60) * Math.PI * 2
const GEAR = 0.028 // one turn of the record moves the wheel this much of a turn

export function Archive() {
  const [ref, seen] = useSeen<HTMLDivElement>()
  const wheel = useRef<HTMLDivElement>(null), disc = useRef<HTMLDivElement>(null), deck = useRef<HTMLDivElement>(null)
  const [play, setPlay] = useState(!reduced)
  const was = useRef(false)
  const s = useRef({ a: 0, v: 0, hand: false, last: 0, id: -1, mode: 'disc' as 'disc' | 'ring', x: 0, push: 0, sx: 0, sy: 0, st: 0 })
  const section = useRef<HTMLElement>(null)
  const [shot, setShot] = useState(-1)

  // one shot per photo; each flies back to whichever copy of it sits highest on the wheel
  const shots = useMemo<Shot[]>(() => PH.map(([n], k) => ({
    src: `/photos/${n}.webp`,
    from: () => {
      const figs = [k, k + PH.length].map(j => wheel.current!.children[j] as HTMLElement)
      const f = figs.map(e => ({ e, r: e.getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top)[0]
      const j = Array.prototype.indexOf.call(wheel.current!.children, f.e)
      return { x: f.r.left + f.r.width / 2, y: f.r.top + f.r.height / 2, w: f.e.offsetWidth, h: f.e.offsetHeight, a: s.current.a * GEAR + (j / ALL.length) * Math.PI * 2 }
    },
  })), [])

  useTick(dt => {
    const q = s.current
    // reaching the record starts the song; leaving it fades it out
    const r = seen.current ? deck.current!.getBoundingClientRect() : null
    const near = !!r && r.top < view.h * 0.7 && r.bottom > view.h * 0.3
    const arrived = near && !was.current
    was.current = near
    if (arrived) autoSound(() => was.current)
    music(q.v / RPM, near && play, dt)
    if (!seen.current) { if (q.v) { q.v = 0; sfx.vinyl(0, false) } return }
    if (q.hand) { q.v = q.push / Math.max(dt, 0.001); q.a += q.push; q.push = 0 }
    else {
      const target = play ? RPM : 0
      q.v += (target - q.v) * (1 - Math.exp(-dt * (Math.abs(q.v) > RPM * 1.5 ? 1.5 : 3)))
      q.a += q.v * dt + lenis.velocity * 0.004
    }
    disc.current!.style.transform = `rotate(${q.a}rad)`
    wheel.current!.style.transform = `rotate(${q.a * GEAR}rad)`
    sfx.vinyl(q.v / RPM, q.hand)
  })

  useEffect(() => {
    const el = ref.current!, q = s.current
    const ang = (e: PointerEvent) => { const r = deck.current!.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) }
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('button')) return
      q.mode = t.closest('.disc-hit') ? 'disc' : 'ring'
      q.hand = true; q.id = e.pointerId; q.last = ang(e); q.x = e.clientX; q.push = 0
      q.sx = e.clientX; q.sy = e.clientY; q.st = performance.now()
      if (q.mode === 'disc' || e.pointerType === 'mouse') e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      if (!q.hand || e.pointerId !== q.id) return
      if (q.mode === 'disc') {
        const a = ang(e)
        let d = a - q.last
        if (d > Math.PI) d -= Math.PI * 2
        if (d < -Math.PI) d += Math.PI * 2
        q.push += d
        q.last = a
      } else {
        q.push += (e.clientX - q.x) / (wheel.current!.offsetWidth / 2) / GEAR
        q.x = e.clientX
      }
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== q.id) return
      q.hand = false; q.v = clamp(q.v, -60, 60)
      // a tap on a photo, not a drag: open it
      const fig = (e.target as HTMLElement).closest?.('.wheel figure') as HTMLElement | null
      if (e.type === 'pointerup' && fig && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) < 8 && performance.now() - q.st < 450) {
        q.v = 0
        sfx.snap()
        setShot(Number(fig.dataset.i) % PH.length)
      }
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [ref])

  return (
    <section id="archive" className="archive" aria-label="Archive" ref={section}>
      <h2><VariableProximity label="They say art is subjective. Somehow, people keep agreeing on mine." fromFontVariationSettings="'wght' 380" toFontVariationSettings="'wght' 880" radius={view.phone ? 90 : 170} falloff="gaussian" /></h2>
      <p className="archive-hint">{coarse ? 'Swipe the photos or spin the record. Tap a photo to open it.' : 'Drag the photos or scratch the record. Click a photo to open it.'}</p>
      <div className="ring-stage" ref={ref}>
        <div className="wheel" ref={wheel}>
          {ALL.map(([n, r], i) => (
            <figure key={i} data-i={i} style={{ ['--a' as string]: `${(i / ALL.length) * 360}deg`, ['--r' as string]: r }}><img src={`/photos/${n}.webp`} alt="" loading="lazy" draggable={false} /></figure>
          ))}
        </div>
        <div className="deck" ref={deck}>
          <div className="platter disc-hit">
            <div className="disc-rot" ref={disc}><div className="label"><Ring /><Mono /></div></div>
            <div className="shine" />
          </div>
          <button type="button" className="arm" data-play={play} onClick={() => {
            // with the sound off, touching the arm means "let me hear it", so it turns the sound on rather than lifting the needle
            if (!store.get().sound) { toggleSound(); setPlay(true) } else { sfx.lock(); setPlay(!play) }
          }} aria-label={play ? 'Lift the needle' : 'Drop the needle'} title={play ? 'Lift the needle' : 'Drop the needle'}>
            <svg viewBox="0 0 100 260" aria-hidden="true">
              <circle cx="70" cy="34" r="27" fill="#d9d9d6" /><circle cx="70" cy="34" r="19" fill="#f4f4f2" stroke="#b9b9b5" />
              <path d="M70 34 L70 150 L38 226" fill="none" stroke="#c2c2bd" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
              <path d="M69 34 L69 150 L37 226" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
              <rect x="20" y="214" width="24" height="38" rx="4" transform="rotate(23 32 233)" fill="#1a1a1a" /><circle cx="70" cy="34" r="7" fill="#f7931e" />
            </svg>
          </button>
        </div>
        <p className="now"><span data-play={play}><i /><i /><i /></span>Currently listening to: Back Outside by BNXN</p>
      </div>
      {shot >= 0 && createPortal(<Lightbox shots={shots} start={shot} stage={ref.current} onClose={() => setShot(-1)} />, document.body)}
      {LINKS.youtube && <p className="yt"><a className="pill dark" href={LINKS.youtube} target="_blank" rel="noreferrer">check it out on YouTube</a></p>}
    </section>
  )
}
