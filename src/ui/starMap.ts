import { getNodeEconomyHeat } from '../scripts/economy';
import { INITIAL_PRICES } from '../scripts/initialPrices';
import { mulberry32 } from '../scripts/rng';
import { formatDuration, formatNum, passiveCreditsPerSec, shipCruiseSpeedMult } from '../scripts/state';
import type { FleetVessel, GameState, SectorNode, SystemPoi } from '../scripts/types';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

function shipSpriteSvg(kind: 'crew' | 'probe' | 'fleet', fleetColor = '#64f4df'): string {
  if (kind === 'probe') {
    return `
      <ellipse cx="-6" cy="0" rx="5" ry="2" fill="#ffb469" opacity="0.65"/>
      <polygon points="8,0 1,-4.5 -5,-3 -3,0 -5,3 1,4.5" fill="#ffd28e" stroke="#ffffff" stroke-width="0.9"/>
      <line x1="2" y1="-5" x2="2" y2="5" stroke="#64f4df" stroke-width="1"/>
    `;
  }
  if (kind === 'fleet') {
    return `
      <ellipse cx="-7" cy="0" rx="5.5" ry="2.2" fill="${fleetColor}" opacity="0.72"/>
      <polygon points="10,0 0,-4.5 -6,-5.5 -4,0 -6,5.5 0,4.5" fill="${fleetColor}" stroke="#ffffff" stroke-width="1"/>
    `;
  }
  return `
    <ellipse cx="-8" cy="0" rx="6" ry="2.4" fill="#64f4df" opacity="0.72"/>
    <polygon points="11,0 1,-5 -7,-7 -4,0 -7,7 1,5" fill="#64f4df" stroke="#ffffff" stroke-width="1"/>
    <circle cx="2" cy="0" r="2" fill="#071526"/>
  `;
}

function stationShapeSvg(poi: SystemPoi): string {
  const lv = poi.station?.level ?? 1;
  const claimed = Boolean(poi.station?.claimed);
  const strokeCol = claimed ? '#64f4df' : poi.color;
  const wings =
    lv >= 2
      ? `<rect x="${poi.x - 16}" y="${poi.y - 2}" width="7" height="4" rx="1" fill="#5cb8ff" stroke="#ffffff" stroke-width="0.6"/>
         <rect x="${poi.x + 9}" y="${poi.y - 2}" width="7" height="4" rx="1" fill="#5cb8ff" stroke="#ffffff" stroke-width="0.6"/>`
      : '';
  const ring =
    lv >= 3 || claimed
      ? `<circle cx="${poi.x}" cy="${poi.y}" r="14" fill="none" stroke="${claimed ? '#64f4df' : '#9ec5ff'}" stroke-width="1.2" stroke-dasharray="${claimed ? 'none' : '3 2'}"/>`
      : '';
  const crown =
    lv >= 4
      ? `<circle cx="${poi.x}" cy="${poi.y - 12}" r="2.2" fill="#b78cff"/>
         <circle cx="${poi.x}" cy="${poi.y + 12}" r="2.2" fill="#b78cff"/>`
      : '';
  return `
    ${ring}
    ${wings}
    <polygon class="node-core" points="${poi.x},${poi.y - 9} ${poi.x + 8},${poi.y - 4} ${poi.x + 8},${poi.y + 4} ${poi.x},${poi.y + 9} ${poi.x - 8},${poi.y + 4} ${poi.x - 8},${poi.y - 4}" fill="${claimed ? '#12425c' : '#173866'}" stroke="${strokeCol}" stroke-width="2" style="color:${strokeCol}"/>
    <circle cx="${poi.x}" cy="${poi.y}" r="3" fill="${claimed ? '#64f4df' : '#9ec5ff'}"/>
    ${crown}
  `;
}

