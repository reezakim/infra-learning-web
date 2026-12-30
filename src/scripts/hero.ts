import { GOLD, INK, WIRES, curve, fit, onScreen, still, strokeWire } from './wires';

/*
 * Eight ropes hang from the cabinet in the photo and end in the cable jacket at the bottom.
 * Each rope is a chain of points (Verlet integration): a point keeps its speed by remembering
 * where it was, then every link is pulled back to its natural length.
 */
type Point = { x: number; y: number; px: number; py: number };

const figure = document.querySelector<HTMLElement>('.figure')!;
const canvas = figure.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
/** Figure artwork is drawn in 580 x 650 units. */
const UNITS = 580;
const LINKS = 12;

let ropes: Point[][] = [];
let link = 0;
let width = 0;
let height = 0;
let unit = 1;
let frame = 0;
let visible = true;
let shown = still ? 1 : 0;
let awake = 0;
let pointer: { x: number; y: number; dx: number; dy: number } | null = null;

const start = (i: number) => ({ x: (352 + i * 9) * unit, y: (214 + i * 13) * unit });
const end = (i: number) => ({ x: (455 + (i - 3.5) * 5.4) * unit, y: height - 26 * unit });

function setup() {
  ({ width, height } = fit(canvas));
  unit = width / UNITS;
  link = 0;
  ropes = WIRES.map((_, i) => {
    const a = start(i);
    const b = end(i);
    const bow = (i - 3.5) * 13 * unit;
    return Array.from({ length: LINKS + 1 }, (_, n) => {
      const t = n / LINKS;
      const x = a.x + (b.x - a.x) * t + Math.sin(Math.PI * t) * bow;
      const y = a.y + (b.y - a.y) * t;
      return { x, y, px: x, py: y };
    });
  });
  link = (Math.hypot(end(0).x - start(0).x, end(0).y - start(0).y) / LINKS) * 1.13;
  for (let i = 0; i < 90; i++) step();
  draw();
}

function step() {
  let energy = 0;
  ropes.forEach((rope, r) => {
    for (let n = 1; n < LINKS; n++) {
      const p = rope[n];
      const vx = (p.x - p.px) * 0.965;
      const vy = (p.y - p.py) * 0.965;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + 0.34 * unit;
      if (pointer) {
        const reach = 74 * unit + 16;
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < reach) {
          const push = (1 - distance / reach) * 7;
          p.x += (dx / distance) * push + pointer.dx * 0.16;
          p.y += (dy / distance) * push * 0.4 + pointer.dy * 0.1;
        }
      }
      energy += Math.abs(vx) + Math.abs(vy);
    }
    const length = link * (1 + (r % 4) * 0.018);
    for (let pass = 0; pass < 5; pass++) {
      for (let n = 0; n < LINKS; n++) {
        const a = rope[n];
        const b = rope[n + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 1;
        const pull = ((distance - length) / distance) * 0.5;
        const holdA = n === 0;
        const holdB = n + 1 === LINKS;
        if (!holdA) {
          a.x += dx * pull * (holdB ? 2 : 1);
          a.y += dy * pull * (holdB ? 2 : 1);
        }
        if (!holdB) {
          b.x -= dx * pull * (holdA ? 2 : 1);
          b.y -= dy * pull * (holdA ? 2 : 1);
        }
      }
    }
  });
  if (pointer) pointer.dx = pointer.dy = 0;
  return energy;
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  const thick = Math.max(7, 13 * unit);
  ctx.save();
  if (shown < 1) {
    // The wires drop out of the cabinet the first time.
    ctx.beginPath();
    ctx.rect(0, 0, width, start(0).y + (height - start(0).y) * shown);
    ctx.clip();
  }
  ropes.forEach((rope, i) => strokeWire(ctx, curve(rope), WIRES[i], thick));
  ropes.forEach(([p]) => {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(p.x - thick * 0.85, p.y - thick * 0.9, thick * 1.7, thick * 1.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(p.x - thick * 0.5, p.y - thick * 0.7, thick, thick * 0.4);
  });
  const mouth = 455 * unit;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(mouth - 31 * unit, height - 40 * unit, 62 * unit, 80 * unit, 9 * unit);
  ctx.fill();
  ctx.restore();
}

function tick() {
  frame = 0;
  if (!visible) return;
  if (shown > 0 && shown < 1) {
    shown = Math.min(1, shown * 1.075 + 0.006);
    awake = 60;
  }
  const energy = step();
  if (energy > 14 * unit) awake = 30;
  draw();
  if (awake-- > 0) wake();
}
const wake = () => (frame ||= requestAnimationFrame(tick));

setup();
onScreen(canvas, (now) => {
  visible = now;
  if (now && !still) wake();
});
let last = canvas.clientWidth;
new ResizeObserver(() => {
  if (canvas.clientWidth === last) return;
  last = canvas.clientWidth;
  setup();
}).observe(canvas);

if (!still) {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  hero.addEventListener(
    'pointermove',
    (event) => {
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      pointer = { x, y, dx: pointer ? x - pointer.x : 0, dy: pointer ? y - pointer.y : 0 };
      if (x > width * 0.4) {
        awake = 40;
        wake();
      }
    },
    { passive: true },
  );
  const leave = () => (pointer = null);
  hero.addEventListener('pointerleave', leave);
  hero.addEventListener('pointerup', leave);
  hero.addEventListener('pointercancel', leave);

  // Scrolling swings the wires a little.
  let lastY = scrollY;
  addEventListener(
    'scroll',
    () => {
      const speed = Math.max(-26, Math.min(26, scrollY - lastY));
      lastY = scrollY;
      if (!visible) return;
      ropes.forEach((rope, r) => rope.forEach((p, n) => n && n < LINKS && (p.px -= speed * 0.045 * (r % 2 ? 1 : 0.6))));
      awake = 40;
      wake();
    },
    { passive: true },
  );

  // Entrance: photo first, then the wires.
  const photos = [...figure.querySelectorAll('img')];
  Promise.all(photos.map((img) => img.decode().catch(() => {}))).then(() => {
    document.documentElement.classList.add('ready');
    setTimeout(() => {
      shown = 0.01;
      ropes.forEach((rope, r) => rope.forEach((p, n) => n && n < LINKS && (p.px += (r % 2 ? 9 : -9) * unit)));
      wake();
    }, 620);
  });

  // Letters near the pointer get wider, their neighbours make room.
  if (matchMedia('(hover: hover)').matches) {
    document.querySelectorAll<HTMLElement>('.name [data-w]').forEach((line) => {
      const letters = [...line.children] as HTMLElement[];
      const base = Number(line.dataset.w);
      line.addEventListener('pointermove', (event) => {
        const boxes = letters.map((l) => l.getBoundingClientRect());
        const near = boxes.map((b) => Math.exp(-(((event.clientX - b.left - b.width / 2) / (b.height * 0.8)) ** 2)));
        const mean = near.reduce((a, b) => a + b, 0) / near.length;
        letters.forEach((l, i) => (l.style.fontStretch = `${Math.max(50, Math.min(150, base + (near[i] - mean) * 80))}%`));
      });
      line.addEventListener('pointerleave', () => letters.forEach((l) => (l.style.fontStretch = '')));
    });
  }
}
