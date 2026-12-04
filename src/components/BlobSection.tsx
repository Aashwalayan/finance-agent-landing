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
  ph: number[] // one phase per outline point, so the edge wobbles unevenly
}

const rnd = (a: number, b: number): number => a + Math.random() * (b - a)
const POINTS = 9

// The blob's outline: points around a circle that drift in and out, joined by smooth curves.
function outline(ctx: CanvasRenderingContext2D, b: Blob, t: number): void {
  const R = b.r * b.s
  const p: [number, number][] = []
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2
    const k = 1 + (reduceMotion ? 0 : 0.16 * Math.sin(t * 0.6 + b.ph[i]))
    p.push([b.x + Math.cos(a) * R * k, b.y + Math.sin(a) * R * k])
  }
  const mid = (u: [number, number], v: [number, number]): [number, number] => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
  ctx.beginPath()
  const s = mid(p[POINTS - 1], p[0])
  ctx.moveTo(s[0], s[1])
  for (let i = 0; i < POINTS; i++) {
    const e = mid(p[i], p[(i + 1) % POINTS])
    ctx.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1])
  }
  ctx.closePath()
}

// A glowing gold blob: warm light in the middle, darker gold toward the edge, soft glow around it.
function draw(ctx: CanvasRenderingContext2D, b: Blob, t: number, dpr: number): void {
  const R = b.r * b.s
  const pulse = reduceMotion ? 1 : 1 + 0.08 * Math.sin(t * 0.8 + b.ph[0])
  ctx.save()
  ctx.shadowColor = 'rgba(244,190,72,0.8)'
  ctx.shadowBlur = R * 0.9 * pulse * dpr
  const g = ctx.createRadialGradient(b.x - R * 0.2, b.y - R * 0.25, R * 0.1, b.x, b.y, R * 1.15)
  g.addColorStop(0, '#FFE9A3')
  g.addColorStop(0.35, '#F0C65C')
  g.addColorStop(0.75, '#C9922B')
  g.addColorStop(1, '#8A6220')
  ctx.fillStyle = g
  outline(ctx, b, t)
  ctx.fill()
  ctx.restore()
}

interface Props {
  tone: 'ink' | 'dusk' // ink = charcoal background, dusk = dusty purple background
  as?: ElementType
  id?: string
  children: ReactNode
}

// Layers, bottom to top: section background, gold blobs, content.
// Blobs only exist on charcoal sections. Purple sections have no canvas at all.
export default function BlobSection({ tone, as: Tag = 'section', id, children }: Props) {
  const sec = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const hasBlobs = tone === 'ink'

  useEffect(() => {
    if (!hasBlobs) return
    const el = sec.current!
    const canvas = cv.current!
    const ctx = canvas.getContext('2d')!
    const blobs: Blob[] = []
    let dpr = 1
    let w = 0
    let h = 0
    let on = false
    let raf = 0
    let last = 0

    const ro = new ResizeObserver(() => {
      dpr = devicePixelRatio || 1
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
            r: rnd(80, 170) * k,
            s: 1,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            ph: Array.from({ length: POINTS }, () => rnd(0, Math.PI * 2))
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
      for (const b of blobs) {
        if (!reduceMotion) {
          b.x += b.vx * dt
          b.y += b.vy * dt
          if (b.x < 0 || b.x > w) b.vx *= -1
          if (b.y < 0 || b.y > h) b.vy *= -1
        }
        const hit = Math.hypot(px - b.x, py - b.y) < b.r * b.s * 0.9
        b.s += ((hit ? 1.55 : 1) - b.s) * Math.min(1, dt * 5)
        draw(ctx, b, ts / 1000, dpr)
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
  }, [hasBlobs])

  return (
    <Tag ref={sec} id={id} className={`sec ${tone}`}>
      {hasBlobs && <canvas ref={cv} aria-hidden="true" />}
      <div className="content">
        <div className="wrap">{children}</div>
      </div>
    </Tag>
  )
}