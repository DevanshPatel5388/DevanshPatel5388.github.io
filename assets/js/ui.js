/**
 * @file ui.js
 * @brief Page chrome: navigation, preferences, dialogs, reveals and small interactions.
 */
import { $, $$, clamp, motionOn, pauseOffscreen, save, transition } from './util.js';

const root = document.documentElement;
const announce = (/** @type {string} */ text) => { $('#announce').textContent = text; };

/** The theme last asked for. A transition applies it a moment later, so the page can lag behind. */
let wanted = root.dataset.theme;

/** @brief Switches theme, saves it and tells the other modules. */
export function toggleTheme() {
  const next = wanted = wanted === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; syncTheme(); document.dispatchEvent(new Event('dp:theme')); };
  save('dp-theme', next);
  transition(apply);
}
function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  $('#toggle-theme').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  $('meta[name="theme-color"]').content = dark ? '#080B12' : '#F7F9FC';
}

/** @brief Turns all animation on or off, saves it and tells the other modules. */
export function toggleMotion() {
  root.dataset.motion = motionOn() ? 'off' : 'on';
  save('dp-motion', root.dataset.motion);
  syncMotion();
  document.dispatchEvent(new Event('dp:motion'));
  announce(`Animations ${motionOn() ? 'on' : 'off'}`);
}
const syncMotion = () => $('#toggle-motion').setAttribute('aria-pressed', String(motionOn()));

/** @brief Copies the email address, or says clearly that copying was blocked. */
export async function copyEmail() {
  const btn = $('#copy-email'), label = $('span', btn), email = btn.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    btn.classList.add('copied'); label.textContent = 'Copied'; announce('Email address copied');
  } catch {
    label.textContent = 'Copy blocked'; announce(`Copying was blocked. The address is ${email}`);
  }
  clearTimeout(copyEmail.timer);
  copyEmail.timer = setTimeout(() => { btn.classList.remove('copied'); label.textContent = 'Copy email'; }, 2200);
}
/** @type {any} */ copyEmail.timer = 0;

/** @brief Opens a project's detail dialog. @param {string} id Project id, such as "fireguard". */
export function openDetail(id) {
  const d = $(`#detail-${id}`);
  d.showModal(); d.scrollTop = 0;
}

/** @brief Wires the navigation, scroll progress, active section and timeline. */
function navigation() {
  const nav = $('#nav'), menu = $('#menu'), btn = $('#toggle-menu'), mark = $('.nav-mark');
  const links = $$('a', menu), sections = links.map((a) => $(a.hash));
  const timeline = $('.timeline'), jobs = $$('.job');
  let current = -1, queued = false;

  const setMenu = (/** @type {boolean} */ open) => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (/** @type {any} */ e) => e.target.closest('a') && setMenu(false));
  document.addEventListener('click', (/** @type {any} */ e) => { if (!nav.contains(e.target)) setMenu(false); });
  nav.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); btn.focus(); } });

  // Browsers can drop a smooth jump when another one is still running (a double
  // click, or quick clicks through the menu). Asking again on the next frame
  // makes the last click win. The link itself still updates the address and focus.
  document.addEventListener('click', (/** @type {any} */ e) => {
    const hash = e.target.closest?.('a[href^="#"]')?.hash;
    if (hash) requestAnimationFrame(() => $(hash)?.scrollIntoView());
  });

  const placeMark = () => {
    const a = links[current];
    if (!a) return;
    mark.style.opacity = 1;
    mark.style.transform = `translateX(${a.offsetLeft + 12}px) scaleX(${Math.max(1, a.offsetWidth - 24)})`;
  };
  const update = () => {
    queued = false;
    const max = root.scrollHeight - innerHeight, y = scrollY;
    nav.classList.toggle('scrolled', y > 24);
    nav.style.setProperty('--p', String(clamp(y / (max || 1))));
    const tops = sections.map((s) => s.getBoundingClientRect().top);
    let i = tops.findLastIndex((t) => t <= innerHeight * .4);
    if (y >= max - 4) i = links.length - 1;
    i = Math.max(0, i);
    if (i !== current) {
      links[current]?.removeAttribute('aria-current');
      links[current = i].setAttribute('aria-current', 'true');
      placeMark();
    }
    const r = timeline.getBoundingClientRect(), head = innerHeight * .6;
    if (r.top < innerHeight && r.bottom > 0) {
      timeline.style.setProperty('--fill', String(clamp((head - r.top) / r.height)));
      jobs.forEach((j) => j.classList.toggle('active', j.getBoundingClientRect().top < head));
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { placeMark(); queue(); });
  document.fonts?.ready.then(placeMark);
  update();
}

