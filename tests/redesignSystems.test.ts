import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getElenarLetter } from '../src/scripts/anchorLife';
import { generateSettlementProfile } from '../src/scripts/settlements';
import { createFreshState } from '../src/scripts/state';
import { getSceneBannerUrl, getSpeakerPortraitUrl, renderPortraitFrame, renderSceneBanner } from '../src/ui/storyVisuals';
import { renderPopupHtml } from '../src/ui/popups';

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

test('Chapter 01 includes Elenar maternal backstory, slum rescue, manifold banter, and optional Mom beat', () => {
  const chapter = JSON.parse(fs.readFileSync(path.resolve('src/story/chapter01.json'), 'utf8'));
  const text = JSON.stringify(chapter).toLowerCase();
  assert.ok(text.includes('lower-stack') || text.includes('alley'), 'Missing slum/alley rescue beat');
  assert.ok(text.includes('raised you'), 'Missing maternal raising beat');
  assert.ok(text.includes('manifold'), 'Missing manifold banter');
  assert.ok(text.includes('thanks, mom'), 'Missing optional Mom choice');
  assert.ok(text.includes('rolls her eyes'), 'Missing teasing eye-roll banter');
});

test('Elenar letters evolve across pre-launch, hesitation, first discovery, and deep-rim progress', () => {
  const state = createFreshState('slot-1', NOW);
  const preLaunch = getElenarLetter(state);
  assert.ok(preLaunch.subject.length > 0 && preLaunch.body.toLowerCase().includes('coffee'));

  state.anchorProgress.story.completed = true;
  state.anchorProgress.story.flags.launched = true;
  state.anchorProgress.story.flags.hesitated = true;
  state.discoveries = [];
  const hesitated = getElenarLetter(state);
  assert.ok(hesitated.subject.toLowerCase().includes('breath'));

  state.anchorProgress.life!.quest = 'complete';
  const mug = getElenarLetter(state);
  assert.ok(mug.body.toLowerCase().includes('mug'));

  state.sector.depth = 2;
  const deep = getElenarLetter(state);
  assert.ok(deep.stamp.includes('Sector 2'));
});

test('Procedural settlement generator is deterministic and returns grounded contacts and market reasons', () => {
  const state = createFreshState('slot-1', NOW);
  const homeNode = state.sector.nodes[0];
  const station = homeNode.system.pois.find((p) => p.kind === 'base' && p.station)!;

  const first = generateSettlementProfile(station, state.sector.seed, homeNode.id);
  const second = generateSettlementProfile(station, state.sector.seed, homeNode.id);
  assert.deepEqual(first, second);
  assert.ok(first.archetypeLabel.length > 0);
  assert.ok(first.motto.length > 0);
  assert.ok(first.marketReason.length > 10);
  assert.equal(first.contacts.length, 2);
  assert.notEqual(first.contacts[0].name, first.contacts[1].name);
});

test('Story visuals map key characters and scenes to real optimized assets in public/art', () => {
  for (const file of [
    'portrait-elenar.jpg',
    'portrait-kael.jpg',
    'portrait-pilot.jpg',
    'bg-space-horizon.jpg',
    'scene-workshop.jpg',
    'scene-launchpad.jpg',
  ]) {
    assert.ok(fs.existsSync(path.resolve('public/art', file)), `Missing public/art/${file}`);
  }
  assert.equal(getSpeakerPortraitUrl('Elenar'), '/art/portrait-elenar.jpg');
  assert.equal(getSpeakerPortraitUrl('Kael'), '/art/portrait-kael.jpg');
  assert.equal(getSpeakerPortraitUrl('Pilot'), '/art/portrait-pilot.jpg');
  assert.equal(getSceneBannerUrl('LaunchPad'), '/art/scene-launchpad.jpg');
  assert.equal(getSceneBannerUrl('ElenarWorkshop'), '/art/scene-workshop.jpg');
  assert.ok(renderPortraitFrame('Elenar').includes('/art/portrait-elenar.jpg'));
  assert.ok(renderPortraitFrame('Iona').includes('portrait-fallback'));
  assert.ok(renderSceneBanner('LaunchPad', 'Chapter 01', 'Elenar').includes('/art/scene-launchpad.jpg'));
});

test('Station popup renders settlement banner, dock contact, market reason, and buyer profit hint', () => {
  const state = createFreshState('slot-1', NOW);
  const homeNode = state.sector.nodes[0];
  const station = homeNode.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const popup = renderPopupHtml(
    state,
    { type: 'systemPoi', nodeId: homeNode.id, poiId: station.id, tradeTab: 'market' },
    'discoveries',
    [],
    1,
    NOW,
  );
  assert.ok(popup?.html.includes('scene-banner'));
  assert.ok(popup?.html.includes('settlement-card'));
  assert.ok(popup?.html.includes('market-reason-banner'));
  assert.ok(popup?.html.includes('profit-hint'));
});
