// Duru's own footer idea: drop seals, keep them up with the board.
// Black seals score 1, yellow 2, the rare purple 3, and the blue one splits into three when you catch it.
// Every point grows the board; a full board earns a second one, and once both are full the points fill the stamp
// in the corner. A full stamp is a spare life. Clicking the same spot over and over, without moving, starts to
// bring red seals. Catch one and you lose half your seals and half your board.
// Right-click (the Modes pill on touch) changes the game: Classic, Ceiling, Two pads, Versus.
// Keys work in every mode: ← → (or A D) move the board, Space drops a seal.
import { useEffect, useRef, useState } from 'react'
import { coarse, store, view } from '../core'
import { useTick } from '../hooks'
import { MONO } from '../mono'
import { sfx } from '../sound'
import { cssVar } from '../theme'
import { Mono } from './Seal'

type Kind = 'ink' | 'yellow' | 'purple' | 'split' | 'red'
type Ball = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; kind: Kind }
type Pop = { x: number; y: number; t: number; text: string; color: string }
type Mode = 'classic' | 'ceiling' | 'mirror' | 'versus'
type Side = 'top' | 'bottom'

const POINTS: Record<Kind, number> = { ink: 1, yellow: 2, purple: 3, split: 1, red: 0 }
const FILL: Record<Exclude<Kind, 'ink'>, [string, string]> = { yellow: ['#f7931e', '#111'], purple: ['#7b3fe4', '#fff'], split: ['#2f6bff', '#fff'], red: ['#e5322d', '#fff'] }
const GROW_POINTS = 50 // points to take a board from its starting length to full
const METER_BOUNCES = 100 // points to fill the stamp once both boards are full
const CAP = 12
const KEY = 'duru-game'
const MODES: { id: Mode; name: string; note: string }[] = [
  { id: 'classic', name: 'Classic', note: 'No ceiling. Gravity brings them back.' },
  { id: 'ceiling', name: 'Ceiling', note: 'No gravity. They bounce off the top.' },
  { id: 'mirror', name: 'Two pads', note: 'One hand moves a pad on top and bottom.' },
  { id: 'versus', name: 'Versus', note: 'Two players, a pad each. Get one past them.' },
]

/** 1cm at 100% zoom, measured in rem so it holds when the page is zoomed */
const cm = () => 2.3625 * parseFloat(getComputedStyle(document.documentElement).fontSize || '16')

