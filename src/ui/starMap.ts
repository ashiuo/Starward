import { escapeHtml } from './html';
import { flightTrailStart } from './flightVisuals';
import { getFactionTrafficRoutes, getTrafficPosition } from '../scripts/factionTraffic';
import { getSystemPositions } from '../scripts/orbits';
import { INITIAL_PRICES } from '../scripts/initialPrices';
import { calculateDistanceLy } from '../scripts/procedural';
import { mulberry32 } from '../scripts/rng';
import {
  formatDuration,
  getDistanceToPoi,
  getFlagshipLocalPosition,
  getFlagshipSectorPosition,
  getPoiApproachRangePx,
  getPoiDockingRangePx,
  getWarpDriveSpecs,
  isDockedAt,
  isHeliosAnchorStation,
  isWithinApproachRange,
  isWithinDockingRange,
  validateSystemCoordinates,
} from '../scripts/state';
import type { ContextSelection, FleetVessel, GameState, SectorNode, SystemPoi } from '../scripts/types';

import {
  renderBlackHoleSvg,
  renderPlanetSvg,
  renderShipSilhouetteSvg,
  renderStarSvg,
  renderStationSvg,
  shadeColor,
} from './artTheme';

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
  const count = 24;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const deg = startDeg + span * t + (rng() - 0.5) * 4;
    const rad = (deg * Math.PI) / 180;
    const radialOffset = (rng() - 0.5) * 20;
    const sx = cx + Math.cos(rad) * (rx + radialOffset);
    const sy = cy + Math.sin(rad) * (ry + radialOffset * 0.65);
    const sz = 1.8 + rng() * 3.4;
    const isCrystal = i % 5 === 0;
    const fill = isCrystal ? '#64f4df' : i % 3 === 0 ? '#a87d56' : i % 2 === 0 ? '#7d624c' : '#574842';
    const cls = i % 4 === 0 ? 'zoom-detail' : '';
    shards.push(
      `<polygon class="${cls}" points="${(sx - sz).toFixed(1)},${sy.toFixed(1)} ${sx.toFixed(1)},${(sy - sz * 0.85).toFixed(1)} ${(sx + sz * 0.92).toFixed(1)},${(sy + sz * 0.25).toFixed(1)} ${(sx - sz * 0.22).toFixed(1)},${(sy + sz * 0.9).toFixed(1)}" fill="${fill}" stroke="${isCrystal ? '#cffff6' : shadeColor(fill, 0.35)}" stroke-width="0.55" opacity="0.9"/>`,
    );
  }

  return `
    <path pointer-events="none" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx} ${ry} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="rgba(218, 162, 104, 0.14)" stroke-width="24" stroke-linecap="round"/>
    <path pointer-events="none" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rx} ${ry} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="rgba(255, 208, 145, 0.34)" stroke-width="1.2" stroke-dasharray="3 7"/>
    <g class="node-core" style="color:${poi.color}">
      ${shards.join('')}
      <polygon points="${poi.x},${poi.y - 6.5} ${poi.x + 6},${poi.y - 1.5} ${poi.x + 4},${poi.y + 5.5} ${poi.x - 4.5},${poi.y + 4.5} ${poi.x - 6},${poi.y - 2}" fill="#c69156" stroke="#fff0d0" stroke-width="1"/>
      <polygon points="${poi.x - 1},${poi.y - 4.5} ${poi.x + 3.5},${poi.y - 1} ${poi.x},${poi.y + 1.5}" fill="#f5d29c" opacity="0.72"/>
    </g>
  `;
}

function renderCentralConfigSvg(node: SectorNode, cx: number, cy: number): string {
  const sys = node.system;
  if (sys.centralConfig === 'black_hole') {
    return renderBlackHoleSvg(cx, cy, sys.classification);
  }
  const count = sys.centralConfig === 'ternary' ? 3 : sys.isBinary ? 2 : 1;
  const stars: Array<{ name: string; color: string; radius: number }> = sys.stars.slice(0, count);
  if (!stars.length) stars.push({ name: node.name, color: node.color, radius: 21 });
  const positions = stars.length === 3 ? [[-20, -8], [18, -10], [4, 20]] : stars.length === 2 ? [[-22, 0], [22, 0]] : [[0, 0]];
  const bodies = stars.map((star, i) =>
    renderStarSvg(`system-star-${node.id}-${i}`, cx + positions[i][0], cy + positions[i][1], star.color, star.radius),
  ).join('');
  return `<g pointer-events="none">${bodies}
    <text class="node-sublabel" x="${cx}" y="${cy + (stars.length > 1 ? 55 : stars[0].radius + 23)}" text-anchor="middle">${escapeHtml(stars.length > 1 ? sys.classification : stars[0].name)}</text>
  </g>`;
}

