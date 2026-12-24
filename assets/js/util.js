/**
 * @file util.js
 * @brief Small helpers shared by every module.
 */

/** @param {string} s @param {ParentNode} [root] @returns {any} First match for a CSS selector. */
export const $ = (s, root = document) => root.querySelector(s);

/** @param {string} s @param {ParentNode} [root] @returns {any[]} Every match for a CSS selector. */
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/** @param {number} v @param {number} [lo] @param {number} [hi] @returns {number} v limited to [lo, hi]. */
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** @param {number} a @param {number} b @param {number} t @returns {number} Linear blend from a to b. */
export const lerp = (a, b, t) => a + (b - a) * t;

/** @param {number} t @returns {number} Smoothstep easing on [0, 1]. */
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** @returns {boolean} True when animation is allowed by the visitor. */
export const motionOn = () => document.documentElement.dataset.motion !== 'off';

/** @param {string} key @param {string} value Saves a preference; ignores blocked storage. */
export const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };

/**
 * @brief Runs a page change inside a view transition when motion is on.
 *
 * Starting a second transition skips the first one, which rejects its promises.
 * That is expected here, so those rejections are handled.
 * @param {() => void} change Applies the change.
 */
export function transition(change) {
  if (!motionOn() || !document.startViewTransition) { change(); return; }
  const v = document.startViewTransition(change);
  v.ready.catch(() => {}); v.finished.catch(() => {});
}

/** @brief Pauses endless CSS animations while their container is off screen. @param {Element[]} els Containers. */
export function pauseOffscreen(els) {
  const io = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('paused', !e.isIntersecting)), { rootMargin: '60px' });
  els.forEach((el) => io.observe(el));
}

/**
 * @brief Runs a frame callback only while an element is on screen, the tab is
 *        visible and motion is on.
 * @param {Element} el Element to watch.
 * @param {(dt: number, now: number) => void} frame Called with elapsed ms (0 to 50).
 * @returns {void}
 */
export function loopWhileVisible(el, frame) {
  let seen = false, id = 0, last = 0;
  const tick = (/** @type {number} */ now) => {
    id = requestAnimationFrame(tick);
    // A frame's timestamp can be slightly older than the moment the loop started.
    frame(Math.min(50, Math.max(0, now - last)), now);
    last = now;
  };
  const sync = () => {
    const run = seen && !document.hidden && motionOn();
    if (run && !id) { last = performance.now(); id = requestAnimationFrame(tick); }
    if (!run && id) { cancelAnimationFrame(id); id = 0; }
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('dp:motion', sync);
}