/** @brief Fades sections in once. Only content below the first screen is ever hidden. */
function reveals() {
  const items = $$('main section:not(.hero) :is(h2, .lead, .statement, .about-cols, .stats, .job, .project-copy, .demo, .tabs, .skill-group, .diploma, .cert, .contact-grid > div:first-child)');
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      const el = /** @type {HTMLElement} */ (e.target);
      el.style.setProperty('--delay', `${Math.min(i, 4) * 70}ms`);
      el.classList.add('in'); io.unobserve(el);
      setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
      if (el.matches('.stats')) count(el);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => {
    const below = el.getBoundingClientRect().top > innerHeight;
    if (below && motionOn()) el.classList.add('reveal');
    io.observe(el);
  });
  document.addEventListener('dp:motion', () => { if (!motionOn()) items.forEach((el) => el.classList.remove('reveal')); });
}

/** @brief Counts the statistics up once. @param {HTMLElement} el The stats list. */
function count(el) {
  if (!motionOn() || !el.classList.contains('reveal')) return; // already on screen: don't reset it
  $$('[data-count]', el).forEach((n) => {
    const to = Number(n.dataset.count), start = performance.now();
    const step = (/** @type {number} */ now) => {
      const t = clamp((now - start) / 1100);
      n.textContent = String(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) requestAnimationFrame(step);
    };
    step(start);
  });
}

/** @brief Cycles the hero expertise words twice, then rests. */
function rotor() {
  const el = $('#rotor .now'), words = $('#rotor').dataset.words.split('|'), rest = el.textContent;
  let i = 0;
  const next = () => {
    if (!motionOn()) { el.textContent = rest; return; }
    if (document.hidden || scrollY > innerHeight) { setTimeout(next, 1500); return; }
    el.classList.add('out');
    setTimeout(() => {
      el.textContent = i < words.length * 2 ? words[i % words.length] : rest;
      el.classList.remove('out');
      if (i++ < words.length * 2) setTimeout(next, 2300);
    }, 250);
  };
  setTimeout(next, 2200);
  document.addEventListener('dp:motion', () => { if (!motionOn()) { el.textContent = rest; el.classList.remove('out'); } });
}

/** @brief Pointer extras for a mouse only: cursor ring, magnetic buttons and demo tilt. */
function pointer() {
  const weak = (navigator.hardwareConcurrency || 8) <= 2;
  if (weak || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ring = document.createElement('span');
  ring.className = 'cursor'; ring.setAttribute('aria-hidden', 'true'); document.body.append(ring);
  let x = 0, y = 0, rx = 0, ry = 0, id = 0;
  const follow = () => {
    rx += (x - rx) * .22; ry += (y - ry) * .22;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    id = Math.hypot(x - rx, y - ry) > .2 ? requestAnimationFrame(follow) : 0;
  };
  addEventListener('pointermove', (e) => {
    if (!motionOn()) { ring.classList.remove('show'); return; }
    if (!ring.classList.contains('show')) { rx = e.clientX; ry = e.clientY; }
    x = e.clientX; y = e.clientY;
    const t = /** @type {Element} */ (e.target);
    ring.classList.add('show');
    ring.classList.toggle('over', !!t.closest?.('a, button, summary, [role="option"]'));
    ring.classList.toggle('text', !!t.closest?.('input'));
    if (!id) id = requestAnimationFrame(follow);
  }, { passive: true });
  root.addEventListener('pointerleave', () => ring.classList.remove('show'));

  $$('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (/** @type {PointerEvent} */ e) => {
      if (!motionOn()) return;
      const r = b.getBoundingClientRect(), [ox = 0, oy = 0] = getComputedStyle(b).translate.split(' ').map((v) => parseFloat(v) || 0);
      // Measure from the resting position, so the button doesn't chase its own movement.
      b.style.translate = `${(e.clientX - r.left + ox - r.width / 2) * .14}px ${(e.clientY - r.top + oy - r.height / 2) * .22}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
  $$('[data-tilt]').forEach((el) => {
    const host = el.parentElement;
    host.addEventListener('pointermove', (/** @type {PointerEvent} */ e) => {
      if (!motionOn()) return;
      const r = host.getBoundingClientRect();
      el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 4}deg`);
      el.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 4}deg`);
    });
    host.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

/** @brief Starts all page chrome. */
export function startUi() {
  syncTheme(); syncMotion();
  $('#toggle-theme').addEventListener('click', toggleTheme);
  $('#toggle-motion').addEventListener('click', toggleMotion);
  $('#copy-email').addEventListener('click', copyEmail);
  $('#year').textContent = String(new Date().getFullYear());
  $$('[data-detail]').forEach((b) => b.addEventListener('click', () => openDetail(b.dataset.detail)));
  $$('dialog').forEach((d) => d.addEventListener('click', (/** @type {any} */ e) => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  }));
  pauseOffscreen($$('.fire-map, .flow, .sec-net, .doing, .hero'));
  navigation(); reveals(); rotor(); pointer();
}
