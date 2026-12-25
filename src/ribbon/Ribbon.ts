import {
  NeutralToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShadowMaterial, WebGLRenderer, type Material,
} from 'three'

/**
 * One satin ribbon, described as a centre line plus a width direction.
 * Every pose is a short list of keys; the mesh blends between two poses,
 * starting at the ends so a bow comes undone the way a real one does.
 */
interface Key { p: [number, number, number]; w: [number, number, number]; g?: number }
interface Pose { P: Float32Array; W: Float32Array; G: Float32Array }
export type PoseName = 'bow' | 'sweep' | 'curl' | 'rail' | 'away' | 'end'

const K = 420   // samples along the centre line
const N = 300   // quads along
const M = 16    // quads across
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

function pose(keys: Key[]): Pose {
  const P = new Float32Array((K + 1) * 3), W = new Float32Array((K + 1) * 3), G = new Float32Array(K + 1)
  const n = keys.length - 1
  const cr = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  for (let i = 0; i <= K; i++) {
    const f = (i / K) * n, k = Math.min(n - 1, Math.floor(f)), t = f - k
    const a = keys[Math.max(0, k - 1)], b = keys[k], c = keys[k + 1], d = keys[Math.min(n, k + 2)]
    for (let j = 0; j < 3; j++) {
      P[i * 3 + j] = cr(a.p[j], b.p[j], c.p[j], d.p[j], t)
      W[i * 3 + j] = cr(a.w[j], b.w[j], c.w[j], d.w[j], t)
    }
    G[i] = Math.max(0, cr(a.g ?? 0, b.g ?? 0, c.g ?? 0, d.g ?? 0, t))
  }
  return { P, W, G }
}

function bowKeys(cx: number, cy: number, s: number): Key[] {
  const left: Key[] = [
    { p: [-0.98, -2.15, 0.3], w: [-0.3, 0.13, 0.05] },
    { p: [-0.82, -1.5, 0.42], w: [-0.3, 0.1, -0.1] },
    { p: [-0.42, -0.8, 0.2], w: [-0.27, 0.08, 0.1], g: 0.35 },
    { p: [-0.1, -0.12, 0.02], w: [-0.12, 0.08, 0], g: 1 },
    { p: [-0.36, 0.05, 0.3], w: [0, 0.2, 0.03], g: 1 },
    { p: [-0.9, 0.1, 0.56], w: [0.06, 0.4, 0.12], g: 0.75 },
    { p: [-1.42, 0.24, 0.46], w: [0.16, 0.46, 0.2], g: 0.4 },
    { p: [-1.66, 0.48, 0.02], w: [0.2, 0.42, 0.22], g: 0.25 },
    { p: [-1.36, 0.68, -0.4], w: [0.14, 0.38, 0.12], g: 0.4 },
    { p: [-0.82, 0.5, -0.46], w: [0.04, 0.3, 0.04], g: 0.7 },
    { p: [-0.34, 0.16, -0.24], w: [0, 0.17, 0], g: 1 },
  ]
  const mid: Key = { p: [0, 0, -0.1], w: [0, 0.13, 0], g: 1 }
  const right = [...left].reverse().map<Key>(({ p, w, g }) => ({ p: [-p[0] * 0.98, p[1] * 1.03, p[2]], w: [-w[0], w[1], w[2]], g }))
  // tails hang with their width across, so flip them to stay continuous with the loops
  return [...left, mid, ...right].map(({ p, w, g }) => ({ p: [cx + p[0] * s, cy + p[1] * s, p[2] * s], w: [w[0] * s, w[1] * s, w[2] * s], g }))
}

export const railY = (nx: number) => 0.018 * Math.sin(nx * 9 + 0.6) + 0.01 * Math.sin(nx * 17)

