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

interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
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
  // CSS selector for translucent panels on a purple section. Each panel gets its own canvas
  // inside it, so blobs only ever show through the panels, never on the purple itself.
  windows?: string
  as?: ElementType
  id?: string
  children: ReactNode
}

// A place blobs are painted: the section's own canvas, or a canvas inside one panel.
interface Target {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  host: HTMLElement | null // the panel the canvas lives in (null = the section canvas)
  w: number
  h: number
  dpr: number
}

// Layers, bottom to top: section background, gold blobs, content.
// On charcoal sections the blobs roam the whole background. On purple sections they live
// inside the `windows` panels only. A purple section with no windows has no blobs at all.
export default function BlobSection({ tone, windows, as: Tag = 'section', id, children }: Props) {
  const sec = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const hasBlobs = tone === 'ink' || Boolean(windows)

  useEffect(() => {
    if (!hasBlobs) return
    const el = sec.current!
    const blobs: Blob[] = []
    const targets: Target[] = []
    const created: HTMLCanvasElement[] = []
    let w = 0
    let h = 0
    let on = false
    let raf = 0
    let last = 0

    const add = (canvas: HTMLCanvasElement, host: HTMLElement | null): void => {
      targets.push({ canvas, ctx: canvas.getContext('2d')!, host, w: 0, h: 0, dpr: 1 })
    }
    if (windows) {
      el.querySelectorAll<HTMLElement>(windows).forEach((host) => {
        const c = document.createElement('canvas')
        c.setAttribute('aria-hidden', 'true')
        host.appendChild(c)
        created.push(c)
        add(c, host)
      })
    } else {
      add(cv.current!, null)
    }

    // Where each panel is, in section coordinates (same order as targets).
    const panelBoxes = (s: DOMRect): Box[] =>
      windows
        ? targets.map((t) => {
            const q = t.host!.getBoundingClientRect()
            return { x0: q.left - s.left, y0: q.top - s.top, x1: q.right - s.left, y1: q.bottom - s.top }
          })
        : []
    // The area blobs roam in: the whole section, or just around the panels.
    const roam = (ps: Box[]): Box =>
      ps.length
        ? {
            x0: Math.min(...ps.map((q) => q.x0)) - 100,
            y0: Math.min(...ps.map((q) => q.y0)) - 100,
            x1: Math.max(...ps.map((q) => q.x1)) + 100,
            y1: Math.max(...ps.map((q) => q.y1)) + 100
          }
        : { x0: 0, y0: 0, x1: w, y1: h }

    const ro = new ResizeObserver(() => {
      const oldW = w
      w = el.clientWidth
      h = el.clientHeight
      for (const t of targets) {
        t.dpr = devicePixelRatio || 1
        t.w = t.host ? t.host.clientWidth : w
        t.h = t.host ? t.host.clientHeight : h
        t.canvas.width = Math.round(t.w * t.dpr)
        t.canvas.height = Math.round(t.h * t.dpr)
        t.ctx.setTransform(t.dpr, 0, 0, t.dpr, 0, 0)
      }
      if (!blobs.length) {
        const area = roam(panelBoxes(el.getBoundingClientRect()))
        const n = windows ? 3 : Math.max(2, Math.min(5, Math.round(w / 330)))
        const k = Math.min(1, w / 900)
        for (let i = 0; i < n; i++) {
          const a = rnd(0, Math.PI * 2)
          const sp = rnd(6, 14)
          blobs.push({
            x: rnd(area.x0, area.x1),
            y: rnd(area.y0, area.y1),
            r: rnd(80, 170) * k,
            s: 1,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            ph: Array.from({ length: POINTS }, () => rnd(0, Math.PI * 2))
          })
        }
      } else if (oldW && !windows) {
        blobs.forEach((b) => (b.x *= w / oldW))
      }
    })

    const tick = (ts: number): void => {
      const dt = Math.min(0.05, (ts - last) / 1000 || 0)
      last = ts
      const s = el.getBoundingClientRect()
      const px = pointer.x - s.left
      const py = pointer.y - s.top
      const ps = panelBoxes(s)
      const area = roam(ps)
      for (const b of blobs) {
        if (!reduceMotion) {
          b.x += b.vx * dt
          b.y += b.vy * dt
          if (b.x < area.x0) b.vx = Math.abs(b.vx)
          else if (b.x > area.x1) b.vx = -Math.abs(b.vx)
          if (b.y < area.y0) b.vy = Math.abs(b.vy)
          else if (b.y > area.y1) b.vy = -Math.abs(b.vy)
        }
        const hit = Math.hypot(px - b.x, py - b.y) < b.r * b.s * 0.9
        b.s += ((hit ? 1.55 : 1) - b.s) * Math.min(1, dt * 5)
      }
      targets.forEach((t, i) => {
        // Origin of this canvas in section coordinates
        const ox = windows ? ps[i].x0 : 0
        const oy = windows ? ps[i].y0 : 0
        t.ctx.clearRect(0, 0, t.w, t.h)
        t.ctx.save()
        t.ctx.translate(-ox, -oy)
        for (const b of blobs) {
          const reach = b.r * b.s * 1.8 // blob plus its glow
          if (b.x + reach < ox || b.x - reach > ox + t.w || b.y + reach < oy || b.y - reach > oy + t.h) continue
          draw(t.ctx, b, ts / 1000, t.dpr)
        }
        t.ctx.restore()
      })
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
    targets.forEach((t) => t.host && ro.observe(t.host))
    io.observe(el)
    return () => {
      on = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      created.forEach((c) => c.remove())
    }
  }, [hasBlobs, windows])

  return (
    <Tag ref={sec} id={id} className={`sec ${tone}`}>
      {tone === 'ink' && <canvas ref={cv} aria-hidden="true" />}
      <div className="content">
        <div className="wrap">{children}</div>
      </div>
    </Tag>
  )
}