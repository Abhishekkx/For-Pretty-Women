import { Go } from '../lib/router'
import { useSaved } from '../lib/saved'
import { Bow } from './Bow'

/** Top bar on wide screens, thumb bar on phones. */
export function Chrome({ path, onFind }: { path: string; onFind: () => void }) {
  const n = useSaved().length
  const here = (p: string) => (path === p ? { 'aria-current': 'page' as const } : {})
  return (
    <>
      <header className="top">
        <Go to="/" className="top-home" aria-label="Home"><Bow /></Go>
        <nav aria-label="Main">
          <Go to="/shop" {...here('/shop')}>All pieces</Go>
          <Go to="/explore" {...here('/explore')}>Explore</Go>
          <Go to="/about" {...here('/about')}>How we pick</Go>
          <Go to="/saved" {...here('/saved')}>Saved{n > 0 && <span className="count">{n}</span>}</Go>
          <button onClick={onFind}>Find a code</button>
        </nav>
      </header>
      <nav className="thumb" aria-label="Main">
        <Go to="/" {...here('/')}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 11 12 4l8 7v8.5H4zM9.500 19.500v-5a2.500 2.500 0 0 1 5 0v5" /></svg>Home</Go>
        <Go to="/explore" {...here('/explore')}><svg viewBox="0 0 24 24" aria-hidden><path d="M12 8.500c0-1.500 2-1.700 2-3.500a2 2 0 0 0-4 0M12 8.500 3 15.500c-1 .8-.6 2 .8 2h16.400c1.400 0 1.800-1.200.8-2z" /></svg>Explore</Go>
        <button className="thumb-find" onClick={onFind}><span><Bow /></span>Find</button>
        <Go to="/saved" {...here('/saved')}><svg viewBox="0 0 24 24" aria-hidden><path d="M12 19.500S4 14.800 4 9.300A4.200 4.200 0 0 1 12 7.400a4.200 4.200 0 0 1 8 1.900c0 5.500-8 10.200-8 10.200Z" /></svg>Saved{n > 0 && <span className="count">{n}</span>}</Go>
        <Go to="/about" {...here('/about')}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 12.500V5h7.500l8.500 8.500-7 7zM8.300 9.300h.01" /></svg>About</Go>
      </nav>
    </>
  )
}
