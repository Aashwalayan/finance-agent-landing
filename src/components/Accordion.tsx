import { useState } from 'react'

interface Props {
  items: { q: string; a: string }[]
}

// Each answer opens with a smooth height change.
export default function Accordion({ items }: Props) {
  const [open, setOpen] = useState<Set<number>>(new Set())
  const toggle = (i: number): void =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <div className="acc">
      {items.map((it, i) => {
        const isOpen = open.has(i)
        return (
          <div key={it.q} className={`it${isOpen ? ' open' : ''}`}>
            <button aria-expanded={isOpen} aria-controls={`ans-${i}`} onClick={() => toggle(i)}>
              {it.q}
              <span className="pm" />
            </button>
            <div className="ans" id={`ans-${i}`} inert={!isOpen}>
              <div>
                <p>{it.a}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