function asteroidBeltArcSvg(poi: SystemPoi): string {
  const cx = 450;
  const cy = 260;
  const rx = Math.round(poi.orbitRadius * 1.42);
  const ry = Math.round(poi.orbitRadius * 0.84);
  const span = poi.beltSpanDeg || 90;
  const startDeg = poi.angleDeg - span / 2;
  const endDeg = poi.angleDeg + span / 2;
  const startRad = (startDeg * Math.PI) / 180;
  const endRad = (endDeg * Math.PI) / 180;

  const x1 = cx + Math.cos(startRad) * rx;
  const y1 = cy + Math.sin(startRad) * ry;
  const x2 = cx + Math.cos(endRad) * rx;
  const y2 = cy + Math.sin(endRad) * ry;

  const rng = mulberry32(poi.angleDeg * 97 + poi.orbitRadius * 13);
  const shards: string[] = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const deg = startDeg + span * t + (rng() - 0.5) * 4;
    const rad = (deg * Math.PI) / 180;
    const radialOffset = (rng() - 0.5) * 18;
    const sx = cx + Math.cos(rad) * (rx + radialOffset);
    const sy = cy + Math.sin(rad) * (ry + radialOffset * 0.65);
    const sz = 2 + rng() * 3.2;
    const isCrystal = i % 5 === 0;
    const fill = isCrystal ? '#64f4df' : i % 2 === 0 ? '#c68f5c' : '#8d6444';
    const cls = i % 3 === 0 ? 'zoom-detail' : '';
    shards.push(
      `<polygon class="${cls}" points="${(sx - sz).toFixed(1)},${sy.toFixed(1)} ${sx.toFixed(1)},${(sy - sz * 0.85).toFixed(1)} ${(sx + sz * 0.9).toFixed(1)},${(sy + sz * 0.3).toFixed(1)} ${(sx - sz * 0.3).toFixed(1)},${(sy + sz * 0.9).toFixed(1)}" fill="${fill}" stroke="#ffd29e" stroke-width="0.6" opacity="0.88"/>`,
    );
  }

  return `
    <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx} ${ry} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="rgba(255, 180, 105, 0.24)" stroke-width="18" stroke-linecap="round"/>
    <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx} ${ry} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="rgba(255, 208, 145, 0.45)" stroke-width="1.4" stroke-dasharray="4 6"/>
    <g class="node-core" style="color:${poi.color}">
      ${shards.join('')}
      <circle cx="${poi.x}" cy="${poi.y}" r="5.5" fill="#ffb469" stroke="#fff2d9" stroke-width="1.2"/>
    </g>
  `;
}

function renderZoomControls(zoom: number): string {
  return `
    <div class="map-zoom-controls" aria-label="Map zoom controls">
      <button type="button" data-action="zoom-out" title="Zoom Out">−</button>
      <button type="button" data-action="zoom-reset" title="Reset Zoom" data-bind="zoom-level">${zoom.toFixed(1)}×</button>
      <button type="button" data-action="zoom-in" title="Zoom In">+</button>
    </div>
  `;
}

