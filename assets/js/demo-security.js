/**
 * @file demo-security.js
 * @brief Cybersecurity Labs simulation: a sample scan of an invented lab network.
 *
 * Nothing here touches a network. Hosts, findings and traffic are made up for
 * the page, and each finding is paired with the defensive fix.
 */
import { $, $$, loopWhileVisible, motionOn } from './util.js';

const LEVELS = ['critical', 'high', 'medium', 'low'];
/** Sample findings by host: [severity, finding, fix]. */
const FINDINGS = {
  'Web server': [['critical', 'Unsupported software version', 'Upgrade to a supported release.'], ['medium', 'Weak encryption settings', 'Allow modern TLS only.'], ['low', 'Server banner reveals version', 'Hide version details.']],
  'File server': [['high', 'Missing security updates', 'Patch, then scan again to confirm.'], ['medium', 'Open guest share', 'Remove guest access.']],
  Laptop: [['medium', 'Outdated browser', 'Update through managed patching.'], ['low', 'Unused service running', 'Turn off what is not needed.']],
  Database: [['high', 'Default account enabled', 'Disable it and use named accounts.'], ['low', 'Logging not centralized', 'Send logs to a central server.']],
  Printer: [],
};
const HOSTS = Object.keys(FINDINGS);
const LENGTH = 7000;

/** @brief Starts the simulation. @param {HTMLElement} el The demo container. */
export function start(el) {
  const run = $('#sec-run'), bar = $('#sec-bar'), state = $('#sec-state'), nodes = $$('.host', el), rows = $$('.sev', el);
  const list = $('#sec-list'), title = $('#sec-host'), canvas = $('#sec-traffic'), ctx = canvas.getContext('2d');
  let t = LENGTH, stepAt = HOSTS.length, chosen = 0, held = false, clock = 0, drawn = 0;
  /** @type {number[]} */ const wave = Array.from({ length: 64 }, (_, i) => level(i));

  /** @returns {number} Invented traffic level at one moment, 0 to 1. */
  function level(/** @type {number} */ i) { return .3 + .16 * Math.sin(i * .31) + .12 * Math.sin(i * .83 + 2) + .06 * Math.sin(i * 2.1); }
  const worst = (/** @type {string} */ h) => LEVELS.find((l) => FINDINGS[h].some((f) => f[0] === l)) || 'clear';

  /** Shows one host's findings. */
  const pick = (/** @type {number} */ i) => {
    chosen = i;
    nodes.forEach((n, k) => n.setAttribute('aria-pressed', String(k === i)));
    title.textContent = HOSTS[i];
    const found = i < stepAt ? FINDINGS[HOSTS[i]] : null;
    list.replaceChildren(...(found?.length ? found : [[found ? 'clear' : '', found ? 'No findings' : i === stepAt ? 'Scanning now' : 'Waiting for its turn', found ? 'Keep it patched and monitored.' : '']]).map(([sev, what, fix]) => {
      const li = document.createElement('li'), s = document.createElement('strong'), f = document.createElement('span');
      li.dataset.sev = sev; s.textContent = what; f.textContent = fix;
      li.append(s, f);
      return li;
    }));
  };
  /** Updates hosts and the severity chart after `done` hosts are scanned. */
  const show = (/** @type {number} */ done) => {
    stepAt = done;
    nodes.forEach((n, i) => { n.dataset.state = i < done ? worst(HOSTS[i]) : i === done ? 'scanning' : 'queued'; });
    const all = HOSTS.slice(0, done).flatMap((h) => FINDINGS[h]);
    rows.forEach((r) => {
      const c = all.filter((f) => f[0] === r.dataset.sev).length;
      r.style.setProperty('--n', String(c / 3)); $('b', r).textContent = String(c);
    });
    const end = done === HOSTS.length;
    el.classList.toggle('scanning', !end);
    if (!end) el.style.setProperty('--to', nodes[done].style.left);
    state.textContent = end ? `Sample scan complete: ${all.length} findings` : `Scanning ${HOSTS[done].toLowerCase()}`;
    run.setAttribute('aria-disabled', String(!end)); run.textContent = end ? 'Run the scan again' : 'Scanning';
    if (!held) pick(end ? 0 : done); else pick(chosen);
  };
  const draw = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.clearRect(0, 0, w, h);
    const color = getComputedStyle(el).getPropertyValue('--tone').trim(), slide = clock % 1;
    ctx.beginPath();
    wave.forEach((v, i) => ctx.lineTo((i - slide) / (wave.length - 2) * w, h - v * h * .9));
    ctx.strokeStyle = color; ctx.lineWidth = 1.75 * d; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineTo(w * 1.02, h); ctx.lineTo(0, h); ctx.globalAlpha = .13; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1;
  };

  nodes.forEach((n, i) => n.addEventListener('click', () => { held = true; pick(i); }));
  run.addEventListener('click', () => {
    if (run.getAttribute('aria-disabled') === 'true') return;
    held = false;
    if (motionOn()) { t = 0; bar.style.transform = 'scaleX(0)'; show(0); } else show(HOSTS.length);
  });
  document.addEventListener('dp:motion', () => { if (!motionOn() && t < LENGTH) { t = LENGTH; bar.style.transform = ''; show(HOSTS.length); } });
  document.addEventListener('dp:theme', draw);
  new ResizeObserver(draw).observe(canvas);
  show(HOSTS.length);

  let begun = false;
  loopWhileVisible(el, (dt) => {
    if (!begun) { begun = true; if (el.getBoundingClientRect().top > 0) { t = 0; show(0); } }
    const was = Math.floor(clock);
    clock += dt / 170;
    for (let i = was; i < Math.floor(clock); i++) { wave.shift(); wave.push(level(i + 64) + (t < LENGTH ? .22 + .1 * Math.sin(i) : 0)); }
    drawn += dt;
    if (drawn > 30) { drawn = 0; draw(); }
    if (t >= LENGTH) return;
    t = Math.min(LENGTH, t + dt);
    bar.style.transform = `scaleX(${t / LENGTH})`;
    const done = Math.floor(t / LENGTH * HOSTS.length);
    if (done !== stepAt) show(done);
  });
}
