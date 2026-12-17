# STARWARD — FINAL REPOSITORY CLEANUP AND ANDROID HARDENING COMPLETION

Repository: `ashiuo/Starward`  
Branch: `main`  
Authoritative source: GitHub `main`

This is an execution task. Do not merely inspect, describe, or propose changes. Perform the requested changes, verify them, commit them, and push them to GitHub.

Do not stop after writing a report.

## 1. Synchronize first

- Pull the latest `origin/main`.
- Confirm the current branch is `main`.
- Inspect the working tree.
- Preserve all existing gameplay and Android hardening changes.
- Do not overwrite unrelated user work.

## 2. Clean the Docs directory

The repository currently uses `Docs/` with a capital D.

I want the following final structure:

`Docs/`
- `latest_prompt.md`
- `latest_answer.md`
- `OLD/` — every other existing document and subdirectory previously inside `Docs/`.

### Required actions

1. Create `Docs/OLD/` if it does not exist.
2. Move every other file and directory currently inside `Docs/` into `Docs/OLD/`.
3. Preserve original filenames and relative directory structure wherever possible.
4. Do not overwrite files if a name collision exists. Resolve collisions safely while preserving both files.
5. Keep exactly these two files directly inside `Docs/`:
   - `latest_prompt.md`
   - `latest_answer.md`
6. Update any active references to documents that have moved, where necessary.
7. Do not delete historical documentation. Archive it.

Do not rename `Docs/` to `docs/`.

## 3. Remove the applied patch

The patch has already been applied.

- Delete `starward-hardening.patch` from the repository root.
- Confirm it is no longer tracked or present in the final repository.
- Do not revert its implementation.

## 4. Remove generated Android assets from Git tracking

The generated Capacitor assets are still tracked despite being listed in `android/.gitignore`.

Correct this properly.

Specifically:

- Remove generated web assets from Git's index using `git rm --cached` where appropriate.
- Preserve the actual generated files in the working environment if required for the build.
- Ensure `android/.gitignore` continues to exclude:
  - `android/app/src/main/assets/public/`
  - `android/app/src/main/assets/capacitor.config.json`
  - Other generated Capacitor configuration files.
- Do not remove Android source code, manifests, Gradle configuration, resources, or application assets that are not generated.
- Confirm that `npx cap sync android` regenerates the necessary files successfully.
- Confirm that a subsequent `git status` does not show regenerated web assets as untracked files.

The Android build workflow must always execute Capacitor synchronization before Gradle compilation.

## 5. Verify Android hardening

Preserve and verify the implementation already introduced by `starward-hardening.patch`.

Confirm:

- Backgrounding the app triggers an immediate save.
- Music playback is suspended while the app is in the background.
- Music resumes appropriately when the app becomes active again.
- Background animation pauses and resumes without duplicate animation loops.
- No duplicate event listeners or audio contexts are created.
- The shared HTML escaping utility is used by all intended call sites.
- Historical builds and AI Studio handover notes are outside the production `public/` bundle.
- The removed FileProvider has no remaining active references.

Do not redesign these implementations unless a concrete regression is discovered.

## 6. Preserve gameplay and saves

This is repository maintenance, not gameplay development.

Absolutely do not:

- Modify procedural universe generation.
- Change system discovery or exploration.
- Modify save schemas or IndexedDB versions.
- Reset, migrate destructively, or delete save slots.
- Modify economy, navigation, crew, cargo, missions, stations, or markets.
- Change landscape orientation.
- Change application ID or Android package identity.
- Change Android signing configuration.
- Introduce new gameplay features.

The bug where new systems appear after saving and reloading remains unresolved. Do not attempt to fix it in this task.

## 7. Run actual verification

Execute:

1. `npm ci`
2. `npm test`
3. `npm run lint`
4. `npm run build`
5. `npx cap sync android`
6. `git status`
7. Verify the final contents of `Docs/`.
8. Verify the patch file is gone.
9. Verify generated Android assets are no longer tracked.
10. Build the Android debug APK through the existing GitHub Actions workflow.

Do not report success for commands that were not executed.

## 8. Commit and push

After all checks succeed:

- Review the complete Git diff.
- Confirm no gameplay or save-system changes slipped in.
- Commit all intended changes to `main` with:

`chore: finalize repository and Android cleanup`

- Push to GitHub.

If a check fails, investigate and fix the concrete issue. Do not silently skip it or claim completion.

## 9. Final report

Report:

- New commit SHA.
- Exact final `Docs/` directory structure.
- Confirmation that the patch file is gone.
- Confirmation that generated Android assets are no longer tracked.
- Android hardening verification results.
- Actual test count and results.
- TypeScript check result.
- Production build result.
- Capacitor synchronization result.
- Android APK workflow result and artifact link.
- Any remaining blockers.

**Completion means the changes are committed and pushed to GitHub, not merely applied in the AI Studio workspace.**
