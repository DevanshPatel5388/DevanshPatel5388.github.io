/**
 * @file main.js
 * @brief Entry point. Starts the page, then loads the project demos.
 */
import { $$ } from './util.js';
import { startUi } from './ui.js';
import { startNetwork } from './network.js';
import { startPalette } from './palette.js';
import { startSkills } from './skills.js';

/** Demo modules by the value of data-demo. Add new project demos here. */
const DEMOS = {
  fireguard: () => import('./demo-fireguard.js'),
  gym: () => import('./demo-gym.js'),
  pipeline: () => import('./demo-pipeline.js'),
  security: () => import('./demo-security.js'),
};

startUi();
startPalette();
startSkills();
startNetwork();

/** Containers whose demo has been requested. */
const asked = new Set();

/**
 * @brief Loads and starts one demo, once.
 *
 * A click on a demo button that arrives before its code is repeated when the
 * code is ready, so an early click is never lost.
 * @param {HTMLElement} el Demo container.
 */
async function load(el) {
  const get = DEMOS[el.dataset.demo];
  if (!get || asked.has(el)) return;
  asked.add(el);
  /** @type {HTMLElement | null} */ let early = null;
  const note = (/** @type {any} */ e) => { early = e.target.closest('button'); };
  el.addEventListener('click', note);
  const demo = await get();
  el.removeEventListener('click', note);
  demo.start(el);
  early?.click();
}

const demos = $$('[data-demo]');
const near = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e) => { near.unobserve(e.target); load(/** @type {HTMLElement} */ (e.target)); });
}, { rootMargin: '600px' });
demos.forEach((el) => near.observe(el));

// Fetch the rest once the page has settled, so they are ready before anyone scrolls to them.
const rest = () => setTimeout(() => demos.forEach(load), 1200);
if (document.readyState === 'complete') rest(); else addEventListener('load', rest, { once: true });