function renderSystemOrbitalMap(
  state: GameState,
  node: SectorNode,
  now: number,
  radarAnimAt: number,
  zoom: number,
  heatOverlay: boolean,
): string {
  const sys = node.system;
  const cx = 450;
  const cy = 260;

  const orbitRadii = [...new Set(sys.pois.filter((p) => p.kind === 'planet' || p.persistent).map((p) => p.orbitRadius))];
  const orbitsSvg = orbitRadii
    .map(
      (r) =>
        `<ellipse class="orbit-ellipse" cx="${cx}" cy="${cy}" rx="${Math.round(r * 1.42)}" ry="${Math.round(r * 0.84)}"/>`,
    )
    .join('');

  const starsSvg = sys.isBinary
    ? `
      <circle class="binary-orbit-ring" cx="${cx}" cy="${cy}" r="24"/>
      <g class="binary-pivot">
        ${sys.stars
          .map((star, idx) => {
            const sx = idx === 0 ? cx - 22 : cx + 22;
            const sy = cy;
            return `
              <circle cx="${sx}" cy="${sy}" r="${star.radius + 11}" fill="${star.color}" opacity="0.18"/>
              <circle cx="${sx}" cy="${sy}" r="${star.radius}" fill="${star.color}" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.2"/>
            `;
          })
          .join('')}
      </g>
      <text class="node-sublabel" x="${cx}" y="${cy + 39}" text-anchor="middle">${escapeHtml(sys.classification)}</text>
    `
    : `
      <circle cx="${cx}" cy="${cy}" r="${sys.stars[0].radius + 18}" fill="${sys.stars[0].color}" opacity="0.15"/>
      <circle cx="${cx}" cy="${cy}" r="${sys.stars[0].radius + 7}" fill="${sys.stars[0].color}" opacity="0.28"/>
      <circle cx="${cx}" cy="${cy}" r="${sys.stars[0].radius}" fill="${sys.stars[0].color}" stroke="#ffffff" stroke-opacity="0.8" stroke-width="1.4"/>
      <text class="node-sublabel" x="${cx}" y="${cy + sys.stars[0].radius + 20}" text-anchor="middle">${escapeHtml(sys.stars[0].name)}</text>
    `;

  const activePois = sys.pois.filter((p) => !p.consumed);

  const poisSvg = activePois
    .map((poi: SystemPoi) => {
      const mission = state.missions.find((m) => m.scope === 'system' && m.nodeId === node.id && m.poiId === poi.id);
      const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1000;
      const onCooldown = poi.persistent && poi.lastHarvestedAt > 0 && now < poi.lastHarvestedAt + cdMs;
      const cdSec = onCooldown ? Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1000) : 0;

      let shapeSvg = '';
      if (poi.kind === 'planet') {
        const ring = poi.hasRings
          ? `<ellipse cx="${poi.x}" cy="${poi.y}" rx="${poi.size + 8}" ry="${Math.max(4, Math.round(poi.size * 0.42))}" fill="none" stroke="${poi.color}" stroke-opacity="0.6" stroke-width="1.4" transform="rotate(-18 ${poi.x} ${poi.y})"/>`
          : '';
        const moons = poi.moons
          ? Array.from({ length: poi.moons }, (_, i) => {
              const ang = i * 2.1 + 0.5;
              const mx = poi.x + Math.cos(ang) * (poi.size + 10);
              const my = poi.y + Math.sin(ang) * (poi.size + 10);
              return `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="2" fill="#dcebff"/>
                      <circle class="zoom-detail" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 10}" fill="none" stroke="rgba(220,235,255,0.22)" stroke-width="0.6" stroke-dasharray="1.5 3"/>`;
            }).join('')
          : '';
        const hubBeacon = poi.hub
          ? `<rect x="${poi.x + poi.size - 1}" y="${poi.y - poi.size - 4}" width="6" height="6" rx="1.2" fill="${poi.hub.outpostSettled ? '#64f4df' : '#ffd166'}" stroke="#061224" stroke-width="0.9"/>`
          : '';
        shapeSvg = `
          ${ring}
          <circle class="node-core" cx="${poi.x}" cy="${poi.y}" r="${poi.size}" fill="${poi.color}" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.2" style="color:${poi.color}"/>
          ${moons}
          ${hubBeacon}
        `;
      } else if (poi.kind === 'base') {
        shapeSvg = stationShapeSvg(poi);
      } else if (poi.kind === 'asteroids') {
        shapeSvg = asteroidBeltArcSvg(poi);
      } else if (poi.kind === 'deposit') {
        shapeSvg = `
          <polygon class="node-core" points="${poi.x},${poi.y - 8} ${poi.x + 7},${poi.y} ${poi.x},${poi.y + 8} ${poi.x - 7},${poi.y}" fill="#ffd166" stroke="#fff7d6" stroke-width="1.2" style="color:#ffd166"/>
        `;
      } else {
        shapeSvg = `
          <circle class="node-anom-ring" cx="${poi.x}" cy="${poi.y}" r="13" style="stroke:#ff7a7a"/>
          <polygon class="node-core" points="${poi.x},${poi.y - 9} ${poi.x + 8},${poi.y + 6} ${poi.x - 8},${poi.y + 6}" fill="#ff7a7a" stroke="#ffffff" stroke-width="1.2" style="color:#ff7a7a"/>
        `;
      }

      // Heat overlay highlights market shortages vs surpluses on Hubs & Stations
      let heatRing = '';
      if (heatOverlay && (poi.hub?.market || poi.station?.market)) {
        const mkt = (poi.hub?.market || poi.station?.market)!;
        const lowCount = mkt.consumes.filter((g) => (mkt.stock[g] ?? 0) <= 2).length;
        const highCount = mkt.produces.filter((g) => (mkt.stock[g] ?? 0) >= 10).length;
        const hCol = lowCount > highCount ? '#ffb469' : highCount > 0 ? '#64f4df' : '#7cc4ff';
        heatRing = `<circle cx="${poi.x}" cy="${poi.y}" r="${poi.size + 15}" fill="none" stroke="${hCol}" stroke-width="2" stroke-dasharray="4 3" opacity="0.9"/>`;
      }

      const sub = mission
        ? `${mission.kind === 'crew' ? 'CREW' : 'PROBE'} ${formatDuration((mission.endTime - now) / 1000)}`
        : poi.kind === 'base' && poi.station
          ? `${poi.station.claimed ? 'OWNED' : 'CLAIMABLE'} Mk.${poi.station.level} · ${poi.station.specialty.toUpperCase()}`
          : poi.kind === 'planet' && poi.hub
            ? `${poi.hub.archetype.toUpperCase()} HUB${poi.hub.outpostSettled ? ' · OUTPOST' : ''}`
            : onCooldown
              ? `RECHARGE ${cdSec}s`
              : poi.subtitle.toUpperCase();

      return `
        <g class="map-node" tabindex="0" role="button" aria-label="${escapeHtml(poi.name)}" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}">
          <circle cx="${poi.x}" cy="${poi.y}" r="${poi.size + 16}" fill="transparent"/>
          ${heatRing}
          ${mission ? `<circle class="node-busy-ring" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 12}"/>` : ''}
          ${shapeSvg}
          <text class="node-label" x="${poi.x}" y="${poi.y + poi.size + 15}" text-anchor="middle">${escapeHtml(poi.name)}</text>
          <text class="node-sublabel" x="${poi.x}" y="${poi.y + poi.size + 25}" text-anchor="middle">${escapeHtml(sub)}</text>
        </g>
      `;
    })
    .join('');

  const sysMissions = state.missions.filter((m) => m.scope === 'system' && m.nodeId === node.id);
  const craftsSvg = sysMissions
    .map((m) => {
      const target = activePois.find((p) => p.id === m.poiId);
      if (!target) return '';
      const span = Math.max(1000, m.endTime - m.startTime);
      const progress = Math.max(0.05, Math.min(0.98, (now - m.startTime) / span));
      const x = cx + (target.x - cx) * progress;
      const y = cy + (target.y - cy) * progress;
      const angle = (Math.atan2(target.y - cy, target.x - cx) * 180) / Math.PI;
      const color = m.kind === 'crew' ? '#64f4df' : '#ffb469';
      return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${cx}" data-ay="${cy}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${shipSpriteSvg(m.kind)}
          </g>
        </g>
      `;
    })
    .join('');

  const radarPulseSvg =
    now - radarAnimAt < 1850 ? `<circle class="map-radar-pulse" cx="${cx}" cy="${cy}" r="14"/>` : '';

  const flightPills = sysMissions
    .map((m) => {
      const rem = Math.max(0, (m.endTime - now) / 1000);
      return `<button type="button" class="flight-pill" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(m.poiId || '')}">
        <span>${escapeHtml(m.label)}</span>
        <b class="num" data-mission-timer="${escapeHtml(m.id)}" data-end="${m.endTime}">${formatDuration(rem)}</b>
      </button>`;
    })
    .join('');

  return `
    <div class="map-overlay-hud">
      <div class="map-overlay-group">
        <button type="button" class="back-sector-btn" data-action="exit-system">← Back to Sector Map</button>
        <div class="map-chip-panel">
          <b>${escapeHtml(node.name)} System</b> · ${escapeHtml(sys.classification)}
        </div>
      </div>
      <div class="map-overlay-group">
        <button type="button" class="heat-toggle-btn ${heatOverlay ? 'active' : ''}" data-action="toggle-heat">
          ${heatOverlay ? 'Market Heat: On' : 'Market Heat: Off'}
        </button>
        <button type="button" class="ship-telemetry-chip" data-action="open-popup" data-popup="ship">
          Ship T${state.ship.hullTier} · ${Math.round(state.ship.hullHp)} HP · x${shipCruiseSpeedMult(state)}
        </button>
      </div>
    </div>

    <svg class="map-svg" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet" aria-label="Star System Orbital Map">
      <defs>
        <radialGradient id="sys-glow" cx="50%" cy="50%" r="54%">
          <stop offset="0%" stop-color="${sys.stars[0].color}" stop-opacity="0.18"/>
          <stop offset="65%" stop-color="${state.sector.nebulaTint}" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#030713" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="520" fill="url(#sys-glow)"/>
      ${orbitsSvg}
      ${starsSvg}
      ${radarPulseSvg}
      ${poisSvg}
      ${craftsSvg}
    </svg>

    ${renderZoomControls(zoom)}
    ${flightPills ? `<div class="map-flights-bar">${flightPills}</div>` : ''}
  `;
}

