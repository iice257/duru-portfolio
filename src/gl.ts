import { lenis, reduced, store, view } from './core'
import type { World } from './world/World'

export const gl: { world: World | null; pending: { id: string; file: boolean } | null; failed: boolean } = { world: null, pending: null, failed: false }

export const goto = (el: string | HTMLElement | number, duration = 1.6) => lenis.scrollTo(el as string, { duration: reduced ? 0 : duration, force: true, easing: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
export const goHome = () => goto(0, 2.2)
export const goWork = () => goto((document.getElementById('work')?.offsetTop ?? 0) + view.h * 0.3, 2.4)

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
  lenis.scrollTo(top + view.h * 0.4, { duration: reduced ? 0 : 1.7, force: true, lock: true, easing: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), onComplete: go })
}
