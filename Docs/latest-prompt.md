# STARWARD — APPLY AND VERIFY ANDROID HARDENING PATCH

Repository: `ashiuo/Starward`  
Target branch: `main`  
Patch file: `starward-hardening.patch` (repository root)

## OBJECTIVE

Apply the exact Android hardening and cleanup patch prepared by Claude.

This is a controlled maintenance task. It is NOT a gameplay development task, architecture rewrite, or opportunity to redesign existing systems.

GitHub `main` is the authoritative source of truth.

## PHASE 1 — SYNCHRONIZE AND INSPECT

Before modifying anything:

1. Synchronize your workspace with the latest `origin/main`.
2. Verify the current branch and commit SHA.
3. Confirm that `starward-hardening.patch` exists in the repository root.
4. Read the patch completely.
5. Inspect the current Git working tree.
6. Identify the patch's expected base revision.
7. Compare that revision with the current repository history.

Do not overwrite uncommitted user work.

If the patch is incompatible with the current source, STOP and report the exact conflict. Do not force-apply it or silently modify its contents.

## PHASE 2 — VALIDATE THE PATCH

Run:

`git apply --check starward-hardening.patch`

Only proceed if the patch applies cleanly.

Apply the patch using:

`git apply starward-hardening.patch`

Do not rewrite Claude's implementation or substitute your own implementation.

Inspect every changed file and report any unexpected changes.

## PHASE 3 — VERIFY THE IMPLEMENTATION

### A. Android background lifecycle

Verify that:

- The application detects when it enters the background.
- An immediate save is triggered when the document becomes hidden.
- Music playback is suspended.
- Background animation is paused.
- Music and animation resume appropriately when the application becomes visible again.
- Repeated background/foreground transitions do not create duplicate audio contexts, animation loops, or event listeners.
- Existing save behavior remains compatible.

Check both the browser visibility lifecycle and the Android/Capacitor lifecycle integration where applicable.

### B. Production bundle cleanup

Verify that:

- Historical builds and AI prompt notes are moved into `archive/`.
- Archived content is not included in the production application bundle.
- Actual gameplay assets and source files remain intact.
- No required runtime resource was accidentally moved or removed.

Compare production bundle sizes before and after if the previous build output is available.

### C. Android generated files

Verify that:

- Generated Capacitor web assets are not unnecessarily tracked in Git.
- `.gitignore` correctly excludes generated files.
- The Android workflow runs `npx cap sync android` before Gradle compilation.
- The Android project can be regenerated from the committed source.
- No required Android configuration was accidentally removed.

### D. Android FileProvider

Search the entire repository for references to the removed FileProvider.

Check Android manifests, native source, plugins, application code, and workflows.

If any active functionality depends on it, STOP and report the dependency rather than removing functionality.

Save export/import is planned for a future task, so do not introduce an alternative file-sharing implementation now.

### E. Shared HTML escaping utility

Verify that the consolidated `escapeHtml()` implementation preserves the behavior of the previous implementations.

Check all call sites and ensure no unsafe HTML insertion was introduced.

## PHASE 4 — REGRESSION TESTS

Run the complete verification sequence:

1. `npm ci`
2. All automated tests.
3. TypeScript type checking.
4. Production Vite build.
5. `npx cap sync android`.
6. Android debug APK build using the repository's existing workflow configuration.

Do not claim a test passed unless you actually ran it and observed its successful result.

Check that the APK is generated successfully.

Do not change application versioning, package identity, signing configuration, or gameplay logic unless the patch specifically requires it.

## PHASE 5 — SAVE AND GAMEPLAY PROTECTION

This patch must not:

- Change the game universe generation algorithm.
- Change system or sector discovery.
- Modify save schemas or IndexedDB database versions.
- Change procedural generation seeds.
- Modify game economy, missions, navigation, crew, cargo, markets, or exploration.
- Delete or reset existing save slots.
- Introduce new starting resources or Credits.
- Change the landscape orientation.

The existing bug where new systems appear after saving and reloading is still OPEN. Do not attempt an unrelated fix during this task.

## PHASE 6 — COMMIT AND PUSH

If all patch application and verification steps succeed:

1. Review the final Git diff.
2. Confirm that no unrelated files or gameplay changes are included.
3. Remove the uploaded patch file from the committed application repository after successful application, unless there is a specific reason to retain it.
4. Commit the implementation to `main` with:

`Android hardening and cleanup`

5. Push the commit to GitHub.

Do not commit if any critical verification fails.

## FINAL REPORT

Provide:

- Previous and new commit SHA.
- Complete list of changed files.
- Confirmation that the patch was applied without modification.
- Test results, including actual counts.
- TypeScript check result.
- Production build result.
- Capacitor synchronization result.
- Android APK build result.
- FileProvider dependency check.
- Any unresolved warnings or issues.

Clearly distinguish verified results from checks that could not be performed.

Do not start save export/import development or any other new feature.

**The objective is to safely integrate Claude's patch and establish a verified Android build baseline.**
