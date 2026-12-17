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
- `Docs/` — `latest_prompt.md`, `latest_answer.md`, and archived docs in `Docs/OLD/`
- `android/` — Capacitor 8 native Android project (`com.ashiuo.starward`)
- `archive/` — older single-file builds and AI Studio notes (not shipped)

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

