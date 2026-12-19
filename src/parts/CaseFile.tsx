import { useEffect, useRef, useState } from 'react'
import VariableProximity from '../bits/VariableProximity'
import { clamp, store } from '../core'
import { byId, PROJECTS } from '../data'
import { gl } from '../gl'
import { sfx } from '../sound'

/** true when a swatch is light enough to need dark text */
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 150 }

export default function CaseFile({ id }: { id: string }) {
  const p = byId(id)
  const box = useRef<HTMLDivElement>(null)
  const [out, setOut] = useState(false)
  const withCase = PROJECTS.filter(x => x.lead)
  const next = withCase[(withCase.indexOf(p) + 1) % withCase.length]
  const close = () => {
    setOut(true)
    sfx.lock()
    setTimeout(() => store.set(gl.failed ? { open: null, file: false } : { file: false }), 480)
  }

  useEffect(() => { const b = box.current!; b.scrollTop = 0; b.focus({ preventScroll: true }) }, [id])
  // pictures drift a little inside their frames as you scroll
  useEffect(() => {
    const b = box.current!
    const run = () => {
      const h = innerHeight
      b.querySelectorAll<HTMLElement>('figure').forEach(f => {
        const r = f.getBoundingClientRect()
        if (r.bottom < 0 || r.top > h) return
        const k = clamp((h - r.top) / (h + r.height))
        f.style.setProperty('--y', `${(k - 0.5) * -7}%`)
        f.style.setProperty('--in', String(clamp((h - r.top) / (h * 0.42))))
      })
    }
    run()
    const t = setTimeout(run, 400)
    b.addEventListener('scroll', run, { passive: true })
    return () => { clearTimeout(t); b.removeEventListener('scroll', run) }
  }, [id])

  return (
    <div className="file" data-out={out} data-lenis-prevent ref={box} tabIndex={-1} role="dialog" aria-label={`${p.name} case file`}>
      <button type="button" className="close on-paper" onClick={close} aria-label="Close the case file"><span>back to the bench</span><b>×</b></button>
      <div className="file-in" key={id}>
        <header>
          <h2><VariableProximity label={p.lead ?? p.name} fromFontVariationSettings="'wght' 420" toFontVariationSettings="'wght' 850" radius={190} falloff="gaussian" /></h2>
          {p.client && (
            <dl>
              <div><dt>Client</dt><dd>{p.client}</dd></div>
              {p.year && <div><dt>Year</dt><dd>{p.year}</dd></div>}
              <div><dt>Type</dt><dd>{p.type ?? 'Brand Design'}</dd></div>
            </dl>
          )}
        </header>
        <figure className="cover"><img src={`/work/${id}/cover.webp`} alt={p.name} /></figure>
        <p className="intro">{p.intro ?? p.kind}</p>
        {p.blocks?.map((b, i) => b.img
          ? <figure key={i}><img src={`/case/${b.img}.webp`} alt="" loading="lazy" /></figure>
          : <section key={i}><h3>{b.title}</h3><div>{b.text && <p>{b.text}</p>}{b.list && <ol>{b.list.map(x => <li key={x}>{x}</li>)}</ol>}{b.swatches && (
              <ul className="swatches">{b.swatches.map(([c, n]) => <li key={c} style={{ background: c }} data-light={light(c)}><b>{n}</b><span>{c}</span></li>)}</ul>
            )}</div></section>)}
        <button type="button" className="next" onClick={() => { sfx.snap(); gl.world?.openId(next.id); store.set({ open: next.id, file: true }) }}>
          <span>Next</span><strong>{next.name}</strong>
        </button>
      </div>
    </div>
  )
}
