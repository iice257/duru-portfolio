// The site's only scripts: copy the email, word reveals, the end parallax, the contact cell on touch, and the drop game.
import '@fontsource-variable/inter/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles.css'

document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach(b => {
  b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copy!).then(() => {
    b.classList.add('done')
    setTimeout(() => b.classList.remove('done'), 1600)
  }, () => {}))
})

// Words ride up: the hero at once (after the splash), everything else as it comes into view
document.querySelector('.hero')?.classList.add('in')
document.querySelectorAll('.now').forEach(e => e.classList.add('in'))
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: .4 })
document.querySelectorAll('[data-reveal]:not(.now)').forEach(e => seen.observe(e))

// The seal at the end rises into place as the section scrolls in
const end = document.querySelector<HTMLElement>('.end')
if (end) {
  let queued = false
  const place = () => {
    queued = false
    const r = end.getBoundingClientRect(), p = Math.min(1, Math.max(0, (r.bottom - innerHeight) / r.height))
    end.style.setProperty('--p', p.toFixed(3))
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(place) } }, { passive: true })
  place()
}

// On touch screens the first tap on .contact opens the four links instead of jumping
const contact = document.querySelector<HTMLElement>('.contact')
if (contact && matchMedia('(hover: none)').matches) {
  contact.querySelector('.label')!.addEventListener('click', e => { e.preventDefault(); contact.classList.add('open') })
  document.addEventListener('pointerdown', e => { if (!contact.contains(e.target as Node)) contact.classList.remove('open') })
}

// Drop game: one seal. Click to drop it, keep it alive with the board; every catch sends it up to hit the roof.
const box = document.querySelector<HTMLElement>('.drop')
if (box) {
  const canvas = box.querySelector('canvas')!, ctx = canvas.getContext('2d')!, score = box.querySelector('output')!
  const seal = new Image(); seal.src = '/seal.svg'
  let ball: { x: number; y: number; vx: number; vy: number; a: number } | null = null
  let W = 0, H = 0, U = 1, board = 0, target = 0, keys = 0, played = false, frame = 0, last = 0, inView = false
  const size = () => {
    const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2)
    W = r.width; H = r.height; U = W / 1920
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0)
    if (!played) {
      const p = box.querySelector<HTMLElement>('.paddle')!.getBoundingClientRect()
      board = target = p.left - r.left + p.width / 2
    }
    if (played && !frame) draw()
  }
  const radius = () => Math.max(13, 18 * U), boardW = () => Math.max(90, 207 * U), boardY = () => H - 52, boardH = () => Math.max(6, 9 * U)
  const gravity = () => H * 1.9
  const show = (n: number) => { score.textContent = String(n) }

  const draw = () => {
    const r = radius(), bw = boardW()
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#f7931e'; ctx.shadowColor = 'rgba(247,147,30,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2
    ctx.fillRect(board - bw / 2, boardY(), bw, boardH())
    ctx.shadowColor = 'transparent'
    if (ball) {
      ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(ball.a)
      ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
      if (seal.complete) ctx.drawImage(seal, -r, -r, r * 2, r * 2)
      ctx.restore()
    }
  }
  const step = (t: number) => {
    const dt = Math.min((t - last) / 1000, 1 / 30); last = t
    if (keys) target = Math.max(0, Math.min(W, target + keys * W * .9 * dt))
    board += (target - board) * Math.min(1, dt * 18)
    const r = radius(), bw = boardW(), by = boardY(), g = gravity()
    if (ball) {
      const b = ball
      b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt / r
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) }
      if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * .6 } // the roof
      if (b.vy > 0 && b.y + r >= by && b.y + r <= by + b.vy * dt + 14 && Math.abs(b.x - board) <= bw / 2 + r * .6) {
        b.y = by - r
        b.vy = -Math.sqrt(2 * g * by) // enough to reach the roof and knock off it
        b.vx = (b.x - board) / (bw / 2) * W * .22 + b.vx * .3
        show(Number(score.textContent) + 1)
      }
      if (b.y - r > H) { ball = null; box.classList.remove('live') }
    }
    draw()
    frame = inView && (ball || keys || Math.abs(target - board) > .5) ? requestAnimationFrame(step) : 0
  }
  const run = () => { if (!frame && inView && played) { last = performance.now(); frame = requestAnimationFrame(step) } }
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) run() }).observe(box)
  new ResizeObserver(size).observe(box)

  const start = () => { if (!played) { played = true; box.classList.add('on', 'played') } }
  const drop = (x: number) => {
    start()
    if (ball) return
    show(0)
    ball = { x: Math.max(radius(), Math.min(W - radius(), x)), y: 35, vx: 0, vy: 0, a: 0 }
    box.classList.add('live')
    run()
  }
  const local = (e: PointerEvent) => e.clientX - box.getBoundingClientRect().left
  box.addEventListener('pointermove', e => { if (played) { target = local(e); run() } })
  box.addEventListener('pointerdown', e => { const x = local(e); if (e.pointerType !== 'mouse' || !played) target = x; drop(x) })
  box.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(board) }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); start(); keys = e.key === 'ArrowLeft' ? -1 : 1; run() }
  })
  box.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keys = 0 })
}