export function renderStarMap(
  state: GameState,
  activeSystemNodeId: number | null,
  now = Date.now(),
  radarAnimAt = 0,
  zoom = 1,
  heatOverlay = false,
): string {
  if (activeSystemNodeId !== null) {
    const sysNode = state.sector.nodes.find((n) => n.id === activeSystemNodeId);
    if (sysNode?.system) {
      return renderSystemOrbitalMap(state, sysNode, now, radarAnimAt, zoom, heatOverlay);
    }
  }

  const { sector, missions } = state;
  const anchor = sector.nodes[0];
  const revealedCount = sector.nodes.filter((n) => n.revealed).length;
  const chartedCount = sector.nodes.filter((n) => n.charted).length;
  const unresolvedAnomalies = sector.nodes.filter((n) => n.charted && n.anomaly && !n.anomaly.resolved).length;

  const gridLines =
    [130, 260, 390].map((y) => `<line class="map-grid-line" x1="40" y1="${y}" x2="860" y2="${y}"/>`).join('') +
    [225, 450, 675].map((x) => `<line class="map-grid-line" x1="${x}" y1="36" x2="${x}" y2="484"/>`).join('');

  const edgesSvg = sector.edges
    .map((e) => {
      const a = sector.nodes[e.from];
      const b = sector.nodes[e.to];
      if (!a || !b) return '';
      const bothKnown = a.revealed && b.revealed;
      const oneKnown = a.revealed || b.revealed;
      if (!oneKnown) return '';
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 14;
      return `<path class="map-edge ${bothKnown ? '' : 'hidden-edge'}" d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}"/>`;
    })
    .join('');

  const nodesSvg = sector.nodes
    .map((node: SectorNode) => {
      const mission = missions.find((m) => m.scope === 'sector' && m.nodeId === node.id);
      const isAnchor = node.id === 0;
      const hasAnomaly = node.charted && node.anomaly && !node.anomaly.resolved;

      const touchesRevealed = sector.edges.some(
        (e) =>
          (e.from === node.id && sector.nodes[e.to]?.revealed) ||
          (e.to === node.id && sector.nodes[e.from]?.revealed),
      );
      if (!node.revealed && !touchesRevealed) return '';

      if (!node.revealed) {
        return `
          <g class="map-node shrouded" tabindex="0" role="button" aria-label="Unscanned Signal" data-action="inspect-node" data-node="${node.id}">
            <circle cx="${node.x}" cy="${node.y}" r="18" fill="transparent"/>
            <circle class="node-ring" cx="${node.x}" cy="${node.y}" r="14"/>
            <circle class="node-core" cx="${node.x}" cy="${node.y}" r="6" fill="#6b88b5" style="color:#6b88b5"/>
            <text class="node-label" x="${node.x}" y="${node.y + 24}" text-anchor="middle">???</text>
          </g>
        `;
      }

      const ringSvg = node.hasRings
        ? `<ellipse cx="${node.x}" cy="${node.y}" rx="${node.size + 9}" ry="${Math.max(4, Math.round(node.size * 0.42))}" fill="none" stroke="${node.color}" stroke-opacity="0.58" stroke-width="1.5" transform="rotate(-18 ${node.x} ${node.y})"/>`
        : '';

      const binaryBadge = node.system?.isBinary
        ? `<circle cx="${node.x - node.size - 5}" cy="${node.y - node.size + 1}" r="3" fill="#ffd984" stroke="#ffffff" stroke-width="0.6"/>`
        : '';

      const heat = heatOverlay ? getNodeEconomyHeat(node) : null;
      const heatRingSvg = heat
        ? `<circle cx="${node.x}" cy="${node.y}" r="${node.size + 17}" fill="none" stroke="${heat.status === 'shortage' ? '#ffb469' : heat.status === 'surplus' ? '#64f4df' : '#7cc4ff'}" stroke-width="2" stroke-dasharray="4 3"/>`
        : '';

      const statusLabel = heat
        ? heat.hotSummary
        : isAnchor
          ? 'HOME ANCHOR'
          : mission
            ? `${mission.kind === 'crew' ? 'CREW' : 'PROBE'} ${formatDuration((mission.endTime - now) / 1000)}`
            : hasAnomaly
              ? 'ANOMALY READY'
              : node.charted
                ? `CHARTED · x${node.rewardMult}`
                : `${node.biome.toUpperCase()}`;

      // Flagship moored indicator at Anchor
      const flagshipDocked = isAnchor
        ? `<g transform="translate(${node.x + 17},${node.y - 14}) rotate(-24)">${shipSpriteSvg('crew')}</g>`
        : '';

      return `
        <g class="map-node" tabindex="0" role="button" aria-label="${escapeHtml(node.name)}" data-action="inspect-node" data-node="${node.id}">
          <circle cx="${node.x}" cy="${node.y}" r="${node.size + 16}" fill="transparent"/>
          <circle class="node-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 10}"/>
          ${heatRingSvg}
          ${mission ? `<circle class="node-busy-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 14}"/>` : ''}
          ${hasAnomaly ? `<circle class="node-anom-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 15}"/>` : ''}
          ${ringSvg}
          <circle class="node-core" cx="${node.x}" cy="${node.y}" r="${node.size}" fill="${node.color}" stroke="${node.charted ? '#ffffff' : 'rgba(255,255,255,0.45)'}" stroke-width="${node.charted ? 1.8 : 1}" style="color:${node.color}"/>
          ${binaryBadge}
          ${flagshipDocked}
          <text class="node-label" x="${node.x}" y="${node.y + node.size + 17}" text-anchor="middle">${escapeHtml(node.name)}</text>
          <text class="node-sublabel" x="${node.x}" y="${node.y + node.size + 28}" text-anchor="middle">${escapeHtml(statusLabel)}</text>
        </g>
      `;
    })
    .join('');

  const sectorMissions = missions.filter((m) => m.scope === 'sector');
  const craftsSvg = sectorMissions
    .map((m) => {
      const target = sector.nodes.find((n) => n.id === m.nodeId);
      if (!target || !anchor) return '';
      const span = Math.max(1000, m.endTime - m.startTime);
      const progress = Math.max(0.04, Math.min(0.98, (now - m.startTime) / span));
      const x = anchor.x + (target.x - anchor.x) * progress;
      const y = anchor.y + (target.y - anchor.y) * progress;
      const angle = (Math.atan2(target.y - anchor.y, target.x - anchor.x) * 180) / Math.PI;
      const color = m.kind === 'crew' ? '#64f4df' : '#ffb469';
      return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${anchor.x}" data-ay="${anchor.y}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${anchor.x}" y1="${anchor.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${shipSpriteSvg(m.kind)}
          </g>
        </g>
      `;
    })
    .join('');

  // Deployed Autonomous Fleet Ships flying corridors
  const fleetSvg = state.fleet
    .filter((f: FleetVessel) => f.active)
    .map((f: FleetVessel) => {
      const a = sector.nodes.find((n) => n.id === f.fromNodeId) || anchor;
      const b = sector.nodes.find((n) => n.id === f.toNodeId) || anchor;
      if (!a || !b) return '';
      const span = Math.max(1000, f.cycleEnd - f.cycleStart);
      const progress = Math.max(0.06, Math.min(0.96, (now - f.cycleStart) / span));
      const x = a.x + (b.x - a.x) * progress;
      const y = a.y + (b.y - a.y) * progress;
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const col = f.order === 'bounty' ? '#ff7a7a' : f.order === 'explore' ? '#7cc4ff' : '#64f4df';
      return `
        <g class="live-craft fleet-craft" data-mission-id="${escapeHtml(f.id)}" data-ax="${a.x}" data-ay="${a.y}" data-tx="${b.x}" data-ty="${b.y}" data-start="${f.cycleStart}" data-end="${f.cycleEnd}">
          <line class="craft-trail" x1="${a.x}" y1="${a.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-opacity="0.5"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${shipSpriteSvg('fleet', col)}
          </g>
        </g>
      `;
    })
    .join('');

  const radarPulseSvg =
    now - radarAnimAt < 1850 ? `<circle class="map-radar-pulse" cx="${anchor.x}" cy="${anchor.y}" r="12"/>` : '';

  const flightPills = [
    ...sectorMissions.map((m) => {
      const rem = Math.max(0, (m.endTime - now) / 1000);
      return `<button type="button" class="flight-pill" data-action="inspect-node" data-node="${m.nodeId}">
        <span>${escapeHtml(m.label)}</span>
        <b class="num" data-mission-timer="${escapeHtml(m.id)}" data-end="${m.endTime}">${formatDuration(rem)}</b>
      </button>`;
    }),
    ...state.fleet.slice(0, 2).map((f) => {
      const rem = f.active ? Math.max(0, (f.cycleEnd - now) / 1000) : 0;
      return `<button type="button" class="flight-pill" style="border-color:rgba(100,244,223,0.45)" data-action="open-popup" data-popup="fleet">
        <span>${escapeHtml(f.name)} [${f.order}]</span>
        <b class="num" ${f.active ? `data-mission-timer="${escapeHtml(f.id)}" data-end="${f.cycleEnd}"` : ''}>${f.active ? formatDuration(rem) : 'DOCKED'}</b>
      </button>`;
    }),
  ].join('');

  const hullTierNames = ['Corvette', 'Frigate', 'Cruiser'];

  return `
    <div class="map-overlay-hud">
      <div class="map-overlay-group">
        <div class="map-chip-panel">
          <b>${escapeHtml(sector.name)}</b> · Revealed <span class="num">${revealedCount}/${sector.nodes.length}</span> · Charted <span class="num">${chartedCount}/${sector.nodes.length}</span>
        </div>
        ${
          unresolvedAnomalies > 0
            ? `<div class="map-chip-panel" style="border-color:rgba(100,244,223,0.55);color:#9efcf0">${unresolvedAnomalies} Anomaly</div>`
            : ''
        }
      </div>
      <div class="map-overlay-group">
        <button type="button" class="heat-toggle-btn ${heatOverlay ? 'active' : ''}" data-action="toggle-heat">
          ${heatOverlay ? 'Heat Overlay: Shortage (Amber) / Surplus (Teal)' : 'Economy Heat'}
        </button>
        <button type="button" class="ship-telemetry-chip" data-action="open-popup" data-popup="ship">
          ✦ ${hullTierNames[state.ship.hullTier - 1] || 'Vessel'} · Speed x${shipCruiseSpeedMult(state)} · +${formatNum(passiveCreditsPerSec(state))}/s
        </button>
      </div>
    </div>

    <svg class="map-svg" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet" aria-label="Procedural Star Sector Map">
      <defs>
        <radialGradient id="nebula-bg" cx="50%" cy="48%" r="58%">
          <stop offset="0%" stop-color="${sector.nebulaTint}" stop-opacity="0.18"/>
          <stop offset="70%" stop-color="#071329" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#030713" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="520" fill="url(#nebula-bg)"/>
      ${gridLines}
      <circle cx="${anchor.x}" cy="${anchor.y}" r="145" fill="none" stroke="rgba(100,170,235,0.09)" stroke-dasharray="3 7"/>
      <circle cx="${anchor.x}" cy="${anchor.y}" r="255" fill="none" stroke="rgba(100,170,235,0.07)" stroke-dasharray="3 7"/>
      ${edgesSvg}
      ${radarPulseSvg}
      ${nodesSvg}
      ${craftsSvg}
      ${fleetSvg}
    </svg>

    ${renderZoomControls(zoom)}
    ${flightPills ? `<div class="map-flights-bar">${flightPills}</div>` : ''}
  `;
}
