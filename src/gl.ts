import { lenis, reduced, store, view } from './core'
import { sfx } from './sound'
import type { World } from './world/World'

export const gl: { world: World | null; pending: { id: string; file: boolean } | null; failed: boolean } = { world: null, pending: null, failed: false }

const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const where = (el: string | HTMLElement | number) => {
  if (typeof el === 'number') return el
  const e = typeof el === 'string' ? document.querySelector<HTMLElement>(el) : el
  return e ? e.getBoundingClientRect().top + lenis.animatedScroll : lenis.animatedScroll
}

let warping = false
/** a long trip: rush off, cut through the middle of the page in one frame, and arrive at speed.
 *  Keeps the whoosh, skips playing every heavy scene in between. */
const warp = (y: number, done?: () => void) => {
  if (warping) return
  warping = true
  const from = lenis.animatedScroll, dir = Math.sign(y - from) || 1, lead = view.h * 0.55
  const ov = document.createElement('div')
  ov.className = 'warp'
  ov.style.setProperty('--dir', String(dir))
  document.body.append(ov)
  sfx.whoosh()
  lenis.scrollTo(from + dir * lead, { duration: 0.38, force: true, lock: true, easing: t => t * t * t })
  ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.5, 0, .9, .4)', fill: 'forwards' }).finished.then(() => {
    lenis.scrollTo(y - dir * lead, { immediate: true, force: true })
    // two frames for the landing scene to settle under the cover before it is shown
    requestAnimationFrame(() => requestAnimationFrame(() => {
      lenis.scrollTo(y, { duration: 0.8, force: true, lock: true, easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { warping = false; done?.() } })
      ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.1, .6, .3, 1)', fill: 'forwards' }).finished.then(() => ov.remove(), () => ov.remove())
    }))
  }, () => { ov.remove(); warping = false })
}

/** scroll to a place. Near ones glide there; far ones warp. */
export const goto = (el: string | HTMLElement | number, duration = 1.6, done?: () => void, glide = false) => {
  const y = where(el), d = Math.abs(y - lenis.animatedScroll)
  if (reduced) { lenis.scrollTo(y, { immediate: true, force: true }); done?.(); return }
  if (glide || d < view.h * 2.2) {
    lenis.scrollTo(y, { duration: Math.min(duration, 0.7 + (d / view.h) * 0.45), force: true, lock: true, easing: inOut, onComplete: done })
    return
  }
  warp(y, done)
}
export const goHome = () => goto(0, 2.2)
// the dive from the hero into the dome is the point of the trip, so that one always glides
export const goWork = () => goto((document.getElementById('work')?.offsetTop ?? 0) + view.h * 0.3, 2.4, undefined, true)

/** from anywhere on the page: get to the dome, then pull that project out */
export const openProject = (id: string, file = false) => {
  const w = document.getElementById('work')
  if (gl.failed || !w) { store.set({ open: id, file: true }); return }
  const top = w.offsetTop, end = top + w.offsetHeight - view.h
  const go = () => {
    if (!gl.world) { gl.pending = { id, file }; return }
    gl.world.openId(id)
    if (file) setTimeout(() => store.set({ file: true }), 1100)
  }
  if (view.y >= top - 4 && view.y <= end) { go(); return }
  goto(top + view.h * 0.4, 1.7, go)
}
