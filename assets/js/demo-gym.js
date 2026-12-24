/**
 * @file demo-gym.js
 * @brief Smart Gym simulation: a moving skeleton, joint angle and rep counter.
 *
 * The counter works the way the project does: a rep is counted from the joint
 * angle, not from time. The visitor can move the joint by hand.
 */
import { $, $$, clamp, lerp, loopWhileVisible, motionOn, smooth } from './util.js';

/** Angle range of each exercise, and the angles that start and finish a rep. */
const MOVES = {
  curl: { name: 'Bicep curl', from: 168, to: 42, deep: 60, rest: 145 },
  squat: { name: 'Squat', from: 172, to: 82, deep: 100, rest: 155 },
};
/** 3x5 digits for the 8x8 LED matrix. */
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
const SVG = 'http://www.w3.org/2000/svg';

/** @returns {[number, number]} Point at a distance and compass angle (degrees, 0 = down). */
const polar = (/** @type {number[]} */ [x, y], /** @type {number} */ r, /** @type {number} */ deg) => [x + r * Math.sin(deg * Math.PI / 180), y + r * Math.cos(deg * Math.PI / 180)];

/**
 * Joint positions for one moment of an exercise, seen from the side.
 *
 * Limb lengths follow average adult proportions (thigh and shin about equal,
 * upper arm slightly longer than forearm). The ankle stays planted, and every
 * other joint is placed from its neighbour, so limbs can't separate or stretch.
 * @returns {Record<string, number[]>}
 */
function pose(/** @type {string} */ ex, /** @type {number} */ angle) {
  const squat = ex === 'squat', bend = squat ? 180 - angle : 5, k = clamp((bend - 8) / 90);
  const ankle = [196, 350];
  const knee = polar(ankle, 80, 180 - bend * .33), hip = polar(knee, 80, 180 + bend * .67);
  const shoulder = polar(hip, 96, 180 - bend * .42), head = polar(shoulder, 42, 180 - bend * .22);
  const elbow = polar(shoulder, 60, squat ? lerp(6, 74, k) : 5);
  const wrist = polar(elbow, 54, squat ? lerp(12, 88, k) : 5 + (180 - angle));
  return { head, shoulder, elbow, wrist, hip, knee, ankle, toe: [ankle[0] + 32, 352] };
}

