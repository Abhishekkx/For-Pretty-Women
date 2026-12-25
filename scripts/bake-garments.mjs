// Renders the placeholder garments and satin textures.
// Each garment is a stack of flat paths. Every path gets a height field
// (soft edges + folds), and that height field is lit like satin.
// Run: npm run bake            (all)
//      npm run bake -- slip    (one design)
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const W = 800, H = 1000, CX = 400
mkdirSync('public/garments', { recursive: true })
mkdirSync('public/satin', { recursive: true })

const COLORS = {
  cherry: '#a90f35', powder: '#f0b4c3', pistachio: '#b5c497', butter: '#f0d68c',
  ice: '#b4cfe3', ivory: '#f5ebe6', wine: '#4a0c20', cocoa: '#7a4632',
  emerald: '#1c6a50', marigold: '#e39a2c', hotpink: '#dd3f78', gold: '#d3a24a', pearl: '#f6ece6',
}
const rgb = (c) => { const h = (COLORS[c] ?? c).slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

/* ---------- noise ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1
}

/* ---------- paths ---------- */
// Right half of a symmetric shape: start point, then cubic [c1,c2,end] or line [x,y]. x is measured from centre.
function sym(start, segs, cx = CX) {
  const P = [start]
  const cubics = segs.map((s) => {
    const p0 = P[P.length - 1]
    const c = s.length === 2
      ? [p0[0] + (s[0] - p0[0]) / 3, p0[1] + (s[1] - p0[1]) / 3, p0[0] + ((s[0] - p0[0]) * 2) / 3, p0[1] + ((s[1] - p0[1]) * 2) / 3, ...s]
      : s
    P.push([c[4], c[5]])
    return c
  })
  let d = `M${cx + start[0]} ${start[1]}`
  for (const c of cubics) d += `C${cx + c[0]} ${c[1]} ${cx + c[2]} ${c[3]} ${cx + c[4]} ${c[5]}`
  for (let i = cubics.length - 1; i >= 0; i--) {
    const c = cubics[i], e = P[i]
    d += `C${cx - c[2]} ${c[3]} ${cx - c[0]} ${c[1]} ${cx - e[0]} ${e[1]}`
  }
  return d + 'Z'
}
// Mirror an absolute path that only uses M C L Q Z
const mirror = (d) => {
  let isX = true
  return d.replace(/([MCLQZ])|(-?\d+(?:\.\d+)?)/g, (m, cmd, num) => {
    if (cmd) { isX = true; return cmd }
    const out = isX ? String(2 * CX - Number(num)) : num
    isX = !isX
    return out
  })
}
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`

/* ---------- folds (height in px) ---------- */
const F = {
  // folds fanning out from a pivot, like a skirt from a waist
  fan: (px, py, count, amp, y0, y1, seed = 1) => (x, y) => {
    const dx = x - px, dy = y - py, a = Math.atan2(dx, dy), r = Math.hypot(dx, dy)
    const k = ss(y0, y1, y)
    const wob = noise(a * 4 + seed, r / 260) * 0.9
    const s = Math.sin(a * count + wob * 2 + seed) + 0.45 * Math.sin(a * count * 2.3 + wob * 3 + seed * 2)
    return s * amp * k
  },
  // tight gathers that relax away from a seam
  gather: (px, py, count, amp, y0, len, seed = 1) => (x, y) => {
    const a = Math.atan2(x - px, y - py)
    const k = Math.exp(-Math.max(0, y - y0) / len)
    return (Math.sin(a * count + noise(a * 9, y / 90 + seed) * 2.4) * k + 0.5 * Math.sin(a * count * 0.42 + seed + noise(a * 5, y / 160) * 1.5)) * amp
  },
  // hanging arcs, for a cowl neck
  cowl: (cx, cy, wave, amp, r0, r1) => (x, y) => {
    const r = Math.hypot((x - cx) * 0.62, y - cy)
    return Math.sin((r - r0) / wave + noise(x / 90, y / 90)) * amp * (1 - ss(r0, r1, r)) * ss(r0 - 30, r0 + 10, r)
  },
  crumple: (amp, scale, seed = 1) => (x, y) =>
    (noise(x / scale + seed, y / (scale * 1.7) + seed) + 0.5 * noise(x / (scale * 0.48) + seed * 3, y / (scale * 0.8))) * amp,
  pleats: (px, py, count, amp) => (x, y) => {
    const a = Math.atan2(x - px, y - py) * count, t = a - Math.floor(a)
    return (t < 0.82 ? t / 0.82 : (1 - t) / 0.18) * amp
  },
  quilt: (size, amp) => (x, y) => {
    const a = Math.abs(Math.sin(((x + y) / size) * Math.PI)), b = Math.abs(Math.sin(((x - y) / size) * Math.PI))
    return Math.sqrt(Math.min(a, b)) * amp
  },
  rib: (wave, amp, vertical = true) => (x, y) => Math.sin((vertical ? x : y) / wave) * amp,
  knit: (amp) => (x, y) => Math.abs(Math.sin(x / 7.5)) * amp + Math.sin((y + Math.abs(((x / 7.5 / Math.PI) % 1) - 0.5) * 14) / 3.4) * amp * 0.35,
}

/* ---------- prints ---------- */
const PRINT = {
  dots: (c, gap = 46, r = 8) => (x, y) => {
    const row = Math.round(y / gap), ox = (row & 1) * gap * 0.5, dx = ((((x + ox) % gap) + gap) % gap) - gap / 2, dy = y - row * gap
    return [rgb(c), 1 - ss(r - 1, r + 1, Math.hypot(dx, dy))]
  },
  gingham: (c, s = 26) => (x, y) => {
    const a = ((x / s) & 1) === 0 ? 1 : 0, b = ((y / s) & 1) === 0 ? 1 : 0
    return [rgb(c), (a + b) * 0.44]
  },
  stripe: (c, s = 22, w = 0.32) => (x) => [rgb(c), ((((x / s) % 1) + 1) % 1) < w ? 0.9 : 0],
  // small five-petal blossoms, scattered
  bloom: (c, eye, gap = 74) => (x, y) => {
    const gx = Math.floor(x / gap), gy = Math.floor(y / gap)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const hx = hash(gx + i, gy + j), hy = hash(gy + j + 9, gx + i)
      const dx = x - (gx + i + 0.2 + hx * 0.6) * gap, dy = y - (gy + j + 0.2 + hy * 0.6) * gap
      const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + hx * 6
      const petal = (12 + hy * 8) * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)))
      if (r < 4) return [rgb(eye), 1]
      if (r < petal) return [rgb(c), 1 - ss(petal - 1.5, petal, r)]
    }
    return [rgb(c), 0]
  },
}

/* ---------- raster helpers ---------- */
async function raster(svgInner, w = W, h = H) {
  const { data } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svgInner}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return data
}
function blur(src, w, h, r) {
  let a = Float32Array.from(src), b = new Float32Array(a.length)
  r = Math.max(1, Math.round(r))
  const n = 2 * r + 1
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      let s = 0; const o = y * w
      for (let x = -r; x <= r; x++) s += x >= 0 && x < w ? a[o + x] : 0
      for (let x = 0; x < w; x++) { b[o + x] = s / n; s += (x + r + 1 < w ? a[o + x + r + 1] : 0) - (x - r >= 0 ? a[o + x - r] : 0) }
    }
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let y = -r; y <= r; y++) s += y >= 0 && y < h ? b[y * w + x] : 0
      for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += (y + r + 1 < h ? b[(y + r + 1) * w + x] : 0) - (y - r >= 0 ? b[(y - r) * w + x] : 0) }
    }
  }
  return a
}

const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l) }
const L1 = norm([-0.55, -0.62, 0.62]), L2 = norm([0.8, 0.1, 0.45])
const H1 = norm([L1[0], L1[1], L1[2] + 1]), H2 = norm([L2[0], L2[1], L2[2] + 1])

function shade(base, nx, ny, nz, height, shine) {
  const d1 = Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2])
  const d2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2])
  const s1 = Math.max(0, nx * H1[0] + ny * H1[1] + nz * H1[2]), s2 = Math.max(0, nx * H2[0] + ny * H2[1] + nz * H2[2])
  const light = 0.3 + d1 * 0.86 + d2 * 0.16 + height * 0.012
  const spec = (Math.pow(s1, 34) * 0.62 + Math.pow(s1, 9) * 0.17 + Math.pow(s2, 26) * 0.2) * shine
  const out = [0, 0, 0]
  for (let c = 0; c < 3; c++) {
    // shadows stay saturated: raise the base colour to a power rather than multiplying to grey
    const b = base[c], shadow = Math.pow(b, 1.75) * 0.62
    const t = clamp(light)
    let v = shadow + (b - shadow) * t + Math.max(0, light - 1) * (1 - b) * 0.5
    v += spec * (0.45 + 0.55 * b) * (1 - v * 0.55)
    out[c] = clamp(v)
  }
  return out
}

async function renderGarment(parts) {
  const col = new Float32Array(W * H * 3), alp = new Float32Array(W * H)
  for (const p of parts) {
    if (p.svg) { // plain drawn detail on top: stitching, lacing, hooks
      const d = await raster(p.svg)
      for (let i = 0; i < W * H; i++) {
        const a = d[i * 4 + 3] / 255; if (!a) continue
        for (let c = 0; c < 3; c++) col[i * 3 + c] = col[i * 3 + c] * (1 - a) + (d[i * 4 + c] / 255) * a
        alp[i] = a + alp[i] * (1 - a)
      }
      continue
    }
    const attr = p.stroke ? `fill="none" stroke="#fff" stroke-width="${p.stroke}" stroke-linecap="round" stroke-linejoin="round"` : 'fill="#fff" fill-rule="evenodd"'
    const raw = await raster(`<path d="${p.d}" ${attr}/>`)
    const mask = new Float32Array(W * H)
    for (let i = 0; i < mask.length; i++) mask[i] = raw[i * 4 + 3] / 255
    const puff = p.puff ?? 26, edge = p.edge ?? 14
    const b1 = blur(mask, W, H, edge * 0.5), b2 = blur(mask, W, H, edge * 1.9)
    const hgt = new Float32Array(W * H), fold = new Float32Array(W * H)
    const folds = p.folds ?? []
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (b2[i] < 0.001) continue
      let f = 0
      for (const fn of folds) f += fn(x, y)
      fold[i] = f
      hgt[i] = (b1[i] * 0.45 + b2[i] * 0.85) * puff + f
    }
    // soft shadow this part throws on what is already there
    if (p.shadow !== 0) {
      const sh = blur(mask, W, H, 9)
      const o = W * 9 + 3
      for (let i = o; i < W * H; i++) {
        const s = sh[i - o] * 0.42 * (p.shadow ?? 1); if (s < 0.004 || !alp[i]) continue
        col[i * 3] *= 1 - s * 0.85; col[i * 3 + 1] *= 1 - s; col[i * 3 + 2] *= 1 - s * 0.95
      }
    }
    const base = rgb(p.color), shine = p.shine ?? 1
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, a = mask[i]; if (a === 0) continue
      const gx = (hgt[i + 1] - hgt[i - 1]) / 2, gy = (hgt[i + W] - hgt[i - W]) / 2
      const l = 1 / Math.hypot(gx, gy, 1)
      let b = base
      if (p.print) {
        const [pc, pa] = p.print(x - CX + 2000 + gx * 5, y + gy * 5)
        if (pa > 0) b = [0, 1, 2].map((c) => base[c] + (pc[c] - base[c]) * pa)
      }
      const s = shade(b, -gx * l, -gy * l, l, fold[i], shine)
      for (let c = 0; c < 3; c++) col[i * 3 + c] = col[i * 3 + c] * (1 - a) + s[c] * a
      alp[i] = a + alp[i] * (1 - a)
    }
  }
  const out = Buffer.alloc(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    const dither = (hash(i % W, (i / W) | 0) - 0.5) / 255
    for (let c = 0; c < 3; c++) out[i * 4 + c] = clamp(col[i * 3 + c] + dither) * 255
    out[i * 4 + 3] = alp[i] * 255
  }
  return out
}

/* ---------- small reusable parts ---------- */
const bow = (x, y, s, color, tails = true) => {
  const L = `M${x} ${y}C${x - 30 * s} ${y - 34 * s} ${x - 78 * s} ${y - 40 * s} ${x - 80 * s} ${y - 6 * s}C${x - 80 * s} ${y + 30 * s} ${x - 34 * s} ${y + 26 * s} ${x} ${y}Z`
  const R = `M${x} ${y}C${x + 30 * s} ${y - 34 * s} ${x + 78 * s} ${y - 40 * s} ${x + 80 * s} ${y - 6 * s}C${x + 80 * s} ${y + 30 * s} ${x + 34 * s} ${y + 26 * s} ${x} ${y}Z`
  const T1 = `M${x - 6 * s} ${y}C${x - 20 * s} ${y + 40 * s} ${x - 44 * s} ${y + 70 * s} ${x - 58 * s} ${y + 104 * s}L${x - 38 * s} ${y + 100 * s}L${x - 26 * s} ${y + 116 * s}C${x - 14 * s} ${y + 76 * s} ${x - 2 * s} ${y + 46 * s} ${x + 6 * s} ${y}Z`
  const T2 = `M${x + 6 * s} ${y}C${x + 20 * s} ${y + 40 * s} ${x + 44 * s} ${y + 70 * s} ${x + 58 * s} ${y + 104 * s}L${x + 38 * s} ${y + 100 * s}L${x + 26 * s} ${y + 116 * s}C${x + 14 * s} ${y + 76 * s} ${x + 2 * s} ${y + 46 * s} ${x - 6 * s} ${y}Z`
  const o = { color, puff: 18 * s, edge: Math.max(3, 9 * s) }
  const f = [F.fan(x - 1, y - 1, 9, 2.4 * s, 0, 1)]
  const out = []
  if (tails) out.push({ d: T1, ...o }, { d: T2, ...o })
  out.push({ d: L, ...o, folds: f }, { d: R, ...o, folds: f }, { d: ell(x, y, 11 * s, 14 * s), ...o, puff: 14 * s, edge: Math.max(3, 6 * s) })
  return out
}
const strap = (d, color, w = 9) => ({ d, stroke: w, color, puff: 8, edge: 4 })
const stitch = (d, c = '#3f0a1c', o = 0.35, w = 1.6, dash = '') => ({ svg: `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` })
const button = (x, y, r = 7) => ({ d: ell(x, y, r, r), color: 'pearl', puff: 12, edge: 4, shine: 1.4 })

/* ---------- the designs ---------- */
const D = {
  slip: (c, o = {}) => [
    strap(`M305 172C312 120 332 78 352 44`, c), strap(`M495 172C488 120 468 78 448 44`, c),
    { d: sym([0, 246], [[40, 244, 78, 214, 95, 164], [104, 208, 118, 238, 134, 270], [128, 330, 104, 372, 100, 418], [104, 480, 146, 530, 154, 600], [172, 720, 196, 850, 206, 940], [130, 966, 60, 962, 0, 958]]),
      color: c, puff: 40, edge: 20, print: o.print,
      folds: [F.cowl(CX, 118, 9.5, 5.5, 122, 268), F.fan(CX, -60, 34, 8, 420, 780, 2), F.crumple(7, 95, 4)] },
  ],
  corset: (c, o = {}) => [
    strap('M286 372C284 270 316 180 346 110', c, 11), strap('M514 372C516 270 484 180 454 110', c, 11),
    { d: sym([0, 432], [[18, 392, 56, 352, 96, 356], [128, 360, 142, 386, 148, 420], [146, 500, 112, 560, 108, 640], [112, 700, 126, 736, 134, 764], [90, 788, 40, 810, 0, 846]]),
      color: c, puff: 44, edge: 20, print: o.print, folds: [F.crumple(5, 60, 2), F.fan(CX, 1500, 60, 1.6, 0, 1)] },
    stitch('M400 436L400 842M352 392C356 540 366 660 360 816M448 392C444 540 434 660 440 816M302 372C312 520 330 640 316 786M498 372C488 520 470 640 484 786', '#3f0a1c', 0.4, 2),
    { svg: [470, 520, 570, 620, 670, 720].map((y) => `<path d="M380 ${y}L420 ${y + 34}M420 ${y}L380 ${y + 34}" stroke="#fff3f3" stroke-width="4" stroke-linecap="round"/>`).join('') },
    ...bow(400, 446, 0.75, o.trim ?? 'ivory'),
  ],
  sundress: (c, o = {}) => [
    { d: sym([0, 742], [[60, 742, 140, 738, 196, 728], [226, 800, 246, 880, 258, 944], [170, 972, 80, 968, 0, 966]]), color: c, print: o.print, puff: 30, edge: 14, folds: [F.gather(CX, 200, 62, 7, 742, 90, 3)] },
    { d: sym([0, 552], [[50, 552, 110, 548, 146, 540], [176, 610, 198, 690, 208, 748], [140, 772, 60, 768, 0, 766]]), color: c, print: o.print, puff: 30, edge: 14, folds: [F.gather(CX, 100, 62, 7, 552, 80, 2)] },
    { d: sym([0, 372], [[40, 372, 80, 370, 100, 366], [134, 430, 152, 510, 158, 560], [100, 582, 50, 578, 0, 576]]), color: c, print: o.print, puff: 30, edge: 14, folds: [F.gather(CX, 60, 58, 6, 372, 70, 1)] },
    strap('M312 190C310 150 314 116 322 84', c, 13), strap('M488 190C490 150 486 116 478 84', c, 13),
    { d: sym([0, 210], [[40, 206, 74, 190, 92, 176], [104, 210, 114, 232, 122, 250], [120, 300, 106, 340, 104, 382], [70, 392, 30, 392, 0, 392]]), color: c, print: o.print, puff: 34, edge: 16, folds: [F.rib(6, 1.7, false), F.crumple(3, 50, 3)] },
    ...bow(322, 84, 0.52, c), ...bow(478, 84, 0.52, c),
  ],
  skirt: (c, o = {}) => [
    { d: sym([0, 268], [[60, 268, 100, 264, 128, 258], [178, 400, 236, 580, 262, 716], [180, 762, 80, 766, 0, 764]]), color: c, print: o.print, puff: 26, edge: 12, folds: [F.pleats(CX, -190, 15, 15), F.crumple(4, 110, 5)] },
    { d: sym([0, 214], [[50, 214, 90, 210, 118, 204], [124, 226, 128, 248, 130, 268], [90, 282, 40, 284, 0, 284]]), color: c, puff: 24, edge: 10, folds: [F.crumple(2, 60, 2)] },
    ...bow(400, 246, 0.8, o.trim ?? 'cherry'),
  ],
  coord: (c, o = {}) => [
    { d: 'M402 470C450 470 490 466 516 458C540 560 560 760 566 944C520 958 460 960 424 952C420 820 410 680 400 590C390 680 380 820 376 952C340 960 280 958 234 944C240 760 260 560 284 458C310 466 350 470 402 470Z', color: c, print: o.print, puff: 36, edge: 18, folds: [F.fan(330, -300, 38, 5, 480, 760, 2), F.crumple(6, 90, 7)] },
    { d: sym([0, 440], [[50, 440, 90, 438, 114, 432], [118, 446, 120, 462, 122, 476], [80, 486, 40, 488, 0, 488]]), color: c, puff: 18, edge: 8 },
    { d: 'M286 172C240 190 204 244 184 344C214 362 250 364 276 354C290 300 300 260 306 220Z', color: c, print: o.print, puff: 32, edge: 14, folds: [F.crumple(6, 48, 3)] },
    { d: mirror('M286 172C240 190 204 244 184 344C214 362 250 364 276 354C290 300 300 260 306 220Z'), color: c, print: o.print, puff: 32, edge: 14, folds: [F.crumple(6, 48, 9)] },
    { d: sym([0, 250], [[20, 214, 44, 176, 60, 142], [84, 150, 104, 160, 120, 176], [126, 260, 130, 340, 134, 424], [80, 440, 40, 442, 0, 440]]), color: c, print: o.print, puff: 38, edge: 18, folds: [F.crumple(7, 74, 5)] },
    { d: 'M400 254C376 220 352 180 338 140C324 150 318 164 314 184C336 200 350 216 358 238C372 246 388 252 400 254Z', color: c, puff: 14, edge: 6 },
    { d: mirror('M400 254C376 220 352 180 338 140C324 150 318 164 314 184C336 200 350 216 358 238C372 246 388 252 400 254Z'), color: c, puff: 14, edge: 6 },
    stitch('M400 256L400 438'), button(400, 296), button(400, 346), button(400, 396),
  ],
  blouse: (c, o = {}) => {
    const sl = 'M300 236C240 206 172 236 146 320C130 388 158 452 214 470C258 478 286 446 296 398Z'
    const cuff = 'M176 446C206 470 240 474 262 460L270 492C240 512 196 504 168 478Z'
    const col = 'M400 238C370 214 346 200 334 188C304 208 290 240 296 274C330 292 376 280 400 238Z'
    return [
      { d: cuff, color: o.trim ?? c, puff: 14, edge: 6 }, { d: mirror(cuff), color: o.trim ?? c, puff: 14, edge: 6 },
      { d: sl, color: c, print: o.print, puff: 48, edge: 22, folds: [F.gather(300, 200, 13, 7, 260, 170, 1), F.crumple(5, 52, 2)] },
      { d: mirror(sl), color: c, print: o.print, puff: 48, edge: 22, folds: [F.gather(500, 200, 13, 7, 260, 170, 4), F.crumple(5, 52, 7)] },
      { d: sym([0, 236], [[30, 220, 56, 204, 68, 190], [92, 204, 112, 222, 122, 244], [126, 380, 116, 500, 120, 588], [132, 650, 144, 700, 150, 736], [100, 760, 50, 762, 0, 760]]), color: c, print: o.print, puff: 42, edge: 20, folds: [F.fan(CX, 40, 26, 5, 520, 730, 3), F.crumple(6, 80, 3)] },
      stitch('M400 244L400 758'),
      ...[330, 400, 470, 540, 610, 680].map((y) => button(400, y, 6.5)),
      { d: col, color: o.trim ?? c, puff: 16, edge: 7 }, { d: mirror(col), color: o.trim ?? c, puff: 16, edge: 7 },
      ...bow(400, 254, 0.72, o.bow ?? 'cherry'),
    ]
  },
  lehenga: (c, o = {}) => {
    const sl = 'M308 158C274 164 250 196 240 262C262 278 288 280 306 270C312 240 316 214 318 196Z'
    const hem = sym([0, 906], [[110, 908, 220, 894, 306, 858], [314, 880, 320, 902, 324, 918], [230, 958, 110, 974, 0, 972]])
    const mid = sym([0, 838], [[104, 840, 206, 826, 286, 794], [289, 804, 291, 812, 293, 820], [210, 852, 104, 866, 0, 864]])
    return [
      { d: sym([0, 446], [[50, 446, 90, 442, 108, 436], [180, 560, 280, 740, 324, 916], [230, 958, 110, 974, 0, 972]]), color: c, print: o.print, puff: 34, edge: 16, folds: [F.fan(CX, 180, 34, 12, 440, 720, 1), F.crumple(4, 120, 3)] },
      { d: mid, color: 'gold', puff: 8, edge: 4, shine: 1.5, shadow: 0.4, folds: [F.fan(CX, 180, 34, 12, 440, 720, 1), F.rib(3, 1.2)] },
      { d: hem, color: 'gold', puff: 10, edge: 5, shine: 1.4, shadow: 0.4, folds: [F.fan(CX, 180, 34, 12, 440, 720, 1), F.quilt(24, 5)] },
      { d: sym([0, 418], [[50, 418, 88, 414, 106, 408], [110, 424, 112, 440, 114, 454], [80, 464, 40, 466, 0, 466]]), color: 'gold', puff: 14, edge: 6, shine: 1.3, folds: [F.quilt(20, 4)] },
      { d: sl, color: o.top ?? c, puff: 28, edge: 12, folds: [F.crumple(3, 40, 2)] }, { d: mirror(sl), color: o.top ?? c, puff: 28, edge: 12, folds: [F.crumple(3, 40, 6)] },
      { d: sym([0, 246], [[32, 240, 58, 200, 64, 146], [78, 148, 90, 152, 100, 162], [112, 210, 122, 240, 124, 262], [122, 300, 108, 330, 104, 352], [70, 364, 34, 366, 0, 366]]), color: o.top ?? c, puff: 38, edge: 18, folds: [F.crumple(5, 60, 4)] },
      { d: 'M464 146C458 200 432 240 400 246C368 240 342 200 336 146', stroke: 9, color: 'gold', puff: 8, edge: 4, shine: 1.4 },
      { d: 'M296 352C340 366 460 366 504 352', stroke: 9, color: 'gold', puff: 8, edge: 4, shine: 1.4 },
    ]
  },
  anarkali: (c, o = {}) => {
    const sl = 'M304 152C268 170 238 260 214 420C206 470 202 510 202 536C220 546 240 546 254 540C268 450 290 340 312 262Z'
    return [
      { d: sl, color: c, puff: 30, edge: 13, folds: [F.crumple(5, 50, 2)] }, { d: mirror(sl), color: c, puff: 30, edge: 13, folds: [F.crumple(5, 50, 8)] },
      { d: 'M204 522C222 532 240 532 256 526', stroke: 12, color: 'gold', puff: 8, edge: 4 }, { d: mirror('M204 522C222 532 240 532 256 526'), stroke: 12, color: 'gold', puff: 8, edge: 4 },
      { d: sym([0, 380], [[50, 380, 84, 376, 98, 370], [160, 540, 228, 740, 250, 912], [170, 956, 80, 962, 0, 960]]), color: c, print: o.print, puff: 32, edge: 15, folds: [F.fan(CX, 60, 34, 11, 372, 700, 2), F.crumple(4, 110, 3)] },
      { d: sym([0, 912], [[80, 914, 166, 908, 242, 868], [246, 884, 249, 900, 250, 912], [170, 956, 80, 962, 0, 960]]), color: 'gold', puff: 10, edge: 5, shine: 1.4, shadow: 0.4, folds: [F.fan(CX, 60, 34, 11, 372, 700, 2), F.quilt(20, 4)] },
      { d: sym([0, 220], [[26, 206, 50, 170, 58, 132], [78, 136, 94, 144, 108, 158], [114, 220, 118, 260, 116, 300], [106, 330, 100, 356, 100, 380], [60, 392, 30, 394, 0, 394]]), color: c, puff: 36, edge: 17, folds: [F.crumple(5, 60, 4)] },
      { d: 'M458 132C450 170 426 206 400 220C374 206 350 170 342 132', stroke: 10, color: 'gold', puff: 8, edge: 4, shine: 1.4 },
      { d: 'M400 224L400 372', stroke: 9, color: 'gold', puff: 8, edge: 4, shine: 1.4 },
      { d: 'M300 376C350 392 450 392 500 376', stroke: 13, color: 'gold', puff: 9, edge: 4, shine: 1.4 },
      ...[250, 285, 320].map((y) => button(400, y, 6)),
    ]
  },
  trousers: (c, o = {}) => [
    { d: 'M400 150C450 150 488 146 506 140C536 220 560 420 590 938C540 956 474 958 428 948C424 760 414 520 400 390C386 520 376 760 372 948C326 958 260 956 210 938C240 420 264 220 294 140C312 146 350 150 400 150Z', color: c, print: o.print, puff: 40, edge: 20, folds: [F.fan(300, -500, 44, 6, 200, 700, 2), F.crumple(7, 100, 6)] },
    { d: sym([0, 100], [[50, 100, 82, 96, 100, 90], [104, 112, 106, 134, 108, 154], [70, 166, 34, 168, 0, 168]]), color: c, puff: 20, edge: 9 },
    stitch('M400 168C402 240 402 320 400 386M312 170C304 210 300 236 296 256M488 170C496 210 500 236 504 256'),
    ...bow(400, 134, 0.62, o.trim ?? c),
  ],
  cardigan: (c, o = {}) => {
    const sl = 'M296 214C246 236 206 330 184 470C172 560 168 640 170 690C196 706 228 704 248 694C262 580 286 460 314 370Z'
    const cuff = 'M170 680C196 696 226 694 250 684L246 736C222 748 194 748 172 736Z'
    return [
      { d: sl, color: c, puff: 40, edge: 18, shine: 0.35, folds: [F.knit(3.4), F.crumple(8, 70, 2)] }, { d: mirror(sl), color: c, puff: 40, edge: 18, shine: 0.35, folds: [F.knit(3.4), F.crumple(8, 70, 8)] },
      { d: cuff, color: c, puff: 18, edge: 8, shine: 0.35, folds: [F.rib(2.6, 2)] }, { d: mirror(cuff), color: c, puff: 18, edge: 8, shine: 0.35, folds: [F.rib(2.6, 2)] },
      { d: sym([0, 380], [[30, 330, 54, 260, 62, 184], [88, 192, 108, 204, 122, 222], [134, 380, 138, 560, 140, 700], [90, 712, 40, 716, 0, 716]]), color: c, puff: 46, edge: 22, shine: 0.35, folds: [F.knit(3.4), F.crumple(7, 90, 4)] },
      { d: sym([0, 692], [[50, 692, 100, 690, 140, 684], [139, 704, 138, 724, 136, 742], [90, 754, 40, 756, 0, 756]]), color: c, puff: 18, edge: 8, shine: 0.35, folds: [F.rib(2.6, 2)] },
      { d: 'M338 184C346 270 376 340 400 384L400 754M462 184C454 270 424 340 400 384', stroke: 15, color: o.trim ?? c, puff: 9, edge: 5, shine: 0.5 },
      ...bow(400, 420, 0.56, o.bow ?? 'cherry'), ...bow(400, 530, 0.56, o.bow ?? 'cherry'), ...bow(400, 640, 0.56, o.bow ?? 'cherry'),
    ]
  },
  bag: (c, o = {}) => [
    { d: 'M282 500C270 300 330 176 400 176C470 176 530 300 518 500', stroke: 21, color: 'gold', puff: 18, edge: 7, shine: 1.6 },
    { d: sym([0, 456], [[80, 456, 150, 456, 176, 462], [216, 470, 232, 520, 242, 640], [250, 740, 232, 790, 178, 796], [100, 804, 50, 804, 0, 804]]), color: c, print: o.print, puff: 62, edge: 26, folds: [F.quilt(64, 10)] },
    { d: sym([0, 450], [[80, 450, 150, 450, 178, 460], [206, 474, 214, 510, 218, 560], [170, 630, 70, 664, 0, 664]]), color: c, print: o.print, puff: 40, edge: 18, folds: [F.crumple(5, 90, 3)] },
    ...bow(400, 640, 1.05, o.trim ?? 'cherry'),
    { d: ell(400, 640, 15, 15), color: 'gold', puff: 16, edge: 6, shine: 1.6 },
  ],
  flats: (c, o = {}) => {
    const shoe = 'M296 250C222 250 196 330 206 460C214 570 232 640 238 726C244 800 268 838 306 838C346 838 368 800 370 726C374 640 392 570 388 460C384 330 366 250 296 250Z'
    const sole = 'M298 420C246 420 238 480 246 556C254 640 262 690 266 738C270 786 284 808 306 808C330 808 342 786 344 738C348 690 354 640 354 556C356 480 348 420 298 420Z'
    const one = (m) => [
      { d: m(shoe), color: c, print: o.print, puff: 54, edge: 24, folds: [F.crumple(3, 80, 2)] },
      { d: m(sole), color: 'ivory', puff: -30, edge: 14, shine: 0.3 },
      { d: m('M298 420C246 420 238 480 246 556C254 640 262 690 266 738C270 786 284 808 306 808C330 808 342 786 344 738C348 690 354 640 354 556C356 480 348 420 298 420Z'), stroke: 6, color: o.trim ?? c, puff: 7, edge: 3, shadow: 0 },
    ]
    return [...one((d) => d), ...one(mirror), ...bow(298, 404, 0.74, o.trim ?? 'cherry'), ...bow(502, 404, 0.74, o.trim ?? 'cherry')]
  },
  earrings: (c, o = {}) => {
    const one = (x) => [
      { d: `M${x} 300C${x - 24} 268 ${x - 20} 226 ${x} 224C${x + 18} 224 ${x + 22} 246 ${x + 12} 258`, stroke: 6, color: 'gold', puff: 8, edge: 3, shine: 1.6 },
      { d: `M${x} 330L${x} 660`, stroke: 5, color: 'gold', puff: 6, edge: 3, shine: 1.6 },
      { d: ell(x, 500, 24, 24), color: 'pearl', puff: 44, edge: 12, shine: 1.3 },
      { d: ell(x, 566, 34, 34), color: 'pearl', puff: 60, edge: 17, shine: 1.3 },
      { d: `M${x} 600C${x + 20} 640 ${x + 62} 690 ${x + 62} 736C${x + 62} 776 ${x + 34} 800 ${x} 800C${x - 34} 800 ${x - 62} 776 ${x - 62} 736C${x - 62} 690 ${x - 20} 640 ${x} 600Z`, color: o.drop ?? 'pearl', puff: 92, edge: 27, shine: 1.4 },
      ...bow(x, 340, 1.15, c),
    ]
    return [...one(272), ...one(528)]
  },
}

const JOBS = {
  'slip-cherry': D.slip('cherry'), 'slip-ice': D.slip('ice'),
  'corset-powder': D.corset('powder', { trim: 'cherry' }), 'corset-ivory': D.corset('ivory', { print: PRINT.bloom('hotpink', 'butter', 62), trim: 'powder' }),
  'sundress-butter': D.sundress('butter', { print: PRINT.bloom('ivory', 'marigold', 66) }), 'sundress-cherry': D.sundress('ivory', { print: PRINT.gingham('cherry', 20) }),
  'skirt-pistachio': D.skirt('pistachio'), 'skirt-gingham': D.skirt('ivory', { print: PRINT.gingham('hotpink', 24) }),
  'coord-powder': D.coord('powder'), 'coord-stripe': D.coord('ivory', { print: PRINT.stripe('emerald', 24, 0.34) }),
  'blouse-ivory': D.blouse('ivory'), 'blouse-dots': D.blouse('cherry', { print: PRINT.dots('ivory', 44, 7), trim: 'ivory', bow: 'wine' }),
  'lehenga-hotpink': D.lehenga('hotpink', { top: 'marigold' }), 'lehenga-emerald': D.lehenga('emerald', { top: 'powder' }),
  'anarkali-wine': D.anarkali('wine'), 'anarkali-pistachio': D.anarkali('pistachio', { print: PRINT.bloom('hotpink', 'butter', 84) }),
  'trousers-cocoa': D.trousers('cocoa'), 'trousers-ivory': D.trousers('ivory', { trim: 'cherry' }),
  'cardigan-powder': D.cardigan('powder'), 'cardigan-ice': D.cardigan('ice', { bow: 'ivory' }),
  'bag-cherry': D.bag('cherry', { trim: 'powder' }), 'bag-pistachio': D.bag('pistachio', { trim: 'ivory' }),
  'flats-powder': D.flats('powder'), 'flats-cherry': D.flats('cherry', { trim: 'ivory' }),
  'earrings-cherry': D.earrings('cherry'), 'earrings-ivory': D.earrings('ivory', { drop: 'hotpink' }),
}

/* ---------- loose satin, used for transitions and fan blades ---------- */
async function satin(name, color, w, h, q = 74) {
  const f = (x, y) => {
    const u = x / w * 3.2 + y / h * 1.1, v = y / h * 1.5
    const warp = noise(u * 0.9 + 3, v * 0.9) * 1.6
    return Math.sin(u * 2.6 + warp * 2.4 + v * 1.2) * 46 + Math.sin(u * 5.1 - warp * 3 + 1) * 17 + noise(u * 3 + warp, v * 2) * 10
  }
  const S = 1400 / w, out = Buffer.alloc(w * h * 3), base = rgb(color)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = f(x, y), gx = (f(x + 1, y) - c) / S * 1.5, gy = (f(x, y + 1) - c) / S * 1.5, l = 1 / Math.hypot(gx, gy, 1)
    const s = shade(base, -gx * l, -gy * l, l, c * 0.12, 0.9), dn = (hash(x, y) - 0.5) * 1.4
    for (let k = 0; k < 3; k++) out[(y * w + x) * 3 + k] = clamp(s[k] * 255 + dn, 0, 255)
  }
  await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: q }).toFile(`public/satin/${name}.webp`)
}

// Shadows are baked in: a live CSS drop-shadow on every garment is what makes phones stutter.
async function withShadow(buf, w, h, dx, dy, r, k) {
  const a = new Float32Array(w * h)
  for (let i = 0; i < a.length; i++) a[i] = buf[i * 4 + 3] / 255
  const sh = blur(a, w, h, r), out = Buffer.alloc(w * h * 4), c = [63, 10, 28]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, sx = x - dx, sy = y - dy
    const s = sx >= 0 && sx < w && sy >= 0 && sy < h ? sh[sy * w + sx] * k : 0
    const t = a[i] + s * (1 - a[i])
    for (let j = 0; j < 3; j++) out[i * 4 + j] = t ? (buf[i * 4 + j] * a[i] + c[j] * s * (1 - a[i])) / t : 0
    out[i * 4 + 3] = t * 255
  }
  return out
}
/** One blade of the hand fan, cut from satin with a scalloped top. */
async function blade(name) {
  const w = 500, h = 1190, pad = 24, W2 = w + pad * 2
  const d = 'M0 80C-5 45 40 25 70 45C80 10 140 5 160 30C175-5 235-5 250 25C265-5 325-5 340 30C360 5 420 10 430 45C460 25 505 45 500 80L262 1190H238Z'
  const shape = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${d}" fill="#fff"/></svg>`)
  const line = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b0823" stop-opacity="0"/><stop offset="1" stop-color="#7b0823" stop-opacity=".5"/></linearGradient></defs><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5"/><path d="M249 640h2V1190h-2z" fill="url(#g)"/></svg>`)
  const cloth = await sharp(`public/satin/${name}.webp`).resize(w, h, { fit: 'fill' }).ensureAlpha().composite([{ input: line }, { input: shape, blend: 'dest-in' }]).png().toBuffer()
  const raw = await sharp(cloth).extend({ left: pad, right: pad, top: 0, bottom: 0, background: '#0000' }).raw().toBuffer()
  await sharp(await withShadow(raw, W2, h, -4, 2, 7, 0.55), { raw: { width: W2, height: h, channels: 4 } }).webp({ quality: 80 }).toFile(`public/satin/blade-${name}.webp`)
}

const only = process.argv[2]
for (const [name, parts] of Object.entries(JOBS)) {
  if (only && !only.split(',').some((o) => name.startsWith(o))) continue
  const buf = await withShadow(await renderGarment(parts), W, H, 0, 24, 13, 0.24)
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/garments/${name}.webp`)
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).resize(400).webp({ quality: 80, alphaQuality: 88 }).toFile(`public/garments/${name}-sm.webp`)
  console.log(name)
}
if (!only || only === 'satin') {
  await satin('cherry', 'cherry', 1400, 1000)
  await satin('powder', 'powder', 700, 1000)
  await satin('pistachio', 'pistachio', 700, 1000)
  await satin('blush', '#f6cfd7', 700, 1000)
  for (const n of ['powder', 'pistachio', 'blush']) await blade(n)
  console.log('satin')
}
