import { useEffect, useRef, type ElementType, type ReactNode } from 'react'
import { reduceMotion } from '../motion'

// One pointer position shared by every section.
const pointer = { x: -1e4, y: -1e4 }
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX
  pointer.y = e.clientY
})
document.addEventListener('pointerleave', () => {
  pointer.x = pointer.y = -1e4
})

interface Blob {
  x: number
  y: number
  r: number
  s: number // current scale, grows while the pointer is over the blob
  vx: number
  vy: number
  ph: number[]
}

const rnd = (a: number, b: number): number => a + Math.random() * (b - a)

function shape(ctx: CanvasRenderingContext2D, b: Blob, t: number): void {
  const n = 9
  const p: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = 1 + (reduceMotion ? 0 : 0.14 * Math.sin(t * 0.6 + b.ph[i]))
    p.push([b.x + Math.cos(a) * b.r * b.s * k, b.y + Math.sin(a) * b.r * b.s * k])
  }
  const mid = (u: [number, number], v: [number, number]): [number, number] => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
  ctx.beginPath()
  const s = mid(p[n - 1], p[0])
  ctx.moveTo(s[0], s[1])
  for (let i = 0; i < n; i++) {
    const e = mid(p[i], p[(i + 1) % n])
    ctx.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1])
  }
  ctx.closePath()
}

interface Props {
  tone: 'ink' | 'dusk' // ink = charcoal background, dusk = dusty purple background
  as?: ElementType
  id?: string
  children: ReactNode
}

// A full-width section with slowly drifting blobs behind its content. The content layer uses a
// difference blend, so text flips between the two colours wherever a blob passes behind it.
export default function BlobSection({ tone, as: Tag = 'section', id, children }: Props) {
  const sec = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = sec.current!
    const canvas = cv.current!
    const ctx = canvas.getContext('2d')!
    const color = tone === 'dusk' ? '#2A2A2E' : '#AE99C0'
    const blobs: Blob[] = []
    let w = 0
    let h = 0
    let on = false
    let raf = 0
    let last = 0

    const ro = new ResizeObserver(() => {
      const dpr = devicePixelRatio || 1
      const oldW = w
      w = el.clientWidth
      h = el.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!blobs.length) {
        const n = Math.max(2, Math.min(5, Math.round(w / 330)))
        const k = Math.min(1, w / 900)
        for (let i = 0; i < n; i++) {
          const a = rnd(0, Math.PI * 2)
          const sp = rnd(6, 14)
          blobs.push({
            x: rnd(0, w),
            y: rnd(0, h),
            r: rnd(90, 200) * k,
            s: 1,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            ph: Array.from({ length: 9 }, () => rnd(0, Math.PI * 2))
          })
        }
      } else if (oldW) {
        blobs.forEach((b) => (b.x *= w / oldW))
      }
    })

    const tick = (ts: number): void => {
      const dt = Math.min(0.05, (ts - last) / 1000 || 0)
      last = ts
      const r = canvas.getBoundingClientRect()
      const px = pointer.x - r.left
      const py = pointer.y - r.top
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      for (const b of blobs) {
        if (!reduceMotion) {
          b.x += b.vx * dt
          b.y += b.vy * dt
          if (b.x < 0 || b.x > w) b.vx *= -1
          if (b.y < 0 || b.y > h) b.vy *= -1
        }
        const hit = Math.hypot(px - b.x, py - b.y) < b.r * b.s * 0.9
        b.s += ((hit ? 1.55 : 1) - b.s) * Math.min(1, dt * 5)
        shape(ctx, b, ts / 1000)
        ctx.fill()
      }
      raf = on ? requestAnimationFrame(tick) : 0
    }

    // Only animate sections that are on screen.
    const io = new IntersectionObserver(([entry]) => {
      on = entry.isIntersecting
      if (on && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })

    ro.observe(el)
    io.observe(el)
    return () => {
      on = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [tone])

  return (
    <Tag ref={sec} id={id} className={`sec ${tone}`}>
      <canvas ref={cv} aria-hidden="true" />
      <div className="content">
        <div className="wrap">{children}</div>
      </div>
    </Tag>
  )
}
