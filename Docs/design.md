# STARWARD development handoff

## Start here

Continue the existing game in this repository. Do not scaffold a replacement, import the old archive over the app, or rebuild features that already work. The user wants an explorable space RPG with a playable home, planetary exploration and practical mining. Desktop and Android are both first-class targets.

The last verified work at the time of this handoff was commit `65080e2` on `getting-things-done`, pushed to `ashiuo/Starward`. Check the actual branch, latest commit and working tree before editing. This document is a snapshot, and source and tests take precedence when they disagree.

Read [README](../README.md) for setup and APK instructions. Read [DESIGN/README](../DESIGN/README.md), [story](../DESIGN/story.md), [art direction](../DESIGN/art-direction.md) and [Chapter 01](../DESIGN/chapter-01.md) for creative context. Some older material in `DESIGN/implementation.md` describes the standalone prototype before integration. The main app now contains Anchor exploration and persistent progress.

## Player experience

- Start in the Helios Anchor system, approach Helios Anchor I and select **Visit Home**. Walk with WASD, arrows or click/tap. Cross district boundaries or use district buttons. Interact with buildings and NPCs. Elenar is the pilot's mechanic and parental mentor.
- The home experience includes a locker, customization, NPC relationships, discoveries and a workshop quest. The chapter script also drives a branching preview. Return to orbit through the launch flow.
- Fly to a landable planet, approach it, land and scan. Walk to a surveyed deposit. Buy a Surface Mining Rig at a commercial market and carry it in flagship cargo. Select **Deploy mining rig** at the deposit.
- Multiple deposits on one planet can each have one rig. Every deployment consumes one physical rig. At each rig, pause/resume, upgrade, collect into ship cargo or recover it. Recovery requires an empty buffer and loses upgrades and partial progress.
- Tier 1 produces 0.1 units per 60 real seconds at 1x. Tiers 2–4 produce 0.2, 0.4 and 0.8. An upgrade uses one Ship Components and Precision Alloys equal to the current tier. Fractional progress accumulates until a whole unit is produced. Deposits have finite quantities and deplete.
- Settling an eligible outpost routes local rig output into its storage automatically. Each rig buffers up to 40 units when outpost storage is unavailable or full. Buffered output transfers on later simulation ticks when room opens. Outpost cargo modules expand storage. Without a settled outpost, collect buffered ore into the ship at the rig.
- Surface movement uses a scrolling camera, click-to-walk and a translucent touch stick on coarse-pointer devices. The surface is larger than the visible viewport. Position and deployed rigs persist through saves.

## Code map

| Area | Start with |
| --- | --- |
| Game state and saves | `src/scripts/types.ts`, `state.ts` (create, dehydrate, hydrate), `storage.ts` (IndexedDB and volatile fallback) |
| Gameplay actions and clock | `src/scripts/engine.ts`, `calendar.ts`, `initialPrices.ts` |
| Planet generation and scans | `procedural.ts`, `planetaryScience.ts`, `orbits.ts` |
| Surface mining | `surfaceMining.ts` validates deployment and management, `surfaceRigSim.ts` advances production, `industry.ts` calls it during sector ticks |
| Storage and economy | `goods.ts`, `logistics.ts`, `economy.ts`, `activities.ts` |
| Anchor story and life | `anchor.ts`, `anchorLife.ts`, `src/story/chapter01.json`, `tools/anchor-story-engine.mjs` |
| Surface movement and rendering | `surfaceWorld.ts`, `src/ui/planetSurface.ts` |
| Anchor rendering | `src/ui/anchorDistrict.ts`, `public/anchor/districts/`, `tools/anchor-*.mjs` |
| UI integration | `src/ui/shell.ts` handles input and scenes, `popups.ts`, `panels.ts`, `hud.ts`, `starMap.ts`, `styles.css` |
| UI scope | `src/ui/explorationFocus.ts` currently enables exploration focus; some older industry controls are hidden while their simulation and save data remain |
| Android | `capacitor.config.ts`, `android/`, `.github/workflows/android-apk.yml`, `tools/verify-android-assets.mjs` |

