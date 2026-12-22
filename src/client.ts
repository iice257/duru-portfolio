// The site's only scripts: copy the email, and the drop game in the footer.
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

// Drop game: click to drop a seal, keep it bouncing with the board. Each bounce sends it up to the top and back.
const box = document.querySelector<HTMLElement>('.drop')
if (box) {
  const canvas = box.querySelector('canvas')!, ctx = canvas.getContext('2d')!, score = box.querySelector('output')!
  const seal = new Image(); seal.src = '/seal.svg'
  type Ball = { x: number; y: number; vx: number; vy: number; a: number }
  let balls: Ball[] = [], hits = 0, W = 0, H = 0, U = 1, board = 0, target = 0, live = false, frame = 0, last = 0, seen = false
  const size = () => {
    const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2)
    W = r.width; H = r.height; U = W / 1920
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0)
    const p = box.querySelector<HTMLElement>('.paddle')!.getBoundingClientRect()
    if (!live) board = target = p.left - r.left + p.width / 2
  }
  const radius = () => Math.max(13, 18 * U), boardW = () => Math.max(90, 207 * U), boardY = () => H * (W < 760 ? .91 : .9)
  const gravity = () => H * 2.6
  const show = (n: number) => { hits = n; score.textContent = String(n) }

  const step = (t: number) => {
    const dt = Math.min((t - last) / 1000, 1 / 30); last = t
    board += (target - board) * Math.min(1, dt * 18)
    const r = radius(), bw = boardW(), by = boardY(), g = gravity()
    for (const b of balls) {
      b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt / r
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) }
      if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * .9 }
      if (b.vy > 0 && b.y + r >= by && b.y + r <= by + b.vy * dt + 14 && Math.abs(b.x - board) <= bw / 2 + r * .6) {
        b.y = by - r
        b.vy = -Math.sqrt(2 * g * (by - r * 2)) // just reaches the top, then comes back down
        b.vx = (b.x - board) / (bw / 2) * W * .35 + b.vx * .3
        show(hits + 1)
      }
    }
    const before = balls.length
    balls = balls.filter(b => b.y - r < H)
    if (before && !balls.length) show(0)
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#f7931e'; ctx.shadowColor = 'rgba(247,147,30,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2
    ctx.fillRect(board - bw / 2, by, bw, Math.max(8, 11 * U))
    ctx.shadowColor = 'transparent'
    for (const b of balls) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a)
      ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
      if (seal.complete) ctx.drawImage(seal, -r, -r, r * 2, r * 2)
      ctx.restore()
    }
    frame = seen ? requestAnimationFrame(step) : 0
  }
  const run = () => { if (!frame && seen && live) { last = performance.now(); frame = requestAnimationFrame(step) } }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run() }).observe(box)
  new ResizeObserver(size).observe(box)

  const local = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  box.addEventListener('pointermove', e => { if (live) target = local(e)[0] })
  box.addEventListener('pointerdown', e => {
    const [x, y] = local(e)
    if (!live) { live = true; box.classList.add('on', 'played') }
    if (e.pointerType !== 'mouse') target = x
    if (balls.length < 6) balls.push({ x, y: Math.min(y, boardY() - radius() * 4), vx: 0, vy: 0, a: 0 })
    run()
  })
}
