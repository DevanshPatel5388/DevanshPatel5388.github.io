/**
 * @file skills.js
 * @brief Skill filter, and the wires that link a chosen skill to its projects.
 */
import { $, $$, transition } from './util.js';

/** @brief Wires the Skills section. Every skill stays visible without interaction. */
export function startSkills() {
  const grid = $('.skills-grid'), wires = $('.wires'), chips = $$('.chip'), groups = $$('.skill-group');
  const links = $$('.readout a');
  let chosen = chips.find((c) => c.textContent.trim() === 'Python') || chips[0];

  /** Draws one curve from the chosen chip to each project that uses it. @param {boolean} [fresh] Replays the drawing animation. */
  const wire = (fresh = true) => {
    const lit = chosen.closest('[hidden]') ? [] : links.filter((a) => a.classList.contains('lit'));
    if (fresh || wires.children.length !== lit.length) wires.replaceChildren(...lit.map(() => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('pathLength', '1');
      return p;
    }));
    if (!lit.length) return;
    const g = grid.getBoundingClientRect(), c = chosen.getBoundingClientRect();
    const lane = $('.skill-groups').getBoundingClientRect().right - g.left;
    lit.forEach((a, i) => {
      const r = a.getBoundingClientRect();
      const x1 = c.right - g.left, y1 = c.top + c.height / 2 - g.top, x2 = r.left - g.left - 8, y2 = r.top + r.height / 2 - g.top;
      const below = c.bottom - g.top + 3;
      wires.children[i].setAttribute('d', `M${x1 - c.width / 2} ${y1 + c.height / 2}V${below}H${lane}C${lane + 40} ${below} ${x2 - 40} ${y2} ${x2} ${y2}`);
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
    transition(apply);
  }));
  choose(chosen);
  let queued = false;
  /** Follows the sticky panel while scrolling, without replaying the draw animation. */
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const r = grid.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) wire(false);
    });
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  // The reveal moves the chips after the wires are drawn, so follow it to the end.
  grid.addEventListener('transitionend', queue);
}
