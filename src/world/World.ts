// The 3D half of the site: the dome of work, the bench, and the badge.
// The camera never moves. It sits at the middle of the dome and the world turns around it.
import * as THREE from 'three'
import { clamp, coarse, lenis, mix, reduced, smooth, Spring, store, view } from '../core'
import { atlasGrid, cells, PROJECTS } from '../data'
import { sfx } from '../sound'
import { Badge } from './Badge'
import { Bench } from './Bench'
import { BOLT_FRAG, BOLT_VERT, TILE_FRAG, TILE_VERT } from './shaders'

const R = 10
export const TILE = { w: 3.86, h: 2.86 }
const ROWS = [
  { phi: 0, n: 14, off: 0 },
  { phi: 0.325, n: 14, off: 0.5 },
  { phi: -0.325, n: 14, off: 0.5 },
  { phi: 0.65, n: 12, off: 0 },
  { phi: -0.65, n: 12, off: 0 },
]
const MONO_CELL = cells.length // two spare cells in the atlas, used by the spinner tiles

type Tile = { m: THREE.Matrix4; c: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3; n: THREE.Vector3; cell: number; lift: number; vis: number; visT: number }

export type Drive = { portal: number; work: number; leave: number; badge: number; exit: number }

export class World {
  renderer: THREE.WebGLRenderer
  scene = new THREE.Scene()
  cam = new THREE.PerspectiveCamera(55, 1, 0.05, 60)
  dome = new THREE.Group()
  bench: Bench
  badge: Badge
  drive: Drive = { portal: 0, work: 0, leave: 0, badge: 0, exit: 0 }
  private tiles: Tile[] = []
  private uni = {
    uAtlas: { value: null as THREE.Texture | null }, uGrid: { value: new THREE.Vector2(atlasGrid.cols, atlasGrid.rows) },
    uAsm: { value: 0 }, uCol: { value: 0 }, uPush: { value: 1 }, uDim: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 },
    uStack: { value: new THREE.Vector3(0, 0, -6) }, uStackS: { value: 0.5 }, uLamp: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uSize: { value: new THREE.Vector2(TILE.w, TILE.h) }, uLampR: { value: 0.95 },
  }
  private tileMesh!: THREE.InstancedMesh
  private boltMesh!: THREE.InstancedMesh
  private dust!: THREE.Points
  private aLift!: THREE.InstancedBufferAttribute
  private aVis!: THREE.InstancedBufferAttribute
  private bLift!: THREE.InstancedBufferAttribute
  private bOut!: THREE.InstancedBufferAttribute
  private yaw = new Spring(0, 0, 60, 15)
  private pitch = new Spring(0, 0, 60, 15)
  private spin = 0
  private dragYaw = 0
  private dragPitch = 0
  private lamp = new THREE.Vector2(0, 0)
  private dim = new Spring(0, 0, 70, 16)
  hover = -1
  private picked = -1
  private unbolt = new Spring(0, 0, 46, 13)
  private ptr = { on: false, id: -1, x: 0, y: 0, sx: 0, sy: 0, moved: 0, mode: '' as '' | 'dome' | 'bench' | 'badge', t: 0, vy: 0, lt: 0 }
  private ndc = new THREE.Vector2()
  private ray = new THREE.Raycaster()
  private q = new THREE.Quaternion()
  private v = new THREE.Vector3()
  onBolts: (x: number, y: number) => void = () => {}

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0, 0)
    this.scene.add(this.dome)
    this.buildTiles()
    this.buildDust()
    this.bench = new Bench(this)
    this.badge = new Badge(this)
    this.scene.add(this.bench.group, this.badge.group)
    this.resize()
    this.listen()
  }

  async load() {
    const t = await new THREE.TextureLoader().loadAsync('/atlas.webp')
    t.flipY = false
    t.anisotropy = 4
    this.uni.uAtlas.value = t
    this.renderer.initTexture(t)
    await this.badge.load()
    this.renderer.compile(this.scene, this.cam)
  }

  resize() {
    const c = this.canvas
    const w = c.clientWidth || view.w, h = c.clientHeight || view.h
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, view.phone ? 2 : 1.75))
    this.renderer.setSize(w, h, false)
    this.cam.aspect = w / h
    this.cam.fov = view.phone ? 60 : 55
    this.cam.updateProjectionMatrix()
    this.uni.uAspect.value = w / h
    this.uni.uLampR.value = view.phone ? 1.0 : 0.95
    this.bench.resize()
    this.badge.resize()
  }

  /** world-space size of the view at a distance */
  span(z: number) {
    const h = 2 * z * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2))
    return { w: h * this.cam.aspect, h }
  }

  private buildTiles() {
    const covers = PROJECTS.map((_, i) => i)
    const rest = cells.map((_, i) => i).slice(covers.length)
    const order: number[][] = [
      [covers[0], rest[1], covers[1], covers[2], rest[4], covers[3], covers[4], rest[9], covers[5], covers[6], MONO_CELL, covers[7], covers[8], covers[9]],
    ]
    const bag = [...rest, ...covers]
    let k = 0
    for (let r = 1; r < ROWS.length; r++) {
      const row: number[] = []
      for (let i = 0; i < ROWS[r].n; i++) { row.push(bag[(k * 11 + r * 3) % bag.length]); k++ }
      if (r === 2) row[7] = MONO_CELL + 1
      order.push(row)
    }
    ROWS.forEach((row, r) => {
      for (let i = 0; i < row.n; i++) {
        const th = ((i + row.off) / row.n) * Math.PI * 2
        const c = new THREE.Vector3(Math.sin(th) * Math.cos(row.phi), Math.sin(row.phi), -Math.cos(th) * Math.cos(row.phi)).multiplyScalar(R)
        const e = new THREE.Euler(row.phi, -th, 0, 'YXZ')
        const m = new THREE.Matrix4().makeRotationFromEuler(e).setPosition(c)
        const r_ = new THREE.Vector3(), u = new THREE.Vector3(), n = new THREE.Vector3()
        m.extractBasis(r_, u, n)
        this.tiles.push({ m, c, r: r_, u, n, cell: order[r][i], lift: 0, vis: 1, visT: 1 })
      }
    })
    const N = this.tiles.length
    const geo = new THREE.PlaneGeometry(TILE.w, TILE.h, 10, 6)
    const seeds = new Float32Array(N), cellA = new Float32Array(N), yawA = new Float32Array(N)
    this.tiles.forEach((t, i) => { seeds[i] = (i * 0.61803) % 1; cellA[i] = t.cell; yawA[i] = i })
    this.aLift = new THREE.InstancedBufferAttribute(new Float32Array(N), 1)
    this.aVis = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(1), 1)
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cellA, 1))
    geo.setAttribute('aLift', this.aLift)
    geo.setAttribute('aVis', this.aVis)
    const mat = new THREE.ShaderMaterial({ vertexShader: TILE_VERT, fragmentShader: TILE_FRAG, uniforms: this.uni, transparent: true, depthWrite: true })
    this.tileMesh = new THREE.InstancedMesh(geo, mat, N)
    this.tiles.forEach((t, i) => this.tileMesh.setMatrixAt(i, t.m))
    this.tileMesh.frustumCulled = false
    this.dome.add(this.tileMesh)

    const bolt = new THREE.CylinderGeometry(0.066, 0.074, 0.07, 6)
    bolt.rotateX(Math.PI / 2)
    const g = bolt.toNonIndexed()
    g.computeVertexNormals()
    const M = N * 4
    const off = new Float32Array(M * 2), bs = new Float32Array(M), rot = new Float32Array(M)
    this.bLift = new THREE.InstancedBufferAttribute(new Float32Array(M), 1)
    this.bOut = new THREE.InstancedBufferAttribute(new Float32Array(M), 1)
    const bm = new THREE.ShaderMaterial({ vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, uniforms: this.uni, transparent: true })
    this.boltMesh = new THREE.InstancedMesh(g, bm, M)
    this.tiles.forEach((t, i) => {
      for (let j = 0; j < 4; j++) {
        const k2 = i * 4 + j
        off[k2 * 2] = (j % 2 ? 1 : -1) * (TILE.w / 2 - 0.12)
        off[k2 * 2 + 1] = (j < 2 ? 1 : -1) * (TILE.h / 2 - 0.12)
        bs[k2] = seeds[i]
        rot[k2] = (k2 * 1.7) % 1.05
        this.boltMesh.setMatrixAt(k2, t.m)
      }
    })
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2))
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(bs, 1))
    g.setAttribute('aRot', new THREE.InstancedBufferAttribute(rot, 1))
    g.setAttribute('aLift', this.bLift)
    g.setAttribute('aOut', this.bOut)
    this.boltMesh.frustumCulled = false
    this.dome.add(this.boltMesh)
  }

  private buildDust() {
    const N = 420
    const p = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(2.2 + Math.random() * 6.5)
      p.set([v.x, v.y, v.z], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe2bd, size: 0.022, transparent: true, opacity: 0.5, depthWrite: false }))
    this.dust.frustumCulled = false
    this.dome.add(this.dust)
  }

  // --- picking: the camera is the dome's centre, so a ray hits a tile's plane directly
  private pick(cx: number, cy: number) {
    this.toNdc(cx, cy)
    const d = this.v.set(this.ndc.x, this.ndc.y, 0.5).unproject(this.cam).normalize().applyQuaternion(this.q.copy(this.dome.quaternion).invert())
    let best = -1, bz = 0.5
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i]
      const f = -d.dot(t.n)
      if (f < bz || t.vis < 0.5) continue
      const s = R / f
      if (Math.abs(d.dot(t.r) * s) < TILE.w / 2 && Math.abs(d.dot(t.u) * s) < TILE.h / 2) { best = i; bz = f }
    }
    return best
  }
  toNdc(cx: number, cy: number) {
    const b = this.canvas.getBoundingClientRect()
    return this.ndc.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1)
  }
  rayAt(cx: number, cy: number) { this.ray.setFromCamera(this.toNdc(cx, cy), this.cam); return this.ray }
  project(p: THREE.Vector3) {
    const v = p.clone().project(this.cam)
    return { x: (v.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * this.canvas.clientHeight }
  }

  // --- opening and closing a project ---------------------------------------
  openTile(i: number) {
    const cell = this.tiles[i].cell
    if (cell >= cells.length) { this.spin += 2.6 * (Math.random() > 0.5 ? 1 : -1); sfx.bolt(); return }
    this.picked = i
    const t = this.tiles[i]
    const m = new THREE.Matrix4().multiplyMatrices(this.dome.matrixWorld, t.m)
    this.unbolt.t = 1
    sfx.bolt()
    for (let j = 0; j < 4; j++) {
      const p = this.v.set((j % 2 ? 1 : -1) * (TILE.w / 2 - 0.12), (j < 2 ? 1 : -1) * (TILE.h / 2 - 0.12), 0).applyMatrix4(m)
      const s = this.project(p)
      setTimeout(() => this.onBolts(s.x, s.y), j * 55)
    }
    const id = cells[cell].p
    setTimeout(() => {
      if (this.picked !== i) return
      t.visT = 0
      this.bench.open(id, m)
    }, reduced ? 0 : 230)
    store.set({ open: id, hover: null })
  }

  openId(id: string) {
    if (store.get().open === id && this.bench.id === id) return
    if (this.bench.id) { this.release(); this.bench.swap(id); store.set({ open: id, file: false }); return }
    // nearest copy of that cover to where we are looking
    let best = 0, bz = -2
    const d = this.v.set(0, 0, -1).applyQuaternion(this.q.copy(this.dome.quaternion).invert())
    const dir = d.clone()
    this.tiles.forEach((t, i) => {
      if (t.cell >= cells.length || cells[t.cell].p !== id) return
      const f = -dir.dot(t.n) + (cells[t.cell].name === id ? 0.2 : 0)
      if (f > bz) { bz = f; best = i }
    })
    this.openTile(best)
  }

  private release() {
    if (this.picked >= 0) this.tiles[this.picked].visT = 1
    this.picked = -1
    this.unbolt.t = 0
  }

  close() {
    if (!this.bench.id) { this.release(); store.set({ open: null, file: false }); return }
    const i = this.picked
    this.bench.close(() => {
      const t = this.tiles[i >= 0 ? i : 0]
      return new THREE.Matrix4().multiplyMatrices(this.dome.matrixWorld, t.m)
    }, () => { if (this.picked === i) this.release(); sfx.lock() })
    store.set({ open: null, file: false })
  }

  // --- pointer ---------------------------------------------------------------
  private listen() {
    const c = this.canvas
    c.addEventListener('pointerdown', e => {
      if (e.button) return
      const p = this.ptr
      Object.assign(p, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now(), vy: 0, lt: performance.now() })
      const s = store.get()
      p.mode = s.open ? 'bench' : this.drive.badge > 0.3 ? 'badge' : 'dome'
      if (p.mode === 'bench') this.bench.down(e.clientX, e.clientY)
      if (p.mode === 'badge' && !this.badge.down(e.clientX, e.clientY)) p.on = false
      if (p.on && e.pointerType !== 'touch') c.setPointerCapture(e.pointerId)
    })
    const move = (e: PointerEvent) => {
      const p = this.ptr
      if (!p.on || e.pointerId !== p.id) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.x = e.clientX; p.y = e.clientY
      p.moved += Math.abs(dx) + Math.abs(dy)
      if (p.mode === 'dome') {
        const k = 1.25 / view.h
        this.dragYaw += dx * k
        const want = this.dragPitch + dy * k, lim = e.pointerType === 'touch' ? 0.26 : 0.42
        this.dragPitch = clamp(want, -lim, lim)
        // a finger has no wheel: once the tilt runs out, the rest of the drag scrolls the page
        if (e.pointerType === 'touch') {
          const over = (want - this.dragPitch) / k
          if (over) lenis.scrollTo(lenis.scroll - over, { immediate: true, force: true })
          const now = performance.now(), dtm = Math.max(1, now - p.lt)
          p.vy = mix(p.vy, over ? -over / dtm : 0, 0.4)
          p.lt = now
        }
        this.spin = mix(this.spin, dx * k * 60, 0.35)
      } else if (p.mode === 'bench') this.bench.move(dx, dy)
      else if (p.mode === 'badge') this.badge.move(e.clientX, e.clientY)
    }
    const up = (e: PointerEvent) => {
      const p = this.ptr
      if (!p.on || e.pointerId !== p.id) return
      p.on = false
      const tap = p.moved < 8 && performance.now() - p.t < 500 && e.type === 'pointerup'
      if (p.mode === 'dome' && tap) { const i = this.pick(e.clientX, e.clientY); if (i >= 0) this.openTile(i) }
      // let a flick carry the page on, the way a native swipe would
      if (p.mode === 'dome' && e.pointerType === 'touch' && Math.abs(p.vy) > 0.25 && performance.now() - p.lt < 90) lenis.scrollTo(lenis.scroll + p.vy * 320, { duration: 0.9, force: true })
      if (p.mode === 'bench') this.bench.up(tap)
      if (p.mode === 'badge') this.badge.up(tap)
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    // a finger on the canvas owns the gesture (the dome hands scrolling on itself)
    const hold = (e: TouchEvent) => { if (this.ptr.on) e.preventDefault() }
    c.addEventListener('touchmove', hold, { passive: false })
  }

  // --- frame -------------------------------------------------------------------
  frame(dt: number, t: number) {
    const d = this.drive, u = this.uni, s = store.get()
    const open = !!s.open
    const overCanvas = !this.ptr.on && !coarse && d.portal > 0.9 && d.leave < 0.05 && !open && document.elementFromPoint(view.px, view.py) === this.canvas
    const h = overCanvas ? this.pick(view.px, view.py) : coarse && d.portal > 0.9 && d.leave < 0.05 && !open ? this.pick(view.w / 2, view.h / 2) : -1
    if (h !== this.hover) {
      this.hover = h
      const cell = h >= 0 ? this.tiles[h].cell : -1
      if (h >= 0 && !coarse) sfx.tick()
      store.set({ hover: cell >= 0 && cell < cells.length ? cells[cell].p : cell >= cells.length ? 'spin' : null })
      if (cell >= 0 && cell < cells.length) this.bench.preload(cells[cell].p)
      this.canvas.style.cursor = h >= 0 ? 'pointer' : 'grab'
    }

    // fingers drive the dome and the bench; over the badge they scroll the page as usual
    const ta = open || (d.portal > 0.9 && d.leave < 0.05) ? 'none' : 'pan-y'
    if (this.canvas.style.touchAction !== ta) this.canvas.style.touchAction = ta

    // the dome turns with scroll, with the hand, and leans a little towards the pointer
    if (!this.ptr.on) { this.dragYaw += this.spin * dt; this.spin *= Math.exp(-dt * 1.9) }
    const lean = coarse || open ? 0 : 1
    const nx = (view.px / view.w) * 2 - 1, ny = (view.py / view.h) * 2 - 1
    this.yaw.t = (1 - d.portal) * -0.9 + d.work * 3.4 + d.leave * 1.2 + nx * 0.07 * lean
    this.pitch.t = this.dragPitch * (1 - d.leave) + ny * 0.05 * lean
    this.dome.rotation.set(this.pitch.step(dt), this.yaw.step(dt) + this.dragYaw, 0, 'XYZ')
    this.dome.updateMatrixWorld()

    const k = 1 - Math.exp(-dt * (coarse ? 4 : 9))
    const lx = coarse ? Math.sin(t * 0.6) * 0.18 : nx, ly = coarse ? Math.cos(t * 0.47) * 0.14 : -ny
    this.lamp.x += (lx - this.lamp.x) * k
    this.lamp.y += (ly - this.lamp.y) * k
    u.uLamp.value.copy(this.lamp)
    u.uTime.value = t
    this.dim.t = open ? 1 : 0
    u.uDim.value = clamp(this.dim.step(dt))
    u.uPush.value = 1 + u.uDim.value * 0.3
    u.uAsm.value = d.portal
    u.uCol.value = d.leave
    u.uLit.value = smooth(0, 0.6, d.leave)
    u.uStack.value.set(this.badge.home.x, this.badge.home.y, -6)
    u.uStackS.value = this.badge.scale * 0.5

    // per-tile springs
    const ub = clamp(this.unbolt.step(dt), 0, 1.2)
    for (let i = 0; i < this.tiles.length; i++) {
      const a = this.tiles[i]
      const lt = i === this.hover ? 1 : i === this.picked ? 1.2 : 0
      a.lift += (lt - a.lift) * (1 - Math.exp(-dt * 11))
      a.vis = a.visT === 0 ? 0 : Math.min(1, a.vis + dt * 5)
      this.aLift.array[i] = a.lift
      this.aVis.array[i] = a.vis
      for (let j = 0; j < 4; j++) { this.bLift.array[i * 4 + j] = a.lift; this.bOut.array[i * 4 + j] = i === this.picked ? ub : a.vis < 1 ? 1 - a.vis : 0 }
    }
    this.aLift.needsUpdate = this.aVis.needsUpdate = this.bLift.needsUpdate = this.bOut.needsUpdate = true
    this.dome.visible = d.leave < 1
    ;(this.dust.material as THREE.PointsMaterial).opacity = 0.5 * (1 - u.uDim.value * 0.6) * (1 - smooth(0, 0.3, d.leave)) * d.portal
    this.dust.rotation.y = t * 0.01

    this.bench.frame(dt, t)
    this.badge.frame(dt, t, d)
    this.renderer.render(this.scene, this.cam)
  }
}
