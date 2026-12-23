import type React from 'react'
import { Fragment, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EMAIL, LINKS, PROJECTS, type Project } from './data'

const SITE = 'https://chrisduru.vercel.app'
const TITLE = 'Chris Duru, The Creative Mechanic'
const ABOUT = 'Duru explores how design can shape the way people see, understand, and connect with brands.'

/* ---------- icons ---------- */
const X = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
const Ig = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" /><circle cx="12" cy="12" r="4.4" /><circle cx="17.6" cy="6.4" r=".6" fill="currentColor" /></svg>
const In = ({ box }: { box?: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true">
  {box && <rect width="24" height="24" rx="2" fill="currentColor" />}
  <path fill={box ? '#fff' : 'currentColor'} d={box
    ? 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45z'
    : 'M22.5 22.5h-4.2v-6.6c0-1.57-.03-3.6-2.2-3.6-2.19 0-2.52 1.71-2.52 3.48v6.72H9.37V8.9h4.04v1.86h.05c.56-1.06 1.94-2.19 3.99-2.19 4.26 0 5.05 2.81 5.05 6.46v7.47zM4.64 7.05a2.44 2.44 0 1 1 0-4.89 2.44 2.44 0 0 1 0 4.89zM6.75 22.5H2.53V8.9h4.22v13.6z'} />
</svg>
const Be = () => <svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="currentColor" fontFamily="Inter Variable, Inter, sans-serif" letterSpacing="-.5">Bē</text></svg>
const Copy = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></svg>
const Book = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 5.5c3-1.3 6-1.3 9 .5v13c-3-1.8-6-1.8-9-.5zM21 5.5c-3-1.3-6-1.3-9 .5v13c3-1.8 6-1.8 9-.5z" /></svg>
const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M7 17 17 7M8 7h9v9" /></svg>
const Substack = () => <svg className="brand" viewBox="0 0 24 28" aria-hidden="true"><path fill="#ff6719" d="M24 9.6H0V6.4h24v3.2zM0 12.6V28l12-6.8L24 28V12.6H0zM24 0H0v3.2h24V0z" /></svg>
const IgColor = ({ id }: { id: string }) => <svg className="brand" viewBox="0 0 24 24" aria-hidden="true" fill="none">
  <defs><radialGradient id={id} cx="6" cy="25" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fd5" /><stop offset=".35" stopColor="#ff543e" /><stop offset=".7" stopColor="#c837ab" /><stop offset="1" stopColor="#3771c8" /></radialGradient></defs>
  <g stroke={`url(#${id})`} strokeWidth="2.2"><rect x="2" y="2" width="20" height="20" rx="6" /><circle cx="12" cy="12" r="4.6" /></g><circle cx="17.7" cy="6.3" r="1.3" fill={`url(#${id})`} />
</svg>

const SOCIAL: [string, string, () => ReactNode][] = [
  ['X', LINKS.x, X], ['Instagram', LINKS.instagram, Ig], ['LinkedIn', LINKS.linkedin, () => <In />], ['Behance', LINKS.behance, Be],
]
const FOOT_SOCIAL: [string, string, () => ReactNode][] = [
  ['X', LINKS.x, X], ['Instagram', LINKS.instagram, Ig], ['Behance', LINKS.behance, Be], ['LinkedIn', LINKS.linkedin, () => <In box />],
]
// an icon links out once its address is known; until then it is drawn as in the design
const Out = ({ href, label, className, children }: { href: string; label: string; className?: string; children: ReactNode }) => href
  ? <a className={className} href={href} target="_blank" rel="noreferrer" aria-label={label}>{children}</a>
  : <span className={className} title={label}>{children}</span>

/* ---------- shared ---------- */
// each word rides up out of its own mask, one after another
const Words = ({ text, from = 0 }: { text: string; from?: number }) => <>{text.split(' ').map((w, i) => <Fragment key={i}><span className="w"><span style={{ '--i': from + i } as React.CSSProperties}>{w}</span></span>{' '}</Fragment>)}</>

const Splash = () => (
  <div className="splash" aria-hidden="true">
    <div className="sign"><img src="/signature.webp" alt="" width={1140} height={640} /><Seal eager /></div>
    <span className="yr">2026</span>
    <i />
  </div>
)
const Seal = ({ className = '', eager }: { className?: string; eager?: boolean }) => (
  <span className={`seal ${className}`} aria-hidden="true">
    <img className="ring" src="/seal-ring.svg" alt="" width={200} height={200} loading={eager ? 'eager' : 'lazy'} />
    <img src="/seal-mark.svg" alt="" width={200} height={200} loading={eager ? 'eager' : 'lazy'} />
  </span>
)

const Nav = ({ at }: { at: string }) => (
  <header className="nav">
    <a href="/" aria-current={at === '/' ? 'page' : undefined}>.home</a>
    <a href="/bio" aria-current={at === '/bio' ? 'page' : undefined}>.bio</a>
    <a className="stamp" href="/" aria-label="Chris Duru, home"><Seal eager /></a>
    <a href="/archive" aria-current={at === '/archive' ? 'page' : undefined}>.archive</a>
    <div className="contact">
      <a className="label" href="#contact">.contact</a>
      <span className="icons">{SOCIAL.map(([l, u, I]) => <Out key={l} href={u} label={l}><I /></Out>)}</span>
    </div>
  </header>
)

const Foot = () => (
  <footer>
    <section className="drop" aria-label="Drop game: click to drop the seal, keep it bouncing with the board" tabIndex={0}>
      <output className="score" aria-live="polite">0</output>
      <p className="hint">Click anywhere to drop!</p>
      <p className="keys">Move to catch · Drag on touch · ← → on keyboard</p>
      <img className="ball" src="/seal.svg" alt="" width={36} height={36} loading="lazy" />
      <span className="paddle" />
      <canvas aria-hidden="true" />
    </section>
    <section id="contact" className="reach" aria-label="Contact">
      <div>
        <h2>Reach out</h2>
        <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a><button type="button" data-copy={EMAIL} aria-label="Copy email address"><Copy /><span className="sr">Copy</span></button></p>
      </div>
      <ul>{FOOT_SOCIAL.map(([l, u, I]) => <li key={l}><Out href={u} label={l}><I /></Out></li>)}</ul>
    </section>
    <section className="end">
      <p className="tag">c'est fini</p>
      <p className="bye" data-reveal><span className="line"><Words text="End of transmission." /></span><span className="line"><Words text="Thanks for stopping by." from={3} /></span></p>
      <Seal />
    </section>
    <div className="base">
      <p><img src="/signature.webp" alt="" width={1140} height={640} loading="lazy" />© 2026.</p>
      <a href="#top"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 19V5M6 11l6-6 6 6" /></svg>Back to Top</a>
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
    <section className="hero">
      <div>
        <h1 data-reveal className="now"><Words text="Duru explores how design can shape the way people" /><br className="br" /><Words text="see, understand, and connect with brands." from={9} /></h1>
        <p>My work focuses on helping brands communicate who they are, and why they matter. From concept to launch, my work spans web, mobile, and design systems, I create work that gives brands a distinct voice and a reason to be remembered.</p>
      </div>
      <div className="mark">
        <img src="/signature.webp" alt="" width={1140} height={640} />
        <Seal className="turn" eager />
      </div>
      <a className="down" href="#work" aria-label="See the work">
        <svg viewBox="0 0 24 30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="m6 4 6 5 6-5" opacity=".2" /><path d="m6 12 6 5 6-5" opacity=".35" /><path d="m6 20 6 5 6-5" /></svg>
      </a>
    </section>
    <section id="work" aria-label="Selected work"><ul className="work">{PROJECTS.map((p, i) => <Tile key={p.id} p={p} i={i} />)}</ul></section>
    <section className="logos" aria-label="Clients">
      <div><img src="/logos.svg" alt="Gada, UDC 2024, TEDx BabcockU, GetEquity, The Unserious Tech Show, AcadAI, Gourmet Twist" width={2005} height={111} loading="lazy" /><img src="/logos.svg" alt="" width={2005} height={111} loading="lazy" /></div>
    </section>
    <section className="yt">
      <img className="sig" src="/signature.webp" alt="" width={1140} height={640} loading="lazy" />
      <ul>{[0, 1, 2].map(i => <li key={i}><Out href={LINKS.youtube} label="Watch on YouTube"><img src="/yt.webp" alt="Pov you got the new DJI Mic" width={578} height={455} loading="lazy" /></Out></li>)}</ul>
      <h2>.youtube</h2>
      <p>A collection of videos I’ve made and shared on YouTube, documenting my ideas, creative process, and little observations about life.</p>
      <Out className="btn" href={LINKS.youtube} label="YouTube">check it out</Out>
    </section>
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

/* ---------- bio ---------- */
const Bio = () => (
  <main className="bio">
    <div className="scroller">
    <section className="intro">
      <div className="pics">
        <img className="wide" src="/bio/desk.webp" alt="Duru at his desk" width={990} height={675} />
        <img src="/bio/face.webp" alt="Portrait of Chris Duru" width={495} height={676} />
        <img src="/bio/vibe.webp" alt="A laptop playing a .0x vibe playlist" width={494} height={676} />
        <img src="/bio/screen.webp" alt="His monitor and tablet" width={495} height={676} loading="lazy" />
        <img src="/bio/keys.webp" alt="A laptop keyboard and a DJI drive" width={494} height={676} loading="lazy" />
      </div>
      <div className="words">
        <p>I’m a designer who enjoys making things, figuring out how they work, and finding better ways to bring ideas to life. My interests span across branding, digital product design, and everything in between. I like work that makes people think, feel something, or simply see things a little differently.</p>
        <p>Over time, I’ve found myself exploring different sides of creativity, picking up new skills, working with interesting people, and learning that sometimes the best ideas come from places you least expect.</p>
        <p>When I’m not designing, I’m probably filming something, editing a video I promised myself I'd finish days ago, watching YouTube, experimenting with random creative ideas, convincing myself that my next side project is <strong>the one</strong> or getting unnecessarily invested in a random topic. I enjoy good stories, meaningful conversations, and occasionally doing absolutely nothing.</p>
        <div className="things">
          <img src="/bio/things.webp" alt="A camera, a message from Tunde Onakoya saying your work is amazing, a Bible, a basketball and a clapperboard" width={475} height={185} />
          <img className="sig" src="/signature.webp" alt="" width={1140} height={640} />
        </div>
      </div>
    </section>
    <section className="shelf">
      <h2>Currently Inspired by</h2>
      <img src="/bio/shelf.webp" alt="Rework, Logo Modernism, Atomic Habits, The Art of Creative Thinking, The Brand Gap and Steal Like an Artist on two shelves" width={1005} height={730} loading="lazy" />
    </section>
    </div>
  </main>
)

/* ---------- archive ---------- */
type Entry = { kind: 'substack' | 'ig'; title: string; body: ReactNode; img: string; alt: string }
const ENTRIES: Entry[] = [
  { kind: 'substack', title: 'This Strange, Shared Thing Called Life.', img: 'seal', alt: 'The Duru seal over an orange and blue blur',
    body: <p>Life is a strange arrangement of contrasts. It’s unsettling when you really think about it — that in the same room, at the same table, in the same moment, there can be people living entirely different realities. One person is frustrated about missing a vacation flight. Another is quietly calculating how to survive the week without food. Both are present. Both are breathing. Both are...</p> },
  { kind: 'substack', title: 'You’re Lowkey More Creative When ...', img: 'guitar', alt: 'A man playing guitar on the steps, in black and white',
    body: <p>Now hear me out.<br />I’m not saying being broke is a good thing. I’m not romanticizing financial struggle or pretending that having money isn’t better than being broke.<br />What I am saying is that some of the craziest bursts of creativity seem to happen when you’re “unbelievably solid”.</p> },
  { kind: 'substack', title: 'The Unsexy Truth About Becoming ...', img: 'seal', alt: 'The Duru seal over an orange and blue blur',
    body: <p><em>“The secret to your future is hidden in your daily routine.”</em> <strong>– Mark Bowser</strong><br />This quote hits different when you’re a designer <em>(like me 🙃)</em>.<br />Because in this field, talent is nice… but routine is everything.<br />Your future portfolio is being built in the quiet hours.<br />Your future confidence is being shaped in the messy drafts.</p> },
  { kind: 'ig', title: 'Building a brand from Scratch', img: 'brand', alt: 'Duru at his desk: the plan for today is to build a brand from absolutely nothing',
    body: <p>What does it take to build a brand from absolutely nothing? From finding the right name to shaping its personality and visual identity, I take you through my creative process of turning a simple idea into a fully realised brand.</p> },
  { kind: 'ig', title: 'Its just a small Problem', img: 'cash', alt: 'Duru behind three dollar signs',
    body: <p>Ever wondered why adding something to your cart feels so satisfying? A look into the psychology and subtle design decisions behind the “Add to Cart” button, and how something so simple can influence what we buy, how we shop, and why we keep coming back for more.</p> },
]

const Archive = () => (
  <main className="archive">
    <section className="ahead">
      <div>
        <h1>Things I've written, things I've made, and things I couldn't keep to myself.</h1>
        <p>A collection of thoughts, writeups, videos, and things I find interesting enough to share.</p>
        <p>Some are about design. Others are about life. Most are just me trying to make sense of the world, one thought at a time. <strong>Consider this a window into my mind.</strong></p>
      </div>
      <figure>
        <figcaption>- Currently listening to:<br />Back Outside by BNXN</figcaption>
        <img src="/archive/vinyl.webp" alt="A record player with the Duru seal on the label, spinning" width={466} height={510} />
        <span className="label" aria-hidden="true"><img src="/archive/vinyl.webp" alt="" width={466} height={510} /></span>
      </figure>
    </section>
    <ul className="entries">
      {ENTRIES.map((e, i) => (
        <li key={i}>
          <img src={`/archive/${e.img}.webp`} alt={e.alt} width={960} height={655} loading={i ? 'lazy' : 'eager'} decoding="async" />
          <div>
            {e.kind === 'substack' ? <Substack /> : <IgColor id={`ig${i}`} />}
            <h2>{e.title}</h2>
            {e.body}
            <Out className="more-link" href={e.kind === 'substack' ? LINKS.substack : LINKS.instagram} label={e.kind === 'substack' ? 'Substack' : 'Instagram'}>
              {e.kind === 'substack' ? <>Read full writeup on Substack <Book /></> : <>Watch full video on IG <Ig /></>}<Arrow />
            </Out>
          </div>
        </li>
      ))}
    </ul>
  </main>
)

const Missing = () => <main className="missing"><h1>That page isn’t here. <a href="/">Back to the work →</a></h1></main>

/* ---------- routes ---------- */
type Page = { status: number; title: string; description: string; path: string; body: ReactNode }
const route = (path: string): Page => {
  const p = PROJECTS.find(x => x.lead && path === `/work/${x.id}`)
  if (p) return { status: 200, title: `${p.name}, by Chris Duru`, description: `${p.lead} ${p.kind}`, path, body: <Case p={p} /> }
  if (path === '/') return { status: 200, title: TITLE, description: ABOUT, path, body: <Home /> }
  if (path === '/bio') return { status: 200, title: 'Bio, Chris Duru', description: 'I’m a designer who enjoys making things, figuring out how they work, and finding better ways to bring ideas to life.', path, body: <Bio /> }
  if (path === '/archive') return { status: 200, title: 'Archive, Chris Duru', description: 'Things I’ve written, things I’ve made, and things I couldn’t keep to myself.', path, body: <Archive /> }
  return { status: 404, title: 'Page not found, Chris Duru', description: ABOUT, path: '/', body: <Missing /> }
}

export const paths = ['/', '/bio', '/archive', ...PROJECTS.filter(p => p.lead).map(p => `/work/${p.id}`), '/404']
export const render = (url: string) => {
  const g = route(url.replace(/(.)\/$/, '$1'))
  return {
    status: g.status,
    body: renderToStaticMarkup(<div id="top"><Splash /><Nav at={g.path} />{g.body}<Foot /></div>),
    head: renderToStaticMarkup(<>
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');try{sessionStorage.getItem('duru')?document.documentElement.classList.add('seen'):sessionStorage.setItem('duru','1')}catch(e){}" }} />
      <title>{g.title}</title>
      <meta name="description" content={g.description} />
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
