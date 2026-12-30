/** Shared wire data and drawing for every canvas on the site. */
export type Wire = { name: string; color: string; striped?: boolean };

export const INK = '#2a0f1c';
export const GOLD = '#e8b93c';
const ORANGE = '#ff7d1f';
const GREEN = '#0c8a4c';
const BLUE = '#1f5fe0';
const BROWN = '#7a4424';

/** Wires in T568B order: index = correct pin. */
export const WIRES: Wire[] = [
  { name: 'Putih oranye', color: ORANGE, striped: true },
  { name: 'Oranye', color: ORANGE },
  { name: 'Putih hijau', color: GREEN, striped: true },
  { name: 'Biru', color: BLUE },
  { name: 'Putih biru', color: BLUE, striped: true },
  { name: 'Hijau', color: GREEN },
  { name: 'Putih cokelat', color: BROWN, striped: true },
  { name: 'Cokelat', color: BROWN },
];

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of `n` between two points, eased at both ends. */
export const span = (n: number, from: number, to: number) => {
  const t = clamp((n - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export function strokeWire(ctx: CanvasRenderingContext2D, path: Path2D, wire: Wire, thick: number, dashOffset = 0) {
  const line = (width: number, style: string) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = style;
    ctx.stroke(path);
  };
  line(thick + 5, INK);
  line(thick, wire.striped ? '#fff' : wire.color);
  if (wire.striped) {
    ctx.setLineDash([thick * 0.62, thick * 0.7]);
    ctx.lineDashOffset = dashOffset;
    line(thick, wire.color);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
}

/** Smooth curve through points. */
export function curve(points: { x: number; y: number }[]) {
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    path.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }
  const last = points[points.length - 1];
  path.lineTo(last.x, last.y);
  return path;
}

/** Sizes a canvas to its box. The pixel ratio is capped to keep cheap phones smooth. */
export function fit(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width, height };
}

/** Calls `change` whenever the element enters or leaves the screen. */
export function onScreen(element: Element, change: (visible: boolean) => void, margin = '80px') {
  new IntersectionObserver(([entry]) => change(entry.isIntersecting), { rootMargin: margin }).observe(element);
}
