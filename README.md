# STARWARD

An exploration and storytelling space simulation. Begin as a young pilot raised around Anchor's spaceport by Elenar, a mechanic who helped you build your own ship. Explore a living universe that continues beyond the player's actions.

## Design direction

The current handoff lives in [DESIGN](DESIGN/README.md). Start with the story, world and art direction documents, then read the implementation handoff before making changes.

The Anchor district grid is a standalone prototype. Navigate its nine blocks with the arrow controls or district map. Homes, walking, terminals, traffic and daylight are available in the preview. Integration with the main game and save system is still planned.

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
cd android && ./gradlew assembleDebug
```

The generated debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

### GitHub Actions APK Builds

Every push to `main` (and manual runs via `workflow_dispatch`) triggers `.github/workflows/android-apk.yml`, which runs tests, TypeScript checks, `vite build`, `npx cap sync android`, and `./gradlew assembleDebug`, then uploads the APK as the **`Starward-Android-0.1.0`** workflow artifact (retained for 14 days).

To download and install on Android:

1. Open the repository's **Actions** tab on GitHub and select the latest **Android Debug APK** workflow run.
2. Download the **Starward-Android-0.1.0** artifact ZIP and extract `app-debug.apk` on your device.
3. Open `app-debug.apk` on Android and allow installation from that source when prompted.

Each CI build increments `versionCode` using the GitHub Actions run number (`versionName` format `0.1.0+<run_number>`) and reuses the cached CI debug keystore so newer CI APKs can install directly as updates over older CI test APKs. (Note: a locally built debug APK uses your machine's local debug key and cannot update over a CI-built APK without uninstalling first.)

### Save Storage on Android vs Browser

Saves remain stored locally in IndexedDB inside Android WebView (`https://localhost`). Android WebView storage is completely isolated from desktop/mobile browser storage—existing browser saves do not transfer automatically to the Android APK, and uninstalling the APK clears its local WebView data.

