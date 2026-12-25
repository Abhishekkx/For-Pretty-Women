import { Footer } from '../components/Footer'
import { RibbonLink } from '../components/RibbonButton'

const steps = [
  ['We watch what’s going viral', 'Reels, store bestsellers, the dress that’s suddenly everywhere. Most of it doesn’t make it past this step.', 'sundress-cherry'],
  ['We pick the ones worth wearing', 'Good shape, fair price, a colour you’ll reach for again. If we wouldn’t send it to a friend, it doesn’t go up.', 'corset-powder'],
  ['You buy it from the store', 'Every piece opens at the store that sells it. You pay them, they deliver it, and they handle returns.', 'bag-cherry'],
]
export const About = () => (
  <div className="page about">
    <h1>Picked by hand, one piece at a time</h1>
    <ol className="steps">{steps.map(([h, t, art]) => (
      <li key={h}><img src={`/garments/${art}.webp`} alt="" width={800} height={1000} loading="lazy" /><div><h2>{h}</h2><p>{t}</p></div></li>))}
    </ol>
    <section className="honest">
      <div><h2>How we make money</h2>
      <p>Some links on this site are affiliate links. When you buy through one, the store pays us a small commission. You pay the same price either way.</p>
      <p>Stores change prices and run out of sizes without telling us, so check the final price on their page before you pay.</p>
      <RibbonLink to="/shop" tone="pale">See all pieces</RibbonLink></div>
    </section>
    <Footer />
  </div>
)
