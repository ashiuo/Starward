import { getPlanetaryProfile } from '../scripts/planetaryScience';
import type { SectorNode, SystemPoi } from '../scripts/types';
import { escapeHtml } from './html';

export function renderPlanetaryScience(node: SectorNode, poi: SystemPoi, sectorSeed: number): string {
  if (!poi.explored && !poi.probeSurveyed) return '';
  const profile = getPlanetaryProfile(sectorSeed, node, poi);
  if (!profile) return '';
  return `<section class="science-profile">
    <div class="science-profile-heading"><span>Environmental profile</span><b>${escapeHtml(profile.classification)}</b></div>
    <details>
      <summary>Survey measurements</summary>
      <dl>
        <div><dt>Atmosphere</dt><dd>${escapeHtml(profile.atmosphere)}</dd></div>
        <div><dt>Reference gravity</dt><dd>${profile.surfaceGravityG.toFixed(2)} g</dd></div>
        <div><dt>Reference temperature</dt><dd>${profile.temperatureK} K</dd></div>
      </dl>
    </details>
    ${poi.probeSurveyed
      ? `<div class="science-feature"><span>Notable finding</span><b>${escapeHtml(profile.feature.name)}</b><p>${escapeHtml(profile.feature.description)}</p><small>${escapeHtml(profile.feature.measurement)}</small></div>`
      : '<p class="science-hint">A probe can identify a notable scientific feature.</p>'}
  </section>`;
}