function renderSystemMap(
  state: GameState,
  node: SectorNode,
  now: number,
  selection: ContextSelection,
): string {
  const sys = node.system;
  const cx = 450;
  const cy = 260;

  const starsSvg = renderCentralConfigSvg(node, cx, cy);
  const activePois = getSystemPositions(node, state.calendar.simTimeMs).filter((p) => !p.consumed);
  // Render planets/bases before moons so moons always win pointer hits near parent planets
  const orderedPois = [
    ...activePois.filter((p) => p.kind !== 'moon'),
    ...activePois.filter((p) => p.kind === 'moon'),
  ];

  const flagshipHere = state.currentNodeId === node.id && !state.shipTravel;
  const shipLocal = getFlagshipLocalPosition(state);
  const dockedAnyHere = flagshipHere && isDockedAt(state, node.id);

  const poisSvg = orderedPois
    .map((poi: SystemPoi) => {
      const mission = state.missions.find((m) => m.scope === 'system' && m.nodeId === node.id && m.poiId === poi.id);
      const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1000;
      const onCooldown = poi.persistent && poi.lastHarvestedAt > 0 && now < poi.lastHarvestedAt + cdMs;
      const cdSec = onCooldown ? Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1000) : 0;
      const isSelected = selection?.kind === 'poi' && selection.nodeId === node.id && selection.poiId === poi.id;
      const isDockedHere = flagshipHere && isDockedAt(state, node.id, poi.id);
      const isFlightTarget = flagshipHere && state.localFlight?.nodeId === node.id && state.localFlight.targetPoiId === poi.id;

      let shapeSvg = '';
      if (poi.kind === 'moon') {
        const parent = poi.parentPlanetId ? activePois.find((p) => p.id === poi.parentPlanetId) : undefined;
        const tether = parent
          ? `<line pointer-events="none" x1="${parent.x}" y1="${parent.y}" x2="${poi.x}" y2="${poi.y}" stroke="rgba(200,224,255,0.26)" stroke-width="0.9" stroke-dasharray="2 2"/>`
          : '';
        shapeSvg = `
          ${tether}
          ${renderPlanetSvg(poi, node.id)}
        `;
      } else if (poi.kind === 'planet') {
        const hubKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
        const hubBeacon =
          poi.hub && (hubKnown || poi.hub.outpostSettled)
            ? `<g pointer-events="none">
                 <rect x="${poi.x + poi.size - 1}" y="${poi.y - poi.size - 5}" width="7" height="7" rx="1.4" fill="${poi.hub.outpostSettled ? '#64f4df' : '#f2c166'}" stroke="#061224" stroke-width="0.9"/>
                 <circle cx="${poi.x + poi.size + 2.5}" cy="${poi.y - poi.size - 1.5}" r="1.4" fill="#061224"/>
               </g>`
            : '';
        shapeSvg = `
          ${renderPlanetSvg(poi, node.id)}
          ${hubBeacon}
        `;
      } else if (poi.kind === 'base') {
        shapeSvg = renderStationSvg(poi);
      } else if (poi.kind === 'asteroids') {
        shapeSvg = asteroidBeltArcSvg(poi);
      } else if (poi.kind === 'deposit') {
        shapeSvg = `
          <g class="node-core" style="color:#f5c56b">
            <circle cx="${poi.x}" cy="${poi.y}" r="11" fill="rgba(245,197,107,0.12)" pointer-events="none"/>
            <polygon points="${poi.x},${poi.y - 8.5} ${poi.x + 7},${poi.y} ${poi.x},${poi.y + 8.5} ${poi.x - 7},${poi.y}" fill="#e6a94e" stroke="#fff4d1" stroke-width="1.1"/>
            <polygon points="${poi.x},${poi.y - 5.5} ${poi.x + 3.2},${poi.y} ${poi.x},${poi.y + 2} ${poi.x - 3.2},${poi.y}" fill="#fff1bf" opacity="0.72"/>
          </g>
        `;
      } else {
        shapeSvg = `
          <circle class="node-anom-ring" cx="${poi.x}" cy="${poi.y}" r="14" style="stroke:#ff7a7a"/>
          <polygon class="node-core" points="${poi.x},${poi.y - 9.5} ${poi.x + 8.5},${poi.y + 6.5} ${poi.x - 8.5},${poi.y + 6.5}" fill="#b33949" stroke="#ffb8c0" stroke-width="1.2" style="color:#ff7a7a"/>
          <polygon points="${poi.x},${poi.y - 4.5} ${poi.x + 2.8},${poi.y + 2.8} ${poi.x - 2.8},${poi.y + 2.8}" fill="#ffe1e4"/>
        `;
      }

      const rangeRingRadius = poi.kind === 'base' ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
      const approachRingSvg =
        isSelected && flagshipHere
          ? `<circle class="poi-approach-ring" cx="${poi.x}" cy="${poi.y}" r="${rangeRingRadius}"/>`
          : '';
      const dockedRingSvg = isDockedHere
        ? `<circle class="poi-docked-ring" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 13}"/>`
        : '';

      const sub = isDockedHere
        ? `DOCKED · Mk.${poi.station?.level ?? 1}`
        : isFlightTarget
          ? 'APPROACHING'
          : mission
            ? `${mission.kind === 'crew' ? 'CREW' : 'PROBE'} ${formatDuration((mission.endTime - now) / 1000)}`
            : poi.kind === 'moon'
              ? poi.explored ? 'MOON · SURVEYED' : 'MOON'
              : poi.kind === 'base' && poi.station
                ? `${poi.station.claimed ? 'OWNED' : isHeliosAnchorStation(state.sector.depth, node.id, poi.id) ? 'LEAGUE' : 'NEUTRAL'} Mk.${poi.station.level}`
                : poi.kind === 'planet' && poi.hub
                  ? poi.commercialFacilityDiscovered
                    ? `${poi.hub.archetype.toUpperCase()}${poi.hub.outpostSettled ? ' · OUTPOST' : ''}`
                    : poi.hub.outpostSettled
                      ? 'OUTPOST'
                      : poi.explored
                        ? 'SURVEYED'
                        : 'UNSURVEYED'
                  : onCooldown
                    ? `RECHARGE ${cdSec}s`
                    : poi.subtitle.toUpperCase();

      const labelY = poi.kind === 'moon' ? poi.y - poi.size - 6 : poi.y + poi.size + 14;
      const subY = poi.kind === 'moon' ? poi.y - poi.size + 2 : poi.y + poi.size + 24;

      const hitRadius =
        poi.kind === 'moon'
          ? 11
          : poi.kind === 'asteroids'
            ? Math.max(15, poi.size + 8)
            : Math.max(13, poi.size + 5);

      return `
        <g class="map-node orbiting-poi ${isSelected ? 'selected' : ''}" data-orbit-x="${poi.x}" data-orbit-y="${poi.y}" tabindex="0" role="button" aria-label="${escapeHtml(poi.name)}" data-action="select-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}">
          <circle class="poi-hit-target" cx="${poi.x}" cy="${poi.y}" r="${hitRadius}" fill="transparent"/>
          ${approachRingSvg}
          ${dockedRingSvg}
          ${isSelected ? `<circle pointer-events="none" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 9}" fill="none" stroke="#64f4df" stroke-width="1.8"/>` : ''}
          ${mission ? `<circle class="node-busy-ring" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 12}"/>` : ''}
          ${shapeSvg}
          <text class="node-label" x="${poi.x}" y="${labelY}" text-anchor="middle">${escapeHtml(poi.name)}</text>
          ${poi.kind !== 'moon' || poi.explored || isFlightTarget ? `<text class="node-sublabel" x="${poi.x}" y="${subY}" text-anchor="middle">${escapeHtml(sub)}</text>` : ''}
        </g>
      `;
    })
    .join('');

  let navVectorLocalSvg = '';
  if (flagshipHere && selection?.kind === 'poi' && selection.nodeId === node.id) {
    const selPoi = activePois.find((p) => p.id === selection.poiId);
    if (
      selPoi &&
      !isDockedAt(state, node.id, selPoi.id) &&
      (!isWithinApproachRange(state, node.id, selPoi.id) ||
        (selPoi.kind === 'base' && !isWithinDockingRange(state, node.id, selPoi.id))) &&
      state.localFlight?.targetPoiId !== selPoi.id
    ) {
      const distPx = Math.round(getDistanceToPoi(state, node.id, selPoi.id) ?? 0);
      const lx = Math.round((shipLocal.x + selPoi.x) / 2);
      const ly = Math.round((shipLocal.y + selPoi.y) / 2 - 8);
      navVectorLocalSvg = `
        <line class="nav-vector-local" x1="${shipLocal.x.toFixed(1)}" y1="${shipLocal.y.toFixed(1)}" x2="${selPoi.x.toFixed(1)}" y2="${selPoi.y.toFixed(1)}" stroke="#64f4df" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.82"/>
        <rect x="${lx - 22}" y="${ly - 9}" width="44" height="15" rx="4" fill="#061224" stroke="#64f4df" stroke-width="0.9"/>
        <text class="node-sublabel num" x="${lx}" y="${ly + 1}" text-anchor="middle" style="fill:#64f4df">${distPx}u</text>
      `;
    }
  } else if (selection?.kind === 'empty' && (selection.nodeId === undefined || selection.nodeId === node.id)) {
    const coordOk = validateSystemCoordinates(selection.worldX, selection.worldY).valid;
    const retCol = coordOk ? '#64f4df' : '#ffb469';
    const distPx = flagshipHere ? Math.round(Math.hypot(selection.worldX - shipLocal.x, selection.worldY - shipLocal.y)) : 0;
    const lx = Math.round((shipLocal.x + selection.worldX) / 2);
    const ly = Math.round((shipLocal.y + selection.worldY) / 2 - 8);
    navVectorLocalSvg = `
      <g class="coord-target-reticle" data-coord-reticle="true" aria-hidden="true">
        ${
          flagshipHere && coordOk
            ? `<line class="nav-vector-local" x1="${shipLocal.x.toFixed(1)}" y1="${shipLocal.y.toFixed(1)}" x2="${selection.worldX.toFixed(1)}" y2="${selection.worldY.toFixed(1)}" stroke="${retCol}" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.86"/>
               <rect x="${lx - 22}" y="${ly - 9}" width="44" height="15" rx="4" fill="#061224" stroke="${retCol}" stroke-width="0.9"/>
               <text class="node-sublabel num" x="${lx}" y="${ly + 1}" text-anchor="middle" style="fill:${retCol}">${distPx}u</text>`
            : ''
        }
        <circle cx="${selection.worldX.toFixed(1)}" cy="${selection.worldY.toFixed(1)}" r="10" fill="none" stroke="${retCol}" stroke-width="1.4" stroke-dasharray="3 2"/>
        <line x1="${(selection.worldX - 14).toFixed(1)}" y1="${selection.worldY.toFixed(1)}" x2="${(selection.worldX + 14).toFixed(1)}" y2="${selection.worldY.toFixed(1)}" stroke="${retCol}" stroke-width="1"/>
        <line x1="${selection.worldX.toFixed(1)}" y1="${(selection.worldY - 14).toFixed(1)}" x2="${selection.worldX.toFixed(1)}" y2="${(selection.worldY + 14).toFixed(1)}" stroke="${retCol}" stroke-width="1"/>
        <text class="node-sublabel num" x="${selection.worldX.toFixed(1)}" y="${(selection.worldY + 22).toFixed(1)}" text-anchor="middle" style="fill:${retCol}">${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}</text>
      </g>
    `;
  }

  const lf = flagshipHere && state.localFlight?.nodeId === node.id ? state.localFlight : null;
  const localTrailStart = lf ? flightTrailStart({ x: lf.fromX, y: lf.fromY }, shipLocal) : null;
  const localFlightSvg = lf
    ? `<g class="local-flight-group" aria-hidden="true">
         <line class="local-flight-vector" x1="${lf.fromX.toFixed(1)}" y1="${lf.fromY.toFixed(1)}" x2="${lf.toX.toFixed(1)}" y2="${lf.toY.toFixed(1)}" stroke="rgba(100,244,223,0.35)" stroke-width="1.4" stroke-dasharray="4 4"/>
         <line class="craft-trail local-flight-trail" data-origin-x="${lf.fromX}" data-origin-y="${lf.fromY}" x1="${localTrailStart!.x.toFixed(1)}" y1="${localTrailStart!.y.toFixed(1)}" x2="${shipLocal.x.toFixed(1)}" y2="${shipLocal.y.toFixed(1)}" stroke="#64f4df" stroke-opacity="0.78"/>
         ${
           lf.targetPoiId === null
             ? `<circle cx="${lf.toX.toFixed(1)}" cy="${lf.toY.toFixed(1)}" r="7" fill="none" stroke="#64f4df" stroke-width="1.3" stroke-dasharray="3 2"/>
                <circle cx="${lf.toX.toFixed(1)}" cy="${lf.toY.toFixed(1)}" r="2.2" fill="#64f4df"/>`
             : ''
         }
       </g>`
    : '';

  const sysMissions = state.missions.filter((m) => m.scope === 'system' && m.nodeId === node.id);
  const craftsSvg = sysMissions
    .map((m) => {
      const target = activePois.find((p) => p.id === m.poiId);
      if (!target) return '';
      const ax = typeof m.originX === 'number' && Number.isFinite(m.originX) ? m.originX : flagshipHere ? shipLocal.x : cx;
      const ay = typeof m.originY === 'number' && Number.isFinite(m.originY) ? m.originY : flagshipHere ? shipLocal.y : cy;
      const span = Math.max(1000, m.endTime - m.startTime);
      const progress = Math.max(0.05, Math.min(0.98, (now - m.startTime) / span));
      const x = ax + (target.x - ax) * progress;
      const y = ay + (target.y - ay) * progress;
      const angle = (Math.atan2(target.y - ay, target.x - ax) * 180) / Math.PI;
      const color = m.kind === 'crew' ? '#64f4df' : '#ffb469';
      const trailStart = flightTrailStart({ x: ax, y: ay }, { x, y }, 20);
      return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${ax}" data-ay="${ay}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg(m.kind)}
          </g>
        </g>
      `;
    })
    .join('');

  const isFlagshipSelected = selection?.kind === 'flagship';
  const factionTrafficSvg = getFactionTrafficRoutes(node, state.calendar.simTimeMs).map(route => {
    const pos = getTrafficPosition(route, state, now);
    const color = route.faction === 'league' ? '#55dcca' : '#9ec5ff';
    const factionName = route.faction === 'league' ? 'Frontier Trade League' : 'Aethel Science Guild';
    return `<g class="faction-traffic" data-traffic-id="${route.id}" data-node="${node.id}"
      data-action="open-popup" data-popup="factions" data-faction="${route.faction}" data-push-back="true"
      tabindex="0" role="button" aria-label="${factionName} ${route.role}">
      <title>${factionName} · ${route.role} · ${escapeHtml(route.originLabel)} → ${escapeHtml(route.destinationLabel)}</title>
      <g transform="translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)}) rotate(${pos.angle.toFixed(1)})">
        <circle r="14" fill="transparent"/>
        <circle r="10" fill="${color}" fill-opacity="0.08" stroke="${color}" stroke-opacity="0.48" stroke-width="0.9" stroke-dasharray="3 2"/>
        ${renderShipSilhouetteSvg(route.faction)}
      </g>
    </g>`;
  }).join('');
  const flagshipSysSvg = flagshipHere
    ? `<g class="flagship-sprite map-node ${isFlagshipSelected ? 'selected' : ''}" tabindex="0" role="button" data-action="select-flagship" data-flagship="system" data-x="${shipLocal.x.toFixed(1)}" data-y="${shipLocal.y.toFixed(1)}" data-heading="${shipLocal.headingDeg.toFixed(1)}" data-in-transit="${shipLocal.inFlight ? 'true' : 'false'}" data-docked="${dockedAnyHere ? 'true' : 'false'}" transform="translate(${shipLocal.x.toFixed(1)},${shipLocal.y.toFixed(1)}) rotate(${shipLocal.headingDeg.toFixed(1)})" aria-label="Flagship">
         <circle cx="0" cy="0" r="18" fill="transparent"/>
         <circle cx="0" cy="0" r="${isFlagshipSelected ? 17 : shipLocal.inFlight ? 15.5 : 13.5}" fill="rgba(100,244,223,0.1)" stroke="rgba(100,244,223,${isFlagshipSelected ? '0.95' : dockedAnyHere ? '0.88' : shipLocal.inFlight ? '0.74' : '0.42'})" stroke-width="${isFlagshipSelected ? '1.8' : '1'}" stroke-dasharray="${isFlagshipSelected || dockedAnyHere ? 'none' : '2 2'}"/>
         ${renderShipSilhouetteSvg('crew', '#64f4df', shipLocal.inFlight || !dockedAnyHere)}
       </g>`
    : '';

  const orbitGuidesSvg = Array.from(
    new Set(
      activePois
        .filter((p) => p.kind === 'planet' || p.kind === 'base')
        .map((p) => Math.round(p.orbitRadius)),
    ),
  )
    .map((r) => {
      const rx = Math.round(r * 1.42);
      const ry = Math.round(r * 0.84);
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(130, 186, 224, 0.14)" stroke-width="0.9" stroke-dasharray="3 6" pointer-events="none"/>`;
    })
    .join('');

  return `
    <svg class="map-svg" viewBox="0 0 900 520" data-base-w="900" data-base-h="520" preserveAspectRatio="xMidYMid meet" aria-label="Star System Map">
      <defs>
        <radialGradient id="sys-glow" cx="50%" cy="50%" r="54%">
          <stop offset="0%" stop-color="${sys.stars[0]?.color || node.color}" stop-opacity="0.22"/>
          <stop offset="65%" stop-color="${state.sector.nebulaTint}" stop-opacity="0.09"/>
          <stop offset="100%" stop-color="#030713" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="520" fill="url(#sys-glow)"/>
      ${orbitGuidesSvg}
      ${starsSvg}
      ${localFlightSvg}
      ${navVectorLocalSvg}
      ${poisSvg}
      ${craftsSvg}
      ${factionTrafficSvg}
      ${flagshipSysSvg}
    </svg>
  `;
}

