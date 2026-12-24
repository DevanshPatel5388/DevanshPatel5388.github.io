# Devansh Patel: portfolio

Live site: https://devanshpatel5388.github.io

A static site in plain HTML, CSS and JavaScript modules. There is no build step and nothing is loaded from other servers. GitHub Pages serves the files as they are.

## Preview on Windows (PowerShell)

```powershell
git clone https://github.com/DevanshPatel5388/DevanshPatel5388.github.io.git
cd DevanshPatel5388.github.io
py -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` by double-clicking won't work, because browsers block modules on `file://`. Without Python, use `npx serve`.

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | All content. Edit text here. |
| `resume.html`, `assets/css/resume.css` | Public resume page, without a phone number |
| `assets/Devansh-Patel-Resume.pdf` | PDF of that page. After editing it, print the page to PDF and replace this file |
| `assets/css/tokens.css` | Colours, type, spacing, shadows and animation timing for both themes |
| `assets/css/main.css` | Layout and components |
| `assets/js/main.js` | Entry point; loads the project demos |
| `assets/js/network.js` | Animated network background and DP monogram; switches to still frames on slow devices |
| `assets/js/ui.js` | Navigation, theme, motion switch, dialogs, reveals, cursor |
| `assets/js/palette.js`, `skills.js` | Command palette and skill wires |
| `assets/js/demo-*.js` | One simulation per project |
| `assets/img/icons.svg` | Icon sprite: `<use href="assets/img/icons.svg#python"/>` |

## Checks

Development tools only; the site itself needs none of them.

```powershell
npm install
npm run check
```

This runs ESLint, TypeScript type checks on the JavaScript, and HTML validation.

## Add a project

1. In `index.html`, copy one `<article class="project">` and change its `id`, `data-detail` value and the Problem, Approach and Outcome rows.
2. Copy its `<dialog>` near the end of the file. The id must be `detail-` plus the `data-detail` value.
3. In the dialog, fill in the status, the problem and the "How it fits together" steps.
4. Pick a colour: add `.p-yourproject { --tone: var(--accent); }` in `main.css`.
5. Optional demo: create `assets/js/demo-yourproject.js` that exports `start(el)`, add it to `DEMOS` in `main.js`, and put `data-demo="yourproject"` on the demo container. Leave the container out if there is no demo.
6. Optional skill links: add a link with `data-project` to the `.readout` list, then add the same id to `data-projects` on the matching skills.

The command palette picks up new projects by itself.

## Change colours and animation

- Colours: edit the variables at the top of `tokens.css`. Dark is `:root`; light is `[data-theme="light"]`. `--net` is the network colour, as three RGB numbers.
- Timing: `--d-micro`, `--d-hover`, `--d-reveal`, `--d-hero` and the easing curves are in the same file.
- Network: device names, positions and links are the `DEVICES` and `LINKS` lists in `network.js`. A section's `data-net` value (0 to 1) sets how strongly the network shows behind it.

## Deploy

GitHub Pages publishes the root of `main`.

Work on a branch, then merge it:

```powershell
git switch main
git merge --no-ff your-branch
git push
```

The live site updates a few minutes later.

## Roll back

```powershell
git switch main
git log --oneline -5
git revert -m 1 <merge-commit-id>
git push
```

The original one-page site is commit `8b82db3`.

## Credits

Fonts: Geist and JetBrains Mono (SIL Open Font License, included in `assets/fonts`). Icons: Lucide (ISC) and Simple Icons (CC0). Brand icons belong to their owners.
