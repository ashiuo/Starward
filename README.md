# Starward

Space-sim and ship building in a semi-persistent universe. A browser game written in TypeScript and built with Vite. Saves are stored locally in your browser (IndexedDB).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Type-check with `tsc --noEmit` |
| `npm test` | Run the test suite (save system, crew scoping) |

## Project layout

- `src/scripts/` — game logic: engine, economy, procedural generation, saves
- `src/ui/` — rendering: shell, HUD, star map, popups, styles
- `tests/` — Node test runner tests
- `Docs/` — vision and systems blueprint
- `archive/` — older single-file builds and AI Studio notes (not shipped)