export function renderStarMap(
  state: GameState,
  activeSystemNodeId: number | null,
  now = Date.now(),
  _zoom = 1,
  selection: ContextSelection = null,
): string {
  if (activeSystemNodeId !== null) {
    const sysNode = state.sector.nodes.find((n) => n.id === activeSystemNodeId);
    if (sysNode?.system) {
      return renderSystemMap(state, sysNode, now, selection);
    }
  }

  const { sector, missions } = state;
  const w = sector.width || 900;
  const h = sector.height || 520;
  const curNode = sector.nodes.find((n) => n.id === state.currentNodeId) || sector.nodes[0];

  const revealedNodes = sector.nodes.filter((n) => n.revealed);

  const pxPerLy = INITIAL_PRICES.prototype.pxPerLy;
  const warpSpecs = getWarpDriveSpecs(state);
  const warpRadiusPx = Math.round(warpSpecs.maxRangeLy * pxPerLy);

  const gridLines =
    [0.25, 0.5, 0.75].map((f) => `<line class="map-grid-line" x1="0" y1="${Math.round(h * f)}" x2="${w}" y2="${Math.round(h * f)}"/>`).join('') +
    [0.25, 0.5, 0.75].map((f) => `<line class="map-grid-line" x1="${Math.round(w * f)}" y1="0" x2="${Math.round(w * f)}" y2="${h}"/>`).join('');

  const starGlowDefs = revealedNodes.map((n) => `<radialGradient id="star-glow-${n.id}"><stop offset="0%" stop-color="${n.color}" stop-opacity="0.8"/><stop offset="20%" stop-color="${n.color}" stop-opacity="0.36"/><stop offset="50%" stop-color="${n.color}" stop-opacity="0.12"/><stop offset="100%" stop-color="${n.color}" stop-opacity="0"/></radialGradient>`).join('');
  const starCoreDefs = revealedNodes.map((n) => `<radialGradient id="star-core-${n.id}" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="${n.color}"/><stop offset="100%" stop-color="${n.color}" stop-opacity="0.8"/></radialGradient>`).join('');
  const fogClearingsSvg = revealedNodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="${n.size * 5}" fill="url(#star-glow-${n.id})" pointer-events="none"/>`).join('');

  // Only connect edges between already revealed systems so fog never leaks unknown nodes
  const edgesSvg = sector.edges
    .map((e) => {
      const a = sector.nodes[e.from];
      const b = sector.nodes[e.to];
      if (!a || !b || !a.revealed || !b.revealed) return '';
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 14;
      return `<path class="map-edge" d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}"/>`;
    })
    .join('');

  // Active navigation preview vector to selected node or neighbor marker
  let navVectorSvg = '';
  if (selection?.kind === 'node' && selection.nodeId !== curNode.id) {
    const dest = sector.nodes.find((n) => n.id === selection.nodeId && n.revealed);
    if (dest) {
      const distLy = calculateDistanceLy(curNode.x, curNode.y, dest.x, dest.y);
      const reachable = distLy <= warpSpecs.maxRangeLy;
      const col = reachable ? '#64f4df' : '#ffb469';
      const lx = Math.round((curNode.x + dest.x) / 2);
      const ly = Math.round((curNode.y + dest.y) / 2 - 8);
      navVectorSvg = `
        <line x1="${curNode.x}" y1="${curNode.y}" x2="${dest.x}" y2="${dest.y}" stroke="${col}" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.88"/>
        <rect x="${lx - 24}" y="${ly - 9}" width="48" height="16" rx="5" fill="#061224" stroke="${col}" stroke-width="1"/>
        <text class="node-sublabel num" x="${lx}" y="${ly + 2}" text-anchor="middle" style="fill:${col}">${distLy} LY</text>
      `;
    }
  } else if (selection?.kind === 'neighbor') {
    const marker = sector.neighborMarkers?.find((m) => m.id === selection.markerId && m.discovered);
    if (marker) {
      const reachable = marker.distanceLy <= warpSpecs.maxRangeLy;
      const col = reachable ? '#b78cff' : '#ffb469';
      const lx = Math.round((curNode.x + marker.x) / 2);
      const ly = Math.round((curNode.y + marker.y) / 2);
      navVectorSvg = `
        <line x1="${curNode.x}" y1="${curNode.y}" x2="${marker.x}" y2="${marker.y}" stroke="${col}" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.88"/>
        <rect x="${lx - 24}" y="${ly - 9}" width="48" height="16" rx="5" fill="#061224" stroke="${col}" stroke-width="1"/>
        <text class="node-sublabel num" x="${lx}" y="${ly + 2}" text-anchor="middle" style="fill:${col}">${marker.distanceLy} LY</text>
      `;
    }
  }

  const shipPos = getFlagshipSectorPosition(state);
  const travel = state.shipTravel;
  const sectorTrailStart = travel ? flightTrailStart({ x: travel.fromX, y: travel.fromY }, shipPos) : null;
  const travelTrajectorySvg = travel
    ? `<g class="ship-flight-group" aria-hidden="true">
         <line class="ship-flight-vector" x1="${travel.fromX.toFixed(1)}" y1="${travel.fromY.toFixed(1)}" x2="${travel.toX.toFixed(1)}" y2="${travel.toY.toFixed(1)}" stroke="rgba(100,244,223,0.35)" stroke-width="1.5" stroke-dasharray="5 5"/>
         <line class="craft-trail ship-flight-trail" data-origin-x="${travel.fromX}" data-origin-y="${travel.fromY}" x1="${sectorTrailStart!.x.toFixed(1)}" y1="${sectorTrailStart!.y.toFixed(1)}" x2="${shipPos.x.toFixed(1)}" y2="${shipPos.y.toFixed(1)}" stroke="#64f4df" stroke-opacity="0.72"/>
       </g>`
    : '';

  const isFlagshipSelected = selection?.kind === 'flagship';
  const flagshipSectorSvg = `
    <g class="flagship-sprite map-node ${isFlagshipSelected ? 'selected' : ''}" tabindex="0" role="button" data-action="select-flagship" data-flagship="sector" data-x="${shipPos.x.toFixed(1)}" data-y="${shipPos.y.toFixed(1)}" data-heading="${shipPos.headingDeg.toFixed(1)}" data-in-transit="${shipPos.inTransit ? 'true' : 'false'}" transform="translate(${shipPos.x.toFixed(1)},${shipPos.y.toFixed(1)}) rotate(${shipPos.headingDeg.toFixed(1)})" aria-label="Flagship">
      <circle cx="0" cy="0" r="18" fill="transparent"/>
      <circle cx="0" cy="0" r="${isFlagshipSelected ? 16 : shipPos.inTransit ? 14 : 11}" fill="rgba(100,244,223,0.12)" stroke="rgba(100,244,223,${isFlagshipSelected ? '0.95' : shipPos.inTransit ? '0.68' : '0.32'})" stroke-width="${isFlagshipSelected ? '2' : '1'}" stroke-dasharray="${isFlagshipSelected ? 'none' : '2 2'}"/>
      ${renderShipSilhouetteSvg('crew', '#64f4df', shipPos.inTransit)}
    </g>
  `;

  const nodesSvg = revealedNodes
    .map((node: SectorNode) => {
      const mission = missions.find((m) => m.scope === 'sector' && m.nodeId === node.id);
      const isFlagshipHere = node.id === curNode.id && !travel;
      const isInboundTarget = Boolean(travel && travel.toNodeId === node.id);
      const isSelected = selection?.kind === 'node' && selection.nodeId === node.id;
      const hasAnomaly = node.charted && node.anomaly && !node.anomaly.resolved;
      const distLy = calculateDistanceLy(curNode.x, curNode.y, node.x, node.y);

      const ringSvg = node.hasRings
        ? `<ellipse cx="${node.x}" cy="${node.y}" rx="${node.size + 9}" ry="${Math.max(4, Math.round(node.size * 0.42))}" fill="none" stroke="${node.color}" stroke-opacity="0.58" stroke-width="1.5" transform="rotate(-18 ${node.x} ${node.y})"/>`
        : '';

      const configBadge =
        node.entered && node.system?.centralConfig === 'black_hole'
          ? `<circle cx="${node.x - node.size - 5}" cy="${node.y - node.size + 1}" r="3.4" fill="#05050a" stroke="#b78cff" stroke-width="1.2"/>`
          : node.entered && node.system?.isBinary
            ? `<circle cx="${node.x - node.size - 5}" cy="${node.y - node.size + 1}" r="3" fill="#ffd984" stroke="#ffffff" stroke-width="0.6"/>`
            : '';

      const statusLabel = isFlagshipHere
          ? 'FLAGSHIP HERE'
          : isInboundTarget
            ? 'EN ROUTE'
            : mission
              ? `${mission.kind === 'crew' ? 'CREW' : 'PROBE'} ${formatDuration((mission.endTime - now) / 1000)}`
              : hasAnomaly
                ? 'ANOMALY READY'
                : node.entered
                  ? `${distLy} LY · CHARTED`
                  : `${distLy} LY · SIGNAL`;

      return `
        <g class="map-node ${isSelected ? 'selected' : ''}" tabindex="0" role="button" aria-label="${escapeHtml(node.name)}" data-action="select-node" data-node="${node.id}">
          <circle cx="${node.x}" cy="${node.y}" r="${node.size + 16}" fill="transparent"/>
          <circle class="node-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 10}" ${isSelected ? 'style="stroke:#64f4df;stroke-width:2;stroke-dasharray:none"' : ''}/>
          ${mission ? `<circle class="node-busy-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 14}"/>` : ''}
          ${hasAnomaly ? `<circle class="node-anom-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 15}"/>` : ''}
          ${ringSvg}
          <circle class="node-core" cx="${node.x}" cy="${node.y}" r="${node.size}" fill="url(#star-core-${node.id})" stroke="${node.entered ? '#ffffff' : 'rgba(255,255,255,0.52)'}" stroke-width="${node.entered ? 1.8 : 1.1}" style="color:${node.color}"/>
          ${configBadge}
          <text class="node-label" x="${node.x}" y="${node.y + node.size + 17}" text-anchor="middle">${escapeHtml(node.name)}</text>
          <text class="node-sublabel" x="${node.x}" y="${node.y + node.size + 28}" text-anchor="middle">${escapeHtml(statusLabel)}</text>
        </g>
      `;
    })
    .join('');

  const neighborsSvg = (sector.neighborMarkers || [])
    .filter((m) => m.discovered)
    .map((m) => {
      const isSelected = selection?.kind === 'neighbor' && selection.markerId === m.id;
      return `
        <g class="map-node ${isSelected ? 'selected' : ''}" tabindex="0" role="button" aria-label="${escapeHtml(m.name)}" data-action="select-neighbor" data-marker="${escapeHtml(m.id)}">
          <circle cx="${m.x}" cy="${m.y}" r="18" fill="transparent"/>
          ${isSelected ? `<circle cx="${m.x}" cy="${m.y}" r="15" fill="none" stroke="#64f4df" stroke-width="1.8"/>` : ''}
          <polygon class="node-core" points="${m.x},${m.y - 9} ${m.x + 8},${m.y} ${m.x},${m.y + 9} ${m.x - 8},${m.y}" fill="#2b1b54" stroke="${isSelected ? '#64f4df' : '#b78cff'}" stroke-width="${isSelected ? 2.2 : 1.6}" style="color:#b78cff"/>
          <text class="node-label" x="${m.x}" y="${m.y + 20}" text-anchor="middle" style="fill:#dec8ff">${escapeHtml(m.name)}</text>
          <text class="node-sublabel num" x="${m.x}" y="${m.y + 30}" text-anchor="middle">S${m.targetDepth} · ${m.distanceLy} LY</text>
        </g>
      `;
    })
    .join('');

  const sectorMissions = missions.filter((m) => m.scope === 'sector');
  const craftsSvg = sectorMissions
    .map((m) => {
      const target = sector.nodes.find((n) => n.id === m.nodeId);
      if (!target || !target.revealed) return '';
      const originNode = sector.nodes.find((n) => n.id === (m.originNodeId ?? curNode.id)) || curNode;
      const ax = typeof m.originX === 'number' && Number.isFinite(m.originX) ? m.originX : originNode.x;
      const ay = typeof m.originY === 'number' && Number.isFinite(m.originY) ? m.originY : originNode.y;
      const span = Math.max(1000, m.endTime - m.startTime);
      const progress = Math.max(0.04, Math.min(0.98, (now - m.startTime) / span));
      const x = ax + (target.x - ax) * progress;
      const y = ay + (target.y - ay) * progress;
      const angle = (Math.atan2(target.y - ay, target.x - ax) * 180) / Math.PI;
      const color = m.kind === 'crew' ? '#64f4df' : '#ffb469';
      const trailStart = flightTrailStart({ x: ax, y: ay }, { x, y }, 20);
      return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${ax}" data-ay="${ay}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg(m.kind)}
          </g>
        </g>
      `;
    })
    .join('');

  const fleetSvg = state.fleet
    .filter((f: FleetVessel) => f.active)
    .map((f: FleetVessel) => {
      const a = sector.nodes.find((n) => n.id === f.fromNodeId && n.revealed) || curNode;
      const b = sector.nodes.find((n) => n.id === f.toNodeId && n.revealed) || curNode;
      if (!a || !b) return '';
      const span = Math.max(1000, f.cycleEnd - f.cycleStart);
      const progress = Math.max(0.06, Math.min(0.96, (now - f.cycleStart) / span));
      const x = a.x + (b.x - a.x) * progress;
      const y = a.y + (b.y - a.y) * progress;
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const col = f.order === 'bounty' ? '#ff7a7a' : f.order === 'explore' ? '#7cc4ff' : '#64f4df';
      const trailStart = flightTrailStart(a, { x, y }, 20);
      return `
        <g class="live-craft fleet-craft" data-mission-id="${escapeHtml(f.id)}" data-ax="${a.x}" data-ay="${a.y}" data-tx="${b.x}" data-ty="${b.y}" data-start="${f.cycleStart}" data-end="${f.cycleEnd}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-opacity="0.5"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg('fleet', col)}
          </g>
        </g>
      `;
    })
    .join('');

  // At sector scale these markers indicate local traffic, rather than individual positions.
  const trafficMarkers = revealedNodes.filter(n => n.entered).slice(0, 12).flatMap(n =>
    getFactionTrafficRoutes(n).map((route, index) => {
      const color = route.faction === 'league' ? '#55dcca' : '#9ec5ff';
      const x = n.x + (index === 0 ? -1 : 1) * (n.size + 15);
      const y = n.y - n.size - 9;
      const name = route.faction === 'league' ? 'Frontier Trade League' : 'Aethel Science Guild';
      return `<g class="faction-marker" tabindex="0" role="button" aria-label="${name} local traffic"
        data-action="open-popup" data-popup="factions" data-faction="${route.faction}" data-push-back="true">
        <title>${name} · Local traffic</title>
        <circle cx="${x}" cy="${y}" r="9" fill="transparent"/>
        <path d="M ${x - 5} ${y + 3} L ${x} ${y - 5} L ${x + 5} ${y + 3} Z" fill="${color}" stroke="#eaf6ff" stroke-width=".8"/>
      </g>`;
    })
  ).join('');

  return `
    <svg class="map-svg" viewBox="0 0 ${w} ${h}" data-base-w="${w}" data-base-h="${h}" preserveAspectRatio="xMidYMid meet" aria-label="Procedural Star Sector Map">
      <defs>
        ${starGlowDefs}
        ${starCoreDefs}
        <radialGradient id="nebula-bg" cx="50%" cy="48%" r="64%">
          <stop offset="0%" stop-color="${sector.nebulaTint}" stop-opacity="0.28"/>
          <stop offset="68%" stop-color="#061224" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#020612" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#nebula-bg)"/>
      ${gridLines}
      ${fogClearingsSvg}
      <circle cx="${curNode.x}" cy="${curNode.y}" r="${warpRadiusPx}" fill="none" stroke="rgba(183,140,255,0.28)" stroke-width="1.1" stroke-dasharray="7 5"/>
      ${edgesSvg}
      ${travelTrajectorySvg}
      ${navVectorSvg}
      ${nodesSvg}
      ${neighborsSvg}
      ${craftsSvg}
      ${fleetSvg}
      ${trafficMarkers}
      ${flagshipSectorSvg}
    </svg>
  `;
}
