import { useRef, useState } from 'react'

const LINKS: [string, string][] = [
  ['how', 'How it works'],
  ['plans', 'Plans'],
  ['faq', 'Questions'],
  ['contact', 'Contact']
]

// Header links with an underline that glides between them.
export default function Nav() {
  const [u, setU] = useState({ left: 0, width: 0, show: false, anim: false })
  const refs = useRef<(HTMLAnchorElement | null)[]>([])

  const go = (i: number): void => {
    const a = refs.current[i]
    if (a) setU((p) => ({ left: a.offsetLeft, width: a.offsetWidth, show: true, anim: p.show }))
  }
  const hide = (): void => setU((p) => ({ ...p, show: false }))

  return (
    <nav
      className="nav"
      aria-label="Page"
      onMouseLeave={hide}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide()
      }}
    >
      <i style={{ transform: `translateX(${u.left}px)`, width: u.width, opacity: u.show ? 1 : 0, transition: u.anim ? undefined : 'none' }} />
      {LINKS.map(([id, text], i) => (
        <a
          key={id}
          href={`#${id}`}
          ref={(el) => {
            refs.current[i] = el
          }}
          onMouseEnter={() => go(i)}
          onFocus={() => go(i)}
        >
          {text}
        </a>
      ))}
    </nav>
  )
}