export function Game() {
  const cv = useRef<HTMLCanvasElement>(null), num = useRef<HTMLDivElement>(null), hint = useRef<HTMLParagraphElement>(null)
  const meter = useRef<SVGCircleElement>(null), box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(!coarse) // on phones the board only takes the finger once you ask it to
  const [lives, setLives] = useState(0)
  const [meterOn, setMeterOn] = useState(false)
  const [mode, setMode] = useState<Mode>('classic')
  const [keys, setKeys] = useState<Side>('bottom')
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const g = useRef({
    balls: [] as Ball[], pops: [] as Pop[], want: 0.5, x: 0.5, twant: 0.5, tx: 0.5, score: 0, best: 0, W: 0, H: 0, k: 1,
    len: [0, 0], shown: [0, 0], boards: 1, squash: [0, 0, 0], fill: 0, lives: 0, clock: 0, spawnAt: 0, flash: 0,
    clicks: [] as { t: number; x: number; y: number }[], travel: [] as { t: number; d: number }[], lastPx: -1, lastPy: -1,
    colors: { ink: '#111', paper: '#fff' }, mode: 'classic' as Mode, keys: 'bottom' as Side, held: { l: false, r: false }, vs: [0, 0], ceil: [] as { x: number; t: number }[],
  })
  const mono = useRef<Path2D | null>(null)

  const sizes = () => {
    const s = g.current, half = s.W / 2
    const base = Math.max(84, Math.min(168, s.W * 0.11))
    const max = Math.max(base + 30, Math.min(half * 0.62, base * 2.1))
    return { base, max, min: cm() }
  }
  const save = () => { const s = g.current; try { localStorage.setItem(KEY, JSON.stringify({ fill: s.fill, lives: s.lives, best: s.best })) } catch { /* private mode */ } }
  const say = (t: string) => { if (hint.current) hint.current.textContent = t }
  const intro = (m: Mode, k: Side) =>
    m === 'versus'
      ? coarse ? 'Each player drags their own half.' : `Keys move the ${k} pad, Space serves. The mouse takes the ${k === 'top' ? 'bottom' : 'top'}.`
      : coarse ? 'Tap to drop. Drag to steer.' : 'Click anywhere to drop! Or ← → and Space.'

  useEffect(() => {
    const s = g.current
    s.mode = mode; s.keys = keys
    s.balls = []; s.pops = []; s.score = 0; s.vs = [0, 0]; s.ceil = []; s.boards = 1; s.spawnAt = 0
    s.want = s.x = s.twant = s.tx = 0.5
    if (s.W) { const { base } = sizes(); s.len = [base, 0]; s.shown = [base, 0] }
    say(intro(mode, keys))
  }, [mode, keys])

  useEffect(() => {
    mono.current = new Path2D(MONO)
    const c = cv.current!, s = g.current
    try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); s.fill = v.fill || 0; s.lives = v.lives || 0; s.best = v.best || 0 } catch { /* nothing saved */ }
    setLives(s.lives); setMeterOn(s.lives > 0 || s.fill > 0)
    const size = () => {
      s.W = c.clientWidth; s.H = c.clientHeight; s.k = Math.min(2, devicePixelRatio)
      c.width = s.W * s.k; c.height = s.H * s.k
      const { base, max } = sizes()
      if (!s.len[0]) s.len[0] = s.shown[0] = base
      s.len = s.len.map(l => (l ? Math.min(max, l) : 0))
    }
    size()
    const o = new ResizeObserver(size)
    o.observe(c)
    const paint = () => { s.colors = { ink: cssVar('--ink') || '#111', paper: cssVar('--paper') || '#fff' } }
    paint()
    const unsub = store.sub(() => requestAnimationFrame(paint))
    const mv = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      if (e.pointerType === 'mouse' && e.clientY > r.top - 80 && e.clientY < r.bottom + 80) {
        const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
        // in versus the mouse takes whichever pad the keys don't
        if (s.mode === 'versus' && s.keys === 'bottom') s.twant = x
        else s.want = x
      }
      if (s.lastPx >= 0) s.travel.push({ t: s.clock, d: Math.hypot(e.clientX - s.lastPx, e.clientY - s.lastPy) })
      s.lastPx = e.clientX; s.lastPy = e.clientY
    }
    // keys only count while the game fills most of the screen, so they never steal the page's own keys
    const inView = () => { const r = c.getBoundingClientRect(); return r.top < view.h * 0.6 && r.bottom > view.h * 0.4 }
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (!inView() || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,[contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') s.held.l = down
      else if (k === 'arrowright' || k === 'd') s.held.r = down
      else if (k === ' ') { if (down && !e.repeat) serve() }
      else return
      e.preventDefault()
    }
    const kd = key(true), ku = key(false)
    addEventListener('pointermove', mv, { passive: true })
    addEventListener('keydown', kd)
    addEventListener('keyup', ku)
    return () => { o.disconnect(); unsub(); removeEventListener('pointermove', mv); removeEventListener('keydown', kd); removeEventListener('keyup', ku) }
  }, [])

  /** where each bottom board's middle sits: one board spans the width, two boards share one hand, one per half */
  const boardX = (i: number) => {
    const s = g.current, len = s.shown[i]
    if (s.boards === 1) return Math.min(s.W - len / 2, Math.max(len / 2, s.x * s.W))
    const half = s.W / 2
    return i * half + Math.min(half - len / 2, Math.max(len / 2, s.x * half))
  }
  /** the top pad, in the two-pad modes: as long as the first bottom board */
  const topX = () => { const s = g.current, len = s.shown[0]; return Math.min(s.W - len / 2, Math.max(len / 2, s.tx * s.W)) }
  const flat = () => g.current.mode !== 'classic'
  const twoPads = () => g.current.mode === 'mirror' || g.current.mode === 'versus'

  const speed = () => (view.phone ? 520 : 700)
  const spawn = (x: number, y: number, kind: Kind, vx = (Math.random() - 0.5) * 160, vy = 0) => {
    const s = g.current
    // without gravity a seal needs a push: up towards the ceiling, or at either pad in versus
    if (flat() && vy === 0) {
      const a = (Math.random() - 0.5) * 1.1, dir = s.mode === 'versus' ? (Math.random() < 0.5 ? 1 : -1) : -1
      vx = Math.sin(a) * speed(); vy = Math.cos(a) * speed() * dir
    }
    s.balls.push({ x, y, vx, vy, a: 0, va: 3, r: view.phone ? 20 : 28, kind })
  }

  /** the next seal: mostly black, sometimes yellow, rarely purple or blue, and red when the clicking looks like spam */
  const pick = (x: number): Kind => {
    const s = g.current, now = s.clock
    s.clicks = s.clicks.filter(c => now - c.t < 10)
    s.travel = s.travel.filter(m => now - m.t < 10)
    if (s.mode !== 'versus') {
      // how hard the clicking is: recent clicks weigh more
      const heat = s.clicks.reduce((a, c) => a + Math.exp(-(now - c.t) / 10), 0)
      // how still the hand is: how far the pointer travelled over the same span
      const moved = s.travel.reduce((a, m) => a + m.d, 0)
      const still = 1 - Math.min(1, moved / Math.max(240, s.W * 0.6))
      // how tight the clicks are: the spread of the click spots
      const xs = s.clicks.map(c => c.x), mx = xs.reduce((a, v) => a + v, 0) / Math.max(1, xs.length)
      const spread = Math.sqrt(xs.reduce((a, v) => a + (v - mx) ** 2, 0) / Math.max(1, xs.length))
      const tight = 1 - Math.min(1, spread / Math.max(40, s.W * 0.08))
      // clicking right on top of your own board is the giveaway
      const onBoard = Array.from({ length: s.boards }, (_, i) => Math.abs(x - boardX(i)) < s.shown[i] * 0.75).some(Boolean) ? 1 : 0.6
      const risk = Math.min(1, Math.max(0, (heat - 4) / 4)) * (0.45 * still + 0.55 * tight) * onBoard
      if (s.clicks.length >= 6 && Math.random() < risk * 0.6) { s.clicks = s.clicks.slice(-2); return 'red' }
    }
    const r = Math.random(), lift = Math.min(0.03, s.score / 6000)
    // the blue splitter turns up once you have shown you can handle more
    if (s.score >= 15 && r > 0.94) return 'split'
    return r < 0.035 + lift ? 'purple' : r < 0.26 ? 'yellow' : 'ink'
  }

  const lose = () => {
    const s = g.current
    if (s.mode === 'versus') return
    if (s.lives > 0) {
      s.lives--; setLives(s.lives); save()
      spawn(s.W / 2, flat() ? s.H * 0.5 : -30, 'ink', 0)
      say(`A life spent. ${s.lives ? `${s.lives} left.` : 'That was the last one.'}`)
      return
    }
    s.best = Math.max(s.best, s.score); save()
    say(s.score ? `${s.score}. Best ${s.best}. Go again.` : `Best ${s.best}. Go again.`)
    s.score = 0; s.boards = 1; s.len = [sizes().base, 0]; s.spawnAt = 0
  }

  const hitRed = (b: Ball) => {
    const s = g.current, { min } = sizes()
    const keep = s.balls.filter(o => o !== b && o.kind !== 'red').sort(() => Math.random() - 0.5)
    const out = new Set(keep.slice(0, Math.floor(keep.length / 2)))
    s.balls = s.balls.filter(o => o !== b && !out.has(o))
    s.len = s.len.map(l => (l ? Math.max(min, l / 2) : 0))
    s.flash = 1
    s.pops.push({ x: b.x, y: b.y - 30, t: 0, text: 'half gone', color: '#e5322d' })
    sfx.thud(1.2)
    say('Red one. Move your hand around.')
    if (!s.balls.some(o => o.kind !== 'red')) lose()
  }

  const score = (b: Ball, i: number) => {
    const s = g.current, pts = POINTS[b.kind], { base, max } = sizes()
    s.squash[i] = 1
    if (b.kind === 'split') {
      // multiball: two more seals fan out from where the blue one landed
      for (const side of [-1, 1]) if (s.balls.length < CAP) {
        const sp = Math.hypot(b.vx, b.vy) || speed()
        s.balls.push({ x: b.x, y: b.y, vx: b.vx + side * 260, vy: b.vy - (flat() ? 0 : 60), a: 0, va: side * 4, r: b.r, kind: 'ink' })
        if (flat()) { const n = s.balls[s.balls.length - 1], k = sp / Math.hypot(n.vx, n.vy); n.vx *= k; n.vy *= k }
      }
      s.pops.push({ x: b.x, y: b.y - b.r - 30, t: 0, text: '×3', color: FILL.split[0] })
      sfx.snap()
    }
    if (s.mode === 'versus') return
    s.score += pts
    s.pops.push({ x: b.x, y: b.y - b.r - 8, t: 0, text: `+${pts}`, color: b.kind === 'ink' ? s.colors.ink : FILL[b.kind][0] })
    // each point goes into the board, then the second board (Classic only), then the stamp
    const step = (max - base) / GROW_POINTS
    for (let left = pts; left > 0; left--) {
      const open = s.len.findIndex((l, k) => k < s.boards && l < max)
      if (open >= 0) { s.len[open] = Math.min(max, s.len[open] + step); continue }
      if (s.boards === 1 && s.mode === 'classic') { s.boards = 2; s.len[1] = base; s.shown[1] = 0; say('Two boards now. One hand moves both.'); continue }
      s.fill += 1 / METER_BOUNCES
      setMeterOn(true)
      if (s.fill >= 1) { s.fill = 0; s.lives++; setLives(s.lives); sfx.stamp(); say('Stamp full. That is a spare life.') }
    }
    save()
  }

  /** a board sends a seal back: where it lands sets the angle, and every return is a little faster */
  const deflect = (b: Ball, cx: number, len: number, pv: number, up: boolean) => {
    const top = view.phone ? 900 : 1250
    const sp = Math.min(top, Math.max(speed(), Math.hypot(b.vx, b.vy) * 1.04))
    const off = Math.max(-1, Math.min(1, (b.x - cx) / (len / 2 + b.r * 0.5) + pv * 0.0004))
    const ang = off * 1.05
    b.vx = Math.sin(ang) * sp; b.vy = (up ? -1 : 1) * Math.cos(ang) * sp
    b.va = b.vx / b.r
  }

  useTick(dt => {
    const c = cv.current!, s = g.current
    const r = c.getBoundingClientRect()
    if (r.bottom < 0 || r.top > view.h || !mono.current) return
    s.clock += dt
    const { W, H, mode: m } = s, ctx = c.getContext('2d')!
    const ph = 14, py = H - 34, ty = 20, two = twoPads()

    // the keys push their board's target along; every board glides after its target
    const dir = (s.held.r ? 1 : 0) - (s.held.l ? 1 : 0)
    if (dir) {
      const d = dir * 1.25 * dt
      if (m === 'versus' && s.keys === 'top') s.twant = Math.min(1, Math.max(0, s.twant + d))
      else s.want = Math.min(1, Math.max(0, s.want + d))
    }
    if (m === 'mirror') s.twant = s.want
    const ox = [boardX(0), boardX(1)], otx = topX()
    const ease = 1 - Math.exp(-dt * 18)
    s.x += (s.want - s.x) * ease
    s.tx += (s.twant - s.tx) * ease
    for (let i = 0; i < 2; i++) s.shown[i] += (s.len[i] - s.shown[i]) * (1 - Math.exp(-dt * 8))
    for (let i = 0; i < 3; i++) s.squash[i] *= Math.exp(-dt * 10)
    const bx = [boardX(0), boardX(1)], tx = topX()
    const pv = bx.map((x, i) => (x - ox[i]) / Math.max(dt, 0.001)), tpv = (tx - otx) / Math.max(dt, 0.001)

    // heavier, busier and less predictable as the score climbs
    const sc = s.score
    const grav = m === 'classic' ? 1500 * (1 + Math.min(0.4, sc / 500)) : 0
    const wind = m === 'classic' && sc > 40 ? Math.sin(s.clock * 0.31) * Math.sin(s.clock * 0.73 + 1) * Math.min(1, (sc - 40) / 80) * 260 : 0
    const live = s.balls.filter(b => b.kind !== 'red').length
    if (m !== 'versus' && sc >= 12 && live > 0 && s.balls.length < CAP) {
      if (!s.spawnAt) s.spawnAt = s.clock + 3
      if (s.clock > s.spawnAt) {
        if (m === 'classic') spawn(40 + Math.random() * (W - 80), -30, pick(-1e4), (Math.random() - 0.5) * 440)
        else spawn(40 + Math.random() * (W - 80), H * (0.35 + Math.random() * 0.2), pick(-1e4))
        s.spawnAt = s.clock + Math.max(1.4, 6 - sc * 0.025) * (0.6 + Math.random() * 0.8)
      }
    }

    for (const b of s.balls) {
      b.vy += grav * dt
      b.vx += wind * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt
      if (b.x < b.r || b.x > W - b.r) { b.vx *= m === 'classic' ? -0.8 : -1; b.x = Math.min(W - b.r, Math.max(b.r, b.x)); if (flat()) sfx.thud(0.2) }
      if (m === 'ceiling' && b.y < b.r && b.vy < 0) { b.y = b.r; b.vy = -b.vy; s.ceil.push({ x: b.x, t: 1 }); sfx.thud(0.45) }
      // top pad
      if (two && b.vy < 0 && b.y - b.r < ty + ph && b.y > ty - 12 && Math.abs(b.x - tx) < s.shown[0] / 2 + b.r * 0.5) {
        if (b.kind === 'red') { b.y = -999; hitRed(b); continue }
        b.y = ty + ph + b.r
        deflect(b, tx, s.shown[0], tpv, false)
        s.squash[2] = 1
        score(b, 0)
        sfx.bounce(Math.min(6, s.balls.length))
        continue
      }
      if (b.vy <= 0) continue
      for (let i = 0; i < s.boards; i++) {
        const len = s.shown[i]
        if (len < 4 || !(b.y + b.r > py && b.y < py + 12 && Math.abs(b.x - bx[i]) < len / 2 + b.r * 0.5)) continue
        if (b.kind === 'red') { b.y = H + 999; hitRed(b); break }
        b.y = py - b.r
        if (m === 'classic') {
          b.vy = -Math.min(1180, Math.max(780, b.vy * 0.96)) * (sc > 80 && Math.random() < 0.12 ? 1.15 : 1)
          b.vx = Math.max(-620, Math.min(620, b.vx + (b.x - bx[i]) * 3.2 + pv[i] * 0.16 + (sc > 60 ? (Math.random() - 0.5) * 120 : 0)))
          b.va = b.vx / b.r
        } else deflect(b, bx[i], len, pv[i], true)
        score(b, i)
        sfx.bounce(Math.min(6, s.balls.length))
        break
      }
    }
    // in versus a seal past a pad scores its points for the other side: [top player, bottom player]
    if (m === 'versus') for (const b of s.balls) {
      if (b.y > H + 80 || b.y < -80) {
        const pts = Math.max(1, POINTS[b.kind]), toTop = b.y > 0
        s.vs[toTop ? 0 : 1] += pts
        s.pops.push({ x: W / 2, y: toTop ? 90 : H - 70, t: 0, text: `+${pts} ${toTop ? 'top' : 'bottom'}`, color: '#f7931e' })
        sfx.thud(0.6)
      }
    }
    const before = s.balls.some(b => b.kind !== 'red')
    s.balls = s.balls.filter(b => b.y < H + 80 && !(two && b.y < -80))
    if (before && !s.balls.some(b => b.kind !== 'red')) lose()
    const shown = m === 'versus' ? `${s.vs[0]}:${s.vs[1]}` : String(s.score)
    if (num.current!.textContent !== shown) num.current!.textContent = shown
    if (meter.current) meter.current.style.strokeDashoffset = String(1 - s.fill)
    s.flash *= Math.exp(-dt * 4)
    box.current?.style.setProperty('--flash', s.flash.toFixed(3))

    ctx.setTransform(s.k, 0, 0, s.k, 0, 0)
    ctx.clearRect(0, 0, W, H)
    if (s.boards === 2) {
      ctx.strokeStyle = s.colors.ink; ctx.globalAlpha = 0.12; ctx.setLineDash([4, 8])
      ctx.beginPath(); ctx.moveTo(W / 2, H * 0.35); ctx.lineTo(W / 2, H); ctx.stroke()
      ctx.setLineDash([]); ctx.globalAlpha = 1
    }
    for (const b of s.balls) {
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      const [bg, fg] = b.kind === 'ink' ? [s.colors.ink, s.colors.paper] : FILL[b.kind]
      if (b.kind === 'red' || b.kind === 'split') {
        ctx.strokeStyle = bg; ctx.globalAlpha = 0.35 * (0.5 + 0.5 * Math.sin(s.clock * (b.kind === 'red' ? 14 : 6))); ctx.lineWidth = 6
        ctx.beginPath(); ctx.arc(0, 0, b.r + 6, 0, 7); ctx.stroke(); ctx.globalAlpha = 1
      }
      ctx.fillStyle = bg
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill()
      const k = (b.r * 1.22) / 196
      ctx.scale(k, k)
      ctx.translate(-98, -98)
      ctx.fillStyle = fg
      ctx.fill(mono.current, 'evenodd')
      ctx.restore()
    }
    // the ceiling lights up where a seal hits it
    s.ceil = s.ceil.filter(f => (f.t -= dt * 3) > 0)
    for (const f of s.ceil) {
      ctx.fillStyle = `rgba(247,147,30,${f.t})`
      ctx.beginPath(); ctx.roundRect(f.x - 60 * (2 - f.t), 0, 120 * (2 - f.t), 4, 2); ctx.fill()
    }
    ctx.fillStyle = '#f7931e'
    for (let i = 0; i < s.boards; i++) {
      const len = s.shown[i], q = s.squash[i]
      if (len < 2) continue
      ctx.beginPath()
      ctx.roundRect(bx[i] - len / 2 - q * 8, py + q * 5, len + q * 16, ph - q * 4, 7)
      ctx.fill()
    }
    if (two) {
      const len = s.shown[0], q = s.squash[2]
      ctx.fillStyle = m === 'versus' ? s.colors.ink : '#f7931e'
      ctx.beginPath()
      ctx.roundRect(tx - len / 2 - q * 8, ty - q, len + q * 16, ph - q * 4, 7)
      ctx.fill()
    }
    ctx.font = `600 ${view.phone ? 15 : 18}px "Inter Variable", Inter, sans-serif`
    ctx.textAlign = 'center'
    s.pops = s.pops.filter(p => (p.t += dt) < 0.8)
    for (const p of s.pops) {
      ctx.globalAlpha = 1 - p.t / 0.8
      ctx.fillStyle = p.color
      ctx.fillText(p.text, p.x, p.y - p.t * 50)
    }
    ctx.globalAlpha = 1
  })

  const release = (x: number, y: number) => {
    const s = g.current
    if (s.balls.length >= CAP) return
    const kind = pick(x)
    s.clicks.push({ t: s.clock, x, y })
    spawn(x, twoPads() ? Math.min(Math.max(y, s.H * 0.3), s.H * 0.7) : Math.min(y, s.H * 0.55), kind)
    sfx.snap()
    if (kind === 'red') say('Careful. Red takes half.')
    else if (s.score === 0 && s.mode !== 'versus') say('Keep them up.')
  }
  /** Space: a seal drops over the board the keys drive (in versus, a serve from the middle) */
  function serve() {
    const s = g.current
    if (s.mode === 'versus') { release(s.W / 2 + (Math.random() - 0.5) * s.W * 0.3, s.H / 2); return }
    release(boardX(0) + (Math.random() - 0.5) * 40, s.H * 0.22)
  }

  // mouse: a click drops. touch: a short tap drops where you tapped, a drag only steers
  const tap = useRef({ x: 0, y: 0, t: 0 })
  const local = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height } }
  const steer = (p: { x: number; y: number; w: number; h: number }) => {
    const s = g.current, v = Math.min(1, Math.max(0, p.x / p.w))
    // versus on touch: each player drags in their own half
    if (s.mode === 'versus' && p.y < p.h / 2) s.twant = v
    else s.want = v
  }
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    if (menu) { setMenu(null); return }
    if (!playing) return
    const p = local(e)
    if (e.pointerType === 'mouse') { if (g.current.mode !== 'versus') g.current.want = Math.min(1, Math.max(0, p.x / p.w)); release(p.x, p.y) }
    else { steer(p); tap.current = { x: e.clientX, y: e.clientY, t: performance.now() } }
  }
  const move = (e: React.PointerEvent) => {
    if (!playing || e.pointerType === 'mouse') return
    steer(local(e))
  }
  const up = (e: React.PointerEvent) => {
    if (!playing || e.pointerType === 'mouse') return
    const t = tap.current
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12 && performance.now() - t.t < 350) { const p = local(e); release(p.x, p.y) }
  }

  const openMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    const r = box.current!.getBoundingClientRect()
    sfx.tick()
    setMenu({ x: Math.min(e.clientX - r.left, r.width - 260), y: Math.min(e.clientY - r.top, r.height - 330) })
  }
  const choose = (m: Mode) => { sfx.snap(); setMode(m); if (m !== 'versus' || coarse) setMenu(null) }
  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [menu])

  return (
    <div className="game" ref={box} data-playing={playing} data-mode={mode} onContextMenu={openMenu}>
      <div className="count" ref={num} aria-hidden="true">0</div>
      <p className="hint" ref={hint}>{intro(mode, keys)}</p>
      <div className="meter" data-on={meterOn && mode !== 'versus'} title="Fills once both boards are full. A full stamp is a spare life.">
        <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength={1} /><circle ref={meter} cx="20" cy="20" r="18" pathLength={1} className="fill" /></svg>
        <Mono />
        {lives > 0 && <b aria-label={`${lives} spare ${lives === 1 ? 'life' : 'lives'}`}>{lives}</b>}
      </div>
      <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up}
        aria-label="Drop game: drop seals and keep them up with the board. Yellow scores 2, purple 3, blue splits in three, red takes half. Arrow keys move, Space drops. Right-click for modes." />
      {coarse && !playing && <button type="button" className="pill play" onClick={() => { setPlaying(true); sfx.snap() }}>Tap to play</button>}
      {coarse && playing && <button type="button" className="done" onClick={() => setPlaying(false)}>Done</button>}
      {coarse ? (
        <button type="button" className="modes-pill" onClick={e => { e.stopPropagation(); openMenu(e) }}>Modes</button>
      ) : (
        <p className="modes-note">right-click for modes</p>
      )}
      {menu && (
        <div className="modes" role="menu" style={{ left: Math.max(8, menu.x), top: Math.max(8, menu.y) }} onPointerDown={e => e.stopPropagation()} onContextMenu={e => { e.preventDefault(); e.stopPropagation() }}>
          {MODES.map(o => (
            <button key={o.id} type="button" role="menuitemradio" aria-checked={mode === o.id} onClick={() => choose(o.id)}>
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
