import { useRef, type CSSProperties, type FocusEvent } from 'react'
import { Card, Tag } from '../components/Card'
import { Finder } from '../components/Finder'
import { Footer } from '../components/Footer'
import { RibbonLink } from '../components/RibbonButton'
import { RibbonStage } from '../components/RibbonStage'
import { OCCASIONS, rupees, useCatalog, type Occasion, type Product } from '../data/catalog'
import { calm, clamp, ease, jump, span, through, useFrame } from '../lib/motion'
import { Go } from '../lib/router'

export function Explore() {
  const { products } = useCatalog()
  useFrame((f) => {
    // the room changes colour with whichever section holds the middle of the screen
    let g = 'powder'
    document.querySelectorAll<HTMLElement>('[data-room]').forEach((s) => { if (s.getBoundingClientRect().top < f.vh * 0.5) g = s.dataset.room! })
    if (document.documentElement.dataset.ground !== g) document.documentElement.dataset.ground = g
  })
  return (
    <>
      <RibbonStage />
      <section className="hero" data-room="powder">
        <h1><span>Hand picked</span> <span>for pretty</span> <span>women</span></h1>
        <div className="hero-find"><p>Saw something you love in one of our videos? Type its code and we’ll take you to it.</p><Finder /></div>
      </section>
      <Vow />
      {products.length > 0 && <Rail pieces={products.slice(0, 9)} />}
      <Fan products={products} />
      {products.length > 9 && <section className="fresh" data-room="pearl">
        <div className="fresh-head"><h2>More on the rail</h2><p>Others we couldn’t leave out.</p></div>
        <div className="grid grid-dance">{products.slice(9, 17).map((p) => <Card key={p.code} piece={p} />)}</div>
        <div className="fresh-more"><RibbonLink to="/shop">See all {products.length} pieces</RibbonLink></div>
      </section>}
      <section id="end" className="end" data-room="powder">
        <div className="end-in"><h2>Got a code? Pull the ribbon.</h2><Finder /></div>
      </section>
      <Footer />
    </>
  )
}

const VOW = 'Thousands of things go viral every week. We look at all of them, and keep the few you’d actually wear twice.'.split(' ')
function Vow() {
  const sec = useRef<HTMLElement>(null), p = useRef<HTMLParagraphElement>(null)
  useFrame((f) => {
    const r = sec.current!.getBoundingClientRect()
    if (r.top > f.vh || r.bottom < 0) return
    const t = span(through(r, f.vh), 0.0, 0.52) * (VOW.length + 4)
    const w = p.current!.children
    for (let i = 0; i < w.length; i++) (w[i] as HTMLElement).style.opacity = String(0.16 + 0.84 * clamp((t - i) / 4))
  })
  return (
    <section id="vow" ref={sec} className="vow">
      <div className="vow-in"><p ref={p}>{VOW.map((w, i) => <span key={i}>{w} </span>)}</p></div>
    </section>
  )
}

const vee = ([dx, y]: [number, number] = [0, 40]) => `M400 0V${Math.max(0, y - dx * 0.55)}` + (dx ? `M${400 - dx} ${y}L400 ${Math.max(0, y - dx * 0.55)}L${400 + dx} ${y}` : '')

