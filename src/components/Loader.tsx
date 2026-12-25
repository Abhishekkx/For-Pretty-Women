import { useEffect, useState } from 'react'
import { calm, holdScroll } from '../lib/motion'
import { ribbonReady } from '../lib/router'

/**
 * The satin veil. On first load a bow draws itself on it while the page gets ready;
 * afterwards the same cloth sweeps past whenever the page changes.
 */
export function Loader() {
  const [stage, setStage] = useState<'load' | 'lift' | 'done'>('load')
  useEffect(() => {
    let live = true
    holdScroll(true)
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
    const seen = sessionStorage.getItem('hp-seen')
    const ready = Promise.all([
      document.fonts.load('400 40px Elsie').catch(() => {}), document.fonts.load('400 40px "Elsie Swash Caps"').catch(() => {}),
      ribbonReady(),
      wait(calm ? 0 : seen ? 500 : 1700),
    ])
    void Promise.race([ready, wait(5000)]).then(async () => {
      if (!live) return
      sessionStorage.setItem('hp-seen', '1')
      document.documentElement.classList.add('entered')
      setStage('lift'); holdScroll(false)
      await wait(calm ? 0 : 950)
      if (live) setStage('done')
    })
    return () => { live = false; holdScroll(false) }
  }, [])
  return (
    <>
      <div id="veil" className="veil" data-state="rest" aria-hidden><div className="veil-cloth" /></div>
      {stage !== 'done' && (
        <div className="veil veil-first" data-state={stage === 'lift' ? 'lift' : 'full'} role="status" aria-label="Loading">
          <div className="veil-cloth" />
          <svg className="loader-bow" viewBox="0 0 300 220" aria-hidden>
            <path pathLength={1} d="M58 208C92 176 128 136 148 96C120 54 52 14 30 40C8 68 22 122 56 124C92 126 132 108 150 92C168 108 208 126 244 124C278 122 292 68 270 40C248 14 180 54 152 96C172 136 208 176 242 208" />
          </svg>
        </div>
      )}
    </>
  )
}
