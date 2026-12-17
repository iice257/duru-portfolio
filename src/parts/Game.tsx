// Duru's own footer idea: drop seals, keep them up with the paddle.
import { useEffect, useRef } from 'react'
import { coarse, view } from '../core'
import { useTick } from '../hooks'
import { MONO } from '../mono'
import { sfx } from '../sound'

type Ball = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; o: boolean }

export function Game() {
  const cv = useRef<HTMLCanvasElement>(null), num = useRef<HTMLDivElement>(null), hint = useRef<HTMLParagraphElement>(null)
  const g = useRef({ balls: [] as Ball[], want: -1, x: 0, score: 0, best: 0, W: 0, H: 0, k: 1, squash: 0 })
  const mono = useRef<Path2D | null>(null)

  useEffect(() => {
    mono.current = new Path2D(MONO)
    const c = cv.current!, s = g.current
    const size = () => {
      s.W = c.clientWidth; s.H = c.clientHeight; s.k = Math.min(2, devicePixelRatio)
      c.width = s.W * s.k; c.height = s.H * s.k
      if (s.want < 0) s.want = s.x = s.W / 2
    }
    size()
    const o = new ResizeObserver(size)
    o.observe(c)
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); if (e.clientY > r.top - 80 && e.clientY < r.bottom + 80) s.want = e.clientX - r.left }
    addEventListener('pointermove', mv, { passive: true })
    return () => { o.disconnect(); removeEventListener('pointermove', mv) }
  }, [])

  useTick(dt => {
    const c = cv.current!, s = g.current
    const r = c.getBoundingClientRect()
    if (r.bottom < 0 || r.top > view.h || !mono.current) return
    const { W, H } = s, ctx = c.getContext('2d')!
    const pw = view.phone ? 110 : 168, ph = 15, py = H - 34
    const ox = s.x
    s.x += (Math.min(W - pw / 2, Math.max(pw / 2, s.want)) - s.x) * (1 - Math.exp(-dt * 18))
    const pv = (s.x - ox) / Math.max(dt, 0.001)
    s.squash *= Math.exp(-dt * 10)
    for (const b of s.balls) {
      b.vy += 1500 * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt
      if (b.x < b.r || b.x > W - b.r) { b.vx *= -0.8; b.x = Math.min(W - b.r, Math.max(b.r, b.x)) }
      if (b.vy > 0 && b.y + b.r > py && b.y < py + 10 && Math.abs(b.x - s.x) < pw / 2 + b.r * 0.5) {
        b.y = py - b.r
        b.vy = -Math.min(1180, Math.max(780, b.vy * 0.96))
        b.vx = Math.max(-620, Math.min(620, b.vx + (b.x - s.x) * 3.2 + pv * 0.16))
        b.va = b.vx / b.r
        s.score++
        s.squash = 1
        sfx.bounce(Math.min(6, s.balls.length))
      }
    }
    const before = s.balls.length
    s.balls = s.balls.filter(b => b.y < H + 80)
    if (before && !s.balls.length) { s.best = Math.max(s.best, s.score); s.score = 0; hint.current!.textContent = `Best ${s.best}. Go again.` }
    if (num.current!.textContent !== String(s.score)) num.current!.textContent = String(s.score)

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
    ctx.fillStyle = '#f7931e'
    ctx.beginPath()
    ctx.roundRect(s.x - pw / 2 - s.squash * 8, py + s.squash * 5, pw + s.squash * 16, ph - s.squash * 4, 8)
    ctx.fill()
  })

  const drop = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect(), s = g.current
    s.want = e.clientX - r.left
    if (s.balls.length > 11) return
    s.balls.push({ x: e.clientX - r.left, y: Math.min(e.clientY - r.top, s.H * 0.55), vx: (Math.random() - 0.5) * 160, vy: 0, a: 0, va: 3, r: view.phone ? 22 : 30, o: s.balls.length % 3 === 2 })
    sfx.snap()
    hint.current!.textContent = 'Keep them up.'
  }
  return (
    <div className="game">
      <div className="count" ref={num} aria-hidden="true">0</div>
      <p className="hint" ref={hint}>{coarse ? 'Tap' : 'Click'} anywhere to drop!</p>
      <canvas ref={cv} onPointerDown={drop} aria-label="Drop game: click to drop seals, keep them up with the paddle" />
    </div>
  )
}