export class Ribbon {
  a: PoseName = 'bow'
  b: PoseName = 'bow'
  m = 0
  flow = 0
  /** Screens scrolled past the pose, so the last bow leaves with its section. */
  lift = 0
  px = 0
  py = 0
  private r: WebGLRenderer
  private scene = new Scene()
  private cam = new PerspectiveCamera(28, 1, 1, 40)
  private light = new DirectionalLight('#fff1ee', 2.1)
  private geo = new BufferGeometry()
  private pos = new Float32Array((N + 1) * (M + 1) * 3)
  private nor = new Float32Array((N + 1) * (M + 1) * 3)
  private C = new Float32Array((K + 1) * 3)
  private D = new Float32Array((K + 1) * 3)
  private Q = new Float32Array((K + 1) * 3)
  private F = new Float32Array(K + 1)
  private poses!: Record<PoseName, Pose>
  private knot: Mesh
  private page = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ color: '#7a1230', opacity: 0.2 }))
  private at = { bow: [0, 0, 1], end: [0, 0, 1] }
  private W = 1
  private H = 1
  private dpr: number
  private slow = 0
  private seen = 0
  private blank = false

  constructor(private canvas: HTMLCanvasElement, private still: boolean) {
    this.r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.r.toneMapping = NeutralToneMapping
    this.r.toneMappingExposure = 0.92
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = PCFShadowMap
    this.dpr = Math.min(devicePixelRatio, innerWidth < 800 ? 2 : 1.75)

    this.scene.environment = this.studio()
    const satin = new MeshPhysicalMaterial({
      color: '#a00a2c', roughness: 0.34, side: DoubleSide, envMapIntensity: 0.8,
      sheen: 0.45, sheenColor: new Color('#ff6f8e'), sheenRoughness: 0.42, anisotropy: 0.75, anisotropyRotation: Math.PI / 2,
    })
    const uv = new Float32Array((N + 1) * (M + 1) * 2), idx: number[] = []
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const o = i * (M + 1) + j
      uv[o * 2] = (i / N) * 14; uv[o * 2 + 1] = j / M
      if (i < N && j < M) idx.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1)
    }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(35048))
    this.geo.setAttribute('normal', new BufferAttribute(this.nor, 3).setUsage(35048))
    this.geo.setAttribute('uv', new BufferAttribute(uv, 2))
    this.geo.setIndex(idx)
    const strip = new Mesh(this.geo, satin)
    strip.frustumCulled = false
    strip.castShadow = strip.receiveShadow = true
    this.scene.add(strip)

    this.knot = new Mesh(this.knotGeo(), satin)
    this.knot.castShadow = this.knot.receiveShadow = true
    this.scene.add(this.knot)

    // lets the ribbon cast its shadow on the page itself
    this.page.receiveShadow = true
    this.scene.add(this.page)

    this.light.position.set(-3.2, 5.5, 8)
    this.light.castShadow = true
    this.light.shadow.mapSize.set(1024, 1024)
    this.light.shadow.radius = 5
    this.light.shadow.bias = -0.0006
    this.light.shadow.normalBias = 0.05
    this.scene.add(this.light)
    this.resize()
  }

  /** A small photo studio: softboxes in a pink room, baked once into the reflections. */
  private studio() {
    const s = new Scene(), box = new BoxGeometry(), junk: Material[] = []
    const add = (c: string, k: number, p: number[], q: number[], side: 0 | 1 = 0) => {
      const mat = new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: side ? BackSide : 0 })
      junk.push(mat)
      const m = new Mesh(box, mat)
      m.position.fromArray(p); m.scale.fromArray(q); s.add(m)
    }
    add('#d98a9b', 0.55, [0, 0, 0], [20, 14, 20], 1)
    add('#fff6f4', 9, [-6, 6, 5], [5, 0.3, 6])
    add('#ffffff', 7, [7, 2, 4], [0.3, 7, 3])
    add('#ffd9df', 4, [-9, -1, 2], [0.3, 6, 5])
    add('#ffffff', 5, [0, 2, 9.5], [9, 0.7, 0.3])
    add('#ff9db0', 2.2, [0, -6.5, 3], [10, 0.3, 6])
    const g = new PMREMGenerator(this.r), t = g.fromScene(s, 0.035).texture
    g.dispose(); box.dispose(); junk.forEach((m) => m.dispose())
    return t
  }

  private knotGeo() {
    const A = 48, B = 22, p: number[] = [], id: number[] = []
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const a = (i / A) * Math.PI * 2, v = (j / B) * 2 - 1
      const bulge = Math.sqrt(1 - Math.pow(Math.abs(v), 3) * 0.72)
      const fold = 1 + 0.045 * Math.sin(v * 8 + Math.sin(a) * 0.9)
      p.push(v * (0.2 + 0.035 * Math.cos(a)), Math.cos(a) * 0.29 * bulge * fold, Math.sin(a) * 0.3 * bulge * fold)
      if (i < A && j < B) { const o = i * (B + 1) + j; id.push(o, o + 1, o + B + 1, o + 1, o + B + 2, o + B + 1) }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
    const uv = new Float32Array((p.length / 3) * 2)
    for (let i = 0; i < p.length / 3; i++) { uv[i * 2] = Math.floor(i / (B + 1)) / A; uv[i * 2 + 1] = (i % (B + 1)) / B }
    g.setAttribute('uv', new BufferAttribute(uv, 2))
    g.setIndex(id)
    g.computeVertexNormals()
    return g
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, dist = 12
    this.cam.aspect = w / h
    this.cam.position.z = dist
    this.cam.updateProjectionMatrix()
    this.H = 2 * dist * Math.tan((14 * Math.PI) / 180)
    this.W = this.H * this.cam.aspect
    this.r.setPixelRatio(this.dpr)
    this.r.setSize(w, h, false)
    const sc = this.light.shadow.camera, ext = Math.max(this.W, this.H) * 0.62
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 2; sc.far = 22
    sc.updateProjectionMatrix()

    const { W, H } = this, tall = w / h < 0.85
    this.page.position.z = tall ? -0.45 : -0.85
    this.at.bow = tall ? [0, H * (w >= 800 ? 0.27 : 0.345), Math.min(W * 0.225, H * 0.105)] : [W * 0.272, H * 0.075, Math.min(H * 0.2, W * 0.112)]
    this.at.end = tall ? [0, H * 0.3, W * 0.17] : [0, H * 0.3, H * 0.125]
    const q = tall ? 0.24 : 0.36
    const line = (y: (n: number) => number, half: number, twist: number): Key[] =>
      Array.from({ length: 19 }, (_, i) => {
        const n = i / 18, x = (n - 0.5) * W * 1.3, a = Math.sin(n * twist) * 0.75
        return { p: [x, y(n - 0.5), 0.12 * Math.sin(n * 14)], w: [0, half * Math.cos(a), half * Math.sin(a)] }
      })
    // a ribbon that crosses the screen and curls once on the way, like the end of a gift ribbon run over scissors
    const coil = (cx: number, cy: number, r: number, y0: number, y1: number): Key[] => {
      const w: Key['w'] = [0.08, q, 0.1], out: Key[] = [
        { p: [-W * 0.75, y0, -0.3], w: [0, q, 0.2] },
        { p: [(-W * 0.75 + cx) * 0.52 - r, (y0 + cy) / 2 + H * 0.03, 0.1], w: [0, q, -0.18] },
      ]
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * Math.PI * 2
        out.push({ p: [cx + r * 1.25 * Math.sin(a) + (k / 8 - 0.5) * r * 1.5, cy - r * 0.62 * Math.cos(a), r * 1.2 * Math.cos(a)], w })
      }
      out.push({ p: [(W * 0.75 + cx) * 0.52 + r, (y1 + cy) / 2 - H * 0.03, 0.1], w: [0, q, 0.2] }, { p: [W * 0.75, y1, -0.2], w: [0, q, -0.15] })
      return out
    }
    this.poses = {
      bow: pose(bowKeys(...(this.at.bow as [number, number, number]))),
      end: pose(bowKeys(...(this.at.end as [number, number, number]))),
      sweep: pose(coil(W * (tall ? 0.1 : 0.27), H * (tall ? 0.36 : 0.27), H * (tall ? 0.09 : 0.115), H * (tall ? 0.33 : 0.2), H * (tall ? 0.29 : 0.1))),
      curl: pose(coil(-W * (tall ? 0.08 : 0.27), -H * 0.33, H * (tall ? 0.09 : 0.115), -H * 0.2, -H * 0.38)),
      rail: pose(line((n) => H * (0.5 - (tall ? 0.15 : 0.165) + railY(n)), tall ? 0.085 : 0.12, 15)),
      away: pose(line((n) => H * (0.86 + 0.06 * Math.sin(n * 7)), 0.2, 9)),
    }
  }

  frame(time: number, dt: number) {
    const gone = (this.a === 'away' && this.m <= 0.001) || (this.b === 'away' && this.m >= 0.999)
    if (gone) { if (!this.blank) { this.r.clear(); this.blank = true } return }
    this.blank = false
    this.adapt(dt)
    const t = this.still ? 0 : time, A = this.poses[this.a], B = this.poses[this.b], { C, D, Q, F } = this
    const tied = (n: PoseName) => n === 'bow' || n === 'end'
    const looseA = tied(this.a) ? 0 : 1, looseB = tied(this.b) ? 0 : 1
    const breeze = this.a === 'rail' && this.b === 'rail' ? 0.25 : 1

    for (let i = 0; i <= K; i++) {
      const u = i / K, near = 1 - Math.abs(2 * u - 1)
      const m = smooth(this.m * 1.55 - near * 0.55), o = i * 3
      F[i] = A.G[i] + (B.G[i] - A.G[i]) * m
      const loose = looseA + (looseB - looseA) * m
      const end = Math.max(0, 1 - near * 3.4)
      const amp = (0.012 + loose * 0.09 * breeze + end * 0.075) * (0.35 + 0.65 * Math.min(1, near * 40))
      const arc = Math.sin(m * Math.PI)
      for (let k = 0; k < 3; k++) {
        C[o + k] = A.P[o + k] + (B.P[o + k] - A.P[o + k]) * m
        D[o + k] = A.W[o + k] + (B.W[o + k] - A.W[o + k]) * m
      }
      C[o + 2] += arc * 0.7 * Math.sin(u * 6.28 * 1.5) + Math.sin(u * 19 - t * 1.5 + this.flow) * amp * 1.5
      C[o + 1] += Math.sin(u * 13 - t * 1.1 + this.flow) * amp * 0.75
      C[o] += Math.sin(u * 11 - t * 0.9) * amp * 0.5 * end * 2
      // a width that passes through zero mid-blend would pinch, so roll it instead
      const roll = arc * 0.9 * Math.sin(u * 9 + 1) + loose * 0.32 * Math.sin(u * 8 - t * 0.7 + this.flow)
      const y = D[o + 1], z = D[o + 2], c = Math.cos(roll), s = Math.sin(roll)
      D[o + 1] = y * c - z * s; D[o + 2] = y * s + z * c
    }
    for (let i = 0; i <= K; i++) {
      const o = i * 3, p = Math.max(0, i - 1) * 3, n = Math.min(K, i + 1) * 3
      const tx = C[n] - C[p], ty = C[n + 1] - C[p + 1], tz = C[n + 2] - C[p + 2]
      const x = ty * D[o + 2] - tz * D[o + 1], y = tz * D[o] - tx * D[o + 2], z = tx * D[o + 1] - ty * D[o]
      const l = 1 / (Math.hypot(x, y, z) || 1)
      Q[o] = x * l; Q[o + 1] = y * l; Q[o + 2] = z * l
    }
    const { pos, nor } = this, R = M + 1
    for (let j = 0; j <= M; j++) {
      const v = (j / M) * 2 - 1, notch = 0.026 * (1 - Math.abs(v))
      const g = Math.sin(v * 9.4 + 0.6) * 0.055 + Math.sin(v * 17) * 0.018
      for (let i = 0; i <= N; i++) {
        const f = (notch + (1 - 2 * notch) * (i / N)) * K, k = Math.min(K - 1, f | 0), r = f - k, a = k * 3, b = a + 3
        const lift = (F[k] + (F[k + 1] - F[k]) * r) * g * 1.5 - (1 - v * v) * 0.02
        const o = (i * R + j) * 3
        for (let c = 0; c < 3; c++) {
          const q = Q[a + c] + (Q[b + c] - Q[a + c]) * r
          pos[o + c] = C[a + c] + (C[b + c] - C[a + c]) * r + (D[a + c] + (D[b + c] - D[a + c]) * r) * v + q * lift
        }
      }
    }
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const o = (i * R + j) * 3
      const l = (i * R + Math.max(0, j - 1)) * 3, r = (i * R + Math.min(M, j + 1)) * 3
      const d = (Math.max(0, i - 1) * R + j) * 3, u = (Math.min(N, i + 1) * R + j) * 3
      const ax = pos[r] - pos[l], ay = pos[r + 1] - pos[l + 1], az = pos[r + 2] - pos[l + 2]
      const bx = pos[u] - pos[d], by = pos[u + 1] - pos[d + 1], bz = pos[u + 2] - pos[d + 2]
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, s = 1 / (Math.hypot(x, y, z) || 1)
      nor[o] = x * s; nor[o + 1] = y * s; nor[o + 2] = z * s
    }
    this.geo.attributes.position.needsUpdate = true
    this.geo.attributes.normal.needsUpdate = true

    const name = tied(this.b) && (this.m > 0.5 || !tied(this.a)) ? this.b : this.a
    const hold = tied(this.a) && tied(this.b) ? 1 : tied(this.a) ? 1 - smooth(this.m * 2.6) : tied(this.b) ? smooth((this.m - 0.7) / 0.3) : 0
    this.knot.visible = hold > 0.01
    if (this.knot.visible) {
      const [x, y, s] = this.at[name as 'bow' | 'end']
      this.knot.position.set(x, y - (1 - hold) * 0.3, 0.16 * s)
      this.knot.scale.setScalar(s * hold)
      this.knot.rotation.z = Math.sin(t * 0.8) * 0.02 + (1 - hold) * 0.8
    }
    this.scene.rotation.y += (this.px * 0.1 - this.scene.rotation.y) * 0.06
    this.scene.rotation.x += (this.py * 0.06 - this.scene.rotation.x) * 0.06
    this.scene.position.y = this.lift * this.H
    this.r.render(this.scene, this.cam)
  }

  /** If a phone cannot keep up, trade sharpness for smoothness. */
  private adapt(dt: number) {
    if (++this.seen < 40) return
    this.slow += (dt - this.slow) * 0.05
    if (this.seen > 90 && this.slow > 0.0215 && this.dpr <= 1) this.page.visible = false
    else if (this.seen > 90 && this.slow > 0.0215) {
      this.dpr = Math.max(1, this.dpr - 0.35)
      this.seen = 0; this.slow = 0.016
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight
      this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false)
    }
  }

  dispose() { this.geo.dispose(); this.knot.geometry.dispose(); this.scene.environment?.dispose(); this.r.dispose() }
}
