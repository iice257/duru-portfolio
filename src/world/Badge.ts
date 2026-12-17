// Duru's ID badge: a card on a lanyard, simulated as a rope of points with the card as a rigid last link.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { clamp, mix, smooth, view } from '../core'
import { MONO } from '../mono'
import { sfx } from '../sound'
import type { Drive, World } from './World'

const CW = 2, CH = 2.86, N = 10
type P = { x: number; y: number; px: number; py: number }

export class Badge {
  group = new THREE.Group()
  home = new THREE.Vector3(0, 0, 0)
  scale = 1
  private card = new THREE.Group()
  private mats: THREE.MeshPhysicalMaterial[] = []
  private band!: THREE.Mesh
  private shadow!: THREE.Mesh
  private pts: P[] = []
  private seg = 0.3
  private anchorY = 8
  private ang = 0
  private av = 0
  private face = 0
  private grab: { x: number; y: number } | null = null
  private target = { x: 0, y: 0 }
  private acc = 0
  private lastV = 0
  private live = false

  constructor(private w: World) { this.group.add(this.card); this.group.visible = false }

  resize() {
    const s = this.w.span(6)
    this.scale = view.phone ? Math.min(0.92, (s.w * 0.6) / CW) : Math.min(1.12, (s.h * 0.5) / CH)
    this.home.set(0, view.phone ? s.h * 0.1 : -0.12, 0)
    this.card.scale.setScalar(this.scale)
    this.seg = (s.h / 2 + 0.6 - (this.home.y + (CH * this.scale) / 2 + 0.2)) / (N - 1)
    this.reset()
  }
  private get len() { return (CH + 0.2) * this.scale }
  private reset() {
    const top = this.w.span(6).h / 2 + 0.6
    this.pts = Array.from({ length: N + 1 }, (_, i) => {
      const y = i < N ? top - i * this.seg + 6 : top - (N - 1) * this.seg - this.len + 6
      return { x: 0, y, px: 0, py: y }
    })
    this.anchorY = top + 6
  }

