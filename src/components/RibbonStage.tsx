import { useEffect, useRef } from 'react'
import { calm, clamp, ease, finePointer, span, through, useFrame } from '../lib/motion'
import type { Ribbon } from '../ribbon/Ribbon'

/** Holds the ribbon and tells it which pose the current scroll position calls for. */
export function RibbonStage() {
  const box = useRef<HTMLCanvasElement>(null), rib = useRef<Ribbon | null>(null), ptr = useRef([0, 0])
  useEffect(() => {
    let off = false
    const ready = () => { document.documentElement.dataset.ribbon = '1'; dispatchEvent(new Event('ribbon-ready')) }
    import('../ribbon/Ribbon').then(({ Ribbon }) => {
      if (off || !box.current) return
      rib.current = new Ribbon(box.current, calm)
      if (import.meta.env.DEV) Object.assign(window, { __ribbon: rib.current })
      requestAnimationFrame(ready)
    }).catch(() => { document.documentElement.classList.add('no-ribbon'); ready() })
    let w = innerWidth
    // phones resize the window every time the address bar hides; only a width change matters there
    const size = () => { if (finePointer || innerWidth !== w) { w = innerWidth; rib.current?.resize() } }
    const move = (e: PointerEvent) => { ptr.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5] }
    addEventListener('resize', size)
    if (finePointer) addEventListener('pointermove', move, { passive: true })
    return () => { off = true; delete document.documentElement.dataset.ribbon; removeEventListener('resize', size); removeEventListener('pointermove', move); rib.current?.dispose(); rib.current = null }
  }, [])

  useFrame((f) => {
    const r = rib.current
    if (!r) return
    const at = (id: string) => document.getElementById(id)?.getBoundingClientRect()
    const vow = at('vow'), rail = at('rail'), end = at('end')
    if (!vow || !end) return
    const vh = f.vh
    if (end.top < vh * 1.1) { r.a = 'away'; r.b = 'end'; r.m = span(end.top, vh * 0.95, vh * 0.08) }
    else if (rail && rail.bottom < vh) { r.a = 'rail'; r.b = 'away'; r.m = ease(span(rail.bottom, vh, vh * 0.35)) }
    else if (rail && rail.top < vh * 0.9) { r.a = 'curl'; r.b = 'rail'; r.m = span(rail.top, vh * 0.9, 0) }
    else if (vow.top < 0) { r.a = 'sweep'; r.b = 'curl'; r.m = ease(span(through(vow, vh), 0.58, 1)) }
    else { r.a = 'bow'; r.b = 'sweep'; r.m = clamp(span(vow.top, vh * 0.94, 0)) }
    r.lift = Math.max(0, -end.top / vh)
    r.flow = f.y * 0.0022
    r.px = ptr.current[0]; r.py = ptr.current[1]
    r.frame(f.time, f.dt)
  })
  return <canvas ref={box} className="ribbon" aria-hidden />
}
