# STARWARD — ANDROID APK BUILD PIPELINE

## Objective

Prepare the existing Starward project for Android installation and automated APK builds through GitHub Actions.

Repository: `ashiuo/Starward`  
Target branch: `main`  
Current source baseline: `9497b9017bd7f853f12bf66883a3fb6c3e900312`

This is a packaging and build-infrastructure task. Do not implement gameplay features, redesign interfaces, refactor game systems, or change the save architecture.

## 1. Preserve the existing application

Starward is an existing TypeScript + Vite + DOM/SVG game.

- Keep the current application architecture.
- Do not migrate to React or another framework.
- Preserve the existing IndexedDB save implementation.
- Preserve the existing game initialization and simulation.
- Do not modify gameplay mechanics.
- Do not remove or rename existing files unnecessarily.

The Android application must package the actual production build of Starward, not a placeholder screen or a separate prototype.

## 2. Add Capacitor

Use the stable Capacitor 8.7.1 packages, pinned consistently:

- `@capacitor/core`
- `@capacitor/android`
- `@capacitor/cli`

Add the runtime packages to dependencies and the CLI to development dependencies.

Update `package.json` version to `0.1.0`.

Generate and commit the updated `package-lock.json`. Do not leave package.json and package-lock.json inconsistent.

Create `capacitor.config.ts` with:

- App name: `Starward`
- App ID: `com.ashiuo.starward`
- Web directory: `dist`
- Appropriate Android configuration.
- No remote development server URL.

The APK must run its bundled application locally.

## 3. Generate the Android project

Use the official Capacitor Android platform:

`npx cap add android`

Generate the native Android project and commit its required source files into the repository.

Do not commit build outputs, caches, local SDK paths, signing credentials, or generated temporary files.

Configure:

- Application name: Starward.
- Package ID: `com.ashiuo.starward`.
- Default orientation: landscape.
- Android back-button behavior must not accidentally destroy or reset game saves.
- Preserve the existing orientation handling in the game.
- Keep the app's content correctly fitted to the device viewport.

Do not force fullscreen or hide system bars unless this can be implemented without breaking the existing viewport and safe-area behavior.

Use a sensible Android minimum SDK supported by Capacitor 8.

## 4. Preserve save behavior

The application must retain IndexedDB persistence inside Android WebView.

Verify that:

- Save slots initialize correctly.
- Creating a save works.
- Saving and reloading works.
- Switching save slots remains isolated.
- Restarting the application does not erase saved data.

Important: Android WebView storage is separate from browser storage. Do not claim that existing browser saves automatically transfer to Android.

Do not introduce a new save schema or migration merely for APK packaging.

## 5. Configure Android versioning

Set the initial application version to `0.1.0`.

Configure Android versionCode to increase automatically with each GitHub Actions build, using the workflow run number.

The build must also set a readable versionName containing the application version and build number.

This is important because subsequent APKs must be installable as updates over earlier test APKs, rather than requiring a fresh installation every time.

Keep the application ID unchanged between builds.

## 6. Create GitHub Actions workflow

Create:

`.github/workflows/android-apk.yml`

Trigger on:

- Push to `main`.
- Manual `workflow_dispatch`.

The workflow must:

1. Check out the repository.
2. Set up Node.js 24.
3. Set up Java 21.
4. Configure the Android SDK.
5. Install npm dependencies reproducibly using `npm ci`.
6. Run `npm test`.
7. Run `npm run lint`.
8. Run `npm run build`.
9. Run `npx cap sync android`.
10. Build the debug APK using Gradle.
11. Upload the APK as a downloadable GitHub Actions artifact.

Use maintained GitHub Actions versions.

Install the Android SDK platform/build tools required by the generated Capacitor project. Do not assume an arbitrary SDK version without checking the project's Gradle configuration.

Build command should produce:

`android/app/build/outputs/apk/debug/app-debug.apk`

Upload the resulting APK with an artifact name such as:

`Starward-Android-0.1.0`

Retain the artifact for a reasonable period, such as 14 days.

The workflow must fail if tests, type checking, web build, Capacitor synchronization, or Android compilation fail.

## 7. Documentation

Update README.md with a concise Android section explaining:

- Capacitor packaging.
- How to build locally.
- Where GitHub Actions publishes the APK.
- How to download and install the debug APK.
- The fact that Android and browser save storage are separate.

## 8. Verification and delivery

Before committing:

- Verify the npm lockfile is synchronized.
- Run the existing tests.
- Run TypeScript checking.
- Run the Vite production build.
- Verify the Android project configuration.
- Verify the GitHub Actions YAML.
- Build the Android debug APK if the environment supports the Android SDK.

Commit all required changes to `main` in one coherent commit:

`build(android): add Capacitor Android APK pipeline`

After pushing:

- Confirm the GitHub Actions workflow actually starts.
- Inspect the workflow result.
- If it fails, diagnose and fix the actual error.
- Do not claim an APK exists until the Android build succeeds and the artifact is uploaded.

## Strict exclusions

Do not change game mechanics, economy, exploration, procedural generation, UI behavior, IndexedDB schema, or save compatibility.

Do not implement Phase C as part of this task.

Do not introduce Firebase, cloud saves, authentication, analytics, advertising, or unnecessary plugins.

The final result must be the existing Starward game packaged as a landscape Android application, with a repeatable GitHub Actions APK build.
