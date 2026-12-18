// Light or dark. The nav stamp flips it; the choice is kept for the next visit.
import { reduced, store, view } from './core'

const KEY = 'duru-theme'

const apply = (dark: boolean) => {
  const root = document.documentElement
  root.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e0e0d' : '#ffffff')
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light') } catch { /* private mode */ }
  store.set({ dark })
}

/** flips the theme with a circle that opens from (x, y), where the stamp is */
export const flipTheme = (x = view.w / 2, y = 40) => {
  const dark = !store.get().dark
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  if (!doc.startViewTransition || reduced) { apply(dark); return }
  const r = Math.hypot(Math.max(x, view.w - x), Math.max(y, view.h - y))
  const t = doc.startViewTransition(() => apply(dark))
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  }, () => {})
}

/** a CSS colour from the current theme, for canvases */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
