import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import capacitorConfig from '../capacitor.config';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readText(relPath: string): string {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

test('package.json and package-lock.json pin Capacitor 8.7.1 at version 0.1.0', () => {
  const pkg = JSON.parse(readText('package.json')) as {
    version: string;
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const lock = JSON.parse(readText('package-lock.json')) as {
    version: string;
    packages: Record<string, { version?: string }>;
  };

  assert.equal(pkg.version, '0.1.0');
  assert.equal(lock.version, '0.1.0');

  assert.equal(pkg.dependencies['@capacitor/core'], '8.7.1');
  assert.equal(pkg.dependencies['@capacitor/android'], '8.7.1');
  assert.equal(pkg.devDependencies['@capacitor/cli'], '8.7.1');

  assert.equal(lock.packages['']?.version, '0.1.0');
  assert.equal(lock.packages['node_modules/@capacitor/core']?.version, '8.7.1');
  assert.equal(lock.packages['node_modules/@capacitor/android']?.version, '8.7.1');
  assert.equal(lock.packages['node_modules/@capacitor/cli']?.version, '8.7.1');
});

test('package-lock.json stays complete and synced for clean GitHub Actions npm ci installs', () => {
  const pkg = JSON.parse(readText('package.json')) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const lock = JSON.parse(readText('package-lock.json')) as {
    lockfileVersion: number;
    packages: Record<
      string,
      {
        resolved?: string;
        integrity?: string;
        link?: boolean;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      }
    >;
  };

  assert.equal(lock.lockfileVersion, 3);
  assert.deepEqual(lock.packages['']?.dependencies, pkg.dependencies);
  assert.deepEqual(lock.packages['']?.devDependencies, pkg.devDependencies);

  const entries = Object.entries(lock.packages).filter(([key, meta]) => key !== '' && !meta.link);
  assert.ok(entries.length >= 100, `Expected full lockfile tree, found only ${entries.length} entries`);

  const incomplete = entries.filter(([, meta]) => !meta.resolved?.startsWith('https://') || !meta.integrity?.startsWith('sha'));
  assert.deepEqual(
    incomplete.map(([key]) => key),
    [],
    'package-lock.json has entries missing resolved URLs or integrity hashes (breaks npm ci on CI)',
  );
});

test('capacitor.config.ts bundles local dist assets for com.ashiuo.starward without a remote server URL', () => {
  assert.equal(capacitorConfig.appId, 'com.ashiuo.starward');
  assert.equal(capacitorConfig.appName, 'Starward');
  assert.equal(capacitorConfig.webDir, 'dist');
  assert.equal(capacitorConfig.server?.url, undefined);
  assert.equal(capacitorConfig.server?.androidScheme, 'https');
  assert.equal(capacitorConfig.server?.hostname, 'localhost');
  assert.equal(capacitorConfig.android?.zoomEnabled, false);
});

test('Android native project enforces Starward identity, landscape orientation, dynamic versioning, and safe back handling', () => {
  const manifest = readText('android/app/src/main/AndroidManifest.xml');
  const strings = readText('android/app/src/main/res/values/strings.xml');
  const gradle = readText('android/app/build.gradle');
  const variables = readText('android/variables.gradle');
  const mainActivity = readText('android/app/src/main/java/com/ashiuo/starward/MainActivity.java');
  const androidGitignore = readText('android/.gitignore');

  assert.match(manifest, /android:screenOrientation="sensorLandscape"/);
  assert.match(strings, /<string name="app_name">Starward<\/string>/);
  assert.match(strings, /<string name="package_name">com\.ashiuo\.starward<\/string>/);

  assert.match(gradle, /applicationId\s+"com\.ashiuo\.starward"/);
  assert.match(gradle, /GITHUB_RUN_NUMBER/);
  assert.match(gradle, /versionCode\s+appVersionCode/);
  assert.match(gradle, /versionName\s+appVersionName/);
  assert.match(variables, /minSdkVersion\s*=\s*24/);
  assert.match(variables, /compileSdkVersion\s*=\s*36/);

  assert.match(mainActivity, /OnBackPressedCallback/);
  assert.match(mainActivity, /canGoBack\(\)/);
  assert.match(mainActivity, /goBack\(\)/);
  assert.match(mainActivity, /moveTaskToBack\(true\)/);

  assert.match(androidGitignore, /\*\.apk/);
  assert.match(androidGitignore, /local\.properties/);
  assert.match(androidGitignore, /app\/src\/main\/assets\/public/);
});

test('GitHub Actions Android APK workflow matches build, SDK, and artifact requirements', () => {
  const workflow = readText('.github/workflows/android-apk.yml');

  assert.match(workflow, /branches:\s*\n\s*-\s*main/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /node-version:\s*'24'/);
  assert.match(workflow, /java-version:\s*'21'/);
  assert.match(workflow, /android-actions\/setup-android@v3/);
  assert.match(workflow, /packages:\s*platform-tools\s*\r?\n/);
  assert.doesNotMatch(workflow, /packages:[^\n]*(?:^|[\s'"])tools(?:[\s'"]|$)/);
  assert.match(workflow, /platforms;android-36/);
  assert.match(workflow, /build-tools;36\.0\.0/);
  assert.match(workflow, /run:\s*npm ci/);
  assert.match(workflow, /run:\s*npm test/);
  assert.match(workflow, /run:\s*npm run lint/);
  assert.match(workflow, /run:\s*npm run build/);
  assert.match(workflow, /run:\s*npx cap sync android/);
  assert.match(workflow, /\.\/gradlew assembleDebug/);
  assert.match(workflow, /name:\s*Starward-Android-0\.1\.0/);
  assert.match(workflow, /path:\s*android\/app\/build\/outputs\/apk\/debug\/app-debug\.apk/);
  assert.match(workflow, /retention-days:\s*14/);
});
