import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BOOKS, EMAIL, LINKS, PROJECTS, type Project } from './data'
import { MONO } from './mono'

const SITE = 'https://chrisduru.vercel.app'
const TITLE = 'Chris Duru, The Creative Mechanic'
const ABOUT = 'I’m Chris Duru. I design how brands are seen, understood and remembered: brand strategy, visual identity and digital experiences.'
const SOCIAL = ([['X', LINKS.x], ['Instagram', LINKS.instagram], ['Behance', LINKS.behance], ['LinkedIn', LINKS.linkedin], ['YouTube', LINKS.youtube]] as const).filter(([, u]) => u)

/* ---------- shared ---------- */
const Seal = ({ id, className = '' }: { id: string; className?: string }) => (
  <span className={`seal ${className}`} aria-hidden="true">
    <svg className="ring" viewBox="0 0 200 200">
      <path id={id} d="M100 100 m-80 0 a80 80 0 1 1 160 0 a80 80 0 1 1 -160 0" fill="none" />
      <text fontSize="15.2" textLength="496"><textPath href={`#${id}`}>THE CREATIVE MECHANIC · WORLD CLASS HUMAN · </textPath></text>
    </svg>
    <svg className="mono" viewBox="0 0 196 196"><path fill="currentColor" fillRule="evenodd" d={MONO} /></svg>
  </span>
)

const Nav = ({ at }: { at: string }) => (
  <header className="nav wrap">
    <nav aria-label="Main">
      {[['home', '/'], ['me', '/me'], ['archive', '/archive'], ['contact', '#contact']].map(([l, u]) =>
        <a key={l} href={u} aria-current={at === u ? 'page' : undefined}>.{l}</a>)}
    </nav>
    <a className="stamp" href="/" aria-label="Chris Duru, home"><Seal id="nav-ring" /></a>
  </header>
)

const Foot = () => (
  <footer>
    <section id="contact" className="reach" aria-label="Contact">
      <div className="wrap">
        <h2>Reach out</h2>
        <p>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <button type="button" data-copy={EMAIL}><span>Copy</span></button>
        </p>
        {SOCIAL.length > 0 && <ul>{SOCIAL.map(([l, u]) => <li key={l}><a href={u} target="_blank" rel="noreferrer">{l}</a></li>)}</ul>}
      </div>
    </section>
    <section className="end">
      <p className="tag">c’est fini</p>
      <p className="bye">End of transmission.<br />Thanks for stopping by.</p>
      <Seal id="end-ring" />
    </section>
    <div className="base wrap">
      <p>© 2026 Chris Duru</p>
      <a href="#top">↑ Back to Top</a>
      <p>Pixels placed intentionally. Bugs placed accidentally.</p>
    </div>
  </footer>
)

/* ---------- home ---------- */
const Tile = ({ p, i }: { p: Project; i: number }) => {
  const inner = <>
    <img src={`/work/${p.id}/cover.webp`} alt="" width={i % 4 === 0 || i % 4 === 3 ? 924 : 1258} height={744} loading={i < 4 ? 'eager' : 'lazy'} decoding="async" />
    <span className="cap"><strong>{p.name}</strong><span>{p.type ?? (p.lead ? 'Brand Design' : p.kind)}{p.year && `, ${p.year}`}</span></span>
  </>
  return <li>{p.lead ? <a href={`/work/${p.id}`}>{inner}</a> : <div>{inner}</div>}</li>
}

const Home = () => (
  <main>
    <section className="hero wrap">
      <div>
        <h1>I’m Chris Duru. I design how brands are seen, understood and remembered.</h1>
        <p>I work across brand strategy, visual identity and digital experiences, helping businesses show who they are, what they stand for and why it matters.</p>
      </div>
      <div className="mark">
        <img src="/signature.webp" alt="" width={1140} height={640} />
        <Seal id="hero-ring" className="turn" />
      </div>
    </section>
    <section aria-label="Selected work"><ul className="work">{PROJECTS.map((p, i) => <Tile key={p.id} p={p} i={i} />)}</ul></section>
  </main>
)

/* ---------- case ---------- */
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 150 }

const Case = ({ p }: { p: Project }) => {
  const all = PROJECTS.filter(x => x.lead), next = all[(all.indexOf(p) + 1) % all.length]
  return (
    <main>
      <img className="banner" src={`/work/${p.id}/banner.webp`} width={1440} height={492} alt={`${p.name} cover artwork`} />
      <article className="case wrap">
        <dl>
          <div><dt>{p.name}</dt><dd>{p.kind}</dd></div>
          {p.year && <div><dt>Year</dt><dd>{p.year}</dd></div>}
          <div><dt>Scope</dt><dd>{p.type ?? 'Brand Design'}</dd></div>
          <div><dt>Client</dt><dd>{p.client}</dd></div>
        </dl>
        <div className="body">
          <header><h1>{p.lead}</h1><p>{p.intro}</p></header>
          {p.blocks?.map((b, i) => b.img
            ? <img key={i} src={`/case/${b.img}.webp`} alt={`${p.name}, ${b.title ?? 'project artwork'}`} loading={i ? 'lazy' : 'eager'} decoding="async" />
            : (
              <section key={i}>
                <h2>{b.title}</h2>
                <div>
                  {b.text && <p>{b.text}</p>}
                  {b.list && <ul className="list">{b.list.map(x => <li key={x}>{x}</li>)}</ul>}
                  {b.swatches && <ul className="swatches">{b.swatches.map(([c, n]) => <li key={c} style={{ background: c, color: light(c) ? '#111' : '#fff' }}><strong>{n}</strong>{c}</li>)}</ul>}
                </div>
              </section>
            ))}
          <nav className="more" aria-label="More work">
            <a href="/">← All work</a>
            <a href={`/work/${next.id}`}>{next.name} →</a>
          </nav>
        </div>
      </article>
    </main>
  )
}

