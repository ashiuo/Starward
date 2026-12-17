/**
 * Centralized starter resources, frame pacing, ship bays, payroll, fleet, and dynamic economy constants.
 */
export const INITIAL_PRICES = {
  // Performance Target (30fps cap for smooth Android audio & visuals)
  targetFps: 30,

  // Starter Economy (1 permanent Captain + up to 2 Officers + 4 Enlisted Crew base caps)
  starterCredits: 0,
  starterData: 0,
  starterDarkMatter: 0,
  starterCrewCount: 1,
  starterProbes: 2,
  starterMaxOfficersBase: 2,
  starterMaxCrewBase: 4,
  starterCargoCapacity: 26,
  starterHullHp: 110,

  // Personnel Hiring & Recurring Credit Payroll
  officerHireBaseCredits: 120,
  officerHireStepCredits: 95,
  crewHireBaseCredits: 60,
  crewHireStepCredits: 48,
  crewRefreshDataCost: 10,
  crewBaseXpNext: 30,
  payrollIntervalSec: 45,

  // Rolling Card Risk Floor (risk never drops to 0%)
  minFloorRiskPct: 12,

  // Dynamic Economy & Hoarding Monopolies
  economy: {
    marketTickSec: 20,
    monopolyStockThreshold: 10,
    maxScarcityMult: 2.35,
    // Trading fee charged on every buy and sell (fraction of the trade value).
    tradeFeeRate: 0.05,
    // Fee multiplier at stations the player owns (0.4 = 60% discount => 2% fee).
    ownedStationFeeMult: 0.4,
    // Anti-flip rule: a unit can never be sold for more than this fraction of what
    // the same unit costs to buy back at the same market, so buying and selling
    // in place always loses money.
    sellToBuyCeiling: 0.9,
  },

  // Midgame Autonomous Fleet Deployment
  fleet: {
    firstShipCredits: 420,
    extraShipScaleCr: 1.85,
    firstShipFerronium: 3,
    firstShipData: 18,
    orderCycleSec: 26,
  },

  // Helios Drive & Warp Capacitor (no passive credit printing)
  baseCreditsPerSec: 0,
  driveLevelOutputMult: 1.3,
  warpChargePerSecBase: 2.8,
  warpChargePerCapLevel: 0.55,
  warpPulseMinCharge: 50,

  // Radar Scan
  radarCooldownBaseSec: 9,
  radarCooldownScannerReductionSec: 1.0,
  radarCooldownVoidReductionSec: 0.8,
  radarScanBonusDataBase: 5,
  radarScanBonusCreditSecMult: 6,

  // Modular Ship Bay Upgrades (Mk.1 -> Mk.N)
  shipBays: {
    drive: { baseCr: 65, scaleCr: 1.55, baseData: 0, scaleData: 1 },
    cargo: { baseCr: 60, scaleCr: 1.52, baseData: 4, scaleData: 1.35 },
    mining: { baseCr: 75, scaleCr: 1.58, baseData: 6, scaleData: 1.38 },
    scanner: { baseCr: 70, scaleCr: 1.58, baseData: 8, scaleData: 1.42 },
    capacitor: { baseCr: 68, scaleCr: 1.56, baseData: 6, scaleData: 1.38 },
    hardpoint: { baseCr: 85, scaleCr: 1.62, baseData: 8, scaleData: 1.42 },
    quarters: { baseCr: 95, scaleCr: 1.68, baseData: 10, scaleData: 1.45 },
    officers: { baseCr: 135, scaleCr: 1.75, baseData: 14, scaleData: 1.5 },
  },

  hullTierUpgrade: {
    baseCr: 320,
    scaleCr: 2.35,
    baseData: 25,
    scaleData: 1.9,
    ferroniumReqBase: 3,
    hpGainPerTier: 70,
  },

  // Permanent Void Perks (Dark Matter)
  voidPerks: {
    warpDrive: { baseDm: 2, scaleDm: 1.65 },
    deepSensors: { baseDm: 3, scaleDm: 1.65 },
    probeBay: { baseDm: 4, scaleDm: 1.65 },
    crewQuarters: { baseDm: 3, scaleDm: 1.65 },
  },

  // Orbital Space Stations (Claimable + Mk.1 -> Mk.4)
  station: {
    maxLevel: 4,
    claimCredits: 140,
    claimData: 12,
    claimFerronium: 2,
    upgradeBaseCr: 120,
    upgradeScaleCr: 1.85,
    upgradeBaseData: 14,
    upgradeScaleData: 1.65,
    dockCooldownSec: 20,
    dockWarpChargeGain: 24,
    systemYieldPerLevel: 0.2,
    passiveCreditsPerSecPerRank: 0,
  },

  // Planet Habitable Outposts
  outpost: {
    settleCredits: 135,
    settleRations: 2,
    settleWater: 2,
    passiveCreditsPerSec: 0,
    passiveDataPerMin: 3.5,
  },

  // In-System Points of Interest & Belts
  systemPoi: {
    planetScanSec: 9,
    baseVisitSec: 8,
    asteroidMineSec: 9,
    depositCollectSec: 5,
    encounterSec: 10,
    persistentCooldownSec: 22,
    baseDataYield: 5,
    depositCrSecMult: 12,
    depositDataYield: 6,
  },

  // Provisional Prototype Parameters (Documented in Docs/OLD/PROTOTYPE_ASSUMPTIONS.md)
  prototype: {
    startingSectorName: 'Vepster Basin',
    offlineCapHours: 24,
    // Map scale: 17 px ≈ 1.0 LY so typical starter jumps are 7–19 LY across the basin.
    pxPerLy: 17,
    // Scanner attributes (Range in LY, Power affects passive speed & active multi-reveal count)
    scannerBaseRangeLy: 11.5,
    scannerRangePerLevelLy: 3.5,
    scannerBasePower: 100,
    scannerPowerPerLevel: 35,
    passiveScanCycleSec1x: 18,
    // Warp drive attributes
    warpBaseRangeLy: 11.0,
    warpRangePerLevelLy: 3.8,
    warpBaseChargeEff: 1.0,
    warpBaseEnergyEff: 1.0,
    warpJumpReserveCost: 14,
    // Unified Ship Power Network
    reactorBaseOutputMw: 18,
    reactorOutputPerLevelMw: 7,
    distributorBaseCapMw: 20,
    distributorCapPerLevelMw: 8,
    reserveBaseCapacityMwSec: 120,
    reservePerLevelMwSec: 55,
    reactorCriticalDamagePct: 80,
    // Physical Storage Capacities
    stationBaseStorageCap: 44,
    stationStoragePerLevel: 18,
    outpostBaseStorageCap: 24,
    outpostStoragePerCargoModule: 16,
    outpostCargoModuleCredits: 95,
    outpostCargoModuleFerronium: 2,
    fleetDefaultStorageCap: 22,
    // Calendar conversion: 1 Cycle = 20h x 100m x 100s = 200,000 Starward sec = 1,800 real sec at 1x
    starwardSecPerRealSecAt1x: 1000 / 9,
  },
} as const;
