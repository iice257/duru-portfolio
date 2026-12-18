import { useRef } from 'react'
import '@fontsource-variable/roboto-flex/wdth.css'
import TextPressure from '../bits/TextPressure'
import VariableProximity from '../bits/VariableProximity'
import { progress, smooth, view } from '../core'
import { useNear, useTick } from '../hooks'

export function BadgeStage() {
  const [near, isNear] = useNear<HTMLDivElement>('150%')
  const track = useRef<HTMLElement>(null), type = useRef<HTMLDivElement>(null), bio = useRef<HTMLDivElement>(null)
  useTick(() => {
    const t = track.current!
    if (view.y < t.offsetTop - view.h || view.y > t.offsetTop + t.offsetHeight) return
    const p = progress(t)
    const a = smooth(0.2, 0.42, p), b = smooth(0.4, 0.62, p)
    type.current!.style.transform = `translate3d(0,${(1 - a) * 14}vh,0) scale(${0.94 + a * 0.06})`
    type.current!.style.opacity = String(a)
    bio.current!.style.opacity = String(b)
    bio.current!.style.transform = `translate3d(0,${(1 - b) * 40}px,0)`
  })
  return (
    <section id="me" className="me-track" ref={track} aria-label="About me">
      <div className="me-stage" ref={near}>
        <div className="me-type" ref={type}>
          {isNear && (view.phone ? ['WORLD', 'CLASS', 'HUMAN'] : ['WORLD', 'CLASS\u00a0HUMAN']).map(t => (
            <div key={t}><TextPressure text={t} fontFamily="Roboto Flex Variable" fontUrl="" textColor="var(--ink)" pressureColor="#f7931e" italic={false} alpha={false} flex width={!view.phone} radius={420} idle="wave" minFontSize={20} fit={view.phone ? 0.62 : 0.6} scale /></div>
          ))}
        </div>
        <div className="me-bio" ref={bio}>
          <p className="big"><VariableProximity label="Hi, I’m Chris Duru." fromFontVariationSettings="'wght' 560" toFontVariationSettings="'wght' 900" radius={120} falloff="gaussian" /></p>
          <p>I design brands, build visual identities, and turn ideas into things people can see, feel, and remember. I’m interested in the little details that make a brand feel like itself.</p>
        </div>
      </div>
    </section>
  )
}
