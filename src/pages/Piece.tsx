import { useRef, useState, type PointerEvent } from 'react'
import { Card, SaveButton, Tag } from '../components/Card'
import { Footer } from '../components/Footer'
import { RibbonButton, RibbonOut } from '../components/RibbonButton'
import { rupees, useCatalog, type Product } from '../data/catalog'
import { calm, useFrame } from '../lib/motion'
import { Go } from '../lib/router'

export function Piece({ piece: p }: { piece: Product }) {
  const { products } = useCatalog()
  const [said, setSaid] = useState('')
  const art = useRef<HTMLDivElement>(null), aim = useRef({ x: 0, y: 0 }), cur = useRef({ x: 0, y: 0, vx: 0 })
  useFrame((f) => {
    if (calm) return
    const c = cur.current, a = aim.current
    // a light spring, so the piece swings past and settles like it is on a hook
    c.vx += ((a.x - c.x) * 60 - c.vx * 5) * f.dt; c.x += c.vx * f.dt
    c.y += (a.y - c.y) * Math.min(1, f.dt * 6)
    art.current!.style.transform = `rotateY(${(c.x * 34).toFixed(2)}deg) rotateX(${(-c.y * 12).toFixed(2)}deg) rotateZ(${(c.x * -3).toFixed(2)}deg)`
  })
  const move = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); aim.current = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 } }
  const share = async () => {
    const data = { title: p.name, url: location.origin + `/p/${p.code}` }
    try {
      if (navigator.share) await navigator.share(data)
      else { await navigator.clipboard.writeText(data.url); setSaid('Link copied') }
    } catch (e) { if ((e as Error).name !== 'AbortError') setSaid('Couldn’t copy. The link is in your address bar.') }
  }
  const kin = products.filter((o) => o.code !== p.code && o.category !== p.category && o.occasions.some((x) => p.occasions.includes(x))).slice(0, 4)
  const buy = p.link
    ? <RibbonOut href={p.link}>Buy at {p.store}</RibbonOut>
    : <RibbonButton onClick={() => setSaid('This is a sample piece, so it has no store link yet.')}>Buy at {p.store}</RibbonButton>
  return (
    <div className="page piece">
      <div className="piece-top">
        <div className="stage" onPointerMove={move} onPointerLeave={() => (aim.current = { x: 0, y: 0 })}>
          <span className={`lace lace-${p.ground}`} aria-hidden />
          <div className={`stage-art ${p.fit === 'photo' ? 'is-photo' : ''}`} ref={art}><img data-art style={{ viewTransitionName: 'piece' }} src={p.image} alt={p.name} width={800} height={1000} draggable={false} /></div>
          <Tag code={p.code} className="tag-big" />
        </div>
        <div className="facts">
          <h1>{p.name}</h1>
          <p className="facts-price">{rupees(p.price)}</p>
          <p className="facts-note">{p.note}</p>
          <div className="facts-act">{buy}<div className="facts-small"><SaveButton piece={p} label /><button className="textlink" onClick={share}>Share</button></div></div>
          <p className="facts-said" role="status">{said}</p>
          <dl>
            <div><dt>Sold by</dt><dd>{p.store}</dd></div>
            {p.occasions.length > 0 && <div><dt>Wear it to</dt><dd>{p.occasions.map((o, i) => <span key={o}>{i > 0 && ', '}<Go to={`/shop?for=${encodeURIComponent(o)}`}>{o}</Go></span>)}</dd></div>}
            <div><dt>Sizes and returns</dt><dd>Chosen and handled at {p.store}</dd></div>
          </dl>
          <p className="facts-fine">Prices change often, so {p.store} has the final one. We may earn a commission if you buy.</p>
        </div>
      </div>
      {kin.length > 0 && <section className="kin"><h2>Hangs well with</h2><div className="grid">{kin.map((k) => <Card key={k.code} piece={k} />)}</div></section>}
      <Footer />
    </div>
  )
}
