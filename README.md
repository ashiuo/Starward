# STARWARD

An exploration and storytelling space simulation. Begin as a young pilot raised around Anchor's spaceport by Elenar, a mechanic who helped you build your own ship. Explore a living universe that continues beyond the player's actions.

## Design direction

The current development handoff lives in [Docs/design.md](Docs/design.md). It covers the running game, code map, integration rules and verification. Creative references remain in [DESIGN](DESIGN/README.md).

Anchor is integrated into the game. The standalone preview remains available for inspecting the district art and generation.

## Playing

- Open the Helios Anchor system, select **Helios Anchor I**, and fly to it. Once in approach range, choose **Visit Home**.
- Walk with WASD, arrow keys, or a click/tap on the ground. Cross district edges to travel between districts, or use the district buttons. Click buildings and people, or press E nearby.
- Find Elenar, accept the workshop check, inspect the assembly bench, and report back. Home customization and the Survey Kit are available through the home interface.
- To mine, buy a **Surface Mining Rig** at a commercial market and keep it in flagship cargo. Fly to a landable planet, land, scan the terrain, and walk to a surveyed ore deposit. Choose **Deploy mining rig**.
- A tier 1 rig produces 0.1 units per 60 real seconds at 1× speed. Tiers 2–4 produce 0.2, 0.4 and 0.8 units respectively. Upgrades consume one Ship Components and a number of Precision Alloys equal to the current tier. Collect output at the site into available ship cargo space.
- Deploy one purchased rig per surveyed deposit. Settled outposts automatically receive local output, with overflow buffered in each rig's 40-unit storage.
- Mining continues during simulation and offline catch-up until storage fills or the deposit is exhausted. Recovering a rig discards its upgrades and fractional progress.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3012 for the game. Open http://localhost:3012/anchor/preview.html for the Anchor preview.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run generate:anchor` | Regenerate the district preview and art |
| `node tools/generate-anchor.mjs 12345` | Generate a district with a specific seed |
| `npm run build` | Build the game into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Type-check the TypeScript source |
| `npm test` | Run the test suite |

## Project layout

- `src/scripts/` - simulation, game state, generation and saves
- `src/ui/` - map, HUD, panels and interface
- `DESIGN/` - current story, world, art and implementation handoff
- `public/anchor/` - standalone district preview and assets
- `tools/` - Anchor preview generators
- `tests/` - automated tests
- `android/` - Capacitor Android project
- `archive/` - older single-file builds, excluded from the app

## Android APK Packaging (Capacitor)

Starward is packaged for Android using Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli` pinned to `8.7.1`) in `capacitor.config.ts` (`com.ashiuo.starward`). The Android app wraps the production Vite bundle (`dist/`) directly in Android WebView, locked to landscape by default while keeping Starward's viewport, safe-area, back-navigation, and IndexedDB save systems intact.

### Local Android Build

Prerequisites: Node.js 24, Java 21, and Android SDK (`platforms;android-36`, `build-tools;36.0.0`).

```bash
npm ci
npm test
npm run lint
npm run build
npx cap sync android
npm run verify:android-assets
cd android && ./gradlew assembleDebug
```

The generated debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

### GitHub Actions APK Builds

Every push to `main` or `getting-things-done` (and manual runs via `workflow_dispatch`) triggers `.github/workflows/android-apk.yml`. The workflow runs tests, checks TypeScript, builds the web bundle, syncs Capacitor, verifies packaged assets and runs `./gradlew assembleDebug`. It uploads the APK as the **`Starward-Android-0.1.0`** workflow artifact (retained for 14 days). Android web assets are generated during the build and are excluded from Git.

To download and install on Android:

1. Open the repository's **Actions** tab on GitHub and select the latest **Android Debug APK** workflow run.
2. Download the **Starward-Android-0.1.0** artifact ZIP and extract `app-debug.apk` on your device.
3. Open `app-debug.apk` on Android and allow installation from that source when prompted.

Each CI build increments `versionCode` using the GitHub Actions run number (`versionName` format `0.1.0+<run_number>`) and reuses the cached CI debug keystore so newer CI APKs can install directly as updates over older CI test APKs. (Note: a locally built debug APK uses your machine's local debug key and cannot update over a CI-built APK without uninstalling first.)

### Save Storage on Android vs Browser

Saves remain stored locally in IndexedDB inside Android WebView (`https://localhost`). Android WebView storage is completely isolated from desktop/mobile browser storage—existing browser saves do not transfer automatically to the Android APK, and uninstalling the APK clears its local WebView data.

