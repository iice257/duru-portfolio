import { useRef } from 'react'
import Magnet from '../bits/Magnet'
import { store, view } from '../core'
import { LINKS } from '../data'
import { gl, goHome, goto } from '../gl'
import { useStore, useTick } from '../hooks'
import { sfx, toggleSound } from '../sound'
import { flipTheme } from '../theme'
import { Seal } from './Seal'

const ITEMS = [['.home', ''], ['.me', 'me'], ['.archive', 'archive'], ['.contact', 'contact']] as const
const SOCIAL = [['X', LINKS.x], ['Ig', LINKS.instagram], ['Bē', LINKS.behance], ['in', LINKS.linkedin]] as const

export function Nav() {
  const sound = useStore(s => s.sound), open = useStore(s => s.open), dark = useStore(s => s.dark)
  const nav = useRef<HTMLElement>(null), last = useRef({ y: 0, tuck: false })
  useTick(() => {
    const n = nav.current
    if (!n) return
    const top = (id: string) => document.getElementById(id)?.offsetTop ?? 1e9
    const y = view.y
    const w = gl.world?.drive
    n.dataset.dark = String(!!(store.get().open || (w && w.portal > 0.62 && w.leave < 0.62 && y < top('me') + view.h * 2)))
    const at = y >= top('contact') - view.h * 0.5 ? 3 : y >= top('archive') - view.h * 0.5 ? 2 : y >= top('me') - 10 ? 1 : 0
    n.dataset.at = String(at)
    // phones: reading down, the links fold to the one you're in; any scroll up opens them again
    const l = last.current, dy = y - l.y
    if (Math.abs(dy) > 6) { l.tuck = view.phone && dy > 0 && y > view.h * 0.6; l.y = y }
    n.dataset.tuck = String(l.tuck)
  })
  const go = (id: string) => {
    const s = store.get()
    if (s.open) gl.world ? gl.world.close() : store.set({ open: null, file: false })
    if (!id) goHome()
    else if (id === 'me') goto((document.getElementById('me')?.offsetTop ?? 0) + view.h * 1.5, 2.2)
    else goto(`#${id}`, 2)
  }
  return (
    <nav className="nav" ref={nav} data-open={!!open}>
      <ul>{ITEMS.map(([l, id]) => <li key={l}><a href={`#${id}`} onClick={e => { e.preventDefault(); go(id) }}>{l}</a></li>)}</ul>
      <Magnet padding={40} magnetStrength={3}>
        <button type="button" className="nav-seal" data-dark={dark} aria-pressed={dark} aria-label={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
          onClick={e => { const r = e.currentTarget.getBoundingClientRect(); sfx.stamp(); flipTheme(r.left + r.width / 2, r.top + r.height / 2) }}>
          <span className="flip"><Seal /></span>
        </button>
      </Magnet>
      <div className="nav-r">
        {SOCIAL.filter(([, u]) => u).map(([l, u]) => <a key={l} href={u} target="_blank" rel="noreferrer">{l}</a>)}
        <button type="button" className="sound" data-on={sound} onClick={toggleSound} aria-pressed={sound}>
          <i /><i /><i /><i /><span>sound {sound ? 'on' : 'off'}</span>
        </button>
      </div>
    </nav>
  )
}
