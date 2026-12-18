// Duru's own footer idea: a bouncing game. Right-click (or the Modes pill on touch) picks how it plays.
import { useEffect, useRef, useState } from 'react'
import { coarse, view } from '../core'
import { useTick } from '../hooks'
import { MONO } from '../mono'
import { sfx } from '../sound'

type Ball = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; o: boolean }
type Mode = 'classic' | 'ceiling' | 'mirror' | 'versus'
type Side = 'top' | 'bottom'

const MODES: { id: Mode; name: string; note: string }[] = [
  { id: 'classic', name: 'Classic', note: 'No ceiling. Gravity brings them back.' },
  { id: 'ceiling', name: 'Ceiling', note: 'They bounce off the top.' },
  { id: 'mirror', name: 'Two pads', note: 'Your cursor moves both.' },
  { id: 'versus', name: 'Versus', note: 'Two players, one pad each.' },
]

export function Game() {
  const cv = useRef<HTMLCanvasElement>(null), num = useRef<HTMLDivElement>(null), hint = useRef<HTMLParagraphElement>(null)
  const g = useRef({
    balls: [] as Ball[], want: -1, x: 0, tx: 0, twant: -1, score: 0, best: 0, W: 0, H: 0, k: 1, squash: 0, tsquash: 0,
    flash: [] as { x: number; y: number; t: number }[], mode: 'classic' as Mode, keys: 'top' as Side, held: { l: false, r: false }, vs: [0, 0],
  })
  const mono = useRef<Path2D | null>(null)
  const [mode, setMode] = useState<Mode>('classic')
  const [keys, setKeys] = useState<Side>('top')
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)

  const say = (t: string) => { if (hint.current) hint.current.textContent = t }
  const intro = (m: Mode, k: Side) =>
    m === 'versus'
      ? coarse ? 'Each player drags their half.' : `← → move the ${k} pad, the cursor moves the ${k === 'top' ? 'bottom' : 'top'}.`
      : `${coarse ? 'Tap' : 'Click'} anywhere to drop!`

  useEffect(() => {
    const s = g.current
    s.mode = mode; s.keys = keys
    s.balls = []; s.score = 0; s.vs = [0, 0]; s.flash = []
    if (s.W) s.tx = s.twant = s.x = s.want = s.W / 2
    say(intro(mode, keys))
  }, [mode, keys])

  useEffect(() => {
    mono.current = new Path2D(MONO)
    const c = cv.current!, s = g.current
    const size = () => {
      s.W = c.clientWidth; s.H = c.clientHeight; s.k = Math.min(2, devicePixelRatio)
      c.width = s.W * s.k; c.height = s.H * s.k
      if (s.want < 0) s.want = s.x = s.tx = s.twant = s.W / 2
    }
    size()
    const o = new ResizeObserver(size)
    o.observe(c)
    const mv = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      if (e.clientY < r.top - 80 || e.clientY > r.bottom + 80) return
      const x = e.clientX - r.left
      if (s.mode !== 'versus') { s.want = x; return }
      // versus: on touch each half of the court drives its own pad; with a mouse the cursor takes the pad the keys don't
      if (e.pointerType === 'touch') { if (e.clientY < r.top + r.height / 2) s.twant = x; else s.want = x }
      else if (s.keys === 'top') s.want = x
      else s.twant = x
    }
    const inView = () => { const r = c.getBoundingClientRect(); return r.top < view.h * 0.8 && r.bottom > view.h * 0.2 }
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (s.mode !== 'versus' || !inView()) return
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') s.held.l = down
      else if (k === 'arrowright' || k === 'd') s.held.r = down
      else return
      e.preventDefault()
    }
    const kd = key(true), ku = key(false)
    addEventListener('pointermove', mv, { passive: true })
    addEventListener('keydown', kd)
    addEventListener('keyup', ku)
    return () => { o.disconnect(); removeEventListener('pointermove', mv); removeEventListener('keydown', kd); removeEventListener('keyup', ku) }
  }, [])

  useTick(dt => {
    const c = cv.current!, s = g.current
    const r = c.getBoundingClientRect()
    if (r.bottom < 0 || r.top > view.h || !mono.current) return
    const { W, H, mode: m } = s, ctx = c.getContext('2d')!
    const two = m === 'mirror' || m === 'versus'
    const pw = view.phone ? 110 : 168, ph = 15, py = H - 34, ty = 34 - ph
    const fit = (v: number) => Math.min(W - pw / 2, Math.max(pw / 2, v))

    // the keyboard pushes its pad's target along; the pads glide after their targets
    if (m === 'versus') {
      const dir = (s.held.r ? 1 : 0) - (s.held.l ? 1 : 0), sp = 1300 * dt
      if (s.keys === 'top') s.twant = fit(s.twant + dir * sp)
      else s.want = fit(s.want + dir * sp)
    }
    if (m === 'mirror') s.twant = s.want
    const ox = s.x, otx = s.tx, ease = 1 - Math.exp(-dt * 18)
    s.x += (fit(s.want) - s.x) * ease
    s.tx += (fit(s.twant) - s.tx) * ease
    const pv = (s.x - ox) / Math.max(dt, 0.001), tpv = (s.tx - otx) / Math.max(dt, 0.001)
    s.squash *= Math.exp(-dt * 10); s.tsquash *= Math.exp(-dt * 10)
    const top = view.phone ? 900 : 1250, grav = view.phone ? 1500 : 1900

    for (const b of s.balls) {
      if (m === 'classic') b.vy += grav * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt
      if (b.x < b.r || b.x > W - b.r) { b.vx = -b.vx; b.x = Math.min(W - b.r, Math.max(b.r, b.x)); b.va = -b.va; sfx.thud(0.25) }
      if (m === 'ceiling' && b.y < b.r && b.vy < 0) {
        b.y = b.r; b.vy = -b.vy
        s.flash.push({ x: b.x, y: 0, t: 1 })
        sfx.thud(0.45)
      }
      // bottom pad
      if (b.vy > 0 && b.y + b.r > py && b.y < py + 10 && Math.abs(b.x - s.x) < pw / 2 + b.r * 0.5) {
        b.y = py - b.r
        const off = Math.max(-1, Math.min(1, (b.x - s.x) / (pw / 2 + b.r * 0.5) + pv * 0.0004))
        if (m === 'classic') {
          // enough lift to reach the upper part of the court, steered by where it lands
          b.vy = -Math.sqrt(2 * grav * H * (0.72 + Math.random() * 0.12))
          b.vx = off * 520 + pv * 0.15
        } else {
          const sp = Math.min(top, Math.hypot(b.vx, b.vy) * 1.04), ang = off * 1.05
          b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp
        }
        b.va = b.vx / b.r
        s.score++
        s.squash = 1
        sfx.bounce(Math.min(6, s.balls.length))
      }
      // top pad
      if (two && b.vy < 0 && b.y - b.r < ty + ph && b.y > ty - 10 && Math.abs(b.x - s.tx) < pw / 2 + b.r * 0.5) {
        b.y = ty + ph + b.r
        const off = Math.max(-1, Math.min(1, (b.x - s.tx) / (pw / 2 + b.r * 0.5) + tpv * 0.0004))
        const sp = Math.min(top, Math.hypot(b.vx, b.vy) * 1.04), ang = off * 1.05
        b.vx = Math.sin(ang) * sp; b.vy = Math.cos(ang) * sp
        b.va = b.vx / b.r
        s.score++
        s.tsquash = 1
        sfx.bounce(Math.min(6, s.balls.length))
      }
    }
    for (const f of s.flash) f.t -= dt * 3
    s.flash = s.flash.filter(f => f.t > 0)

    const before = s.balls.length
    const out = (b: Ball) => b.y > H + 80 || (two && b.y < -80)
    if (m === 'versus') for (const b of s.balls) if (out(b)) {
      // a seal past a pad is a point for the other side: [top player, bottom player]
      s.vs[b.y < 0 ? 1 : 0]++
      s.flash.push({ x: b.x, y: b.y < 0 ? 0 : H - 4, t: 1 })
      sfx.thud(0.5)
    }
    s.balls = s.balls.filter(b => !out(b))
    if (m === 'versus') {
      const t = `${s.vs[0]}:${s.vs[1]}`
      if (num.current!.textContent !== t) num.current!.textContent = t
    } else {
      if (before && !s.balls.length) { s.best = Math.max(s.best, s.score); s.score = 0; say(`Best ${s.best}. Go again.`) }
      if (num.current!.textContent !== String(s.score)) num.current!.textContent = String(s.score)
    }

    ctx.setTransform(s.k, 0, 0, s.k, 0, 0)
    ctx.clearRect(0, 0, W, H)
    for (const b of s.balls) {
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.fillStyle = b.o ? '#f7931e' : '#111'
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill()
      const k = (b.r * 1.22) / 196
      ctx.scale(k, k)
      ctx.translate(-98, -98)
      ctx.fillStyle = b.o ? '#111' : '#fff'
      ctx.fill(mono.current, 'evenodd')
      ctx.restore()
    }
    for (const f of s.flash) {
      ctx.fillStyle = `rgba(247,147,30,${f.t})`
      ctx.beginPath(); ctx.roundRect(f.x - 60 * (2 - f.t), f.y, 120 * (2 - f.t), 4, 2); ctx.fill()
    }
    ctx.fillStyle = '#f7931e'
    ctx.beginPath()
    ctx.roundRect(s.x - pw / 2 - s.squash * 8, py + s.squash * 5, pw + s.squash * 16, ph - s.squash * 4, 8)
    ctx.fill()
    if (two) {
      ctx.fillStyle = m === 'versus' ? '#111' : '#f7931e'
      ctx.beginPath()
      ctx.roundRect(s.tx - pw / 2 - s.tsquash * 8, ty - s.tsquash, pw + s.tsquash * 16, ph - s.tsquash * 4, 8)
      ctx.fill()
    }
  })

  // a new seal: in classic it just falls; otherwise it shoots off at an angle, towards the top (or either pad in versus)
  const launch = (m: Mode) => {
    if (m === 'classic') return { vx: (Math.random() - 0.5) * 160, vy: 0 }
    const sp = view.phone ? 520 : 700, a = (Math.random() - 0.5) * 1.1
    const dir = m === 'versus' && Math.random() < 0.5 ? 1 : -1
    return { vx: Math.sin(a) * sp, vy: Math.cos(a) * sp * dir }
  }
  const drop = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    if (menu) { setMenu(null); return }
    const r = cv.current!.getBoundingClientRect(), s = g.current
    if (s.mode !== 'versus') s.want = e.clientX - r.left
    if (s.balls.length > 11) return
    const y = s.mode === 'mirror' || s.mode === 'versus' ? Math.min(Math.max(e.clientY - r.top, s.H * 0.3), s.H * 0.7) : Math.min(e.clientY - r.top, s.H * 0.55)
    s.balls.push({ x: e.clientX - r.left, y, ...launch(s.mode), a: 0, va: 3, r: view.phone ? 22 : 30, o: s.balls.length % 3 === 2 })
    sfx.snap()
    if (s.mode !== 'versus') say('Keep them up.')
  }
  const open = (e: React.MouseEvent) => {
    e.preventDefault()
    const r = (e.currentTarget.closest('.game') as HTMLElement).getBoundingClientRect()
    sfx.tick()
    setMenu({ x: Math.min(e.clientX - r.left, r.width - 260), y: Math.min(e.clientY - r.top, r.height - 320) })
  }
  const pick = (m: Mode) => { sfx.snap(); setMode(m); if (m !== 'versus' || coarse) setMenu(null) }

  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [menu])

  return (
    <div className="game" data-mode={mode} onContextMenu={open}>
      <div className="count" ref={num} aria-hidden="true">0</div>
      <p className="hint" ref={hint}>{intro(mode, keys)}</p>
      <canvas ref={cv} onPointerDown={drop} aria-label="Bouncing game: click to drop seals and keep them in play with the paddle. Right-click for modes." />
      {coarse ? (
        <button type="button" className="modes-pill" onClick={e => { e.stopPropagation(); open(e) }}>Modes</button>
      ) : (
        <p className="modes-note">right-click for modes</p>
      )}
      {menu && (
        <div className="modes" role="menu" style={{ left: Math.max(8, menu.x), top: Math.max(8, menu.y) }} onPointerDown={e => e.stopPropagation()} onContextMenu={e => { e.preventDefault(); e.stopPropagation() }}>
          {MODES.map(o => (
            <button key={o.id} type="button" role="menuitemradio" aria-checked={mode === o.id} onClick={() => pick(o.id)}>
              <b>{o.name}</b><span>{o.note}</span>
            </button>
          ))}
          {mode === 'versus' && !coarse && (
            <div className="keys">
              <span>Keys move</span>
              {(['top', 'bottom'] as Side[]).map(k => (
                <button key={k} type="button" aria-pressed={keys === k} onClick={() => { sfx.tick(); setKeys(k); setMenu(null) }}>{k}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
