import type { AnchorHTMLAttributes, ButtonHTMLAttributes, PointerEvent, ReactNode } from 'react'
import { Go } from '../lib/router'

// The sheen sits where the pointer is, the way light moves over satin.
const sheen = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--sx', `${((e.clientX - r.left) / r.width) * 100}%`)
}
type Tone = { tone?: 'cherry' | 'pale'; children: ReactNode }
const inner = (c: ReactNode) => <><span className="rb-cloth" aria-hidden /><span className="rb-text">{c}</span></>

export const RibbonButton = ({ tone = 'cherry', children, ...p }: Tone & ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button className={`rb rb-${tone}`} onPointerMove={sheen} {...p}>{inner(children)}</button>
export const RibbonLink = ({ tone = 'cherry', children, to, ...p }: Tone & { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) =>
  <Go to={to} className={`rb rb-${tone}`} onPointerMove={sheen} {...p}>{inner(children)}</Go>
export const RibbonOut = ({ tone = 'cherry', children, ...p }: Tone & AnchorHTMLAttributes<HTMLAnchorElement>) =>
  <a className={`rb rb-${tone}`} onPointerMove={sheen} target="_blank" rel="sponsored noopener" {...p}>{inner(children)}</a>
