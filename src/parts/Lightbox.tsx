// A photo off the wheel, full screen. The camera pushes in from where the photo sat, and pulls back out to it.
import { useCallback, useEffect, useRef, useState } from 'react'
import { lenis, reduced, view } from '../core'
import { sfx } from '../sound'

export type Shot = { src: string; from: () => { x: number; y: number; w: number; h: number; a: number } }

const fit = (w: number, h: number) => {
  const pad = view.phone ? 12 : 56
  const s = Math.min((view.w - pad * 2) / w, (view.h - pad * 2 - (view.phone ? 60 : 0)) / h)
  return { w: w * s, h: h * s }
}

export function Lightbox({ shots, start, onClose, stage }: { shots: Shot[]; start: number; onClose: () => void; stage: HTMLElement | null }) {
  const [i, setI] = useState(start)
  const img = useRef<HTMLImageElement>(null), back = useRef<HTMLDivElement>(null)
  const closing = useRef(false), size = useRef({ w: 1, h: 1 })
  const n = shots.length

  /** the transform that puts the full-screen photo back where it sits on the wheel */
  const home = (k: number) => {
    const f = shots[k].from(), { w, h } = size.current
    const dx = f.x - view.w / 2, dy = f.y - view.h / 2
    return `translate(${dx}px, ${dy}px) rotate(${f.a}rad) scale(${f.w / w}, ${f.h / h})`
  }

  const layout = (el: HTMLImageElement) => {
    const r = el.naturalWidth && el.naturalHeight ? fit(el.naturalWidth, el.naturalHeight) : fit(4, 3)
    size.current = r
    el.style.width = `${r.w}px`; el.style.height = `${r.h}px`
  }

  // in: from the wheel to the middle of the screen, with the wheel pushing in behind it
  useEffect(() => {
    lenis.stop()
    const el = img.current!
    const go = () => {
      layout(el)
      const t = reduced ? 1 : 620
      el.animate([{ transform: home(start), borderRadius: '6px' }, { transform: 'none', borderRadius: '4px' }], { duration: t, easing: 'cubic-bezier(.2, .9, .2, 1)' })
      back.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t * 0.7, fill: 'both' })
      stage?.animate([{ transform: 'scale(1)', filter: 'blur(0px)' }, { transform: 'scale(1.06)', filter: 'blur(6px)' }], { duration: t, easing: 'cubic-bezier(.2, .9, .2, 1)', fill: 'forwards' })
    }
    if (el.complete && el.naturalWidth) go(); else el.addEventListener('load', go, { once: true })
    return () => { lenis.start() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    sfx.snap()
    const t = reduced ? 1 : 520
    const el = img.current!
    el.animate([{ transform: 'none' }, { transform: home(i) }], { duration: t, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'forwards' })
    back.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t, fill: 'forwards' })
    const anim = stage?.getAnimations()[0]
    if (anim) { anim.reverse(); anim.finished.then(() => anim.cancel(), () => {}) }
    setTimeout(onClose, t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, onClose, stage])

  const step = useCallback((d: number) => {
    if (closing.current) return
    sfx.tick()
    const k = (i + d + n) % n
    const el = img.current!
    el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 40}px)` }], { duration: 160, easing: 'ease-in' }).finished.then(() => {
      setI(k)
      const show = () => { layout(el); el.animate([{ opacity: 0, transform: `translateX(${d * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2, .9, .2, 1)' }) }
      if (el.complete && el.naturalWidth) requestAnimationFrame(show); else el.addEventListener('load', show, { once: true })
    }, () => {})
  }, [i, n])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    const resize = () => layout(img.current!)
    addEventListener('keydown', key)
    addEventListener('resize', resize)
    return () => { removeEventListener('keydown', key); removeEventListener('resize', resize) }
  }, [close, step])

  // touch: swipe sideways to move along, swipe down or tap to close
  const t0 = useRef<{ x: number; y: number; t: number } | null>(null)
  const down = (e: React.PointerEvent) => { t0.current = { x: e.clientX, y: e.clientY, t: performance.now() } }
  const up = (e: React.PointerEvent) => {
    const s = t0.current
    t0.current = null
    if (!s || (e.target as HTMLElement).closest('button')) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
    else if (dy > 70 || (Math.hypot(dx, dy) < 10)) close()
  }

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Photo ${(i % n) + 1} of ${n}`} onPointerDown={down} onPointerUp={up}>
      <div className="lb-back" ref={back} />
      <img ref={img} src={shots[i].src} alt="" draggable={false} />
      <button type="button" className="lb-arrow prev" onClick={() => step(-1)} aria-label="Previous photo">←</button>
      <button type="button" className="lb-arrow next" onClick={() => step(1)} aria-label="Next photo">→</button>
      <p className="lb-count">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</p>
      <button type="button" className="close lb-close" onClick={close} aria-label="Close the photo"><span>close</span><b>×</b></button>
    </div>
  )
}
