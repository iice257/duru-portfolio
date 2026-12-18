// One frame loop, one scroll source, one pointer. Everything on the page reads from here.
import Lenis from 'lenis'

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export const coarse = matchMedia('(pointer: coarse)').matches

export const view = { w: innerWidth, h: innerHeight, y: scrollY, vy: 0, px: innerWidth / 2, py: innerHeight / 2, phone: innerWidth < 760 }
const measure = () => { view.w = document.documentElement.clientWidth; view.h = innerHeight; view.phone = view.w < 760 }
addEventListener('resize', measure)
measure()
addEventListener('pointermove', e => { view.px = e.clientX; view.py = e.clientY }, { passive: true })

export const lenis = new Lenis({ lerp: reduced ? 1 : 0.11, smoothWheel: !reduced, anchors: false })

type Fn = (dt: number, t: number) => void
const fns = new Set<Fn>()
export const onTick = (f: Fn) => { fns.add(f); return () => void fns.delete(f) }
let last = performance.now()
const loop = (now: number) => {
  lenis.raf(now)
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  view.vy = scrollY - view.y
  view.y = scrollY
  fns.forEach(f => f(dt, now / 1000))
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

/** 0..1 through a tall track that holds a sticky, viewport-high stage. */
export const progress = (el: HTMLElement) => clamp((view.y - el.offsetTop) / Math.max(1, el.offsetHeight - view.h))

export class Spring {
  v = 0
  constructor(public x: number, public t = x, public k = 170, public c = 22) {}
  step(dt: number) {
    const n = dt > 0.02 ? 3 : 2
    for (let i = 0; i < n; i++) { const h = dt / n; this.v += ((this.t - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h }
    return this.x
  }
}

// --- tiny shared state -------------------------------------------------------
export type State = { open: string | null; file: boolean; hover: string | null; sound: boolean; ready: boolean; dark: boolean }
let state: State = { open: null, file: false, hover: null, sound: false, ready: false, dark: typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' }
const subs = new Set<() => void>()
export const store = {
  get: () => state,
  set: (p: Partial<State>) => {
    if ((Object.keys(p) as (keyof State)[]).every(k => state[k] === p[k])) return
    state = { ...state, ...p }
    subs.forEach(f => f())
  },
  sub: (f: () => void) => { subs.add(f); return () => void subs.delete(f) },
}
