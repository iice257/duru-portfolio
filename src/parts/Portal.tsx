// Hero, and the seal that opens like a camera iris into the rest of the site.
import { useEffect, useLayoutEffect, useRef } from 'react'
import ClickSpark, { type ClickSparkHandle } from '../bits/ClickSpark'
import VariableProximity from '../bits/VariableProximity'
import { clamp, coarse, easeInOut, lenis, progress, reduced, smooth, Spring, store, view } from '../core'
import { cells, PROJECTS } from '../data'
import { gl, goWork, openProject } from '../gl'
import { useTick } from '../hooks'
import { sfx } from '../sound'
import { Mono, Ring } from './Seal'

const HEAD = 'I’m Chris Duru. I design how brands are seen, understood and remembered.'
const BODY = [
  'I work across brand strategy, visual identity and digital experiences, helping businesses show who they are, what they stand for and why it matters.',
  'I take an idea from its first spark to the real world, and give the brand a voice people recognise.',
]

const N = 9, SEG = (Math.PI * 2) / N, INNER = 58
const COLS = (() => {
  const all = cells.map(c => c)
  const out: (typeof all)[] = [[], [], [], [], []]
  const covers = all.slice(0, PROJECTS.length), rest = all.slice(PROJECTS.length)
  covers.forEach((c, i) => out[i % 5].push(c))
  rest.slice(0, 15).forEach((c, i) => out[(i * 2 + 1) % 5].splice(1 + (i % 2), 0, c))
  return out
})()

