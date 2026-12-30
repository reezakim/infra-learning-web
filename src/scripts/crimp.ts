import { GOLD, INK, WIRES, clamp, curve, fit, lerp, onScreen, span, still, strokeWire } from './wires';

/*
 * One cable, told by scrolling: jacket on, jacket stripped, pairs untwisted, wires sorted, plug on.
 * `progress` (0 to 1) comes from the scroll position. At the end the visitor can sort the wires.
 */

/** Pins of the same wires in T568A, the order before sorting. */
const T568A = [2, 5, 0, 3, 4, 1, 6, 7];
const SORTED = WIRES.map((_, i) => i);

const track = document.querySelector<HTMLElement>('.crimp')!;
const stage = track.querySelector<HTMLElement>('.crimp-stage')!;
const canvas = stage.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const steps = [...track.querySelectorAll<HTMLElement>('.crimp-step')];
const endsBox = track.querySelector<HTMLElement>('.ends')!;
const message = track.querySelector<HTMLElement>('.crimp-msg')!;
const auto = track.querySelector<HTMLButtonElement>('[data-auto]')!;
const mix = track.querySelector<HTMLButtonElement>('[data-mix]')!;
const figure = document.querySelector<HTMLElement>('.figure')!;

let slot = [...T568A];
const pos: number[] = [];
let plug = 0;
let pulse = -1;
let solved = false;
let playing = false;
let drag: { wire: number; startX: number; startPos: number; moved: boolean } | null = null;
let picked: number | null = null;

let width = 0;
let height = 0;
let center = 0;
let entry = 0;
let gap = 40;
let bottom = 0;
let progress = still ? 1 : 0;
let target = progress;
let frame = 0;
let visible = false;

const slotX = (s: number) => center + (s - 3.5) * gap;

endsBox.innerHTML = WIRES.map(() => '<button type="button" aria-pressed="false"></button>').join('');
const ends = [...endsBox.children] as HTMLButtonElement[];

function resize() {
  ({ width, height } = fit(canvas));
  const wide = innerWidth >= 900;
  const box = figure.getBoundingClientRect();
  entry = box.left + scrollX + (455 / 580) * box.width - canvas.getBoundingClientRect().left;
  gap = Math.min(wide ? 54 : 44, (width - 34) / 8, height * 0.075);
  center = still ? width / 2 : wide ? Math.min(entry, width - gap * 4 - 40) : width / 2;
  bottom = still ? height - 130 : wide ? height * 0.66 : height - steps[0].parentElement!.offsetHeight - 200;
  slot.forEach((wire, s) => (pos[wire] = slotX(s)));
  ends.forEach((end) => {
    end.style.width = `${gap}px`;
    end.style.height = `${Math.min(190, bottom * 0.6)}px`;
    end.style.top = `${bottom - Math.min(190, bottom * 0.6)}px`;
  });
  draw();
}

const pairs = [
  { solid: 1, white: 0, at: -1.5 },
  { solid: 3, white: 4, at: -0.5 },
  { solid: 5, white: 2, at: 0.5 },
  { solid: 7, white: 6, at: 1.5 },
];

