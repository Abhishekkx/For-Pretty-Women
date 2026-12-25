import { Go } from '../lib/router'
import { CATEGORIES } from '../data/catalog'

export const Footer = () => (
  <footer className="foot">
    <p className="foot-line">Hand picked for pretty women</p>
    <div className="foot-row">
      <nav aria-label="Categories">{CATEGORIES.map((c) => <Go key={c} to={`/shop?type=${encodeURIComponent(c)}`}>{c}</Go>)}</nav>
      <p>Some links here are affiliate links. If you buy through one, the store pays us a small commission and your price stays the same. <Go to="/about">How we pick</Go></p>
    </div>
  </footer>
)
