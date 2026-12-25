import { useEffect, useState } from 'react'
import { Chrome } from './components/Chrome'
import { FinderDialog } from './components/Finder'
import { Loader } from './components/Loader'
import { useUrl } from './lib/router'
import { useCatalog } from './data/catalog'
import { Explore } from './pages/Explore'
import { Home } from './pages/Home'
import { Shop } from './pages/Shop'
import { Piece } from './pages/Piece'
import { Saved } from './pages/Saved'
import { About } from './pages/About'
import { Missing } from './pages/Missing'

const HEAD = 'Hand picked for pretty women'

export function App() {
  const url = useUrl(), path = url.pathname.replace(/\/+$/, '') || '/'
  const { products, status } = useCatalog()
  const [finding, setFinding] = useState(false)
  const code = path.startsWith('/p/') ? path.slice(3) : ''
  const piece = products.find((p) => p.code === code)

  useEffect(() => {
    const t = piece?.name ?? ({ '/shop': 'All pieces', '/explore': 'Explore the collection', '/saved': 'Saved pieces', '/about': 'How we pick' } as Record<string, string>)[path]
    document.title = t ? `${t} | ${HEAD}` : HEAD
    document.documentElement.dataset.page = path.split('/')[1] || 'home'
    if (path !== '/explore') document.documentElement.dataset.ground = 'powder'
  }, [path, piece])

  const find = () => setFinding(true)
  let page
  if (path === '/') page = <Home />
  else if (path === '/explore') page = <Explore />
  else if (path === '/shop') page = <Shop url={url} />
  else if (path === '/saved') page = <Saved onFind={find} />
  else if (path === '/about') page = <About />
  else if (piece) page = <Piece key={code} piece={piece} />
  else if (code && status === 'loading') page = <div className="page" />
  else page = <Missing code={code} onFind={find} />

  return (
    <>
      <a className="skip" href="#main">Skip to the pieces</a>
      <div className="ground" aria-hidden />
      <Chrome path={path} onFind={find} />
      <main id="main" tabIndex={-1}>{page}</main>
      <FinderDialog open={finding} onClose={() => setFinding(false)} />
      <Loader />
    </>
  )
}
