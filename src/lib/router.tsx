import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { calm, jump } from './motion'

// A five-page site needs very little router, and owning it lets the satin veil
// and the garment morph wrap the exact moment the page changes.
const subs = new Set<() => void>()
const snap = () => location.pathname + location.search
export const useUrl = () => new URL(useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), snap), location.origin)
const emit = () => flushSync(() => subs.forEach((f) => f()))

const keep = () => sessionStorage.setItem('y:' + (history.state?.id ?? 'first'), String(scrollY))
addEventListener('popstate', () => {
  emit()
  const y = Number(sessionStorage.getItem('y:' + (history.state?.id ?? 'first')) ?? 0)
  requestAnimationFrame(() => jump(y))
})
addEventListener('scrollend', keep)

function swap(to: string) {
  keep()
  history.pushState({ id: crypto.randomUUID?.() ?? String(Math.random()) }, '', to)
  emit()
  jump(0)
  document.getElementById('main')?.focus({ preventScroll: true })
}

/** Resolves at once everywhere but Explore, where the 3D ribbon has to arrive first. */
export const ribbonReady = () => new Promise<void>((r) => {
  if (location.pathname !== '/explore' || document.documentElement.dataset.ribbon) r()
  else addEventListener('ribbon-ready', () => r(), { once: true })
})
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
let busy = false
export async function go(to: string, art?: HTMLElement | null) {
  if (busy) return
  if (to === snap()) return jump(0, true)
  if (calm) return swap(to)
  busy = true
  try {
    if (art && document.startViewTransition) {
      art.style.viewTransitionName = 'piece'
      const t = document.startViewTransition(() => { art.style.viewTransitionName = ''; swap(to) })
      await t.finished.catch(() => {})
      return
    }
    const veil = document.getElementById('veil')!
    veil.dataset.state = 'cover'
    await wait(520)
    swap(to)
    await wait(90)
    await Promise.race([ribbonReady(), wait(4000)])
    veil.dataset.state = 'lift'
    await wait(620)
    veil.dataset.state = 'rest'
  } finally { busy = false }
}

/** Change only the query, without a page transition. */
export function setQuery(q: Record<string, string>) {
  const p = new URLSearchParams(location.search)
  for (const [k, v] of Object.entries(q)) v ? p.set(k, v) : p.delete(k)
  const s = p.toString()
  history.replaceState(history.state, '', location.pathname + (s ? '?' + s : ''))
  emit()
}

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; morph?: boolean }
export function Go({ to, morph, onClick, ...rest }: Props) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    void go(to, morph ? e.currentTarget.closest('[data-piece]')?.querySelector<HTMLElement>('[data-art]') : null)
  }
  const warm = () => { if (to === '/explore') void import('../ribbon/Ribbon').catch(() => {}) }
  return <a href={to} onClick={click} onPointerEnter={warm} onFocus={warm} {...rest} />
}