  async load() {
    const [img, sig] = await Promise.all(['/desk/portrait.webp', '/signature.webp'].map(s => { const i = new Image(); i.src = s; return i.decode().then(() => i) }))
    await document.fonts.load('600 60px "Inter Variable"').catch(() => {})
    await document.fonts.load('500 30px "IBM Plex Mono"').catch(() => {})
    const mono = new Path2D(MONO)
    const K = 420
    const tex = (draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
      const c = document.createElement('canvas')
      c.width = CW * K; c.height = CH * K
      const g = c.getContext('2d')!
      draw(g, c.width, c.height)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return t
    }
    const front = tex((g, W, H) => {
      g.fillStyle = '#f5f5f3'; g.fillRect(0, 0, W, H)
      const ph = H * 0.69, m = 44
      const a = (W - m * 2) / (ph - 112), iw = img.width, ih = img.height
      const sw = Math.min(iw, ih * a), sh = sw / a
      g.save(); g.beginPath(); g.roundRect(m, 112, W - m * 2, ph - 112, 18); g.clip()
      g.drawImage(img, (iw - sw) / 2, 0, sw, sh, m, 112, W - m * 2, ph - 112)
      g.restore()
      g.fillStyle = '#111'
      g.beginPath(); g.roundRect(W / 2 - 78, 42, 156, 30, 15); g.fill()
      g.font = '650 148px "Inter Variable", Inter, sans-serif'; g.letterSpacing = '-8px'
      g.fillText('Duru', m - 6, H - 112)
      g.font = '500 29px "IBM Plex Mono", monospace'; g.letterSpacing = '0px'
      g.fillStyle = '#5a5a5a'; g.fillText('the creative mechanic', m, H - 54)
      g.save(); g.translate(W - m - 118, H - 238); g.scale(0.6, 0.6); g.fillStyle = '#f7931e'; g.fill(mono, 'evenodd'); g.restore()
    })
    const back = tex((g, W, H) => {
      g.fillStyle = '#f7931e'; g.fillRect(0, 0, W, H)
      g.fillStyle = '#111'; g.beginPath(); g.roundRect(W / 2 - 78, 42, 156, 30, 15); g.fill()
      g.save(); g.translate(W / 2 - 98 * 2.9, H / 2 - 98 * 2.9 - 60); g.scale(2.9, 2.9); g.fill(mono, 'evenodd'); g.restore()
      g.globalAlpha = 0.95
      const sw = W * 0.6; g.drawImage(sig, W / 2 - sw / 2, H - 330, sw, (sw * sig.height) / sig.width)
    })

    const r = this.w.renderer
    const pm = new THREE.PMREMGenerator(r)
    const env = pm.fromScene(new RoomEnvironment(), 0.03).texture
    const shape = new THREE.Shape()
    const w = CW / 2, h = CH / 2, q = 0.14
    shape.moveTo(-w + q, -h).lineTo(w - q, -h).quadraticCurveTo(w, -h, w, -h + q).lineTo(w, h - q).quadraticCurveTo(w, h, w - q, h).lineTo(-w + q, h).quadraticCurveTo(-w, h, -w, h - q).lineTo(-w, -h + q).quadraticCurveTo(-w, -h, -w + q, -h)
    const D = 0.05
    const faceGeo = new THREE.ShapeGeometry(shape, 10)
    const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5)
    const mk = (map: THREE.Texture) => {
      const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.62, clearcoat: 0.85, clearcoatRoughness: 0.16, envMap: env, envMapIntensity: 0.55, transparent: true })
      this.mats.push(m)
      return m
    }
    const f = new THREE.Mesh(faceGeo, mk(front)); f.position.z = D / 2 + 0.002
    const b = new THREE.Mesh(faceGeo, mk(back)); b.rotation.y = Math.PI; b.position.z = -D / 2 - 0.002
    const side = new THREE.MeshPhysicalMaterial({ color: 0xdedcd6, roughness: 0.5, envMap: env, transparent: true })
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, curveSegments: 10 }), side); body.position.z = -D / 2
    const metal = new THREE.MeshPhysicalMaterial({ color: 0x9a9a9a, metalness: 1, roughness: 0.28, envMap: env, transparent: true })
    const clip = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 10, 28), metal); clip.position.y = h + 0.07
    const swivel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.16, 18), metal); swivel.position.y = h + 0.24
    this.mats.push(side, metal)
    this.card.add(f, b, body, clip, swivel)
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2, 4, 6)
    this.w.scene.add(key, new THREE.AmbientLight(0xffffff, 0.75))

    // woven strap
    const sc = document.createElement('canvas'); sc.width = 64; sc.height = 1024
    const g = sc.getContext('2d')!
    g.fillStyle = '#141414'; g.fillRect(0, 0, 64, 1024)
    g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 1024; y += 4) g.fillRect(0, y, 64, 1)
    g.save(); g.translate(43, 24); g.rotate(Math.PI / 2); g.fillStyle = '#fff'; g.font = '600 30px "Inter Variable", sans-serif'; g.letterSpacing = '3px'
    g.translate(0, 22); g.fillText('THE CREATIVE MECHANIC', 0, 0); g.fillStyle = '#f7931e'; g.fillText('WORLD CLASS HUMAN', 500, 0); g.restore()
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.wrapT = THREE.RepeatWrapping; st.anisotropy = 8
    const SG = 40
    const bg = new THREE.BufferGeometry()
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SG + 1) * 6), 3))
    bg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((SG + 1) * 4), 2))
    const ix: number[] = []
    for (let i = 0; i < SG; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    bg.setIndex(ix)
    const bm = new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide, transparent: true })
    this.band = new THREE.Mesh(bg, bm)
    this.band.frustumCulled = false
    this.group.add(this.band)

    const sh = document.createElement('canvas'); sh.width = sh.height = 128
    const sg = sh.getContext('2d')!
    sg.filter = 'blur(12px)'; sg.fillStyle = '#000'; sg.fillRect(34, 24, 60, 80)
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, opacity: 0.2, depthWrite: false }))
    this.shadow.renderOrder = -1
    this.group.add(this.shadow)
    this.resize()
  }

  private at(cx: number, cy: number) {
    const s = this.w.span(6), n = this.w.toNdc(cx, cy)
    return { x: (n.x * s.w) / 2, y: (n.y * s.h) / 2 }
  }
  down(cx: number, cy: number) {
    if (!this.live) return false
    const p = this.at(cx, cy), a = this.pts[N - 1], b = this.pts[N]
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
    if (Math.hypot((p.x - mx) / (CW * 0.62), (p.y - my) / (CH * 0.56)) > this.scale) return false
    this.grab = { x: mx - p.x, y: my - p.y }
    this.target = p
    return true
  }
  move(cx: number, cy: number) { this.target = this.at(cx, cy) }
  up(tap: boolean) {
    this.grab = null
    if (tap) { this.face += 1; this.av += 5; sfx.snap() }
  }

  private step(h: number, top: number) {
    const P = this.pts
    for (let i = 1; i <= N; i++) {
      const p = P[i], vx = (p.x - p.px) * 0.9965, vy = (p.y - p.py) * 0.9965
      p.px = p.x; p.py = p.y
      p.x += vx; p.y += vy - 24 * h * h
    }
    P[0].x = 0; P[0].y = top
    if (this.grab) {
      const a = P[N - 1], b = P[N]
      const dx = (this.target.x + this.grab.x - (a.x + b.x) / 2) * 0.16, dy = (this.target.y + this.grab.y - (a.y + b.y) / 2) * 0.16
      a.x += dx; a.y += dy; b.x += dx; b.y += dy
    }
    for (let k = 0; k < 22; k++) {
      for (let i = 0; i < N; i++) {
        const a = P[i], b = P[i + 1]
        const L = i === N - 1 ? this.len : this.seg
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4
        if (i < N - 1 && d < L) continue // a strap can go slack
        const wa = i === 0 ? 0 : i === N - 1 ? 0.5 : 1, wb = i >= N - 2 ? 0.25 : 1
        const f = (d - L) / d / (wa + wb)
        a.x += dx * f * wa; a.y += dy * f * wa
        b.x -= dx * f * wb; b.y -= dy * f * wb
      }
    }
  }

  frame(dt: number, t: number, d: Drive) {
    const on = d.badge > 0.02 && !!this.band
    this.group.visible = on
    if (!on) { if (this.live) { this.live = false; this.reset(); this.face = 0; this.ang = 0 } return }
    if (!this.live) { this.live = true; this.reset(); this.av = 7 }
    const top = this.w.span(6).h / 2 + 0.6
    // pulled in over the last tiles, then let go
    this.anchorY += (top + (1 - smooth(0.02, 0.3, d.badge)) * 6.5 - this.anchorY) * (1 - Math.exp(-dt * 9))
    this.acc += dt
    let n = 0
    while (this.acc > 1 / 120 && n++ < 6) { this.step(1 / 120, this.anchorY); this.acc -= 1 / 120 }
    if (n > 6) this.acc = 0

    const a = this.pts[N - 1], b = this.pts[N]
    const vx = (b.x - b.px) * 120
    if (Math.abs(vx - this.lastV) > 9 && !this.grab) sfx.thud(0.2)
    this.lastV = vx
    const want = this.face * Math.PI + clamp(vx * 0.1, -1, 1) + (this.grab ? 0 : Math.sin(t * 0.8) * 0.1)
    this.av += ((want - this.ang) * 30 - this.av * 4.2) * dt
    this.ang += this.av * dt
    const roll = Math.atan2(b.x - a.x, a.y - b.y)
    this.card.position.set((a.x + b.x) / 2 + Math.sin(roll) * 0.1 * this.scale, (a.y + b.y) / 2 - 0.1 * this.scale, -6)
    this.card.rotation.set(0, 0, 0)
    this.card.rotateZ(roll)
    this.card.rotateY(this.ang)
    this.card.rotateX(clamp((b.y - b.py) * 4, -0.25, 0.25))
    this.shadow.position.set(this.card.position.x * 1.05 + 0.18, this.card.position.y - 0.28, -6.7)
    this.shadow.scale.set(this.scale * mix(0.35, 1, Math.abs(Math.cos(this.ang))), this.scale, 1)
    this.shadow.rotation.z = roll

    // strap through the points
    const curve = new THREE.CatmullRomCurve3(this.pts.slice(0, N).map(p => new THREE.Vector3(p.x, p.y, -6)))
    const pos = this.band.geometry.attributes.position as THREE.BufferAttribute, uv = this.band.geometry.attributes.uv as THREE.BufferAttribute
    const SG = pos.count / 2 - 1, W = 0.1 * this.scale
    let l = 0, prev: THREE.Vector3 | null = null
    for (let i = 0; i <= SG; i++) {
      const u = i / SG, c = curve.getPoint(u), tg = curve.getTangent(u)
      if (prev) l += prev.distanceTo(c)
      prev = c
      const tw = this.ang * u * u, cs = Math.cos(tw)
      const nx = -tg.y * W * (Math.abs(cs) * 0.85 + 0.15) * Math.sign(cs || 1), ny = tg.x * W
      pos.setXYZ(i * 2, c.x - nx, c.y - ny, -6 - Math.sin(tw) * W)
      pos.setXYZ(i * 2 + 1, c.x + nx, c.y + ny, -6 + Math.sin(tw) * W)
      uv.setXY(i * 2, 0, -l / 3.2); uv.setXY(i * 2 + 1, 1, -l / 3.2)
    }
    pos.needsUpdate = uv.needsUpdate = true
  }
}