## Integration rules

1. Follow existing actions and authoritative state. UI buttons must call validated game actions. Check location, approach range, cargo reservations and storage capacity before mutating inventory. Never grant free goods on repeat interaction.
2. Keep simulation separate from rendering. Production runs through `advanceSectorIndustry`, including catch-up paths. Respect pause, speed and the offline cap. Avoid frame-dependent production and random values that change after reload.
3. Preserve old saves. Changes to persistent state need types, compact serialization, hydration with defaults and validation, plus round-trip tests. The original `surfaceRig` slot remains readable and `surfaceRigs` holds additional rigs. Use `getSurfaceRigs` to access both. Rig management accepts a deposit ID.
4. Keep stable IDs for deposits, POIs, districts and story flags. Procedural content should be seeded and reproducible. Surface sites use world coordinates; camera coordinates are only for rendering and input conversion.
5. Maintain touch and keyboard support, readable labels and low-cost rendering. Clean up animation frames and listeners when leaving a scene. Test Android landscape and back navigation.
6. Work incrementally. Inspect existing tests and behavior first. Do not delete older simulation systems just because exploration focus hides their UI. Avoid committing generated `dist/`, `node_modules/` or Capacitor web assets.

## Run and verify

Use Node.js 24 and npm. From the repository root run

```bash
npm ci
npm run dev
```

Open http://localhost:3012. The standalone preview is at http://localhost:3012/anchor/preview.html. The preview has separate state from the game. Regenerate its assets with `npm run generate:anchor` only when changing the generator or its art.

Before handing off code run

```bash
npm test
npm run lint
npm run build
```

For Android, install Java 21 and Android SDK platform 36 and build tools 36. Then run

```bash
npx cap sync android
npm run verify:android-assets
cd android
./gradlew assembleDebug
```

On Windows use `./gradlew.bat assembleDebug`. The debug APK is under `android/app/build/outputs/apk/debug/`. Pushes to `main` or `getting-things-done` trigger the Android Debug APK workflow. Check the run and download the `Starward-Android-0.1.0` artifact after success. Browser and Android WebView saves use separate IndexedDB stores. Uninstalling the APK clears its local data.

## Playtest checklist

- Start a fresh slot, visit home, walk across districts, enter and exit a building, interact with Elenar, save and reload inside a district, and launch to orbit.
- Fly to a planet, land, pan by walking beyond the starting view, test WASD and touch controls, scan and deploy rigs at two different deposits. Check separate controls, rate, storage and upgrades.
- Settle an eligible outpost. Verify ore enters its inventory, full storage buffers output in each rig, and freeing space drains the buffers. Pause simulation, change speed, reload and verify there is no duplicate production.
- Test depleted deposits, missing rigs, reserved cargo, full ship storage and recovery with buffered ore. Check older saves with a single rig.
- Run the automated suite, check a real Android landscape viewport and inspect the APK workflow after a push.

## Suggested next work

The owner has asked for more planetary variety and a convincing playable exploration loop. Prioritize distinct terrain and site presentation across planet types, then improve the outpost interface with clear storage totals and mining status. Consider richer building interiors, quests and environmental activity in small playable increments. Validate each addition against the home → exploration → launch → planet → return loop.

Current surface terrain is procedural and the available sites are limited by generated deposits. The game supports one rig per deposit and requires a purchased rig for each. Outpost storage is shared by local rigs. Full world-scale settlement simulation, bespoke interiors for every building and a finished narrative campaign remain future work. Confirm major story decisions with the owner before treating draft names or dialogue as canon.

## Collaboration

Keep changes on the existing branch unless the owner requests another. Inspect `git status` before editing and preserve unrelated work. Commit and push when requested, then verify the remote result and report any failed checks accurately. Explain where to find new actions in the game. Update this handoff when behavior or architecture changes.