function drawPlug(amount: number, front: boolean) {
  if (amount <= 0) return;
  const w = gap * 8 + 22;
  const x = center - w / 2;
  const y = bottom - 34 + (1 - amount) * 90;
  ctx.globalAlpha = clamp(amount * 2.4);
  if (!front) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 120, 8);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 120, 8);
    ctx.fill();
    ctx.stroke();
    const press = solved ? 0 : -8;
    ctx.fillStyle = GOLD;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.roundRect(slotX(i) - gap * 0.17, y + 62 + press, gap * 0.34, 50, 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = 'round';
  const feed = span(progress, 0, 0.16);
  const strip = span(progress, 0.2, 0.4);
  const untwist = span(progress, 0.42, 0.62);
  const jacketFull = lerp(height * 0.3, bottom, feed);
  const jacket = lerp(jacketFull, Math.max(56, height * 0.12), strip);
  const thick = lerp(gap * 0.42, gap * 0.68, untwist);
  const stop = lerp(jacketFull + 14, bottom + 46 * plug, strip);

  drawPlug(plug, false);

  // Twisted pairs: every wire once, then the parts in front of the partner again on top.
  if (strip > 0.001) {
    const layers: [Path2D, number, number][][] = [[], []];
    pairs.forEach(({ solid, white, at }) => {
      [solid, white].forEach((wire, side) => {
        let run: { x: number; y: number }[] = [];
        let runStart = 0;
        let length = 0;
        const all: { x: number; y: number }[] = [];
        const flush = () => {
          if (run.length > 1) layers[1].push([curve(run), wire, runStart]);
          run = [];
        };
        for (let y = jacket - 5; y <= stop + 0.1; y += Math.min(9, Math.max(1, stop - y))) {
          const down = clamp((y - jacket) / Math.max(1, bottom - jacket));
          // The pairs open from the bottom up, like fingers would do it.
          const open = span(down + untwist * 1.9 - 0.95, 0, 0.75) * (untwist > 0 ? 1 : 0);
          const spread = span(down, 0, 0.42);
          const angle = (y - jacket) / (gap * 0.62) + at + side * Math.PI;
          const twisted = center + at * gap * lerp(0.2, 1.75, spread) + Math.sin(angle) * gap * lerp(0.14, 0.36, spread);
          const straight = lerp(center + at * gap * 0.2, pos[wire], spread);
          const x = lerp(twisted, straight, open);
          const before = all.at(-1);
          if (before) length += Math.hypot(x - before.x, y - before.y);
          all.push({ x, y });
          if (open < 0.6 && Math.cos(angle) > 0) {
            if (!run.length) runStart = length;
            run.push({ x, y });
          } else flush();
          if (y >= stop) break;
        }
        flush();
        layers[0].push([curve(all), wire, 0]);
      });
    });
    layers.forEach((layer) =>
      layer
        .sort((a, b) => Number(a[1] === drag?.wire) - Number(b[1] === drag?.wire))
        .forEach(([path, wire, from]) => {
          strokeWire(ctx, path, WIRES[wire], thick, from);
          if (pulse >= 0) {
            ctx.setLineDash([46, 4000]);
            ctx.lineDashOffset = -(pulse * (bottom - jacket + 60) - from);
            ctx.lineWidth = thick * 0.6;
            ctx.strokeStyle = '#fff7a8';
            ctx.stroke(path);
            ctx.setLineDash([]);
            ctx.lineDashOffset = 0;
          }
        }),
    );
  }
  drawPlug(plug, true);

  // Jacket, coming from the hero above.
  const sleeve = Math.min(66, gap * 1.6);
  const path = new Path2D();
  const bend = Math.min(jacket - 4, height * 0.24);
  path.moveTo(entry, -20);
  path.bezierCurveTo(entry, bend * 0.6, center, bend * 0.3, center, bend);
  path.lineTo(center, jacket);
  ctx.lineWidth = sleeve;
  ctx.strokeStyle = INK;
  ctx.stroke(path);
  ctx.save();
  ctx.translate(-sleeve * 0.26, 0);
  ctx.lineWidth = sleeve * 0.12;
  ctx.strokeStyle = '#6b3551';
  ctx.stroke(path);
  ctx.restore();
  if (jacket > height * 0.3) {
    ctx.save();
    ctx.translate(center + sleeve * 0.12, jacket - 24);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f6b9cf';
    ctx.font = '700 17px "Familjen Grotesk", sans-serif';
    ctx.fillText('Cat 5e UTP', 0, 6);
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(center, jacket, sleeve / 2, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ends.forEach((end, i) => (end.style.transform = `translateX(${pos[i] - gap / 2}px)`));
}

/** Runs only while something moves, then stops. */
function tick() {
  frame = 0;
  let moving = false;
  progress += (target - progress) * 0.16;
  if (Math.abs(target - progress) > 0.0006) moving = true;
  else progress = target;

  const last = progress > 0.8;
  if (!playing) slot = progress > 0.68 ? [...SORTED] : [...T568A];
  else if (!last) {
    playing = false;
    pick(null);
  }
  slot.forEach((wire, s) => {
    if (drag?.wire === wire) return;
    const distance = slotX(s) - pos[wire];
    if (Math.abs(distance) > 0.4) {
      pos[wire] += still ? distance : distance * 0.17;
      moving = true;
    } else pos[wire] = slotX(s);
  });

  const inOrder = slot.every((wire, s) => wire === s && Math.abs(pos[wire] - slotX(s)) < 6);
  const plugGoal = progress > 0.76 && (inOrder || playing) ? (inOrder ? 1 : 0.35) : 0;
  if (Math.abs(plugGoal - plug) > 0.004) {
    plug += (plugGoal - plug) * (still ? 1 : 0.15);
    moving = true;
  } else plug = plugGoal;
  const nowSolved = inOrder && plug > 0.97;
  if (nowSolved && !solved && !still) pulse = 0;
  if (nowSolved !== solved) {
    solved = nowSolved;
    say();
  }
  if (pulse >= 0) {
    pulse += 0.022;
    moving = true;
    if (pulse > 1.25) pulse = -1;
  }

  const active = still ? steps.length - 1 : [0.19, 0.41, 0.6, 0.79].filter((edge) => progress > edge).length;
  steps.forEach((step, i) => {
    step.classList.toggle('on', i === active);
    step.classList.toggle('past', i < active);
  });
  endsBox.hidden = !last;
  draw();
  if ((moving || drag) && visible) kick();
}
const kick = () => (frame ||= requestAnimationFrame(tick));

function say() {
  const wrong = slot.filter((wire, s) => wire !== s).length;
  message.textContent = wrong
    ? playing
      ? `${wrong} urat masih salah tempat. Urutan dimulai dari putih oranye.`
      : ''
    : playing
      ? 'Tersambung. Itu urutan T568B yang benar.'
      : 'Ini urutan T568B. Acak uratnya, lalu susun lagi dengan geser atau ketuk dua urat.';
  auto.hidden = !wrong;
  slot.forEach((wire, s) => ends[wire].setAttribute('aria-label', `${WIRES[wire].name}, pin ${s + 1}`));
}

function pick(wire: number | null) {
  picked = wire;
  ends.forEach((end, i) => end.setAttribute('aria-pressed', String(i === wire)));
}

function swap(a: number, b: number) {
  playing = true;
  const i = slot.indexOf(a);
  const j = slot.indexOf(b);
  [slot[i], slot[j]] = [slot[j], slot[i]];
  pick(null);
  say();
  kick();
}

ends.forEach((end, wire) => {
  let skipClick = false;
  end.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    end.setPointerCapture(event.pointerId);
    drag = { wire, startX: event.clientX, startPos: pos[wire], moved: false };
  });
  end.addEventListener('pointermove', (event) => {
    if (drag?.wire !== wire) return;
    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > 6) drag.moved = true;
    if (!drag.moved) return;
    pos[wire] = clamp(drag.startPos + distance, slotX(0), slotX(7));
    kick();
  });
  end.addEventListener('pointerup', () => {
    if (drag?.wire !== wire) return;
    const { moved } = drag;
    drag = null;
    if (!moved) return;
    // The browser fires a click right after a drag; ignore that one.
    skipClick = true;
    setTimeout(() => (skipClick = false), 60);
    const other = slot[Math.round((pos[wire] - center) / gap + 3.5)];
    if (other === wire) kick();
    else swap(wire, other);
  });
  end.addEventListener('pointercancel', () => {
    drag = null;
    kick();
  });
  end.addEventListener('click', () => {
    if (skipClick) return;
    if (picked === null) pick(wire);
    else if (picked === wire) pick(null);
    else swap(picked, wire);
  });
  end.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    const other = slot[slot.indexOf(wire) + move];
    event.preventDefault();
    if (other !== undefined) swap(wire, other);
  });
});

auto.addEventListener('click', () => {
  slot = [...SORTED];
  playing = true;
  say();
  kick();
  mix.focus({ preventScroll: true });
});
mix.addEventListener('click', () => {
  do {
    for (let i = slot.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slot[i], slot[j]] = [slot[j], slot[i]];
    }
  } while (slot.every((wire, s) => wire === s));
  playing = true;
  pick(null);
  say();
  kick();
});

if (still) slot = [...SORTED];
resize();
say();
kick();

const follow = () => {
  if (still) return;
  const box = track.getBoundingClientRect();
  target = clamp(-box.top / (box.height - stage.offsetHeight));
  if (visible) kick();
};
addEventListener('scroll', follow, { passive: true });
onScreen(track, (now) => {
  visible = now;
  follow();
  if (now) kick();
});
let lastWidth = canvas.clientWidth;
new ResizeObserver(() => {
  // Mobile browsers change height while scrolling; only width matters here.
  if (canvas.clientWidth === lastWidth) return;
  lastWidth = canvas.clientWidth;
  resize();
  follow();
}).observe(canvas);
document.fonts?.ready.then(() => {
  resize();
  kick();
});
