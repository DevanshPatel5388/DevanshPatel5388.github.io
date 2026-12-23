/**
 * @file skills.js
 * @brief Skill filter, and the wires that link a chosen skill to its projects.
 */
import { $, $$, motionOn } from './util.js';

/** @brief Wires the Skills section. Every skill stays visible without interaction. */
export function startSkills() {
  const grid = $('.skills-grid'), wires = $('.wires'), chips = $$('.chip'), groups = $$('.skill-group');
  const links = $$('.readout a');
  let chosen = chips.find((c) => c.textContent.trim() === 'Python') || chips[0];

  /** Draws one curve from the chosen chip to each project that uses it. */
  const wire = () => {
    wires.replaceChildren();
    if (chosen.closest('[hidden]')) return;
    const g = grid.getBoundingClientRect(), c = chosen.getBoundingClientRect();
    links.filter((a) => a.classList.contains('lit')).forEach((a) => {
      const r = a.getBoundingClientRect();
      const x1 = c.right - g.left, y1 = c.top + c.height / 2 - g.top, x2 = r.left - g.left - 8, y2 = r.top + r.height / 2 - g.top;
      const lane = $('.skill-groups').getBoundingClientRect().right - g.left;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const below = c.bottom - g.top + 3;
      p.setAttribute('d', `M${x1 - c.width / 2} ${y1 + c.height / 2}V${below}H${lane}C${lane + 40} ${below} ${x2 - 40} ${y2} ${x2} ${y2}`);
      p.setAttribute('pathLength', '1');
      wires.append(p);
    });
  };
  const choose = (/** @type {any} */ chip) => {
    chosen.setAttribute('aria-pressed', 'false');
    chosen = chip; chip.setAttribute('aria-pressed', 'true');
    const used = chip.dataset.projects.split(' ');
    $('#skill-name').textContent = chip.textContent.trim();
    $('#skill-note').textContent = chip.dataset.note;
    links.forEach((a) => a.classList.toggle('lit', used.includes(a.dataset.project)));
    wire();
  };

  chips.forEach((c) => { c.setAttribute('aria-pressed', 'false'); c.addEventListener('click', () => choose(c)); });
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    const apply = () => {
      $$('[data-filter]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      groups.forEach((g) => { g.hidden = b.dataset.filter !== 'all' && g.dataset.group !== b.dataset.filter; });
      wire();
    };
    if (motionOn() && document.startViewTransition) document.startViewTransition(apply); else apply();
  }));
  choose(chosen);
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (grid.getBoundingClientRect().top < innerHeight && grid.getBoundingClientRect().bottom > 0) move(); }); } };
  /** Follows the sticky panel while scrolling, without replaying the draw animation. */
  const move = () => { wire(); $$('path', wires).forEach((p) => { p.style.animation = 'none'; p.style.strokeDashoffset = '0'; }); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
}
