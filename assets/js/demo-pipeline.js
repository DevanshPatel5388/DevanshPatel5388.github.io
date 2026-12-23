/**
 * @file demo-pipeline.js
 * @brief Pipeline simulation: a sample job moves through eight stages and waits
 *        at the approval gate until the visitor decides.
 */
import { $, $$, motionOn } from './util.js';

/** One log line per stage. */
const LOG = [
  'Job discovery: found a sample posting on a job board.',
  'Eligibility: checking the basic requirements.',
  'Match scoring: comparing the posting with the resume.',
  'Resume tailoring: rewording existing facts only.',
  'Human approval: ready to send. Do you approve?',
  'Application: approved, so it goes out.',
  'Status tracking: saved to the tracker.',
  'Reporting: added to the run report. Done.',
];
const GATE = 4;

/** @brief Starts the simulation. @param {HTMLElement} el The demo container. */
export function start(el) {
  const flow = $('.flow', el), stages = $$('.stage', el), run = $('#pipe-run'), yes = $('#pipe-yes'), no = $('#pipe-no'), log = $('#pipe-log');
  /** Marks the run button busy without disabling it, so keyboard focus isn't lost. */
  const busy = (/** @type {boolean} */ on) => { run.setAttribute('aria-disabled', String(on)); if (on) run.textContent = 'Running'; };
  const say = (/** @type {string} */ s) => { log.textContent = s; };

  const show = (/** @type {number} */ i) => {
    flow.classList.add('live');
    flow.style.setProperty('--at', String(i));
    stages.forEach((s, n) => {
      s.classList.toggle('done', n < i || i === LOG.length - 1);
      s.classList.toggle('now', n === i && i < LOG.length - 1);
      s.classList.remove('stop');
    });
    say(LOG[i]);
  };
  /** Steps from one stage to another, pausing between them. */
  const advance = (/** @type {number} */ from, /** @type {number} */ to) => {
    show(from);
    if (from < to) { setTimeout(() => advance(from + 1, to), motionOn() ? 1150 : 700); return; }
    const gate = to === GATE;
    yes.hidden = no.hidden = !gate;
    // Only move focus if the visitor is still here. They may have gone elsewhere meanwhile.
    const here = document.activeElement === run;
    run.hidden = gate; busy(false); run.textContent = 'Run it again';
    if (gate && here) yes.focus({ preventScroll: true });
  };

  run.addEventListener('click', () => { if (run.getAttribute('aria-disabled') === 'true') return; busy(true); advance(0, GATE); });
  yes.addEventListener('click', () => {
    yes.hidden = no.hidden = true; run.hidden = false; busy(true);
    run.focus({ preventScroll: true });
    advance(GATE + 1, LOG.length - 1);
  });
  no.addEventListener('click', () => {
    yes.hidden = no.hidden = true; run.hidden = false; run.textContent = 'Run it again';
    stages[GATE].classList.remove('now'); stages[GATE].classList.add('stop');
    say('Rejected. Nothing was sent, and the pipeline stops here.');
    run.focus({ preventScroll: true });
  });
}
