/**
 * @file palette.js
 * @brief Command palette (Ctrl+K or Cmd+K). Sections and projects are read from the page.
 */
import { $, $$, motionOn } from './util.js';
import { copyEmail, openDetail, toggleMotion, toggleTheme } from './ui.js';

const ICONS = { '#home': 'home', '#about': 'user', '#experience': 'briefcase', '#projects': 'folder', '#skills': 'layers', '#education': 'cap', '#contact': 'mail' };

/** @returns {{name: string, kind: string, icon: string, run: () => void}[]} Every command. */
function commands() {
  const go = (/** @type {string} */ hash) => () => {
    $(hash).scrollIntoView({ behavior: motionOn() ? 'smooth' : 'auto' });
    history.replaceState(null, '', hash);
  };
  const open = (/** @type {string} */ name) => () => $$('.links-row a').find((a) => a.textContent.startsWith(name)).click();
  return [
    ...$$('#menu a').map((a) => ({ name: a.textContent, kind: 'Section', icon: ICONS[a.hash] || 'arrow', run: go(a.hash) })),
    ...$$('[data-detail]').map((b) => ({ name: $('h3', b.closest('.project')).textContent, kind: 'Project', icon: 'folder', run: () => openDetail(b.dataset.detail) })),
    { name: 'Resume', kind: 'Page', icon: 'briefcase', run: () => { location.href = 'resume.html'; } },
    { name: 'GitHub', kind: 'Link', icon: 'github', run: open('GitHub') },
    { name: 'LinkedIn', kind: 'Link', icon: 'linkedin', run: open('LinkedIn') },
    { name: 'Copy email address', kind: 'Action', icon: 'copy', run: copyEmail },
    { name: 'Switch theme', kind: 'Action', icon: 'sun', run: toggleTheme },
    { name: 'Turn animations on or off', kind: 'Action', icon: 'pause', run: toggleMotion },
  ];
}

/** @brief Wires the palette dialog and its keyboard control. */
export function startPalette() {
  const dialog = $('#palette'), input = $('#palette-input'), list = $('#palette-list');
  const all = commands();
  /** @type {typeof all} */ let shown = [];
  let at = 0;

  const select = (/** @type {number} */ i) => {
    at = i;
    [...list.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
    const li = list.children[i];
    if (li?.id) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const render = () => {
    const q = input.value.trim().toLowerCase();
    shown = all.filter((c) => `${c.name} ${c.kind}`.toLowerCase().includes(q));
    list.replaceChildren(...shown.map((c, i) => {
      const li = document.createElement('li');
      li.id = `cmd-${i}`; li.setAttribute('role', 'option');
      li.innerHTML = `<svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#${c.icon}"/></svg><span></span><small></small>`;
      $('span', li).textContent = c.name; $('small', li).textContent = c.kind;
      li.addEventListener('click', () => run(i));
      li.addEventListener('pointermove', () => at !== i && select(i));
      return li;
    }));
    if (!shown.length) {
      const li = document.createElement('li');
      li.setAttribute('role', 'option'); li.setAttribute('aria-disabled', 'true'); li.textContent = 'No match. Try “projects” or “email”.';
      list.append(li);
    }
    select(0);
  };
  const run = (/** @type {number} */ i) => { const c = shown[i]; if (c) { dialog.close(); c.run(); } };
  const toggle = () => {
    if (dialog.open) { dialog.close(); return; }
    $$('dialog[open]').forEach((d) => d.close());
    input.value = ''; render(); dialog.showModal(); input.focus();
  };

  $('#open-palette').addEventListener('click', toggle);
  input.addEventListener('input', render);
  input.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && shown.length) { e.preventDefault(); select((at + step + shown.length) % shown.length); }
    if (e.key === 'Enter') { e.preventDefault(); run(at); }
  });
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); toggle(); }
  });
}