/* ---------- me ---------- */
// where each thing sits in his layout: left, top and width as a share of the page width, then rotation
const THINGS: [string, number, number, number, number, number, number][] = [
  ['bible', 7.6, 25.8, 14.2, 0, 313, 248], ['camera', 23.8, 26, 11.4, 0, 242, 205], ['bangs', 54.6, 30.3, 5.2, 0, 117, 123],
  ['headphones', 62.2, 27.2, 9.3, 0, 203, 306], ['love', 75.4, 29.6, 10.3, 0, 230, 244], ['clapper', 12.1, 42.9, 8.4, 0, 183, 192],
  ['figma', 27.8, 45.6, 6.4, 0, 147, 160], ['stack', 41.8, 29, 9.8, 0, 215, 259], ['ball', 36.2, 39, 10.1, 0, 220, 220],
  ['polaroid', 71, 41.6, 22, 15, 490, 573], ['box', 69.8, 40.6, 8, 0, 168, 180],
]
const at = (x: number, y: number, w: number, r: number) => ({ left: `${x}%`, top: `${y / 0.72}%`, width: `${w}%`, rotate: `${r}deg` })

const Me = () => (
  <main className="me">
    <h1 className="wrap">Hi, I’m Duru. I design brands, build visual identities, and turn ideas into things people can see, feel, and remember. I’m interested in the little details that make a brand feel like itself, from the strategy behind an idea to the typography, visuals, and experiences that bring it to life.</h1>
    <div className="desk">
      <figure style={at(30.6, 2.2, 22.5, 15)}><img src="/desk/portrait.webp" alt="Chris Duru" width={640} height={760} /></figure>
      {THINGS.map(([n, x, y, w, r, iw, ih]) => <img key={n} src={`/desk/${n}.webp`} alt="" width={iw} height={ih} style={at(x, y, w, r)} />)}
      <img className="sig" src="/signature.webp" alt="" width={1140} height={640} style={at(43.5, 17, 27.5, 0)} />
    </div>
    <section className="books wrap">
      <h2>Currently inspired by</h2>
      <ul>{BOOKS.map(([n, t]) => <li key={n}><img src={`/desk/${n}.webp`} alt={t} width={248} height={309} loading="lazy" /></li>)}</ul>
    </section>
  </main>
)

/* ---------- archive ---------- */
const PHOTOS: [string, string, number, number][] = [
  ['desk', 'A desk lit by two screens', 703, 939], ['warning', 'A framed sign: due dates are closer than they appear', 648, 490], ['watch', 'A watch over a laptop keyboard', 473, 573],
  ['mirror', 'Duru in a gold mirror', 337, 601], ['font', 'The word font, handwritten on paper', 461, 339], ['laptop', 'A laptop on a dark desk', 480, 854],
  ['gym', 'Duru at the gym', 253, 450], ['room', 'A laptop playing music', 620, 1104], ['plates', 'Gym plates from below', 272, 436],
]
const Archive = () => (
  <main className="archive">
    <h1 className="wrap">Things I’ve seen, made and kept along the way.</h1>
    <ul className="wrap photos">{PHOTOS.map(([n, alt, w, h]) => <li key={n}><img src={`/photos/${n}.webp`} alt={alt} width={w} height={h} loading="lazy" /></li>)}</ul>
  </main>
)

const Missing = () => <main className="archive"><h1 className="wrap">That page isn’t here. <a href="/">Back to the work →</a></h1></main>

/* ---------- routes ---------- */
type Page = { status: number; title: string; description: string; path: string; body: ReactNode }
const route = (path: string): Page => {
  const p = PROJECTS.find(x => x.lead && path === `/work/${x.id}`)
  if (p) return { status: 200, title: `${p.name}, by Chris Duru`, description: `${p.lead} ${p.kind}`, path, body: <Case p={p} /> }
  if (path === '/') return { status: 200, title: TITLE, description: ABOUT, path, body: <Home /> }
  if (path === '/me') return { status: 200, title: 'About Chris Duru', description: ABOUT, path, body: <Me /> }
  if (path === '/archive') return { status: 200, title: 'Archive, Chris Duru', description: 'Photos from Chris Duru.', path, body: <Archive /> }
  return { status: 404, title: 'Page not found, Chris Duru', description: ABOUT, path: '/', body: <Missing /> }
}

export const paths = ['/', '/me', '/archive', ...PROJECTS.filter(p => p.lead).map(p => `/work/${p.id}`), '/404']
export const render = (url: string) => {
  const g = route(url.replace(/(.)\/$/, '$1'))
  return {
    status: g.status,
    body: renderToStaticMarkup(<div id="top"><Nav at={g.path} />{g.body}<Foot /></div>),
    head: renderToStaticMarkup(<>
      <title>{g.title}</title>
      <meta name="description" content={g.description} />
      <meta name="robots" content="noindex" />
      <meta name="theme-color" content="#ffffff" />
      <meta property="og:title" content={g.title} />
      <meta property="og:description" content={g.description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={SITE + g.path} />
      <meta property="og:image" content={`${SITE}/og.jpg`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
    </>),
  }
}
export const fill = (template: string, p: { head: string; body: string }) => template.replace('<!--head-->', () => p.head).replace('<!--app-->', () => p.body)
