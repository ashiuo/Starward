import { getGoodDef, type GoodId } from './goods';
import { INITIAL_PRICES } from './initialPrices';
import { hashSeed, mulberry32, pick } from './rng';
import { aggregateShipTraitEffects } from './traits';
import type { ActiveCardSession, CardFamily, EncounterCard, GameState } from './types';

function pickMineralForTier(rng: () => number, depth: number, miningLevel: number, miningPool: number): GoodId {
  const boost = depth * 0.06 + (miningLevel - 1) * 0.05 + miningPool * 0.025;
  const r = rng() + boost * 0.45;
  if (r > 1.04 && depth >= 2) return 'voidium';
  if (r > 0.91) return 'aetherium';
  if (r > 0.75) return 'rarium';
  if (r > 0.51) return 'ferronium';
  if (r > 0.27) return 'sparklight';
  return 'stardust_ore';
}

export function generateSingleCard(
  rng: () => number,
  mode: 'mining' | 'sweep' | 'encounter',
  depth: number,
  miningLevel: number,
  miningPool: number,
  seq: number,
  biasHelpful = false,
): EncounterCard {
  const roll = rng();
  const id = `card-${hashSeed(`${mode}-${depth}-${seq}-${rng()}`)}`;

  let family: CardFamily;
  if (biasHelpful) {
    family = roll < 0.68 ? 'vein' : roll < 0.92 ? 'contact' : 'hazard';
  } else if (mode === 'mining') {
    family = roll < 0.46 ? 'vein' : roll < 0.65 ? 'contact' : roll < 0.88 ? 'hazard' : 'hostile';
  } else if (mode === 'encounter') {
    family = roll < 0.34 ? 'vein' : roll < 0.64 ? 'contact' : roll < 0.84 ? 'hazard' : 'hostile';
  } else {
    family = roll < 0.42 ? 'vein' : roll < 0.72 ? 'contact' : roll < 0.9 ? 'hazard' : 'hostile';
  }

  if (family === 'vein') {
    if (mode === 'mining' || rng() < 0.62) {
      const gid = pickMineralForTier(rng, depth, miningLevel, miningPool);
      const def = getGoodDef(gid);
      const qty = Math.max(1, (gid === 'voidium' || gid === 'aetherium' ? 1 : 2) + Math.floor(miningLevel / 2));
      const cr = Math.round(18 + depth * 12 + rng() * 18);
      return {
        id,
        family,
        title: `${def.name} Vein`,
        subtitle: `Mineral Strike · ${def.rarity}`,
        detail: `Clean extraction pocket yielding ${qty}x ${def.name} and ${cr} Credits in refined dust.`,
        floorRiskPct: 0,
        goodId: gid,
        goodQty: qty,
        credits: cr,
        data: Math.max(2, def.refineData),
      };
    }

    const goodPool: GoodId[] = ['rations', 'water', 'plants', 'vitamins', 'medicines'];
    const gid = pick(rng, goodPool);
    const def = getGoodDef(gid);
    const qty = 2 + Math.floor(rng() * 2);
    const data = 6 + depth * 2;
    return {
      id,
      family,
      title: 'Drifting Supply Pod',
      subtitle: 'Salvage Cache',
      detail: `Intact cryo-container carrying ${qty}x ${def.name} and +${data} Research Data.`,
      floorRiskPct: 0,
      goodId: gid,
      goodQty: qty,
      credits: 22 + depth * 10,
      data,
    };
  }

  if (family === 'contact') {
    const typeRoll = rng();
    if (typeRoll < 0.45) {
      const cr = 45 + depth * 22;
      const data = 5 + depth * 2;
      return {
        id,
        family,
        title: 'Free-Trader Relay',
        subtitle: 'Friendly Contact',
        detail: `Merchant courier pays +${cr} Credits and trades orbital telemetry (+${data} Data).`,
        floorRiskPct: 0,
        credits: cr,
        data,
        goodId: rng() < 0.5 ? 'rations' : 'water',
        goodQty: 1,
      };
    }
    if (typeRoll < 0.8) {
      const data = 11 + depth * 3;
      const dm = depth >= 2 && rng() < 0.35 ? 1 : 0;
      return {
        id,
        family,
        title: 'Pre-Collapse Telemetry Buoy',
        subtitle: 'Science Contact',
        detail: `Unlocks encrypted astrogation data (+${data} Data${dm > 0 ? ', +1 Dark Matter' : ''}).`,
        floorRiskPct: 0,
        credits: 25 + depth * 8,
        data,
        dm,
      };
    }
    return {
      id,
      family,
      title: 'Refinery Escort Bonus',
      subtitle: 'Guild Contact',
      detail: 'Guild convoy shares refined Sparklight and Credits for clearing the lane.',
      floorRiskPct: 0,
      credits: 40 + depth * 16,
      goodId: 'sparklight',
      goodQty: 1,
      data: 4 + depth,
    };
  }

  if (family === 'hazard') {
    const title = pick(rng, ['Micrometeor Squall', 'Magnetar Shear', 'Coronal Gust', 'Belt Cavitation']);
    const hullRisk = 10 + depth * 3;
    const crewHpRisk = 8 + depth * 2;
    return {
      id,
      family,
      title,
      subtitle: 'Space Hazard',
      detail: `Threatens ${hullRisk} Hull stress (Min ${INITIAL_PRICES.minFloorRiskPct}% floor risk never drops to 0%).`,
      floorRiskPct: INITIAL_PRICES.minFloorRiskPct,
      goodId: pickMineralForTier(rng, depth + 1, miningLevel, miningPool),
      goodQty: 1,
      credits: 34 + depth * 14,
      data: 7 + depth * 2,
      hullRisk,
      crewHpRisk,
      tacticSafeLabel: 'Evasive Helm (Traits & Shields cut loss, >=12% floor risk)',
      tacticBoldLabel: 'Push Core Through (Bonus Mineral + Data, higher hazard)',
    };
  }

  const title = pick(rng, ['Claim Jumpers', 'Void Scavengers', 'Rogue Mining Drone', 'Corrupt Patrol Skiff']);
  const hullRisk = 14 + depth * 4;
  return {
    id,
    family,
    title,
    subtitle: 'Hostile Contact',
    detail: `Armed interceptors demanding salvage. Deter with Hardpoints or raid (Min ${INITIAL_PRICES.minFloorRiskPct + 6}% floor risk).`,
    floorRiskPct: INITIAL_PRICES.minFloorRiskPct + 6,
    goodId: 'ferronium',
    goodQty: 2,
    credits: 55 + depth * 24,
    data: 6 + depth * 2,
    dm: depth >= 2 && rng() < 0.28 ? 1 : 0,
    hullRisk,
    crewHpRisk: 10 + depth * 2,
    tacticSafeLabel: 'Deter / Outrun (Hardpoints + Traits blunt hit)',
    tacticBoldLabel: 'Counter-Salvage (Win Credits + Ferronium, risk Hull hit)',
  };
}

