// The bench: a project comes off the dome and comes apart into the layers Duru built it from.
import * as THREE from 'three'
import { clamp, mix, Spring, view } from '../core'
import { layers, type Layer } from '../data'
import { sfx } from '../sound'
import { GRID_FRAG, LAYER_FRAG, LAYER_VERT } from './shaders'
import { TILE, type World } from './World'

const Z = -6.2
const loader = new THREE.TextureLoader()
type Part = { l: Layer; mesh: THREE.Mesh; shade: THREE.Mesh | null; u: Record<string, THREE.IUniform>; su: Record<string, THREE.IUniform> | null; ox: Spring; oy: Spring; oz: Spring; w: number; h: number; x: number; y: number; hit: Uint8ClampedArray | null; glow: number }
type Built = { id: string; root: THREE.Group; parts: Part[]; lines: THREE.LineSegments; w: number; h: number }
const HN = 64

export class Bench {
  group = new THREE.Group()
  id: string | null = null
  explode = new Spring(0, 0, 90, 13)
  /** 0 = still on the dome, 1 = on the bench */
  fly = new Spring(0, 0, 52, 13.5)
  hot = -1
  onRatchet: (v: number) => void = () => {}
  private built = new Map<string, Promise<Built>>()
  private cur: Built | null = null
  private out: { b: Built; t: number; dir: number } | null = null
  private from = new THREE.Matrix4()
  private goingHome: (() => THREE.Matrix4) | null = null
  private done: () => void = () => {}
  private rx = new Spring(0, 0, 60, 12)
  private ry = new Spring(0, 0, 60, 12)
  private enter = new Spring(1, 1, 60, 13)
  private enterDir = 1
  private drag = -1
  private notch = 0
  private grid: THREE.Mesh
  private gridU = { uA: { value: 0 }, uPad: { value: 1 } }
  private scale = 1
  private depth = 3

