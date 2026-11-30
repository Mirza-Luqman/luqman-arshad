# Luqman Arshad — Engineering Portfolio

Public portfolio: **https://mirza-luqman.github.io/luqman-arshad/**

Static HTML, CSS and JavaScript portfolio with three featured case studies, full-size result figures, and a searchable library of 12 projects. Reproducible results distinguish synthetic evaluation, simulation, and app snapshots. Interactive demos and longer research notes are available in expandable sections.

## Preview

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173`. No runtime framework or build dependency is required to serve the site.

## Checks and deployment

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

Node 24 and Python 3 are used in CI. Tests exercise all project dialogs, focus management, deep links, filters, keyboard tabs, mobile navigation, theme persistence failure, demo controls and clipboard fallbacks. The Python check validates local assets, anchors, ARIA references and metadata. `scripts/build_site.py` stages only public files in `_site/`.

Pushes to `main` run checks before GitHub Pages publication. Pull requests run the same checks without publishing.

## Accessibility and resilience

- Light/dark theme with system-preference default and graceful storage failure.
- Keyboard-operable research/model tabs and dialogs with focus containment and restoration.
- Project permalinks, for example `#project/c2rust-verifier`.
- Multiword project search, category filters and a one-click reset.
- Static content remains visible if JavaScript fails; the mobile navigation has a script-free fallback.
- Canvas animation pauses outside the viewport, in background tabs and for reduced motion.
- Clipboard failures give an honest manual fallback; they never launch a mail client unexpectedly.

## Evidence

Project results are recorded snapshots, not live CI counters. The private verifier retains only the research details already published in the portfolio; bounded proofs are not whole-program guarantees. Simulations, illustrative traces, pilots and team-reported research retain their interpretation boundaries. Private competition material remains private. Reviewers should follow repository links for current results.
