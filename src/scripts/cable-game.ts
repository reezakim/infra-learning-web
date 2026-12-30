type Wire = { name: string; color: string; striped?: boolean };

const ORANGE = '#ff7d1f';
const GREEN = '#0c8a4c';
const BLUE = '#1f5fe0';
const BROWN = '#7a4424';
const INK = '#2a0f1c';

/** Wires in T568B order: index = correct pin. */
const WIRES: Wire[] = [
  { name: 'Putih oranye', color: ORANGE, striped: true },
  { name: 'Oranye', color: ORANGE },
  { name: 'Putih hijau', color: GREEN, striped: true },
  { name: 'Biru', color: BLUE },
  { name: 'Putih biru', color: BLUE, striped: true },
  { name: 'Hijau', color: GREEN },
  { name: 'Putih cokelat', color: BROWN, striped: true },
  { name: 'Cokelat', color: BROWN },
];
/** The same wires in T568A order, which is where the visitor starts. */
const T568A = [2, 5, 0, 3, 4, 1, 6, 7];

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = el('stage');
const rig = el('rig');
const plug = el('plug');
const canvas = el<HTMLCanvasElement>('cv');
const ctx = canvas.getContext('2d')!;

let slot = [...T568A];
let picked: number | null = null;
let drag: { wire: number; startX: number; startPos: number; moved: boolean } | null = null;
let width = 0;
let height = 0;
let dpr = 1;
let step = 40;
let left = 0;
let frame = 0;
let pulse = -1;
let solved = false;
let touched = false;
const pos: number[] = [];

const slotX = (s: number) => left + step * (s + 0.5);

el('ends').innerHTML = WIRES.map(() => '<button type="button" aria-pressed="false"></button>').join('');
const ends = [...el('ends').children] as HTMLButtonElement[];

function resize() {
  const box = rig.getBoundingClientRect();
  width = box.width;
  height = box.height;
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  step = Math.min(48, (width - 24) / 8);
  left = (width - step * 8) / 2;
  slot.forEach((wire, s) => (pos[wire] = slotX(s)));
  ends.forEach((end) => (end.style.width = `${step}px`));
  const w = step * 8 + 22;
  const x = (width - w) / 2;
  const pins = WIRES.map(
    (_, i) => `<rect class="pin" x="${slotX(i) - 5}" y="60" width="10" height="42" rx="2" fill="#e8b93c" stroke="${INK}" stroke-width="1.5"/>`,
  ).join('');
  plug.innerHTML = `<svg viewBox="0 0 ${width} 150"><rect x="${x}" y="8" width="${w}" height="118" rx="7" fill="#fff" fill-opacity=".5" stroke="${INK}" stroke-width="3"/><path d="M${x} 84h${w}" stroke="${INK}" stroke-width="2"/><rect x="${width / 2 - 52}" y="98" width="104" height="44" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>${pins}</svg>`;
  draw();
}

function drawWire(index: number) {
  const { color, striped } = WIRES[index];
  const x = pos[index];
  const top = width / 2 + (T568A.indexOf(index) - 3.5) * 13;
  const thick = step * 0.7;
  const path = new Path2D();
  path.moveTo(top, 56);
  path.bezierCurveTo(top, 130, x, 100, x, 170);
  path.lineTo(x, 258);

  const stroke = (lineWidth: number, style: string) => {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = style;
    ctx.stroke(path);
  };
  stroke(thick + 5, INK);
  stroke(thick, striped ? '#fff' : color);
  if (striped) {
    ctx.setLineDash([15, 17]);
    stroke(thick, color);
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(-thick * 0.24, 0);
  stroke(thick * 0.13, 'rgba(255,255,255,.55)');
  ctx.restore();
  if (pulse >= 0) {
    ctx.setLineDash([26, 400]);
    ctx.lineDashOffset = -pulse * 270;
    stroke(thick * 0.6, '#fff7a8');
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  // The dragged wire is drawn last so it passes over the others.
  [...slot].sort((a, b) => Number(a === drag?.wire) - Number(b === drag?.wire)).forEach(drawWire);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 66, -20, 132, 90, 10);
  ctx.fill();
  ctx.fillStyle = '#4a2136';
  ctx.fillRect(width / 2 - 54, 0, 14, 62);
  ctx.fillStyle = '#f6b9cf';
  ctx.font = '700 14px "Familjen Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Cat 5e', width / 2 + 8, 38);
  ends.forEach((end, i) => (end.style.transform = `translateX(${pos[i] - step / 2}px)`));
}

/** Runs only while something moves, then stops. */
function tick() {
  let moving = false;
  slot.forEach((wire, s) => {
    if (drag?.wire === wire) return;
    const distance = slotX(s) - pos[wire];
    if (Math.abs(distance) > 0.4 && !still) {
      pos[wire] += distance * 0.24;
      moving = true;
    } else pos[wire] = slotX(s);
  });
  if (pulse >= 0) {
    pulse += 0.03;
    moving = true;
    if (pulse > 1.2) pulse = -1;
  }
  draw();
  frame = moving ? requestAnimationFrame(tick) : 0;
}
const kick = () => (frame ||= requestAnimationFrame(tick));

function check() {
  const wrong = slot.filter((wire, s) => wire !== s).length;
  const ok = wrong === 0;
  stage.classList.toggle('ok', ok);
  if (ok && !solved && !still)
    setTimeout(() => {
      if (!solved) return;
      pulse = 0;
      kick();
    }, 420);
  solved = ok;
  el('auto').hidden = ok;
  el('msg').textContent = ok
    ? 'Tersambung. Ini urutan T568B yang benar, dan tiap pasang warna membuka satu bagian di bawah.'
    : touched
      ? `${wrong} urat masih salah tempat. Urutan dimulai dari putih oranye.`
      : 'Geser satu urat ke posisi lain, atau ketuk dua urat untuk menukarnya.';
  slot.forEach((wire, s) => ends[wire].setAttribute('aria-label', `${WIRES[wire].name}, pin ${s + 1}`));
  kick();
}

function pick(wire: number | null) {
  picked = wire;
  ends.forEach((end, i) => end.setAttribute('aria-pressed', String(i === wire)));
}

function swap(a: number, b: number) {
  touched = true;
  const i = slot.indexOf(a);
  const j = slot.indexOf(b);
  [slot[i], slot[j]] = [slot[j], slot[i]];
  pick(null);
  check();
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
    pos[wire] = Math.max(slotX(0), Math.min(slotX(7), drag.startPos + distance));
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
    const other = slot[Math.round((pos[wire] - left) / step - 0.5)];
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
    const other = move && slot[slot.indexOf(wire) + move];
    if (other === undefined || !move) return;
    event.preventDefault();
    swap(wire, other as number);
  });
});

el('auto').addEventListener('click', () => {
  slot = WIRES.map((_, i) => i);
  pick(null);
  check();
  el('mix').focus();
});
el('mix').addEventListener('click', () => {
  do {
    for (let i = slot.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slot[i], slot[j]] = [slot[j], slot[i]];
    }
  } while (slot.every((wire, s) => wire === s));
  touched = true;
  pick(null);
  check();
});

let lastWidth = 0;
new ResizeObserver(() => {
  // Mobile browsers change height while scrolling; only width matters here.
  if (rig.clientWidth === lastWidth) return;
  lastWidth = rig.clientWidth;
  resize();
}).observe(rig);
resize();
check();
document.fonts?.ready.then(draw);
