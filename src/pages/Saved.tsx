import { Card } from '../components/Card'
import { Footer } from '../components/Footer'
import { RibbonButton, RibbonLink } from '../components/RibbonButton'
import { useCatalog } from '../data/catalog'
import { useSaved } from '../lib/saved'

export function Saved({ onFind }: { onFind: () => void }) {
  const { products } = useCatalog(), codes = useSaved()
  const list = codes.flatMap((c) => products.find((p) => p.code === c) ?? [])
  return (
    <div className="page shop">
      <h1>Your little wardrobe</h1>
      {list.length ? <><p className="page-sub">Saved on this device.</p><div className="grid">{list.map((p) => <Card key={p.code} piece={p} eager />)}</div></>
        : <div className="empty"><img src="/garments/slip-ice-sm.webp" alt="" width={200} height={250} /><p>Nothing hanging here yet. Tie the bow on any piece and it’ll wait for you here.</p><div className="row"><RibbonLink to="/shop">See all pieces</RibbonLink><RibbonButton tone="pale" onClick={onFind}>Find a code</RibbonButton></div></div>}
      <Footer />
    </div>
  )
}
