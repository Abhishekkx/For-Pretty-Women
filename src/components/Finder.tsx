import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { rupees, useCatalog } from '../data/catalog'
import { go } from '../lib/router'
import { holdScroll } from '../lib/motion'
import { RibbonButton } from './RibbonButton'

/** Type the number from the video, land on the piece. */
export function Finder({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const id = useId(), { products } = useCatalog()
  const [code, setCode] = useState(''), [miss, setMiss] = useState('')
  const hit = products.find((p) => p.code === code)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (hit) { onDone?.(); void go(`/p/${hit.code}`); return }
    setMiss(code ? `No piece has the code ${code}. Check the number in the video and try again.` : 'Type the number you saw in the video.')
  }
  return (
    <form className={`finder ${hit ? 'is-hit' : ''}`} onSubmit={submit} noValidate>
      <label htmlFor={id}>Code from the video</label>
      <div className="finder-row">
        <div className="finder-tag">
          <input id={id} value={code} autoFocus={autoFocus} inputMode="numeric" autoComplete="off" maxLength={5} placeholder="101" aria-describedby={id + 'm'}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setMiss('') }} />
        </div>
        <RibbonButton type="submit">Find it</RibbonButton>
      </div>
      <p id={id + 'm'} className="finder-msg" role="status">
        {miss || (hit && <><img src={hit.thumb} alt="" width={40} height={50} />{hit.name}, {rupees(hit.price)}</>)}
      </p>
    </form>
  )
}

export function FinderDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) { d.showModal(); holdScroll(true) }
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="find-h" onClose={() => { holdScroll(false); onClose() }} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="sheet-in">
        <h2 id="find-h">Which one did you love?</h2>
        {open && <Finder autoFocus onDone={() => ref.current?.close()} />}
        <button className="textlink" onClick={() => ref.current?.close()}>Close</button>
      </div>
    </dialog>
  )
}