export function Portal() {
  const track = useRef<HTMLElement>(null), hero = useRef<HTMLDivElement>(null), wall = useRef<HTMLDivElement>(null), wallIn = useRef<HTMLDivElement>(null)
  const seal = useRef<HTMLButtonElement>(null), mono = useRef<HTMLSpanElement>(null), iris = useRef<SVGGElement>(null), cue = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), spark = useRef<ClickSparkHandle>(null)
  const peek = useRef(new Spring(0, 0, 90, 11)), over = useRef(false), tilt = useRef({ x: 0, y: 0 })
  const base = useRef({ x: 0, y: 0, d: 100 })
  const copy = useRef<HTMLDivElement>(null)

  // the headline rises in word by word
  useLayoutEffect(() => {
    copy.current!.querySelectorAll<HTMLElement>('.copy-h [data-word]').forEach((w, i) => { w.style.animationDelay = `${0.1 + i * 0.045}s` })
  }, [])

  // where the seal rests, before any transform
  useEffect(() => {
    const m = () => {
      const s = seal.current!
      base.current = { x: s.offsetLeft + s.offsetWidth / 2, y: s.offsetTop + s.offsetHeight / 2, d: s.offsetWidth }
      gl.world?.resize()
    }
    m()
    const o = new ResizeObserver(m)
    o.observe(document.documentElement)
    o.observe(wrap.current!)
    return () => o.disconnect()
  }, [])

  // the 3D half loads once the hero is on screen
  useEffect(() => {
    let dead = false
    const start = async () => {
      try {
        const { World } = await import('../world/World')
        if (dead) return
        const w = new World(canvas.current!)
        w.onBolts = (x, y) => spark.current?.spark(x, y)
        await w.load()
        if (dead) return
        gl.world = w
        store.set({ ready: true })
        if (import.meta.env.DEV) Object.assign(window, { gl, store, lenis })
        if (gl.pending) { const p = gl.pending; gl.pending = null; openProject(p.id, p.file) }
        if (!over.current && view.y < 10 && !reduced) { peek.current.t = 0.75; setTimeout(() => { if (!over.current) peek.current.t = 0 }, 900) }
      } catch (e) {
        console.warn('3D is not available here', e)
        gl.failed = true
        document.documentElement.classList.add('nogl')
        store.set({ ready: true })
      }
    }
    const id = setTimeout(start, 350)
    return () => { dead = true; clearTimeout(id) }
  }, [])

  // phones have no hover, so the iris blinks by itself now and then
  useEffect(() => {
    if (!coarse || reduced) return
    const id = setInterval(() => { if (view.y < 20) { peek.current.t = 0.7; setTimeout(() => { peek.current.t = 0 }, 700) } }, 5200)
    return () => clearInterval(id)
  }, [])

  useTick((dt, t) => {
    const W = view.w, H = view.h
    const p = progress(track.current!)
    const a = easeInOut(clamp(p / 0.46)), b = easeInOut(clamp((p - 0.34) / 0.6))
    const work = document.getElementById('work')!, me = document.getElementById('me')!
    const workP = progress(work), meP = progress(me)
    const w = gl.world
    const pk = clamp(peek.current.step(dt), 0, 1) * (1 - a)
    const { x: cx, y: cy, d } = base.current
    const inHero = view.y < track.current!.offsetTop + track.current!.offsetHeight

    const tx = (W / 2 - cx) * a, ty = (H / 2 - cy) * a
    const grow = 1 + (Math.min(W, H) * (view.phone ? 0.66 : 0.5) / d - 1) * a
    const inner = ((d * INNER) / 200) * grow
    const full = Math.hypot(W, H) / 2 + 8
    const gate = clamp(Math.max(pk * 0.82, smooth(0.05, 0.8, a)))
    const r = inner * gate * (1 - b) + full * b
    const ap = r * (b > 0 ? 1 : 0.985)
    const rot = gate * 1.5 + b * 0.9 + t * 0.02
    const round = smooth(0.15, 0.9, b)
    const sc = b > 0 ? Math.max(grow, (r / inner) * grow) : grow

    if (inHero || seal.current!.style.visibility !== 'hidden') {
      const s = seal.current!
      s.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${sc})`
      const so = 1 - smooth(0.5, 0.86, b)
      s.style.opacity = String(so)
      s.style.visibility = so < 0.01 ? 'hidden' : 'visible'
      mono.current!.style.opacity = String(clamp(1 - gate * 2.4))
      mono.current!.style.transform = `rotate(${gate * 140}deg) scale(${1 - gate * 0.4})`
      blades(iris.current!, Math.min(INNER, (gate * (1 - b) + b) * INNER), rot, round)

      hero.current!.style.opacity = String(clamp(1 - a * 1.25))
      hero.current!.style.transform = `translate3d(0,${-p * H * 0.25}px,0)`
      hero.current!.style.visibility = a > 0.85 ? 'hidden' : 'visible'
      tilt.current.x += ((view.py / H - 0.5) * -5 - tilt.current.x) * 0.06
      tilt.current.y += ((view.px / W - 0.5) * 6 - tilt.current.y) * 0.06
      const wl = wall.current!
      wl.style.transform = `translate3d(0,${-p * H * 0.42}px,0)`
      wl.style.opacity = String(1 - smooth(0.1, 0.6, b))
      wl.style.visibility = b > 0.65 ? 'hidden' : 'visible'
      const z = view.phone ? 'rotateX(46deg) rotateZ(-22deg)' : `rotateX(${52 + tilt.current.x}deg) rotateZ(${-8 + tilt.current.y}deg)`
      wallIn.current!.style.transform = z
      cue.current!.style.opacity = String(clamp(1 - p * 9))
    }

    // --- the canvas behind the iris
    const el = wrap.current!
    const meEnd = me.offsetTop + me.offsetHeight - H
    const past = view.y - meEnd
    const show = (pk > 0.004 || gate > 0.004 || b > 0) && past < H
    el.style.visibility = show ? 'visible' : 'hidden'
    if (!show) return
    if (b >= 1) el.style.clipPath = 'none'
    else el.style.clipPath = hole(cx + tx, cy + ty + (track.current!.offsetTop - 0), ap, rot, round)
    el.style.transform = past > 0 ? `translate3d(0,${-past}px,0)` : 'none'
    const leave = clamp(meP / 0.3)
    const dark = 1 - smooth(0.25, 0.95, leave)
    el.style.background = `rgba(12,12,12,${dark})`
    const live = b > 0.75 && meP < 0.99
    el.style.pointerEvents = live ? 'auto' : 'none'
    if (!w) return
    Object.assign(w.drive, { portal: Math.max(smooth(0, 0.95, b), pk * 0.75, gate * 0.6 * (1 - b)), work: workP, leave, badge: clamp((meP - 0.2) / 0.34), exit: past > 0 ? past / H : 0 })
    w.frame(dt, t)
  })

  const enter = () => { over.current = true; peek.current.t = 1; sfx.tick() }
  const leave = () => { over.current = false; peek.current.t = 0 }

  return (
    <>
      <section id="home" className="hero-track" ref={track}>
        <div className="hero-stage">
          <div className="wall-wrap" ref={wall}>
            <div className="wall" ref={wallIn}>
              {COLS.map((col, i) => (
                <div className="col" key={i}>
                  {[0, 1].map(k => col.map(c => (
                    <button type="button" key={k + c.name} tabIndex={-1} aria-hidden="true" onClick={() => { sfx.snap(); openProject(c.p) }}>
                      <img src={`/thumb/${c.name}.webp`} alt="" width={480} height={320} loading={k ? 'lazy' : 'eager'} decoding="async" draggable={false} />
                    </button>
                  )))}
                </div>
              ))}
            </div>
          </div>
          <div className="hero" ref={hero}>
            <div className="copy" ref={copy}>
              <h1 className="copy-h"><VariableProximity label={HEAD} fromFontVariationSettings="'wght' 360" toFontVariationSettings="'wght' 640" radius={view.phone ? 70 : 150} falloff="gaussian" containerRef={copy} /></h1>
              <p className="copy-p">
                <VariableProximity label={BODY[0]} fromFontVariationSettings="'wght' 400" toFontVariationSettings="'wght' 600" fromColor="var(--grey)" toColor="var(--ink)" radius={90} falloff="gaussian" containerRef={copy} />
                <span className="more"> <VariableProximity label={BODY[1]} fromFontVariationSettings="'wght' 400" toFontVariationSettings="'wght' 600" fromColor="var(--grey)" toColor="var(--ink)" radius={90} falloff="gaussian" containerRef={copy} /></span>
              </p>
            </div>
            <img className="sig" src="/signature.webp" alt="Chris Duru’s signature" width={1140} height={640} />
          </div>
          <div className="cue" ref={cue} aria-hidden="true"><i /><i /><i /></div>
        </div>
      </section>
      <div className="gl" ref={wrap}>
        <canvas ref={canvas} aria-label="My work, on the inside of a dome" />
        <div className="gl-spark"><ClickSpark ref={spark} sparkColor="#f7931e" sparkCount={9} sparkRadius={34} sparkSize={11} duration={520} gravity={60} /></div>
      </div>
      <div className="seal-layer">
        <button type="button" className="seal" ref={seal} onPointerEnter={coarse ? undefined : enter} onPointerLeave={coarse ? undefined : leave} onFocus={enter} onBlur={leave} onClick={goWork} aria-label="Go inside: see the work">
          <span className="disc" />
          <Ring className="spin" />
          <svg viewBox="-100 -100 200 200" aria-hidden="true"><g ref={iris}>{Array.from({ length: N }, (_, i) => <path key={i} />)}<circle r={INNER} fill="none" stroke="currentColor" strokeWidth=".9" /></g></svg>
          <span className="mono" ref={mono}><Mono /></span>
        </button>
      </div>
    </>
  )
}

/** a nine-sided opening that turns as it grows and ends up round */
function hole(cx: number, cy: number, r: number, rot: number, round: number) {
  let s = 'polygon('
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const m = (((a - rot) % SEG) + SEG) % SEG
    const poly = Math.cos(SEG / 2) / Math.cos(m - SEG / 2)
    const q = r * (poly + (1 - poly) * round)
    s += `${i ? ',' : ''}${(cx + Math.cos(a) * q).toFixed(1)}px ${(cy + Math.sin(a) * q).toFixed(1)}px`
  }
  return `${s})`
}

function blades(g: SVGGElement, ap: number, rot: number, round: number) {
  const v = (k: number, r: number, off = 0) => { const a = rot + k * SEG + off; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}` }
  for (let k = 0; k < N; k++) {
    const e = g.children[k] as SVGPathElement
    const bow = ap + (INNER - ap) * 0
    e.setAttribute('d', `M${v(k, ap)} ${round > 0 ? `A${bow} ${bow} 0 0 1` : 'L'}${v(k + 1, ap)} L${v(k + 1, INNER, 1.25)} A${INNER} ${INNER} 0 0 0 ${v(k, INNER, 1.25)} Z`)
    const dark = store.get().dark
    const li = Math.round((dark ? 40 : 242) + 8 * Math.cos(rot + k * SEG + 2.2))
    e.setAttribute('fill', `rgb(${li},${li},${li - 2})`)
    e.setAttribute('stroke', dark ? '#000' : '#111')
    e.setAttribute('stroke-width', '.45')
    e.setAttribute('stroke-linejoin', 'round')
  }
}