  constructor(private w: World) {
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShaderMaterial({ vertexShader: LAYER_VERT, fragmentShader: GRID_FRAG, uniforms: this.gridU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.grid.renderOrder = 10
    this.group.add(this.grid)
    this.group.visible = false
    this.group.matrixAutoUpdate = false
  }

  resize() { if (this.cur) this.fit(this.cur) }

  private fit(b: Built) {
    const s = this.w.span(-Z)
    const maxW = view.phone ? s.w * 0.84 : Math.min(s.w * 0.47, 5.4)
    const maxH = s.h * (view.phone ? 0.42 : 0.56)
    this.scale = Math.min(maxW / b.w, maxH / b.h)
    this.depth = view.phone ? 2.1 : 2.7
  }

  preload(id: string) { void this.get(id) }

  private get(id: string) {
    let p = this.built.get(id)
    if (!p) { p = this.build(id); this.built.set(id, p) }
    return p
  }

  private async build(id: string): Promise<Built> {
    const d = layers[id]
    const H = 1, W = d.w / d.h
    const tex = await Promise.all(d.layers.map(l => loader.loadAsync(`/work/${id}/${l.f}.webp`)))
    const root = new THREE.Group()
    const parts = d.layers.map((l, i): Part => {
      const t = tex[i]
      t.premultiplyAlpha = true
      t.anisotropy = 8
      t.generateMipmaps = true
      const w = l.w * W, h = l.h * H
      const u = { map: { value: t }, uShadow: { value: 0 }, uA: { value: 1 }, uPad: { value: 1 }, uGlow: { value: 0 }, uPlate: { value: i ? 0 : 1 }, uRatio: { value: W } }
      const mat = (un: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: LAYER_VERT, fragmentShader: LAYER_FRAG, uniforms: un, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
      const geo = new THREE.PlaneGeometry(w, h)
      const mesh = new THREE.Mesh(geo, mat(u))
      mesh.renderOrder = 20 + i * 2
      root.add(mesh)
      let shade: THREE.Mesh | null = null, su: Record<string, THREE.IUniform> | null = null
      if (i) {
        su = { map: { value: t }, uShadow: { value: 0.6 }, uA: { value: 0 }, uPad: { value: 1.5 }, uGlow: { value: 0 }, uPlate: { value: 0 }, uRatio: { value: W } }
        shade = new THREE.Mesh(geo, mat(su))
        shade.renderOrder = 19 + i * 2
        root.add(shade)
      } else {
        // the plate has some body to it
        for (let k = 1; k <= 7; k++) {
          const g = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: k === 7 ? 0x2a2a2a : 0x151515, transparent: true, depthTest: false, depthWrite: false }))
          g.scale.set(0.992, 0.988, 1)
          g.position.z = -k * 0.0045
          g.renderOrder = 19 - k
          root.add(g)
        }
      }
      return { l, mesh, shade, u, su, ox: new Spring(0, 0, 150, 11), oy: new Spring(0, 0, 150, 11), oz: new Spring(0, 0, 150, 13), w, h, x: (l.x + l.w / 2 - 0.5) * W, y: (0.5 - l.y - l.h / 2) * H, hit: alpha(t.image as CanvasImageSource), glow: 0 }
    })
    const n = parts.length
    const pos: number[] = []
    for (const p of parts.slice(1)) pos.push(p.x, p.y, 0, p.x, p.y, 1)
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]]) pos.push(x, y, 0, x, y, 1)
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    const lines = new THREE.LineSegments(lg, new THREE.LineDashedMaterial({ color: 0xf7931e, transparent: true, opacity: 0, dashSize: 0.018, gapSize: 0.014, depthTest: false, depthWrite: false }))
    lines.computeLineDistances()
    lines.renderOrder = 20 + n * 2
    root.add(lines)
    root.visible = false
    this.group.add(root)
    tex.forEach(t => this.w.renderer.initTexture(t))
    return { id, root, parts, lines, w: W, h: H }
  }

  open(id: string, from: THREE.Matrix4) {
    this.id = id
    this.from.copy(from)
    this.goingHome = null
    this.fly.x = 0; this.fly.v = 0; this.fly.t = 1
    this.explode.x = 0; this.explode.v = 0; this.explode.t = 0
    this.rx.x = this.ry.x = 0; this.rx.t = this.ry.t = 0
    this.enter.x = this.enter.t = 1
    void this.get(id).then(b => {
      if (this.id !== id) return
      this.show(b)
      setTimeout(() => { if (this.id === id && this.explode.t === 0) this.take(0.62) }, 620)
    })
  }

  swap(id: string) {
    const dir = 1
    if (this.cur) this.out = { b: this.cur, t: 0, dir }
    this.id = id
    this.explode.t = 0.02
    void this.get(id).then(b => {
      if (this.id !== id) return
      const prev = this.cur
      this.cur = null
      if (prev && prev !== b) prev.root.visible = false
      this.out = null
      this.explode.x = 0; this.explode.v = 0
      this.enterDir = dir
      this.enter.x = 0; this.enter.v = 0; this.enter.t = 1
      this.show(b)
      sfx.lock()
      setTimeout(() => { if (this.id === id) this.take(0.62) }, 420)
    })
  }

  private show(b: Built) {
    if (this.cur && this.cur !== b) this.cur.root.visible = false
    this.cur = b
    this.fit(b)
    b.root.visible = true
    this.group.visible = true
  }

  close(home: () => THREE.Matrix4, done: () => void) {
    this.goingHome = home
    this.done = done
    this.explode.t = 0
    this.rx.t = this.ry.t = 0
    this.fly.t = 0
    this.id = null
    this.hot = this.drag = -1
  }

  /** how far apart it is, 0..1 */
  take(v: number) {
    v = clamp(v)
    this.explode.t = v
    this.ry.t = mix(0, 0.56, clamp(v * 1.5))
    this.rx.t = mix(0, 0.3, clamp(v * 1.5))
    const n = Math.round(v * 14)
    if (n !== this.notch) { this.notch = n; sfx.tick() }
    this.onRatchet(v)
  }
  get amount() { return this.explode.t }
  get shown() { return this.cur }

  // --- hands on parts ---
  private hit(cx: number, cy: number) {
    const b = this.cur
    if (!b) return -1
    const ray = this.w.rayAt(cx, cy)
    for (let i = b.parts.length - 1; i >= 0; i--) {
      const p = b.parts[i]
      const h = ray.intersectObject(p.mesh, false)[0]
      if (!h?.uv) continue
      if (!p.hit) return i
      const x = clamp(Math.floor(h.uv.x * HN), 0, HN - 1), y = clamp(Math.floor((1 - h.uv.y) * HN), 0, HN - 1)
      if (p.hit[(y * HN + x) * 4 + 3] > 40) return i
    }
    return -1
  }
  down(x: number, y: number) {
    this.drag = this.hit(x, y)
    if (this.drag === 0) this.drag = -1
    if (this.drag > 0) { const p = this.cur!.parts[this.drag]; p.ox.k = p.oy.k = 700; p.ox.c = p.oy.c = 42; p.oz.t = 0.12 }
  }
  move(dx: number, dy: number) {
    const s = this.w.span(-Z).h / view.h / this.scale
    if (this.drag > 0) {
      const p = this.cur!.parts[this.drag]
      p.ox.t += (dx * s) / Math.max(0.5, Math.cos(this.ry.x))
      p.oy.t -= dy * s
    } else {
      this.ry.t = clamp(this.ry.t + dx * 0.006, -1.15, 1.15)
      this.rx.t = clamp(this.rx.t + dy * 0.005, -0.8, 0.8)
    }
  }
  up(tap: boolean) {
    if (this.drag > 0) {
      const p = this.cur!.parts[this.drag]
      p.ox.k = p.oy.k = 150; p.ox.c = p.oy.c = 9
      p.ox.t = p.oy.t = p.oz.t = 0
      sfx.snap()
    } else if (tap) this.take(this.amount > 0.1 ? 0 : 0.7)
    this.drag = -1
  }

  /** screen points for the callouts */
  anchors() {
    const b = this.cur
    if (!b) return []
    return b.parts.map(p => {
      p.mesh.updateWorldMatrix(true, false)
      return this.w.project(new THREE.Vector3(p.w * 0.5, 0, 0).applyMatrix4(p.mesh.matrixWorld))
    })
  }

  frame(dt: number, t: number) {
    const b = this.cur
    if (!b) return
    const f = this.fly.step(dt)
    if (this.goingHome && f < 0.015 && Math.abs(this.fly.v) < 0.5) {
      b.root.visible = this.group.visible = false
      this.cur = null
      this.goingHome = null
      this.done()
      return
    }
    if (this.goingHome) this.from.copy(this.goingHome())
    const e = this.explode.step(dt)
    const en = this.enter.step(dt)
    const rx = this.rx.step(dt), ry = this.ry.step(dt)

    // from the tile's place on the dome to the middle of the bench
    const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3()
    this.from.decompose(p0, q0, s0)
    const spread = e * this.depth
    const lift = view.phone ? 0.45 : 0.1
    const idle = Math.sin(t * 0.7) * 0.025 * f
    const p1 = new THREE.Vector3(view.phone ? 0.05 : -0.5 * e + 0.15 + (1 - en) * 7 * this.enterDir, lift + idle, Z - spread * 0.32)
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx + Math.sin(t * 0.5) * 0.012, ry + Math.cos(t * 0.4) * 0.02 + (1 - en) * 0.9, 0))
    const ff = clamp(f)
    const pos = p0.lerp(p1, f)
    pos.z += Math.sin(ff * Math.PI) * 1.2
    const quat = q0.slerp(q1, ff)
    const s = mix((TILE.h - 0.4) / b.h * 0.95, this.scale, f)
    this.group.matrix.compose(pos, quat, new THREE.Vector3(s, s, s))
    this.group.matrixWorldNeedsUpdate = true

    const n = b.parts.length - 1
    const gap = n ? spread / s / Math.max(n, 2.4) : 0
    const hot = this.drag > 0 ? this.drag : -1
    b.parts.forEach((p, i) => {
      const z = i * gap + p.oz.step(dt)
      const x = p.x + p.ox.step(dt), y = p.y + p.oy.step(dt)
      p.mesh.position.set(x, y, z)
      p.glow += ((i === hot || i === this.hot ? 1 : 0) - p.glow) * 0.18
      p.u.uGlow.value = p.glow
      const others = this.hot >= 0 || hot >= 0
      p.u.uA.value = mix(p.u.uA.value, others && i !== hot && i !== this.hot ? 0.5 : 1, 0.14)
      if (p.shade) {
        const under = Math.max(0, z - (i - 1) * gap)
        p.shade.position.set(x + under * 0.1, y - under * 0.16, (i - 1) * gap + 0.001)
        p.su!.uA.value = clamp(e * 3 + p.glow) * (i === 1 || gap > 0.02 ? 1 : 0.4)
      }
    })
    b.lines.scale.z = Math.max(0.001, n * gap * 1.12)
    ;(b.lines.material as THREE.Material).opacity = clamp(e * 1.6) * 0.5
    this.grid.position.z = -0.14 - gap * 0.5
    this.gridU.uA.value = clamp(e * 1.8) * 0.9 * ff
    this.grid.scale.setScalar(0.42)
  }
}

function alpha(img: CanvasImageSource) {
  const c = document.createElement('canvas')
  c.width = c.height = HN
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, HN, HN)
  return g.getImageData(0, 0, HN, HN).data
}