/** Clothes hung along the ribbon. They slide as you scroll and swing with your speed. */
function Rail({ pieces }: { pieces: Product[] }) {
  const sec = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null)
  const swing = useRef<{ a: number; v: number }[]>([]), width = useRef(0)
  useFrame((f) => {
    const r = sec.current!.getBoundingClientRect(), t = track.current!
    if (r.top > f.vh * 1.2 || r.bottom < -f.vh * 0.2) return
    const w = t.scrollWidth
    if (w !== width.current) { width.current = w; sec.current!.style.height = `${Math.max(0, w - f.vw) + f.vh * 1.15}px` }
    const p = clamp(-r.top / Math.max(1, r.height - f.vh))
    t.style.transform = `translate3d(${-p * Math.max(0, w - f.vw)}px,0,0)`
    const drop = ease(span(r.top, f.vh * 0.55, 0))
    const speed = p > 0 && p < 1 ? f.v : 0
    const kids = t.children
    for (let i = 0; i < kids.length; i++) {
      const s = (swing.current[i] ??= { a: 0, v: 0 }), stiff = 34 + (i % 3) * 7
      if (!calm) {
        s.v += (-s.a * stiff - s.v * 2.6 + clamp(speed * 0.055, -130, 130) + Math.sin(f.time * 0.9 + i * 1.7) * 9) * f.dt
        s.a += s.v * f.dt
      }
      const mine = calm ? 1 : clamp(drop * 1.6 - i * 0.12), k = kids[i] as HTMLElement
      k.style.transform = `translate3d(0,${(1 - mine) * -110}%,0) rotate(${s.a.toFixed(3)}deg) rotateY(${(s.a * 2.4).toFixed(2)}deg)`
    }
  })
  // tabbing to a piece that is off to the side brings it into view
  const reveal = (e: FocusEvent) => {
    if (!e.target.matches(':focus-visible')) return
    const el = (e.target as HTMLElement).closest<HTMLElement>('.hang')!, s = sec.current!
    const max = track.current!.scrollWidth - innerWidth, x = clamp(el.offsetLeft - innerWidth / 2 + el.offsetWidth / 2, 0, max)
    jump(s.offsetTop + (x / Math.max(1, max)) * (s.offsetHeight - innerHeight))
  }
  return (
    <section id="rail" ref={sec} className="rail" data-room="pistachio" aria-labelledby="rail-h">
      <div className="rail-in">
        <h2 id="rail-h">This week’s favourites</h2>
        <div className="rail-track" ref={track} onFocus={reveal}>
          {pieces.map((p, i) => (
            <div className="hang" key={p.code} data-piece style={{ '--len': `${[4, 9, 2, 7, 5][i % 5]}svh` } as CSSProperties}>
              <Go to={`/p/${p.code}`} morph>
                <span className="hang-line" aria-hidden />
                <svg className="hang-v" viewBox="0 0 800 1000" aria-hidden><path d={vee(p.hook)} /></svg>
                <img data-art className={p.fit === 'photo' ? 'is-photo' : ''} src={p.image} alt="" width={400} height={500} draggable={false} />
                <Tag code={p.code} />
                <span className="hang-text">{p.name}<b>{rupees(p.price)}</b></span>
              </Go>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const FACE: Record<Occasion, [string, string]> = {
  College: ['skirt-gingham', 'blush'], Brunch: ['sundress-butter', 'pistachio'], Vacation: ['coord-stripe', 'powder'], 'Date night': ['slip-cherry', 'blush'],
  Office: ['blouse-ivory', 'pistachio'], Festivals: ['anarkali-wine', 'powder'], 'Wedding season': ['lehenga-emerald', 'blush'],
}
/** A satin hand fan, one blade per occasion. On phones the open fan turns so each blade gets its moment. */
function Fan({ products }: { products: Product[] }) {
  const sec = useRef<HTMLElement>(null), fan = useRef<HTMLDivElement>(null)
  useFrame((f) => {
    const r = sec.current!.getBoundingClientRect()
    if (r.top > f.vh || r.bottom < 0) return
    const p = through(r, f.vh), narrow = f.vw < 800, mid = (OCCASIONS.length - 1) / 2
    const enter = span(r.top, f.vh * 0.7, 0)
    const open = calm ? 1 : ease(narrow ? span(p, 0, 0.16) : span(p, 0.02, 0.62))
    const step = narrow ? 24 : Math.min(24, 15.5 + f.vw / 420)
    const turn = narrow ? ease(open) * (mid * step) - span(p, 0.2, 0.92) * mid * 2 * step : 0
    const kids = fan.current!.children
    fan.current!.style.transform = `translate3d(0,${(1 - ease(enter)) * 40}%,0) rotateX(${(1 - open) * 34}deg)`
    for (let i = 0; i < kids.length; i++) (kids[i] as HTMLElement).style.transform = `rotate(${((i - mid) * step * open + turn).toFixed(2)}deg)`
  })
  return (
    <section ref={sec} className="fan-sec" data-room="wine" aria-labelledby="fan-h">
      <div className="fan-in">
        <h2 id="fan-h">Where are you wearing it?</h2>
        <div className="fan" ref={fan}>
          {OCCASIONS.map((o) => (
            <div className="blade-pivot" key={o}>
              <Go className="blade" to={`/shop?for=${encodeURIComponent(o)}`} style={{ '--satin': `url(/satin/blade-${FACE[o][1]}.webp)` } as CSSProperties}>
                <span className="blade-cloth" aria-hidden />
                <span className="blade-in">
                <img src={`/garments/${FACE[o][0]}-sm.webp`} alt="" width={400} height={500} loading="lazy" draggable={false} />
                <span className="blade-name">{o}</span>
                <span className="blade-n">{products.filter((p) => p.occasions.includes(o)).length > 0 && `${products.filter((p) => p.occasions.includes(o)).length} ${products.filter((p) => p.occasions.includes(o)).length === 1 ? 'piece' : 'pieces'}`}</span></span>
              </Go>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
