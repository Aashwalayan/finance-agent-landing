import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

export interface TabItem {
  id: string
  label: string
  panel: ReactNode
}

interface Props {
  items: TabItem[]
  label: string
  variant: 'seg' | 'list' // seg = horizontal switch, list = vertical list beside its panel
  panelClass?: string
  // Keep every panel the same size (the tallest one), so switching never moves the page.
  sameSize?: boolean
}

// A tab list whose highlight slides to the chosen item, with the panel sliding in.
export default function Tabs({ items, label, variant, panelClass = 'tp', sameSize = false }: Props) {
  const [cur, setCur] = useState(0)
  const [dir, setDir] = useState(1)
  const [ready, setReady] = useState(false)
  const [box, setBox] = useState({ pos: 0, size: 0 })
  const btns = useRef<(HTMLButtonElement | null)[]>([])
  const vertical = variant === 'list'

  const measure = (): void => {
    const b = btns.current[cur]
    if (b) setBox(vertical ? { pos: b.offsetTop, size: b.offsetHeight } : { pos: b.offsetLeft, size: b.offsetWidth })
  }
  useLayoutEffect(measure, [cur, vertical])
  useEffect(() => {
    addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    // Skip the slide on first paint, only animate real changes.
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    return () => {
      removeEventListener('resize', measure)
      cancelAnimationFrame(id)
    }
  }, [cur, vertical])

  const select = (i: number, focus = false): void => {
    setDir(i >= cur ? 1 : -1)
    setCur(i)
    if (focus) btns.current[i]?.focus()
  }

  const onKey = (e: KeyboardEvent): void => {
    const n = items.length
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key]
    if (step) {
      e.preventDefault()
      select((cur + step + n) % n, true)
    } else if (e.key === 'Home') {
      e.preventDefault()
      select(0, true)
    } else if (e.key === 'End') {
      e.preventDefault()
      select(n - 1, true)
    }
  }

  const indicator = {
    transform: vertical ? `translateY(${box.pos}px)` : `translateX(${box.pos}px)`,
    [vertical ? 'height' : 'width']: box.size,
    transition: ready ? undefined : 'none'
  } as CSSProperties

  const slide = {
    '--dx': vertical ? '0px' : `${24 * dir}px`,
    '--dy': vertical ? `${24 * dir}px` : '0px'
  } as CSSProperties

  const active = items[cur]
  const list = (
    <div className={vertical ? 'tl' : 'seg'} role="tablist" aria-label={label}>
      <i style={indicator} />
      {items.map((it, k) => (
        <button
          key={it.id}
          ref={(el) => {
            btns.current[k] = el
          }}
          role="tab"
          id={`tab-${it.id}`}
          aria-selected={k === cur}
          aria-controls={`panel-${it.id}`}
          tabIndex={k === cur ? 0 : -1}
          onClick={() => select(k)}
          onKeyDown={onKey}
        >
          {it.label}
        </button>
      ))}
    </div>
  )

  // Same-size mode: all panels sit in one grid cell, so the cell is as tall as the tallest panel.
  // Only the chosen one is visible.
  const panel = sameSize ? (
    <div className="stack">
      {items.map((it, k) => (
        <div
          key={it.id}
          id={`panel-${it.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${it.id}`}
          className={`${panelClass}${k === cur ? ' on enter' : ''}`}
          style={slide}
        >
          {it.panel}
        </div>
      ))}
    </div>
  ) : (
    <div key={active.id} id={`panel-${active.id}`} role="tabpanel" aria-labelledby={`tab-${active.id}`} className={`${panelClass} enter`} style={slide}>
      {active.panel}
    </div>
  )

  return vertical ? (
    <div className="tabs">
      {list}
      <div>{panel}</div>
    </div>
  ) : (
    <>
      {list}
      {panel}
    </>
  )
}