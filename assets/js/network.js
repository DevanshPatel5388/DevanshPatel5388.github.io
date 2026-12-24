/**
 * @file network.js
 * @brief The signature background: one network that changes shape as you scroll.
 *
 * In the hero it is a labelled topology, between sections it rests in the page
 * margins, and in Contact the same nodes line up as the DP monogram. Drawing
 * stops when the tab is hidden, when a section hides the network, or when
 * motion is off (one still frame is drawn instead). Devices that can't keep up
 * get the still version too.
 */
import { $, $$, clamp, lerp, smooth, motionOn } from './util.js';

/** Device nodes: label, position inside the hero stage (0 to 1), 24x24 glyph. */
const DEVICES = [
  ['Cloud', .47, .08, 'M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5 4.8 4.8 0 0 1 17.5 18z'],
  ['Router', .47, .33, 'M4 13h16v6H4zM8 16h.01M12 16h4M8 9a6 6 0 0 1 8 0M12 13v-2'],
  ['Switch', .3, .57, 'M3 8h18v8H3zM7 12h.01M11 12h.01M15 12h.01M18 12h.01'],
  ['Servers', .76, .52, 'M4 4h16v7H4zM4 13h16v7H4zM8 7.500h.01M8 16.500h.01'],
  ['AI agents', .88, .2, 'M12 3l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2zM19 17v4M17 19h4'],
  ['Workstations', .1, .84, 'M3 4h18v12H3zM8 20h8M12 16v4'],
  ['Raspberry Pi', .5, .88, 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'],
  ['Mobile', .12, .24, 'M7 2h10v20H7zM11 18h2'],
];
/** Links between devices, by index. */
const LINKS = [[0, 1], [1, 2], [1, 3], [3, 4], [0, 4], [2, 5], [2, 6], [2, 3], [0, 7]];
/** Strokes of the DP monogram in a 34x24 box (same drawing as the logo). */
const LETTERS = ['M3 21V3h4.500a9 9 0 0 1 0 18z', 'M21 21V3h5a5.5 5.5 0 0 1 0 11h-5'];

/** @brief Starts the network. Does nothing if canvas is unavailable. */
export function startNetwork() {
  const canvas = $('#net'), ctx = canvas.getContext('2d');
  const heroStage = $('#stage-hero'), endStage = $('#stage-contact');
  if (!ctx) return;
  document.documentElement.classList.add('net-on');

  const small = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 2;
  const total = small ? 34 : 56; // 13 (used below) must not share a factor with these
  const glyphs = DEVICES.map((d) => new Path2D(/** @type {string} */ (d[3])));
  const letter = letterPoints(total);
  const nodes = Array.from({ length: total }, (_, i) => {
    const parent = i < DEVICES.length ? i : i % DEVICES.length;
    const angle = i * 2.399, far = .07 + (i * 37 % 11) / 95;
    const side = parent % 2;
    return {
      parent, device: i < DEVICES.length,
      hx: Number(DEVICES[parent][1]) + (i === parent ? 0 : Math.cos(angle) * far),
      hy: Number(DEVICES[parent][2]) + (i === parent ? 0 : Math.sin(angle) * far * .8),
      ax: (side ? .955 : .045) + (i === parent ? 0 : Math.cos(angle) * .032),
      ay: .1 + parent * .115 + (i === parent ? 0 : Math.sin(angle) * .07),
      letter: letter[(i * 13) % total], phase: i * 1.7, depth: .5 + (i * 29 % 10) / 10,
      x: 0, y: 0, px: 0, py: 0,
    };
  });
  const chain = nodes.slice().sort((a, b) => a.letter.order - b.letter.order);
  const packets = LINKS.map((_, i) => ({ link: i, t: -i * .35, back: i % 2 === 1 }));

  let w = 0, h = 0, dpr = 1, alpha = 0, id = 0, last = 0, clock = 0, rgb = '125 190 255';
  let mx = -1e4, my = -1e4, lean = 0, slow = false, frames = 0, spent = 0;
  const sections = $$('[data-net]');

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    // The canvas is sized with lvh in CSS, so a phone's address bar doesn't resize it.
    const cw = canvas.clientWidth, ch = canvas.clientHeight, nw = Math.round(cw * dpr), nh = Math.round(ch * dpr);
    w = cw; h = ch;
    if (canvas.width === nw && canvas.height === nh) return;
    canvas.width = nw; canvas.height = nh;
    draw(0); // resizing clears the canvas, so redraw before the next paint
    wake();
  }

  /** @returns {number} How far the nodes have gathered into the monogram, 0 to 1. */
  function gather() {
    const r = endStage.getBoundingClientRect();
    return smooth((h * 1.05 - (r.top + r.height / 2)) / (h * .36));
  }

  /** @returns {number} Wanted strength for the section at the middle of the screen. */
  function strength() {
    const mid = h / 2;
    const s = sections.find((el) => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    const v = Number(s?.dataset.net ?? 0);
    if (s?.id === 'contact' && w <= 900) return gather();
    return v < 1 && w < 1360 ? v * .35 : v;
  }

  /** @param {number} dt Moves and draws everything once. */
  function draw(dt) {
    clock += dt / 1000;
    const goal = strength(), still = !motionOn() || slow;
    alpha = still ? goal : lerp(alpha, goal, 1 - Math.exp(-dt / 160));
    const hr = heroStage.getBoundingClientRect(), cr = endStage.getBoundingClientRect();
    const wh = smooth((hr.bottom - h * .08) / Math.min(h * .55, hr.height));
    const wc = gather();
    // The parallax eases towards the pointer, so nodes never jump when it enters or leaves.
    lean = lerp(lean, still || mx < -1e3 ? 0 : clamp((mx - w / 2) / w, -.5, .5), 1 - Math.exp(-dt / 220));
    const follow = 1 - Math.exp(-dt / 130);
    const box = fit(cr, 34 / 24, .92), calm = box.w / 1700;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (alpha < .01) return;

    for (const n of nodes) {
      const drift = still ? 0 : 1;
      const dx = Math.sin(clock * .5 + n.phase) * 5 * n.depth * drift, dy = Math.cos(clock * .42 + n.phase) * 5 * n.depth * drift;
      const par = lean * 14 * n.depth;
      let x = lerp(n.ax * w, hr.left + n.hx * hr.width, wh) + dx - par;
      let y = lerp(n.ay * h, hr.top + n.hy * hr.height, wh) + dy;
      x = lerp(x, box.x + n.letter.x * box.w + dx * calm, wc);
      y = lerp(y, box.y + n.letter.y * box.h + dy * calm, wc);
      const d = Math.hypot(x - mx, y - my), push = d < 130 && d > 0 ? (1 - d / 130) * 16 : 0;
      n.px = lerp(n.px, push * (x - mx) / (d || 1), follow);
      n.py = lerp(n.py, push * (y - my) / (d || 1), follow);
      n.x = x + n.px; n.y = y + n.py;
    }

    const free = 1 - wc;
    ctx.lineWidth = 1;
    for (const n of nodes) {
      if (n.device) continue;
      const p = nodes[n.parent];
      line(p, n, .2 * free);
    }
    LINKS.forEach(([a, b]) => line(nodes[a], nodes[b], .5 * wh * free));
    if (wc > .02) {
      ctx.lineWidth = 2;
      for (let i = 0; i < chain.length; i++) {
        const a = chain[i], b = chain[(i + 1) % chain.length];
        if (a.letter.of === b.letter.of) line(a, b, .8 * wc ** 3);
        else if (a.letter.of === 0) line(a, chain[0], .8 * wc ** 3);
      }
    }
    if (mx > -1e3 && !still) {
      nodes.map((n) => ({ n, d: Math.hypot(n.x - mx, n.y - my) })).filter((o) => o.d < 150).sort((a, b) => a.d - b.d).slice(0, 4)
        .forEach((o) => line({ x: mx, y: my }, o.n, .45 * (1 - o.d / 150)));
    }

    if (!still) drawPackets(dt, wh * free, wc);
    for (const n of nodes) {
      if (n.device && wh * free > .02) continue;
      dot(n.x, n.y, 1.4 + n.depth + wc * 1.3, (.45 + .5 * wc) * alpha);
    }
    if (wh * free > .02) DEVICES.forEach((d, i) => device(nodes[i], String(d[0]), glyphs[i], wh * free, hr.width));
  }

  /** Draws the moving data packets on device links, or around the monogram. */
  function drawPackets(/** @type {number} */ dt, /** @type {number} */ hero, /** @type {number} */ end) {
    for (const p of packets) {
      p.t += dt / 2600;
      if (p.t > 1.8) { p.t = 0; p.back = !p.back; }
      if (p.t < 0 || p.t > 1) continue;
      const [a, b] = LINKS[p.link], t = p.back ? 1 - p.t : p.t;
      const x = lerp(nodes[a].x, nodes[b].x, t), y = lerp(nodes[a].y, nodes[b].y, t), f = Math.sin(p.t * Math.PI);
      dot(x, y, 6, .18 * f * hero * alpha);
      dot(x, y, 2.4, f * hero * alpha);
    }
    if (end > .3) for (const off of [0, .5]) {
      const at = ((clock * .09 + off) % 1) * chain.length, i = Math.floor(at), a = chain[i], b = chain[(i + 1) % chain.length];
      if (a.letter.of !== b.letter.of) continue;
      const x = lerp(a.x, b.x, at - i), y = lerp(a.y, b.y, at - i);
      dot(x, y, 10, .2 * end * alpha); dot(x, y, 4, end * alpha);
    }
  }

  function line(/** @type {{x:number,y:number}} */ a, /** @type {{x:number,y:number}} */ b, /** @type {number} */ o) {
    if (o * alpha < .01) return;
    ctx.strokeStyle = `rgb(${rgb} / ${o * alpha})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function dot(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ o) {
    ctx.fillStyle = `rgb(${rgb} / ${clamp(o)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  /** Draws one device: disc, glyph and label. */
  function device(/** @type {{x:number,y:number}} */ n, /** @type {string} */ label, /** @type {Path2D} */ glyph, /** @type {number} */ o, /** @type {number} */ size) {
    const near = clamp(1 - Math.hypot(n.x - mx, n.y - my) / 130), r = (size < 380 ? 20 : 26) + near * 4, a = o * alpha;
    const styles = palette;
    ctx.globalAlpha = a;
    ctx.fillStyle = styles.surface;
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgb(${rgb} / ${.45 + near * .55})`; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.save();
    ctx.translate(n.x - r * .46, n.y - r * .46); ctx.scale(r * .92 / 24, r * .92 / 24);
    ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.7; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(glyph);
    ctx.restore();
    ctx.fillStyle = near > .2 ? styles.text : styles.muted;
    ctx.font = '500 13px Geist, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = styles.bg; ctx.lineWidth = 4; ctx.strokeText(label, n.x, n.y + r + 18);
    ctx.fillText(label, n.x, n.y + r + 18);
    ctx.globalAlpha = 1;
  }

  let palette = { bg: '#080B12', surface: '#151D2E', text: '#fff', muted: '#94A3B8' };
  function theme() {
    const s = getComputedStyle(document.documentElement), v = (/** @type {string} */ k) => s.getPropertyValue(k).trim();
    rgb = v('--net'); palette = { bg: v('--bg'), surface: v('--surface'), text: v('--text'), muted: v('--muted') };
    wake();
  }

  /** Switches to still frames when 24 frames in a row average under about 16 FPS. */
  function watch(/** @type {number} */ gap) {
    if (slow || gap <= 0 || gap > 600 || performance.now() < 1500) return;
    frames++; spent += gap;
    if (frames < 24) return;
    slow = spent / frames > 60;
    frames = spent = 0;
    if (slow) document.documentElement.classList.add('lite');
  }

  function tick(/** @type {number} */ now) {
    id = 0;
    watch(now - last);
    draw(Math.min(50, Math.max(0, now - last))); last = now;
    const idle = alpha < .01 && strength() === 0;
    if (motionOn() && !slow && !document.hidden && !idle) id = requestAnimationFrame(tick);
  }
  /** Restarts drawing if it is paused. With motion off this draws a single frame. */
  function wake() {
    if (id || document.hidden) return;
    last = performance.now(); id = requestAnimationFrame(tick);
  }

  addEventListener('resize', resize);
  addEventListener('scroll', wake, { passive: true });
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mx = my = -1e4; });
  }
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('dp:motion', wake);
  document.addEventListener('dp:theme', theme);
  document.fonts?.ready.then(wake);
  theme(); resize();
}

/** @returns {{x:number,y:number,w:number,h:number}} Largest box of a ratio centred in a rectangle. */
function fit(/** @type {DOMRect} */ r, /** @type {number} */ ratio, /** @type {number} */ scale) {
  const w = Math.min(r.width, r.height * ratio) * scale, h = w / ratio;
  return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w, h };
}

/** @returns {{x:number,y:number,of:number,order:number}[]} Evenly spaced points along the D and the P. */
function letterPoints(/** @type {number} */ count) {
  const paths = LETTERS.map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    return p;
  });
  const len = paths.map((p) => p.getTotalLength()), first = Math.round(count * len[0] / (len[0] + len[1]));
  return Array.from({ length: count }, (_, i) => {
    const of = i < first ? 0 : 1, k = of ? (i - first) / (count - first - 1) : i / first;
    const pt = paths[of].getPointAtLength(k * len[of]);
    return { x: pt.x / 34, y: pt.y / 24, of, order: i };
  });
}
