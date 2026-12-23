/**
 * @file boot.js
 * @brief Applies the saved theme and motion preference before first paint.
 *
 * Loaded as a small blocking script so the page never flashes the wrong theme.
 * With no saved choice, the operating system setting is used.
 */
(function () {
  const root = document.documentElement;
  /** @param {string} key @returns {string|null} Saved value, or null if storage is blocked. */
  const read = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  root.classList.add('js');
  const light = matchMedia('(prefers-color-scheme: light)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.dataset.theme = read('dp-theme') || (light ? 'light' : 'dark');
  root.dataset.motion = read('dp-motion') || (still ? 'off' : 'on');
})();
