/**
 * @file main.js
 * @brief Entry point. Starts the page, then loads each project demo when it is near.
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

const near = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    near.unobserve(e.target);
    const el = /** @type {HTMLElement} */ (e.target);
    DEMOS[el.dataset.demo]?.().then((m) => m.start(el));
  }
}, { rootMargin: '600px' });
$$('[data-demo]').forEach((el) => near.observe(el));
