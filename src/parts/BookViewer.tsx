// A book pulled off the shelf: a real 3D volume you turn with a drag. A click (not a drag) puts it back.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { clamp, coarse, lenis, reduced } from '../core'
import { BOOKS } from '../data'
import { sfx } from '../sound'

type Book = (typeof BOOKS)[number]

export function BookViewer({ index, onIndex, onClose }: { index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const b: Book = BOOKS[index]
  const box = useRef<HTMLDivElement>(null)
  const [out, setOut] = useState(false)
  // rotation, spin velocity and zoom live outside React so a drag never re-renders
  const st = useRef({ ry: 90, rx: 8, vy: 0, vx: 0, z: 1, drag: false, moved: 0, lx: 0, ly: 0, idle: 0, raf: 0 })

  const close = () => {
    if (out) return
    setOut(true)
    sfx.lock()
    setTimeout(onClose, reduced ? 0 : 420)
  }

  useEffect(() => { lenis.stop(); return () => lenis.start() }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })

  // each new book arrives spine-first, the way it sat on the shelf, then turns to show its cover
  useEffect(() => {
    const s = st.current
    s.ry = reduced ? 24 : 90; s.rx = 8; s.vy = reduced ? 0 : -210; s.vx = 0; s.idle = 0
  }, [index])

  useEffect(() => {
    const s = st.current
    let last = performance.now()
    const run = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!s.drag) {
        s.ry += s.vy * dt; s.rx += s.vx * dt
        const f = Math.exp(-dt * 3.2)
        s.vy *= f; s.vx *= f
        s.idle += dt
        // left alone, it settles back towards a three-quarter view of the cover and breathes slightly
        if (s.idle > 1.2 && !reduced) {
          const home = Math.round((s.ry - 24) / 360) * 360 + 24
          s.ry += (home + Math.sin(now / 1400) * 9 - s.ry) * (1 - Math.exp(-dt * 1.4))
          s.rx += (8 - s.rx) * (1 - Math.exp(-dt * 1.4))
        }
      }
      s.rx = clamp(s.rx, -70, 70)
      box.current?.style.setProperty('transform', `scale(${s.z}) rotateX(${s.rx}deg) rotateY(${s.ry}deg)`)
      s.raf = requestAnimationFrame(run)
    }
    s.raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(s.raf)
  }, [])

  const down = (e: React.PointerEvent) => {
    const s = st.current
    s.drag = true; s.moved = 0; s.lx = e.clientX; s.ly = e.clientY; s.vx = s.vy = 0
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const s = st.current
    if (!s.drag) return
    const dx = e.clientX - s.lx, dy = e.clientY - s.ly
    s.lx = e.clientX; s.ly = e.clientY
    s.moved += Math.abs(dx) + Math.abs(dy)
    s.ry += dx * 0.45; s.rx -= dy * 0.35
    s.vy = dx * 0.45 * 60; s.vx = -dy * 0.35 * 60
    s.idle = 0
  }
  const up = () => {
    const s = st.current
    if (!s.drag) return
    s.drag = false
    if (s.moved < 6) close()
  }
  const wheel = (e: React.WheelEvent) => { const s = st.current; s.z = clamp(s.z * Math.exp(-e.deltaY * 0.0012), 0.6, 1.8); s.idle = 0 }
  const step = (d: number) => { sfx.snap(); onIndex((index + d + BOOKS.length) % BOOKS.length) }

  return createPortal(
    <div className="viewer" data-out={out} role="dialog" aria-modal="true" aria-label={b.title} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
      <div className="viewer-stage">
        <div className="book3d" ref={box} style={{ ['--c' as string]: b.c, ['--t' as string]: b.t }}>
          <div className="bf front"><img src={`/desk/${b.img}.webp`} alt="" draggable={false} /></div>
          <div className="bf back"><span>{b.title}</span></div>
          <div className="bf spine"><em>{b.title}</em></div>
          <div className="bf edge" />
          <div className="bf top" />
          <div className="bf bottom" />
        </div>
      </div>
      <div className="viewer-ui" onPointerDown={e => e.stopPropagation()}>
        <button type="button" className="arrow" aria-label="Previous book" onClick={() => step(-1)}>←</button>
        <p><b>{b.title}</b><span>Drag to turn · {coarse ? 'tap' : 'click'} to close</span></p>
        <button type="button" className="arrow" aria-label="Next book" onClick={() => step(1)}>→</button>
      </div>
    </div>,
    document.body,
  )
}
