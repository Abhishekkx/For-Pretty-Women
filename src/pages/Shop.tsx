import { Card } from '../components/Card'
import { Footer } from '../components/Footer'
import { RibbonButton } from '../components/RibbonButton'
import { CATEGORIES, OCCASIONS, startCatalog, useCatalog } from '../data/catalog'
import { setQuery } from '../lib/router'

const SORTS = { '': 'Newest', low: 'Price, low to high', high: 'Price, high to low' }
export function Shop({ url }: { url: URL }) {
  const { products, status } = useCatalog(), q = url.searchParams
  const type = q.get('type') ?? '', occ = q.get('for') ?? '', sort = q.get('sort') ?? '', max = Number(q.get('under')) || 0
  const list = products.filter((p) => (!type || p.category === type) && (!occ || (p.occasions as string[]).includes(occ)) && (!max || p.price < max))
  if (sort === 'low') list.sort((a, b) => a.price - b.price)
  if (sort === 'high') list.sort((a, b) => b.price - a.price)
  return (
    <div className="page shop">
      <h1>{occ || type || 'Everything we picked'}</h1>
      <div className="filters">
        <div className="types" role="group" aria-label="Type">
          {['', ...CATEGORIES].map((c) => <button key={c} aria-pressed={type === c} onClick={() => setQuery({ type: c })}>{c || 'All'}</button>)}
        </div>
        <div className="selects">
          <label>For<select value={occ} onChange={(e) => setQuery({ for: e.target.value })}><option value="">any day</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label>Under<select value={max || ''} onChange={(e) => setQuery({ under: e.target.value })}><option value="">any price</option>{[500, 1000, 1500, 2500].map((n) => <option key={n} value={n}>₹{n.toLocaleString('en-IN')}</option>)}</select></label>
          <label>Sort<select value={sort} onChange={(e) => setQuery({ sort: e.target.value })}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
      </div>
      <p className="sr" role="status">{list.length} pieces</p>
      {status === 'ready' && !products.length ? <div className="empty"><p>The first pieces are being picked. Come back soon.</p></div>
        : status === 'error' ? <div className="empty"><p>The pieces didn’t load. Check your connection.</p><RibbonButton onClick={() => void startCatalog()}>Load again</RibbonButton></div>
        : status === 'ready' && !list.length ? <div className="empty"><p>Nothing fits all of those at once. Loosen one and try again.</p><RibbonButton onClick={() => setQuery({ type: '', for: '', under: '' })}>Clear the filters</RibbonButton></div>
        : <div className="grid" key={type + occ + sort + max}>{list.map((p, i) => <Card key={p.code} piece={p} eager={i < 4} />)}</div>}
      <Footer />
    </div>
  )
}
