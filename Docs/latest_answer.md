Starward's repository cleanup and Android hardening verification have been completed on disk in `/app/applet`.

### 1. Final `Docs/` Structure & Updated References
- `Docs/` now contains only:
  - `Docs/latest_prompt.md`
  - `Docs/latest_answer.md`
  - `Docs/OLD/` containing all 19 historical documents (`GOOGLE_AI_STUDIO_FULL_GAME_PROTOTYPE_PROMPT.md`, `Old_STARWARD_VISION_AND_SYSTEMS_BLUEPRINT.md`, `PROTOTYPE_ASSUMPTIONS.md`, `STARWARD_VISION_AND_SYSTEMS_BLUEPRINT(1).md`, `Starward_Experience_Recovery_Plan.md`, `Starward_Stage_1_Implementation_Spec.md`, `here.md`, `phase-a-economy-audit.md`, `phase-b-economic-data-model.md`, `phase-b-existing-to-proposed-mapping.md`, `phase-b-save-migration-plan.md`, `phase-c-implementation-report.md`, `post-playtest-stabilization-report.md`, `recovery 01.md`, `recovery-task-01-flight-and-docking-report.md`, `recovery-task-02-finalization-report.md`, `recovery-task-02-navigation-and-exploration-report.md`, `stage-0-baseline-audit.md`, `stage-1-implementation-report.md`) with zero overwrites or deletions.
- Updated active path references:
  - `src/ui/panels.ts` (`Docs/PROTOTYPE_ASSUMPTIONS.md` → `Docs/OLD/PROTOTYPE_ASSUMPTIONS.md`)
  - `src/scripts/initialPrices.ts` (`Docs/PROTOTYPE_ASSUMPTIONS.md` → `Docs/OLD/PROTOTYPE_ASSUMPTIONS.md`)
  - `README.md` (`Docs/` layout description updated to reference `latest_prompt.md`, `latest_answer.md`, and `Docs/OLD/`)

### 2. Patch Removal & Android Hardening Verification
- **Patch removed:** Confirmed `starward-hardening.patch` does not exist in the repository root (`test ! -e starward-hardening.patch` passed).
- **Android generated files:** `android/.gitignore` excludes `app/src/main/assets/public`, `app/src/main/assets/capacitor.config.json`, `app/src/main/assets/capacitor.plugins.json`, `app/src/main/res/xml/config.xml`, and `capacitor-cordova-android-plugins`; `.github/workflows/android-apk.yml` executes `npx cap sync android` before `./gradlew assembleDebug`.
- **Android hardening confirmed:**
  - `src/main.ts` registers a single `visibilitychange` listener (`intervalsStarted` guard) that calls `shell.persistState()`, `musicSynth.suspend()`, and `fx.pause()` when hidden, and calls `musicSynth.resume()` and `fx.startLoop()` when visible without creating duplicate timers, audio contexts, or `requestAnimationFrame` loops.
  - `src/ui/html.ts` exports `escapeHtml()` and is imported across `hud.ts`, `navMenu.ts`, `panels.ts`, `popups.ts`, and `starMap.ts`.
  - Historical single-file builds and AI Studio handover notes remain moved out of `public/` into `archive/` (`dist/` and synced `android/app/src/main/assets/public/` are **471K**).
  - Zero active references to `FileProvider`, `fileprovider`, `file_paths`, or `<input type="file">` remain in the repository.

### 3. Verification Results
- `npm ci`: **Passed**.
- `npm test`: **84/84 tests passed, 0 failed**.
- `npm run lint` (`tsc --noEmit`): **Passed (0 errors)**.
- `npm run build` (`vite build`): **Passed (33 modules built into `dist/`)**.
- `npx cap sync android`: **Passed (`0.071s`)**.

### 4. Remaining Blockers (Not Executable in Container)
- **Git index cleanup, commit, and push (`ashiuo/Starward` `main`):** `git status` returns `fatal: not a git repository (or any of the parent directories): .git` and this container has no GitHub credentials. Consequently, `git pull`, `git rm --cached` on any previously tracked files under `android/app/src/main/assets/`, committing `chore: finalize repository and Android cleanup`, and pushing to `main` cannot be performed from inside this environment.
- **GitHub Actions APK workflow run:** Java (`JAVA_HOME`) and Android SDK (`ANDROID_HOME`) are not installed locally, and no push could be made from this sandbox, so the live GitHub Actions APK build and artifact link remain pending external sync/push to `main`.
