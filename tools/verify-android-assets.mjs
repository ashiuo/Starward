import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('android/app/src/main/assets');
const web = resolve(root, 'public');
const districts = ['canopy', 'north', 'northfreight', 'lantern', 'center', 'foundry', 'oldhab', 'south', 'cargo'];
const art = ['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial',
  'hangar', 'canopy', 'frond', 'pod', 'matureCanopy', 'streetLamp', 'pilot', 'courier'];
const required = [
  resolve(root, 'capacitor.config.json'), resolve(root, 'capacitor.plugins.json'),
  resolve(web, 'index.html'), resolve(web, 'cordova.js'), resolve(web, 'cordova_plugins.js'),
  resolve(web, 'anchor/kenney-city.png'),
  ...districts.map(id => resolve(web, `anchor/districts/${id}.json`)),
  ...art.map(id => resolve(web, `anchor/art/${id}.svg`)),
];
const missing = required.filter(path => !existsSync(path));
if (missing.length) {
  console.error('Missing Android assets after Capacitor sync:\n' + missing.join('\n'));
  process.exit(1);
}
const html = readFileSync(resolve(web, 'index.html'), 'utf8');
const bundles = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1]);
if (!bundles.some(path => path.endsWith('.js')) || !bundles.some(path => path.endsWith('.css'))) {
  console.error('The packaged index is missing its production JavaScript or CSS bundle.');
  process.exit(1);
}
for (const path of bundles) {
  if (!existsSync(resolve(web, '.' + path))) {
    console.error(`Missing packaged bundle: ${path}`);
    process.exit(1);
  }
}
console.log(`Verified ${required.length} Android assets and ${bundles.length} production bundles.`);