/** @brief Starts the simulation. @param {HTMLElement} el The demo container. */
export function start(el) {
  const slider = $('#gym-move'), play = $('#gym-play'), led = $('#gym-led'), joints = $('#gym-joints');
  let ex = 'curl', reps = 0, up = false, t = 0, playing = true;
  /** @type {Record<string, number[]> | null} */ let from = null;
  let blend = 1;
  led.replaceChildren(...Array.from({ length: 64 }, () => document.createElement('i')));
  const circles = Array.from({ length: 7 }, () => { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('class', 'joint'); c.setAttribute('r', '6.5'); joints.append(c); return c; });
  circles[0].setAttribute('r', '17');

  /** @type {Record<string, number[]>} */ let shown = pose('curl', MOVES.curl.from);
  const showReps = () => {
    $('#gym-reps').textContent = `${reps} ${reps === 1 ? 'rep' : 'reps'}`;
    const s = String(reps % 100).padStart(2, '0');
    [...led.children].forEach((c, i) => {
      const x = i % 8, y = Math.floor(i / 8) - 1, d = x < 4 ? 0 : 1, cx = x - d * 4;
      c.classList.toggle('on', y >= 0 && y < 5 && cx < 3 && DIGITS[Number(s[d])][y * 3 + cx] === '1');
    });
  };
  const line = (/** @type {string} */ q, /** @type {number[]} */ a, /** @type {number[]} */ b) => {
    const l = $(q, el);
    [['x1', a[0]], ['y1', a[1]], ['x2', b[0]], ['y2', b[1]]].forEach(([n, v]) => l.setAttribute(String(n), Number(v).toFixed(1)));
  };
  /** Draws the pose and updates the counter. @param {number} k Progress through the movement, 0 to 1. */
  const render = (k) => {
    const m = MOVES[ex], angle = lerp(m.from, m.to, k), p = pose(ex, angle);
    // After an exercise change, ease from the old pose instead of snapping.
    if (from && blend < 1) for (const j in p) p[j] = p[j].map((v, i) => lerp(from[j][i], v, smooth(blend)));
    shown = p;
    const path = (/** @type {number[][]} */ ...pts) => `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
    const body = path(p.shoulder, p.hip, p.knee, p.ankle, p.toe) + path(p.shoulder, p.elbow, p.wrist);
    $('.bone', el).setAttribute('d', body); $('.flesh', el).setAttribute('d', body);
    [p.head, p.shoulder, p.elbow, p.wrist, p.hip, p.knee, p.ankle].forEach((q, i) => { circles[i].setAttribute('cx', q[0].toFixed(1)); circles[i].setAttribute('cy', q[1].toFixed(1)); });
    const nx = p.shoulder[0] - p.head[0], ny = p.shoulder[1] - p.head[1], nl = Math.hypot(nx, ny);
    line('.neck', [p.head[0] + nx / nl * 17, p.head[1] + ny / nl * 17], p.shoulder);
    const tip = Math.atan2(p.wrist[1] - p.elbow[1], p.wrist[0] - p.elbow[0]);
    line('.bell', [p.wrist[0] - Math.sin(tip) * 15, p.wrist[1] + Math.cos(tip) * 15], [p.wrist[0] + Math.sin(tip) * 15, p.wrist[1] - Math.cos(tip) * 15]);
    const [a, j, b] = ex === 'curl' ? [p.shoulder, p.elbow, p.wrist] : [p.hip, p.knee, p.ankle];
    const at = (/** @type {number[]} */ q) => { const l = Math.hypot(q[0] - j[0], q[1] - j[1]); return [j[0] + (q[0] - j[0]) / l * 28, j[1] + (q[1] - j[1]) / l * 28]; };
    const s = at(a), e = at(b), sweep = (s[0] - j[0]) * (e[1] - j[1]) - (s[1] - j[1]) * (e[0] - j[0]) > 0 ? 1 : 0;
    $('#gym-arc').setAttribute('d', `M${j}L${s}A28 28 0 0 ${sweep} ${e}Z`);
    const label = $('#gym-angle');
    label.textContent = `${Math.round(angle)}°`;
    label.setAttribute('x', String(j[0] + 40)); label.setAttribute('y', String(j[1] + (ex === 'curl' ? 34 : 6)));
    if (!up && angle < m.deep) up = true;
    if (up && angle > m.rest) { up = false; reps++; showReps(); }
    slider.value = String(Math.round(k * 100));
  };
  const setPlay = (/** @type {boolean} */ on) => { playing = on; play.textContent = on ? 'Pause' : 'Play'; };

  $$('[data-ex]', el).forEach((b) => b.addEventListener('click', () => {
    $$('[data-ex]', el).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    if (b.dataset.ex === ex) return;
    from = shown; blend = motionOn() ? 0 : 1;
    ex = b.dataset.ex; reps = 0; up = false; t = 0;
    $('.bell', el).style.opacity = ex === 'curl' ? '1' : '0';
    $('#gym-phase').textContent = MOVES[ex].name; showReps(); render(0);
  }));
  slider.addEventListener('input', () => { setPlay(false); render(clamp(Number(slider.value) / 100)); });
  play.addEventListener('click', () => {
    if (!playing) t = Math.acos(1 - 2 * Number(slider.value) / 100) / Math.PI / 2 * 2600;
    setPlay(!playing);
  });
  const sync = () => { play.hidden = !motionOn(); if (!motionOn()) render(.55); };
  document.addEventListener('dp:motion', sync);
  showReps(); render(0); sync();
  loopWhileVisible(el, (dt) => {
    if (blend < 1) blend = Math.min(1, blend + dt / 450);
    if (playing) { t += dt; render((1 - Math.cos(t / 2600 * Math.PI * 2)) / 2); } else if (blend < 1) render(Number(slider.value) / 100);
  });
}
