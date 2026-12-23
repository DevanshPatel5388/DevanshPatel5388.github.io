/**
 * @file demo-gym.js
 * @brief Smart Gym simulation: a moving skeleton, joint angle and rep counter.
 *
 * The counter works the way the project does: a rep is counted from the joint
 * angle, not from time. The visitor can move the joint by hand.
 */
import { $, $$, clamp, lerp, loopWhileVisible, motionOn } from './util.js';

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

/** @returns {Record<string, number[]>} Joint positions for a joint angle. */
function pose(/** @type {string} */ ex, /** @type {number} */ angle) {
  const ankle = [196, 356];
  const bend = ex === 'squat' ? 180 - angle : 6;
  const knee = polar(ankle, 74, 180 - bend * .36), hip = polar(knee, 78, 180 + bend * .64);
  const shoulder = polar(hip, 104, 180 - bend * .42), head = polar(shoulder, 44, 180 - bend * .2);
  const elbow = ex === 'curl' ? polar(shoulder, 66, 8) : polar(shoulder, 62, 72);
  const wrist = ex === 'curl' ? polar(elbow, 60, 8 + (180 - angle)) : polar(elbow, 56, 96);
  return { head, shoulder, elbow, wrist, hip, knee, ankle, toe: [ankle[0] + 30, 358] };
}

/** @brief Starts the simulation. @param {HTMLElement} el The demo container. */
export function start(el) {
  const slider = $('#gym-move'), play = $('#gym-play'), led = $('#gym-led'), joints = $('#gym-joints');
  let ex = 'curl', reps = 0, up = false, t = 0, playing = true;
  led.replaceChildren(...Array.from({ length: 64 }, () => document.createElement('i')));
  const circles = Array.from({ length: 7 }, () => { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('class', 'joint'); c.setAttribute('r', '6.5'); joints.append(c); return c; });
  circles[0].setAttribute('r', '17');

  const showReps = () => {
    $('#gym-reps').textContent = `${reps} ${reps === 1 ? 'rep' : 'reps'}`;
    const s = String(reps % 100).padStart(2, '0');
    [...led.children].forEach((c, i) => {
      const x = i % 8, y = Math.floor(i / 8) - 1, d = x < 4 ? 0 : 1, cx = x - d * 4;
      c.classList.toggle('on', y >= 0 && y < 5 && cx < 3 && DIGITS[Number(s[d])][y * 3 + cx] === '1');
    });
  };
  /** Draws the pose and updates the counter. @param {number} k Progress through the movement, 0 to 1. */
  const render = (k) => {
    const m = MOVES[ex], angle = lerp(m.from, m.to, k), p = pose(ex, angle);
    const path = (/** @type {number[][]} */ ...pts) => `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
    const body = path(p.shoulder, p.hip, p.knee, p.ankle, p.toe) + path(p.shoulder, p.elbow, p.wrist);
    $('.bone', el).setAttribute('d', body); $('.flesh', el).setAttribute('d', body);
    [p.head, p.shoulder, p.elbow, p.wrist, p.hip, p.knee, p.ankle].forEach((q, i) => { circles[i].setAttribute('cx', q[0].toFixed(1)); circles[i].setAttribute('cy', q[1].toFixed(1)); });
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
    ex = b.dataset.ex; reps = 0; up = false; t = 0;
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
  loopWhileVisible(el, (dt) => { if (playing) { t += dt; render((1 - Math.cos(t / 2600 * Math.PI * 2)) / 2); } });
}
