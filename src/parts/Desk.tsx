// Everything on Duru's desk, dropped on the page. Pick things up, throw them.
import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import { onTick, view } from '../core'
import { useSeen } from '../hooks'
import { sfx } from '../sound'

type Item = { id: string; w: number; r: number; x: number; y: number; a: number; round?: boolean; text?: string[]; hue?: string }
// w and r: width as a share of the desk, and height / width
const ITEMS: Item[] = [
  { id: 'box', w: 0.135, r: 1.07, x: 0.16, y: -0.3, a: 0.05 },
  { id: 'love', w: 0.2, r: 1.06, x: 0.5, y: -0.35, a: -0.05 },
  { id: 'bible', w: 0.165, r: 0.8, x: 0.82, y: -0.3, a: 0.2 },
  { id: 'ball', w: 0.12, r: 1, x: 0.33, y: -0.9, a: 0, round: true },
  { id: 'camera', w: 0.165, r: 0.85, x: 0.66, y: -0.8, a: -0.15 },
  { id: 'stack', w: 0.13, r: 1.2, x: 0.9, y: -1, a: 0.2 },
  { id: 'headphones', w: 0.12, r: 1.5, x: 0.1, y: -1.1, a: -0.2 },
  { id: 'clapper', w: 0.13, r: 1.05, x: 0.52, y: -1.4, a: 0.1 },
  { id: 'figma', w: 0.075, r: 1.1, x: 0.24, y: -1.6, a: 0.4 },
  { id: 'bangs', w: 0.075, r: 1.06, x: 0.74, y: -1.5, a: 0 },
  { id: 'b1', w: 0.25, r: 0.27, x: 0.38, y: -1.9, a: 0.1, text: ['Omo you’re cooking oh 😭', 'is that what I think it is'], hue: '#e8e8ea' },
  { id: 'b2', w: 0.23, r: 0.27, x: 0.66, y: -2.2, a: -0.1, text: ['Yeahhhh it looks really', 'good for it 🔥'], hue: '#f7931e' },
  { id: 'b3', w: 0.12, r: 0.34, x: 0.5, y: -2.5, a: 0.1, text: ['Good work'], hue: '#111' },
]
const { Engine, Bodies, Body, Composite, Events, Constraint, Sleeping } = Matter

export default function Desk() {
  const [ref, seen] = useSeen<HTMLElement>()
  const els = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const el = ref.current!
    let engine: Matter.Engine | null = null
    let bodies: Matter.Body[] = []
    let grab: { c: Matter.Constraint; id: number } | null = null
    let W = 0, H = 0
    const build = () => {
      W = el.clientWidth; H = el.clientHeight
      const unit = view.phone ? W * 2.15 : Math.min(W * 1.3, 1900)
      engine = Engine.create({ gravity: { x: 0, y: 1.15, scale: 0.001 }, enableSleeping: true })
      const o = { isStatic: true, friction: 0.7 }
      Composite.add(engine.world, [Bodies.rectangle(W / 2, H + 60, W * 3, 120, o), Bodies.rectangle(-60, -H * 1.5, 120, H * 8, o), Bodies.rectangle(W + 60, -H * 1.5, 120, H * 8, o)])
      bodies = ITEMS.map((it, i) => {
        const w = it.w * unit, h = w * it.r
        const n = els.current[i]!
        n.style.width = `${w}px`
        n.style.height = `${h}px`
        n.style.setProperty('--u', `${unit / 100}px`)
        const x = Math.min(W - w / 2, Math.max(w / 2, it.x * W)), y = it.y * H * 0.75
        const opt = { angle: it.a, restitution: it.round ? 0.72 : 0.22, friction: 0.45, frictionAir: 0.012, density: it.round ? 0.0007 : 0.0012 }
        return it.round ? Bodies.circle(x, y, w / 2, opt) : Bodies.rectangle(x, y, w * 0.92, h * 0.92, { ...opt, chamfer: { radius: Math.min(w, h) * (it.text ? 0.45 : 0.14) } })
      })
      Composite.add(engine.world, bodies)
      Events.on(engine, 'collisionStart', e => {
        for (const p of e.pairs) {
          const v = Math.hypot(p.bodyA.velocity.x - p.bodyB.velocity.x, p.bodyA.velocity.y - p.bodyB.velocity.y)
          if (v > 4) { sfx.thud(v * 0.03); break }
        }
      })
    }
    const kill = () => { if (engine) { Composite.clear(engine.world, false); Engine.clear(engine); engine = null } }
    let acc = 0
    const off = onTick(dt => {
      if (!seen.current) return
      if (!engine) build()
      acc = Math.min(acc + dt * 1000, 50)
      while (acc >= 1000 / 120) { Engine.update(engine!, 1000 / 120); acc -= 1000 / 120 }
      bodies.forEach((b, i) => {
        if (b.position.y > H + 400 || Math.abs(b.position.x - W / 2) > W * 1.5) { Body.setPosition(b, { x: W / 2, y: -200 }); Body.setVelocity(b, { x: 0, y: 0 }) }
        const n = els.current[i]!
        n.style.transform = `translate3d(${b.position.x - n.offsetWidth / 2}px,${b.position.y - n.offsetHeight / 2}px,0) rotate(${b.angle}rad)`
      })
    })
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const down = (e: PointerEvent) => {
      const i = els.current.findIndex(n => n?.contains(e.target as Node))
      if (i < 0 || !engine) return
      e.preventDefault()
      const b = bodies[i], p = at(e)
      Sleeping.set(b, false)
      const c = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0.01, stiffness: 0.12, damping: 0.12 })
      Composite.add(engine.world, c)
      grab = { c, id: e.pointerId }
      els.current[i]!.style.zIndex = '5'
      el.classList.add('grabbing')
      sfx.snap()
    }
    const move = (e: PointerEvent) => { if (grab && e.pointerId === grab.id) { grab.c.pointA = at(e); bodies.forEach(b => Sleeping.set(b, false)) } }
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      if (engine) Composite.remove(engine.world, grab.c)
      const b = grab.c.bodyB!
      const s = Math.hypot(b.velocity.x, b.velocity.y)
      if (s > 38) Body.setVelocity(b, { x: (b.velocity.x / s) * 38, y: (b.velocity.y / s) * 38 })
      grab = null
      els.current.forEach(n => { if (n) n.style.zIndex = '' })
      el.classList.remove('grabbing')
    }
    let lw = innerWidth
    const rs = () => { if (Math.abs(innerWidth - lw) > 2) { lw = innerWidth; kill() } }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    addEventListener('resize', rs)
    return () => {
      off()
      kill()
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      removeEventListener('resize', rs)
    }
  }, [ref, seen])
  return (
    <section className="desk" ref={ref} aria-label="Things on Duru’s desk">
      <p className="desk-note">My desk, more or less. Pick things up, throw them.</p>
      {ITEMS.map((it, i) => (
        <div key={it.id} className={it.text ? 'thing bubble' : 'thing'} ref={n => { els.current[i] = n }} style={it.text ? { background: it.hue, color: it.hue === '#111' ? '#fff' : '#111' } : undefined}>
          {it.text ? <span>{it.text.map(t => <b key={t}>{t}</b>)}</span> : <img src={`/desk/${it.id}.webp`} alt="" draggable={false} />}
        </div>
      ))}
    </section>
  )
}
