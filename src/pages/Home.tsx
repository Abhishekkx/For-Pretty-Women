import { useState } from 'react'
import { Card } from '../components/Card'
import { Finder } from '../components/Finder'
import { Footer } from '../components/Footer'
import { RibbonButton, RibbonLink } from '../components/RibbonButton'
import { CATEGORIES, startCatalog, useCatalog, type Category } from '../data/catalog'
import { useHang } from '../lib/motion'

/** Products first: most people arrive from a video and already know what they want. */
export function Home() {
  const { products, status } = useCatalog()
  const [type, setType] = useState<Category | ''>('')
  const list = products.filter((p) => !type || p.category === type)
  const first = list.slice(0, 8), rest = list.slice(8)
  return (
    <div className="page home">
      <div className="home-top">
        <h1>Hand picked for pretty women</h1>
        <Finder />
      </div>
      <div className="home-bar">
        <div className="types" role="group" aria-label="Type">
          {(['', ...CATEGORIES] as const).map((c) => <button key={c} aria-pressed={type === c} onClick={() => setType(c)}>{c || 'All'}</button>)}
        </div>
        <RibbonLink to="/explore" tone="pale">Explore the collection</RibbonLink>
      </div>
      <p className="sr" role="status">{status === 'ready' && `${list.length} pieces`}</p>
      {status === 'error'
        ? <div className="empty"><p>The pieces didn’t load. Check your connection.</p><RibbonButton onClick={() => void startCatalog()}>Load again</RibbonButton></div>
        : status === 'ready' && !list.length ? <div className="empty"><p>{type ? `No ${type.toLowerCase()} on the rail right now. New pieces go up often.` : 'The first pieces are being picked. Come back soon.'}</p>{type && <RibbonButton onClick={() => setType('')}>See everything</RibbonButton>}</div>
        : <div className="grid" key={type}>{first.map((p, i) => <Card key={p.code} piece={p} eager={i < 4} />)}</div>}
      <Invite />
      {rest.length > 0 && <div className="grid" key={type + 'more'}>{rest.map((p) => <Card key={p.code} piece={p} />)}</div>}
      <div className="fresh-more"><RibbonLink to="/shop">Sort by price or occasion</RibbonLink></div>
      <Footer />
    </div>
  )
}

function Invite() {
  const ref = useHang<HTMLElement>()
  return (
    <section className="invite" ref={ref}>
      <div className="invite-text"><h2>Come and untie the bow</h2><p>See the collection the slow way, hung along one long satin ribbon.</p><RibbonLink to="/explore" tone="pale">Explore the collection</RibbonLink></div>
      <div className="invite-rail" aria-hidden>
        {['corset-powder', 'sundress-butter', 'cardigan-ice'].map((a) => <img key={a} src={`/garments/${a}.webp`} alt="" width={800} height={1000} loading="lazy" draggable={false} />)}
      </div>
    </section>
  )
}