export function getShipSkillPools(state: GameState): {
  piloting: number;
  mining: number;
  trade: number;
  engineering: number;
  medical: number;
  gunnery: number;
} {
  let piloting = state.ship.driveLevel * 2;
  let mining = state.ship.miningLevel * 2;
  let trade = Math.max(1, state.ship.cargoLevel);
  let engineering = state.ship.capacitorLevel * 2;
  let medical = state.ship.scannerLevel;
  let gunnery = state.ship.hardpointLevel * 2;

  for (const c of state.crew) {
    if (c.assignment.kind !== 'ship' || c.hp <= 15) continue;
    const rankBonus = c.rank === 'Captain' ? 3 : c.rank === 'Officer' ? 2 : 0;
    const pts = 2 + c.level + rankBonus;
    if (c.role === 'Pilot') piloting += pts;
    if (c.role === 'Prospector') mining += pts;
    if (c.role === 'Quartermaster') trade += pts;
    if (c.role === 'Engineer') engineering += pts;
    if (c.role === 'Medic') medical += pts;
    if (c.role === 'Pilot' || c.role === 'Engineer' || c.rank === 'Captain') gunnery += Math.floor(pts / 2);
  }

  return { piloting, mining, trade, engineering, medical, gunnery };
}

export function createCardSession(
  state: GameState,
  mode: 'mining' | 'sweep' | 'encounter',
  nodeId: number,
  poiId: string | undefined,
  sourceLabel: string,
  now = Date.now(),
): ActiveCardSession {
  const skills = getShipSkillPools(state);
  const traits = aggregateShipTraitEffects(state.crew);
  const rng = mulberry32(hashSeed(`cards-${mode}-${nodeId}-${poiId || ''}-${now}`));
  const cards: EncounterCard[] = [];
  for (let i = 0; i < 5; i++) {
    cards.push(generateSingleCard(rng, mode, state.sector.depth, state.ship.miningLevel, skills.mining, i + 1));
  }
  const controlsLeft =
    1 +
    Math.floor((state.ship.scannerLevel - 1) / 2) +
    (skills.piloting >= 6 ? 1 : 0) +
    traits.extraCardControls;

  return {
    id: `run-${hashSeed(`${now}-${nodeId}-${mode}`)}`,
    mode,
    sourceLabel,
    nodeId,
    poiId,
    cards,
    controlsLeft,
    captainUsed: false,
    phase: 'rigging',
    drawnIndex: null,
  };
}
