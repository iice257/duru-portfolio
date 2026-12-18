import { useEffect, useRef, useState } from 'react'
import DecryptedText from '../bits/DecryptedText'
import { coarse, store, view } from '../core'
import { byId, layers, PROJECTS } from '../data'
import { gl, goto } from '../gl'
import { useStore, useTick } from '../hooks'
import { sfx } from '../sound'

/** The name of whatever the lamp is on, at the foot of the dome. */
export function DomeUI() {
  const hover = useStore(s => s.hover), open = useStore(s => s.open)
  const ref = useRef<HTMLDivElement>(null)
  const [name, setName] = useState('')
  useEffect(() => { if (hover) setName(hover === 'spin' ? 'Spin it' : byId(hover).name) }, [hover])
  useTick(() => {
    const d = gl.world?.drive
    const on = !!d && d.portal > 0.93 && d.leave < 0.04 && !open
    ref.current!.dataset.on = String(on)
    ref.current!.dataset.hot = String(on && !!hover)
  })
  return (
    <div className="dome-ui" ref={ref} data-on="false">
      <div className="dome-name">{name && <DecryptedText key={name} text={name} animateOn="view" speed={26} maxIterations={7} sequential={false} />}</div>
      <div className="dome-side">
        <p className="hint">{coarse ? 'drag to turn. tap to pull one out.' : 'drag to turn. click to pull one out.'}</p>
        <button type="button" className="skip" onClick={() => { sfx.tick(); goto((document.getElementById('me')?.offsetTop ?? 0) + view.h * 1.5, 1.8) }}>Next <i aria-hidden="true">↓</i></button>
      </div>
    </div>
  )
}

export function BenchUI({ id }: { id: string }) {
  const p = byId(id), L = layers[id]
  const list = useRef<HTMLUListElement>(null), svg = useRef<SVGSVGElement>(null), rail = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null)
  const ys = useRef<number[]>([])
  const [copied, setCopied] = useState('')
  const [val, setVal] = useState(0)
  const n = PROJECTS.length, i = PROJECTS.indexOf(p)
  const step = (d: number) => { gl.world?.openId(PROJECTS[(i + d + n) % n].id) }

  useEffect(() => { ys.current = [] }, [id])
  useEffect(() => {
    const w = gl.world
    if (!w) return
    w.bench.onRatchet = setVal
    let acc = 0
    const wheel = (e: WheelEvent) => {
      if (store.get().file) return
      acc += e.deltaY * (e.deltaMode ? 16 : 1)
      if (Math.abs(acc) < 12) return
      w.bench.take(w.bench.amount + acc * 0.0011)
      acc = 0
    }
    addEventListener('wheel', wheel, { passive: true })
    return () => { removeEventListener('wheel', wheel); w.bench.hot = -1 }
  }, [])

  // callouts: a tidy column on the right, each tied to its part
  useTick(() => {
    const w = gl.world
    if (!w) return
    const b = w.bench
    const on = b.id === id && b.shown?.id === id && b.explode.x > 0.22 && b.fly.x > 0.9 && !view.phone
    root.current!.dataset.parts = String(on)
    if (!on) return
    const pts = b.anchors()
    const items = Array.from(list.current!.children) as HTMLElement[]
    const order = pts.map((q, k) => ({ k, y: q.y })).sort((a, c) => a.y - c.y)
    const gap = Math.min(40, (view.h * 0.62) / pts.length)
    const mid = order.reduce((s, o) => s + o.y, 0) / order.length
    const top = Math.max(view.h * 0.17, Math.min(view.h * 0.8 - gap * pts.length, mid - (gap * (pts.length - 1)) / 2))
    const x = view.w - Math.max(210, view.w * 0.155)
    order.forEach((o, r) => {
      const want = top + r * gap
      const y = (ys.current[o.k] = ys.current[o.k] === undefined ? want : ys.current[o.k] + (want - ys.current[o.k]) * 0.16)
      items[o.k].style.transform = `translate3d(${x}px,${y - 11}px,0)`
      const q = pts[o.k], g = svg.current!.children[o.k]
      const elbow = x - 34
      g.children[0].setAttribute('d', `M${q.x.toFixed(1)} ${q.y.toFixed(1)} L${Math.max(elbow, q.x).toFixed(1)} ${y.toFixed(1)} L${x - 10} ${y.toFixed(1)}`)
      g.children[1].setAttribute('cx', q.x.toFixed(1))
      g.children[1].setAttribute('cy', q.y.toFixed(1))
    })
  })

  const drag = (e: React.PointerEvent) => {
    if (e.type === 'pointerdown') (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    else if (!e.buttons) return
    const r = rail.current!.getBoundingClientRect()
    gl.world?.bench.take((e.clientX - r.left) / r.width)
  }
  const copy = (c: string) => {
    sfx.snap()
    navigator.clipboard?.writeText(c).then(() => { setCopied(c); setTimeout(() => setCopied(''), 1100) }, () => {})
  }

  return (
    <div className="bench" ref={root} data-parts="false" role="dialog" aria-label={p.name}>
      <svg className="bench-lines" ref={svg} aria-hidden="true">{L.layers.map((_, k) => <g key={id + k}><path /><circle r="2.6" /></g>)}</svg>
      <header className="bench-head">
        <h2 key={id}>{p.name.split(' ').map((w, k) => <span key={k}><DecryptedText text={w} animateOn="view" speed={24} maxIterations={8} /></span>)}</h2>
        <p>{p.kind}</p>
        {p.year && <p className="mono-s">{p.client}, {p.year}</p>}
        <div className="chips">
          {L.colors.map(c => <button type="button" key={c} style={{ background: c }} onClick={() => copy(c)} aria-label={`Copy ${c}`}><em>{copied === c ? 'copied' : c}</em></button>)}
        </div>
        {p.lead && <button type="button" className="pill" onClick={() => { sfx.snap(); store.set({ file: true }) }}>Open case file</button>}
      </header>
      <ul className="callouts" ref={list} key={id}>
        {L.layers.map((l, k) => (
          <li key={k} onPointerEnter={() => { if (gl.world) gl.world.bench.hot = k; sfx.tick() }} onPointerLeave={() => { if (gl.world) gl.world.bench.hot = -1 }}>
            <b>{String(k + 1).padStart(2, '0')}</b><DecryptedText text={l.label} animateOn="inViewHover" speed={30} />
          </li>
        ))}
      </ul>
      <footer className="bench-foot">
        <button type="button" className="arrow" onClick={() => step(-1)} aria-label="Previous project">←</button>
        <div className="ratchet" ref={rail} role="slider" tabIndex={0} aria-label="Take it apart" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(val * 100)} onPointerDown={drag} onPointerMove={drag}>
          <div className="teeth">{Array.from({ length: 29 }, (_, k) => <i key={k} data-on={k / 28 <= val + 0.001} data-big={k % 7 === 0} />)}</div>
          <span className="knob" style={{ left: `${val * 100}%` }} />
        </div>
        <button type="button" className="arrow" onClick={() => step(1)} aria-label="Next project">→</button>
      </footer>
      <button type="button" className="close" onClick={() => gl.world?.close()} aria-label="Put it back"><span>put it back</span><b>×</b></button>
    </div>
  )
}
