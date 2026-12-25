import type { PointerEvent } from 'react'
import { rupees, type Product } from '../data/catalog'
import { toggleSaved, useSaved } from '../lib/saved'
import { Go } from '../lib/router'
import { finePointer, calm, useHang } from '../lib/motion'
import { Bow } from './Bow'

export const Tag = ({ code, className = '' }: { code: string; className?: string }) => (
  <span className={`tag ${className}`}>
    <svg className="tag-string" viewBox="0 0 40 46" aria-hidden><path d="M20 46C8 34 8 14 22 2M20 46C30 32 30 16 22 2" /></svg>
    <span className="tag-paper"><span className="sr">Code </span>{code}</span>
  </span>
)

export function SaveButton({ piece, label = false }: { piece: Product; label?: boolean }) {
  const on = useSaved().includes(piece.code)
  return (
    <button className={`save ${label ? 'save-wide' : ''}`} aria-pressed={on} aria-label={label ? undefined : `Save ${piece.name}`} onClick={() => toggleSaved(piece.code)}>
      <Bow tied={on} />{label && <span>{on ? 'Saved' : 'Save'}</span>}
    </button>
  )
}

const tilt = (e: PointerEvent<HTMLElement>) => {
  if (!finePointer || calm) return
  const el = e.currentTarget, r = el.getBoundingClientRect()
  el.style.setProperty('--rx', String((e.clientX - r.left) / r.width - 0.5))
  el.style.setProperty('--ry', String((e.clientY - r.top) / r.height - 0.5))
}
const rest = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--rx', '0'); e.currentTarget.style.setProperty('--ry', '0') }

export function Card({ piece, eager = false }: { piece: Product; eager?: boolean }) {
  const ref = useHang<HTMLElement>()
  return (
    <article ref={ref} className="card" data-piece onPointerMove={tilt} onPointerLeave={rest}>
      <Go to={`/p/${piece.code}`} morph className="card-link">
        <span className="card-stage">
          <span className={`lace lace-${piece.ground}`} />
          <img data-art className={`card-art ${piece.fit === 'photo' ? 'is-photo' : ''}`} src={piece.thumb} alt="" width={400} height={500} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
          <Tag code={piece.code} />
        </span>
        <span className="card-name">{piece.name}</span>
        <span className="card-price">{rupees(piece.price)}</span>
      </Go>
      <SaveButton piece={piece} />
    </article>
  )
}
