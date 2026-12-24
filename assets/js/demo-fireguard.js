/**
 * @file demo-fireguard.js
 * @brief FireGuard simulation: four guards on a map, one heat source, one phone.
 *
 * Every reading is invented for the demo and labelled as simulated on the page.
 */
import { $, $$, clamp, loopWhileVisible } from './util.js';

/** Demo thresholds in degrees Celsius. */
const WARNING = 30, ALERT = 50;
const COPY = { normal: ['Normal', 'All readings in normal range'], warning: ['Warning', 'Above normal range'], alert: ['Alert', 'Possible fire. Notifying the team.'] };

/** @brief Starts the simulation. @param {HTMLElement} el The demo container. */
export function start(el) {
  const map = $('.fire-map', el), slider = $('#fg-heat'), thermal = $('#fg-thermal'), ctx = thermal.getContext('2d');
  const guards = $$('.guard', el).map((b) => ({ b, temp: Number(b.dataset.temp), hum: Number(b.dataset.hum) }));
  let active = guards.find((g) => g.b.getAttribute('aria-pressed') === 'true') || guards[0], wait = 0, clock = 0;

  const level = (/** @type {number} */ t) => (t >= ALERT ? 'alert' : t >= WARNING ? 'warning' : 'normal');
  /** Refreshes the map and phone. @param {boolean} jitter Adds small sensor noise. */
  const render = (jitter = false) => {
    for (const g of guards) {
      const t = g.temp + (jitter ? (Math.random() - .5) * .5 : 0);
      g.b.dataset.state = level(g.temp);
      $('.guard-t', g.b).textContent = `${t.toFixed(1)}°C`;
      if (g === active) $('#fg-temp').textContent = `${t.toFixed(1)}°C`;
    }
    const state = level(active.temp), k = clamp((active.temp - 20) / 50);
    $('#fg-id').textContent = active.b.dataset.guard;
    $('#fg-state').textContent = COPY[state][0]; $('#fg-state').dataset.state = state;
    if ($('#fg-alert').textContent !== COPY[state][1]) $('#fg-alert').textContent = COPY[state][1];
    $('#fg-hum').textContent = `${Math.round(clamp(active.hum - Math.max(0, active.temp - 31) * .55, 8, 100))}%`;
    map.style.setProperty('--hx', active.b.style.left); map.style.setProperty('--hy', active.b.style.top);
    map.style.setProperty('--heat', String(.1 + k * .75)); map.style.setProperty('--hs', String(.35 + k * .75));
  };
  /** Draws the small thermal image; hotter means a larger, brighter centre. */
  const heat = () => {
    const w = thermal.width, h = thermal.height, img = ctx.createImageData(w, h), k = clamp((active.temp - 15) / 55);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - 14 - Math.sin(clock) * .8, (y - 9 - Math.cos(clock * .7) * .6) * 1.25);
      const v = clamp(k * 1.25 * Math.exp(-(d * d) / (12 + k * 60)) + .08 + .07 * Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5 % 1));
      const i = (y * w + x) * 4;
      img.data[i] = 255 * clamp(v * 1.9 - .15); img.data[i + 1] = 255 * clamp(v * 1.9 - .85); img.data[i + 2] = 255 * clamp(v < .45 ? .22 + v * .9 : 1.1 - v * 1.4 + Math.max(0, v - .85) * 5); img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };

  guards.forEach((g) => g.b.addEventListener('click', () => {
    guards.forEach((o) => o.b.setAttribute('aria-pressed', String(o === g)));
    active = g; slider.value = g.temp; $('#fg-heat-id').textContent = g.b.dataset.guard;
    render(); heat();
  }));
  slider.addEventListener('input', () => { active.temp = Number(slider.value); render(); heat(); });
  render(); heat();
  loopWhileVisible(el, (dt) => {
    clock += dt / 700; wait += dt;
    if (wait > 1400) { wait = 0; render(true); }
    if (Math.floor(clock * 8) !== Math.floor((clock - dt / 700) * 8)) heat();
  });
}
