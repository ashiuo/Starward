// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/scripts/initialPrices.ts
/**
* Centralized starter resources, frame pacing, ship bays, payroll, fleet, and dynamic economy constants.
*/
var INITIAL_PRICES = {
	targetFps: 30,
	starterCredits: 0,
	starterData: 0,
	starterDarkMatter: 0,
	starterCrewCount: 1,
	starterProbes: 2,
	starterMaxOfficersBase: 2,
	starterMaxCrewBase: 4,
	starterCargoCapacity: 26,
	starterHullHp: 110,
	officerHireBaseCredits: 120,
	officerHireStepCredits: 95,
	crewHireBaseCredits: 60,
	crewHireStepCredits: 48,
	crewRefreshDataCost: 10,
	crewBaseXpNext: 30,
	payrollIntervalSec: 45,
	minFloorRiskPct: 12,
	economy: {
		marketTickSec: 20,
		monopolyStockThreshold: 10,
		maxScarcityMult: 2.35,
		tradeFeeRate: .05,
		ownedStationFeeMult: .4,
		sellToBuyCeiling: .9
	},
	fleet: {
		firstShipCredits: 420,
		extraShipScaleCr: 1.85,
		firstShipFerronium: 3,
		firstShipData: 18,
		orderCycleSec: 26
	},
	baseCreditsPerSec: 0,
	driveLevelOutputMult: 1.3,
	warpChargePerSecBase: 2.8,
	warpChargePerCapLevel: .55,
	warpPulseMinCharge: 50,
	shipBays: {
		drive: {
			baseCr: 65,
			scaleCr: 1.55,
			baseData: 0,
			scaleData: 1
		},
		cargo: {
			baseCr: 60,
			scaleCr: 1.52,
			baseData: 4,
			scaleData: 1.35
		},
		mining: {
			baseCr: 75,
			scaleCr: 1.58,
			baseData: 6,
			scaleData: 1.38
		},
		scanner: {
			baseCr: 70,
			scaleCr: 1.58,
			baseData: 8,
			scaleData: 1.42
		},
		capacitor: {
			baseCr: 68,
			scaleCr: 1.56,
			baseData: 6,
			scaleData: 1.38
		},
		hardpoint: {
			baseCr: 85,
			scaleCr: 1.62,
			baseData: 8,
			scaleData: 1.42
		},
		quarters: {
			baseCr: 95,
			scaleCr: 1.68,
			baseData: 10,
			scaleData: 1.45
		},
		officers: {
			baseCr: 135,
			scaleCr: 1.75,
			baseData: 14,
			scaleData: 1.5
		}
	},
	hullTierUpgrade: {
		baseCr: 320,
		scaleCr: 2.35,
		baseData: 25,
		scaleData: 1.9,
		ferroniumReqBase: 3,
		hpGainPerTier: 70
	},
	voidPerks: {
		warpDrive: {
			baseDm: 2,
			scaleDm: 1.65
		},
		deepSensors: {
			baseDm: 3,
			scaleDm: 1.65
		},
		probeBay: {
			baseDm: 4,
			scaleDm: 1.65
		},
		crewQuarters: {
			baseDm: 3,
			scaleDm: 1.65
		}
	},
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
		systemYieldPerLevel: .2,
		passiveCreditsPerSecPerRank: 0
	},
	outpost: {
		settleCredits: 135,
		settleRations: 2,
		settleWater: 2,
		passiveCreditsPerSec: 0,
		passiveDataPerMin: 0
	},
	systemPoi: {
		planetScanSec: 9,
		baseVisitSec: 8,
		asteroidMineSec: 9,
		depositCollectSec: 5,
		encounterSec: 10,
		persistentCooldownSec: 22,
		baseDataYield: 5,
		depositCrSecMult: 12,
		depositDataYield: 6
	},
	prototype: {
		startingSectorName: "Vepster Basin",
		offlineCapHours: 24,
		pxPerLy: 17,
		warpBaseRangeLy: 11,
		warpRangePerLevelLy: 3.8,
		warpBaseChargeEff: 1,
		warpBaseEnergyEff: 1,
		warpJumpReserveCost: 14,
		reactorBaseOutputMw: 18,
		reactorOutputPerLevelMw: 7,
		distributorBaseCapMw: 20,
		distributorCapPerLevelMw: 8,
		reserveBaseCapacityMwSec: 120,
		reservePerLevelMwSec: 55,
		reactorCriticalDamagePct: 80,
		stationBaseStorageCap: 44,
		stationStoragePerLevel: 18,
		outpostBaseStorageCap: 24,
		outpostStoragePerCargoModule: 16,
		outpostCargoModuleCredits: 95,
		outpostCargoModuleFerronium: 2,
		fleetDefaultStorageCap: 22,
		starwardSecPerRealSecAt1x: 1e3 / 9
	}
};
// src/scripts/calendar.ts
var STARWARD_SECOND_MS = 1e3;
var STARWARD_MINUTE_MS = 100 * STARWARD_SECOND_MS;
var STARWARD_HOUR_MS = 100 * STARWARD_MINUTE_MS;
var STARWARD_CYCLE_MS = 20 * STARWARD_HOUR_MS;
var STARWARD_SEC_PER_REAL_SEC_1X = INITIAL_PRICES.prototype.starwardSecPerRealSecAt1x;
var OFFLINE_CAP_REAL_MS = INITIAL_PRICES.prototype.offlineCapHours * 3600 * 1e3;
function createDefaultCalendarState(initialSimMs = 0) {
	return {
		simTimeMs: initialSimMs > 0 ? initialSimMs : 6 * STARWARD_HOUR_MS,
		speed: 1,
		pausedByCriticalEvent: false,
		offlineScheduledBehavior: "execute",
		notificationPrefs: {
			upgrade: true,
			repair: true,
			research: true,
			manufacture: true,
			ship_build: true,
			processing: false,
			outpost_build: true
		}
	};
}
function getStarwardDateParts(simTimeMs) {
	const safeMs = Math.max(0, Math.floor(simTimeMs));
	const totalCycles = Math.floor(safeMs / STARWARD_CYCLE_MS);
	const remInCycle = safeMs % STARWARD_CYCLE_MS;
	const hour = Math.floor(remInCycle / STARWARD_HOUR_MS);
	const remInHour = remInCycle % STARWARD_HOUR_MS;
	const minute = Math.floor(remInHour / STARWARD_MINUTE_MS);
	const second = Math.floor(remInHour % STARWARD_MINUTE_MS / STARWARD_SECOND_MS);
	const year = Math.floor(totalCycles / 336) + 1;
	const dayOfYear = totalCycles % 336;
	const period = Math.floor(dayOfYear / 28) + 1;
	const cycle = dayOfYear % 28 + 1;
	return {
		year,
		period,
		cycle,
		weekOfPeriod: Math.floor((cycle - 1) / 7) + 1,
		dayOfWeek: (cycle - 1) % 7 + 1,
		hour,
		minute,
		second,
		totalCycles
	};
}
function formatStarwardClock(simTimeMs) {
	const p = getStarwardDateParts(simTimeMs);
	return `${`Y${String(p.year).padStart(3, "0")}`} · ${`P${String(p.period).padStart(2, "0")}`} · ${`C${String(p.cycle).padStart(3, "0")}`} · ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}:${String(p.second).padStart(2, "0")}`;
}
function formatStarwardDateShort(simTimeMs) {
	const p = getStarwardDateParts(simTimeMs);
	return `Y${String(p.year).padStart(3, "0")} P${String(p.period).padStart(2, "0")} C${String(p.cycle).padStart(3, "0")} ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}
/** Compact player-facing clock. A day is one Starward cycle. */
function formatHudClock(simTimeMs) {
	const p = getStarwardDateParts(simTimeMs);
	const day = p.totalCycles % 336 + 1;
	return `Era ${String(p.year).padStart(3, "0")} · Day ${String(day).padStart(3, "0")} · ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}
function formatStarwardDuration(simDurationMs) {
	const safe = Math.max(0, simDurationMs);
	const cycles = Math.floor(safe / STARWARD_CYCLE_MS);
	const remCycle = safe % STARWARD_CYCLE_MS;
	const hours = Math.floor(remCycle / STARWARD_HOUR_MS);
	const mins = Math.floor(remCycle % STARWARD_HOUR_MS / STARWARD_MINUTE_MS);
	if (cycles > 0) return hours > 0 ? `${cycles}C ${hours}h` : `${cycles}C`;
	if (hours > 0) return `${hours}h ${String(mins).padStart(2, "0")}m`;
	return `${Math.max(1, mins)}m`;
}
function realMsToStarwardMs(realMs, speed) {
	if (realMs <= 0 || speed <= 0) return 0;
	return realMs * STARWARD_SEC_PER_REAL_SEC_1X * speed;
}
function realSecToStarwardMsAt1x(realSec) {
	return Math.max(0, realSec * 1e3 * STARWARD_SEC_PER_REAL_SEC_1X);
}
function starwardMsToRealSecAt1x(simMs) {
	return Math.max(0, simMs / (1e3 * STARWARD_SEC_PER_REAL_SEC_1X));
}
function clampOfflineRealMs(rawRealMs) {
	const safe = Math.max(0, rawRealMs);
	if (safe > OFFLINE_CAP_REAL_MS) return {
		cappedRealMs: OFFLINE_CAP_REAL_MS,
		wasCapped: true
	};
	return {
		cappedRealMs: safe,
		wasCapped: false
	};
}
// src/scripts/orbits.ts
/** Fixed charted star-system coordinates (no orbital drift or overlapping rings).
* Preserves save compatibility with stored orbitRadius/angleDeg metadata. */
function getSystemPositions(node, _simTimeMs) {
	return node.system.pois.map((poi) => ({ ...poi }));
}
function getOrbitalPoi(node, poiId, simTimeMs) {
	return getSystemPositions(node, simTimeMs).find((p) => p.id === poiId);
}
function getVisualOrbitalTime(state, now) {
	const speed = state.calendar.pausedByCriticalEvent ? 0 : state.calendar.speed;
	return state.calendar.simTimeMs + realMsToStarwardMs(Math.max(0, Math.min(1e3, now - state.lastTick)), speed);
}
// src/scripts/factionTraffic.ts
function factionMarket(poi) {
	if (poi.consumed) return null;
	if (poi.station && !poi.station.claimed && poi.kind === "base") return {
		faction: poi.station.faction,
		market: poi.station.market
	};
	if (poi.hub && !poi.hub.outpostSettled && poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered) return {
		faction: poi.hub.faction,
		market: poi.hub.market
	};
	return null;
}
/** Local public traffic uses only locations already visible on the system map. */
function getFactionTrafficRoutes(node, simTimeMs) {
	const pois = simTimeMs === void 0 ? node.system.pois : getSystemPositions(node, simTimeMs);
	const publicStations = pois.filter((p) => !p.consumed && p.kind === "base" && p.station && !p.station.claimed);
	if (!publicStations.length) return [];
	const destinations = pois.filter((p) => !p.consumed && p.kind === "asteroids");
	return ["league", "guild"].map((faction, index) => {
		const markets = pois.flatMap((p) => {
			const entry = factionMarket(p);
			return entry?.faction === faction ? [{
				poi: p,
				market: entry.market
			}] : [];
		});
		const supply = markets.flatMap((source) => markets.flatMap((dest) => source.poi.id === dest.poi.id ? [] : source.market.produces.filter((good) => dest.market.consumes.includes(good)).map((good) => ({
			source: source.poi,
			dest: dest.poi,
			good
		}))))[0];
		const origin = publicStations.find((p) => p.station?.faction === faction) || publicStations[index % publicStations.length];
		const destination = destinations[index % Math.max(1, destinations.length)] || publicStations.find((p) => p.id !== origin.id);
		const from = supply?.source || origin;
		const to = supply?.dest || destination;
		return {
			id: `traffic-${node.id}-${faction}`,
			faction,
			role: supply ? faction === "league" ? "Trade courier" : "Supply courier" : faction === "league" ? "Local courier" : "Survey courier",
			from: {
				x: from.x,
				y: from.y
			},
			to: to ? {
				x: to.x,
				y: to.y
			} : {
				x: 450,
				y: 260
			},
			originLabel: from.name,
			destinationLabel: to?.name || "System survey waypoint",
			phase: index * .31 + node.id % 5 * .07,
			cargo: supply ? {
				good: supply.good,
				sourceId: supply.source.id,
				destinationId: supply.dest.id
			} : void 0
		};
	});
}
/** Move real stock on completed outward trips between markets of the same faction. */
function advanceFactionTraffic(state, previousSimMs, nextSimMs) {
	const period = realMsToStarwardMs(12e4, 1);
	if (nextSimMs <= previousSimMs || period <= 0) return;
	for (const node of state.sector.nodes) {
		if (!node.revealed || !node.entered) continue;
		const basePhase = node.id % 5 * .07;
		const crossesArrival = (phase) => Math.floor(nextSimMs / period + phase - .46) > Math.floor(previousSimMs / period + phase - .46);
		if (!crossesArrival(basePhase) && !crossesArrival(basePhase + .31)) continue;
		for (const route of getFactionTrafficRoutes(node)) {
			if (!route.cargo) continue;
			const trips = Math.floor(nextSimMs / period + route.phase - .46) - Math.floor(previousSimMs / period + route.phase - .46);
			if (trips <= 0) continue;
			const sourcePoi = node.system.pois.find((p) => p.id === route.cargo.sourceId);
			const destPoi = node.system.pois.find((p) => p.id === route.cargo.destinationId);
			const source = sourcePoi && factionMarket(sourcePoi);
			const dest = destPoi && factionMarket(destPoi);
			if (!source || !dest || source.faction !== route.faction || dest.faction !== route.faction) continue;
			const good = route.cargo.good;
			const available = Math.max(0, Math.floor(source.market.stock[good] || 0) - 2);
			const capacity = Math.max(0, (dest.market.maxStockUnits ?? 20) - Math.ceil(dest.market.stock[good] || 0));
			const quantity = Math.min(trips * 3, available, capacity);
			if (quantity <= 0) continue;
			source.market.stock[good] = (source.market.stock[good] || 0) - quantity;
			dest.market.stock[good] = (dest.market.stock[good] || 0) + quantity;
		}
	}
}
function getTrafficPosition(route, state, now) {
	const speed = state.calendar.pausedByCriticalEvent ? 0 : state.calendar.speed;
	const elapsed = Math.max(0, Math.min(1e3, now - state.lastTick));
	const cycle = (((state.calendar.simTimeMs + realMsToStarwardMs(elapsed, speed)) / realMsToStarwardMs(12e4, 1) + route.phase) % 1 + 1) % 1;
	const outward = cycle < .5;
	const leg = outward ? cycle * 2 : (cycle - .5) * 2;
	const t = Math.max(0, Math.min(1, (leg - .08) / .84));
	const a = outward ? route.from : route.to;
	const b = outward ? route.to : route.from;
	return {
		x: a.x + (b.x - a.x) * t,
		y: a.y + (b.y - a.y) * t,
		angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
	};
}
// src/scripts/rng.ts
function hashSeed(input) {
	const s = String(input);
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 0x6d2b79f5 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function pick(rng, list) {
	return list[Math.floor(rng() * list.length) % list.length];
}
function randRange(rng, min, max) {
	return min + rng() * (max - min);
}
// src/scripts/npcSurveys.ts
var EPOCH_MS = 6 * STARWARD_HOUR_MS;
var CHECK_MS = realMsToStarwardMs(3e4, 1);
/** Faction surveys have their own records and never grant player discoveries or rewards. */
function advanceNpcSurveys(state, previousMs, nextMs) {
	if (nextMs <= previousMs || Math.floor((nextMs - EPOCH_MS) / CHECK_MS) === Math.floor((previousMs - EPOCH_MS) / CHECK_MS)) return;
	const known = new Set(state.npcSurveys.map((r) => `${r.sectorSeed}:${r.depth}:${r.nodeId}:${r.poiId}`));
	for (const node of state.sector.nodes) for (const poi of node.system.pois) {
		if (poi.consumed || ![
			"planet",
			"moon",
			"asteroids"
		].includes(poi.kind)) continue;
		const key = `${state.sector.seed}:${state.sector.depth}:${node.id}:${poi.id}`;
		if (known.has(key)) continue;
		const hash = hashSeed(key);
		const discoveredSimMs = EPOCH_MS + realMsToStarwardMs(45 + hash % 316, 1);
		if (nextMs < discoveredSimMs) continue;
		state.npcSurveys.push({
			sectorSeed: state.sector.seed,
			depth: state.sector.depth,
			nodeId: node.id,
			poiId: poi.id,
			faction: (hash >>> 16) % 2 === 0 ? "league" : "guild",
			discoveredSimMs
		});
		known.add(key);
	}
}
/** Keep faction findings hidden until the player has surveyed the body. */
function getKnownNpcSurvey(state, nodeId, poi) {
	if (!poi.explored) return void 0;
	return state.npcSurveys.find((r) => r.sectorSeed === state.sector.seed && r.depth === state.sector.depth && r.nodeId === nodeId && r.poiId === poi.id);
}
// src/scripts/planetaryScience.ts
var ENVIRONMENTS = {
	Verdant: {
		classification: "Temperate terrestrial",
		atmospheres: ["Nitrogen, oxygen and trace water vapor", "Nitrogen and oxygen with elevated humidity"],
		gravity: [.72, 1.32],
		temperature: [272, 309],
		features: [["Seasonal biosignatures", "Spectral changes track seasonal growth across the surface."], ["Ancient river deltas", "Sediment layers preserve evidence of long-lived surface rivers."]]
	},
	Oceanic: {
		classification: "Ocean world",
		atmospheres: ["Nitrogen and water vapor", "Water vapor with trace carbon dioxide"],
		gravity: [.8, 1.45],
		temperature: [278, 324],
		features: [["Deep-water mineral plumes", "Thermal readings indicate mineral-rich upwellings beneath the ocean."], ["Persistent ocean gyres", "Surface scans resolve large, stable circulation patterns."]]
	},
	Basalt: {
		classification: "Rocky volcanic world",
		atmospheres: ["Thin carbon dioxide", "Trace sulfur dioxide and carbon dioxide"],
		gravity: [.55, 1.28],
		temperature: [210, 355],
		features: [["Basalt flow terraces", "Layered volcanic plains record several episodes of cooling."], ["Subsurface heat vents", "Localized thermal anomalies suggest residual geological activity."]]
	},
	Cryo: {
		classification: "Ice-dominated world",
		atmospheres: ["Trace nitrogen", "Thin nitrogen and methane"],
		gravity: [.38, 1.05],
		temperature: [65, 155],
		features: [["Layered ice escarpments", "Exposed ice layers preserve a record of past climate changes."], ["Buried brine signatures", "Radar returns suggest pockets of saline liquid beneath the ice."]]
	},
	Gas: {
		classification: "Gas giant",
		atmospheres: ["Hydrogen and helium", "Hydrogen, helium and trace methane"],
		gravity: [1.8, 3.1],
		temperature: [95, 190],
		features: [["Long-lived storm bands", "Repeated observations show coherent storms within opposing jet streams."], ["Upper-atmosphere aurora", "Charged particles produce bright emission near the magnetic poles."]]
	},
	Moon: {
		classification: "Natural satellite",
		atmospheres: ["Near-vacuum exosphere", "Trace gases over a near-vacuum surface"],
		gravity: [.04, .36],
		temperature: [55, 265],
		features: [
			["Impact basin stratigraphy", "Crater walls expose older layers of fractured regolith."],
			["Polar ice traps", "Spectral readings indicate ice in permanently shadowed terrain."],
			["Fracture networks", "Surface fissures preserve evidence of earlier tidal stresses."]
		]
	}
};
var FEATURE_MEASUREMENTS = {
	"Seasonal biosignatures": [
		"Seasonal variation",
		4,
		28,
		"%"
	],
	"Ancient river deltas": [
		"Sediment depth",
		.4,
		3.2,
		"km"
	],
	"Deep-water mineral plumes": [
		"Thermal contrast",
		8,
		54,
		"K"
	],
	"Persistent ocean gyres": [
		"Gyre diameter",
		400,
		4200,
		"km"
	],
	"Basalt flow terraces": [
		"Layer thickness",
		.2,
		4.5,
		"km"
	],
	"Subsurface heat vents": [
		"Thermal contrast",
		12,
		90,
		"K"
	],
	"Layered ice escarpments": [
		"Exposed depth",
		.3,
		5.8,
		"km"
	],
	"Buried brine signatures": [
		"Estimated depth",
		2,
		38,
		"km"
	],
	"Long-lived storm bands": [
		"Storm width",
		900,
		12e3,
		"km"
	],
	"Upper-atmosphere aurora": [
		"Emission altitude",
		300,
		1800,
		"km"
	],
	"Impact basin stratigraphy": [
		"Basin diameter",
		18,
		290,
		"km"
	],
	"Polar ice traps": [
		"Ice deposit depth",
		.1,
		2.8,
		"m"
	],
	"Fracture networks": [
		"Fracture length",
		12,
		180,
		"km"
	]
};
/** Stable estimates for a body. The caller controls which survey stage may reveal them. */
function getPlanetaryProfile(sectorSeed, node, poi) {
	if (poi.kind !== "planet" && poi.kind !== "moon") return null;
	const template = ENVIRONMENTS[poi.kind === "moon" ? "Moon" : [
		"Verdant",
		"Oceanic",
		"Basalt",
		"Cryo",
		"Gas"
	].find((k) => poi.subtitle.includes(k)) || "Basalt"];
	const random = mulberry32(hashSeed(`science:${sectorSeed}:${node.id}:${poi.id}`));
	const range = ([min, max]) => min + random() * (max - min);
	const atmosphere = template.atmospheres[Math.floor(random() * template.atmospheres.length)];
	const gravity = Number(range(template.gravity).toFixed(2));
	const temperature = Math.round(range(template.temperature));
	const feature = template.features[Math.floor(random() * template.features.length)];
	const [label, min, max, unit] = FEATURE_MEASUREMENTS[feature[0]];
	const measurement = `${label}: ${range([min, max]).toFixed(1)} ${unit}`;
	return {
		classification: template.classification,
		atmosphere,
		surfaceGravityG: gravity,
		temperatureK: temperature,
		feature: {
			name: feature[0],
			description: feature[1],
			measurement
		}
	};
}
// src/scripts/events.ts
function emitEvent(state, params) {
	const realNow = params.realTimeMs ?? Date.now();
	const simTimeMs = state.calendar?.simTimeMs ?? 0;
	const urgency = params.urgency ?? (params.severity === "critical" ? 95 : params.severity === "important" ? 50 : 15);
	if (params.dedupeKey) {
		const recent = state.events.find((e) => !e.acknowledged && e.title === params.title && realNow - e.realTimeMs < 15e3);
		if (recent) return recent;
	}
	const entry = {
		id: `evt-${realNow}-${state.events.length}-${Math.random().toString(36).slice(2, 6)}`,
		severity: params.severity,
		category: params.category,
		title: params.title,
		detail: params.detail,
		simTimeMs,
		realTimeMs: realNow,
		acknowledged: params.severity === "routine",
		urgency
	};
	state.events.unshift(entry);
	if (state.events.length > 120) state.events = state.events.slice(0, 120);
	if (params.severity === "critical" && state.calendar) state.calendar.pausedByCriticalEvent = true;
	return entry;
}
function getUnacknowledgedCriticalEvents(state) {
	return state.events.filter((e) => e.severity === "critical" && !e.acknowledged).sort((a, b) => b.urgency - a.urgency || b.realTimeMs - a.realTimeMs);
}
function getUnacknowledgedImportantEvents(state) {
	return state.events.filter((e) => e.severity === "important" && !e.acknowledged).sort((a, b) => b.realTimeMs - a.realTimeMs);
}
function acknowledgeEvent(state, eventId) {
	const evt = state.events.find((e) => e.id === eventId);
	if (evt) evt.acknowledged = true;
	if (getUnacknowledgedCriticalEvents(state).length === 0 && state.calendar) state.calendar.pausedByCriticalEvent = false;
}
function acknowledgeAllCriticalAndResume(state) {
	for (const evt of state.events) if (evt.severity === "critical") evt.acknowledged = true;
	if (state.calendar) state.calendar.pausedByCriticalEvent = false;
}
// src/scripts/goods.ts
var NON_CARGO_RESOURCES_CATALOG = {
	credits: {
		id: "credits",
		name: "Credits",
		economicClass: "special_non_cargo",
		unitLabel: "CR",
		description: "Frontier legal tender currency. Non-physical account ledger balance; cannot occupy cargo holds or warehouses."
	},
	data: {
		id: "data",
		name: "Research Data",
		economicClass: "special_non_cargo",
		unitLabel: "Data",
		description: "Telemetry, astrometric, and laboratory dataset. Non-cargo resource spent on upgrades, claims, and scientific fabrication."
	},
	darkMatter: {
		id: "darkMatter",
		name: "Dark Matter",
		economicClass: "special_non_cargo",
		unitLabel: "DM",
		description: "Exotic containment reserve harvested from rifts, Voidium refining, and sector jumps. Non-cargo strategic reserve."
	}
};
var GOODS_CATALOG = {
	rations: {
		id: "rations",
		name: "Frontier Rations",
		category: "good",
		economicClass: "consumable",
		rarity: "Common",
		classification: "Physical Consumable Cargo",
		origin: "Agrarian & Frontier Colony Hubs, Farms & Orbital Stations",
		productionMethod: "Farm processing from Hydro-Plants and Purified Water (2× Plants + 1× Water → 3× Rations)",
		baseCredits: 18,
		weight: 1,
		color: "#e6b87d",
		description: "Vacuum-sealed nutrient blocks built to survive multi-sector transit.",
		usage: "Feeds shipboard crew (+Morale) and provisions newly settled planet outposts.",
		refineData: 0,
		refineDm: 0
	},
	water: {
		id: "water",
		name: "Purified Water",
		category: "good",
		economicClass: "raw_resource",
		rarity: "Common",
		classification: "Physical Raw Resource Cargo",
		origin: "Planetary Cryo-Deposits, Water Extractors & Orbital Stations",
		productionMethod: "Glacial/subsurface water extraction & closed-loop de-ionized filtration",
		baseCredits: 16,
		weight: 1,
		color: "#6ec7f8",
		description: "De-ionized cryo-melt essential for life support, chemical synthesis, and hydroponic domes.",
		usage: "Supplies Farms, Chemical Plants, crew hydration (+Morale), and colony outposts.",
		refineData: 0,
		refineDm: 0
	},
	plants: {
		id: "plants",
		name: "Hydro-Plants",
		category: "good",
		economicClass: "intermediate_material",
		rarity: "Uncommon",
		classification: "Physical Bio-Feedstock Cargo",
		origin: "Agrarian & Medical Colony Bio-Domes & Farms",
		productionMethod: "Aeroponic & misted cultivation (2× Water + 1× Volatile Gas → 3× Hydro-Plants)",
		baseCredits: 32,
		weight: 1,
		color: "#5eead4",
		description: "Bio-engineered oxygenating flora that feed Ration & Pharmaceutical manufacturing.",
		usage: "Input for Frontier Rations and Med-Kits, plus boosts Crew XP & Morale in transit.",
		refineData: 2,
		refineDm: 0
	},
	vitamins: {
		id: "vitamins",
		name: "Bio-Vitamins",
		category: "good",
		economicClass: "consumable",
		rarity: "Uncommon",
		classification: "Physical Medical Consumable Cargo",
		origin: "Medical & Research Hubs, Orbital & Research Stations",
		productionMethod: "Biochemical extraction & zero-G micro-encapsulation labs",
		baseCredits: 38,
		weight: 1,
		color: "#a3e635",
		description: "Micro-dose radiation countermeasures and zero-G metabolic stabilizers.",
		usage: "Restores +18 Crew HP & +20 Morale; high demand in Asteroid Mining hubs.",
		refineData: 2,
		refineDm: 0
	},
	medicines: {
		id: "medicines",
		name: "Med-Kits & Pharms",
		category: "good",
		economicClass: "consumable",
		rarity: "Rare",
		classification: "Physical Medical Consumable Cargo",
		origin: "Medical Colony Trauma Labs & Pharmaceutical Facilities",
		productionMethod: "Sterile pharmaceutical synthesis (2× Plants + 1× Industrial Chemicals + 1× Water → 2× Medicines)",
		baseCredits: 64,
		weight: 1,
		color: "#f472b6",
		description: "Field trauma packs, cryo-stabilizers, and anti-spore pharmaceuticals.",
		usage: "Fully heals injured crew (+45 HP), provisions hazardous colonies, and yields top trade margins.",
		refineData: 4,
		refineDm: 0
	},
	stardust_ore: {
		id: "stardust_ore",
		name: "Stardust Ore",
		category: "mineral",
		economicClass: "raw_resource",
		rarity: "Common",
		classification: "Physical Raw Mineral Resource",
		origin: "Natural Asteroid Belts, Planetary Deposits & Mining Facilities",
		productionMethod: "Cutter-beam extraction & surface Mining rigs from finite mineral deposits",
		baseCredits: 24,
		weight: 1,
		color: "#ffd166",
		description: "Luminous silicate ore mined from asteroid belts and rocky crusts.",
		usage: "Smelts into Ferronium inside Refineries (2× Stardust Ore → 1× Ferronium) or sells to industrial buyers.",
		refineData: 1,
		refineDm: 0
	},
	volatile_gas: {
		id: "volatile_gas",
		name: "Volatile Gas",
		category: "good",
		economicClass: "raw_resource",
		rarity: "Common",
		classification: "Physical Raw Atmospheric Resource",
		origin: "Gas Giants, Cryo-Moons, Atmospheric Harvesters & Nebula Drifts",
		productionMethod: "Upper-atmosphere condensation skimming and pressurized cryo-bottling",
		baseCredits: 22,
		weight: 1,
		color: "#7dd3fc",
		description: "Pressurized nitrogen, ammonia, and noble-gas feedstock harvested from gas envelopes.",
		usage: "Essential industrial feedstock for Chemical Plants (Industrial Chemicals) and Hydro-Plant bio-domes.",
		refineData: 1,
		refineDm: 0
	},
	sparklight: {
		id: "sparklight",
		name: "Sparklight",
		category: "mineral",
		economicClass: "raw_resource",
		rarity: "Uncommon",
		classification: "Physical Crystalline Raw Resource",
		origin: "Asteroid Belts, Crystalline Veins & Mining Stations",
		productionMethod: "Resonance harvesting from photonic crystal asteroid and lunar veins",
		baseCredits: 46,
		weight: 1,
		color: "#64f4df",
		description: "Photonic crystal filaments that pulse inside warp-lens optics and photonic wafers.",
		usage: "Feeds Photonic Circuit fabs, upgrades Scanners & Reactor Coils, or sells to Electronics buyers.",
		refineData: 4,
		refineDm: 0
	},
	ferronium: {
		id: "ferronium",
		name: "Ferronium",
		category: "mineral",
		economicClass: "intermediate_material",
		rarity: "Uncommon",
		classification: "Physical Refined Structural Alloy",
		origin: "Station Refineries, Outpost Smelters & Industrial Hubs",
		productionMethod: "High-heat smelting (2× Stardust Ore → 1× Ferronium) inside Refineries",
		baseCredits: 52,
		weight: 2,
		color: "#94b8e8",
		description: "High-tensile structural alloy smelted from raw Stardust Ore.",
		usage: "Feeds Precision Alloys & Photonic Circuits, claims Stations, patches Hulls, and expands Outposts.",
		refineData: 2,
		refineDm: 0
	},
	rarium: {
		id: "rarium",
		name: "Rarium",
		category: "mineral",
		economicClass: "raw_resource",
		rarity: "Rare",
		classification: "Physical Rare-Earth Raw Resource",
		origin: "Deep Asteroid Veins, High-Density Moons & Heavy Mining Stations",
		productionMethod: "Deep-crust isotope extraction from high-tier geological deposits",
		baseCredits: 98,
		weight: 2,
		color: "#ffb469",
		description: "Dense rare-earth ore prized by Alloy Foundries and Research Citadels.",
		usage: "Alloyed with Ferronium in Alloy Foundries (2× Ferronium + 1× Rarium → 2× Precision Alloys).",
		refineData: 6,
		refineDm: 0
	},
	aetherium: {
		id: "aetherium",
		name: "Aetherium",
		category: "mineral",
		economicClass: "raw_resource",
		rarity: "Epic",
		classification: "Physical Sub-Space Raw Resource",
		origin: "Outer-Sector Veins, Anomaly Belts & Deep Research Outposts",
		productionMethod: "Phase-stabilized extraction inside deep-sector anomalies and outer mineral belts",
		baseCredits: 168,
		weight: 2,
		color: "#b78cff",
		description: "Phase-resonant mineral lattice humming with sub-space harmonics.",
		usage: "Key deep-space material for high-margin trade, high-tier research analysis, and warp research.",
		refineData: 12,
		refineDm: 0
	},
	voidium: {
		id: "voidium",
		name: "Voidium",
		category: "mineral",
		economicClass: "raw_resource",
		rarity: "Legendary",
		classification: "Physical Singularity Raw Resource",
		origin: "Deep-Sector Belts, Void Rifts & High-Hazard Deposits",
		productionMethod: "Containment harvesting inside deep-sector anomalies and outer Void Rifts",
		baseCredits: 295,
		weight: 3,
		color: "#ff7a7a",
		description: "Ultra-rare singularity isotope harvested from deep-sector belts and rifts.",
		usage: "Commands premier Citadel trade prices and supports Dark Matter / high-energy research.",
		refineData: 16,
		refineDm: 1
	},
	industrial_chemicals: {
		id: "industrial_chemicals",
		name: "Industrial Chemicals",
		category: "good",
		economicClass: "intermediate_material",
		rarity: "Uncommon",
		classification: "Physical Intermediate Material",
		origin: "Chemical Plants, Refinery Complexes & Industrial Hubs",
		productionMethod: "Catalytic synthesis (2× Water + 1× Volatile Gas → 2× Industrial Chemicals)",
		baseCredits: 48,
		weight: 1,
		color: "#38bdf8",
		description: "Stabilized etching solvents, electrolytes, and medical synthesis reagents.",
		usage: "Core intermediate input for Photonic Circuits and Med-Kits & Pharmaceuticals.",
		refineData: 2,
		refineDm: 0
	},
	precision_alloys: {
		id: "precision_alloys",
		name: "Precision Alloys",
		category: "good",
		economicClass: "intermediate_material",
		rarity: "Rare",
		classification: "Physical Intermediate Material",
		origin: "Alloy Foundries & Advanced Orbital Yards",
		productionMethod: "Vacuum-forging (2× Ferronium + 1× Rarium → 2× Precision Alloys)",
		baseCredits: 118,
		weight: 2,
		color: "#cbd5e1",
		description: "Micro-laminated zero-G structural plates engineered to survive extreme torsion.",
		usage: "Required by Component Manufacturers (2× Precision Alloys + 1× Photonic Circuits → 1× Ship Components).",
		refineData: 3,
		refineDm: 0
	},
	photonic_circuits: {
		id: "photonic_circuits",
		name: "Photonic Circuits",
		category: "good",
		economicClass: "finished_good",
		rarity: "Rare",
		classification: "Physical Finished Electronics",
		origin: "Electronics Factories & Orbital Research Complexes",
		productionMethod: "Cleanroom fabrication (1× Sparklight + 1× Ferronium + 1× Industrial Chemicals → 2× Photonic Circuits)",
		baseCredits: 96,
		weight: 1,
		color: "#22d3ee",
		description: "Optical logic boards routing warp telemetry and industrial automation buses.",
		usage: "Finished electronic goods traded at hubs and assembled into Ship Components.",
		refineData: 4,
		refineDm: 0
	},
	ship_components: {
		id: "ship_components",
		name: "Ship Components",
		category: "good",
		economicClass: "component_equipment",
		rarity: "Epic",
		classification: "Physical Component & Equipment",
		origin: "Component Manufacturers & Dockyard Industrial Stations",
		productionMethod: "Precision assembly (2× Precision Alloys + 1× Photonic Circuits → 1× Ship Components)",
		baseCredits: 365,
		weight: 3,
		color: "#fb923c",
		description: "Pre-calibrated thruster gimbals, bus regulators, and bulkhead assemblies.",
		usage: "High-value industrial equipment for dockyard contracts, facility outfitting, and flagship bays.",
		refineData: 6,
		refineDm: 0
	},
	mining_rig: {
		id: "mining_rig",
		name: "Surface Mining Rig",
		category: "good",
		economicClass: "component_equipment",
		rarity: "Rare",
		classification: "Deployable Equipment",
		origin: "Industrial markets",
		productionMethod: "Purchased at commercial markets",
		baseCredits: 280,
		weight: 3,
		color: "#e6b66a",
		description: "A compact deployable rig for extracting surveyed mineral deposits.",
		usage: "Deploy at a surveyed ore site. Upgrade with ship components and precision alloys.",
		refineData: 0,
		refineDm: 0
	}
};
var GOODS_LIST = Object.values(GOODS_CATALOG);
GOODS_LIST.filter((g) => g.category === "good");
GOODS_LIST.filter((g) => g.category === "mineral");
function isValidPhysicalGoodId(id) {
	return Object.prototype.hasOwnProperty.call(GOODS_CATALOG, id);
}
function isNonCargoResourceId(id) {
	return Object.prototype.hasOwnProperty.call(NON_CARGO_RESOURCES_CATALOG, id);
}
function sanitizePhysicalGoodsMap(raw, allowFractional = false) {
	const out = {};
	if (!raw || typeof raw !== "object") return out;
	for (const [key, val] of Object.entries(raw)) {
		if (!isValidPhysicalGoodId(key)) continue;
		const qty = Number(val);
		if (Number.isFinite(qty) && qty > 0) out[key] = allowFractional ? Number(qty.toFixed(4)) : Math.floor(qty);
	}
	return out;
}
function getGoodDef(id) {
	return GOODS_CATALOG[id];
}
function goodIconSvg(id, size = 16) {
	const c = GOODS_CATALOG[id]?.color || "#9ec5ff";
	let shape = "";
	switch (id) {
		case "rations":
			shape = `
        <rect x="4" y="5" width="16" height="14" rx="3" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <line x1="8" y1="10" x2="16" y2="10" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="8" y1="14" x2="13" y2="14" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      `;
			break;
		case "water":
			shape = `
        <path d="M12 3.5C12 3.5 6 10.6 6 14.5C6 18.1 8.7 20.5 12 20.5C15.3 20.5 18 18.1 18 14.5C18 10.6 12 3.5 12 3.5Z" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M9.6 14.2C9.6 15.8 10.6 17 12 17.3" stroke="#e6f7ff" stroke-width="1.4" stroke-linecap="round"/>
      `;
			break;
		case "volatile_gas":
			shape = `
        <rect x="7" y="5" width="10" height="15" rx="4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <path d="M10 3.5H14M9 11C10.5 9.8 13.5 12.2 15 11" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>
      `;
			break;
		case "plants":
			shape = `
        <path d="M12 20V11" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M12 13C7.2 13 5 10 5 6C9.2 6 12 8.2 12 13Z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M12 11C12 6.8 15 4.8 19 4.8C19 9 16.5 11 12 11Z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
			break;
		case "vitamins":
			shape = `
        <g transform="rotate(-35 12 12)">
          <rect x="6" y="8" width="12" height="8" rx="4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
          <line x1="12" y1="8" x2="12" y2="16" stroke="${c}" stroke-width="1.6"/>
          <path d="M8 10.5H10.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>
        </g>
      `;
			break;
		case "medicines":
			shape = `
        <rect x="4" y="4" width="16" height="16" rx="4" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.8"/>
        <path d="M12 7.5V16.5M7.5 12H16.5" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>
      `;
			break;
		case "stardust_ore":
			shape = `
        <polygon points="12,3.5 19,8 17.5,17 10,20.5 5,15.5 6.5,7.5" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <polyline points="6.5,7.5 12,11.5 19,8" fill="none" stroke="${c}" stroke-width="1.2"/>
        <circle cx="15" cy="14" r="1.2" fill="#fff7d6"/>
      `;
			break;
		case "sparklight":
			shape = `
        <polygon points="12,2.5 14.8,9.2 21.5,12 14.8,14.8 12,21.5 9.2,14.8 2.5,12 9.2,9.2" fill="${c}" fill-opacity="0.26" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="2.1" fill="#e6fffb"/>
      `;
			break;
		case "ferronium":
			shape = `
        <polygon points="5,15.5 8,7.5 16,7.5 19,15.5" fill="${c}" fill-opacity="0.26" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="7.5" y1="11.5" x2="16.5" y2="11.5" stroke="${c}" stroke-width="1.3"/>
        <circle cx="9.2" cy="14" r="1" fill="#e6f2ff"/>
        <circle cx="14.8" cy="14" r="1" fill="#e6f2ff"/>
      `;
			break;
		case "rarium":
			shape = `
        <polygon points="12,3.5 18.5,10 15.5,20 8.5,20 5.5,10" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="12,6.5 15,11 12,17 9,11" fill="${c}" fill-opacity="0.35"/>
      `;
			break;
		case "aetherium":
			shape = `
        <polygon points="12,3 17,12 12,21 7,12" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <ellipse cx="12" cy="12" rx="9" ry="3.4" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(-24 12 12)"/>
      `;
			break;
		case "voidium":
			shape = `
        <circle cx="12" cy="12" r="5" fill="#180a16" stroke="${c}" stroke-width="2"/>
        <circle cx="12" cy="12" r="8.8" fill="none" stroke="${c}" stroke-width="1.3" stroke-dasharray="3 2.5"/>
        <circle cx="12" cy="12" r="2.1" fill="${c}"/>
      `;
			break;
		case "industrial_chemicals":
			shape = `
        <path d="M9.5 4H14.5M10.5 4V8.5L6.5 17.5C6.1 18.5 6.8 19.5 7.9 19.5H16.1C17.2 19.5 17.9 18.5 17.5 17.5L13.5 8.5V4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
        <line x1="8.2" y1="15" x2="15.8" y2="15" stroke="${c}" stroke-width="1.5"/>
      `;
			break;
		case "precision_alloys":
			shape = `
        <polygon points="6,6 18,6 16,11 4,11" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="8,13 20,13 18,18 6,18" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
			break;
		case "photonic_circuits":
			shape = `
        <rect x="6" y="6" width="12" height="12" rx="2" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.7"/>
        <rect x="9.5" y="9.5" width="5" height="5" fill="${c}" fill-opacity="0.45"/>
        <path d="M9 3.5V6M15 3.5V6M9 18V20.5M15 18V20.5M3.5 9H6M3.5 15H6M18 9H20.5M18 15H20.5" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>
      `;
			break;
		case "ship_components":
			shape = `
        <circle cx="12" cy="12" r="4.5" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <path d="M12 3.5V6.5M12 17.5V20.5M3.5 12H6.5M17.5 12H20.5M6 6L8.2 8.2M15.8 15.8L18 18M18 6L15.8 8.2M8.2 15.8L6 18" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      `;
			break;
		case "mining_rig": shape = `<path d="M5 18H19V21H5ZM8 17 10 5H14L16 17ZM9 11H15M10 7H14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`;
	}
	return `<svg class="good-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" data-good-icon="${id}">${shape}</svg>`;
}
function goodIllustrationSvg(id, size = 64) {
	const color = GOODS_CATALOG[id].color;
	const gradient = `resource-art-${id}-${size}`;
	return `<svg class="resource-illustration" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="${gradient}">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="28" r="30" fill="url(#${gradient})"/>
    <path d="M11 47 32 39 53 47 32 55Z" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-opacity="0.42"/>
    <path d="M17 48 32 43 47 48" fill="none" stroke="${color}" stroke-opacity="0.35"/>
    ${goodIconSvg(id, 38).replace("<svg ", "<svg x=\"13\" y=\"9\" ")}
  </svg>`;
}
var RIG_RATES = [
	0,
	.1,
	.2,
	.4,
	.8
];
function getSurfaceRigs(poi) {
	return [...poi.surfaceRig ? [poi.surfaceRig] : [], ...poi.surfaceRigs ?? []];
}
function advanceSurfaceRig(poi, dtSimMs, state, nodeId) {
	for (const rig of getSurfaceRigs(poi)) advanceRig(poi, rig, dtSimMs, state, nodeId);
}
function advanceRig(poi, rig, dtSimMs, state, nodeId) {
	if (!rig || dtSimMs <= 0) return;
	const deposit = poi.deposits?.find((item) => item.id === rig.depositId);
	if (!deposit) {
		rig.enabled = false;
		return;
	}
	const ref = state && nodeId !== void 0 && poi.hub?.outpostSettled ? {
		kind: "outpost",
		depth: state.sector.depth,
		nodeId,
		poiId: poi.id
	} : null;
	const view = state && ref ? getLocationInventoryView(state, ref) : null;
	if (state && ref && view && rig.stored > 0) {
		const moved = addGoodToLocation(state, ref, deposit.resourceId, rig.stored).added;
		rig.stored -= moved;
	}
	if (!rig.enabled) return;
	if (deposit.depleted || deposit.remainingQuantity <= 0) {
		rig.enabled = false;
		return;
	}
	const updatedView = state && ref ? getLocationInventoryView(state, ref) : null;
	const outpostRoom = updatedView ? Math.floor(Math.max(0, updatedView.maxCapacity - updatedView.usedCapacity) / getGoodDef(deposit.resourceId).weight) : 0;
	const room = Math.max(0, 40 - rig.stored) + outpostRoom;
	if (!room) return;
	const amount = rig.progress + RIG_RATES[rig.tier] * dtSimMs / realSecToStarwardMsAt1x(60);
	const units = Math.min(Math.floor(amount + 1e-9), room, deposit.remainingQuantity);
	if (units > 0) {
		deposit.remainingQuantity -= units;
		const delivered = state && ref ? addGoodToLocation(state, ref, deposit.resourceId, units).added : 0;
		rig.stored += units - delivered;
		if (deposit.remainingQuantity <= 0) {
			deposit.depleted = true;
			deposit.surveyState = "depleted";
			rig.enabled = false;
		}
	}
	rig.progress = units >= room || !rig.enabled ? 0 : Math.max(0, Math.min(.999999, amount - units));
}
// src/scripts/industry.ts
var FACILITY_TYPE_CATALOG = {
	mine: {
		type: "mine",
		label: "Extraction Mine",
		requiredCapabilities: ["ordinary_engineering"],
		providedCapabilities: [],
		baseEnergyDemandMw: 6,
		baseInputCap: 24,
		baseOutputCap: 48,
		description: "Deep-drill extraction rig drawing raw minerals from planetary or asteroid deposits."
	},
	water_extractor: {
		type: "water_extractor",
		label: "Cryo-Water Extractor",
		requiredCapabilities: ["ordinary_engineering"],
		providedCapabilities: [],
		baseEnergyDemandMw: 4,
		baseInputCap: 16,
		baseOutputCap: 48,
		description: "Subsurface glacial melter and vapor condenser drawing Purified Water."
	},
	atmospheric_harvester: {
		type: "atmospheric_harvester",
		label: "Atmospheric Gas Harvester",
		requiredCapabilities: ["ordinary_engineering"],
		providedCapabilities: [],
		baseEnergyDemandMw: 5,
		baseInputCap: 16,
		baseOutputCap: 48,
		description: "Cryo-skimmer extracting Volatile Gas from dense atmospheres and gas envelopes."
	},
	refinery: {
		type: "refinery",
		label: "Ore Refinery & Smelter",
		requiredCapabilities: ["refinery"],
		providedCapabilities: ["refinery"],
		baseEnergyDemandMw: 8,
		baseInputCap: 48,
		baseOutputCap: 48,
		description: "High-heat furnace smelting raw Stardust Ore into structural Ferronium alloy."
	},
	alloy_foundry: {
		type: "alloy_foundry",
		label: "Precision Alloy Foundry",
		requiredCapabilities: ["advanced_engineering"],
		providedCapabilities: ["advanced_engineering"],
		baseEnergyDemandMw: 10,
		baseInputCap: 48,
		baseOutputCap: 48,
		description: "Zero-G vacuum forge bonding Ferronium and Rarium into Precision Alloys."
	},
	chemical_plant: {
		type: "chemical_plant",
		label: "Catalytic Chemical Plant",
		requiredCapabilities: ["refinery"],
		providedCapabilities: [],
		baseEnergyDemandMw: 7,
		baseInputCap: 40,
		baseOutputCap: 48,
		description: "Closed-loop synthesizer reacting Water and Volatile Gas into Industrial Chemicals."
	},
	electronics_factory: {
		type: "electronics_factory",
		label: "Photonic Electronics Factory",
		requiredCapabilities: ["advanced_engineering"],
		providedCapabilities: [],
		baseEnergyDemandMw: 9,
		baseInputCap: 44,
		baseOutputCap: 44,
		description: "Optical cleanroom fabricating Photonic Circuits from Sparklight, Ferronium, and Chemicals."
	},
	component_manufacturer: {
		type: "component_manufacturer",
		label: "Component Assembly Bay",
		requiredCapabilities: ["advanced_engineering"],
		providedCapabilities: [],
		baseEnergyDemandMw: 12,
		baseInputCap: 54,
		baseOutputCap: 48,
		description: "Heavy dockyard assembly plant combining Precision Alloys and Photonic Circuits into Ship Components."
	},
	farm: {
		type: "farm",
		label: "Hydroponic Bio-Dome Farm",
		requiredCapabilities: ["ordinary_engineering"],
		providedCapabilities: ["outpost_fab"],
		baseEnergyDemandMw: 5,
		baseInputCap: 40,
		baseOutputCap: 48,
		description: "Aeroponic bio-dome cultivating Hydro-Plants and sealing Frontier Rations."
	},
	pharmaceutical_facility: {
		type: "pharmaceutical_facility",
		label: "Pharmaceutical Lab",
		requiredCapabilities: ["research_lab"],
		providedCapabilities: [],
		baseEnergyDemandMw: 7,
		baseInputCap: 40,
		baseOutputCap: 40,
		description: "Sterile biotech lab formulating Med-Kits & Pharms from Hydro-Plants, Chemicals, and Water."
	},
	research_facility: {
		type: "research_facility",
		label: "Science & Assay Facility",
		requiredCapabilities: ["research_lab"],
		providedCapabilities: ["research_lab"],
		baseEnergyDemandMw: 6,
		baseInputCap: 32,
		baseOutputCap: 32,
		description: "Laboratory processing exotic mineral samples into verified Research Data and evaluating Research Reports."
	},
	storage_facility: {
		type: "storage_facility",
		label: "Logistics Depot",
		requiredCapabilities: [],
		providedCapabilities: [],
		baseEnergyDemandMw: 1,
		baseInputCap: 32,
		baseOutputCap: 32,
		description: "Pressurized bulk storage annex."
	}
};
var PRODUCTION_RECIPES = [
	{
		id: "ferronium_smelting",
		title: "Ferronium Smelting",
		facilityType: "refinery",
		requiredCapabilities: ["refinery"],
		inputs: { stardust_ore: 2 },
		outputs: { ferronium: 1 },
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 8,
		description: "Smelts 2× Stardust Ore into 1× Ferronium."
	},
	{
		id: "precision_alloy_mfg",
		title: "Precision Alloy Manufacturing",
		facilityType: "alloy_foundry",
		requiredCapabilities: ["advanced_engineering"],
		inputs: {
			ferronium: 2,
			rarium: 1
		},
		outputs: { precision_alloys: 2 },
		durationSimMs: 3 * STARWARD_HOUR_MS,
		energyDemandMw: 10,
		description: "Alloys 2× Ferronium + 1× Rarium into 2× Precision Alloys."
	},
	{
		id: "industrial_chem_synth",
		title: "Industrial Chemical Synthesis",
		facilityType: "chemical_plant",
		requiredCapabilities: ["refinery"],
		inputs: {
			water: 2,
			volatile_gas: 1
		},
		outputs: { industrial_chemicals: 2 },
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 7,
		description: "Synthesizes 2× Water + 1× Volatile Gas into 2× Industrial Chemicals."
	},
	{
		id: "photonic_circuit_mfg",
		title: "Photonic Circuit Manufacturing",
		facilityType: "electronics_factory",
		requiredCapabilities: ["advanced_engineering"],
		inputs: {
			sparklight: 1,
			ferronium: 1,
			industrial_chemicals: 1
		},
		outputs: { photonic_circuits: 2 },
		durationSimMs: 3 * STARWARD_HOUR_MS,
		energyDemandMw: 9,
		description: "Fabricates 1× Sparklight + 1× Ferronium + 1× Industrial Chemicals into 2× Photonic Circuits."
	},
	{
		id: "ship_component_mfg",
		title: "Ship Component Manufacturing",
		facilityType: "component_manufacturer",
		requiredCapabilities: ["advanced_engineering"],
		inputs: {
			precision_alloys: 2,
			photonic_circuits: 1
		},
		outputs: { ship_components: 1 },
		durationSimMs: 4 * STARWARD_HOUR_MS,
		energyDemandMw: 12,
		description: "Assembles 2× Precision Alloys + 1× Photonic Circuits into 1× Ship Components."
	},
	{
		id: "medicine_prod",
		title: "Medicine Production",
		facilityType: "pharmaceutical_facility",
		requiredCapabilities: ["research_lab"],
		inputs: {
			plants: 2,
			industrial_chemicals: 1,
			water: 1
		},
		outputs: { medicines: 2 },
		durationSimMs: 3 * STARWARD_HOUR_MS,
		energyDemandMw: 7,
		description: "Compounds 2× Hydro-Plants + 1× Industrial Chemicals + 1× Water into 2× Med-Kits & Pharms."
	},
	{
		id: "plant_prod",
		title: "Hydro-Plant Cultivation",
		facilityType: "farm",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {
			water: 2,
			volatile_gas: 1
		},
		outputs: { plants: 3 },
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 5,
		description: "Cultivates 2× Water + 1× Volatile Gas into 3× Hydro-Plants."
	},
	{
		id: "ration_prod",
		title: "Frontier Ration Processing",
		facilityType: "farm",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {
			plants: 2,
			water: 1
		},
		outputs: { rations: 3 },
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 5,
		description: "Processes 2× Hydro-Plants + 1× Water into 3× Frontier Rations."
	},
	{
		id: "extract_stardust_ore",
		title: "Stardust Ore Extraction",
		facilityType: "mine",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {},
		outputs: { stardust_ore: 3 },
		usesDepositResource: "stardust_ore",
		depositUnitsPerCycle: 3,
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 6,
		description: "Extracts 3× Stardust Ore from a surveyed local mineral deposit."
	},
	{
		id: "extract_sparklight",
		title: "Sparklight Crystal Mining",
		facilityType: "mine",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {},
		outputs: { sparklight: 2 },
		usesDepositResource: "sparklight",
		depositUnitsPerCycle: 2,
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 6,
		description: "Harvests 2× Sparklight crystals from a surveyed vein."
	},
	{
		id: "extract_rarium",
		title: "Rarium Deep Extraction",
		facilityType: "mine",
		requiredCapabilities: ["advanced_engineering"],
		inputs: {},
		outputs: { rarium: 2 },
		usesDepositResource: "rarium",
		depositUnitsPerCycle: 2,
		durationSimMs: 3 * STARWARD_HOUR_MS,
		energyDemandMw: 8,
		description: "Extracts 2× Rarium from a rare-earth deposit."
	},
	{
		id: "extract_water",
		title: "Cryo-Water Extraction",
		facilityType: "water_extractor",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {},
		outputs: { water: 4 },
		usesDepositResource: "water",
		depositUnitsPerCycle: 4,
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 4,
		description: "Pumps 4× Purified Water from a glacial or subsurface aquifer."
	},
	{
		id: "extract_volatile_gas",
		title: "Volatile Gas Harvesting",
		facilityType: "atmospheric_harvester",
		requiredCapabilities: ["ordinary_engineering"],
		inputs: {},
		outputs: { volatile_gas: 3 },
		usesDepositResource: "volatile_gas",
		depositUnitsPerCycle: 3,
		durationSimMs: 2 * STARWARD_HOUR_MS,
		energyDemandMw: 5,
		description: "Condenses 3× Volatile Gas from an atmospheric or belt deposit."
	},
	{
		id: "research_mineral_assay",
		title: "Powered Mineral Assay",
		facilityType: "research_facility",
		requiredCapabilities: ["research_lab"],
		inputs: {
			sparklight: 1,
			industrial_chemicals: 1
		},
		outputs: {},
		dataOutput: 12,
		isResearchAnalysis: true,
		durationSimMs: 3 * STARWARD_HOUR_MS,
		energyDemandMw: 6,
		description: "Consumes 1× Sparklight + 1× Industrial Chemicals inside a powered lab to generate +12 Research Data."
	}
];
function getProductionRecipe(recipeId) {
	return PRODUCTION_RECIPES.find((r) => r.id === recipeId);
}
function getRecipesForFacilityType(facilityType) {
	return PRODUCTION_RECIPES.filter((r) => r.facilityType === facilityType);
}
function getBufferUsedUnits(buffer) {
	if (!buffer) return 0;
	let total = 0;
	for (const [k, raw] of Object.entries(buffer)) {
		if (!isValidPhysicalGoodId(k)) continue;
		const qty = Math.max(0, Math.floor(Number(raw) || 0));
		if (qty > 0) total += qty * getGoodDef(k).weight;
	}
	return total;
}
function getRecipeOutputWeight(recipe) {
	let w = 0;
	for (const [k, raw] of Object.entries(recipe.outputs)) {
		if (!isValidPhysicalGoodId(k)) continue;
		w += Math.max(0, Math.floor(Number(raw) || 0)) * getGoodDef(k).weight;
	}
	return w;
}
function generatePoiDeposits(sectorSeed, depth, node, poi) {
	if (poi.kind !== "planet" && poi.kind !== "moon" && poi.kind !== "asteroids" && poi.kind !== "deposit") return [];
	const rng = mulberry32(hashSeed(`${sectorSeed}:${depth}:${node.id}:${poi.id}:deposits`));
	const deposits = [];
	const depthScale = 1 + (depth - 1) * .28;
	const makeDeposit = (idx, resourceId, baseQty, difficulty, baseRate, suitableFacilityTypes, requiredCapabilities, surveyState = "unscanned") => {
		const qty = Math.max(12, Math.round(baseQty * (.85 + rng() * .45) * depthScale * Math.max(.8, poi.yieldMult)));
		const quality = Number((.8 + rng() * .55 + (depth - 1) * .08).toFixed(2));
		return {
			id: `dep:${poi.id}:${idx}:${resourceId}`,
			poiId: poi.id,
			resourceId,
			initialQuantity: qty,
			remainingQuantity: qty,
			quality,
			difficulty,
			baseRatePerCycle: baseRate,
			surveyState: poi.explored ? "surveyed" : surveyState,
			depleted: false,
			suitableFacilityTypes,
			requiredCapabilities
		};
	};
	if (poi.kind === "asteroids") {
		deposits.push(makeDeposit(0, "stardust_ore", 85, 1, 3, ["mine"], ["ordinary_engineering"], "sensor_detected"), makeDeposit(1, "sparklight", 36, 2, 2, ["mine"], ["ordinary_engineering"], "sensor_detected"));
		if (rng() > .35 || depth >= 2) deposits.push(makeDeposit(2, "rarium", 24, 3, 2, ["mine"], ["advanced_engineering"], "unscanned"));
		if (depth >= 2 && (node.biome === "Void Rift" || rng() > .6)) deposits.push(makeDeposit(3, "voidium", 12, 4, 1, ["mine"], ["advanced_engineering"], "unscanned"));
		return deposits;
	}
	if (poi.kind === "deposit") {
		const res = node.biome === "Dark Matter Vein" || node.biome === "Void Rift" ? rng() > .55 ? "aetherium" : "rarium" : rng() > .5 ? "sparklight" : "stardust_ore";
		deposits.push(makeDeposit(0, res, res === "stardust_ore" ? 28 : 18, res === "stardust_ore" ? 1 : 2, 2, ["mine"], ["ordinary_engineering"], "sensor_detected"));
		return deposits;
	}
	if (poi.kind === "planet") {
		if (poi.hub) {
			const arch = poi.hub.archetype;
			if (arch === "Agrarian" || arch === "Medical") deposits.push(makeDeposit(0, "water", 95, 1, 4, ["water_extractor"], ["ordinary_engineering"]), makeDeposit(1, "volatile_gas", 65, 1, 3, ["atmospheric_harvester"], ["ordinary_engineering"]));
			else if (arch === "Industrial") deposits.push(makeDeposit(0, "stardust_ore", 90, 1, 3, ["mine"], ["ordinary_engineering"]), makeDeposit(1, "rarium", 32, 3, 2, ["mine"], ["advanced_engineering"]), makeDeposit(2, "water", 48, 1, 3, ["water_extractor"], ["ordinary_engineering"]));
			else if (arch === "Research") deposits.push(makeDeposit(0, "sparklight", 48, 2, 2, ["mine"], ["ordinary_engineering"]), makeDeposit(1, "volatile_gas", 55, 1, 3, ["atmospheric_harvester"], ["ordinary_engineering"]), makeDeposit(2, "aetherium", 18, 4, 1, ["mine"], ["advanced_engineering"]));
			else deposits.push(makeDeposit(0, "water", 70, 1, 4, ["water_extractor"], ["ordinary_engineering"]), makeDeposit(1, "stardust_ore", 75, 1, 3, ["mine"], ["ordinary_engineering"]));
		} else {
			const roll = rng();
			if (roll < .36) deposits.push(makeDeposit(0, "volatile_gas", 90, 1, 3, ["atmospheric_harvester"], ["ordinary_engineering"]), makeDeposit(1, "water", 65, 1, 4, ["water_extractor"], ["ordinary_engineering"]));
			else if (roll < .72) deposits.push(makeDeposit(0, "stardust_ore", 80, 1, 3, ["mine"], ["ordinary_engineering"]), makeDeposit(1, "water", 52, 1, 3, ["water_extractor"], ["ordinary_engineering"]));
			else deposits.push(makeDeposit(0, "stardust_ore", 72, 1, 3, ["mine"], ["ordinary_engineering"]), makeDeposit(1, "rarium", 28, 3, 2, ["mine"], ["advanced_engineering"]));
		}
		return deposits;
	}
	if (rng() < .45) deposits.push(makeDeposit(0, "water", 68, 1, 4, ["water_extractor"], ["ordinary_engineering"]), makeDeposit(1, "stardust_ore", 54, 1, 3, ["mine"], ["ordinary_engineering"]));
	else deposits.push(makeDeposit(0, "stardust_ore", 64, 1, 3, ["mine"], ["ordinary_engineering"]), makeDeposit(1, "sparklight", 26, 2, 2, ["mine"], ["ordinary_engineering"]));
	return deposits;
}
function createFacilityInstance(poi, facilityType, id, owner, operator, options = {}) {
	const def = FACILITY_TYPE_CATALOG[facilityType];
	const level = Math.max(1, options.level ?? 1);
	const scale = 1 + (level - 1) * .35;
	const defaultRecipe = PRODUCTION_RECIPES.find((r) => r.facilityType === facilityType)?.id ?? null;
	return {
		id,
		facilityType,
		label: options.label ?? def.label,
		locationPoiId: poi.id,
		level,
		enabled: options.enabled ?? true,
		operationalState: "idle",
		owner,
		operator,
		providedCapabilities: [...def.providedCapabilities],
		requiredCapabilities: [...def.requiredCapabilities],
		energyDemandMw: def.baseEnergyDemandMw,
		energyAllocatedMw: 0,
		powerRatio: 0,
		assignedCrewId: options.assignedCrewId ?? null,
		targetDepositId: options.targetDepositId ?? null,
		activeRecipeId: options.activeRecipeId !== void 0 ? options.activeRecipeId : defaultRecipe,
		inputBuffer: sanitizePhysicalGoodsMap(options.inputBuffer),
		outputBuffer: sanitizePhysicalGoodsMap(options.outputBuffer),
		inputCapacityUnits: Math.round(def.baseInputCap * scale),
		outputCapacityUnits: Math.round(def.baseOutputCap * scale),
		activeJob: null
	};
}
function isHeliosAnchorIds(depth, nodeId, poiId) {
	return depth === 1 && nodeId === 0 && (poiId === "poi-base-0" || poiId === "poi-0-station");
}
function buildDefaultOwnershipAndAccess(depth, nodeId, poi) {
	const isAnchor = isHeliosAnchorIds(depth, nodeId, poi.id);
	if (poi.kind === "base" && poi.station) {
		const st = poi.station;
		if (isAnchor) {
			const owner = {
				kind: "faction",
				id: "league",
				label: "Frontier Trade League"
			};
			return {
				ownership: {
					owner,
					operator: owner,
					claimable: false
				},
				accessPolicy: {
					dockingAllowed: true,
					tradeAllowed: true,
					storageRights: "leased_storage",
					facilityControlAllowed: false,
					serviceFeeMult: 1,
					reason: "Helios Anchor is operated by the Frontier Trade League with leased starter storage."
				}
			};
		}
		if (st.claimed) {
			const playerRef = {
				kind: "player",
				id: "player",
				label: "Starward Captain"
			};
			return {
				ownership: {
					owner: playerRef,
					operator: playerRef,
					claimable: false
				},
				accessPolicy: {
					dockingAllowed: true,
					tradeAllowed: true,
					storageRights: "owned",
					facilityControlAllowed: true,
					serviceFeeMult: .4
				}
			};
		}
		const legacyWarehouseQty = Object.values(st.warehouse || {}).reduce((acc, q) => acc + Math.max(0, Number(q) || 0), 0);
		const facOwner = {
			kind: "faction",
			id: st.faction,
			label: st.faction.toUpperCase()
		};
		return {
			ownership: {
				owner: facOwner,
				operator: facOwner,
				claimable: true
			},
			accessPolicy: {
				dockingAllowed: true,
				tradeAllowed: true,
				storageRights: legacyWarehouseQty > 0 ? "withdraw_only" : "none",
				facilityControlAllowed: false,
				serviceFeeMult: 1,
				reason: legacyWarehouseQty > 0 ? "Unclaimed station holds legacy cargo: withdraw only until station ownership is claimed." : `Claim ${poi.name} ownership to unlock warehouse storage and facility control.`
			}
		};
	}
	if (poi.kind === "planet" && poi.hub) {
		const hub = poi.hub;
		if (hub.outpostSettled) {
			const playerRef = {
				kind: "player",
				id: "player",
				label: "Starward Captain"
			};
			return {
				ownership: {
					owner: playerRef,
					operator: playerRef,
					claimable: false
				},
				accessPolicy: {
					dockingAllowed: false,
					tradeAllowed: Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered),
					storageRights: "owned",
					facilityControlAllowed: true,
					serviceFeeMult: 1
				}
			};
		}
		const facOwner = {
			kind: "faction",
			id: hub.faction,
			label: hub.faction.toUpperCase()
		};
		return {
			ownership: {
				owner: facOwner,
				operator: facOwner,
				claimable: true
			},
			accessPolicy: {
				dockingAllowed: false,
				tradeAllowed: Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered),
				storageRights: "none",
				facilityControlAllowed: false,
				serviceFeeMult: 1
			}
		};
	}
	return {
		ownership: {
			owner: {
				kind: "unclaimed",
				id: "unclaimed",
				label: "Unclaimed Frontier"
			},
			claimable: false
		},
		accessPolicy: {
			dockingAllowed: false,
			tradeAllowed: false,
			storageRights: "none",
			facilityControlAllowed: false,
			serviceFeeMult: 1
		}
	};
}
function buildDefaultLocationPower(poi) {
	if (poi.kind === "base" && poi.station) {
		const level = Math.max(1, poi.station.level);
		const supplyMw = 22 + (level - 1) * 10;
		const reserveMaxMwSec = 160 + (level - 1) * 60;
		return {
			supplyMw,
			demandMw: 0,
			allocatedMw: 0,
			powerRatio: 1,
			reserveMwSec: reserveMaxMwSec,
			reserveMaxMwSec,
			deficitMw: 0,
			operational: true
		};
	}
	if (poi.kind === "planet" && poi.hub?.outpostSettled) {
		const level = Math.max(1, poi.hub.outpostLevel);
		const supplyMw = 16 + (level - 1) * 8;
		const reserveMaxMwSec = 120 + (level - 1) * 40;
		return {
			supplyMw,
			demandMw: 0,
			allocatedMw: 0,
			powerRatio: 1,
			reserveMwSec: reserveMaxMwSec,
			reserveMaxMwSec,
			deficitMw: 0,
			operational: true
		};
	}
	if (poi.kind === "planet" && poi.hub) return {
		supplyMw: 20,
		demandMw: 0,
		allocatedMw: 0,
		powerRatio: 1,
		reserveMwSec: 120,
		reserveMaxMwSec: 120,
		deficitMw: 0,
		operational: true
	};
	return {
		supplyMw: 0,
		demandMw: 0,
		allocatedMw: 0,
		powerRatio: 0,
		reserveMwSec: 0,
		reserveMaxMwSec: 0,
		deficitMw: 0,
		operational: false
	};
}
function getStationFacilityBlueprints(specialty) {
	switch (specialty) {
		case "Mining": return [{
			type: "mine",
			recipeId: "extract_stardust_ore"
		}, {
			type: "refinery",
			recipeId: "ferronium_smelting"
		}];
		case "Refinery": return [
			{
				type: "refinery",
				recipeId: "ferronium_smelting"
			},
			{
				type: "chemical_plant",
				recipeId: "industrial_chem_synth"
			},
			{
				type: "alloy_foundry",
				recipeId: "precision_alloy_mfg"
			}
		];
		case "Orbital": return [
			{
				type: "farm",
				recipeId: "ration_prod"
			},
			{
				type: "refinery",
				recipeId: "ferronium_smelting"
			},
			{
				type: "component_manufacturer",
				recipeId: "ship_component_mfg"
			}
		];
		case "Research": return [{
			type: "research_facility",
			recipeId: "research_mineral_assay"
		}, {
			type: "electronics_factory",
			recipeId: "photonic_circuit_mfg"
		}];
	}
}
function getHubFacilityBlueprints(archetype) {
	switch (archetype) {
		case "Agrarian": return [
			{
				type: "water_extractor",
				recipeId: "extract_water"
			},
			{
				type: "farm",
				recipeId: "plant_prod"
			},
			{
				type: "farm",
				recipeId: "ration_prod"
			}
		];
		case "Industrial": return [
			{
				type: "mine",
				recipeId: "extract_stardust_ore"
			},
			{
				type: "refinery",
				recipeId: "ferronium_smelting"
			},
			{
				type: "alloy_foundry",
				recipeId: "precision_alloy_mfg"
			}
		];
		case "Medical": return [{
			type: "water_extractor",
			recipeId: "extract_water"
		}, {
			type: "pharmaceutical_facility",
			recipeId: "medicine_prod"
		}];
		case "Frontier": return [
			{
				type: "water_extractor",
				recipeId: "extract_water"
			},
			{
				type: "atmospheric_harvester",
				recipeId: "extract_volatile_gas"
			},
			{
				type: "farm",
				recipeId: "ration_prod"
			}
		];
		case "Research": return [{
			type: "research_facility",
			recipeId: "research_mineral_assay"
		}, {
			type: "electronics_factory",
			recipeId: "photonic_circuit_mfg"
		}];
	}
}
function generatePoiFacilities(depth, nodeId, poi, ownership) {
	const facilities = [];
	const isAnchor = isHeliosAnchorIds(depth, nodeId, poi.id);
	if (poi.kind === "base" && poi.station) {
		const owner = ownership.owner;
		const operator = ownership.operator ?? owner;
		getStationFacilityBlueprints(poi.station.specialty).forEach((bp, idx) => {
			const fid = `fac:${poi.id}:${idx}:${bp.type}`;
			facilities.push(createFacilityInstance(poi, bp.type, fid, owner, operator, {
				level: poi.station.level,
				enabled: true,
				activeRecipeId: bp.recipeId,
				assignedCrewId: idx === 0 ? poi.station.assignedCrewId : null,
				label: `${poi.name} ${FACILITY_TYPE_CATALOG[bp.type].label}`
			}));
		});
		if (isAnchor) facilities.push(createFacilityInstance(poi, "storage_facility", `fac:${poi.id}:league-depot`, owner, operator, {
			level: 1,
			enabled: true,
			activeRecipeId: null,
			label: "League Starter Storage Depot"
		}));
		return facilities;
	}
	if (poi.kind === "planet" && poi.hub) {
		const owner = ownership.owner;
		const operator = ownership.operator ?? owner;
		if (poi.hub.outpostSettled) {
			const firstExtractDep = (poi.deposits || [])[0];
			if (firstExtractDep) {
				const facType = firstExtractDep.suitableFacilityTypes[0] || "mine";
				const extractRecipe = PRODUCTION_RECIPES.find((r) => r.usesDepositResource === firstExtractDep.resourceId)?.id || "extract_stardust_ore";
				facilities.push(createFacilityInstance(poi, facType, `fac:${poi.id}:outpost-ext`, owner, operator, {
					level: poi.hub.outpostLevel,
					enabled: true,
					activeRecipeId: extractRecipe,
					targetDepositId: firstExtractDep.id,
					assignedCrewId: poi.hub.outpostCrewId,
					label: `${poi.name} Outpost ${FACILITY_TYPE_CATALOG[facType].label}`
				}));
			}
			facilities.push(createFacilityInstance(poi, "refinery", `fac:${poi.id}:outpost-ref`, owner, operator, {
				level: poi.hub.outpostLevel,
				enabled: true,
				activeRecipeId: "ferronium_smelting",
				label: `${poi.name} Outpost Refinery`
			}), createFacilityInstance(poi, "research_facility", `fac:${poi.id}:outpost-lab`, owner, operator, {
				level: poi.hub.outpostLevel,
				enabled: true,
				activeRecipeId: "research_mineral_assay",
				label: `${poi.name} Outpost Research Lab`
			}));
			return facilities;
		}
		if (poi.hasCommercialInfrastructure) getHubFacilityBlueprints(poi.hub.archetype).forEach((bp, idx) => {
			const matchDep = (poi.deposits || []).find((d) => d.suitableFacilityTypes.includes(bp.type));
			facilities.push(createFacilityInstance(poi, bp.type, `fac:${poi.id}:hub-${idx}-${bp.type}`, owner, operator, {
				level: 1,
				enabled: true,
				activeRecipeId: bp.recipeId,
				targetDepositId: matchDep?.id ?? null,
				label: `${poi.name} ${FACILITY_TYPE_CATALOG[bp.type].label}`
			}));
		});
	}
	return facilities;
}
function ensurePoiEconomicStructures(sectorSeed, depth, node, poi) {
	if (!poi.deposits) poi.deposits = generatePoiDeposits(sectorSeed, depth, node, poi);
	if (!poi.ownership || !poi.accessPolicy) {
		const built = buildDefaultOwnershipAndAccess(depth, node.id, poi);
		if (!poi.ownership) poi.ownership = built.ownership;
		if (!poi.accessPolicy) poi.accessPolicy = built.accessPolicy;
	}
	if (poi.station) {
		poi.station.ownership = poi.ownership;
		poi.station.accessPolicy = poi.accessPolicy;
	}
	if (poi.hub) {
		poi.hub.ownership = poi.ownership;
		poi.hub.accessPolicy = poi.accessPolicy;
	}
	if (!poi.locationPower) poi.locationPower = buildDefaultLocationPower(poi);
	if (!poi.facilities) poi.facilities = generatePoiFacilities(depth, node.id, poi, poi.ownership);
	evaluateLocationPower(poi, 0);
}
function syncPoiOwnershipAndPolicies(depth, nodeId, poi) {
	const rebuilt = buildDefaultOwnershipAndAccess(depth, nodeId, poi);
	poi.ownership = rebuilt.ownership;
	poi.accessPolicy = rebuilt.accessPolicy;
	if (poi.station) {
		poi.station.ownership = rebuilt.ownership;
		poi.station.accessPolicy = rebuilt.accessPolicy;
	}
	if (poi.hub) {
		poi.hub.ownership = rebuilt.ownership;
		poi.hub.accessPolicy = rebuilt.accessPolicy;
	}
	if (poi.facilities) {
		const owner = rebuilt.ownership.owner;
		const operator = rebuilt.ownership.operator ?? owner;
		for (const fac of poi.facilities) if (!isHeliosAnchorIds(depth, nodeId, poi.id) && (poi.station?.claimed || poi.hub?.outpostSettled)) {
			fac.owner = owner;
			fac.operator = operator;
		}
	}
	if (!poi.locationPower) poi.locationPower = buildDefaultLocationPower(poi);
	else if (poi.station) {
		const targetSupply = 22 + (Math.max(1, poi.station.level) - 1) * 10;
		if (poi.locationPower.supplyMw < targetSupply) poi.locationPower.supplyMw = targetSupply;
		poi.locationPower.reserveMaxMwSec = Math.max(poi.locationPower.reserveMaxMwSec, 160 + (poi.station.level - 1) * 60);
	} else if (poi.hub?.outpostSettled) {
		const targetSupply = 16 + (Math.max(1, poi.hub.outpostLevel) - 1) * 8;
		if (poi.locationPower.supplyMw < targetSupply) poi.locationPower.supplyMw = targetSupply;
		poi.locationPower.reserveMaxMwSec = Math.max(poi.locationPower.reserveMaxMwSec, 120 + (poi.hub.outpostLevel - 1) * 40);
	}
}
function applyPoiEconomicDeltas(poi, delta) {
	if (delta.ownership) poi.ownership = delta.ownership;
	if (delta.accessPolicy) poi.accessPolicy = delta.accessPolicy;
	if (delta.locationPower) poi.locationPower = { ...delta.locationPower };
	if (delta.depositDeltas && poi.deposits) for (const dep of poi.deposits) {
		const dd = delta.depositDeltas[dep.id];
		if (!dd) continue;
		dep.remainingQuantity = Math.max(0, Math.floor(dd.remainingQuantity));
		dep.depleted = Boolean(dd.depleted || dep.remainingQuantity <= 0);
		dep.surveyState = dep.depleted ? "depleted" : dd.surveyState;
	}
	if (delta.facilityDeltas) {
		poi.facilities = poi.facilities || [];
		for (const [facId, fd] of Object.entries(delta.facilityDeltas)) {
			if (!fd) continue;
			let fac = poi.facilities.find((f) => f.id === facId);
			if (!fac && fd.facilityType) {
				fac = createFacilityInstance(poi, fd.facilityType, facId, fd.owner || poi.ownership?.owner || {
					kind: "faction",
					id: "neutral",
					label: "Independent"
				}, fd.operator || fd.owner || poi.ownership?.operator || {
					kind: "faction",
					id: "neutral",
					label: "Independent"
				});
				poi.facilities.push(fac);
			}
			if (!fac) continue;
			if (typeof fd.level === "number") fac.level = Math.max(1, Math.floor(fd.level));
			if (typeof fd.enabled === "boolean") fac.enabled = fd.enabled;
			if (fd.operationalState) fac.operationalState = fd.operationalState;
			if (fd.owner) fac.owner = fd.owner;
			if (fd.operator) fac.operator = fd.operator;
			if (fd.assignedCrewId !== void 0) fac.assignedCrewId = fd.assignedCrewId;
			if (fd.targetDepositId !== void 0) fac.targetDepositId = fd.targetDepositId;
			if (fd.activeRecipeId !== void 0) fac.activeRecipeId = fd.activeRecipeId;
			if (fd.inputBuffer) fac.inputBuffer = sanitizePhysicalGoodsMap(fd.inputBuffer);
			if (fd.outputBuffer) fac.outputBuffer = sanitizePhysicalGoodsMap(fd.outputBuffer);
			if (fd.activeJob !== void 0) fac.activeJob = fd.activeJob ? { ...fd.activeJob } : null;
		}
	}
}
function buildPoiDepositDeltas(poi) {
	if (!poi.deposits || poi.deposits.length === 0) return void 0;
	const out = {};
	for (const dep of poi.deposits) if (dep.remainingQuantity < dep.initialQuantity || dep.surveyState !== "unscanned" || dep.depleted) out[dep.id] = {
		remainingQuantity: dep.remainingQuantity,
		surveyState: dep.surveyState,
		depleted: dep.depleted
	};
	return Object.keys(out).length > 0 ? out : void 0;
}
function buildPoiFacilityDeltas(poi) {
	if (!poi.facilities || poi.facilities.length === 0) return void 0;
	const out = {};
	for (const fac of poi.facilities) out[fac.id] = {
		facilityType: fac.facilityType,
		level: fac.level,
		enabled: fac.enabled,
		operationalState: fac.operationalState,
		owner: fac.owner,
		operator: fac.operator,
		assignedCrewId: fac.assignedCrewId,
		targetDepositId: fac.targetDepositId,
		activeRecipeId: fac.activeRecipeId,
		inputBuffer: { ...fac.inputBuffer },
		outputBuffer: { ...fac.outputBuffer },
		activeJob: fac.activeJob ? { ...fac.activeJob } : null
	};
	return out;
}
function revealPoiDepositsOnSurvey(poi, surveyType = "surface") {
	if (!poi.deposits || poi.deposits.length === 0) return 0;
	let newlySurveyed = 0;
	for (const dep of poi.deposits) {
		if (dep.depleted || dep.remainingQuantity <= 0) {
			dep.depleted = true;
			dep.surveyState = "depleted";
			continue;
		}
		if (surveyType === "surface") {
			if (dep.surveyState !== "surveyed") {
				dep.surveyState = "surveyed";
				newlySurveyed++;
			}
		} else if (dep.surveyState === "unscanned") {
			dep.surveyState = "sensor_detected";
			newlySurveyed++;
		}
	}
	return newlySurveyed;
}
function findPoiDepositForResource(poi, resourceId, preferredDepositId) {
	if (!poi.deposits || poi.deposits.length === 0) return void 0;
	if (preferredDepositId) {
		const exact = poi.deposits.find((d) => d.id === preferredDepositId && d.resourceId === resourceId);
		if (exact) return exact;
	}
	return poi.deposits.find((d) => d.resourceId === resourceId && !d.depleted && d.remainingQuantity > 0) || poi.deposits.find((d) => d.resourceId === resourceId);
}
function consumeDepositUnits(deposit, units) {
	if (units <= 0 || deposit.depleted || deposit.remainingQuantity <= 0) {
		deposit.depleted = true;
		deposit.surveyState = "depleted";
		return {
			drawn: 0,
			remaining: 0,
			depleted: true
		};
	}
	const drawn = Math.min(deposit.remainingQuantity, Math.floor(units));
	deposit.remainingQuantity = Math.max(0, deposit.remainingQuantity - drawn);
	if (deposit.remainingQuantity <= 0) {
		deposit.depleted = true;
		deposit.surveyState = "depleted";
	}
	return {
		drawn,
		remaining: deposit.remainingQuantity,
		depleted: deposit.depleted
	};
}
function evaluateLocationPower(poi, dtSimSec = 0) {
	const power = poi.locationPower || buildDefaultLocationPower(poi);
	poi.locationPower = power;
	const facilities = poi.facilities || [];
	let demandMw = 0;
	for (const fac of facilities) {
		if (!fac.enabled) continue;
		if (!Boolean(fac.activeJob && fac.activeJob.status !== "completed" && fac.activeJob.status !== "paused")) continue;
		const recipe = fac.activeJob ? getProductionRecipe(fac.activeJob.recipeId) : void 0;
		demandMw += recipe?.energyDemandMw ?? fac.energyDemandMw;
	}
	power.demandMw = demandMw;
	if (power.supplyMw <= 0 && power.reserveMwSec <= 0) {
		power.allocatedMw = 0;
		power.powerRatio = 0;
		power.deficitMw = demandMw;
		power.operational = false;
	} else if (demandMw <= 0) {
		power.allocatedMw = 0;
		power.powerRatio = power.supplyMw > 0 ? 1 : 0;
		power.deficitMw = 0;
		power.operational = power.supplyMw > 0;
		if (dtSimSec > 0 && power.supplyMw > 0 && power.reserveMwSec < power.reserveMaxMwSec) power.reserveMwSec = Math.min(power.reserveMaxMwSec, power.reserveMwSec + power.supplyMw * .25 * dtSimSec);
	} else if (power.supplyMw >= demandMw) {
		power.allocatedMw = demandMw;
		power.powerRatio = 1;
		power.deficitMw = 0;
		power.operational = true;
		if (dtSimSec > 0 && power.reserveMwSec < power.reserveMaxMwSec) power.reserveMwSec = Math.min(power.reserveMaxMwSec, power.reserveMwSec + (power.supplyMw - demandMw) * .35 * dtSimSec);
	} else {
		const gapMw = demandMw - power.supplyMw;
		const reserveDrawCapacity = dtSimSec > 0 ? power.reserveMwSec / Math.max(.001, dtSimSec) : 0;
		const fromReserve = Math.min(gapMw, reserveDrawCapacity);
		if (dtSimSec > 0 && fromReserve > 0) power.reserveMwSec = Math.max(0, power.reserveMwSec - fromReserve * dtSimSec);
		const effectiveSupply = Math.max(0, power.supplyMw + fromReserve);
		power.allocatedMw = Number(Math.min(demandMw, effectiveSupply).toFixed(2));
		power.powerRatio = Number(Math.max(0, Math.min(1, effectiveSupply / demandMw)).toFixed(3));
		power.deficitMw = Number(Math.max(0, demandMw - effectiveSupply).toFixed(2));
		power.operational = power.powerRatio > 0;
	}
	for (const fac of facilities) {
		const reqMw = (fac.activeJob ? getProductionRecipe(fac.activeJob.recipeId) : void 0)?.energyDemandMw ?? fac.energyDemandMw;
		if (!fac.enabled || !fac.activeJob || fac.activeJob.status === "completed" || fac.activeJob.status === "paused") {
			fac.energyAllocatedMw = 0;
			fac.powerRatio = fac.enabled ? power.powerRatio : 0;
		} else {
			fac.powerRatio = power.powerRatio;
			fac.energyAllocatedMw = Number((reqMw * power.powerRatio).toFixed(2));
		}
	}
	return power;
}
function canFacilityRunRecipe(fac, recipe) {
	if (fac.facilityType !== recipe.facilityType) return {
		ok: false,
		reason: `${FACILITY_TYPE_CATALOG[fac.facilityType].label} cannot execute ${recipe.title} (requires ${FACILITY_TYPE_CATALOG[recipe.facilityType].label}).`
	};
	if (!recipe.requiredCapabilities.every((cap) => fac.providedCapabilities.includes(cap) || fac.requiredCapabilities.includes(cap))) return {
		ok: false,
		reason: `${fac.label} lacks required capabilities for ${recipe.title}.`
	};
	return { ok: true };
}
function hasInputsInFacilityBuffer(fac, recipe) {
	for (const [k, rawQty] of Object.entries(recipe.inputs)) {
		if (!isValidPhysicalGoodId(k)) continue;
		const req = Math.max(0, Math.floor(Number(rawQty) || 0));
		if (Math.floor(fac.inputBuffer[k] || 0) < req) return {
			ok: false,
			missingGood: k
		};
	}
	return { ok: true };
}
function startProductionJob(poi, facilityId, recipeId, simTimeMs, options = {}) {
	const fac = poi.facilities?.find((f) => f.id === facilityId);
	if (!fac) return {
		ok: false,
		reason: "Facility not found at this location."
	};
	if (options.requirePlayerControl !== false) {
		if (!(poi.accessPolicy?.facilityControlAllowed === true || fac.owner.kind === "player" || fac.operator.kind === "player")) return {
			ok: false,
			reason: `${fac.label} is operated by ${fac.operator.label || fac.owner.id} — read-only until ownership or operating authorization is granted.`
		};
	}
	if (!fac.enabled) return {
		ok: false,
		reason: `${fac.label} is powered down / disabled. Enable it before starting production.`
	};
	if (fac.activeJob && fac.activeJob.status !== "completed") return {
		ok: false,
		reason: `${fac.label} already has an active production job.`
	};
	const recipe = getProductionRecipe(recipeId);
	if (!recipe) return {
		ok: false,
		reason: `Unknown production recipe "${recipeId}".`
	};
	const compat = canFacilityRunRecipe(fac, recipe);
	if (!compat.ok) return {
		ok: false,
		reason: compat.reason
	};
	if (recipe.usesDepositResource) {
		const dep = findPoiDepositForResource(poi, recipe.usesDepositResource, fac.targetDepositId);
		const reqUnits = recipe.depositUnitsPerCycle ?? 1;
		if (!dep || dep.depleted || dep.remainingQuantity < reqUnits) return {
			ok: false,
			reason: `Local ${getGoodDef(recipe.usesDepositResource).name} deposit is depleted or insufficient.`
		};
		fac.targetDepositId = dep.id;
	}
	const inputCheck = hasInputsInFacilityBuffer(fac, recipe);
	if (!inputCheck.ok && inputCheck.missingGood) return {
		ok: false,
		reason: `Missing ${getGoodDef(inputCheck.missingGood).name} in ${fac.label} input buffer.`
	};
	const outUsed = getBufferUsedUnits(fac.outputBuffer);
	if (outUsed + getRecipeOutputWeight(recipe) > fac.outputCapacityUnits) return {
		ok: false,
		reason: `${fac.label} output buffer is full (${outUsed}/${fac.outputCapacityUnits}u). Withdraw output goods first.`
	};
	const job = {
		id: `job:${fac.id}:${simTimeMs}`,
		recipeId: recipe.id,
		facilityId: fac.id,
		status: "running",
		progressSimMs: 0,
		durationSimMs: Math.max(1e3, Math.round(recipe.durationSimMs / (1 + (fac.level - 1) * .2))),
		lastUpdatedSimMs: simTimeMs,
		inputsConsumedAtStart: false,
		depositDrawnAtStart: false,
		outputCommitted: false,
		cyclesCompleted: 0
	};
	fac.activeRecipeId = recipe.id;
	fac.activeJob = job;
	evaluateLocationPower(poi, 0);
	stepSingleFacilityJob(poi, fac, 0, simTimeMs);
	return {
		ok: true,
		job
	};
}
function toggleFacilityEnabled(poi, facilityId, enabled) {
	const fac = poi.facilities?.find((f) => f.id === facilityId);
	if (!fac) return {
		ok: false,
		enabled: false,
		reason: "Facility not found."
	};
	if (poi.accessPolicy && !poi.accessPolicy.facilityControlAllowed && fac.owner.kind !== "player") return {
		ok: false,
		enabled: fac.enabled,
		reason: `${fac.label} is not under player operational control.`
	};
	fac.enabled = enabled !== void 0 ? enabled : !fac.enabled;
	if (!fac.enabled) {
		fac.operationalState = "paused";
		if (fac.activeJob && fac.activeJob.status !== "completed") {
			fac.activeJob.status = "paused";
			fac.activeJob.blockerReason = "Facility disabled by operator.";
		}
	} else if (fac.activeJob && fac.activeJob.status === "paused") {
		fac.activeJob.status = "running";
		fac.activeJob.blockerReason = void 0;
	} else if (!fac.activeJob) fac.operationalState = "idle";
	evaluateLocationPower(poi, 0);
	return {
		ok: true,
		enabled: fac.enabled
	};
}
function stepSingleFacilityJob(poi, fac, dtSimMs, simTimeMs, stateForData) {
	const job = fac.activeJob;
	if (!job) {
		fac.operationalState = fac.enabled ? "idle" : "paused";
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	if (job.outputCommitted || job.status === "completed") {
		job.status = "completed";
		fac.operationalState = fac.enabled ? "idle" : "paused";
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	if (!fac.enabled || job.status === "paused") {
		job.status = "paused";
		fac.operationalState = "paused";
		job.lastUpdatedSimMs = simTimeMs;
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	const recipe = getProductionRecipe(job.recipeId);
	if (!recipe) {
		job.status = "paused";
		job.blockerReason = "Invalid recipe.";
		fac.operationalState = "damaged";
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	if (!job.inputsConsumedAtStart) {
		const inputCheck = hasInputsInFacilityBuffer(fac, recipe);
		if (!inputCheck.ok && inputCheck.missingGood) {
			job.status = "stalled_input";
			job.blockerReason = `Waiting for ${getGoodDef(inputCheck.missingGood).name}`;
			fac.operationalState = "stalled_input";
			job.lastUpdatedSimMs = simTimeMs;
			return {
				completedNow: false,
				dataGained: 0
			};
		}
		if (recipe.usesDepositResource && !job.depositDrawnAtStart) {
			const dep = findPoiDepositForResource(poi, recipe.usesDepositResource, fac.targetDepositId);
			const reqUnits = recipe.depositUnitsPerCycle ?? 1;
			if (!dep || dep.depleted || dep.remainingQuantity < reqUnits) {
				job.status = "stalled_deposit";
				job.blockerReason = `Deposit exhausted (${getGoodDef(recipe.usesDepositResource).name})`;
				fac.operationalState = "stalled_deposit";
				job.lastUpdatedSimMs = simTimeMs;
				return {
					completedNow: false,
					dataGained: 0
				};
			}
			consumeDepositUnits(dep, reqUnits);
			fac.targetDepositId = dep.id;
			job.depositDrawnAtStart = true;
		}
		for (const [k, rawQty] of Object.entries(recipe.inputs)) {
			if (!isValidPhysicalGoodId(k)) continue;
			const req = Math.max(0, Math.floor(Number(rawQty) || 0));
			if (req <= 0) continue;
			const rem = Math.max(0, Math.floor(fac.inputBuffer[k] || 0) - req);
			if (rem > 0) fac.inputBuffer[k] = rem;
			else delete fac.inputBuffer[k];
		}
		job.inputsConsumedAtStart = true;
	}
	if (getBufferUsedUnits(fac.outputBuffer) + getRecipeOutputWeight(recipe) > fac.outputCapacityUnits) {
		job.status = "stalled_output_full";
		job.blockerReason = "Output buffer full";
		fac.operationalState = "stalled_output_full";
		job.lastUpdatedSimMs = simTimeMs;
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	const powerRatio = Math.max(0, Math.min(1, fac.powerRatio));
	if (powerRatio <= 0) {
		job.status = "stalled_power";
		job.blockerReason = "Unpowered";
		fac.operationalState = "underpowered";
		job.lastUpdatedSimMs = simTimeMs;
		return {
			completedNow: false,
			dataGained: 0
		};
	}
	job.status = "running";
	job.blockerReason = void 0;
	fac.operationalState = powerRatio < .99 ? "underpowered" : "active";
	if (dtSimMs > 0) job.progressSimMs = Math.min(job.durationSimMs, job.progressSimMs + dtSimMs * powerRatio);
	job.lastUpdatedSimMs = simTimeMs;
	if (job.progressSimMs < job.durationSimMs) return {
		completedNow: false,
		dataGained: 0
	};
	if (!job.outputCommitted) {
		for (const [k, rawQty] of Object.entries(recipe.outputs)) {
			if (!isValidPhysicalGoodId(k)) continue;
			const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
			if (qty > 0) fac.outputBuffer[k] = (fac.outputBuffer[k] || 0) + qty;
		}
		let dataGained = 0;
		if (recipe.dataOutput && recipe.dataOutput > 0 && stateForData && (fac.operator.kind === "player" || fac.owner.kind === "player")) {
			stateForData.data += recipe.dataOutput;
			dataGained = recipe.dataOutput;
		}
		job.outputCommitted = true;
		job.cyclesCompleted += 1;
		job.status = "completed";
		fac.operationalState = "idle";
		return {
			completedNow: true,
			dataGained
		};
	}
	return {
		completedNow: false,
		dataGained: 0
	};
}
function advancePoiIndustry(poi, dtSimMs, simTimeMs, state) {
	if (!poi.facilities || poi.facilities.length === 0) {
		evaluateLocationPower(poi, Math.max(0, dtSimMs) / 1e3);
		return {
			completedJobs: 0,
			dataGained: 0
		};
	}
	evaluateLocationPower(poi, Math.max(0, dtSimMs) / 1e3);
	let completedJobs = 0;
	let dataGained = 0;
	for (const fac of poi.facilities) {
		const res = stepSingleFacilityJob(poi, fac, dtSimMs, simTimeMs, state);
		if (res.completedNow) completedJobs++;
		dataGained += res.dataGained;
	}
	return {
		completedJobs,
		dataGained
	};
}
function advanceSectorIndustry(state, dtSimMs, simTimeMs = state.calendar.simTimeMs) {
	let completedJobs = 0;
	let dataGained = 0;
	for (const node of state.sector.nodes) {
		if (!node.system) continue;
		for (const poi of node.system.pois) {
			if (poi.surfaceRig || poi.surfaceRigs?.length) advanceSurfaceRig(poi, dtSimMs, state, node.id);
			if (poi.facilities && poi.facilities.length > 0) {
				const res = advancePoiIndustry(poi, dtSimMs, simTimeMs, state);
				completedJobs += res.completedJobs;
				dataGained += res.dataGained;
			}
		}
	}
	return {
		completedJobs,
		dataGained
	};
}
function buildResearchReportId(kind, depth, nodeId, poiId) {
	return poiId ? `report:${kind}:s${depth}:n${nodeId}:${poiId}` : `report:${kind}:s${depth}:n${nodeId}`;
}
function computeResearchReportValue(kind, depth, node, poi) {
	const kindBase = {
		system_chart: 95,
		surface_survey: 130,
		probe_recon: 110,
		deep_anomaly: 185,
		facility_analysis: 145
	};
	const tierFactor = 1 + (node.riskTier || 0) * .25 + (depth - 1) * .35;
	const depositRichness = poi?.deposits?.reduce((sum, d) => sum + (d.quality || 1), 0) ?? 1;
	const rarityScore = Number((tierFactor * Math.max(1, Math.min(2.4, depositRichness * .55))).toFixed(2));
	return {
		rarityScore,
		creditValue: Math.max(60, Math.round(kindBase[kind] * rarityScore))
	};
}
function ensureResearchReport(state, params) {
	if (!Array.isArray(state.researchReports)) state.researchReports = [];
	const depth = state.sector.depth;
	const id = buildResearchReportId(params.kind, depth, params.node.id, params.poi?.id);
	if (state.researchReports.find((r) => r.id === id)) return null;
	const { rarityScore, creditValue } = computeResearchReportValue(params.kind, depth, params.node, params.poi);
	const rec = {
		id,
		title: params.title,
		discoveryKind: params.kind,
		sectorDepth: depth,
		nodeId: params.node.id,
		poiId: params.poi?.id,
		subjectName: params.subjectName,
		rarityScore,
		creditValue,
		createdAtSimMs: state.calendar.simTimeMs,
		soldToEntityId: null
	};
	state.researchReports.unshift(rec);
	return rec;
}
function getResearchReportBuyerAtPoi(state, nodeId, poiId) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		eligible: false,
		buyerEntityId: "",
		buyerLabel: "",
		creditReserve: 0,
		reason: "Location not found."
	};
	if (poi.kind === "base" && poi.station) {
		const st = poi.station;
		const isResearchStation = st.specialty === "Research" || st.specialty === "Orbital";
		const hasLabFacility = Boolean(poi.facilities?.some((f) => f.facilityType === "research_facility" && f.enabled));
		if (!isResearchStation && !hasLabFacility) return {
			eligible: false,
			buyerEntityId: poi.id,
			buyerLabel: poi.name,
			creditReserve: st.market.creditReserve ?? 0,
			reason: `${poi.name} (${st.specialty}) does not purchase Research Reports. Dock at a Research or Orbital Station/Hub.`
		};
		if (!(poi.locationPower ? poi.locationPower.operational : true)) return {
			eligible: false,
			buyerEntityId: poi.id,
			buyerLabel: poi.name,
			creditReserve: st.market.creditReserve ?? 0,
			reason: `${poi.name} research receivers are currently unpowered.`
		};
		return {
			eligible: true,
			buyerEntityId: `station:${state.sector.depth}:${nodeId}:${poi.id}`,
			buyerLabel: `${poi.name} (${st.faction.toUpperCase()} Archive)`,
			creditReserve: Math.floor(st.market.creditReserve ?? 0)
		};
	}
	if (poi.kind === "planet" && poi.hub) {
		const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
		const isResearchHub = poi.hub.archetype === "Research";
		if (!commercialKnown || !isResearchHub) return {
			eligible: false,
			buyerEntityId: poi.id,
			buyerLabel: poi.name,
			creditReserve: poi.hub.market.creditReserve ?? 0,
			reason: !commercialKnown ? "Surface survey must confirm an operational Research Hub before selling reports here." : `${poi.name} (${poi.hub.archetype} Hub) does not host an Archive Buyer.`
		};
		return {
			eligible: true,
			buyerEntityId: `hub:${state.sector.depth}:${nodeId}:${poi.id}`,
			buyerLabel: `${poi.name} Research Archive`,
			creditReserve: Math.floor(poi.hub.market.creditReserve ?? 0)
		};
	}
	return {
		eligible: false,
		buyerEntityId: "",
		buyerLabel: "",
		creditReserve: 0,
		reason: "Research Reports can only be sold at operational physical Research buyers."
	};
}
function sellResearchReport(state, reportId, nodeId, poiId) {
	const report = (state.researchReports || []).find((r) => r.id === reportId);
	if (!report) return {
		ok: false,
		valueCr: 0,
		reason: "Research report record not found."
	};
	if (report.soldToEntityId !== null) return {
		ok: false,
		valueCr: 0,
		reason: `Report "${report.title}" was already sold to ${report.soldToLabel || report.soldToEntityId}. Each discovery report can only be sold once globally.`
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		ok: false,
		valueCr: 0,
		reason: "Physical buyer location unavailable."
	};
	const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
	if (!buyer.eligible) return {
		ok: false,
		valueCr: 0,
		reason: buyer.reason || "Location cannot buy research reports."
	};
	const market = poi.station?.market || poi.hub?.market;
	if (!market) return {
		ok: false,
		valueCr: 0,
		reason: "Buyer treasury unavailable."
	};
	const reserve = Math.floor(market.creditReserve ?? 0);
	if (reserve < report.creditValue) return {
		ok: false,
		valueCr: 0,
		reason: `${buyer.buyerLabel} lacks credit liquidity (${reserve}/${report.creditValue} CR).`
	};
	market.creditReserve = reserve - report.creditValue;
	state.credits += report.creditValue;
	state.lifetimeCredits += report.creditValue;
	report.soldToEntityId = buyer.buyerEntityId;
	report.soldToLabel = buyer.buyerLabel;
	report.soldAtSimMs = state.calendar.simTimeMs;
	report.soldValueCr = report.creditValue;
	return {
		ok: true,
		valueCr: report.creditValue,
		report
	};
}
var chapter01_default = {
	chapterId: "chapter_01",
	title: "Before the Launch",
	scenes: [
		{
			"id": "home_morning",
			"locationId": "PlayerHome",
			"type": "cinematic",
			"durationSeconds": 12,
			"cameraCue": "Rain ticks down a patched pane above Anchor’s lower stacks. In the cramped room below: a dented bunk you finally stopped sleeping on with your boots laced, a workbench scarred by soldering burns, and two chipped mugs beside the window—one hers, one yours. Out past the rust haze, floodlights catch the hull you built together.",
			"audioCue": "Low thrum of refinery vents, rain on sheet tin, the soft hiss of a kettle cooling.",
			"skippable": true,
			"nextSceneId": "home_terminal"
		},
		{
			"id": "home_terminal",
			"locationId": "PlayerHome",
			"type": "dialogue",
			"nodes": [{
				"id": "term_start",
				"speaker": "Terminal",
				"text": "[MESSAGE: ELENAR — 05:42]\nFuel cells are primed and the bay smells like burned sealant again. Don’t make me haul myself up those wet stairs just to throw a wrench at your door.\n\nCoffee’s on the bench. The dark kind. And grab the spare thermal jacket before you forget—Anchor rain doesn’t care how big your ship is.",
				"choices": [{
					"text": "Grab the jacket and head down to the workshop.",
					"nextNodeId": "term_exit"
				}, {
					"text": "Look around the room one last time, then go.",
					"nextNodeId": "term_exit"
				}]
			}, {
				"id": "term_exit",
				"speaker": "System",
				"text": "The screen fades to amber embers. Behind you, the bunk looks smaller than it used to.",
				"effects": [{
					"type": "setFlag",
					"key": "left_home",
					"value": true
				}],
				"endDialogue": true,
				"nextSceneId": "workshop_intro"
			}]
		},
		{
			"id": "workshop_intro",
			"locationId": "ElenarWorkshop",
			"type": "dialogue",
			"nodes": [
				{
					"id": "elenar_greet",
					"speaker": "Elenar",
					"text": "Look at you. Up before the shift siren. For a minute there I wondered if you’d crawled back into the rafters just to avoid packing.\n\nCome in out of the wet. You’re dripping rust water over my clean floor—well, the least filthy square meter of it.",
					"choices": [{
						"text": "I’m ready, Elenar. Really ready.",
						"nextNodeId": "elenar_ready"
					}, {
						"text": "Do you actually want me gone?",
						"nextNodeId": "elenar_doubt"
					}]
				},
				{
					"id": "elenar_doubt",
					"speaker": "Elenar",
					"text": "Hey. Look at me. Do you remember the first night I dragged you out of those lower-stack alleys? Scrawny thing, boots still laced, sleeping with one eye cracked on the door waiting for somebody to swing.\n\nI didn’t patch you up and teach you every trick in this bay just to watch you rot under Anchor’s smog forever. I raised you to walk out that hatch like you own the sky.",
					"choices": [{
						"text": "You took me in when nobody else looked twice.",
						"nextNodeId": "elenar_ready"
					}]
				},
				{
					"id": "elenar_ready",
					"speaker": "Elenar",
					"text": "Hmph. Don’t go getting soft on me while there’s still grease under your nails. Remember those half-dead freighters we pulled back from the graveyard? Every custom stabilizer, every spliced relay—you learned half my trade, then quietly got better than me at the tricky half.\n\nStill drives me crazy when you tune by ear, mind you. Now look at her. You built a real ship out of Anchor scrap.",
					"choices": [{
						"text": "Let’s check the seals one last time together.",
						"nextNodeId": "ship_inspect"
					}, {
						"text": "She’s solid. I’ll meet you at the pad.",
						"nextNodeId": "workshop_exit"
					}]
				},
				{
					"id": "ship_inspect",
					"speaker": "Elenar",
					"text": "Here—listen to that idle. Slight shiver on the left thruster manifold. Let me guess, you bypassed the regulator and routed the bleed line *your* way again?\n\n*She rolls her eyes, catches herself smiling anyway, and taps the brass collar with her wrench.* Fine. Your burn curves beat mine by three percent. Tighten the third bolt and call it genius.",
					"choices": [{
						"text": "(Tighten the bolt and wipe your hands) Smooth as glass.",
						"nextNodeId": "ship_fixed"
					}]
				},
				{
					"id": "ship_fixed",
					"speaker": "Elenar",
					"text": "*The hum settles into a steady, chest-deep purr.* That’s my kid. You always did hear when a machine was holding its breath.\n\nTake the wrench—no, keep it. The brass one with the cracked handle. If anything out there knocks loose, let it remind you how to fix it right.",
					"choices": [{
						"text": "I’ll keep it within reach. See you at the pad.",
						"nextNodeId": "workshop_exit"
					}]
				},
				{
					"id": "workshop_exit",
					"speaker": "Elenar",
					"text": "Go on, then. Say bye to old Kael down in Lantern Quarter if you’ve got a minute—he’ll pretend he doesn’t care, same as me. I’ll be waiting by the floodlights when the rain breaks.",
					"effects": [{
						"type": "setFlag",
						"key": "met_elenar",
						"value": true
					}],
					"endDialogue": true,
					"nextSceneId": "lantern_quarter"
				}
			]
		},
		{
			"id": "lantern_quarter",
			"locationId": "LanternQuarter",
			"type": "dialogue",
			"nodes": [
				{
					"id": "shop_greet",
					"speaker": "Kael",
					"text": "Well, spill my rivets. The alley runner grew wings.\n\nI still remember you trading bent copper coils for soup scraps behind my bins. Look at you now—Elenar’s handiwork written right across your jacket, and a hull with sharper lines than half the Guild freighters in dock.",
					"choices": [{
						"text": "Any advice before I clear orbit, Kael?",
						"nextNodeId": "kael_advice"
					}, {
						"text": "Think our scrap-built ship will hold out there?",
						"nextNodeId": "kael_critique"
					}]
				},
				{
					"id": "kael_advice",
					"speaker": "Kael",
					"text": "Watch what ports are starving, not what’s cheap. Everybody buys low; smart captains notice *why* a dock is begging for water or parts.\n\nAnd keep your credits dry enough to cover fuel and hull patches. The black doesn’t hand out second chances like Elenar did.",
					"choices": [{
						"text": "I won’t forget it. Thanks, Kael.",
						"nextNodeId": "kael_exit"
					}]
				},
				{
					"id": "kael_critique",
					"speaker": "Kael",
					"text": "She taught you, didn’t she? You spent three winters cutting mods I wouldn’t dare bolt onto a tug, and somehow none of them blew a bay door off. That ship’s got stubborn roots. Just don’t push the burn harder than you need to on your first haul.",
					"choices": [{
						"text": "Steady hands. I’ll bring back a clean log.",
						"nextNodeId": "kael_exit"
					}]
				},
				{
					"id": "kael_exit",
					"speaker": "System",
					"text": "Kael nudges a spare tin of seal grease into your coat pocket without looking up, then turns back to his amber-lit workbench.",
					"effects": [{
						"type": "setFlag",
						"key": "spoke_to_kael",
						"value": true
					}],
					"endDialogue": true,
					"nextSceneId": "launch_pad"
				}
			]
		},
		{
			"id": "launch_pad",
			"locationId": "LaunchPad",
			"type": "dialogue",
			"nodes": [
				{
					"id": "pad_arrival",
					"speaker": "Elenar",
					"text": "There she sits. Rain steaming off the hull plates, amber lights cutting the dark—looks like we actually pulled it off.\n\nCheck your list for me: nav charts loaded? Rations stowed? And please tell me you packed real clothes and not just five shirts with engine oil printed into the weave.",
					"choices": [{
						"text": "Everything’s aboard. I’m ready to fly.",
						"nextNodeId": "elenar_final"
					}, {
						"text": "Truth? My stomach’s in knots.",
						"nextNodeId": "elenar_comfort"
					}]
				},
				{
					"id": "elenar_comfort",
					"speaker": "Elenar",
					"text": "Good. Means your brain’s still bolted on straight. Only fools step off a world without feeling the drop.\n\nListen to me: eat something that doesn’t come in a foil brick when you dock. Sleep with your boots off now and then. And if it ever gets too quiet out past the beacons… you still have a door with your name on it right here.",
					"choices": [{
						"text": "I remember. Thanks, Mom.",
						"nextNodeId": "elenar_final"
					}]
				},
				{
					"id": "elenar_final",
					"speaker": "Elenar",
					"text": "*She wipes her palm on her jacket, catches your shoulder for one fierce second, and steps back into the steam.*\n\nGo on, captain. Get in that seat before I find another bolt to tighten.",
					"choices": [{
						"text": "Climb aboard and launch.",
						"nextNodeId": "decision_launch"
					}, {
						"text": "Wait… give me one more minute on Anchor.",
						"nextNodeId": "decision_stay"
					}]
				},
				{
					"id": "decision_launch",
					"speaker": "System",
					"text": "Clamps unlock with a heavy iron sigh. Through the rain-beaded glass, Elenar raises two fingers from her brow—small against the bright bay door, steady until the exhaust swallows the deck.",
					"effects": [{
						"type": "setFlag",
						"key": "launched",
						"value": true
					}],
					"endDialogue": true,
					"nextSceneId": "first_flight"
				},
				{
					"id": "decision_stay",
					"speaker": "Elenar",
					"text": "Yeah, alright. Take your time. Anchor waited twenty years to let go of you; it won’t grudge you another lap around the alleys. I’ll keep the bay warm until you’re ready.",
					"effects": [{
						"type": "setFlag",
						"key": "hesitated",
						"value": true
					}],
					"endDialogue": true,
					"nextSceneId": "lantern_quarter"
				}
			]
		},
		{
			"id": "first_flight",
			"locationId": "Cockpit",
			"type": "cinematic",
			"durationSeconds": 15,
			"cameraCue": "From the pilot seat, Anchor shrinks beneath you—rust spires, amber docks, the smudge of workshop light that raised you. Orange rain haze tears open into ink-black silence, and the stars snap sharp across the canopy.",
			"audioCue": "Thrusters roar up through your ribs, then cut clean to hush as vacuum takes the hull. A single warm chime wakes the star chart.",
			"skippable": true,
			"nextSceneId": "game_start"
		}
	],
	reviewNotes: [
		"Owner canon: orphaned in Anchor’s slums, escaped abuse, raised by Elenar like a son, learned and surpassed her craft with warm teasing banter, built the ship together.",
		"The Stay on Anchor choice keeps the player on the launch pad with hesitation recorded so they can linger before launching.",
		"The Mom choice stays optional so players shape how directly they speak the bond."
	]
};
// tools/anchor-story-engine.mjs
/** @param {any} chapter @param {any} saved */
function createStoryEngine(chapter, saved = null) {
	const scenes = new Map(chapter.scenes.map((s) => [s.id, s]));
	const first = chapter.scenes[0].id;
	const validScene = saved && scenes.has(saved.sceneId);
	let state = {
		sceneId: validScene ? saved.sceneId : first,
		nodeId: validScene && typeof saved.nodeId === "string" ? saved.nodeId : null,
		flags: validScene && saved.flags && typeof saved.flags === "object" ? { ...saved.flags } : {},
		completed: !!(validScene && saved.completed)
	};
	function scene() {
		return scenes.get(state.sceneId);
	}
	function node() {
		const nodes = scene().nodes || [];
		return nodes.find((n) => n.id === state.nodeId) || nodes[0] || null;
	}
	if (state.nodeId && !scene().nodes?.some((n) => n.id === state.nodeId)) state.nodeId = null;
	function effects(n) {
		for (const e of n?.effects || []) if (e.type === "setFlag" && typeof e.key === "string") state.flags[e.key] = e.value;
	}
	function go(id) {
		if (id === "game_start") {
			state.completed = true;
			state.nodeId = null;
			return;
		}
		if (!scenes.has(id)) throw new Error("Unknown story scene: " + id);
		state.sceneId = id;
		state.nodeId = null;
	}
	function advance() {
		if (state.completed) return;
		const s = scene(), n = node();
		if (s.type === "cinematic") {
			go(s.nextSceneId);
			return;
		}
		if (!n || n.choices?.length) return;
		effects(n);
		if (n.id === "decision_stay") {
			go("launch_pad");
			return;
		}
		if (n.endDialogue || n.nextSceneId) {
			go(n.nextSceneId || s.nextSceneId);
			return;
		}
		throw new Error("Dialogue node has no continuation: " + n.id);
	}
	function choose(index) {
		if (state.completed) return;
		const n = node(), choice = n?.choices?.[index];
		if (!choice) throw new Error("Invalid dialogue choice");
		if (!scene().nodes.some((x) => x.id === choice.nextNodeId)) throw new Error("Unknown dialogue node");
		effects(n);
		state.nodeId = choice.nextNodeId;
	}
	function skipOptional() {
		if (scene().id === "lantern_quarter" && !state.completed) go("launch_pad");
	}
	return {
		scene,
		node,
		advance,
		choose,
		skipOptional,
		snapshot: () => ({
			...state,
			flags: { ...state.flags }
		})
	};
}
// src/scripts/anchor.ts
var districtsForDiscoveries = [
	"canopy",
	"north",
	"northfreight",
	"lantern",
	"center",
	"foundry",
	"oldhab",
	"south",
	"cargo"
];
function createAnchorProgress(raw) {
	const input = raw && typeof raw === "object" ? raw : {};
	const locker = {};
	for (const id of Object.keys(GOODS_CATALOG)) {
		const qty = Number(input.locker?.[id]);
		if (Number.isSafeInteger(qty) && qty > 0) locker[id] = qty;
	}
	const story = createStoryEngine(chapter01_default, input.story).snapshot();
	const visit = input.visit;
	const life = input.life;
	return {
		locker,
		story,
		life: {
			relationships: Object.fromEntries([
				"elenar",
				"kael",
				"iona"
			].map((id) => [id, Math.max(0, Math.min(100, Math.floor(Number(life?.relationships?.[id]) || 0)))])),
			quest: life && [
				"available",
				"accepted",
				"checked",
				"complete"
			].includes(life.quest) ? life.quest : "available",
			xp: Math.max(0, Math.floor(Number(life?.xp) || 0)),
			equipment: life?.equipment === "survey_kit" ? "survey_kit" : "standard",
			decor: life?.decor === "amber" || life?.decor === "teal" ? life.decor : "standard",
			discoveries: Array.isArray(life?.discoveries) ? [...new Set(life.discoveries.filter((id) => districtsForDiscoveries.includes(id)))] : [],
			furniture: life?.furniture === "plant" || life?.furniture === "lamp" || life?.furniture === "rug" ? life.furniture : "none",
			kitUnlocked: typeof life?.kitUnlocked === "boolean" ? life.kitUnlocked : life?.quest === "complete"
		},
		...visit && [
			"canopy",
			"north",
			"northfreight",
			"lantern",
			"center",
			"foundry",
			"oldhab",
			"south",
			"cargo"
		].includes(visit.district) && [
			"home",
			"workshop",
			"building",
			null
		].includes(visit.room) && Number.isFinite(visit.x) && Number.isFinite(visit.y) ? { visit: { ...visit } } : {}
	};
}
function moveAnchorCargo(state, id, direction) {
	if (!(id in GOODS_CATALOG)) return "Unknown cargo.";
	const locker = state.anchorProgress.locker;
	const name = getGoodDef(id).name;
	if (direction === "store") {
		if ((state.cargo[id] || 0) - (state.shipReservedCargo[id] || 0) < 1) return "No unreserved cargo available.";
		state.cargo[id] = (state.cargo[id] || 0) - 1;
		locker[id] = (locker[id] || 0) + 1;
	} else {
		if (!(locker[id] || 0)) return "The locker is empty.";
		if (usedCargoWeight(state) + getGoodDef(id).weight > maxCargoCapacity(state)) return "Flagship cargo hold is full.";
		locker[id] = (locker[id] || 0) - 1;
		state.cargo[id] = (state.cargo[id] || 0) + 1;
	}
	return `${name} ${direction === "store" ? "stored in home locker" : "returned to flagship"}.`;
}
function anchorStory(state) {
	return createStoryEngine(chapter01_default, state.anchorProgress.story);
}
// src/scripts/surfaceWorld.ts
var SURFACE_VIEW = {
	width: 240,
	height: 135
};
var SURFACE_WORLD = {
	width: 720,
	height: 405
};
var clampSurface = (value, min, max) => Math.max(min, Math.min(max, value));
function surfaceCamera(player) {
	return {
		x: clampSurface(player.x - SURFACE_VIEW.width / 2, 0, SURFACE_WORLD.width - SURFACE_VIEW.width),
		y: clampSurface(player.y - SURFACE_VIEW.height / 2, 0, SURFACE_WORLD.height - SURFACE_VIEW.height)
	};
}
function surfaceStick(dx, dy) {
	const length = Math.hypot(dx, dy);
	if (length < .12) return {
		x: 0,
		y: 0
	};
	const scale = Math.min(1, length) / length;
	return {
		x: dx * scale,
		y: dy * scale
	};
}
// src/scripts/traits.ts
var TRAITS_CATALOG = {
	broker: {
		id: "broker",
		name: "Guild Broker",
		tone: "positive",
		summary: "+14% Trade payouts & Fleet commerce yield.",
		tradeMult: .14
	},
	driller: {
		id: "driller",
		name: "Deep-Core Driller",
		tone: "positive",
		summary: "+18% Asteroid mining yields & ore vein Credits.",
		miningMult: .18
	},
	astromancer: {
		id: "astromancer",
		name: "Astrometric Mind",
		tone: "positive",
		summary: "+16% Research Data from Surveys, Anomalies & Recon.",
		dataMult: .16
	},
	hullsmith: {
		id: "hullsmith",
		name: "Damage Control",
		tone: "positive",
		summary: "-12% Card hazard hit chance & reinforces Escort hull.",
		hazardReducePct: 12
	},
	vigilant: {
		id: "vigilant",
		name: "Tactical Vigilance",
		tone: "positive",
		summary: "+1 Card Control charge per draw & -8% hazard odds.",
		extraCardControls: 1,
		hazardReducePct: 8
	},
	corsair: {
		id: "corsair",
		name: "Bounty Corsair",
		tone: "positive",
		summary: "+20% Bounty Hunt rewards & -6% hostile ambush risk.",
		bountyMult: .2,
		hazardReducePct: 6
	},
	thrifty: {
		id: "thrifty",
		name: "Quartermaster Habit",
		tone: "positive",
		summary: "-25% recurring 45s Credit payroll wage for this crew member.",
		wageDeltaPct: -25
	},
	bold: {
		id: "bold",
		name: "Void Daredevil",
		tone: "mixed",
		summary: "+14% Trade & +12% Mining yield, demands +15% higher wage.",
		tradeMult: .14,
		miningMult: .12,
		wageDeltaPct: 15
	}
};
var TRAIT_IDS = Object.keys(TRAITS_CATALOG);
function getTraitDef(traitId) {
	return TRAITS_CATALOG[traitId] || {
		id: traitId,
		name: traitId,
		tone: "positive",
		summary: "Frontier specialist training."
	};
}
function crewMemberWage(c) {
	if (c.rank === "Captain") return 0;
	const base = c.rank === "Officer" ? 18 : 10;
	const lvAdd = (c.level - 1) * (c.rank === "Officer" ? 4 : 2);
	let wagePct = 100;
	for (const tid of c.traits || []) {
		const def = TRAITS_CATALOG[tid];
		if (def?.wageDeltaPct) wagePct += def.wageDeltaPct;
	}
	return Math.max(4, Math.round((base + lvAdd) * Math.max(40, wagePct) / 100));
}
function aggregateCrewTraitEffects(crew) {
	let miningAdd = 0;
	let tradeAdd = 0;
	let dataAdd = 0;
	let bountyAdd = 0;
	let hazardReduce = 0;
	let extraControls = 0;
	for (const member of crew) {
		if (member.hp <= 10) continue;
		const moraleScale = member.morale >= 80 ? 1.15 : member.morale < 40 ? .5 : 1;
		for (const tid of member.traits || []) {
			const def = TRAITS_CATALOG[tid];
			if (!def) continue;
			if (def.miningMult) miningAdd += def.miningMult * moraleScale;
			if (def.tradeMult) tradeAdd += def.tradeMult * moraleScale;
			if (def.dataMult) dataAdd += def.dataMult * moraleScale;
			if (def.bountyMult) bountyAdd += def.bountyMult * moraleScale;
			if (def.hazardReducePct) hazardReduce += def.hazardReducePct * moraleScale;
			if (def.extraCardControls && member.morale >= 40) extraControls += def.extraCardControls;
		}
	}
	return {
		miningMult: Number((1 + miningAdd).toFixed(2)),
		tradeMult: Number((1 + tradeAdd).toFixed(2)),
		dataMult: Number((1 + dataAdd).toFixed(2)),
		bountyMult: Number((1 + bountyAdd).toFixed(2)),
		hazardReducePct: Math.min(62, Math.round(hazardReduce)),
		extraCardControls: extraControls
	};
}
function getShipAssignedCrew(crew) {
	return crew.filter((c) => c.assignment.kind === "ship");
}
function aggregateShipTraitEffects(crew) {
	return aggregateCrewTraitEffects(getShipAssignedCrew(crew));
}
// src/scripts/cards.ts
function pickMineralForTier(rng, depth, miningLevel, miningPool) {
	const boost = depth * .06 + (miningLevel - 1) * .05 + miningPool * .025;
	const r = rng() + boost * .45;
	if (r > 1.04 && depth >= 2) return "voidium";
	if (r > .91) return "aetherium";
	if (r > .75) return "rarium";
	if (r > .51) return "ferronium";
	if (r > .27) return "sparklight";
	return "stardust_ore";
}
function generateSingleCard(rng, mode, depth, miningLevel, miningPool, seq, biasHelpful = false) {
	const roll = rng();
	const id = `card-${hashSeed(`${mode}-${depth}-${seq}-${rng()}`)}`;
	let family;
	if (biasHelpful) family = roll < .68 ? "vein" : roll < .92 ? "contact" : "hazard";
	else if (mode === "mining") family = roll < .46 ? "vein" : roll < .65 ? "contact" : roll < .88 ? "hazard" : "hostile";
	else if (mode === "encounter") family = roll < .34 ? "vein" : roll < .64 ? "contact" : roll < .84 ? "hazard" : "hostile";
	else family = roll < .42 ? "vein" : roll < .72 ? "contact" : roll < .9 ? "hazard" : "hostile";
	if (family === "vein") {
		if (mode === "mining" || rng() < .62) {
			const gid = pickMineralForTier(rng, depth, miningLevel, miningPool);
			const def = getGoodDef(gid);
			const qty = Math.max(1, (gid === "voidium" || gid === "aetherium" ? 1 : 2) + Math.floor(miningLevel / 2));
			const data = Math.max(2, def.refineData);
			return {
				id,
				family,
				title: `${def.name} Vein`,
				subtitle: `Mineral Strike · ${def.rarity}`,
				detail: `Clean extraction pocket yielding ${qty}x ${def.name} and +${data} Research Data.`,
				floorRiskPct: 0,
				goodId: gid,
				goodQty: qty,
				data
			};
		}
		const gid = pick(rng, [
			"rations",
			"water",
			"plants",
			"vitamins",
			"medicines"
		]);
		const def = getGoodDef(gid);
		const qty = 2 + Math.floor(rng() * 2);
		const data = 6 + depth * 2;
		return {
			id,
			family,
			title: "Drifting Supply Pod",
			subtitle: "Salvage Cache",
			detail: `Intact cryo-container carrying ${qty}x ${def.name} and +${data} Research Data.`,
			floorRiskPct: 0,
			goodId: gid,
			goodQty: qty,
			data
		};
	}
	if (family === "contact") {
		const typeRoll = rng();
		if (typeRoll < .45) {
			const data = 6 + depth * 2;
			return {
				id,
				family,
				title: "Free-Trader Relay",
				subtitle: "Friendly Contact",
				detail: `Merchant courier shares spare rations/water and orbital telemetry (+${data} Data).`,
				floorRiskPct: 0,
				data,
				goodId: rng() < .5 ? "rations" : "water",
				goodQty: 2
			};
		}
		if (typeRoll < .8) {
			const data = 11 + depth * 3;
			const dm = depth >= 2 && rng() < .35 ? 1 : 0;
			return {
				id,
				family,
				title: "Pre-Collapse Telemetry Buoy",
				subtitle: "Science Contact",
				detail: `Unlocks encrypted astrogation data (+${data} Data${dm > 0 ? ", +1 Dark Matter" : ""}).`,
				floorRiskPct: 0,
				data,
				dm
			};
		}
		return {
			id,
			family,
			title: "Refinery Escort Bonus",
			subtitle: "Guild Contact",
			detail: "Guild convoy shares refined Sparklight cargo for clearing the lane.",
			floorRiskPct: 0,
			goodId: "sparklight",
			goodQty: 1,
			data: 4 + depth
		};
	}
	if (family === "hazard") {
		const title = pick(rng, [
			"Micrometeor Squall",
			"Magnetar Shear",
			"Coronal Gust",
			"Belt Cavitation"
		]);
		const hullRisk = 10 + depth * 3;
		const crewHpRisk = 8 + depth * 2;
		return {
			id,
			family,
			title,
			subtitle: "Space Hazard",
			detail: `Threatens ${hullRisk} Hull stress (Min ${INITIAL_PRICES.minFloorRiskPct}% floor risk never drops to 0%).`,
			floorRiskPct: INITIAL_PRICES.minFloorRiskPct,
			goodId: pickMineralForTier(rng, depth + 1, miningLevel, miningPool),
			goodQty: 1,
			data: 7 + depth * 2,
			hullRisk,
			crewHpRisk,
			tacticSafeLabel: "Evasive Helm (Traits & Shields cut loss, >=12% floor risk)",
			tacticBoldLabel: "Push Core Through (Bonus Mineral + Data, higher hazard)"
		};
	}
	const title = pick(rng, [
		"Claim Jumpers",
		"Void Scavengers",
		"Rogue Mining Drone",
		"Corrupt Patrol Skiff"
	]);
	const hullRisk = 14 + depth * 4;
	return {
		id,
		family,
		title,
		subtitle: "Hostile Contact",
		detail: `Armed interceptors demanding salvage. Deter with Hardpoints or raid (Min ${INITIAL_PRICES.minFloorRiskPct + 6}% floor risk).`,
		floorRiskPct: INITIAL_PRICES.minFloorRiskPct + 6,
		goodId: "ferronium",
		goodQty: 2,
		data: 6 + depth * 2,
		dm: depth >= 2 && rng() < .28 ? 1 : 0,
		hullRisk,
		crewHpRisk: 10 + depth * 2,
		tacticSafeLabel: "Deter / Outrun (Hardpoints + Traits blunt hit)",
		tacticBoldLabel: "Counter-Salvage (Seize Ferronium + Data, risk Hull hit)"
	};
}
function getShipSkillPools(state) {
	let piloting = state.ship.driveLevel * 2;
	let mining = state.ship.miningLevel * 2;
	let trade = Math.max(1, state.ship.cargoLevel);
	let engineering = state.ship.capacitorLevel * 2;
	let medical = state.ship.scannerLevel;
	let gunnery = state.ship.hardpointLevel * 2;
	for (const c of state.crew) {
		if (c.assignment.kind !== "ship" || c.hp <= 15) continue;
		const rankBonus = c.rank === "Captain" ? 3 : c.rank === "Officer" ? 2 : 0;
		const pts = 2 + c.level + rankBonus;
		if (c.role === "Pilot") piloting += pts;
		if (c.role === "Prospector") mining += pts;
		if (c.role === "Quartermaster") trade += pts;
		if (c.role === "Engineer") engineering += pts;
		if (c.role === "Medic") medical += pts;
		if (c.role === "Pilot" || c.role === "Engineer" || c.rank === "Captain") gunnery += Math.floor(pts / 2);
	}
	return {
		piloting,
		mining,
		trade,
		engineering,
		medical,
		gunnery
	};
}
function createCardSession(state, mode, nodeId, poiId, sourceLabel, now = Date.now()) {
	const skills = getShipSkillPools(state);
	const traits = aggregateShipTraitEffects(state.crew);
	const rng = mulberry32(hashSeed(`cards-${mode}-${nodeId}-${poiId || ""}-${now}`));
	const cards = [];
	for (let i = 0; i < 5; i++) cards.push(generateSingleCard(rng, mode, state.sector.depth, state.ship.miningLevel, skills.mining, i + 1));
	const controlsLeft = 1 + Math.floor((state.ship.scannerLevel - 1) / 2) + (skills.piloting >= 6 ? 1 : 0) + traits.extraCardControls;
	return {
		id: `run-${hashSeed(`${now}-${nodeId}-${mode}`)}`,
		mode,
		sourceLabel,
		nodeId,
		poiId,
		cards,
		controlsLeft,
		captainUsed: false,
		phase: "rigging",
		drawnIndex: null
	};
}
// src/scripts/power.ts
var POWER_MODULE_IDS = [
	"lifeSupport",
	"shields",
	"engines",
	"scanner",
	"warpDrive",
	"weapons",
	"cargo"
];
var POWER_PROFILES = {
	balanced: {
		label: "Balanced",
		desc: "Keeps Life Support, Shields, Engines & Scanners ahead of Weapons and Cargo cranes.",
		order: [
			"lifeSupport",
			"shields",
			"engines",
			"scanner",
			"warpDrive",
			"weapons",
			"cargo"
		]
	},
	combat: {
		label: "Combat",
		desc: "Locks Shields and Weapons near top priority ahead of Engines and Scanners.",
		order: [
			"lifeSupport",
			"shields",
			"weapons",
			"engines",
			"warpDrive",
			"scanner",
			"cargo"
		]
	},
	exploration: {
		label: "Exploration",
		desc: "Prioritizes Scanners, Warp Drive & Engines for deep-basin charting.",
		order: [
			"lifeSupport",
			"scanner",
			"warpDrive",
			"engines",
			"shields",
			"cargo",
			"weapons"
		]
	},
	emergency: {
		label: "Emergency",
		desc: "Strict Life Support & Escape Drive survival order; sheds auxiliary loads early.",
		order: [
			"lifeSupport",
			"engines",
			"warpDrive",
			"shields",
			"scanner",
			"weapons",
			"cargo"
		]
	}
};
function createDefaultPowerNetwork() {
	return {
		reactor: {
			outputLevel: 1,
			efficiencyLevel: 1,
			reliabilityLevel: 1,
			damagePct: 0,
			offlineReason: "none",
			offlineActivityId: null
		},
		distributor: { deliveryLevel: 1 },
		reserve: {
			current: INITIAL_PRICES.prototype.reserveBaseCapacityMwSec,
			capacityLevel: 1
		},
		activeProfile: "balanced",
		customPriority: [...POWER_PROFILES.balanced.order]
	};
}
function getProfilePriorityOrder(net) {
	if (net.activeProfile === "custom" && Array.isArray(net.customPriority) && net.customPriority.length === POWER_MODULE_IDS.length) return net.customPriority;
	return (net.activeProfile === "custom" ? POWER_PROFILES.balanced : POWER_PROFILES[net.activeProfile]).order;
}
function getReserveCapacityMwSec(net) {
	return INITIAL_PRICES.prototype.reserveBaseCapacityMwSec + (Math.max(1, net.reserve.capacityLevel) - 1) * INITIAL_PRICES.prototype.reservePerLevelMwSec;
}
function setPowerProfile(state, profile) {
	state.powerNetwork.activeProfile = profile;
}
function moveCustomPriorityModule(state, moduleId, dir) {
	const arr = [...getProfilePriorityOrder(state.powerNetwork)];
	const idx = arr.indexOf(moduleId);
	if (idx < 0) return;
	const swapIdx = idx + dir;
	if (swapIdx < 0 || swapIdx >= arr.length) return;
	[arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
	state.powerNetwork.customPriority = arr;
	state.powerNetwork.activeProfile = "custom";
}
// src/scripts/economy.ts
var FACTIONS_CATALOG = {
	league: {
		id: "league",
		name: "Frontier Trade League",
		shortName: "Frontier League",
		color: "#64f4df",
		motto: "Open lanes, stocked colonies, fair tariffs.",
		perkSummary: "Standing improves Colony Hub prices and rewards steady supply deliveries."
	},
	guild: {
		id: "guild",
		name: "Aethel Science Guild",
		shortName: "Aethel Guild",
		color: "#9ec5ff",
		motto: "Every horizon charted; every ore analyzed.",
		perkSummary: "High Guild standing boosts Refinery Research Data output and Exploration telemetry."
	},
	syndicate: {
		id: "syndicate",
		name: "Iron Belt Syndicate",
		shortName: "Iron Syndicate",
		color: "#ffb469",
		motto: "Control the vein, dictate the price.",
		perkSummary: "Respects Bounty patrols, Ore monopolies, and aggressive scarcity speculation."
	}
};
var HUB_CHAINS = {
	Agrarian: {
		produces: [
			"rations",
			"water",
			"plants"
		],
		consumes: [
			"vitamins",
			"stardust_ore",
			"volatile_gas"
		]
	},
	Industrial: {
		produces: [
			"ferronium",
			"precision_alloys",
			"rarium"
		],
		consumes: [
			"rations",
			"water",
			"stardust_ore"
		]
	},
	Medical: {
		produces: [
			"vitamins",
			"medicines",
			"plants"
		],
		consumes: [
			"water",
			"industrial_chemicals",
			"aetherium"
		]
	},
	Frontier: {
		produces: [
			"water",
			"rations",
			"volatile_gas"
		],
		consumes: [
			"medicines",
			"ferronium",
			"sparklight"
		]
	},
	Research: {
		produces: [
			"photonic_circuits",
			"vitamins",
			"aetherium"
		],
		consumes: [
			"sparklight",
			"industrial_chemicals",
			"voidium"
		]
	}
};
var STATION_CHAINS = {
	Mining: {
		produces: [
			"stardust_ore",
			"ferronium",
			"sparklight"
		],
		consumes: [
			"rations",
			"water",
			"medicines"
		]
	},
	Refinery: {
		produces: [
			"industrial_chemicals",
			"precision_alloys",
			"rarium"
		],
		consumes: [
			"stardust_ore",
			"volatile_gas",
			"water"
		]
	},
	Orbital: {
		produces: [
			"rations",
			"water",
			"ship_components"
		],
		consumes: [
			"precision_alloys",
			"photonic_circuits",
			"medicines"
		]
	},
	Research: {
		produces: [
			"photonic_circuits",
			"aetherium",
			"vitamins"
		],
		consumes: [
			"plants",
			"rarium",
			"industrial_chemicals"
		]
	}
};
function createMarketForPoi(produces, consumes, depth, kind = "hub") {
	const stock = {};
	const maxStockUnits = 18 + depth * 2;
	for (const g of GOODS_LIST) if (produces.includes(g.id)) stock[g.id] = Math.min(maxStockUnits, 10 + depth * 2);
	else if (consumes.includes(g.id)) stock[g.id] = 3 + Math.min(3, depth);
	else stock[g.id] = Math.min(maxStockUnits, 4 + Math.floor(depth / 2));
	const baseReserve = kind === "station" ? 1200 + depth * 600 : 900 + depth * 450;
	return {
		produces: [...produces],
		consumes: [...consumes],
		stock,
		maxStockUnits,
		creditReserve: baseReserve,
		maxCreditReserve: baseReserve * 3,
		lastTickAt: 0
	};
}
function getPoiFaction(poi) {
	if (poi.hub) return poi.hub.faction;
	if (poi.station) return poi.station.faction;
	return "league";
}
function getTotalHoardedQty(state, goodId) {
	let total = state.cargo[goodId] || 0;
	for (const node of state.sector.nodes) for (const poi of node.system.pois) if (poi.station && (poi.station.claimed || isHeliosAnchorStation(state.sector.depth, node.id, poi.id))) total += poi.station.warehouse?.[goodId] || 0;
	return total;
}
function getSectorAvailableSupply(state, goodId) {
	let total = 0;
	for (const node of state.sector.nodes) {
		if (!node.revealed) continue;
		for (const poi of node.system.pois) {
			const market = poi.hub?.market || poi.station?.market;
			if (market) total += market.stock[goodId] || 0;
		}
	}
	return total;
}
function isMarketCornered(state, goodId) {
	const hoarded = getTotalHoardedQty(state, goodId);
	if (hoarded < INITIAL_PRICES.economy.monopolyStockThreshold) return false;
	return hoarded >= Math.max(getSectorAvailableSupply(state, goodId), 28) * .45;
}
function tickSectorMarkets(state, elapsedSec, now = Date.now()) {
	if (elapsedSec <= 0) return;
	const cycleProgress = elapsedSec / INITIAL_PRICES.economy.marketTickSec;
	if (cycleProgress <= 0) return;
	for (const node of state.sector.nodes) for (const poi of node.system.pois) {
		const market = poi.hub?.market || poi.station?.market;
		if (!market) continue;
		if (poi.locationPower ? poi.locationPower.operational : true) for (const req of market.consumes) {
			const cur = market.stock[req] ?? 0;
			if (cur > 0) {
				const delta = Math.min(cur, .18 * cycleProgress);
				market.stock[req] = Math.max(0, Number((cur - delta).toFixed(2)));
			}
		}
		market.lastTickAt = now;
	}
}
function getFactionDiscountMult(rep, side) {
	const clamped = Math.max(-100, Math.min(100, rep));
	if (side === "buy") return 1 - clamped * .0014;
	return 1 + clamped * .0016;
}
function getDynamicMarketPrice(goodId, market, faction, side, state, tradePool, crewScope) {
	const def = getGoodDef(goodId);
	const stock = Math.floor(market.stock[goodId] ?? 5);
	const isProd = market.produces.includes(goodId);
	const isCons = market.consumes.includes(goodId);
	const traits = crewScope ? aggregateCrewTraitEffects(crewScope) : aggregateShipTraitEffects(state.crew);
	const depthScale = def.category === "mineral" ? 1 + (state.sector.depth - 1) * .14 : 1 + (state.sector.depth - 1) * .08;
	const repMult = getFactionDiscountMult(state.reputation[faction] || 0, side);
	const cornered = isMarketCornered(state, goodId);
	const rawScarcity = stock <= 0 ? 1.68 : stock <= 2 ? 1.44 : stock <= 4 ? 1.22 : stock >= 14 ? .78 : 1;
	const monopolyBoost = cornered && side === "sell" ? 1.32 : 1;
	const scarcityMult = Math.min(INITIAL_PRICES.economy.maxScarcityMult, Number((rawScarcity * monopolyBoost).toFixed(2)));
	if (side === "buy") {
		const baseRoleMult = isProd ? .68 : isCons ? 1.34 : 1.06;
		const buyScarcity = stock <= 1 ? 1.45 : stock <= 3 ? 1.2 : stock >= 12 ? .85 : 1;
		const tradeDiscount = Math.min(.18, tradePool * .015) + Math.max(0, traits.tradeMult - 1) * .35;
		return {
			price: Math.max(5, Math.round(def.baseCredits * depthScale * baseRoleMult * buyScarcity * repMult * Math.max(.7, 1 - tradeDiscount))),
			stock,
			monopolyCornered: cornered,
			scarcityMult: buyScarcity
		};
	}
	const baseSellMult = isCons ? 1.54 : isProd ? .72 : .94;
	const tradeBoost = Math.min(.24, tradePool * .022) + (traits.tradeMult - 1);
	const oversupplyTrim = stock >= 16 ? .76 : 1;
	const rawSell = def.baseCredits * depthScale * baseSellMult * scarcityMult * oversupplyTrim * repMult * Math.max(.8, 1 + tradeBoost);
	return {
		price: Math.max(5, Math.round(rawSell)),
		stock,
		monopolyCornered: cornered,
		scarcityMult
	};
}
/** Fee rate for trading at a POI. Stations the player has claimed get a discount. */
function getTradeFeeRate(poi) {
	const base = INITIAL_PRICES.economy.tradeFeeRate;
	return poi.station?.claimed ? base * INITIAL_PRICES.economy.ownedStationFeeMult : base;
}
function marketAtStock(market, goodId, level) {
	return {
		...market,
		stock: {
			...market.stock,
			[goodId]: level
		}
	};
}
/**
* Price of ONE unit at a given integer stock level, before fees.
* buy: price of the unit that takes stock from `level` to `level - 1`.
* sell: price of the unit that takes stock from `level` to `level + 1`, never
* above the ceiling fraction of the buy price for that same unit.
*/
function getUnitPriceAtStock(goodId, market, faction, side, state, tradePool, level, crewScope) {
	if (side === "buy") return getDynamicMarketPrice(goodId, marketAtStock(market, goodId, level), faction, "buy", state, tradePool, crewScope).price;
	const sellQ = getDynamicMarketPrice(goodId, marketAtStock(market, goodId, level), faction, "sell", state, tradePool, crewScope);
	const buyBack = getDynamicMarketPrice(goodId, marketAtStock(market, goodId, level + 1), faction, "buy", state, tradePool, crewScope).price;
	const surge = sellQ.monopolyCornered ? 1.32 : 1;
	const ceiling = Math.floor(buyBack * INITIAL_PRICES.economy.sellToBuyCeiling * surge);
	return Math.max(1, Math.min(sellQ.price, ceiling));
}
/** Quote a whole order. Each unit is priced at the stock level it would be traded at. */
function quoteTrade(goodId, poi, side, state, tradePool, qty, crewScope) {
	const market = poi.hub?.market || poi.station?.market;
	const feeRate = getTradeFeeRate(poi);
	if (!market || qty <= 0) return {
		qty: 0,
		gross: 0,
		fee: 0,
		total: 0,
		feeRate,
		firstUnit: 0
	};
	const faction = getPoiFaction(poi);
	const stockFloor = Math.floor(market.stock[goodId] ?? 0);
	const units = side === "buy" ? Math.min(Math.floor(qty), stockFloor) : Math.floor(qty);
	let gross = 0;
	let firstGross = 0;
	for (let i = 0; i < units; i++) {
		const unit = getUnitPriceAtStock(goodId, market, faction, side, state, tradePool, side === "buy" ? stockFloor - i : stockFloor + i, crewScope);
		if (i === 0) firstGross = unit;
		gross += unit;
	}
	if (units <= 0) firstGross = getUnitPriceAtStock(goodId, market, faction, side, state, tradePool, stockFloor, crewScope);
	const total = side === "buy" ? Math.ceil(gross * (1 + feeRate)) : Math.floor(gross * (1 - feeRate));
	const firstUnit = side === "buy" ? Math.ceil(firstGross * (1 + feeRate)) : Math.floor(firstGross * (1 - feeRate));
	return {
		qty: units,
		gross,
		fee: Math.abs(total - gross),
		total,
		feeRate,
		firstUnit
	};
}
// src/scripts/procedural.ts
var SECTOR_PREFIXES = [
	"Helios",
	"Vega",
	"Kestrel",
	"Nyx",
	"Aethel",
	"Cygnus",
	"Lyra",
	"Ophiuch",
	"Sable",
	"Orin",
	"Thule",
	"Cetus",
	"Eridan",
	"Vesper",
	"Solace",
	"Draco"
];
var SECTOR_SUFFIXES = [
	"Corridor",
	"Expanse",
	"Drift",
	"Caldera",
	"Reach",
	"Shroud",
	"Basin",
	"Verge"
];
var NODE_NAMES = [
	"Vanth",
	"Pelagos",
	"Cinder",
	"Aurelia",
	"Kallisto",
	"Tarsis",
	"Mire",
	"Nereid",
	"Vespera",
	"Onyx",
	"Boreal",
	"Halcyon",
	"Zephyr",
	"Thalos",
	"Khor",
	"Icarus",
	"Siren",
	"Pyre",
	"Calypso",
	"Veridian",
	"Asteria",
	"Hyperion",
	"Nadir",
	"Umbra"
];
var MOON_SUFFIXES = [
	"a",
	"b",
	"c"
];
var NEBULA_TINTS = [
	"#3b82f6",
	"#06b6d4",
	"#8b5cf6",
	"#ec4899",
	"#f59e0b",
	"#10b981"
];
var BIOME_PALETTE = {
	"Anchor Beacon": {
		color: "#64f4df",
		risk: 0,
		mult: 1
	},
	"Cryo-World": {
		color: "#7cc4ff",
		risk: 1,
		mult: 1.2
	},
	"Shattered Ring": {
		color: "#ffb469",
		risk: 2,
		mult: 1.45
	},
	"Dark Matter Vein": {
		color: "#b78cff",
		risk: 2,
		mult: 1.65
	},
	"Derelict Station": {
		color: "#9ec5ff",
		risk: 2,
		mult: 1.55
	},
	"Ancient Monolith": {
		color: "#64f4df",
		risk: 3,
		mult: 1.9
	},
	"Nebula Drift": {
		color: "#f472b6",
		risk: 1,
		mult: 1.35
	},
	"Void Rift": {
		color: "#ff7a7a",
		risk: 3,
		mult: 2.2
	}
};
var HUB_PROFILES = {
	Agrarian: {
		surplus: [
			"rations",
			"water",
			"plants"
		],
		demand: [
			"ferronium",
			"sparklight",
			"medicines"
		],
		label: "Agrarian Dome Hub",
		faction: "league"
	},
	Industrial: {
		surplus: [
			"ferronium",
			"stardust_ore",
			"rarium"
		],
		demand: [
			"rations",
			"water",
			"vitamins"
		],
		label: "Foundry & Mining Hub",
		faction: "syndicate"
	},
	Medical: {
		surplus: [
			"vitamins",
			"medicines",
			"plants"
		],
		demand: [
			"sparklight",
			"aetherium",
			"water"
		],
		label: "Bio-Medical Habitat",
		faction: "league"
	},
	Frontier: {
		surplus: [
			"water",
			"stardust_ore",
			"rations"
		],
		demand: [
			"medicines",
			"rarium",
			"voidium"
		],
		label: "Frontier Trade Port",
		faction: "league"
	},
	Research: {
		surplus: [
			"sparklight",
			"vitamins",
			"aetherium"
		],
		demand: [
			"voidium",
			"rarium",
			"plants"
		],
		label: "Orbital Science Enclave",
		faction: "guild"
	}
};
var ANOMALY_TEMPLATES = [
	{
		title: "Collapsed Dyson Relay",
		desc: "Half-shattered solar mirrors still channel faint dimensional energy.",
		biomes: [
			"Shattered Ring",
			"Derelict Station",
			"Anchor Beacon"
		],
		choices: (d, n) => [{
			id: "harvest",
			label: "Siphon Capacitor Core",
			detail: "Low risk · Extracts Ferronium & Telemetry Data",
			riskPct: 12,
			creditsMult: 0,
			dataReward: 6 + d * 2,
			dmReward: 0,
			goodReward: {
				id: "ferronium",
				qty: 2
			},
			logText: `Siphoned residual power and Ferronium plating from ${n}'s collapsed relay.`
		}, {
			id: "breach",
			label: "Overload & Breach Containment",
			detail: "Moderate risk · High chance of Dark Matter & Sparklight",
			riskPct: 34,
			creditsMult: 0,
			dataReward: 10 + d * 3,
			dmReward: 1 + Math.floor(d / 2),
			goodReward: {
				id: "sparklight",
				qty: 2
			},
			logText: `Breached the containment lattice at ${n}, recovering Dark Matter!`
		}]
	},
	{
		title: "Crystalline Void Echo",
		desc: "A resonant lattice hums inside the crust, bending local starlight.",
		biomes: [
			"Dark Matter Vein",
			"Cryo-World",
			"Void Rift"
		],
		choices: (d, n) => [{
			id: "scan",
			label: "Harmonic Resonance Scan",
			detail: "Low risk · Research Data & Aetherium sample",
			riskPct: 12,
			creditsMult: 0,
			dataReward: 12 + d * 3,
			dmReward: 0,
			goodReward: {
				id: "aetherium",
				qty: 1
			},
			logText: `Recorded harmonic telemetry from ${n}'s crystalline echo.`
		}, {
			id: "extract",
			label: "Laser-Core Extraction",
			detail: "High risk · Volatile Dark Matter & Voidium extraction",
			riskPct: 38,
			creditsMult: 0,
			dataReward: 8 + d * 2,
			dmReward: 2 + Math.floor(d / 2),
			goodReward: {
				id: d >= 2 ? "voidium" : "rarium",
				qty: 1
			},
			logText: `Extracted a pristine Dark Matter cluster from ${n}!`
		}]
	},
	{
		title: "Sleeping Star-Monolith",
		desc: "Obsidian geometry orbits silently, broadcasting pre-collapse coordinates.",
		biomes: [
			"Ancient Monolith",
			"Nebula Drift",
			"Void Rift"
		],
		choices: (d, n) => [{
			id: "decode",
			label: "Translate Star Glyphs",
			detail: "Low risk · Large Research Data haul",
			riskPct: 12,
			creditsMult: 0,
			dataReward: 16 + d * 4,
			dmReward: 1,
			logText: `Decoded ancient star charts embedded in ${n}'s monolith.`
		}, {
			id: "awaken",
			label: "Pulse Beacon Frequency",
			detail: "Moderate risk · Dark Matter surge & Aetherium sample",
			riskPct: 28,
			creditsMult: 0,
			dataReward: 12 + d * 3,
			dmReward: 2 + Math.floor(d / 2),
			goodReward: {
				id: "aetherium",
				qty: 1
			},
			logText: `Synchronized with the ${n} monolith—an energy wave swept the hull!`
		}]
	}
];
var ROMAN = [
	"I",
	"II",
	"III",
	"IV",
	"V"
];
var STAR_PAIRS = [
	{
		cfg: "single",
		a: {
			cls: "G-Type Yellow",
			color: "#ffd984",
			r: 22
		}
	},
	{
		cfg: "single",
		a: {
			cls: "O-Type Blue Giant",
			color: "#7cc4ff",
			r: 25
		}
	},
	{
		cfg: "single",
		a: {
			cls: "K-Type Amber",
			color: "#ffb469",
			r: 20
		}
	},
	{
		cfg: "single",
		a: {
			cls: "M-Type Crimson",
			color: "#ff7a7a",
			r: 19
		}
	},
	{
		cfg: "binary",
		a: {
			cls: "A-Type Azure Twin",
			color: "#8de4ff",
			r: 17
		},
		b: {
			cls: "K-Type Companion",
			color: "#ffb469",
			r: 12
		}
	},
	{
		cfg: "binary",
		a: {
			cls: "B-Type Blue Primary",
			color: "#64f4df",
			r: 18
		},
		b: {
			cls: "M-Type Red Dwarf",
			color: "#ff7a7a",
			r: 11
		}
	},
	{
		cfg: "ternary",
		a: {
			cls: "F-Type Primary",
			color: "#fff0c4",
			r: 16
		},
		b: {
			cls: "K-Type Secondary",
			color: "#ffb469",
			r: 11
		},
		c: {
			cls: "M-Type Outer Companion",
			color: "#ff7a7a",
			r: 8
		}
	},
	{
		cfg: "black_hole",
		a: {
			cls: "Singularity Core",
			color: "#b78cff",
			r: 18
		}
	}
];
var PLANET_SUBTYPES = [
	{
		name: "Verdant Exoplanet",
		color: "#5eead4",
		mult: 1.32,
		habitableBias: "Agrarian"
	},
	{
		name: "Oceanic Sphere",
		color: "#64f4df",
		mult: 1.28,
		habitableBias: "Medical"
	},
	{
		name: "Basalt Frontier World",
		color: "#ffb469",
		mult: 1.25,
		habitableBias: "Industrial"
	},
	{
		name: "Cryo-World Colony",
		color: "#7cc4ff",
		mult: 1.2,
		habitableBias: "Research"
	},
	{
		name: "Gas Giant",
		color: "#b78cff",
		mult: 1.45,
		habitableBias: null
	}
];
var BASE_NAMES = {
	Mining: [
		"Extractor Rig",
		"Belt Foundry",
		"Core Quarry"
	],
	Refinery: [
		"Smelter Array",
		"Catalyst Refinery",
		"Ore Crucible"
	],
	Orbital: [
		"Starport Hub",
		"Orbital Exchange",
		"Transit Bastion"
	],
	Research: [
		"Observatory Lab",
		"Telemetry Spire",
		"Deep Array"
	]
};
var STATION_SPECIALTIES = [
	"Mining",
	"Refinery",
	"Orbital",
	"Research"
];
var ASTEROID_NAMES = [
	"Silicate Belt",
	"Ferric Asteroid Belt",
	"Kestrel Debris Belt",
	"Sparklight Ring"
];
function orbitCoords(orbitRadius, angleDeg) {
	const rad = angleDeg * Math.PI / 180;
	return {
		x: Math.round(450 + Math.cos(rad) * orbitRadius * 1.42),
		y: Math.round(260 + Math.sin(rad) * orbitRadius * .84)
	};
}
function calculateDistanceLy(ax, ay, bx, by) {
	const distPx = Math.hypot(bx - ax, by - ay);
	return Number((distPx / INITIAL_PRICES.prototype.pxPerLy).toFixed(1));
}
function createUnenteredSystemPlaceholder() {
	return {
		isBinary: false,
		centralConfig: "single",
		classification: "Uncharted — Enter system to survey structure",
		stars: [],
		pois: [],
		randomSpawnCount: 0
	};
}
function createRandomSystemPoi(rng, depth, nodeName, seq) {
	const roll = rng();
	const orbitRadius = Math.round(randRange(rng, 92, 224));
	const angleDeg = Math.round(randRange(rng, 12, 348));
	const { x, y } = orbitCoords(orbitRadius, angleDeg);
	if (roll < .55) return {
		id: `poi-dep-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
		kind: "deposit",
		persistent: false,
		name: pick(rng, [
			"Rich Ore Seam",
			"Frozen Ice Comet",
			"Drift Crystal Vein",
			"Salvage Freight Pod"
		]),
		subtitle: "Drifting Deposit",
		description: "Transient resource pocket drifting between orbits. Yields Cargo Minerals and Research Data.",
		orbitRadius,
		angleDeg,
		x,
		y,
		color: "#ffd166",
		size: 7.5,
		yieldMult: Number((1 + depth * .14).toFixed(2)),
		dataBonus: 4 + depth,
		dmBonus: rng() < .16 ? 1 : 0,
		lastHarvestedAt: 0,
		consumed: false
	};
	const encTpl = pick(rng, ANOMALY_TEMPLATES);
	return {
		id: `poi-enc-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
		kind: "encounter",
		persistent: false,
		name: pick(rng, [
			"Unidentified Vessel",
			"Card Contact Beacon",
			"Rogue Prospectors",
			"Vault Capsule"
		]),
		subtitle: "Rolling Encounter",
		description: "Active deep-space contact. Draw from the Rolling Exploration Deck to resolve or claim salvage.",
		orbitRadius,
		angleDeg,
		x,
		y,
		color: "#ff7a7a",
		size: 8.5,
		yieldMult: Number((1.35 + depth * .18).toFixed(2)),
		dataBonus: 8 + depth * 2,
		dmBonus: 1,
		lastHarvestedAt: 0,
		consumed: false,
		encounter: {
			id: `sys-enc-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
			title: encTpl.title,
			description: encTpl.desc,
			resolved: false,
			choices: encTpl.choices(depth, nodeName)
		}
	};
}
function buildHubMeta(archetype, depth) {
	const prof = HUB_PROFILES[archetype];
	const chain = HUB_CHAINS[archetype];
	return {
		archetype,
		faction: prof.faction,
		surplus: [...prof.surplus],
		demand: [...prof.demand],
		outpostSettled: false,
		outpostLevel: 0,
		outpostCrewId: null,
		outpostStorage: {},
		outpostReserved: {},
		outpostCargoModules: 0,
		outpostCapabilities: archetype === "Industrial" ? ["outpost_fab", "refinery"] : ["outpost_fab"],
		market: createMarketForPoi(chain.produces, chain.consumes, depth, "hub")
	};
}
function stationFaction(spec) {
	if (spec === "Mining" || spec === "Refinery") return "syndicate";
	if (spec === "Research") return "guild";
	return "league";
}
function generateStarSystem(depth, seed, nodeName, biome) {
	const rng = mulberry32(seed ^ hashSeed(`sys-${depth}-${nodeName}`));
	const isAnchor = biome === "Anchor Beacon";
	let pairChoice = STAR_PAIRS[0];
	if (!isAnchor) {
		const roll = rng();
		if (biome === "Void Rift" || biome === "Dark Matter Vein" && roll < .45) pairChoice = STAR_PAIRS[7];
		else if (roll < .16) pairChoice = STAR_PAIRS[6];
		else if (roll < .44) pairChoice = STAR_PAIRS[4 + Math.floor(rng() * 2)];
		else pairChoice = STAR_PAIRS[Math.floor(rng() * 4)];
	}
	const centralConfig = pairChoice.cfg;
	const isBinary = centralConfig === "binary" || centralConfig === "ternary";
	let stars;
	if (centralConfig === "black_hole") stars = [{
		name: `${nodeName} Singularity`,
		spectralClass: pairChoice.a.cls,
		color: pairChoice.a.color,
		radius: pairChoice.a.r,
		orbitRadius: 0,
		angleDeg: 0
	}];
	else if (centralConfig === "ternary" && pairChoice.b && pairChoice.c) stars = [
		{
			name: `${nodeName} A`,
			spectralClass: pairChoice.a.cls,
			color: pairChoice.a.color,
			radius: pairChoice.a.r,
			orbitRadius: 18,
			angleDeg: 0
		},
		{
			name: `${nodeName} B`,
			spectralClass: pairChoice.b.cls,
			color: pairChoice.b.color,
			radius: pairChoice.b.r,
			orbitRadius: 24,
			angleDeg: 135
		},
		{
			name: `${nodeName} C`,
			spectralClass: pairChoice.c.cls,
			color: pairChoice.c.color,
			radius: pairChoice.c.r,
			orbitRadius: 28,
			angleDeg: 255
		}
	];
	else if (pairChoice.b) stars = [{
		name: `${nodeName} A`,
		spectralClass: pairChoice.a.cls,
		color: pairChoice.a.color,
		radius: pairChoice.a.r,
		orbitRadius: 22,
		angleDeg: 25
	}, {
		name: `${nodeName} B`,
		spectralClass: pairChoice.b.cls,
		color: pairChoice.b.color,
		radius: pairChoice.b.r,
		orbitRadius: 22,
		angleDeg: 205
	}];
	else stars = [{
		name: `${nodeName} Prime`,
		spectralClass: pairChoice.a.cls,
		color: pairChoice.a.color,
		radius: pairChoice.a.r,
		orbitRadius: 0,
		angleDeg: 0
	}];
	const classification = centralConfig === "black_hole" ? "Black-Hole Accretion System" : centralConfig === "ternary" ? `Ternary Star (${pairChoice.a.cls.split(" ")[0]} + Dual Companions)` : centralConfig === "binary" ? `Binary Star (${pairChoice.a.cls.split(" ")[0]} + ${pairChoice.b.cls.split(" ")[0]})` : `${pairChoice.a.cls} Star`;
	const pois = [];
	const planetCount = isAnchor ? 3 : 2 + Math.floor(rng() * 3);
	const planetOrbits = [
		94,
		138,
		182,
		224
	];
	let hubPlaced = false;
	for (let i = 0; i < planetCount; i++) {
		const sub = i === 0 && isAnchor ? PLANET_SUBTYPES[0] : pick(rng, PLANET_SUBTYPES);
		const orbitR = planetOrbits[i];
		const angle = Math.round(randRange(rng, 22, 338));
		const { x, y } = orbitCoords(orbitR, angle);
		const hasRings = sub.name === "Gas Giant" || rng() < .24;
		const moonCount = isAnchor && i === 0 ? 1 : Math.floor(rng() * 3);
		let hub;
		if (sub.habitableBias && (!hubPlaced || rng() < .55)) {
			hub = buildHubMeta(isAnchor && i === 1 ? "Frontier" : sub.habitableBias, depth);
			hubPlaced = true;
		}
		const planetId = `planet-${i}`;
		pois.push({
			id: planetId,
			kind: "planet",
			persistent: true,
			name: `${nodeName} ${ROMAN[i]}`,
			subtitle: `Unconfirmed ${sub.name}`,
			description: `Unconfirmed ${sub.name} orbiting within ${nodeName}. Survey the surface to reveal local conditions and installations.`,
			orbitRadius: orbitR,
			angleDeg: angle,
			x,
			y,
			color: sub.color,
			size: sub.name === "Gas Giant" ? 12 : Math.round(randRange(rng, 8, 11)),
			hasRings,
			moons: moonCount,
			explored: false,
			installationsRevealed: false,
			commercialFacilityDiscovered: false,
			hasCommercialInfrastructure: Boolean(hub),
			yieldMult: Number((sub.mult * (1 + (depth - 1) * .16)).toFixed(2)),
			dataBonus: 5 + depth,
			dmBonus: 0,
			lastHarvestedAt: 0,
			consumed: false,
			hub
		});
		for (let m = 0; m < moonCount; m++) {
			const moonAng = m * 2.15 + .55;
			const moonDist = 23 + m * 6;
			const mx = Math.round(x + Math.cos(moonAng) * moonDist);
			const my = Math.round(y + Math.sin(moonAng) * moonDist);
			const hasSurveyStation = m === 0 && (isAnchor || rng() < .4);
			pois.push({
				id: `${planetId}-moon-${m}`,
				kind: "moon",
				persistent: true,
				parentPlanetId: planetId,
				name: `${nodeName} ${ROMAN[i]}-${MOON_SUFFIXES[m] || m + 1}`,
				subtitle: hasSurveyStation ? "Surveyable Moon (Regolith Relay)" : "Natural Satellite",
				description: `Independently navigable moon orbiting ${nodeName} ${ROMAN[i]}. Inspect & survey to collect ore samples or establish a lunar outpost cache.`,
				orbitRadius: orbitR,
				angleDeg: angle,
				x: mx,
				y: my,
				color: "#dcebff",
				size: 5,
				explored: false,
				installationsRevealed: false,
				yieldMult: Number((1.15 + depth * .12).toFixed(2)),
				dataBonus: 4 + depth,
				dmBonus: 0,
				lastHarvestedAt: 0,
				consumed: false
			});
		}
	}
	const baseOrbit = 118;
	const baseAngle = Math.round(randRange(rng, 40, 320));
	const basePos = orbitCoords(baseOrbit, baseAngle);
	const specialty = isAnchor ? "Orbital" : biome === "Shattered Ring" ? "Mining" : biome === "Ancient Monolith" ? "Research" : pick(rng, STATION_SPECIALTIES);
	const stChain = STATION_CHAINS[specialty];
	const stCapabilities = specialty === "Research" ? [
		"ordinary_engineering",
		"advanced_engineering",
		"research_lab"
	] : specialty === "Mining" || specialty === "Refinery" ? ["ordinary_engineering", "refinery"] : ["ordinary_engineering"];
	pois.push({
		id: "poi-base-0",
		kind: "base",
		persistent: true,
		name: `${nodeName} ${pick(rng, BASE_NAMES[specialty])}`,
		subtitle: `${specialty} Station`,
		description: `Orbital ${specialty} station. Dock to repair, manage independent Station Storage, perform facility upgrades, and trade supply chains.`,
		orbitRadius: baseOrbit,
		angleDeg: baseAngle,
		x: basePos.x,
		y: basePos.y,
		color: "#9ec5ff",
		size: 10.5,
		yieldMult: Number((1.25 + depth * .14).toFixed(2)),
		dataBonus: 7 + depth * 2,
		dmBonus: 0,
		lastHarvestedAt: 0,
		consumed: false,
		explored: true,
		installationsRevealed: true,
		commercialFacilityDiscovered: true,
		hasCommercialInfrastructure: true,
		station: {
			level: 1,
			specialty,
			faction: isAnchor ? "league" : stationFaction(specialty),
			claimed: false,
			lastDockAt: 0,
			assignedCrewId: null,
			warehouse: {},
			reservedCargo: {},
			storageCapacity: INITIAL_PRICES.prototype.stationBaseStorageCap,
			capabilities: stCapabilities,
			market: createMarketForPoi(stChain.produces, stChain.consumes, depth, "station")
		}
	});
	if (isAnchor || biome === "Shattered Ring" || rng() < .9) {
		const astOrbit = 160;
		const astAngle = (baseAngle + 150) % 360;
		const astPos = orbitCoords(astOrbit, astAngle);
		pois.push({
			id: "poi-ast-0",
			kind: "asteroids",
			persistent: true,
			name: `${nodeName} ${pick(rng, ASTEROID_NAMES)}`,
			subtitle: "Sweeping Asteroid Belt",
			description: "Dense orbital belt rich in Stardust Ore, Sparklight, Ferronium, and deep -ium veins. Launch a Rolling Mining Run or dispatch a Probe.",
			orbitRadius: astOrbit,
			angleDeg: astAngle,
			beltSpanDeg: Math.round(randRange(rng, 72, 118)),
			x: astPos.x,
			y: astPos.y,
			color: "#ffb469",
			size: 10.5,
			yieldMult: Number((1.45 + depth * .16).toFixed(2)),
			dataBonus: 4 + depth,
			dmBonus: rng() < .32 ? 1 : 0,
			lastHarvestedAt: 0,
			consumed: false
		});
	}
	const randCount = 2;
	for (let i = 0; i < randCount; i++) pois.push(createRandomSystemPoi(rng, depth, nodeName, i + 1));
	resolveSystemChartLayout(pois, rng, isAnchor);
	return {
		isBinary,
		centralConfig,
		classification,
		stars,
		pois,
		randomSpawnCount: randCount
	};
}
var CHART_ANCHOR_SLOTS = [
	[210, 148],
	[692, 148],
	[228, 378],
	[674, 378],
	[450, 96],
	[450, 424],
	[142, 266],
	[758, 266],
	[318, 122],
	[582, 122],
	[312, 404],
	[588, 404],
	[124, 150],
	[776, 150],
	[124, 386],
	[776, 386]
];
function isClearChartPoint(x, y, placed, minGap) {
	if (x < 92 || x > 808 || y < 74 || y > 436) return false;
	if (Math.hypot(x - 450, y - 260) < 92) return false;
	return placed.every((p) => Math.hypot(x - p.x, y - p.y) >= minGap);
}
function resolveSystemChartLayout(pois, rng, isAnchor) {
	const primaries = pois.filter((p) => p.kind !== "moon");
	const moonsByParent = /* @__PURE__ */ new Map();
	for (const p of pois) if (p.kind === "moon" && p.parentPlanetId) {
		const list = moonsByParent.get(p.parentPlanetId) ?? [];
		list.push(p);
		moonsByParent.set(p.parentPlanetId, list);
	}
	const slotOrder = [...CHART_ANCHOR_SLOTS];
	if (!isAnchor) for (let i = slotOrder.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[slotOrder[i], slotOrder[j]] = [slotOrder[j], slotOrder[i]];
	}
	const placed = [];
	const usedSlots = /* @__PURE__ */ new Set();
	for (const poi of primaries) {
		const minGap = poi.kind === "asteroids" ? 112 : poi.kind === "planet" || poi.kind === "base" ? 104 : 88;
		let chosen = null;
		for (let s = 0; s < slotOrder.length; s++) {
			if (usedSlots.has(s)) continue;
			const [sx, sy] = slotOrder[s];
			const jx = isAnchor ? 0 : Math.round((rng() - .5) * 26);
			const jy = isAnchor ? 0 : Math.round((rng() - .5) * 18);
			const cx = sx + jx;
			const cy = sy + jy;
			if (isClearChartPoint(cx, cy, placed, minGap)) {
				chosen = {
					x: cx,
					y: cy
				};
				usedSlots.add(s);
				break;
			}
		}
		if (!chosen) for (const gap of [
			minGap,
			84,
			72,
			60
		]) {
			for (let gy = 84; gy <= 426 && !chosen; gy += 34) for (let gx = 104; gx <= 796 && !chosen; gx += 42) if (isClearChartPoint(gx, gy, placed, gap)) chosen = {
				x: gx,
				y: gy
			};
			if (chosen) break;
		}
		if (chosen) {
			poi.x = chosen.x;
			poi.y = chosen.y;
			const dx = (poi.x - 450) / 1.42;
			const dy = (poi.y - 260) / .84;
			poi.orbitRadius = Math.max(40, Math.round(Math.hypot(dx, dy)));
			poi.angleDeg = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360);
		}
		placed.push({
			x: poi.x,
			y: poi.y
		});
	}
	for (const [parentId, moons] of moonsByParent) {
		const parent = pois.find((p) => p.id === parentId);
		if (!parent) continue;
		const baseAngle = Math.atan2(parent.y - 260, parent.x - 450);
		for (let m = 0; m < moons.length; m++) {
			const moon = moons[m];
			const dist = 34 + m * 8;
			let mx = Math.round(parent.x + Math.cos(baseAngle + m * 1.15) * dist);
			let my = Math.round(parent.y + Math.sin(baseAngle + m * 1.15) * dist);
			for (let step = 0; step < 12; step++) {
				const ang = baseAngle + step * (Math.PI * 2 / 12) + m * .6;
				const cx = Math.round(parent.x + Math.cos(ang) * dist);
				const cy = Math.round(parent.y + Math.sin(ang) * dist);
				if (cx >= 52 && cx <= 848 && cy >= 48 && cy <= 468 && Math.hypot(cx - 450, cy - 260) >= 68 && placed.every((p) => p.x === parent.x && p.y === parent.y || Math.hypot(cx - p.x, cy - p.y) >= 42)) {
					mx = cx;
					my = cy;
					break;
				}
			}
			moon.x = mx;
			moon.y = my;
			moon.orbitRadius = parent.orbitRadius;
			moon.angleDeg = parent.angleDeg;
			placed.push({
				x: mx,
				y: my
			});
		}
	}
}
function ensureNodeSystem(node, depth, seed) {
	if (node.entered && node.system && node.system.stars.length > 0) {
		for (const poi of node.system.pois) ensurePoiEconomicStructures(seed, depth, node, poi);
		return node.system;
	}
	const sys = generateStarSystem(depth, seed ^ (node.id === 0 ? 101 : node.id * 977), node.name, node.biome);
	node.system = sys;
	node.entered = true;
	for (const poi of sys.pois) ensurePoiEconomicStructures(seed, depth, node, poi);
	return sys;
}
function createAnomaly(rng, depth, nodeName, biome) {
	if (biome === "Anchor Beacon") return null;
	if (!(biome === "Ancient Monolith" || biome === "Void Rift" || biome === "Dark Matter Vein") && rng() > .58) return null;
	const matching = ANOMALY_TEMPLATES.filter((t) => t.biomes.includes(biome));
	const tpl = matching.length ? pick(rng, matching) : pick(rng, ANOMALY_TEMPLATES);
	return {
		id: `anom-${hashSeed(`${depth}-${nodeName}-${rng()}`)}`,
		title: tpl.title,
		description: tpl.desc,
		resolved: false,
		choices: tpl.choices(depth, nodeName)
	};
}
function generateSector(depth, seed) {
	const rng = mulberry32(seed ^ hashSeed(depth * 7919));
	const name = depth === 1 ? INITIAL_PRICES.prototype.startingSectorName : `${pick(rng, SECTOR_PREFIXES)} ${pick(rng, SECTOR_SUFFIXES)}`;
	const nebulaTint = pick(rng, NEBULA_TINTS);
	const width = 900 + Math.round(rng() * 140);
	const height = 520 + Math.round(rng() * 80);
	const cx = Math.round(width / 2);
	const cy = Math.round(height / 2);
	const count = Math.min(13, 9 + Math.floor((depth - 1) / 2));
	const coords = [{
		x: cx,
		y: cy
	}];
	const clusterA = {
		x: cx - randRange(rng, 180, 270),
		y: cy - randRange(rng, 70, 145)
	};
	const clusterB = {
		x: cx + randRange(rng, 190, 285),
		y: cy + randRange(rng, 45, 140)
	};
	for (let i = 1; i < count; i++) {
		let px;
		let py;
		if (i <= 2) {
			const ang = (i === 1 ? -.6 : 2.3) + randRange(rng, -.35, .35);
			const rad = randRange(rng, 118, 162);
			px = cx + Math.cos(ang) * rad * 1.1;
			py = cy + Math.sin(ang) * rad * .85;
		} else if (i <= 5) {
			px = clusterA.x + randRange(rng, -92, 92);
			py = clusterA.y + randRange(rng, -76, 76);
		} else if (i <= 8) {
			px = clusterB.x + randRange(rng, -96, 96);
			py = clusterB.y + randRange(rng, -78, 78);
		} else {
			const ang = randRange(rng, 0, Math.PI * 2);
			const rad = randRange(rng, 225, 345);
			px = cx + Math.cos(ang) * rad * 1.15;
			py = cy + Math.sin(ang) * rad * .68;
		}
		coords.push({
			x: Math.max(76, Math.min(width - 76, px)),
			y: Math.max(68, Math.min(height - 68, py))
		});
	}
	for (let iter = 0; iter < 18; iter++) for (let i = 1; i < count; i++) for (let j = 0; j < count; j++) {
		if (i === j) continue;
		const dx = coords[i].x - coords[j].x;
		const dy = coords[i].y - coords[j].y;
		const dist = Math.hypot(dx, dy) || 1;
		const minDist = j === 0 ? 112 : 88;
		if (dist < minDist) {
			const push = (minDist - dist) * .45;
			coords[i].x = Math.max(76, Math.min(width - 76, coords[i].x + dx / dist * push));
			coords[i].y = Math.max(68, Math.min(height - 68, coords[i].y + dy / dist * push));
		}
	}
	const usedNames = /* @__PURE__ */ new Set(["Helios Anchor"]);
	const biomes = [
		"Cryo-World",
		"Shattered Ring",
		"Dark Matter Vein",
		"Derelict Station",
		"Ancient Monolith",
		"Nebula Drift",
		"Void Rift"
	];
	const nodes = coords.map((pos, idx) => {
		if (idx === 0) {
			const anchorName = depth === 1 ? "Helios Anchor" : `Anchor ${depth}`;
			const anchorNode = {
				id: 0,
				name: anchorName,
				biome: "Anchor Beacon",
				x: Math.round(pos.x),
				y: Math.round(pos.y),
				color: BIOME_PALETTE["Anchor Beacon"].color,
				size: 13,
				hasRings: true,
				moons: 0,
				riskTier: 0,
				rewardMult: 1,
				revealed: true,
				charted: true,
				entered: true,
				scansCount: 1,
				dmDeposit: 0,
				anomaly: null,
				system: generateStarSystem(depth, seed ^ 101, anchorName, "Anchor Beacon")
			};
			for (const poi of anchorNode.system.pois) ensurePoiEconomicStructures(seed, depth, anchorNode, poi);
			return anchorNode;
		}
		const rawName = pick(rng, NODE_NAMES);
		const nodeName = usedNames.has(rawName) ? `${rawName}-${idx + 1}` : rawName;
		usedNames.add(nodeName);
		const biome = idx === count - 1 ? rng() > .45 ? "Void Rift" : "Ancient Monolith" : pick(rng, biomes);
		const meta = BIOME_PALETTE[biome];
		const dmDeposit = biome === "Dark Matter Vein" ? 2 + Math.floor(depth / 2) : biome === "Void Rift" ? 1 : 0;
		return {
			id: idx,
			name: nodeName,
			biome,
			x: Math.round(pos.x),
			y: Math.round(pos.y),
			color: meta.color,
			size: Math.round(randRange(rng, 7, 11)),
			hasRings: biome === "Shattered Ring" || rng() < .24,
			moons: Math.floor(rng() * 3),
			riskTier: meta.risk,
			rewardMult: Number((meta.mult * (1 + (depth - 1) * .22)).toFixed(2)),
			revealed: false,
			charted: false,
			entered: false,
			scansCount: 0,
			dmDeposit,
			anomaly: createAnomaly(rng, depth, nodeName, biome),
			system: createUnenteredSystemPlaceholder()
		};
	});
	const edges = [];
	const connected = /* @__PURE__ */ new Set([0]);
	const remaining = new Set(nodes.slice(1).map((n) => n.id));
	while (remaining.size > 0) {
		let bestFrom = 0;
		let bestTo = -1;
		let bestDist = 1e400;
		for (const u of connected) for (const v of remaining) {
			const d = Math.hypot(nodes[u].x - nodes[v].x, nodes[u].y - nodes[v].y);
			if (d < bestDist) {
				bestDist = d;
				bestFrom = u;
				bestTo = v;
			}
		}
		edges.push({
			from: bestFrom,
			to: bestTo
		});
		connected.add(bestTo);
		remaining.delete(bestTo);
	}
	let loopsAdded = 0;
	for (let i = 1; i < nodes.length && loopsAdded < 2; i++) for (let j = i + 2; j < nodes.length && loopsAdded < 2; j++) if (!edges.some((e) => e.from === i && e.to === j || e.from === j && e.to === i) && Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 190) {
		edges.push({
			from: i,
			to: j
		});
		loopsAdded++;
	}
	return {
		depth,
		seed,
		name,
		nebulaTint,
		width,
		height,
		nodes,
		edges,
		neighborMarkers: [randRange(rng, 18, 62), randRange(rng, 195, 245)].map((deg, idx) => {
			const rad = deg * Math.PI / 180;
			const rx = cx + Math.cos(rad) * (width * .44);
			const ry = cy + Math.sin(rad) * (height * .42);
			const targetDepth = depth + 1;
			const nextRng = mulberry32(seed ^ hashSeed(targetDepth * 7919 + idx * 31));
			const nName = `${pick(nextRng, SECTOR_PREFIXES)} ${pick(nextRng, SECTOR_SUFFIXES)}`;
			return {
				id: `nbr-${depth}-${idx}`,
				targetDepth,
				name: idx === 0 ? nName : `${nName} Fringe`,
				x: Math.round(rx),
				y: Math.round(ry),
				distanceLy: 12.5 + idx * 4.5,
				discovered: false,
				angleDeg: Math.round(deg)
			};
		})
	};
}
function generateFactionContracts(depth, seed) {
	const rng = mulberry32(seed ^ hashSeed(`contracts-${depth}`));
	const leagueGood = pick(rng, [
		"rations",
		"water",
		"medicines"
	]);
	const guildGood = pick(rng, [
		"photonic_circuits",
		"sparklight",
		"industrial_chemicals"
	]);
	const syndicateGood = pick(rng, [
		"ferronium",
		"precision_alloys",
		"rarium"
	]);
	const shipPartsGood = "ship_components";
	const buildFreight = (idx, factionId, faction, goodId, qty, titlePrefix, description, durationSec, repReward) => {
		const def = getGoodDef(goodId);
		const freightPayout = Math.round(def.baseCredits * qty * (1.28 + depth * .08));
		return {
			id: `ctr-freight-${depth}-${idx}-${hashSeed(`${seed}-${idx}`)}`,
			factionId,
			faction,
			title: `${titlePrefix}: ${qty}x ${def.name}`,
			description,
			kind: "deliver_good",
			creditCost: 0,
			goodId,
			goodQty: qty,
			dataReward: 0,
			dmReward: 0,
			creditReward: freightPayout,
			repReward,
			durationSec,
			status: "available"
		};
	};
	return [
		buildFreight(1, "league", "Frontier League", leagueGood, 3, "Colony Supply Delivery", "Deliver life-support provisions to docked League quartermasters (paid from station treasury).", 20, 12),
		buildFreight(2, "guild", "Aethel Science Guild", guildGood, guildGood === "photonic_circuits" ? 1 : 2, "Research Requisition", "Deliver physical instrumentation or reagents to docked Guild procurement.", 28, 14),
		buildFreight(3, "syndicate", "Iron Belt Syndicate", syndicateGood, syndicateGood === "rarium" ? 2 : 3, "Refined Hull & Alloy Order", "Supply physical structural metals and alloys to docked Syndicate dockmasters.", 24, 13),
		buildFreight(4, "league", "Frontier League", shipPartsGood, 1, "Drydock Assemblies Contract", "Deliver precision Ship Components manufactured at an industrial facility.", 32, 16)
	];
}
var CREW_NAMES = [
	"Vega",
	"Orin",
	"Tala",
	"Kess",
	"Joren",
	"Mira",
	"Dax",
	"Ilya",
	"Nova",
	"Rho",
	"Sable",
	"Teo",
	"Yara",
	"Zed",
	"Aya",
	"Bram",
	"Cael",
	"Lyra",
	"Soren",
	"Nadia",
	"Kael",
	"Vesper"
];
var ROLE_META = {
	Pilot: {
		color: "#64f4df",
		bonus: "+Piloting · Faster transit, extra Card Control & hazard evasion"
	},
	Prospector: {
		color: "#ffb469",
		bonus: "+Mining · Higher asteroid yield & rare -ium mineral chance"
	},
	Quartermaster: {
		color: "#ffd166",
		bonus: "+Trade · Better Hub buy/sell margins & contract dividends"
	},
	Engineer: {
		color: "#7cc4ff",
		bonus: "+Engineering · Passive hull repair, station bonus & probe speed"
	},
	Medic: {
		color: "#f472b6",
		bonus: "+Medical · Converts Vitamins/Meds into healing & boosts Research Data"
	}
};
function pickUniqueTraits(rng, count) {
	const pool = [...TRAIT_IDS];
	const chosen = [];
	while (chosen.length < count && pool.length > 0) {
		const idx = Math.floor(rng() * pool.length);
		chosen.push(pool.splice(idx, 1)[0]);
	}
	return chosen;
}
function generateStartingCaptain(seed) {
	const rng = mulberry32(seed ^ 4922665);
	const name = pick(rng, [
		"Kael Vance",
		"Nova Thorne",
		"Cael Reyes",
		"Tala Mercer"
	]);
	return {
		id: `captain-${hashSeed(`${seed}-${name}`)}`,
		name,
		rank: "Captain",
		role: "Pilot",
		traits: pickUniqueTraits(rng, 2),
		level: 1,
		xp: 0,
		xpNext: INITIAL_PRICES.crewBaseXpNext,
		hp: 100,
		morale: 95,
		color: "#64f4df",
		portraitSeed: Math.floor(rng() * 1e5),
		assignment: { kind: "ship" }
	};
}
function generateCrewCandidates(seed, existingNames, rankFilter, count = 4) {
	const rng = mulberry32(seed);
	const roles = [
		"Pilot",
		"Prospector",
		"Quartermaster",
		"Engineer",
		"Medic"
	];
	const pool = CREW_NAMES.filter((n) => !existingNames.includes(n));
	const out = [];
	for (let i = 0; i < count; i++) {
		const rank = rankFilter ?? (i === 0 || i === 2 ? "Officer" : "Crew");
		const role = roles[(i + Math.floor(rng() * roles.length)) % roles.length];
		const baseName = pool.length ? pool.splice(Math.floor(rng() * pool.length), 1)[0] : `Explorer-${Math.floor(rng() * 90 + 10)}`;
		const traitCount = rank === "Officer" ? 2 : rng() < .35 ? 2 : 1;
		out.push({
			id: `crew-${hashSeed(`${seed}-${i}-${baseName}-${rank}`)}`,
			name: baseName,
			rank,
			role,
			traits: pickUniqueTraits(rng, traitCount),
			level: 1,
			xp: 0,
			xpNext: INITIAL_PRICES.crewBaseXpNext,
			hp: 100,
			morale: 85,
			color: ROLE_META[role].color,
			portraitSeed: Math.floor(rng() * 1e5),
			assignment: { kind: "ship" }
		});
	}
	return out;
}
function isHeliosAnchorStation(depth, nodeId, poiId) {
	return depth === 1 && nodeId === 0 && (!poiId || poiId === "poi-base-0" || poiId === "poi-0-station");
}
function countOfficers(state) {
	return state.crew.filter((c) => c.rank === "Officer").length;
}
function countEnlistedCrew(state) {
	return state.crew.filter((c) => c.rank === "Crew").length;
}
function maxOfficerSlots(state) {
	return INITIAL_PRICES.starterMaxOfficersBase + (state.ship.officersLevel - 1) + (state.ship.hullTier - 1);
}
function maxCrewSlots(state) {
	return INITIAL_PRICES.starterMaxCrewBase + (state.ship.quartersLevel - 1) * 2 + (state.ship.hullTier - 1) + (state.voidPerks.crewQuarters || 0);
}
function crewHireCost(existingOfRank, rank = "Crew") {
	if (rank === "Officer") return INITIAL_PRICES.officerHireBaseCredits + existingOfRank * INITIAL_PRICES.officerHireStepCredits;
	return INITIAL_PRICES.crewHireBaseCredits + existingOfRank * INITIAL_PRICES.crewHireStepCredits;
}
function totalPayrollCost(state) {
	return state.crew.reduce((sum, c) => sum + crewMemberWage(c), 0);
}
function maxFleetSlots(state) {
	let claimedCount = 0;
	for (const node of state.sector.nodes) for (const poi of node.system.pois) if (poi.station?.claimed) claimedCount++;
	if (!(state.ship.hullTier >= 2 || claimedCount >= 2 || state.unlockedSectorDepth >= 2 || state.ship.officersLevel >= 2)) return 0;
	return Math.min(3, 1 + Math.max(0, state.ship.hullTier - 1) + Math.floor((state.ship.officersLevel - 1) / 2));
}
function fleetDeployCost(currentFleetCount) {
	return {
		credits: Math.round(INITIAL_PRICES.fleet.firstShipCredits * Math.pow(INITIAL_PRICES.fleet.extraShipScaleCr, currentFleetCount)),
		ferronium: INITIAL_PRICES.fleet.firstShipFerronium + currentFleetCount * 2,
		data: INITIAL_PRICES.fleet.firstShipData + currentFleetCount * 8
	};
}
function maxActiveProbes(state) {
	return state.ship.probesTotal + (state.voidPerks.probeBay || 0);
}
function maxCargoCapacity(state) {
	return INITIAL_PRICES.starterCargoCapacity + (state.ship.cargoLevel - 1) * 14 + (state.ship.hullTier - 1) * 10;
}
function usedCargoWeight(state) {
	let total = 0;
	for (const [id, qty] of Object.entries(state.cargo)) {
		const q = Number(qty) || 0;
		if (q > 0 && GOODS_CATALOG[id]) total += q * GOODS_CATALOG[id].weight;
	}
	return total;
}
function shipCruiseSpeedMult(state) {
	const skills = getShipSkillPools(state);
	const pilotBonus = Math.max(0, skills.piloting - state.ship.driveLevel * 2) * .04;
	return Number((1 + (state.ship.driveLevel - 1) * .14 + (state.voidPerks.warpDrive || 0) * .12 + pilotBonus).toFixed(2));
}
function getStationInNode(node) {
	return node.system?.pois.find((p) => p.kind === "base" && p.station);
}
function getSystemStationBonus(node) {
	const st = getStationInNode(node)?.station;
	if (!st) return 1;
	return 1 + (st.level - 1) * INITIAL_PRICES.station.systemYieldPerLevel + (st.claimed ? .15 : 0);
}
function stationUpgradeCost(level) {
	return {
		credits: Math.round(INITIAL_PRICES.station.upgradeBaseCr * Math.pow(INITIAL_PRICES.station.upgradeScaleCr, level - 1)),
		data: Math.round(INITIAL_PRICES.station.upgradeBaseData * Math.pow(INITIAL_PRICES.station.upgradeScaleData, level - 1)),
		ferronium: level >= 2 ? level : 0
	};
}
function getFlagshipSectorPosition(state) {
	if (state.shipTravel) {
		const t = Math.max(0, Math.min(1, state.shipTravel.elapsedMs / Math.max(1, state.shipTravel.durationMs)));
		return {
			x: state.shipTravel.fromX + (state.shipTravel.toX - state.shipTravel.fromX) * t,
			y: state.shipTravel.fromY + (state.shipTravel.toY - state.shipTravel.fromY) * t,
			headingDeg: state.shipTravel.headingDeg,
			inTransit: true
		};
	}
	const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
	return {
		x: (curNode?.x ?? 450) + 17,
		y: (curNode?.y ?? 260) - 14,
		headingDeg: -24,
		inTransit: false
	};
}
function clampSystemCoord(x, y) {
	return {
		x: Number(Math.max(24, Math.min(876, x)).toFixed(1)),
		y: Number(Math.max(28, Math.min(492, y)).toFixed(1))
	};
}
function validateSystemCoordinates(x, y) {
	if (!Number.isFinite(x) || !Number.isFinite(y)) return {
		valid: false,
		x: 0,
		y: 0,
		reason: "Invalid coordinates — expected finite numeric X and Y."
	};
	if (x < 24 || x > 876 || y < 28 || y > 492) return {
		valid: false,
		x,
		y,
		reason: `Coordinates (${Math.round(x)}, ${Math.round(y)}) are outside system bounds (24..876, 28..492).`
	};
	return {
		valid: true,
		x: Number(x.toFixed(1)),
		y: Number(y.toFixed(1))
	};
}
function getPoiApproachRangePx(poi) {
	return poi.kind === "asteroids" ? Math.max(44, poi.size + 28) : Math.max(32, poi.size + 22);
}
function getPoiDockingRangePx(poi) {
	return Math.max(34, poi.size + 24);
}
function getPoiApproachPoint(poi, fromX, fromY) {
	let dx = fromX - poi.x;
	let dy = fromY - poi.y;
	let len = Math.hypot(dx, dy);
	if (len < 1) {
		dx = 450 - poi.x;
		dy = 260 - poi.y;
		len = Math.hypot(dx, dy);
		if (len < 1) {
			dx = 1;
			dy = -.45;
			len = Math.hypot(dx, dy);
		}
	}
	const standoff = poi.size + 14;
	return clampSystemCoord(poi.x + dx / len * standoff, poi.y + dy / len * standoff);
}
function getStationMoorPosition(poi) {
	const stepX = poi.x + poi.size + 12 <= 872 ? poi.size + 9 : -(poi.size + 9);
	const stepY = poi.y - 6 >= 30 ? -6 : 6;
	const pt = clampSystemCoord(poi.x + stepX, poi.y + stepY);
	return {
		x: pt.x,
		y: pt.y,
		headingDeg: stepX >= 0 ? -22 : 158
	};
}
function getStationUndockPosition(poi) {
	const stepX = poi.x + poi.size + 22 <= 872 ? poi.size + 21 : -(poi.size + 21);
	const stepY = poi.y - 11 >= 32 ? -11 : 11;
	const pt = clampSystemCoord(poi.x + stepX, poi.y + stepY);
	return {
		x: pt.x,
		y: pt.y,
		headingDeg: stepX >= 0 ? -18 : 162
	};
}
function getFlagshipLocalPosition(state) {
	if (state.localFlight && state.localFlight.nodeId === state.currentNodeId) {
		const t = Math.max(0, Math.min(1, state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)));
		return {
			nodeId: state.currentNodeId,
			x: state.localFlight.fromX + (state.localFlight.toX - state.localFlight.fromX) * t,
			y: state.localFlight.fromY + (state.localFlight.toY - state.localFlight.fromY) * t,
			headingDeg: state.localFlight.headingDeg,
			inFlight: true
		};
	}
	if (!state.shipTravel && state.dockedStation?.nodeId === state.currentNodeId && state.dockedStation.depth === state.sector.depth) {
		const node = state.sector.nodes.find((n) => n.id === state.currentNodeId);
		const poi = node && getOrbitalPoi(node, state.dockedStation.poiId, state.calendar.simTimeMs);
		if (poi) return {
			nodeId: node.id,
			...getStationMoorPosition(poi),
			inFlight: false
		};
	}
	if (state.localPosition && state.localPosition.nodeId === state.currentNodeId && Number.isFinite(state.localPosition.x) && Number.isFinite(state.localPosition.y)) return {
		nodeId: state.currentNodeId,
		x: state.localPosition.x,
		y: state.localPosition.y,
		headingDeg: Number.isFinite(state.localPosition.headingDeg) ? state.localPosition.headingDeg : -22,
		inFlight: false
	};
	return {
		nodeId: state.currentNodeId,
		x: 502,
		y: 232,
		headingDeg: -22,
		inFlight: false
	};
}
function getDistanceToPoi(state, nodeId, poiId) {
	if (state.shipTravel || state.currentNodeId !== nodeId) return null;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
	if (!poi) return null;
	const pos = getFlagshipLocalPosition(state);
	const live = getOrbitalPoi(node, poi.id, state.calendar.simTimeMs) || poi;
	return Math.hypot(live.x - pos.x, live.y - pos.y);
}
function isDockedAt(state, nodeId, poiId) {
	if (state.shipTravel || state.localFlight || !state.dockedStation) return false;
	if (state.dockedStation.depth !== state.sector.depth) return false;
	if (state.dockedStation.nodeId !== state.currentNodeId) return false;
	if (nodeId !== void 0 && state.dockedStation.nodeId !== nodeId) return false;
	if (poiId !== void 0 && state.dockedStation.poiId !== poiId) return false;
	const poi = state.sector.nodes.find((n) => n.id === state.dockedStation.nodeId)?.system?.pois.find((p) => p.id === state.dockedStation.poiId && !p.consumed);
	return Boolean(poi && poi.kind === "base" && poi.station);
}
function isWithinApproachRange(state, nodeId, poiId) {
	if (state.shipTravel || state.currentNodeId !== nodeId || state.localFlight) return false;
	const poi = state.sector.nodes.find((n) => n.id === nodeId)?.system?.pois.find((p) => p.id === poiId && !p.consumed);
	if (!poi) return false;
	if (isDockedAt(state, nodeId, poiId)) return true;
	const dist = getDistanceToPoi(state, nodeId, poiId);
	return dist !== null && dist <= getPoiApproachRangePx(poi) + .5;
}
function isWithinDockingRange(state, nodeId, poiId) {
	if (state.shipTravel || state.currentNodeId !== nodeId || state.localFlight) return false;
	const poi = state.sector.nodes.find((n) => n.id === nodeId)?.system?.pois.find((p) => p.id === poiId && !p.consumed);
	if (!poi || poi.kind !== "base" || !poi.station) return false;
	if (isDockedAt(state, nodeId, poiId)) return true;
	const dist = getDistanceToPoi(state, nodeId, poiId);
	return dist !== null && dist <= getPoiDockingRangePx(poi) + .5;
}
function evaluateMarketAccess(state, nodeId, poiId) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
	const bodyDiscovered = Boolean(node && node.revealed && (node.entered || node.id === state.currentNodeId) && poi);
	const isStation = Boolean(poi?.kind === "base" && poi.station);
	const rawMarket = !(!poi || poi.kind === "deposit" || poi.kind === "asteroids" || poi.kind === "encounter") ? poi?.hub?.market || poi?.station?.market : void 0;
	const marketExists = Boolean(rawMarket && (isStation || (poi?.hasCommercialInfrastructure ?? Boolean(poi?.hub?.market))));
	const bodySurveyed = isStation ? poi?.explored ?? true : Boolean(poi?.explored);
	const installationsRevealed = isStation ? poi?.installationsRevealed ?? true : Boolean(poi?.installationsRevealed);
	const commercialFacilityDiscovered = isStation ? poi?.commercialFacilityDiscovered ?? Boolean(poi?.station?.market) : Boolean(poi?.commercialFacilityDiscovered);
	const faction = poi?.hub?.faction || poi?.station?.faction || "league";
	const rep = state.reputation[faction] ?? 0;
	const tradePermitted = rep > -40;
	let physicallyAccessible = false;
	if (bodyDiscovered && !state.shipTravel && state.currentNodeId === nodeId && !state.localFlight) physicallyAccessible = isStation ? isDockedAt(state, nodeId, poiId) : isWithinApproachRange(state, nodeId, poiId);
	const baseResult = {
		bodyDiscovered,
		bodySurveyed,
		installationsRevealed,
		commercialFacilityDiscovered,
		marketExists,
		physicallyAccessible,
		tradePermitted
	};
	if (!bodyDiscovered || !node || !poi) return {
		...baseResult,
		allowed: false,
		stage: "body_undiscovered",
		reason: "Target celestial body has not been discovered yet."
	};
	if (state.shipTravel) return {
		...baseResult,
		allowed: false,
		stage: "in_transit",
		reason: `Flagship is in warp transit — wait until arrival to access ${poi.name}.`
	};
	if (state.currentNodeId !== nodeId) return {
		...baseResult,
		allowed: false,
		stage: "wrong_system",
		reason: `Warp to ${node.name} first to access ${poi.name}.`
	};
	if (state.localFlight) return {
		...baseResult,
		allowed: false,
		stage: "in_transit",
		reason: `Wait for local flight to arrive before accessing ${poi.name}.`
	};
	if (!isStation) {
		if (!physicallyAccessible) return {
			...baseResult,
			allowed: false,
			stage: "approach_required",
			reason: `Fly within approach range of ${poi.name} to access surface sites and facilities.`
		};
		if (!bodySurveyed) return {
			...baseResult,
			allowed: false,
			stage: "survey_required",
			reason: `Survey ${poi.name} first to reveal surface facts and any commercial facilities.`
		};
		if (!installationsRevealed) return {
			...baseResult,
			allowed: false,
			stage: "installations_unrevealed",
			reason: `Installations on ${poi.name} have not been revealed yet.`
		};
		if (!marketExists) return {
			...baseResult,
			allowed: false,
			stage: "no_market",
			reason: `${poi.name} has no commercial trading hub.`
		};
		if (!commercialFacilityDiscovered) return {
			...baseResult,
			allowed: false,
			stage: "commercial_undiscovered",
			reason: `Commercial trading facility on ${poi.name} has not been discovered yet.`
		};
	} else {
		if (!marketExists) return {
			...baseResult,
			allowed: false,
			stage: "no_market",
			reason: `${poi.name} has no active exchange.`
		};
		if (!physicallyAccessible) return {
			...baseResult,
			allowed: false,
			stage: "docking_required",
			reason: `Dock at ${poi.name} first to trade with station market.`
		};
	}
	if (!tradePermitted) return {
		...baseResult,
		allowed: false,
		stage: "embargoed",
		reason: `Trade embargo active with ${faction} (standing ${rep}; requires > -40).`
	};
	return {
		...baseResult,
		allowed: true,
		stage: "ready",
		reason: ""
	};
}
function getWarpDriveSpecs(state) {
	const rangeLv = Math.max(1, state.ship.warpRangeLevel ?? 1);
	const capLv = Math.max(1, state.ship.capacitorLevel);
	const energyLv = Math.max(1, state.ship.warpEnergyLevel ?? state.ship.capacitorLevel);
	return {
		maxRangeLy: Number((INITIAL_PRICES.prototype.warpBaseRangeLy + (rangeLv - 1) * INITIAL_PRICES.prototype.warpRangePerLevelLy + (state.voidPerks.warpDrive || 0) * 2.2).toFixed(1)),
		chargeEfficiency: Number((INITIAL_PRICES.prototype.warpBaseChargeEff + (capLv - 1) * .18).toFixed(2)),
		energyEfficiency: Number((INITIAL_PRICES.prototype.warpBaseEnergyEff + (energyLv - 1) * .15).toFixed(2))
	};
}
function shipBayCost(key, ship) {
	const cfg = INITIAL_PRICES.shipBays[key];
	const lv = {
		drive: ship.driveLevel,
		cargo: ship.cargoLevel,
		mining: ship.miningLevel,
		scanner: ship.scannerLevel,
		capacitor: ship.capacitorLevel,
		hardpoint: ship.hardpointLevel,
		quarters: ship.quartersLevel,
		officers: ship.officersLevel
	}[key];
	return {
		credits: Math.round(cfg.baseCr * Math.pow(cfg.scaleCr, lv - 1)),
		data: cfg.baseData > 0 ? Math.round(cfg.baseData * Math.pow(cfg.scaleData, lv - 1)) : 0
	};
}
function hullTierUpgradeCost(hullTier) {
	const cfg = INITIAL_PRICES.hullTierUpgrade;
	return {
		credits: Math.round(cfg.baseCr * Math.pow(cfg.scaleCr, hullTier - 1)),
		data: Math.round(cfg.baseData * Math.pow(cfg.scaleData, hullTier - 1)),
		ferronium: cfg.ferroniumReqBase + (hullTier - 1) * 3
	};
}
function voidPerkCost(key, currentLevel) {
	const cfg = INITIAL_PRICES.voidPerks[key];
	return Math.ceil(cfg.baseDm * Math.pow(cfg.scaleDm, currentLevel));
}
function sectorJumpDarkMatterPreview(state) {
	const charted = state.sector.nodes.filter((n) => n.id !== 0 && n.charted);
	const fromNodes = charted.reduce((acc, n) => acc + (n.dmDeposit > 0 ? n.dmDeposit : 1), 0);
	const fromAnomalies = charted.filter((n) => n.anomaly?.resolved).length;
	const depthBonus = charted.length >= 3 ? state.sector.depth : 0;
	return {
		fromNodes,
		fromAnomalies,
		depthBonus,
		total: fromNodes + fromAnomalies + depthBonus,
		chartedCount: charted.length
	};
}
function createFreshState(slotId = "slot-1", now = Date.now()) {
	const seed = hashSeed(`starward-v3-${slotId}-${now % 1e6}`);
	const captain = generateStartingCaptain(seed);
	const crew = [captain];
	const sector = generateSector(1, seed);
	const calendar = createDefaultCalendarState();
	sector.lastSimulatedSimMs = calendar.simTimeMs;
	const contracts = generateFactionContracts(1, seed);
	const powerNetwork = createDefaultPowerNetwork();
	const anchorStation = sector.nodes[0] ? getStationInNode(sector.nodes[0]) : void 0;
	const startLocalPos = anchorStation ? {
		nodeId: 0,
		...getStationUndockPosition(anchorStation)
	} : {
		nodeId: 0,
		x: 502,
		y: 232,
		headingDeg: -22
	};
	return {
		schemaVersion: 3,
		slotId,
		credits: INITIAL_PRICES.starterCredits,
		anchorProgress: createAnchorProgress(),
		lifetimeCredits: INITIAL_PRICES.starterCredits,
		data: INITIAL_PRICES.starterData,
		darkMatter: INITIAL_PRICES.starterDarkMatter,
		lifetimeDarkMatter: INITIAL_PRICES.starterDarkMatter,
		warpCharge: 100,
		lastPayrollAt: now,
		cargo: Object.fromEntries(Object.keys(GOODS_CATALOG).filter((id) => id !== "mining_rig").map((id) => [id, 1])),
		shipReservedCargo: {},
		reputation: {
			league: 10,
			guild: 5,
			syndicate: 0
		},
		unlockedSectorDepth: 1,
		currentNodeId: 0,
		currentPoiId: anchorStation ? anchorStation.id : null,
		shipTravel: null,
		localPosition: startLocalPos,
		localFlight: null,
		dockedStation: null,
		sector,
		sectorsByDepth: {},
		sectorHistory: [],
		contracts,
		activeCardRun: null,
		ship: {
			hullTier: 1,
			hullHp: INITIAL_PRICES.starterHullHp,
			hullMax: INITIAL_PRICES.starterHullHp,
			driveLevel: 1,
			cargoLevel: 1,
			miningLevel: 1,
			scannerLevel: 1,
			scannerPowerLevel: 1,
			capacitorLevel: 1,
			warpRangeLevel: 1,
			warpEnergyLevel: 1,
			hardpointLevel: 1,
			quartersLevel: 1,
			officersLevel: 1,
			probesTotal: INITIAL_PRICES.starterProbes
		},
		powerNetwork,
		calendar,
		activities: [],
		events: [{
			id: `evt-init-${now}`,
			severity: "routine",
			category: "exploration",
			title: "Commissioned at Helios Anchor",
			detail: "Stationed at Helios Anchor orbital hub. Scan local space to locate surrounding systems beyond sensor range.",
			simTimeMs: calendar.simTimeMs,
			realTimeMs: now,
			acknowledged: true,
			urgency: 10
		}],
		pendingOfflineSummary: null,
		voidPerks: {
			warpDrive: 0,
			deepSensors: 0,
			probeBay: 0,
			crewQuarters: 0
		},
		crew,
		recruitOffer: generateCrewCandidates(seed ^ 0x9e3779b9, [captain.name], void 0, 4),
		fleet: [],
		missions: [],
		researchReports: [],
		npcSurveys: [],
		discoveries: [{
			id: "disc-anchor-1",
			title: "Helios Anchor Commissioned",
			detail: `Captain ${captain.name} at Helios Anchor. Connected routes are revealed when you enter a system.`,
			sectorName: "Sector 1",
			depth: 1,
			timestamp: now
		}],
		feed: [{
			time: now,
			text: `Captain ${captain.name} commissioned at Helios Anchor Orbital Station (0 CR).`
		}],
		sfxEnabled: true,
		vfxEnabled: true,
		musicEnabled: true,
		musicTrack: "hopeful",
		musicVolume: .45,
		lastTick: now
	};
}
function stockChanged(cur, base) {
	const keys = /* @__PURE__ */ new Set([...Object.keys(cur), ...Object.keys(base || {})]);
	for (const k of keys) {
		const a = Math.round((cur[k] ?? 0) * 10);
		const b = Math.round((base?.[k] ?? 0) * 10);
		if (Math.abs(a - b) >= 2) return true;
	}
	return false;
}
function dehydrateSector(sector) {
	const baseSector = generateSector(sector.depth, sector.seed);
	const nodeDeltas = {};
	for (const node of sector.nodes) {
		const baseNode = baseSector.nodes[node.id];
		if (Boolean(node.entered || node.system && node.system.stars.length > 0) && baseNode && (!baseNode.entered || baseNode.system.stars.length === 0)) ensureNodeSystem(baseNode, sector.depth, sector.seed);
		const nodePois = node.system?.pois || [];
		const basePois = baseNode?.system?.pois || [];
		const basePoiIds = new Set(basePois.map((p) => p.id));
		const poiDeltas = {};
		const extraRandomPois = nodePois.filter((p) => !basePoiIds.has(p.id) && !p.consumed);
		for (const poi of nodePois) {
			if (!basePoiIds.has(poi.id)) continue;
			const basePoi = basePois.find((bp) => bp.id === poi.id);
			const hasWarehouse = poi.station?.warehouse && stockChanged(poi.station.warehouse, basePoi?.station?.warehouse);
			const hasStRes = poi.station?.reservedCargo && Object.values(poi.station.reservedCargo).some((v) => (v || 0) > 0);
			const stMarketDirty = poi.station?.market && stockChanged(poi.station.market.stock, basePoi?.station?.market.stock);
			const hubMarketDirty = poi.hub?.market && stockChanged(poi.hub.market.stock, basePoi?.hub?.market.stock);
			const stReserveDirty = poi.station?.market?.creditReserve !== void 0 && poi.station.market.creditReserve !== basePoi?.station?.market?.creditReserve;
			const hubReserveDirty = poi.hub?.market?.creditReserve !== void 0 && poi.hub.market.creditReserve !== basePoi?.hub?.market?.creditReserve;
			const stationDirty = poi.station && (poi.station.level > 1 || poi.station.lastDockAt > 0 || poi.station.claimed !== Boolean(basePoi?.station?.claimed) || poi.station.assignedCrewId !== null || Boolean(hasWarehouse) || Boolean(hasStRes) || Boolean(stMarketDirty) || Boolean(stReserveDirty));
			const hasOutpostStorage = poi.hub?.outpostStorage && Object.values(poi.hub.outpostStorage).some((v) => (v || 0) > 0);
			const hasOutpostRes = poi.hub?.outpostReserved && Object.values(poi.hub.outpostReserved).some((v) => (v || 0) > 0);
			const hubDirty = poi.hub && (poi.hub.outpostSettled || poi.hub.outpostLevel > 0 || poi.hub.outpostCrewId !== null || (poi.hub.outpostCargoModules ?? 0) > 0 || Boolean(hasOutpostStorage) || Boolean(hasOutpostRes) || Boolean(hubMarketDirty) || Boolean(hubReserveDirty));
			const depositDeltas = buildPoiDepositDeltas(poi);
			const facilityDeltas = buildPoiFacilityDeltas(poi);
			const hasFacActivity = Boolean(poi.facilities?.some((f) => !f.enabled || f.level > 1 || Boolean(f.activeJob) || Object.keys(f.inputBuffer || {}).length > 0 || Object.keys(f.outputBuffer || {}).length > 0 || f.owner.kind === "player"));
			const powerDirty = Boolean(poi.locationPower && (!poi.locationPower.operational || poi.locationPower.demandMw > 0 || poi.locationPower.reserveMwSec < poi.locationPower.reserveMaxMwSec));
			const ownershipDirty = Boolean(poi.ownership && basePoi?.ownership && (poi.ownership.owner.id !== basePoi.ownership.owner.id || poi.ownership.owner.kind !== basePoi.ownership.owner.kind || poi.accessPolicy?.storageRights !== basePoi.accessPolicy?.storageRights));
			if (poi.consumed || Boolean(poi.surfaceRig) || Boolean(poi.surfaceRigs?.length) || poi.lastHarvestedAt > 0 || Boolean(poi.encounter?.resolved) || poi.explored !== basePoi?.explored || poi.installationsRevealed !== basePoi?.installationsRevealed || Boolean(poi.probeSurveyed) !== Boolean(basePoi?.probeSurveyed) || (poi.probeSurveyCount ?? 0) !== (basePoi?.probeSurveyCount ?? 0) || poi.commercialFacilityDiscovered !== basePoi?.commercialFacilityDiscovered || stationDirty || hubDirty || Boolean(depositDeltas) || hasFacActivity || powerDirty || ownershipDirty) {
				const marketObj = poi.hub?.market || poi.station?.market;
				const marketStock = marketObj?.stock;
				poiDeltas[poi.id] = {
					...poi.lastHarvestedAt > 0 ? { lastHarvestedAt: poi.lastHarvestedAt } : {},
					...poi.consumed ? { consumed: true } : {},
					...poi.encounter?.resolved ? { encounterResolved: true } : {},
					...poi.explored ? { explored: true } : {},
					...poi.installationsRevealed ? { installationsRevealed: true } : {},
					...poi.probeSurveyed ? { probeSurveyed: true } : {},
					...(poi.probeSurveyCount ?? 0) > 0 ? { probeSurveyCount: poi.probeSurveyCount } : {},
					...poi.commercialFacilityDiscovered ? { commercialFacilityDiscovered: true } : {},
					...poi.station && poi.station.level > 1 ? { stationLevel: poi.station.level } : {},
					...poi.station && poi.station.claimed !== Boolean(basePoi?.station?.claimed) ? { stationClaimed: poi.station.claimed } : {},
					...poi.station && poi.station.assignedCrewId !== null ? { stationCrewId: poi.station.assignedCrewId } : {},
					...poi.station && hasWarehouse ? { stationWarehouse: { ...poi.station.warehouse } } : {},
					...poi.station && hasStRes ? { stationReserved: { ...poi.station.reservedCargo } } : {},
					...poi.station && poi.station.storageCapacity ? { stationStorageCapacity: poi.station.storageCapacity } : {},
					...poi.station && poi.station.lastDockAt > 0 ? { lastDockAt: poi.station.lastDockAt } : {},
					...(stMarketDirty || hubMarketDirty) && marketStock ? { marketStock: { ...marketStock } } : {},
					...(stReserveDirty || hubReserveDirty) && marketObj?.creditReserve !== void 0 ? { marketCreditReserve: marketObj.creditReserve } : {},
					...poi.hub?.outpostSettled ? { outpostSettled: true } : {},
					...poi.frontierOutpost ? { frontierOutpost: true } : {},
					...poi.surfaceRig ? { surfaceRig: { ...poi.surfaceRig } } : {},
					...poi.surfaceRigs?.length ? { surfaceRigs: poi.surfaceRigs.map((rig) => ({ ...rig })) } : {},
					...poi.hub && poi.hub.outpostLevel > 0 ? { outpostLevel: poi.hub.outpostLevel } : {},
					...poi.hub && poi.hub.outpostCrewId !== null ? { outpostCrewId: poi.hub.outpostCrewId } : {},
					...poi.hub && hasOutpostStorage ? { outpostStorage: { ...poi.hub.outpostStorage } } : {},
					...poi.hub && hasOutpostRes ? { outpostReserved: { ...poi.hub.outpostReserved } } : {},
					...poi.hub && (poi.hub.outpostCargoModules ?? 0) > 0 ? { outpostCargoModules: poi.hub.outpostCargoModules } : {},
					...depositDeltas ? { depositDeltas } : {},
					...hasFacActivity && facilityDeltas ? { facilityDeltas } : {},
					...(ownershipDirty || poi.station?.claimed || poi.hub?.outpostSettled) && poi.ownership ? { ownership: poi.ownership } : {},
					...(ownershipDirty || poi.station?.claimed || poi.hub?.outpostSettled) && poi.accessPolicy ? { accessPolicy: poi.accessPolicy } : {},
					...powerDirty && poi.locationPower ? { locationPower: { ...poi.locationPower } } : {}
				};
			}
		}
		const baseSpawnCount = baseNode?.system?.randomSpawnCount ?? 0;
		if (!baseNode || node.revealed !== baseNode.revealed || node.charted !== baseNode.charted || Boolean(node.entered) !== Boolean(baseNode.entered) || node.scansCount !== baseNode.scansCount || node.dmDeposit !== baseNode.dmDeposit || Boolean(node.anomaly?.resolved) || Object.keys(poiDeltas).length > 0 || extraRandomPois.length > 0 || (node.system?.randomSpawnCount ?? 0) !== baseSpawnCount) nodeDeltas[node.id] = {
			revealed: node.revealed,
			charted: node.charted,
			entered: Boolean(node.entered),
			scansCount: node.scansCount,
			dmDeposit: node.dmDeposit,
			anomalyResolved: Boolean(node.anomaly?.resolved),
			poiDeltas,
			extraRandomPois,
			randomSpawnCount: node.system?.randomSpawnCount ?? 0
		};
	}
	const discoveredNeighborIds = (sector.neighborMarkers || []).filter((m) => m.discovered).map((m) => m.id);
	return {
		depth: sector.depth,
		seed: sector.seed,
		marketDiscoveryModel: 2,
		...sector.lastSimulatedSimMs !== void 0 ? { lastSimulatedSimMs: sector.lastSimulatedSimMs } : {},
		nodeDeltas,
		...discoveredNeighborIds.length > 0 ? { discoveredNeighborIds } : {}
	};
}
function hydrateSector(delta) {
	const sector = generateSector(delta.depth, delta.seed);
	if (delta.lastSimulatedSimMs !== void 0) sector.lastSimulatedSimMs = delta.lastSimulatedSimMs;
	const isLegacyMarketSave = (delta.marketDiscoveryModel ?? 0) < 2;
	if (Array.isArray(delta.discoveredNeighborIds) && sector.neighborMarkers) {
		const discSet = new Set(delta.discoveredNeighborIds);
		for (const m of sector.neighborMarkers) if (discSet.has(m.id)) m.discovered = true;
	}
	for (const [idStr, nd] of Object.entries(delta.nodeDeltas || {})) {
		const node = sector.nodes[Number(idStr)];
		if (!node) continue;
		node.revealed = nd.revealed;
		node.charted = nd.charted;
		node.scansCount = nd.scansCount;
		node.dmDeposit = nd.dmDeposit;
		if (nd.anomalyResolved && node.anomaly) node.anomaly.resolved = true;
		if (Boolean(nd.entered) || nd.charted || Object.keys(nd.poiDeltas || {}).length > 0 || Array.isArray(nd.extraRandomPois) && nd.extraRandomPois.length > 0) ensureNodeSystem(node, delta.depth, delta.seed);
		if (nd.entered !== void 0) node.entered = Boolean(nd.entered);
		node.system.randomSpawnCount = Math.max(node.system.randomSpawnCount, nd.randomSpawnCount || 0);
		for (const poi of node.system.pois) {
			const pd = nd.poiDeltas?.[poi.id];
			if (pd) {
				if (pd.surfaceRig && poi.deposits?.some((d) => d.id === pd.surfaceRig?.depositId)) {
					const rig = pd.surfaceRig;
					poi.surfaceRig = {
						depositId: rig.depositId,
						tier: Math.max(1, Math.min(4, Math.floor(Number(rig.tier) || 1))),
						enabled: Boolean(rig.enabled),
						progress: Math.max(0, Math.min(.999999, Number(rig.progress) || 0)),
						stored: Math.max(0, Math.min(40, Math.floor(Number(rig.stored) || 0)))
					};
				}
				if (Array.isArray(pd.surfaceRigs)) {
					const seen = new Set(poi.surfaceRig ? [poi.surfaceRig.depositId] : []);
					poi.surfaceRigs = pd.surfaceRigs.filter((rig) => {
						if (!rig || seen.has(rig.depositId) || !poi.deposits?.some((d) => d.id === rig.depositId)) return false;
						seen.add(rig.depositId);
						return true;
					}).map((rig) => ({
						depositId: rig.depositId,
						tier: Math.max(1, Math.min(4, Math.floor(Number(rig.tier) || 1))),
						enabled: Boolean(rig.enabled),
						progress: Math.max(0, Math.min(.999999, Number(rig.progress) || 0)),
						stored: Math.max(0, Math.min(40, Math.floor(Number(rig.stored) || 0)))
					}));
				}
				if (pd.frontierOutpost && poi.kind === "planet" && !poi.hub) {
					poi.frontierOutpost = true;
					poi.hasCommercialInfrastructure = false;
					poi.hub = buildHubMeta("Frontier", delta.depth);
				}
				if (pd.lastHarvestedAt) poi.lastHarvestedAt = pd.lastHarvestedAt;
				if (pd.consumed) poi.consumed = true;
				if (pd.encounterResolved && poi.encounter) poi.encounter.resolved = true;
				if (pd.explored !== void 0) poi.explored = pd.explored;
				if (pd.installationsRevealed !== void 0) poi.installationsRevealed = pd.installationsRevealed;
				if (pd.probeSurveyed !== void 0) poi.probeSurveyed = pd.probeSurveyed;
				if (pd.probeSurveyCount !== void 0) poi.probeSurveyCount = pd.probeSurveyCount;
				if (pd.commercialFacilityDiscovered !== void 0) poi.commercialFacilityDiscovered = pd.commercialFacilityDiscovered;
				if (poi.station) {
					if (pd.stationLevel) poi.station.level = pd.stationLevel;
					if (pd.stationClaimed !== void 0) poi.station.claimed = pd.stationClaimed;
					if (pd.stationCrewId !== void 0) poi.station.assignedCrewId = pd.stationCrewId;
					if (pd.stationWarehouse) poi.station.warehouse = sanitizePhysicalGoodsMap(pd.stationWarehouse);
					if (pd.stationReserved) poi.station.reservedCargo = sanitizePhysicalGoodsMap(pd.stationReserved);
					if (pd.stationStorageCapacity) poi.station.storageCapacity = pd.stationStorageCapacity;
					if (pd.lastDockAt) poi.station.lastDockAt = pd.lastDockAt;
					if (pd.marketStock) poi.station.market.stock = sanitizePhysicalGoodsMap(pd.marketStock, true);
					if (pd.marketCreditReserve !== void 0) poi.station.market.creditReserve = pd.marketCreditReserve;
				}
				if (poi.hub) {
					if (pd.outpostSettled) poi.hub.outpostSettled = true;
					if (pd.outpostLevel) poi.hub.outpostLevel = pd.outpostLevel;
					if (pd.outpostCrewId !== void 0) poi.hub.outpostCrewId = pd.outpostCrewId;
					if (pd.outpostStorage) poi.hub.outpostStorage = sanitizePhysicalGoodsMap(pd.outpostStorage);
					if (pd.outpostReserved) poi.hub.outpostReserved = sanitizePhysicalGoodsMap(pd.outpostReserved);
					if (pd.outpostCargoModules !== void 0) poi.hub.outpostCargoModules = pd.outpostCargoModules;
					if (pd.marketStock) poi.hub.market.stock = sanitizePhysicalGoodsMap(pd.marketStock, true);
					if (pd.marketCreditReserve !== void 0) poi.hub.market.creditReserve = pd.marketCreditReserve;
				}
			}
			if (isHeliosAnchorStation(delta.depth, node.id, poi.id) && poi.station) {
				poi.station.claimed = false;
				poi.station.faction = "league";
				if (poi.station.assignedCrewId) poi.station.assignedCrewId = null;
			}
			if (isLegacyMarketSave && poi.hub) {
				if (Boolean(nd.entered || nd.charted) || Boolean(pd?.explored) || Boolean(pd?.installationsRevealed) || Boolean(pd?.outpostSettled) || Boolean(pd?.marketStock)) {
					poi.explored = pd?.explored ?? true;
					poi.installationsRevealed = pd?.installationsRevealed ?? true;
					poi.commercialFacilityDiscovered = pd?.commercialFacilityDiscovered ?? true;
					poi.hasCommercialInfrastructure = true;
				}
			}
			ensurePoiEconomicStructures(delta.seed, delta.depth, node, poi);
			if (pd) applyPoiEconomicDeltas(poi, pd);
			const market = poi.station?.market || (poi.hasCommercialInfrastructure ? poi.hub?.market : void 0);
			if (market && market.stock.mining_rig === void 0) market.stock.mining_rig = pd?.marketStock && "mining_rig" in pd.marketStock ? 0 : 2;
			if (!pd?.ownership || isHeliosAnchorStation(delta.depth, node.id, poi.id)) syncPoiOwnershipAndPolicies(delta.depth, node.id, poi);
		}
		if (Array.isArray(nd.extraRandomPois)) {
			for (const extra of nd.extraRandomPois) if (!node.system.pois.some((p) => p.id === extra.id)) {
				ensurePoiEconomicStructures(delta.seed, delta.depth, node, extra);
				node.system.pois.push(extra);
			}
		}
	}
	return sector;
}
function dehydrateState(state, now = Date.now()) {
	const curDelta = dehydrateSector(state.sector);
	const allSectors = {
		...structuredClone(state.sectorsByDepth),
		[state.sector.depth]: curDelta
	};
	return {
		schemaVersion: 3,
		slotId: state.slotId,
		savedAt: now,
		anchorProgress: structuredClone(state.anchorProgress),
		...state.surfaceVisit ? { surfaceVisit: { ...state.surfaceVisit } } : {},
		credits: state.credits,
		lifetimeCredits: state.lifetimeCredits,
		data: state.data,
		darkMatter: state.darkMatter,
		lifetimeDarkMatter: state.lifetimeDarkMatter,
		warpCharge: state.warpCharge,
		lastPayrollAt: state.lastPayrollAt,
		cargo: { ...state.cargo },
		shipReservedCargo: { ...state.shipReservedCargo || {} },
		reputation: { ...state.reputation },
		unlockedSectorDepth: state.unlockedSectorDepth,
		currentNodeId: state.currentNodeId,
		currentPoiId: state.currentPoiId,
		...state.shipTravel ? { shipTravel: { ...state.shipTravel } } : {},
		localPosition: { ...state.localPosition },
		...state.localFlight ? { localFlight: { ...state.localFlight } } : {},
		...state.dockedStation ? { dockedStation: { ...state.dockedStation } } : {},
		currentSector: curDelta,
		sectorsByDepth: allSectors,
		sectorHistory: structuredClone(state.sectorHistory.slice(0, 24)),
		contracts: structuredClone(state.contracts.slice(0, 12)),
		ship: { ...state.ship },
		powerNetwork: structuredClone(state.powerNetwork),
		calendar: {
			...state.calendar,
			notificationPrefs: { ...state.calendar.notificationPrefs }
		},
		activities: structuredClone(state.activities.slice(0, 40)),
		events: structuredClone(state.events.slice(0, 100)),
		voidPerks: { ...state.voidPerks },
		crew: structuredClone(state.crew),
		recruitOffer: state.recruitOffer ? structuredClone(state.recruitOffer) : null,
		fleet: structuredClone(state.fleet),
		missions: structuredClone(state.missions),
		...state.npcSurveys.length ? { npcSurveys: structuredClone(state.npcSurveys) } : {},
		...state.researchReports && state.researchReports.length > 0 ? { researchReports: structuredClone(state.researchReports) } : {},
		discoveries: structuredClone(state.discoveries.slice(0, 50)),
		feed: structuredClone(state.feed.slice(0, 35)),
		sfxEnabled: state.sfxEnabled,
		vfxEnabled: state.vfxEnabled,
		musicEnabled: state.musicEnabled,
		musicTrack: state.musicTrack,
		musicVolume: state.musicVolume,
		lastTick: state.lastTick
	};
}
function hydrateState(raw, slotIdFallback = "slot-1", now = Date.now()) {
	if (!raw || typeof raw !== "object") return createFreshState(slotIdFallback, now);
	const obj = raw;
	if (obj.schemaVersion !== 3 || !obj.currentSector) return createFreshState(slotIdFallback, now);
	const slotId = obj.slotId === "slot-1" || obj.slotId === "slot-2" || obj.slotId === "slot-3" ? obj.slotId : slotIdFallback;
	const fresh = createFreshState(slotId, now);
	const sector = hydrateSector(obj.currentSector);
	const shipObj = obj.ship || {};
	const perkObj = obj.voidPerks || {};
	const validTrack = obj.musicTrack === "dark" || obj.musicTrack === "hopeful" || obj.musicTrack === "exploration" ? obj.musicTrack : "hopeful";
	const hullTier = Math.max(1, Math.floor(Number(shipObj.hullTier) || 1));
	const hullMax = Math.max(100, Number(shipObj.hullMax) || INITIAL_PRICES.starterHullHp + (hullTier - 1) * INITIAL_PRICES.hullTierUpgrade.hpGainPerTier);
	const hydratedCrew = Array.isArray(obj.crew) && obj.crew.length > 0 ? structuredClone(obj.crew) : fresh.crew;
	for (const member of hydratedCrew) {
		const assign = member.assignment;
		if (assign?.kind === "station" && assign.depth === sector.depth) {
			if (!(sector.nodes.find((n) => n.id === assign.nodeId)?.system?.pois.find((p) => p.id === assign.poiId))?.station?.claimed) member.assignment = { kind: "ship" };
		}
	}
	const defaultPower = createDefaultPowerNetwork();
	const powerNetwork = obj.powerNetwork && typeof obj.powerNetwork === "object" ? {
		reactor: {
			...defaultPower.reactor,
			...obj.powerNetwork.reactor || {}
		},
		distributor: {
			...defaultPower.distributor,
			...obj.powerNetwork.distributor || {}
		},
		reserve: {
			...defaultPower.reserve,
			...obj.powerNetwork.reserve || {}
		},
		activeProfile: obj.powerNetwork.activeProfile || defaultPower.activeProfile,
		customPriority: Array.isArray(obj.powerNetwork.customPriority) && obj.powerNetwork.customPriority.length === 7 ? [...obj.powerNetwork.customPriority] : [...defaultPower.customPriority],
		lastAlertKey: obj.powerNetwork.lastAlertKey
	} : defaultPower;
	const defaultCal = createDefaultCalendarState();
	const calendar = obj.calendar && typeof obj.calendar === "object" ? {
		simTimeMs: Number.isFinite(Number(obj.calendar.simTimeMs)) ? Number(obj.calendar.simTimeMs) : defaultCal.simTimeMs,
		speed: [
			0,
			1,
			2
		].includes(Number(obj.calendar.speed)) ? Number(obj.calendar.speed) : [4, 8].includes(Number(obj.calendar.speed)) ? 2 : 1,
		pausedByCriticalEvent: Boolean(obj.calendar.pausedByCriticalEvent),
		offlineScheduledBehavior: obj.calendar.offlineScheduledBehavior === "wait" ? "wait" : "execute",
		notificationPrefs: {
			...defaultCal.notificationPrefs,
			...obj.calendar.notificationPrefs || {}
		}
	} : defaultCal;
	const rawNodeId = Number(obj.currentNodeId);
	const currentNodeId = Number.isInteger(rawNodeId) && sector.nodes.some((n) => n.id === rawNodeId && n.revealed) ? rawNodeId : 0;
	ensureNodeSystem(sector.nodes[currentNodeId], sector.depth, sector.seed);
	let shipTravel = null;
	if (obj.shipTravel && typeof obj.shipTravel === "object") {
		const st = obj.shipTravel;
		const destOk = sector.nodes.some((n) => n.id === st.toNodeId && n.revealed);
		if (st.scope === "sector" && destOk && Number.isFinite(st.fromX) && Number.isFinite(st.fromY) && Number.isFinite(st.toX) && Number.isFinite(st.toY) && Number.isFinite(st.durationMs) && st.durationMs > 0) shipTravel = {
			scope: "sector",
			fromNodeId: Number.isInteger(st.fromNodeId) ? st.fromNodeId : currentNodeId,
			toNodeId: st.toNodeId,
			fromX: st.fromX,
			fromY: st.fromY,
			toX: st.toX,
			toY: st.toY,
			elapsedMs: Math.max(0, Math.min(st.durationMs, Number(st.elapsedMs) || 0)),
			durationMs: st.durationMs,
			headingDeg: Number.isFinite(st.headingDeg) ? st.headingDeg : -24
		};
	}
	const rawPoiId = typeof obj.currentPoiId === "string" || obj.currentPoiId === null ? obj.currentPoiId : null;
	const curSystemPois = sector.nodes[currentNodeId]?.system?.pois || [];
	let localFlight = null;
	if (!shipTravel && obj.localFlight && typeof obj.localFlight === "object") {
		const lf = obj.localFlight;
		const rawTargetPoiId = typeof lf.targetPoiId === "string" && lf.targetPoiId.length > 0 ? lf.targetPoiId : null;
		const targetPoi = rawTargetPoiId ? curSystemPois.find((p) => p.id === rawTargetPoiId && !p.consumed) : null;
		const coordTargetOk = rawTargetPoiId === null && validateSystemCoordinates(lf.toX, lf.toY).valid;
		if (lf.scope === "system" && lf.nodeId === currentNodeId && (Boolean(targetPoi) || coordTargetOk) && Number.isFinite(lf.fromX) && Number.isFinite(lf.fromY) && Number.isFinite(lf.toX) && Number.isFinite(lf.toY) && Number.isFinite(lf.durationMs) && lf.durationMs > 0) localFlight = {
			scope: "system",
			nodeId: currentNodeId,
			targetPoiId: rawTargetPoiId,
			...typeof lf.destinationLabel === "string" ? { destinationLabel: lf.destinationLabel } : rawTargetPoiId === null ? { destinationLabel: `(${Math.round(lf.toX)}, ${Math.round(lf.toY)})` } : {},
			fromX: lf.fromX,
			fromY: lf.fromY,
			toX: lf.toX,
			toY: lf.toY,
			elapsedMs: Math.max(0, Math.min(lf.durationMs, Number(lf.elapsedMs) || 0)),
			durationMs: lf.durationMs,
			headingDeg: Number.isFinite(lf.headingDeg) ? lf.headingDeg : -22
		};
	}
	let dockedStation = null;
	if (!shipTravel && !localFlight && obj.dockedStation && typeof obj.dockedStation === "object") {
		const ds = obj.dockedStation;
		const stPoi = curSystemPois.find((p) => p.id === ds.poiId && p.kind === "base" && p.station && !p.consumed);
		if (ds.depth === sector.depth && ds.nodeId === currentNodeId && stPoi) dockedStation = {
			depth: sector.depth,
			nodeId: currentNodeId,
			poiId: stPoi.id
		};
	} else if (!shipTravel && !localFlight && obj.dockedStation === void 0 && rawPoiId) {
		const legacyStation = curSystemPois.find((p) => p.id === rawPoiId && p.kind === "base" && p.station && !p.consumed);
		if (legacyStation) dockedStation = {
			depth: sector.depth,
			nodeId: currentNodeId,
			poiId: legacyStation.id
		};
	}
	let localPosition;
	if (localFlight) {
		const t = Math.max(0, Math.min(1, localFlight.elapsedMs / Math.max(1, localFlight.durationMs)));
		localPosition = {
			nodeId: currentNodeId,
			x: localFlight.fromX + (localFlight.toX - localFlight.fromX) * t,
			y: localFlight.fromY + (localFlight.toY - localFlight.fromY) * t,
			headingDeg: localFlight.headingDeg
		};
	} else if (obj.localPosition && typeof obj.localPosition === "object" && obj.localPosition.nodeId === currentNodeId && Number.isFinite(obj.localPosition.x) && Number.isFinite(obj.localPosition.y)) {
		const pt = clampSystemCoord(obj.localPosition.x, obj.localPosition.y);
		localPosition = {
			nodeId: currentNodeId,
			x: pt.x,
			y: pt.y,
			headingDeg: Number.isFinite(obj.localPosition.headingDeg) ? obj.localPosition.headingDeg : -22
		};
	} else if (dockedStation) localPosition = {
		nodeId: currentNodeId,
		...getStationMoorPosition(curSystemPois.find((p) => p.id === dockedStation.poiId))
	};
	else if (rawPoiId) {
		const legacyPoi = curSystemPois.find((p) => p.id === rawPoiId && !p.consumed);
		localPosition = legacyPoi ? {
			nodeId: currentNodeId,
			...getPoiApproachPoint(legacyPoi, 502, 232),
			headingDeg: -22
		} : {
			nodeId: currentNodeId,
			x: 502,
			y: 232,
			headingDeg: -22
		};
	} else {
		const anchorSt = curSystemPois.find((p) => p.kind === "base" && p.station);
		localPosition = anchorSt ? {
			nodeId: currentNodeId,
			...getStationUndockPosition(anchorSt)
		} : {
			nodeId: currentNodeId,
			x: 502,
			y: 232,
			headingDeg: -22
		};
	}
	return {
		schemaVersion: 3,
		slotId,
		credits: Math.max(0, Number(obj.credits) || 0),
		anchorProgress: createAnchorProgress(obj.anchorProgress),
		...obj.surfaceVisit && Number.isInteger(obj.surfaceVisit.nodeId) && typeof obj.surfaceVisit.poiId === "string" && Number.isFinite(obj.surfaceVisit.x) && Number.isFinite(obj.surfaceVisit.y) ? { surfaceVisit: {
			nodeId: obj.surfaceVisit.nodeId,
			poiId: obj.surfaceVisit.poiId,
			x: clampSurface(obj.surfaceVisit.x, 3, SURFACE_WORLD.width - 3),
			y: clampSurface(obj.surfaceVisit.y, 3, SURFACE_WORLD.height - 3)
		} } : {},
		lifetimeCredits: Math.max(0, Number(obj.lifetimeCredits) || 0),
		data: Math.max(0, Number(obj.data) || 0),
		darkMatter: Math.max(0, Math.floor(Number(obj.darkMatter) || 0)),
		lifetimeDarkMatter: Math.max(0, Math.floor(Number(obj.lifetimeDarkMatter) || 0)),
		warpCharge: Math.max(0, Math.min(100, Number(obj.warpCharge ?? 100))),
		lastPayrollAt: Math.max(0, Number(obj.lastPayrollAt) || now),
		cargo: sanitizePhysicalGoodsMap(obj.cargo),
		shipReservedCargo: sanitizePhysicalGoodsMap(obj.shipReservedCargo),
		reputation: {
			league: Number(obj.reputation?.league ?? 10),
			guild: Number(obj.reputation?.guild ?? 5),
			syndicate: Number(obj.reputation?.syndicate ?? 0)
		},
		unlockedSectorDepth: Math.max(1, Math.floor(Number(obj.unlockedSectorDepth) || sector.depth)),
		currentNodeId,
		currentPoiId: rawPoiId,
		shipTravel,
		localPosition,
		localFlight,
		dockedStation,
		sector,
		sectorsByDepth: obj.sectorsByDepth && typeof obj.sectorsByDepth === "object" ? structuredClone(obj.sectorsByDepth) : { [sector.depth]: structuredClone(obj.currentSector) },
		sectorHistory: Array.isArray(obj.sectorHistory) ? structuredClone(obj.sectorHistory.slice(0, 24)) : [],
		contracts: Array.isArray(obj.contracts) ? structuredClone(obj.contracts) : generateFactionContracts(sector.depth, sector.seed),
		activeCardRun: null,
		ship: {
			hullTier,
			hullHp: Math.max(10, Math.min(hullMax, Number(shipObj.hullHp) || hullMax)),
			hullMax,
			driveLevel: Math.max(1, Math.floor(Number(shipObj.driveLevel) || 1)),
			cargoLevel: Math.max(1, Math.floor(Number(shipObj.cargoLevel) || 1)),
			miningLevel: Math.max(1, Math.floor(Number(shipObj.miningLevel) || 1)),
			scannerLevel: Math.max(1, Math.floor(Number(shipObj.scannerLevel) || 1)),
			scannerPowerLevel: Math.max(1, Math.floor(Number(shipObj.scannerPowerLevel) || Number(shipObj.scannerLevel) || 1)),
			capacitorLevel: Math.max(1, Math.floor(Number(shipObj.capacitorLevel) || 1)),
			warpRangeLevel: Math.max(1, Math.floor(Number(shipObj.warpRangeLevel) || 1)),
			warpEnergyLevel: Math.max(1, Math.floor(Number(shipObj.warpEnergyLevel) || Number(shipObj.capacitorLevel) || 1)),
			hardpointLevel: Math.max(1, Math.floor(Number(shipObj.hardpointLevel) || 1)),
			quartersLevel: Math.max(1, Math.floor(Number(shipObj.quartersLevel) || 1)),
			officersLevel: Math.max(1, Math.floor(Number(shipObj.officersLevel) || 1)),
			probesTotal: Math.max(1, Math.floor(Number(shipObj.probesTotal) || INITIAL_PRICES.starterProbes))
		},
		powerNetwork,
		calendar,
		activities: Array.isArray(obj.activities) ? structuredClone(obj.activities) : [],
		events: Array.isArray(obj.events) ? structuredClone(obj.events) : fresh.events,
		pendingOfflineSummary: null,
		voidPerks: {
			warpDrive: Math.max(0, Math.floor(Number(perkObj.warpDrive) || 0)),
			deepSensors: Math.max(0, Math.floor(Number(perkObj.deepSensors) || 0)),
			probeBay: Math.max(0, Math.floor(Number(perkObj.probeBay) || 0)),
			crewQuarters: Math.max(0, Math.floor(Number(perkObj.crewQuarters) || 0))
		},
		crew: hydratedCrew,
		recruitOffer: Array.isArray(obj.recruitOffer) ? structuredClone(obj.recruitOffer) : fresh.recruitOffer,
		fleet: Array.isArray(obj.fleet) ? structuredClone(obj.fleet).map((v) => ({
			...v,
			...v.cargo ? { cargo: sanitizePhysicalGoodsMap(v.cargo) } : {},
			...v.cargoReserved ? { cargoReserved: sanitizePhysicalGoodsMap(v.cargoReserved) } : {}
		})) : [],
		missions: Array.isArray(obj.missions) ? structuredClone(obj.missions) : [],
		researchReports: Array.isArray(obj.researchReports) ? structuredClone(obj.researchReports) : [],
		npcSurveys: Array.isArray(obj.npcSurveys) ? obj.npcSurveys.filter((s) => s && Number.isFinite(s.sectorSeed) && Number.isFinite(s.depth) && Number.isFinite(s.nodeId) && typeof s.poiId === "string" && (s.faction === "league" || s.faction === "guild") && Number.isFinite(s.discoveredSimMs)).map((s) => ({ ...s })) : [],
		discoveries: Array.isArray(obj.discoveries) ? structuredClone(obj.discoveries.slice(0, 50)) : fresh.discoveries,
		feed: Array.isArray(obj.feed) ? structuredClone(obj.feed.slice(0, 35)) : fresh.feed,
		sfxEnabled: obj.sfxEnabled !== false,
		vfxEnabled: obj.vfxEnabled !== false,
		musicEnabled: obj.musicEnabled !== false,
		musicTrack: validTrack,
		musicVolume: Number.isFinite(Number(obj.musicVolume)) ? Math.max(0, Math.min(1, Number(obj.musicVolume))) : .45,
		lastTick: Math.max(0, Number(obj.lastTick) || now)
	};
}
function formatNum(n) {
	if (!Number.isFinite(n)) return "0";
	const abs = Math.abs(n);
	if (abs < 1e3) return n >= 100 || Number.isInteger(n) ? String(Math.round(n)) : n.toFixed(1);
	const units = [
		"K",
		"M",
		"B",
		"T",
		"Qa",
		"Qi"
	];
	const tier = Math.min(units.length - 1, Math.floor(Math.log10(abs) / 3) - 1);
	const val = n / Math.pow(1e3, tier + 1);
	return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)}${units[tier]}`;
}
function formatDuration(seconds) {
	const s = Math.max(0, Math.ceil(seconds));
	if (s < 60) return `${s}s`;
	const m = Math.floor(s / 60);
	const rem = s % 60;
	return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}
// src/scripts/logistics.ts
function encodeLocationKey(ref) {
	switch (ref.kind) {
		case "ship": return "ship";
		case "station": return `station:${ref.depth}:${ref.nodeId}:${ref.poiId}`;
		case "outpost": return `outpost:${ref.depth}:${ref.nodeId}:${ref.poiId}`;
		case "facility_in": return `facin:${ref.depth}:${ref.nodeId}:${ref.poiId}:${ref.facilityId}`;
		case "facility_out": return `facout:${ref.depth}:${ref.nodeId}:${ref.poiId}:${ref.facilityId}`;
		case "fleet": return `fleet:${ref.fleetId}`;
	}
}
function decodeLocationKey(key) {
	if (key === "ship") return { kind: "ship" };
	const parts = key.split(":");
	if (parts[0] === "station" && parts.length === 4) return {
		kind: "station",
		depth: Number(parts[1]),
		nodeId: Number(parts[2]),
		poiId: parts[3]
	};
	if (parts[0] === "outpost" && parts.length === 4) return {
		kind: "outpost",
		depth: Number(parts[1]),
		nodeId: Number(parts[2]),
		poiId: parts[3]
	};
	if (parts[0] === "facin" && parts.length >= 5) return {
		kind: "facility_in",
		depth: Number(parts[1]),
		nodeId: Number(parts[2]),
		poiId: parts[3],
		facilityId: parts.slice(4).join(":")
	};
	if (parts[0] === "facout" && parts.length >= 5) return {
		kind: "facility_out",
		depth: Number(parts[1]),
		nodeId: Number(parts[2]),
		poiId: parts[3],
		facilityId: parts.slice(4).join(":")
	};
	if (parts[0] === "fleet" && parts.length === 2) return {
		kind: "fleet",
		fleetId: parts[1]
	};
	return null;
}
function computeMapCapacityUnits(inv) {
	if (!inv) return 0;
	let total = 0;
	for (const [id, raw] of Object.entries(inv)) {
		const qty = Number(raw) || 0;
		const def = GOODS_CATALOG[id];
		if (qty > 0 && def) total += qty * def.weight;
	}
	return total;
}
function getStationStorageCapacity(poi) {
	const st = poi.station;
	if (!st) return 0;
	return st.storageCapacity ?? INITIAL_PRICES.prototype.stationBaseStorageCap + (st.level - 1) * INITIAL_PRICES.prototype.stationStoragePerLevel;
}
function getOutpostStorageCapacity(poi) {
	const hub = poi.hub;
	if (!hub || !hub.outpostSettled) return 0;
	const modules = hub.outpostCargoModules ?? 0;
	return INITIAL_PRICES.prototype.outpostBaseStorageCap + modules * INITIAL_PRICES.prototype.outpostStoragePerCargoModule;
}
function getFleetCargoCapacity(vessel) {
	if (vessel.cargoCapacity && vessel.cargoCapacity > 0) return vessel.cargoCapacity;
	if (vessel.classLabel === "Armed Freighter") return 32;
	if (vessel.classLabel === "Survey Cutter") return 20;
	return INITIAL_PRICES.prototype.fleetDefaultStorageCap;
}
function findPoiInCurrentSector(state, depth, nodeId, poiId) {
	if (state.sector.depth !== depth) return {};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	return {
		node,
		poi: node?.system?.pois.find((p) => p.id === poiId)
	};
}
function getPoiPhysicalRangeCheck(state, node, poi) {
	if (state.shipTravel) return {
		inRange: false,
		reason: "Flagship is in sector warp transit — wait until arrival."
	};
	if (state.currentNodeId !== node.id) return {
		inRange: false,
		reason: `Location not in local range (${node.name}). Warp to ${node.name} first.`
	};
	if (poi.kind === "base") {
		if (state.localFlight) return {
			inRange: false,
			reason: "Complete local flight and dock at station first."
		};
		if (!isDockedAt(state, node.id, poi.id)) return {
			inRange: false,
			reason: `Approach and dock at ${poi.name} first.`
		};
		return { inRange: true };
	}
	if (isDockedAt(state, node.id)) return {
		inRange: false,
		reason: "Undock from station first to haul planetary cargo."
	};
	if (state.localFlight) return {
		inRange: false,
		reason: "Complete local flight into approach range first."
	};
	if (!isWithinApproachRange(state, node.id, poi.id)) return {
		inRange: false,
		reason: `Fly within approach range of ${poi.name} to transfer cargo.`
	};
	return { inRange: true };
}
function isPlayerAuthorizedForFacility(poi, fac) {
	return Boolean(poi.accessPolicy?.facilityControlAllowed || fac.owner.kind === "player" || fac.operator.kind === "player");
}
function isGoodAcceptedByFacilityInput(fac, goodId) {
	if (fac.activeRecipeId) {
		const active = getProductionRecipe(fac.activeRecipeId);
		if (active && (active.inputs[goodId] || 0) > 0) return true;
	}
	return getRecipesForFacilityType(fac.facilityType).some((r) => (r.inputs[goodId] || 0) > 0);
}
function getLocationInventoryView(state, ref) {
	if (ref.kind === "ship") {
		const held = state.cargo;
		const reserved = state.shipReservedCargo || {};
		return {
			key: encodeLocationKey(ref),
			label: "Flagship Cargo Hold",
			sublabel: `At ${state.sector.nodes.find((n) => n.id === state.currentNodeId)?.name || "Unknown System"}`,
			kind: "ship",
			ref,
			held,
			reserved,
			usedCapacity: computeMapCapacityUnits(held),
			maxCapacity: maxCargoCapacity(state),
			storageRights: "owned",
			canDeposit: true,
			canWithdraw: true,
			reachableForTransfer: true
		};
	}
	if (ref.kind === "station") {
		const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
		if (!node || !poi?.station) return null;
		if (!poi.station.reservedCargo) poi.station.reservedCargo = {};
		const dockedHere = !state.shipTravel && !state.localFlight && isDockedAt(state, node.id, poi.id);
		const claimed = Boolean(poi.station.claimed);
		const isAnchor = isHeliosAnchorStation(ref.depth, ref.nodeId, ref.poiId);
		const legacyHeldCount = computeMapCapacityUnits(poi.station.warehouse);
		const policyRights = poi.accessPolicy?.storageRights ?? (claimed ? "owned" : isAnchor ? "leased_storage" : legacyHeldCount > 0 ? "withdraw_only" : "none");
		const canDeposit = policyRights === "owned" || policyRights === "leased_storage";
		const canWithdraw = policyRights === "owned" || policyRights === "leased_storage" || policyRights === "withdraw_only";
		const reachableForTransfer = dockedHere && canWithdraw;
		let unreachableReason;
		if (!reachableForTransfer) {
			if (state.shipTravel) unreachableReason = "Flagship is in sector warp transit — dock after arrival.";
			else if (state.currentNodeId !== node.id) unreachableReason = `Station not in local range (${node.name}). Warp to ${node.name} and dock at ${poi.name} to access warehouse.`;
			else if (state.localFlight) unreachableReason = "Complete local flight and dock at station to access warehouse.";
			else if (!dockedHere) unreachableReason = `Approach and dock at ${poi.name} to access its warehouse.`;
			else unreachableReason = `Claim ${poi.name} first to unlock its station warehouse.`;
		} else if (!canDeposit && policyRights === "withdraw_only") unreachableReason = "Unclaimed station warehouse allows withdrawing legacy cargo only until claimed.";
		const rightsLabel = claimed ? "" : isAnchor ? " (League · Leased Starter Storage)" : policyRights === "withdraw_only" ? " (Withdraw Only · Unclaimed)" : " (Unclaimed)";
		return {
			key: encodeLocationKey(ref),
			label: `${poi.name} Storage`,
			sublabel: `${node.name} · ${poi.station.specialty} Station${rightsLabel}`,
			kind: "station",
			ref,
			held: poi.station.warehouse,
			reserved: poi.station.reservedCargo,
			usedCapacity: computeMapCapacityUnits(poi.station.warehouse),
			maxCapacity: getStationStorageCapacity(poi),
			storageRights: policyRights,
			canDeposit,
			canWithdraw,
			reachableForTransfer,
			unreachableReason
		};
	}
	if (ref.kind === "outpost") {
		const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
		if (!node || !poi?.hub?.outpostSettled) return null;
		if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
		if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
		const range = getPoiPhysicalRangeCheck(state, node, poi);
		return {
			key: encodeLocationKey(ref),
			label: `${poi.name} Outpost`,
			sublabel: `${node.name} · ${poi.hub.outpostCargoModules ?? 0} Cargo Modules`,
			kind: "outpost",
			ref,
			held: poi.hub.outpostStorage,
			reserved: poi.hub.outpostReserved,
			usedCapacity: computeMapCapacityUnits(poi.hub.outpostStorage),
			maxCapacity: getOutpostStorageCapacity(poi),
			storageRights: "owned",
			canDeposit: true,
			canWithdraw: true,
			reachableForTransfer: range.inRange,
			unreachableReason: range.reason
		};
	}
	if (ref.kind === "facility_in" || ref.kind === "facility_out") {
		const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
		const fac = poi?.facilities?.find((f) => f.id === ref.facilityId);
		if (!node || !poi || !fac) return null;
		const authorized = isPlayerAuthorizedForFacility(poi, fac);
		const range = getPoiPhysicalRangeCheck(state, node, poi);
		const isInput = ref.kind === "facility_in";
		const held = isInput ? fac.inputBuffer : fac.outputBuffer;
		const cap = isInput ? fac.inputCapacityUnits : fac.outputCapacityUnits;
		let unreachableReason = range.reason;
		if (!authorized) unreachableReason = `${fac.label} belongs to ${fac.owner.label || fac.owner.id}; player control/transfer requires ownership or authorization.`;
		return {
			key: encodeLocationKey(ref),
			label: `${fac.label} (${isInput ? "Input" : "Output"})`,
			sublabel: `${node.name} · ${poi.name} · ${authorized ? "Authorized" : "Read-Only"}`,
			kind: ref.kind,
			ref,
			held,
			reserved: {},
			usedCapacity: getBufferUsedUnits(held),
			maxCapacity: cap,
			storageRights: authorized ? "owned" : "none",
			canDeposit: authorized && isInput,
			canWithdraw: authorized,
			reachableForTransfer: authorized && range.inRange,
			unreachableReason
		};
	}
	if (ref.kind === "fleet") {
		const vessel = state.fleet.find((f) => f.id === ref.fleetId);
		if (!vessel) return null;
		if (!vessel.cargo) vessel.cargo = {};
		if (!vessel.cargoReserved) vessel.cargoReserved = {};
		const nearby = !state.shipTravel && (!vessel.active || vessel.fromNodeId === state.currentNodeId || vessel.toNodeId === state.currentNodeId);
		return {
			key: encodeLocationKey(ref),
			label: `${vessel.name} Hold`,
			sublabel: `${vessel.classLabel} · ${vessel.active ? "In Route" : "Docked"}`,
			kind: "fleet",
			ref,
			held: vessel.cargo,
			reserved: vessel.cargoReserved,
			usedCapacity: computeMapCapacityUnits(vessel.cargo),
			maxCapacity: getFleetCargoCapacity(vessel),
			storageRights: "owned",
			canDeposit: true,
			canWithdraw: true,
			reachableForTransfer: nearby,
			unreachableReason: nearby ? void 0 : state.shipTravel ? "Flagship is in sector warp transit." : "Ship out of transfer range (operating in another system)"
		};
	}
	return null;
}
function listAllLocationInventories(state) {
	const list = [];
	const shipView = getLocationInventoryView(state, { kind: "ship" });
	if (shipView) list.push(shipView);
	for (const node of state.sector.nodes) {
		if (!node.system) continue;
		for (const poi of node.system.pois) {
			if (poi.station) {
				const v = getLocationInventoryView(state, {
					kind: "station",
					depth: state.sector.depth,
					nodeId: node.id,
					poiId: poi.id
				});
				if (v) list.push(v);
			}
			if (poi.hub?.outpostSettled) {
				const v = getLocationInventoryView(state, {
					kind: "outpost",
					depth: state.sector.depth,
					nodeId: node.id,
					poiId: poi.id
				});
				if (v) list.push(v);
			}
			if (poi.facilities) {
				for (const fac of poi.facilities) if (isPlayerAuthorizedForFacility(poi, fac)) {
					const vin = getLocationInventoryView(state, {
						kind: "facility_in",
						depth: state.sector.depth,
						nodeId: node.id,
						poiId: poi.id,
						facilityId: fac.id
					});
					const vout = getLocationInventoryView(state, {
						kind: "facility_out",
						depth: state.sector.depth,
						nodeId: node.id,
						poiId: poi.id,
						facilityId: fac.id
					});
					if (vin) list.push(vin);
					if (vout) list.push(vout);
				}
			}
		}
	}
	for (const f of state.fleet) {
		const v = getLocationInventoryView(state, {
			kind: "fleet",
			fleetId: f.id
		});
		if (v) list.push(v);
	}
	return list;
}
function getAvailableQtyAtLocation(view, goodId) {
	const held = Math.floor(view.held[goodId] || 0);
	const res = Math.floor(view.reserved[goodId] || 0);
	return Math.max(0, held - res);
}
function getReservedQtyAtLocation(view, goodId) {
	return Math.max(0, Math.floor(view.reserved[goodId] || 0));
}
function addGoodToLocation(state, ref, goodId, qty) {
	if (isNonCargoResourceId(goodId) || !isValidPhysicalGoodId(goodId)) return {
		added: 0,
		capacityLimited: false
	};
	const view = getLocationInventoryView(state, ref);
	if (!view || qty <= 0) return {
		added: 0,
		capacityLimited: false
	};
	const def = getGoodDef(goodId);
	const freeCap = Math.max(0, view.maxCapacity - view.usedCapacity);
	const fit = Math.floor(freeCap / def.weight);
	const take = Math.min(Math.floor(qty), fit);
	if (take <= 0) return {
		added: 0,
		capacityLimited: true
	};
	view.held[goodId] = (view.held[goodId] || 0) + take;
	return {
		added: take,
		capacityLimited: take < qty
	};
}
function areCoLocatedPoiRefs(a, b) {
	if (a.kind === "ship" || b.kind === "ship") return true;
	if (!("poiId" in a) || !("poiId" in b)) return false;
	if (a.depth !== b.depth || a.nodeId !== b.nodeId || a.poiId !== b.poiId) return false;
	const aIsFac = a.kind === "facility_in" || a.kind === "facility_out";
	const bIsFac = b.kind === "facility_in" || b.kind === "facility_out";
	return aIsFac || bIsFac;
}
/**
* Physical, zero-sim-time cargo transfer between:
*  - Ship <-> reachable Station / Outpost / Fleet / Facility Input & Output buffers
*  - Co-located Station/Outpost Storage <-> authorized Facility Input / Output buffers at the same POI
*/
function transferGoodsBetweenLocations(state, fromRef, toRef, goodId, requestedQty) {
	if (isNonCargoResourceId(goodId) || !isValidPhysicalGoodId(goodId)) return {
		ok: false,
		movedQty: 0,
		reason: `Resource "${goodId}" is non-cargo or invalid and cannot be moved between cargo inventories.`
	};
	if (requestedQty <= 0 || !Number.isFinite(requestedQty)) return {
		ok: false,
		movedQty: 0,
		reason: "Specify a positive quantity to transfer."
	};
	if (encodeLocationKey(fromRef) === encodeLocationKey(toRef)) return {
		ok: false,
		movedQty: 0,
		reason: "Source and destination cannot be the same."
	};
	if (!areCoLocatedPoiRefs(fromRef, toRef)) return {
		ok: false,
		movedQty: 0,
		reason: "Transfers must route through your Flagship cargo hold or co-located local facility storage."
	};
	const src = getLocationInventoryView(state, fromRef);
	const dst = getLocationInventoryView(state, toRef);
	if (!src || !dst) return {
		ok: false,
		movedQty: 0,
		reason: "Source or destination storage not found in current sector."
	};
	if (!src.reachableForTransfer) return {
		ok: false,
		movedQty: 0,
		reason: src.unreachableReason || "Source storage out of transfer range."
	};
	if (!dst.reachableForTransfer) return {
		ok: false,
		movedQty: 0,
		reason: dst.unreachableReason || "Destination storage out of transfer range."
	};
	if (!src.canWithdraw) return {
		ok: false,
		movedQty: 0,
		reason: `${src.label} does not allow cargo withdrawals.`
	};
	if (!dst.canDeposit) return {
		ok: false,
		movedQty: 0,
		reason: dst.kind === "facility_out" ? `${dst.label} is an output-only buffer and cannot accept manual deposits.` : dst.storageRights === "withdraw_only" ? `${dst.label} is withdraw-only until ownership is claimed.` : `${dst.label} does not accept deposits.`
	};
	if (toRef.kind === "facility_in") {
		const { poi } = findPoiInCurrentSector(state, toRef.depth, toRef.nodeId, toRef.poiId);
		const fac = poi?.facilities?.find((f) => f.id === toRef.facilityId);
		if (!fac || !isGoodAcceptedByFacilityInput(fac, goodId)) return {
			ok: false,
			movedQty: 0,
			reason: `${getGoodDef(goodId).name} is not a valid input for ${dst.label}.`
		};
	}
	const avail = getAvailableQtyAtLocation(src, goodId);
	const reserved = getReservedQtyAtLocation(src, goodId);
	if (avail <= 0) return {
		ok: false,
		movedQty: 0,
		reason: reserved > 0 ? `${getGoodDef(goodId).name} has ${reserved} reserved for a scheduled activity and cannot be transferred.` : `No ${getGoodDef(goodId).name} available in ${src.label}.`
	};
	const def = getGoodDef(goodId);
	const freeDstCap = Math.max(0, dst.maxCapacity - dst.usedCapacity);
	const fitDst = Math.floor(freeDstCap / def.weight);
	if (fitDst <= 0) return {
		ok: false,
		movedQty: 0,
		reason: `${dst.label} is full (${dst.usedCapacity}/${dst.maxCapacity} storage units).`
	};
	const qtyToMove = Math.min(Math.floor(requestedQty), avail, fitDst);
	src.held[goodId] = Math.max(0, (src.held[goodId] || 0) - qtyToMove);
	dst.held[goodId] = (dst.held[goodId] || 0) + qtyToMove;
	return {
		ok: true,
		movedQty: qtyToMove
	};
}
function transferAllEligibleBetweenLocations(state, fromRef, toRef) {
	const src = getLocationInventoryView(state, fromRef);
	const dst = getLocationInventoryView(state, toRef);
	if (!src || !dst) return {
		totalUnitsMoved: 0,
		itemCount: 0,
		skippedReason: "Location unavailable."
	};
	if (!src.reachableForTransfer || !dst.reachableForTransfer) return {
		totalUnitsMoved: 0,
		itemCount: 0,
		skippedReason: src.unreachableReason || dst.unreachableReason
	};
	let totalUnitsMoved = 0;
	let itemCount = 0;
	let skippedReason;
	for (const id of Object.keys(src.held)) {
		if (!isValidPhysicalGoodId(id)) continue;
		const avail = getAvailableQtyAtLocation(src, id);
		if (avail <= 0) continue;
		const res = transferGoodsBetweenLocations(state, fromRef, toRef, id, avail);
		if (res.ok && res.movedQty > 0) {
			totalUnitsMoved += res.movedQty;
			itemCount++;
		} else if (!res.ok && res.reason) skippedReason = res.reason;
	}
	return {
		totalUnitsMoved,
		itemCount,
		skippedReason
	};
}
// src/scripts/activities.ts
var CAPABILITY_LABELS = {
	ordinary_engineering: "Ordinary Engineering Bay",
	advanced_engineering: "Advanced Engineering Drydock",
	research_lab: "Science Research Lab",
	refinery: "Ore Refinery",
	outpost_fab: "Outpost Fabricator"
};
function getStationCapabilities(poi) {
	const st = poi.station;
	if (!st) return [];
	const caps = new Set(st.capabilities && st.capabilities.length > 0 ? st.capabilities : ["ordinary_engineering"]);
	if (st.specialty === "Research" || st.level >= 2) {
		caps.add("advanced_engineering");
		caps.add("research_lab");
	}
	if (st.specialty === "Mining" || st.specialty === "Refinery") caps.add("refinery");
	return [...caps];
}
function getOutpostCapabilities(poi) {
	const hub = poi.hub;
	if (!hub?.outpostSettled) return [];
	if (hub.outpostCapabilities && hub.outpostCapabilities.length > 0) return hub.outpostCapabilities;
	const caps = ["outpost_fab"];
	if (hub.outpostLevel >= 2 || hub.archetype === "Industrial") caps.push("refinery");
	if (hub.archetype === "Research") caps.push("research_lab");
	return caps;
}
var ACTIVITY_RECIPES = [
	{
		id: "ship_reactor_repair",
		kind: "repair",
		locationKind: "ship",
		title: "Reactor Core Repair",
		description: "Restores damaged Reactor shielding & coils back to 0% damage and auto-restarts an offline core.",
		requiredCapabilities: ["ordinary_engineering"],
		materials: { ferronium: 1 },
		creditsCost: 45,
		durationSimMs: 2 * STARWARD_HOUR_MS,
		prereqDesc: "Reactor must have >0% damage",
		checkPrereq: (state) => state.powerNetwork.reactor.damagePct > 0 ? { ok: true } : {
			ok: false,
			reason: "Reactor is already at 100% integrity."
		}
	},
	{
		id: "ship_reactor_output",
		kind: "upgrade",
		locationKind: "ship",
		title: "Upgrade Reactor Output Core",
		description: "+7 MW reactor generation capacity. Takes reactor offline during installation (Reserve powers ship).",
		requiredCapabilities: ["ordinary_engineering"],
		materials: { ferronium: 2 },
		creditsCost: 110,
		durationSimMs: 4 * STARWARD_HOUR_MS,
		prereqDesc: "Reactor online & below Mk.5",
		checkPrereq: (state) => state.powerNetwork.reactor.offlineReason === "upgrading" ? {
			ok: false,
			reason: "Reactor upgrade already in progress."
		} : state.powerNetwork.reactor.outputLevel >= 5 ? {
			ok: false,
			reason: "Reactor Output Core is at prototype maximum Mk.5."
		} : { ok: true }
	},
	{
		id: "ship_reactor_efficiency",
		kind: "upgrade",
		locationKind: "ship",
		title: "Upgrade Reactor Efficiency Coils",
		description: "Reduces Reserve drain during deficits. Requires Advanced Engineering; Reactor goes offline during work.",
		requiredCapabilities: ["advanced_engineering"],
		materials: {
			ferronium: 2,
			sparklight: 1
		},
		creditsCost: 165,
		dataCost: 10,
		durationSimMs: 5 * STARWARD_HOUR_MS,
		prereqDesc: "Requires Reactor Output Mk.2+ & Advanced Engineering",
		checkPrereq: (state) => state.powerNetwork.reactor.outputLevel < 2 ? {
			ok: false,
			reason: "Requires Reactor Output Core Mk.2 first."
		} : state.powerNetwork.reactor.offlineReason === "upgrading" ? {
			ok: false,
			reason: "Reactor upgrade already in progress."
		} : { ok: true }
	},
	{
		id: "ship_distributor_up",
		kind: "upgrade",
		locationKind: "ship",
		title: "Upgrade Power Distributor Bus",
		description: "+8 MW simultaneous power delivery capacity across ship modules.",
		requiredCapabilities: ["ordinary_engineering"],
		materials: { ferronium: 1 },
		creditsCost: 95,
		durationSimMs: 3 * STARWARD_HOUR_MS
	},
	{
		id: "ship_reserve_up",
		kind: "upgrade",
		locationKind: "ship",
		title: "Expand Reserve Capacitor Bank",
		description: "+55 MWs battery reserve storage to sustain modules when Reactor is stressed or offline.",
		requiredCapabilities: ["ordinary_engineering"],
		materials: { stardust_ore: 2 },
		creditsCost: 80,
		durationSimMs: 2.5 * STARWARD_HOUR_MS
	},
	{
		id: "ship_warp_range_up",
		kind: "upgrade",
		locationKind: "ship",
		title: "Calibrate Warp Drive Matrix",
		description: "+3.8 LY maximum jump range per warp pulse and improved jump charge efficiency.",
		requiredCapabilities: ["ordinary_engineering"],
		materials: {
			ferronium: 1,
			stardust_ore: 2
		},
		creditsCost: 120,
		dataCost: 8,
		durationSimMs: 4 * STARWARD_HOUR_MS
	},
	{
		id: "ship_scanner_array_up",
		kind: "upgrade",
		locationKind: "ship",
		title: "Deep-Basin Scanner Overhaul",
		description: "Improves survey data yield with the ship survey array.",
		requiredCapabilities: ["research_lab"],
		materials: { sparklight: 1 },
		creditsCost: 135,
		dataCost: 12,
		durationSimMs: 4.5 * STARWARD_HOUR_MS,
		prereqDesc: "Requires Research Lab facility"
	},
	{
		id: "ship_cargo_mod_up",
		kind: "upgrade",
		locationKind: "ship",
		title: "Install Flagship Cargo Module",
		description: "+14 General-purpose cargo storage units.",
		requiredCapabilities: ["ordinary_engineering"],
		materials: { ferronium: 1 },
		creditsCost: 85,
		durationSimMs: 3 * STARWARD_HOUR_MS
	},
	{
		id: "outpost_cargo_module",
		kind: "outpost_build",
		locationKind: "outpost",
		title: "Build Outpost Cargo Module",
		description: "+16 local Outpost storage capacity units (uses local Outpost inventory first, or Ship cargo).",
		requiredCapabilities: ["outpost_fab"],
		materials: { ferronium: 1 },
		creditsCost: 90,
		durationSimMs: 3.5 * STARWARD_HOUR_MS
	},
	{
		id: "outpost_process_ore",
		kind: "processing",
		locationKind: "outpost",
		title: "Smelt Stardust Ore into Ferronium",
		description: "Local processing activity: turns 2x Stardust Ore in Outpost storage into 1x Ferronium.",
		requiredCapabilities: ["outpost_fab"],
		materials: { stardust_ore: 2 },
		creditsCost: 25,
		durationSimMs: 2 * STARWARD_HOUR_MS
	},
	{
		id: "research_telemetry_pack",
		kind: "research",
		locationKind: "station",
		title: "Compile Sector Telemetry Dossier",
		description: "Research activity generating +24 Research Data from system telemetry samples.",
		requiredCapabilities: ["research_lab"],
		materials: { stardust_ore: 1 },
		creditsCost: 50,
		durationSimMs: 3 * STARWARD_HOUR_MS
	}
];
function evaluateRecipeEligibility(state, recipe, facilityPoi, facilityCaps = [], atCurrentSystem = true, targetNodeId = state.currentNodeId) {
	const missingReasons = [];
	if (!atCurrentSystem || state.shipTravel || state.currentNodeId !== targetNodeId) missingReasons.push("Ship must be stationed in the target system.");
	else if (recipe.locationKind === "station") {
		if (state.localFlight) missingReasons.push("Complete local flight and dock first.");
		else if (!facilityPoi || !isDockedAt(state, targetNodeId, facilityPoi.id)) missingReasons.push(`Must be docked at ${facilityPoi?.name || "station"} to start station operations.`);
	} else if (recipe.locationKind === "outpost") {
		if (isDockedAt(state, targetNodeId)) missingReasons.push("Undock from station and fly to outpost first.");
		else if (state.localFlight) missingReasons.push("Complete local flight into outpost approach range.");
		else if (!facilityPoi || !isWithinApproachRange(state, targetNodeId, facilityPoi.id)) missingReasons.push(`Fly within approach range of ${facilityPoi?.name || "outpost"} first.`);
	} else if (recipe.locationKind === "ship" && recipe.requiredCapabilities.some((cap) => cap === "research_lab" || cap === "advanced_engineering")) {
		if (state.localFlight || !facilityPoi || !isDockedAt(state, targetNodeId, facilityPoi.id)) missingReasons.push(`Dock at ${facilityPoi?.name || "an equipped station"} to use its lab or advanced drydock.`);
	}
	for (const cap of recipe.requiredCapabilities) if (!facilityCaps.includes(cap)) missingReasons.push(`Requires ${CAPABILITY_LABELS[cap]} (this facility lacks it).`);
	if (recipe.checkPrereq) {
		const pq = recipe.checkPrereq(state, facilityPoi);
		if (!pq.ok && pq.reason) missingReasons.push(pq.reason);
	}
	const view = getLocationInventoryView(state, recipe.locationKind === "ship" ? { kind: "ship" } : recipe.locationKind === "outpost" && facilityPoi ? {
		kind: "outpost",
		depth: state.sector.depth,
		nodeId: targetNodeId,
		poiId: facilityPoi.id
	} : facilityPoi ? {
		kind: "station",
		depth: state.sector.depth,
		nodeId: targetNodeId,
		poiId: facilityPoi.id
	} : { kind: "ship" });
	const materialSourceLabel = view?.label || "Ship Cargo";
	for (const [gid, qty] of Object.entries(recipe.materials)) {
		const avail = view ? getAvailableQtyAtLocation(view, gid) : 0;
		if (avail < qty) {
			let hint = `Need ${qty}x ${getGoodDef(gid).name} in ${materialSourceLabel} (have ${avail} free).`;
			if (recipe.locationKind === "ship" && facilityPoi?.station?.warehouse?.[gid]) hint += ` Transfer from Station Storage to Ship Cargo first.`;
			missingReasons.push(hint);
		}
	}
	if (recipe.id === "outpost_process_ore" && view) {
		const inputWeight = (recipe.materials.stardust_ore || 0) * getGoodDef("stardust_ore").weight;
		const outputWeight = getGoodDef("ferronium").weight;
		if (view.usedCapacity - inputWeight + outputWeight > view.maxCapacity) missingReasons.push("Outpost storage lacks capacity for smelted Ferronium output.");
	}
	const canScheduleFuture = missingReasons.length === 0;
	if (state.credits < recipe.creditsCost) missingReasons.push(`Need ${recipe.creditsCost} CR (charged when activity starts).`);
	if ((recipe.dataCost || 0) > 0 && state.data < (recipe.dataCost || 0)) missingReasons.push(`Need ${recipe.dataCost} Research Data.`);
	return {
		recipe,
		canStartNow: missingReasons.length === 0,
		canScheduleFuture,
		missingReasons,
		materialSourceLabel
	};
}
function getReservedPoolForLocation(state, act) {
	if (act.locationKind === "ship") {
		if (!state.shipReservedCargo) state.shipReservedCargo = {};
		return state.shipReservedCargo;
	}
	const poi = state.sector.nodes.find((n) => n.id === act.facilityNodeId)?.system?.pois.find((p) => p.id === act.facilityPoiId);
	if (act.locationKind === "outpost" && poi?.hub) {
		if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
		return poi.hub.outpostReserved;
	}
	if (act.locationKind === "station" && poi?.station) {
		if (!poi.station.reservedCargo) poi.station.reservedCargo = {};
		return poi.station.reservedCargo;
	}
	return null;
}
function getHeldPoolForLocation(state, act) {
	if (act.locationKind === "ship") return state.cargo;
	const poi = state.sector.nodes.find((n) => n.id === act.facilityNodeId)?.system?.pois.find((p) => p.id === act.facilityPoiId);
	if (act.locationKind === "outpost" && poi?.hub) {
		if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
		return poi.hub.outpostStorage;
	}
	if (act.locationKind === "station" && poi?.station) return poi.station.warehouse;
	return null;
}
function releaseReservation(state, act) {
	const resPool = getReservedPoolForLocation(state, act);
	if (!resPool) return;
	for (const [gid, qty] of Object.entries(act.reservedMaterials)) {
		resPool[gid] = Math.max(0, (resPool[gid] || 0) - qty);
		if (resPool[gid] === 0) delete resPool[gid];
	}
}
function consumeReservedAtStart(state, act) {
	const held = getHeldPoolForLocation(state, act);
	const resPool = getReservedPoolForLocation(state, act);
	if (!held || !resPool) return false;
	for (const [gid, qty] of Object.entries(act.reservedMaterials)) if ((held[gid] || 0) < qty) return false;
	for (const [gid, qty] of Object.entries(act.reservedMaterials)) {
		held[gid] = Math.max(0, (held[gid] || 0) - qty);
		resPool[gid] = Math.max(0, (resPool[gid] || 0) - qty);
		if (resPool[gid] === 0) delete resPool[gid];
	}
	return true;
}
function startOrScheduleActivity(state, params) {
	const nowReal = params.nowReal ?? Date.now();
	const node = state.sector.nodes.find((n) => n.id === params.nodeId);
	const poi = params.poiId ? node?.system?.pois.find((p) => p.id === params.poiId) : void 0;
	const isImmediate = !params.scheduleOffsetSimMs || params.scheduleOffsetSimMs <= 0;
	const elig = evaluateRecipeEligibility(state, params.recipe, poi, params.facilityCaps, state.currentNodeId === params.nodeId, params.nodeId);
	if (isImmediate && !elig.canStartNow) return {
		ok: false,
		message: elig.missingReasons[0] || "Requirements not met."
	};
	if (!isImmediate && !elig.canScheduleFuture) return {
		ok: false,
		message: elig.missingReasons[0] || "Required materials or facility capabilities missing."
	};
	const startSimMs = isImmediate ? state.calendar.simTimeMs : state.calendar.simTimeMs + (params.scheduleOffsetSimMs || 0);
	const act = {
		id: `act-${nowReal}-${Math.random().toString(36).slice(2, 7)}`,
		recipeId: params.recipe.id,
		kind: params.recipe.kind,
		title: params.recipe.title,
		detail: params.recipe.description,
		status: isImmediate ? "active" : "scheduled",
		locationKind: params.recipe.locationKind,
		facilityDepth: state.sector.depth,
		facilityNodeId: params.nodeId,
		facilityPoiId: params.poiId,
		facilityLabel: params.facilityLabel,
		requiredCapabilities: [...params.recipe.requiredCapabilities],
		reservedMaterials: { ...params.recipe.materials },
		creditsCost: params.recipe.creditsCost,
		dataCost: params.recipe.dataCost || 0,
		scheduledStartSimMs: startSimMs,
		startedSimMs: isImmediate ? startSimMs : null,
		durationSimMs: params.recipe.durationSimMs,
		progressSimMs: 0
	};
	const resPool = getReservedPoolForLocation(state, act);
	if (resPool) for (const [gid, qty] of Object.entries(act.reservedMaterials)) resPool[gid] = (resPool[gid] || 0) + qty;
	if (isImmediate) {
		consumeReservedAtStart(state, act);
		state.credits -= act.creditsCost;
		if (act.dataCost) state.data = Math.max(0, state.data - act.dataCost);
		applyOnActivityStartEffects(state, act);
		state.activities.unshift(act);
		emitEvent(state, {
			severity: "routine",
			category: act.kind === "research" ? "research" : act.kind === "repair" || act.kind === "upgrade" ? "ship" : "construction",
			title: `Started: ${act.title}`,
			detail: `Running at ${act.facilityLabel}. Materials consumed & ${act.creditsCost} CR billed.`,
			realTimeMs: nowReal
		});
		return {
			ok: true,
			activity: act,
			message: `Started ${act.title} at ${act.facilityLabel}.`
		};
	}
	state.activities.unshift(act);
	emitEvent(state, {
		severity: "routine",
		category: "construction",
		title: `Scheduled: ${act.title}`,
		detail: `Reserved materials for ${formatStarwardClock(startSimMs)} at ${act.facilityLabel}.`,
		realTimeMs: nowReal
	});
	return {
		ok: true,
		activity: act,
		message: `Scheduled ${act.title} for ${formatStarwardClock(startSimMs)}. Required materials reserved.`
	};
}
function applyOnActivityStartEffects(state, act) {
	if (act.recipeId === "ship_reactor_output" || act.recipeId === "ship_reactor_efficiency") {
		state.powerNetwork.reactor.offlineReason = "upgrading";
		state.powerNetwork.reactor.offlineActivityId = act.id;
	}
}
function cancelScheduledActivity(state, activityId, nowReal = Date.now()) {
	const act = state.activities.find((a) => a.id === activityId);
	if (!act) return {
		ok: false,
		message: "Activity not found."
	};
	if (act.status !== "scheduled") return {
		ok: false,
		message: "Only scheduled activities can be cancelled with full reservation return."
	};
	releaseReservation(state, act);
	act.status = "cancelled";
	emitEvent(state, {
		severity: "routine",
		category: "construction",
		title: `Cancelled Scheduled Activity: ${act.title}`,
		detail: "Reserved materials returned to available storage.",
		realTimeMs: nowReal
	});
	return {
		ok: true,
		message: `Cancelled ${act.title} and returned reserved materials.`
	};
}
function completeActivityEffect(state, act, nowReal) {
	const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
	const poi = act.facilityPoiId ? node?.system?.pois.find((p) => p.id === act.facilityPoiId) : void 0;
	switch (act.recipeId) {
		case "ship_reactor_repair":
			state.powerNetwork.reactor.damagePct = 0;
			if (state.powerNetwork.reactor.offlineReason === "critical_damage") state.powerNetwork.reactor.offlineReason = "none";
			break;
		case "ship_reactor_output":
			state.powerNetwork.reactor.outputLevel += 1;
			if (state.powerNetwork.reactor.offlineActivityId === act.id) {
				state.powerNetwork.reactor.offlineReason = "none";
				state.powerNetwork.reactor.offlineActivityId = null;
			}
			break;
		case "ship_reactor_efficiency":
			state.powerNetwork.reactor.efficiencyLevel += 1;
			if (state.powerNetwork.reactor.offlineActivityId === act.id) {
				state.powerNetwork.reactor.offlineReason = "none";
				state.powerNetwork.reactor.offlineActivityId = null;
			}
			break;
		case "ship_distributor_up":
			state.powerNetwork.distributor.deliveryLevel += 1;
			break;
		case "ship_reserve_up":
			state.powerNetwork.reserve.capacityLevel += 1;
			state.powerNetwork.reserve.current = getReserveCapacityMwSec(state.powerNetwork);
			break;
		case "ship_warp_range_up":
			state.ship.warpRangeLevel = (state.ship.warpRangeLevel ?? 1) + 1;
			state.ship.capacitorLevel += 1;
			break;
		case "ship_scanner_array_up":
			state.ship.scannerLevel += 1;
			state.ship.scannerPowerLevel = (state.ship.scannerPowerLevel ?? 1) + 1;
			break;
		case "ship_cargo_mod_up":
			state.ship.cargoLevel += 1;
			break;
		case "outpost_cargo_module":
			if (poi?.hub) {
				poi.hub.outpostCargoModules = (poi.hub.outpostCargoModules ?? 0) + 1;
				poi.hub.outpostLevel = Math.max(1, poi.hub.outpostLevel + 1);
			}
			break;
		case "outpost_process_ore":
			if (poi?.hub) addGoodToLocation(state, {
				kind: "outpost",
				depth: state.sector.depth,
				nodeId: act.facilityNodeId,
				poiId: poi.id
			}, "ferronium", 1);
			break;
		case "research_telemetry_pack": state.data += 24;
	}
	emitEvent(state, {
		severity: "important",
		category: act.kind === "research" ? "research" : act.kind === "upgrade" || act.kind === "repair" ? "ship" : "construction",
		title: `Completed: ${act.title}`,
		detail: `Finished at ${act.facilityLabel}.`,
		realTimeMs: nowReal,
		urgency: 45
	});
}
function isFacilityAvailableForActivity(state, act) {
	if (state.sector.depth !== act.facilityDepth) return {
		ok: false,
		reason: `Ship is in another sector (expected Sector ${act.facilityDepth}).`
	};
	if (act.locationKind === "ship" && state.currentNodeId !== act.facilityNodeId) return {
		ok: false,
		reason: `Flagship is not docked in target system (${act.facilityLabel}).`
	};
	const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
	if (!node?.system) return {
		ok: false,
		reason: "Target system unavailable."
	};
	const poi = act.facilityPoiId ? node.system.pois.find((p) => p.id === act.facilityPoiId) : void 0;
	if (!poi) return {
		ok: false,
		reason: "Target facility no longer present."
	};
	const caps = act.locationKind === "outpost" ? getOutpostCapabilities(poi) : getStationCapabilities(poi);
	for (const reqCap of act.requiredCapabilities) if (!caps.includes(reqCap)) return {
		ok: false,
		reason: `Facility lacks ${CAPABILITY_LABELS[reqCap]}.`
	};
	return { ok: true };
}
function advanceActivities(state, prevSimTimeMs, newSimTimeMs, options) {
	const completed = [];
	const cancelled = [];
	const simDelta = Math.max(0, newSimTimeMs - prevSimTimeMs);
	for (const act of state.activities) {
		if (act.status === "scheduled" && newSimTimeMs >= act.scheduledStartSimMs) {
			if (options.isOfflineCatchup && state.calendar.offlineScheduledBehavior === "wait") {
				act.offlineTriggerNote = "Scheduled start arrived while offline; waiting for captain confirmation.";
				continue;
			}
			const fac = isFacilityAvailableForActivity(state, act);
			if (!fac.ok) {
				releaseReservation(state, act);
				act.status = "cancelled";
				act.offlineTriggerNote = fac.reason;
				cancelled.push(act);
				emitEvent(state, {
					severity: "important",
					category: "construction",
					title: `Scheduled Activity Auto-Cancelled: ${act.title}`,
					detail: `${fac.reason} Reserved materials were returned.`,
					realTimeMs: options.realNow,
					urgency: 60
				});
				continue;
			}
			if (state.credits < act.creditsCost || act.dataCost && state.data < act.dataCost) {
				releaseReservation(state, act);
				act.status = "cancelled";
				act.offlineTriggerNote = "Insufficient Credits or Data at scheduled start.";
				cancelled.push(act);
				emitEvent(state, {
					severity: "important",
					category: "economy",
					title: `Scheduled Activity Cancelled (Funds): ${act.title}`,
					detail: "Insufficient Credits/Data when scheduled start arrived. Reserved materials returned.",
					realTimeMs: options.realNow,
					urgency: 55
				});
				continue;
			}
			if (!consumeReservedAtStart(state, act)) {
				releaseReservation(state, act);
				act.status = "cancelled";
				cancelled.push(act);
				continue;
			}
			state.credits -= act.creditsCost;
			if (act.dataCost) state.data = Math.max(0, state.data - act.dataCost);
			act.status = "active";
			act.startedSimMs = act.scheduledStartSimMs;
			applyOnActivityStartEffects(state, act);
			const postStartSim = Math.max(0, newSimTimeMs - act.scheduledStartSimMs);
			act.progressSimMs = Math.min(act.durationSimMs, postStartSim);
			emitEvent(state, {
				severity: "routine",
				category: "construction",
				title: `Scheduled Start Executed: ${act.title}`,
				detail: `Consumed reserved materials & billed ${act.creditsCost} CR.`,
				realTimeMs: options.realNow
			});
		} else if (act.status === "active") act.progressSimMs = Math.min(act.durationSimMs, act.progressSimMs + simDelta);
		if (act.status === "active" && act.progressSimMs >= act.durationSimMs) {
			act.status = "completed";
			act.completedSimMs = newSimTimeMs;
			completeActivityEffect(state, act, options.realNow);
			completed.push(act);
		}
	}
	return {
		completed,
		cancelled
	};
}
// src/scripts/engine.ts
function isNodeBusy(state, nodeId) {
	return state.missions.find((m) => m.scope === "sector" && m.nodeId === nodeId);
}
function isPoiBusy(state, nodeId, poiId) {
	return state.missions.find((m) => m.scope === "system" && m.nodeId === nodeId && m.poiId === poiId);
}
function isCrewBusy(state, crewId) {
	return state.missions.find((m) => m.crewId === crewId);
}
function activeProbeCount(state) {
	return state.missions.filter((m) => m.kind === "probe").length;
}
function addFeed(state, text, time) {
	state.feed.unshift({
		time,
		text
	});
	if (state.feed.length > 35) state.feed.length = 35;
}
function addDiscovery(state, title, detail, time) {
	state.discoveries.unshift({
		id: `disc-${hashSeed(`${title}-${time}-${state.discoveries.length}`)}`,
		title,
		detail,
		sectorName: state.sector.name,
		depth: state.sector.depth,
		timestamp: time
	});
	if (state.discoveries.length > 50) state.discoveries.length = 50;
}
function shiftReputation(state, faction, delta) {
	const next = Math.max(-100, Math.min(100, (state.reputation[faction] || 0) + Math.round(delta)));
	state.reputation[faction] = next;
}
function getFreeShipCargoQty(state, goodId) {
	const held = Math.floor(state.cargo[goodId] || 0);
	const res = Math.floor(state.shipReservedCargo?.[goodId] || 0);
	return Math.max(0, held - res);
}
function consumeShipCargo(state, goodId, qty) {
	if (getFreeShipCargoQty(state, goodId) < qty) return false;
	state.cargo[goodId] = Math.max(0, (state.cargo[goodId] || 0) - qty);
	if (state.cargo[goodId] === 0 && !(state.shipReservedCargo?.[goodId] || 0)) delete state.cargo[goodId];
	return true;
}
function addCargoToHold(state, goodId, qty) {
	const def = getGoodDef(goodId);
	const freeWeight = Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state));
	const fit = Math.min(qty, Math.floor(freeWeight / def.weight));
	if (fit <= 0) return 0;
	state.cargo[goodId] = (state.cargo[goodId] || 0) + fit;
	return fit;
}
function jettisonCargoItem(state, goodId, qty = 1, now = Date.now()) {
	const free = getFreeShipCargoQty(state, goodId);
	if (free <= 0) return (state.shipReservedCargo?.[goodId] || 0) > 0 ? {
		toast: `Reserved ${getGoodDef(goodId).name} cannot be jettisoned while committed to a scheduled activity.`,
		sound: "warn"
	} : {};
	const drop = Math.min(free, qty);
	consumeShipCargo(state, goodId, drop);
	const def = getGoodDef(goodId);
	addFeed(state, `Jettisoned ${drop}x ${def.name} from Cargo Hold.`, now);
	return {
		toast: `Jettisoned ${drop}x ${def.name}.`,
		sound: "click"
	};
}
function grantCrewXp(crew, amount) {
	const moraleMult = crew.morale >= 80 ? 1.2 : 1;
	crew.xp += Math.round(amount * moraleMult);
	let leveled = false;
	while (crew.xp >= crew.xpNext) {
		crew.xp -= crew.xpNext;
		crew.level += 1;
		crew.xpNext = Math.round(crew.xpNext * 1.45);
		crew.hp = Math.min(100, crew.hp + 15);
		leveled = true;
	}
	return leveled;
}
function completeSectorMission(state, mission, now) {
	const node = state.sector.nodes.find((n) => n.id === mission.nodeId);
	if (!node) return {};
	const crew = mission.crewId ? state.crew.find((c) => c.id === mission.crewId) : void 0;
	const skills = getShipSkillPools(state);
	const traits = aggregateShipTraitEffects(state.crew);
	const isFirstChart = !node.charted;
	let roleDataMult = (1 + skills.medical * .03) * traits.dataMult;
	if (crew) {
		const lvMult = 1 + (crew.level - 1) * .14;
		if (crew.role === "Medic") roleDataMult += .32 * lvMult;
	} else roleDataMult += (state.ship.scannerLevel - 1) * .22;
	const dataGain = isFirstChart ? Math.max(4, Math.round((5 + node.riskTier * 4 + state.sector.depth * 2) * roleDataMult * 1.35)) : 0;
	let dmGain = 0;
	if (isFirstChart && node.dmDeposit > 0) {
		dmGain = node.dmDeposit;
		node.dmDeposit = 0;
		state.darkMatter += dmGain;
		state.lifetimeDarkMatter += dmGain;
	}
	if (dataGain > 0) state.data += dataGain;
	node.revealed = true;
	node.charted = true;
	node.scansCount += 1;
	if (isFirstChart) {
		shiftReputation(state, "guild", 2);
		ensureResearchReport(state, {
			kind: "system_chart",
			node,
			title: `System Chart: ${node.name}`,
			subjectName: node.name
		});
	}
	let levelUpText = "";
	if (crew) {
		if (grantCrewXp(crew, Math.round(14 + node.riskTier * 8 + state.sector.depth * 3))) levelUpText = ` · ${crew.name} reached Lv.${crew.level}!`;
	}
	const dmText = dmGain > 0 ? `, +${dmGain} Dark Matter` : "";
	const anomalyText = node.anomaly && !node.anomaly.resolved ? " · Anomaly detected!" : "";
	const dataLabel = dataGain > 0 ? `+${dataGain} Data` : "already charted · +0 Data";
	const summary = `${mission.kind === "crew" && crew ? crew.name : "Recon Probe"} ${isFirstChart ? "charted" : "re-visited"} ${node.name} (${dataLabel}${dmText})${levelUpText}${anomalyText}`;
	addFeed(state, summary, now);
	if (isFirstChart) addDiscovery(state, `Charted ${node.name}`, `${node.biome} · Multiplier x${node.rewardMult}`, now);
	return {
		toast: summary,
		burstColor: node.color,
		sound: "success",
		floatText: `${dataGain > 0 ? `+${dataGain} Data` : "No New Data"}${dmGain > 0 ? ` · +${dmGain} DM` : ""}`
	};
}
function completeSystemMission(state, mission, now) {
	const node = state.sector.nodes.find((n) => n.id === mission.nodeId);
	const poi = node?.system?.pois.find((p) => p.id === mission.poiId);
	if (!node || !poi) return {};
	const crew = mission.crewId ? state.crew.find((c) => c.id === mission.crewId) : void 0;
	const stationMult = getSystemStationBonus(node);
	const skills = getShipSkillPools(state);
	const traits = aggregateShipTraitEffects(state.crew);
	let roleDataMult = (1 + skills.medical * .03) * traits.dataMult;
	if (crew) {
		const lvMult = 1 + (crew.level - 1) * .14;
		if (crew.role === "Medic") roleDataMult += .32 * lvMult;
	} else roleDataMult += (state.ship.scannerLevel - 1) * .2;
	const dataGain = (mission.kind === "probe" ? !poi.probeSurveyed : poi.lastHarvestedAt === 0) ? Math.max(2, Math.round(poi.dataBonus * stationMult * roleDataMult)) : 0;
	let dmGain = 0;
	if (poi.dmBonus > 0 && (!poi.persistent || poi.lastHarvestedAt === 0)) {
		dmGain = poi.dmBonus;
		state.darkMatter += dmGain;
		state.lifetimeDarkMatter += dmGain;
	}
	if (dataGain > 0) state.data += dataGain;
	poi.lastHarvestedAt = now;
	revealPoiDepositsOnSurvey(poi, mission.kind === "probe" ? "probe" : "surface");
	if (mission.kind === "probe") {
		poi.probeSurveyed = true;
		poi.probeSurveyCount = (poi.probeSurveyCount ?? 0) + 1;
		const profile = getPlanetaryProfile(state.sector.seed, node, poi);
		ensureResearchReport(state, {
			kind: "probe_recon",
			node,
			poi,
			title: profile ? `${profile.feature.name}: ${poi.name}` : `Probe Recon: ${poi.name}`,
			subjectName: poi.name
		});
	} else ensureResearchReport(state, {
		kind: "surface_survey",
		node,
		poi,
		title: `Survey Report: ${poi.name}`,
		subjectName: poi.name
	});
	let cargoMsg = "";
	if (poi.kind === "asteroids" || poi.kind === "deposit") {
		const dep = findPoiDepositForResource(poi, state.ship.miningLevel >= 3 ? "rarium" : state.ship.miningLevel >= 2 ? "sparklight" : "stardust_ore") || poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
		if (dep && !dep.depleted && dep.remainingQuantity > 0) {
			const def = getGoodDef(dep.resourceId);
			const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
			const want = Math.min(poi.kind === "asteroids" ? 2 : 1, maxFit);
			if (want > 0) {
				const res = consumeDepositUnits(dep, want);
				const added = addCargoToHold(state, dep.resourceId, res.drawn);
				if (added > 0) cargoMsg = `, +${added}x ${def.name}`;
			}
		}
	}
	if (!poi.persistent && poi.kind !== "encounter") {
		if (!Boolean(poi.deposits?.some((d) => !d.depleted && d.remainingQuantity > 0)) || poi.kind === "deposit") poi.consumed = true;
	}
	if (crew) grantCrewXp(crew, 10 + state.sector.depth * 2);
	const dataLabel = dataGain > 0 ? `+${dataGain} Data` : "already surveyed · +0 Data";
	const summary = `${mission.kind === "crew" && crew ? crew.name : "Probe"} surveyed ${poi.name} (${dataLabel}${cargoMsg}${dmGain > 0 ? `, +${dmGain} DM` : ""})`;
	addFeed(state, summary, now);
	if (!poi.persistent && poi.kind === "encounter") {
		state.activeCardRun = createCardSession(state, "encounter", node.id, poi.id, `Contact: ${poi.name}`, now);
		return {
			toast: `Probe reached ${poi.name}! Rolling Encounter Cards ready.`,
			burstColor: poi.color,
			sound: "scan",
			popup: { type: "cards" }
		};
	}
	return {
		toast: summary,
		burstColor: poi.color,
		sound: "success",
		floatText: `${dataGain > 0 ? `+${dataGain} Data` : "No New Data"}${cargoMsg}`
	};
}
function resolveFleetCycle(state, vessel, now) {
	const rng = mulberry32(hashSeed(`fleet-${vessel.id}-${vessel.toNodeId}-${now}`));
	const cmd = vessel.commanderId ? state.crew.find((c) => c.id === vessel.commanderId) : void 0;
	const cmdScope = cmd ? [cmd] : [];
	const traits = aggregateCrewTraitEffects(cmdScope);
	if (!vessel.cargo) vessel.cargo = {};
	if (!vessel.cargoReserved) vessel.cargoReserved = {};
	const revealedNodes = state.sector.nodes.filter((n) => n.revealed);
	const targetCandidates = revealedNodes.filter((n) => n.id !== vessel.toNodeId);
	const nextNode = targetCandidates.length > 0 ? targetCandidates[Math.floor(rng() * targetCandidates.length)] : state.sector.nodes[0];
	vessel.fromNodeId = vessel.toNodeId;
	vessel.toNodeId = nextNode.id;
	vessel.cycleStart = now;
	vessel.cycleEnd = now + INITIAL_PRICES.fleet.orderCycleSec * 1e3;
	if (vessel.order === "trade") {
		const cargoEntries = Object.entries(vessel.cargo).filter(([id, qty]) => isValidPhysicalGoodId(id) && Math.floor((qty || 0) - (vessel.cargoReserved?.[id] || 0)) >= 1).map(([id, qty]) => ({
			goodId: id,
			available: Math.floor((qty || 0) - (vessel.cargoReserved?.[id] || 0))
		}));
		if (cargoEntries.length === 0) {
			vessel.lastReport = `Trade run to ${nextNode.name}: hold empty — load cargo via Logistics (0 CR).`;
			addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
			return {
				toast: `${vessel.name}: no cargo aboard to sell (0 CR)`,
				sound: "click"
			};
		}
		const orderedNodes = [nextNode, ...revealedNodes.filter((n) => n.id !== nextNode.id)];
		const fleetTradePool = cmd ? cmd.level * 2 : 0;
		let sawBrokeBuyer = false;
		let sawFullBuyer = false;
		let sawEmbargo = false;
		for (const nodeCandidate of orderedNodes) {
			const pois = nodeCandidate.system?.pois || [];
			for (const poi of pois) {
				const market = poi.station?.market || poi.hub?.market;
				if (!market) continue;
				if (poi.hub && !poi.commercialFacilityDiscovered) continue;
				const faction = getPoiFaction(poi);
				if ((state.reputation[faction] || 0) <= -40) {
					sawEmbargo = true;
					continue;
				}
				const reserve = Math.floor(market.creditReserve ?? 0);
				if (reserve <= 0) {
					sawBrokeBuyer = true;
					continue;
				}
				const cap = market.maxStockUnits ?? 18 + state.sector.depth * 2;
				const rankedGoods = [...cargoEntries].sort((a, b) => {
					const aNeed = market.consumes.includes(a.goodId) ? 1 : 0;
					return (market.consumes.includes(b.goodId) ? 1 : 0) - aNeed;
				});
				for (const entry of rankedGoods) {
					const curStock = market.stock[entry.goodId] ?? 0;
					const freeRoom = Math.floor(cap - curStock);
					if (freeRoom < 1) {
						sawFullBuyer = true;
						continue;
					}
					let tryQty = Math.min(entry.available, freeRoom);
					while (tryQty >= 1) {
						const order = quoteTrade(entry.goodId, poi, "sell", state, fleetTradePool, tryQty, cmdScope);
						if (order.total > 0 && order.total <= reserve) {
							const remainingHold = Math.max(0, Math.floor((vessel.cargo[entry.goodId] || 0) - tryQty));
							if (remainingHold > 0) vessel.cargo[entry.goodId] = remainingHold;
							else delete vessel.cargo[entry.goodId];
							market.stock[entry.goodId] = Number((curStock + tryQty).toFixed(2));
							market.creditReserve = Math.max(0, Math.round(reserve - order.total));
							state.credits += order.total;
							state.lifetimeCredits += order.total;
							vessel.totalCredits += order.total;
							shiftReputation(state, faction, 1);
							const def = getGoodDef(entry.goodId);
							vessel.lastReport = `Sold ${tryQty}x ${def.name} from hold to ${poi.name} market: +${order.total} CR paid from station reserve.`;
							if (cmd) grantCrewXp(cmd, 8);
							addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
							return {
								toast: `${vessel.name}: sold ${tryQty}x ${def.name} (+${formatNum(order.total)} CR)`,
								sound: "click"
							};
						}
						if (order.total > reserve) sawBrokeBuyer = true;
						tryQty -= 1;
					}
				}
			}
		}
		const reason = sawBrokeBuyer ? "buyers lack credit reserve liquidity" : sawFullBuyer ? "destination markets are at stock capacity" : sawEmbargo ? "faction embargo blocks market access" : "no eligible buyer market found";
		vessel.lastReport = `Trade run to ${nextNode.name}: no sale executed (${reason}, 0 CR).`;
		addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
		return {
			toast: `${vessel.name}: no sale (${reason})`,
			sound: "click"
		};
	}
	if (vessel.order === "bounty") {
		const contractIdx = state.contracts.findIndex((c) => c.kind === "bounty_hunt" && c.status === "active" && c.creditReward > 0);
		if (contractIdx < 0) {
			vessel.lastReport = `Patrol near ${nextNode.name}: no funded bounty contract active (0 CR).`;
			addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
			return {
				toast: `${vessel.name}: no funded bounty contract active (0 CR)`,
				sound: "click"
			};
		}
		const contract = state.contracts[contractIdx];
		const buyerMarket = state.sector.nodes.flatMap((n) => n.system?.pois || []).map((p) => ({
			poi: p,
			market: p.station?.market
		})).find((entry) => Boolean(entry.market && Math.floor(entry.market.creditReserve ?? 0) > 0));
		if (!buyerMarket?.market) {
			vessel.lastReport = `Bounty ${contract.title}: issuing station lacks reserve liquidity (0 CR).`;
			addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
			return {
				toast: `${vessel.name}: issuing station lacks liquidity (0 CR)`,
				sound: "warn"
			};
		}
		const reserve = Math.floor(buyerMarket.market.creditReserve ?? 0);
		const cr = Math.min(contract.creditReward, reserve);
		buyerMarket.market.creditReserve = Math.max(0, reserve - cr);
		state.contracts.splice(contractIdx, 1);
		state.credits += cr;
		state.lifetimeCredits += cr;
		vessel.totalCredits += cr;
		shiftReputation(state, "syndicate", 2);
		shiftReputation(state, "league", 1);
		const wear = Math.max(2, Math.round((6 - (cmd?.role === "Engineer" ? 2 : 0)) * (1 - traits.hazardReducePct / 200)));
		vessel.hullHp = Math.max(15, vessel.hullHp - wear);
		if (vessel.hullHp <= 20) {
			vessel.active = false;
			vessel.lastReport = `Completed ${contract.title} (+${cr} CR from ${buyerMarket.poi.name}) — docked at low hull (${vessel.hullHp} HP)!`;
		} else vessel.lastReport = `Completed ${contract.title} near ${nextNode.name}: +${cr} CR paid by ${buyerMarket.poi.name}.`;
		if (cmd) grantCrewXp(cmd, 12);
		addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
		return {
			toast: `${vessel.name} settled bounty (+${formatNum(cr)} CR)`,
			sound: "success"
		};
	}
	vessel.active = false;
	vessel.lastReport = "Automatic exploration is disabled.";
	return {
		toast: vessel.lastReport,
		sound: "click"
	};
}
function rejectUnlessLocalPoiApproach(state, nodeId, poiId, actionLabel) {
	if (state.shipTravel) return {
		toast: `Flagship is in warp transit — wait until arrival to ${actionLabel}.`,
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp your Flagship to ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} first to ${actionLabel}.`,
		sound: "warn"
	};
	if (isDockedAt(state, nodeId)) return {
		toast: `Undock from station before maneuvering to ${actionLabel}.`,
		sound: "warn"
	};
	if (state.localFlight) return {
		toast: `Wait for current local approach to complete before trying to ${actionLabel}.`,
		sound: "warn"
	};
	if (!isWithinApproachRange(state, nodeId, poiId)) {
		const poi = state.sector.nodes.find((n) => n.id === nodeId)?.system?.pois.find((p) => p.id === poiId && !p.consumed);
		return {
			toast: poi ? `Fly within approach range of ${poi.name} first to ${actionLabel}.` : "Target object is out of approach range.",
			sound: "warn"
		};
	}
	return null;
}
function rejectUnlessDockedAtStation(state, nodeId, poiId, serviceLabel) {
	if (state.shipTravel) return {
		toast: `Flagship is in warp transit — wait until arrival and dock to ${serviceLabel}.`,
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp to ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} and dock to ${serviceLabel}.`,
		sound: "warn"
	};
	if (state.localFlight) return {
		toast: `Wait for local flight to arrive and dock first to ${serviceLabel}.`,
		sound: "warn"
	};
	if (!isDockedAt(state, nodeId, poiId)) {
		const poi = state.sector.nodes.find((n) => n.id === nodeId)?.system?.pois.find((p) => p.id === poiId && !p.consumed);
		return {
			toast: poi ? `Dock at ${poi.name} first to ${serviceLabel}.` : `Dock at station first to ${serviceLabel}.`,
			sound: "warn"
		};
	}
	return null;
}
function refreshOrbitalApproach(state) {
	const flight = state.localFlight;
	if (!flight?.targetPoiId) return;
	const node = state.sector.nodes.find((n) => n.id === flight.nodeId);
	if (!node) return;
	const eta = state.calendar.simTimeMs + realMsToStarwardMs(Math.max(0, flight.durationMs - flight.elapsedMs), 1);
	const target = getOrbitalPoi(node, flight.targetPoiId, eta);
	if (!target) return;
	const point = getPoiApproachPoint(target, flight.fromX, flight.fromY);
	flight.toX = point.x;
	flight.toY = point.y;
	flight.headingDeg = Math.atan2(point.y - flight.fromY, point.x - flight.fromX) * 180 / Math.PI;
}
function completeLocalArrival(state, now) {
	const flight = state.localFlight;
	if (!flight) return null;
	state.localFlight = null;
	state.localPosition = {
		nodeId: flight.nodeId,
		x: flight.toX,
		y: flight.toY,
		headingDeg: flight.headingDeg
	};
	if (!flight.targetPoiId) {
		state.currentPoiId = null;
		const label = flight.destinationLabel || `(${Math.round(flight.toX)}, ${Math.round(flight.toY)})`;
		const msg = `Arrived at local coordinates ${label}.`;
		addFeed(state, msg, now);
		return {
			toast: msg,
			sound: "success",
			burstColor: "#64f4df",
			floatText: `ARRIVED · ${label}`
		};
	}
	const targetPoi = state.sector.nodes.find((n) => n.id === flight.nodeId)?.system?.pois.find((p) => p.id === flight.targetPoiId && !p.consumed);
	if (!targetPoi) {
		state.currentPoiId = null;
		return null;
	}
	state.currentPoiId = targetPoi.id;
	const msg = `Entered approach range of ${targetPoi.name}.`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: targetPoi.color,
		floatText: `APPROACH · ${targetPoi.name.toUpperCase()}`
	};
}
function completeFlagshipArrival(state, now) {
	const travel = state.shipTravel;
	if (!travel) return null;
	const target = state.sector.nodes.find((n) => n.id === travel.toNodeId);
	const distLy = calculateDistanceLy(travel.fromX, travel.fromY, travel.toX, travel.toY);
	state.shipTravel = null;
	if (!target) return null;
	const wasEntered = Boolean(target.entered && target.system.stars.length > 0);
	ensureNodeSystem(target, state.sector.depth, state.sector.seed);
	state.currentNodeId = target.id;
	state.currentPoiId = null;
	state.dockedStation = null;
	state.localFlight = null;
	state.localPosition = {
		nodeId: target.id,
		x: 502,
		y: 232,
		headingDeg: -22
	};
	const msg = wasEntered ? `Arrived at ${target.name} (${distLy} LY · ${target.system.classification}).` : `First arrival at ${target.name} (${distLy} LY): ${target.system.classification} mapped!`;
	addFeed(state, msg, now);
	emitEvent(state, {
		severity: "routine",
		category: "exploration",
		title: `Arrived at ${target.name}`,
		detail: `Completed ${distLy} LY flight (${target.system.classification}).`,
		realTimeMs: now
	});
	return {
		toast: msg,
		sound: "success",
		burstColor: target.color,
		floatText: `ARRIVED · ${target.name.toUpperCase()}`
	};
}
function advanceSimulation(state, now = Date.now()) {
	const outcomes = [];
	const elapsedSec = Math.max(0, Math.min(28800, (now - state.lastTick) / 1e3));
	state.lastTick = now;
	const prevCritCount = getUnacknowledgedCriticalEvents(state).length;
	if (elapsedSec > 0) {
		const skills = getShipSkillPools(state);
		if (state.ship.hullHp < state.ship.hullMax) {
			const engHeal = (.12 + Math.max(0, skills.engineering - 2) * .08) * elapsedSec;
			state.ship.hullHp = Math.min(state.ship.hullMax, state.ship.hullHp + engHeal);
		}
		const capRate = INITIAL_PRICES.warpChargePerSecBase + (state.ship.capacitorLevel - 1) * INITIAL_PRICES.warpChargePerCapLevel;
		state.warpCharge = Math.min(100, state.warpCharge + capRate * elapsedSec);
		if (state.calendar && state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent) {
			if (state.shipTravel) {
				const flightRate = Math.min(4, state.calendar.speed);
				state.shipTravel.elapsedMs = Math.min(state.shipTravel.durationMs, state.shipTravel.elapsedMs + elapsedSec * 1e3 * flightRate);
				if (state.shipTravel.elapsedMs >= state.shipTravel.durationMs) {
					const arrivalOutcome = completeFlagshipArrival(state, now);
					if (arrivalOutcome) outcomes.push(arrivalOutcome);
				}
			}
			if (state.localFlight && !state.shipTravel) {
				refreshOrbitalApproach(state);
				const localRate = Math.min(3, Math.max(1, state.calendar.speed));
				state.localFlight.elapsedMs = Math.min(state.localFlight.durationMs, state.localFlight.elapsedMs + elapsedSec * 1e3 * localRate);
				const t = Math.max(0, Math.min(1, state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)));
				state.localPosition = {
					nodeId: state.localFlight.nodeId,
					x: state.localFlight.fromX + (state.localFlight.toX - state.localFlight.fromX) * t,
					y: state.localFlight.fromY + (state.localFlight.toY - state.localFlight.fromY) * t,
					headingDeg: state.localFlight.headingDeg
				};
				if (state.localFlight.elapsedMs >= state.localFlight.durationMs) {
					const localArrival = completeLocalArrival(state, now);
					if (localArrival) outcomes.push(localArrival);
				}
			}
			const simDeltaMs = realMsToStarwardMs(elapsedSec * 1e3, state.calendar.speed);
			if (simDeltaMs > 0) {
				const prevSim = state.calendar.simTimeMs;
				state.calendar.simTimeMs += simDeltaMs;
				advanceNpcSurveys(state, prevSim, state.calendar.simTimeMs);
				advanceFactionTraffic(state, prevSim, state.calendar.simTimeMs);
				tickSectorMarkets(state, starwardMsToRealSecAt1x(simDeltaMs), now);
				const indRes = advanceSectorIndustry(state, simDeltaMs, state.calendar.simTimeMs);
				state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
				if (indRes.completedJobs > 0) {
					const doneMsg = `Facility production finished (${indRes.completedJobs} cycle${indRes.completedJobs > 1 ? "s" : ""}).`;
					addFeed(state, doneMsg, now);
					outcomes.push({
						toast: doneMsg,
						sound: "success",
						burstColor: "#64f4df"
					});
				}
				const actRes = advanceActivities(state, prevSim, state.calendar.simTimeMs, {
					isOfflineCatchup: false,
					realNow: now
				});
				for (const done of actRes.completed) outcomes.push({
					toast: `Completed: ${done.title}`,
					sound: "success",
					burstColor: "#64f4df"
				});
				for (const canc of actRes.cancelled) outcomes.push({
					toast: `Cancelled ${canc.title}: ${canc.offlineTriggerNote || "facility unavailable"}.`,
					sound: "warn"
				});
			}
		}
	}
	if (getUnacknowledgedCriticalEvents(state).length > prevCritCount) outcomes.push({
		toast: "CRITICAL ALERT: Simulation auto-paused for emergency review.",
		sound: "warn",
		popup: { type: "criticalAlerts" }
	});
	const payrollMs = INITIAL_PRICES.payrollIntervalSec * 1e3;
	if (now - state.lastPayrollAt >= payrollMs) {
		const cycles = Math.min(4, Math.floor((now - state.lastPayrollAt) / payrollMs));
		state.lastPayrollAt = now - (now - state.lastPayrollAt) % payrollMs;
		const wagePerCycle = totalPayrollCost(state);
		if (wagePerCycle > 0) {
			const totalDue = wagePerCycle * cycles;
			if (state.credits >= totalDue) {
				state.credits -= totalDue;
				for (const c of state.crew) c.morale = Math.min(95, c.morale + 2);
				addFeed(state, `Payroll settled: -${formatNum(totalDue)} CR for ${state.crew.length - 1} hired personnel.`, now);
			} else {
				state.credits = 0;
				for (const c of state.crew) if (c.rank !== "Captain") c.morale = Math.max(20, c.morale - 10);
				const warn = `Payroll shortfall (${formatNum(totalDue)} CR due)! Crew Morale dropped — earn Credits trading or mining.`;
				addFeed(state, warn, now);
				outcomes.push({
					toast: warn,
					sound: "warn"
				});
			}
		}
	}
	for (const vessel of state.fleet) if (vessel.active && now >= vessel.cycleEnd) {
		const out = resolveFleetCycle(state, vessel, now);
		if (out) outcomes.push(out);
	}
	const remainingMissions = [];
	for (const m of state.missions) if (now >= m.endTime) outcomes.push(m.scope === "system" ? completeSystemMission(state, m, now) : completeSectorMission(state, m, now));
	else remainingMissions.push(m);
	state.missions = remainingMissions;
	const remainingContracts = [];
	let finishedContract = false;
	for (const c of state.contracts) if (c.status === "active" && c.endTime && now >= c.endTime) {
		finishedContract = true;
		let paidCr = 0;
		if (c.kind === "deliver_good" && c.creditReward > 0) {
			const buyerStation = (state.dockedStation ? state.sector.nodes.find((n) => n.id === state.dockedStation.nodeId)?.system?.pois.find((p) => p.id === state.dockedStation.poiId)?.station : void 0) || state.sector.nodes.flatMap((n) => n.system?.pois || []).map((p) => p.station).find((st) => Boolean(st && (st.market.creditReserve ?? 0) > 0));
			if (buyerStation?.market) {
				const reserve = Math.floor(buyerStation.market.creditReserve ?? 0);
				paidCr = Math.min(c.creditReward, reserve);
				buyerStation.market.creditReserve = reserve - paidCr;
			}
			if (paidCr > 0) {
				state.credits += paidCr;
				state.lifetimeCredits += paidCr;
			}
		}
		if (c.factionId && c.repReward) shiftReputation(state, c.factionId, c.repReward);
		const rewardParts = [paidCr > 0 ? `+${formatNum(paidCr)} CR` : "", c.repReward ? `+${c.repReward} ${FACTIONS_CATALOG[c.factionId]?.shortName || ""} Rep` : ""].filter(Boolean);
		const msg = `Contract Completed (${c.title}): ${rewardParts.join(", ")}`;
		addFeed(state, msg, now);
		outcomes.push({
			toast: msg,
			sound: "success",
			burstColor: "#64f4df",
			floatText: rewardParts.slice(0, 2).join(" · ")
		});
	} else remainingContracts.push(c);
	state.contracts = remainingContracts;
	if (finishedContract && state.contracts.filter((c) => c.status === "available").length === 0) state.contracts.push(...generateFactionContracts(state.sector.depth, hashSeed(`${state.sector.seed}-${now}`)));
	return outcomes;
}
function applyOfflineProgress(state, lastActiveRealMs, now = Date.now()) {
	const rawElapsedMs = Math.max(0, now - lastActiveRealMs);
	const { cappedRealMs } = clampOfflineRealMs(rawElapsedMs);
	const elapsedRealSec = Math.floor(rawElapsedMs / 1e3);
	const cappedRealSec = Math.floor(cappedRealMs / 1e3);
	state.lastTick = now;
	if (cappedRealSec < 15 || !state.calendar || state.calendar.speed === 0 || state.calendar.pausedByCriticalEvent) return null;
	const totalSimMs = realSecToStarwardMsAt1x(cappedRealSec);
	const dataBefore = state.data;
	state.warpCharge = 100;
	if (state.shipTravel) {
		state.shipTravel.elapsedMs = Math.min(state.shipTravel.durationMs, state.shipTravel.elapsedMs + cappedRealSec * 1e3);
		if (state.shipTravel.elapsedMs >= state.shipTravel.durationMs) completeFlagshipArrival(state, now);
	}
	if (state.localFlight && !state.shipTravel) {
		refreshOrbitalApproach(state);
		state.localFlight.elapsedMs = Math.min(state.localFlight.durationMs, state.localFlight.elapsedMs + cappedRealSec * 1e3);
		if (state.localFlight.elapsedMs >= state.localFlight.durationMs) completeLocalArrival(state, now);
	}
	const steps = Math.max(1, Math.min(24, Math.ceil(cappedRealSec / 3600)));
	const chunkSimMs = totalSimMs / steps;
	const completedActivities = [];
	const cancelledScheduled = [];
	for (let i = 0; i < steps; i++) {
		if (state.calendar.pausedByCriticalEvent) break;
		const prevSim = state.calendar.simTimeMs;
		state.calendar.simTimeMs += chunkSimMs;
		advanceNpcSurveys(state, prevSim, state.calendar.simTimeMs);
		advanceFactionTraffic(state, prevSim, state.calendar.simTimeMs);
		tickSectorMarkets(state, starwardMsToRealSecAt1x(chunkSimMs), now);
		advanceSectorIndustry(state, chunkSimMs, state.calendar.simTimeMs);
		state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
		const actRes = advanceActivities(state, prevSim, state.calendar.simTimeMs, {
			isOfflineCatchup: true,
			realNow: now
		});
		for (const c of actRes.completed) if (state.calendar.notificationPrefs?.[c.kind] !== false) completedActivities.push({
			title: c.title,
			detail: c.detail
		});
		for (const canc of actRes.cancelled) cancelledScheduled.push({
			title: canc.title,
			reason: canc.offlineTriggerNote || "Requirements unmet at scheduled start"
		});
	}
	const summary = {
		elapsedRealSec,
		cappedRealSec,
		elapsedSimMs: totalSimMs,
		completedActivities,
		runningActivities: state.activities.filter((a) => a.status === "active").map((a) => ({
			title: a.title,
			progressPct: Math.min(99, Math.round(a.progressSimMs / Math.max(1, a.durationSimMs) * 100))
		})),
		cancelledScheduled,
		creditsEarned: 0,
		dataEarned: Number((state.data - dataBefore).toFixed(1))
	};
	state.pendingOfflineSummary = summary;
	return summary;
}
function startCardRun(state, mode, nodeId, poiId, sourceLabel, now = Date.now()) {
	if (poiId) {
		const blocked = rejectUnlessLocalPoiApproach(state, nodeId, poiId, mode === "mining" ? "mine this asteroid belt" : "engage encounter signal");
		if (blocked) return blocked;
	} else {
		if (state.shipTravel) return {
			toast: "Wait for sector warp arrival before running a system sweep.",
			sound: "warn"
		};
		if (state.currentNodeId !== nodeId) return {
			toast: "Warp your Flagship to this system first to run a sweep.",
			sound: "warn"
		};
		if (isDockedAt(state, nodeId)) return {
			toast: "Undock from station before launching a local sweep.",
			sound: "warn"
		};
	}
	state.activeCardRun = createCardSession(state, mode, nodeId, poiId, sourceLabel, now);
	return {
		toast: `Rolling Card Deck drawn for ${sourceLabel}.`,
		sound: "scan",
		popup: { type: "cards" }
	};
}
function rerollCardSlot(state, index, now = Date.now()) {
	const run = state.activeCardRun;
	if (!run || run.phase !== "rigging") return {};
	if (run.controlsLeft <= 0) return {
		toast: "No Tactical Control charges left for this draw.",
		sound: "warn"
	};
	if (index < 0 || index >= run.cards.length) return {};
	const skills = getShipSkillPools(state);
	const rng = mulberry32(hashSeed(`reroll-${run.id}-${index}-${now}`));
	run.controlsLeft -= 1;
	run.cards[index] = generateSingleCard(rng, run.mode, state.sector.depth, state.ship.miningLevel, skills.mining, index + 10 + now % 100, true);
	return {
		toast: `Replaced Card #${index + 1} (${run.controlsLeft} Control left).`,
		sound: "scan"
	};
}
function captainDowngradeCard(state, index, now = Date.now()) {
	const run = state.activeCardRun;
	if (!run || run.phase !== "rigging") return {};
	if (run.captainUsed) return {
		toast: "Captain already issued Command Override on this draw.",
		sound: "warn"
	};
	const captain = state.crew.find((c) => c.rank === "Captain" && c.assignment.kind === "ship" && c.hp > 10);
	if (!captain) return {
		toast: "Captain must be stationed aboard Ship with >10 HP for Command Override.",
		sound: "warn"
	};
	const card = run.cards[index];
	if (!card || card.family !== "hostile" && card.family !== "hazard") return {
		toast: "Select a Red (Hostile) or Yellow (Hazard) card to downgrade.",
		sound: "warn"
	};
	const skills = getShipSkillPools(state);
	const rng = mulberry32(hashSeed(`capt-cmd-${run.id}-${index}-${now}`));
	run.captainUsed = true;
	run.cards[index] = generateSingleCard(rng, run.mode, state.sector.depth, state.ship.miningLevel, skills.mining + 4, index + 44 + now % 100, true);
	return {
		toast: `Captain ${captain.name} overrode threat on Card #${index + 1}!`,
		sound: "success",
		burstColor: "#64f4df"
	};
}
function resolveCardTactic(state, tactic, now = Date.now()) {
	const run = state.activeCardRun;
	if (!run || run.phase !== "drawn" || run.drawnIndex === null) return {};
	const card = run.cards[run.drawnIndex];
	if (!card) return {};
	const skills = getShipSkillPools(state);
	const traits = aggregateShipTraitEffects(state.crew);
	const rawMitigation = (state.ship.hardpointLevel - 1) * .12 + skills.piloting * .03 + skills.gunnery * .025 + traits.hazardReducePct / 100;
	const hullMitigation = Math.max(.05, Math.min(.68, rawMitigation));
	const floorRisk = Math.max(INITIAL_PRICES.minFloorRiskPct, card.floorRiskPct || INITIAL_PRICES.minFloorRiskPct);
	const rng = mulberry32(hashSeed(`tactic-${run.id}-${tactic}-${now}`));
	let hullDamage = 0;
	let crGain = run.mode === "mining" && Boolean(run.poiId) ? 0 : Math.round((card.credits || 0) * (card.family === "vein" ? traits.miningMult : 1));
	let dataGain = Math.round((card.data || 0) * traits.dataMult);
	let dmGain = card.dm || 0;
	let cargoAddedText = "None";
	const mineHostPoi = run.poiId ? state.sector.nodes.find((n) => n.id === run.nodeId)?.system?.pois.find((p) => p.id === run.poiId) : void 0;
	const grantCardCargo = (goodId, qty) => {
		if (!mineHostPoi || !mineHostPoi.deposits || mineHostPoi.deposits.length === 0) {
			const added = addCargoToHold(state, goodId, qty);
			return added > 0 ? `+${added}x ${getGoodDef(goodId).name}` : "Cargo Hold Full";
		}
		const dep = findPoiDepositForResource(mineHostPoi, goodId === "ferronium" ? "stardust_ore" : goodId) || mineHostPoi.deposits.find((d) => !d.depleted && d.remainingQuantity > 0);
		if (!dep || dep.depleted || dep.remainingQuantity <= 0) return "Deposit Depleted";
		const def = getGoodDef(dep.resourceId);
		const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
		const drawQty = Math.min(qty, maxFit);
		if (drawQty <= 0) return "Cargo Hold Full";
		const drawn = consumeDepositUnits(dep, drawQty);
		const added = addCargoToHold(state, dep.resourceId, drawn.drawn);
		return added > 0 ? `+${added}x ${def.name}` : "Cargo Hold Full";
	};
	if (card.family === "hazard" || card.family === "hostile") {
		const baseHit = card.hullRisk || 12;
		const hitChance = tactic === "safe" ? Math.max(floorRisk, 48 - skills.piloting * 3 - traits.hazardReducePct) : Math.max(floorRisk + 18, 82 - Math.round(traits.hazardReducePct * .6));
		const failedEvade = rng() * 100 < hitChance;
		if (tactic === "safe") {
			hullDamage = failedEvade ? Math.max(3, Math.round(baseHit * (1 - hullMitigation) * .58)) : 0;
			crGain = Math.round(crGain * .5);
			dataGain = Math.round(dataGain * .7);
			dmGain = 0;
		} else {
			hullDamage = failedEvade ? Math.max(3, Math.round(baseHit * (1 - hullMitigation))) : Math.max(1, Math.round(baseHit * .2));
			crGain = Math.round(crGain * 1.45);
			dataGain = Math.round(dataGain * 1.35);
			if (card.goodId && card.goodQty) {
				const bonusQty = Math.max(1, Math.round(card.goodQty * (traits.miningMult >= 1.2 ? 1.5 : 1)));
				cargoAddedText = grantCardCargo(card.goodId, bonusQty);
			}
			if (card.crewHpRisk && state.crew.length > 0 && failedEvade) {
				const medShield = Math.min(.65, skills.medical * .08);
				const hpHit = Math.max(2, Math.round(card.crewHpRisk * (1 - medShield)));
				for (const c of state.crew) if (c.assignment.kind === "ship") c.hp = Math.max(10, c.hp - hpHit);
			}
		}
	} else if (card.goodId && card.goodQty) {
		const bonusQty = card.family === "vein" && traits.miningMult >= 1.2 ? card.goodQty + 1 : card.goodQty;
		cargoAddedText = grantCardCargo(card.goodId, bonusQty);
	}
	state.ship.hullHp = Math.max(10, Math.round(state.ship.hullHp - hullDamage));
	state.credits += crGain;
	state.lifetimeCredits += crGain;
	state.data += dataGain;
	if (dmGain > 0) {
		state.darkMatter += dmGain;
		state.lifetimeDarkMatter += dmGain;
	}
	for (const c of state.crew) if (c.assignment.kind === "ship") grantCrewXp(c, 10 + state.sector.depth * 2);
	if (run.poiId) {
		const poi = state.sector.nodes.find((n) => n.id === run.nodeId)?.system?.pois.find((p) => p.id === run.poiId);
		if (poi && !poi.persistent) poi.consumed = true;
		if (poi && poi.persistent) poi.lastHarvestedAt = now;
	}
	const outcomeSummary = hullDamage > 0 ? `Resolved ${card.title} (min ${floorRisk}% hazard hit!): Hull took ${hullDamage} damage.` : `Cleanly resolved ${card.title} (Floor risk ${floorRisk}% avoided)! Crew earned XP.`;
	run.phase = "resolved";
	run.outcomeSummary = outcomeSummary;
	run.outcomeStats = [
		{
			label: "Credits",
			value: `+${formatNum(crGain)} CR`
		},
		{
			label: "Cargo",
			value: cargoAddedText
		},
		{
			label: "Data / DM",
			value: `+${dataGain} Data${dmGain > 0 ? ` · +${dmGain} DM` : ""}`
		},
		{
			label: "Hull Integrity",
			value: `${Math.round(state.ship.hullHp)}/${state.ship.hullMax} HP`
		}
	];
	addFeed(state, `${card.title} (${run.sourceLabel}): +${crGain} CR, ${cargoAddedText}`, now);
	return {
		toast: outcomeSummary,
		sound: hullDamage > 0 ? "warn" : "success",
		burstColor: hullDamage > 0 ? "#ffb469" : "#64f4df"
	};
}
function drawRollingCard(state, now = Date.now()) {
	const run = state.activeCardRun;
	if (!run || run.phase !== "rigging") return {};
	const rng = mulberry32(hashSeed(`draw-${run.id}-${now}-${run.controlsLeft}`));
	const skills = getShipSkillPools(state);
	const weights = run.cards.map((c) => {
		if (c.family === "hostile") return Math.max(.45, 1 - skills.piloting * .035);
		if (c.family === "vein" || c.family === "contact") return 1.15;
		return 1;
	});
	const totalW = weights.reduce((a, b) => a + b, 0);
	let r = rng() * totalW;
	let chosen = 0;
	for (let i = 0; i < weights.length; i++) {
		r -= weights[i];
		if (r <= 0) {
			chosen = i;
			break;
		}
	}
	run.drawnIndex = chosen;
	run.phase = "drawn";
	const card = run.cards[chosen];
	if (card.family === "vein" || card.family === "contact") return resolveCardTactic(state, "safe", now);
	return {
		toast: `Drawn: ${card.title}! Min ${card.floorRiskPct}% risk applies to both tactics.`,
		sound: card.family === "hostile" ? "warn" : "scan"
	};
}
function buyHubGood(state, nodeId, poiId, goodId, qty, now = Date.now()) {
	const access = evaluateMarketAccess(state, nodeId, poiId);
	if (!access.allowed) return {
		toast: access.reason,
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && (p.hub || p.station));
	const market = poi?.hub?.market || poi?.station?.market;
	if (!node || !poi || !market) return {
		toast: "No commercial market exists at this destination.",
		sound: "warn"
	};
	const faction = getPoiFaction(poi);
	const skills = getShipSkillPools(state);
	const quote = getDynamicMarketPrice(goodId, market, faction, "buy", state, skills.trade);
	if (quote.stock <= 0) return {
		toast: `${getGoodDef(goodId).name} stock depleted here! Wait for supply chains or buy elsewhere.`,
		sound: "warn"
	};
	const def = getGoodDef(goodId);
	const freeWeight = Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state));
	const maxFit = Math.floor(freeWeight / def.weight);
	const buyQty = Math.min(qty, maxFit, quote.stock);
	if (buyQty <= 0) return {
		toast: "Cargo Hold full! Upgrade Cargo Bay, deposit to Station Warehouse, or sell goods.",
		sound: "warn"
	};
	const order = quoteTrade(goodId, poi, "buy", state, skills.trade, buyQty);
	const totalCost = order.total;
	if (state.credits < totalCost) return {
		toast: `Need ${formatNum(totalCost)} CR to buy ${buyQty}x ${def.name}.`,
		sound: "warn"
	};
	state.credits -= totalCost;
	market.stock[goodId] = Math.max(0, Number(((market.stock[goodId] ?? 0) - buyQty).toFixed(2)));
	const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
	const maxRes = market.maxCreditReserve ?? defaultMaxRes;
	const curRes = market.creditReserve ?? Math.round(maxRes / 3);
	market.creditReserve = Math.min(maxRes, Math.round(curRes + totalCost));
	addCargoToHold(state, goodId, buyQty);
	if ((market.stock[goodId] ?? 0) <= 1) {
		shiftReputation(state, "syndicate", 2);
		shiftReputation(state, "league", -1);
	} else shiftReputation(state, faction, 1);
	const feeTag = order.fee > 0 ? ` incl. ${formatNum(order.fee)} fee` : "";
	addFeed(state, `Bought ${buyQty}x ${def.name} at ${poi.name} for ${formatNum(totalCost)} CR${feeTag}.`, now);
	return {
		toast: `Bought ${buyQty}x ${def.name} (-${formatNum(totalCost)} CR${feeTag}).`,
		sound: "click"
	};
}
function sellHubGood(state, nodeId, poiId, goodId, qty, now = Date.now()) {
	const access = evaluateMarketAccess(state, nodeId, poiId);
	if (!access.allowed) return {
		toast: access.reason,
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && (p.hub || p.station));
	const market = poi?.hub?.market || poi?.station?.market;
	if (!node || !poi || !market) return {
		toast: "No commercial market exists at this destination.",
		sound: "warn"
	};
	const have = getFreeShipCargoQty(state, goodId);
	const sellQty = Math.min(qty, have);
	if (sellQty <= 0) {
		if ((state.shipReservedCargo?.[goodId] || 0) > 0) return {
			toast: `Held ${getGoodDef(goodId).name} is reserved for a scheduled activity.`,
			sound: "warn"
		};
		if ((poi.station?.warehouse?.[goodId] || 0) + (poi.hub?.outpostStorage?.[goodId] || 0) > 0) return {
			toast: `${getGoodDef(goodId).name} is stored locally; move it to Ship Cargo Hold before selling.`,
			sound: "warn"
		};
		return {};
	}
	const faction = getPoiFaction(poi);
	const skills = getShipSkillPools(state);
	const quote = getDynamicMarketPrice(goodId, market, faction, "sell", state, skills.trade);
	const order = quoteTrade(goodId, poi, "sell", state, skills.trade, sellQty);
	const payout = order.total;
	const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
	const curReserve = market.creditReserve ?? Math.round(defaultMaxRes / 3);
	if (curReserve < payout) return {
		toast: `${poi.name} market credit reserve (${formatNum(curReserve)} CR) cannot cover +${formatNum(payout)} CR payout. Sell fewer units or wait for market recovery.`,
		sound: "warn"
	};
	market.creditReserve = Math.max(0, Math.round(curReserve - payout));
	consumeShipCargo(state, goodId, sellQty);
	market.stock[goodId] = Number(((market.stock[goodId] ?? 0) + sellQty).toFixed(2));
	state.credits += payout;
	state.lifetimeCredits += payout;
	if (quote.monopolyCornered) {
		shiftReputation(state, "league", -3);
		shiftReputation(state, "syndicate", 4);
	} else shiftReputation(state, faction, 2);
	const def = getGoodDef(goodId);
	const monoTag = quote.monopolyCornered ? " [MONOPOLY SURGE!]" : "";
	const feeTag = order.fee > 0 ? ` after ${formatNum(order.fee)} fee` : "";
	addFeed(state, `Sold ${sellQty}x ${def.name} at ${poi.name} for +${formatNum(payout)} CR${feeTag}${monoTag}.`, now);
	return {
		toast: `Sold ${sellQty}x ${def.name} (+${formatNum(payout)} CR${feeTag})${monoTag}!`,
		sound: "success",
		floatText: `+${formatNum(payout)} CR`
	};
}
function depositWarehouseGood(state, nodeId, poiId, goodId, qty, now = Date.now()) {
	const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, "access station warehouse");
	if (dockErr) return dockErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const canUseStorage = (p) => Boolean(p.station && (p.station.claimed || isHeliosAnchorStation(state.sector.depth, nodeId, p.id)));
	const poi = node?.system?.pois.find((p) => p.id === poiId && canUseStorage(p));
	if (!node || !poi || !poi.station) return {
		toast: "Claim this Station first to unlock hoarding warehouse.",
		sound: "warn"
	};
	const res = transferGoodsBetweenLocations(state, { kind: "ship" }, {
		kind: "station",
		depth: state.sector.depth,
		nodeId,
		poiId
	}, goodId, qty);
	if (!res.ok) return {
		toast: res.reason || "Transfer failed.",
		sound: "warn"
	};
	addFeed(state, `Stored ${res.movedQty}x ${getGoodDef(goodId).name} in ${poi.name} Storage.`, now);
	return {
		toast: `Stored ${res.movedQty}x ${getGoodDef(goodId).name} in Storage.`,
		sound: "click"
	};
}
function withdrawWarehouseGood(state, nodeId, poiId, goodId, qty, now = Date.now()) {
	const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, "access station warehouse");
	if (dockErr) return dockErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const canUseStorage = (p) => Boolean(p.station && (p.station.claimed || isHeliosAnchorStation(state.sector.depth, nodeId, p.id)));
	const poi = node?.system?.pois.find((p) => p.id === poiId && canUseStorage(p));
	if (!node || !poi || !poi.station) return {};
	const res = transferGoodsBetweenLocations(state, {
		kind: "station",
		depth: state.sector.depth,
		nodeId,
		poiId
	}, { kind: "ship" }, goodId, qty);
	if (!res.ok) return {
		toast: res.reason || "Cargo Hold full.",
		sound: "warn"
	};
	addFeed(state, `Loaded ${res.movedQty}x ${getGoodDef(goodId).name} from ${poi.name} Storage.`, now);
	return {
		toast: `Loaded ${res.movedQty}x ${getGoodDef(goodId).name} to Cargo.`,
		sound: "click"
	};
}
function settlePlanetOutpost(state, nodeId, poiId, now = Date.now()) {
	const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, "settle a planetary outpost");
	if (accessErr) return accessErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && p.kind === "planet");
	if (!node || !poi || poi.subtitle.includes("Gas Giant")) return {
		toast: "This body cannot host a surface outpost.",
		sound: "warn"
	};
	if (!poi.hub && !poi.explored) return {
		toast: "Survey the surface before establishing an outpost.",
		sound: "warn"
	};
	if (poi.hub?.outpostSettled) return {
		toast: "Outpost already established on this planet.",
		sound: "warn"
	};
	const crCost = INITIAL_PRICES.outpost.settleCredits;
	const ratNeed = INITIAL_PRICES.outpost.settleRations;
	const watNeed = INITIAL_PRICES.outpost.settleWater;
	const haveRat = getFreeShipCargoQty(state, "rations");
	const haveWat = getFreeShipCargoQty(state, "water");
	if (state.credits < crCost || haveRat < ratNeed || haveWat < watNeed) return {
		toast: `Need ${crCost} CR, ${ratNeed}x unreserved Rations & ${watNeed}x Purified Water to settle an Outpost.`,
		sound: "warn"
	};
	state.credits -= crCost;
	consumeShipCargo(state, "rations", ratNeed);
	consumeShipCargo(state, "water", watNeed);
	if (!poi.hub) {
		poi.frontierOutpost = true;
		poi.hasCommercialInfrastructure = false;
		poi.hub = buildHubMeta("Frontier", state.sector.depth);
	}
	poi.explored = true;
	poi.installationsRevealed = true;
	poi.hub.outpostSettled = true;
	poi.hub.outpostLevel = 1;
	poi.hub.outpostCargoModules = Math.max(1, poi.hub.outpostCargoModules ?? 1);
	if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
	if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
	syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
	if (!poi.facilities || poi.facilities.length === 0) poi.facilities = generatePoiFacilities(state.sector.depth, nodeId, poi, poi.ownership);
	if (!poi.frontierOutpost) shiftReputation(state, poi.hub.faction, 8);
	const msg = `Settled Frontier Outpost on ${poi.name}! Local Outpost Storage & Facilities active.`;
	addFeed(state, msg, now);
	addDiscovery(state, `Outpost Founded: ${poi.name}`, `${poi.hub.archetype} outpost infrastructure commissioned.`, now);
	emitEvent(state, {
		severity: "important",
		category: "construction",
		title: `Outpost Established on ${poi.name}`,
		detail: `Local storage (${INITIAL_PRICES.prototype.outpostBaseStorageCap + INITIAL_PRICES.prototype.outpostStoragePerCargoModule}u) & industrial facilities online.`,
		realTimeMs: now
	});
	return {
		toast: msg,
		sound: "success",
		burstColor: "#64f4df",
		floatText: "OUTPOST SETTLED"
	};
}
function flyToSystemPoi(state, nodeId, poiId, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Flagship is in sector warp transit — wait until arrival.",
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp your Flagship to ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} before plotting local flight.`,
		sound: "warn"
	};
	if (isDockedAt(state, state.currentNodeId)) return {
		toast: "Undock from station before engaging sublight thrusters.",
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
	if (!node || !poi) return {
		toast: "Destination object not found or already depleted.",
		sound: "warn"
	};
	if (state.localFlight && state.localFlight.targetPoiId === poi.id) return {
		toast: `Already approaching ${poi.name}.`,
		sound: "click"
	};
	const curPos = getFlagshipLocalPosition(state);
	const livePoi = getOrbitalPoi(node, poi.id, state.calendar.simTimeMs) || poi;
	const curDist = Math.hypot(livePoi.x - curPos.x, livePoi.y - curPos.y);
	if (!state.localFlight && curDist <= getPoiApproachRangePx(poi)) {
		state.currentPoiId = poi.id;
		return {
			toast: `Already within approach range of ${poi.name}.`,
			sound: "click"
		};
	}
	const approachPt = getPoiApproachPoint(livePoi, curPos.x, curPos.y);
	const distPx = Math.hypot(approachPt.x - curPos.x, approachPt.y - curPos.y);
	const headingDeg = Number((Math.atan2(approachPt.y - curPos.y, approachPt.x - curPos.x) * 180 / Math.PI).toFixed(1));
	const speedMult = Math.max(.8, Math.min(2.4, shipCruiseSpeedMult(state)));
	const durationMs = Math.round(Math.max(1100, Math.min(5200, distPx * 18 / speedMult)));
	const rerouted = Boolean(state.localFlight);
	state.dockedStation = null;
	state.currentPoiId = null;
	state.localPosition = {
		nodeId,
		x: curPos.x,
		y: curPos.y,
		headingDeg
	};
	state.localFlight = {
		scope: "system",
		nodeId,
		targetPoiId: poi.id,
		fromX: curPos.x,
		fromY: curPos.y,
		toX: approachPt.x,
		toY: approachPt.y,
		elapsedMs: 0,
		durationMs,
		headingDeg
	};
	const msg = rerouted ? `Rerouted local approach toward ${poi.name}.` : `Engaged thrusters toward ${poi.name}.`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "launch",
		burstColor: poi.color,
		floatText: `APPROACH → ${poi.name.toUpperCase()}`
	};
}
function flyToSystemCoordinates(state, nodeId, x, y, now = Date.now(), quiet = false) {
	if (state.shipTravel) return {
		toast: "Flagship is in sector warp transit — wait until arrival.",
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	if (!node || !node.revealed) return {
		toast: "Target star system is uncharted or unavailable.",
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp your Flagship to ${node.name} before plotting local system coordinates.`,
		sound: "warn"
	};
	const coordCheck = validateSystemCoordinates(x, y);
	if (!coordCheck.valid) return {
		toast: coordCheck.reason || "Invalid system coordinates.",
		sound: "warn"
	};
	if (isDockedAt(state, state.currentNodeId)) return {
		toast: "Undock from station before engaging sublight thrusters.",
		sound: "warn"
	};
	const curPos = getFlagshipLocalPosition(state);
	const distPx = Math.hypot(coordCheck.x - curPos.x, coordCheck.y - curPos.y);
	if (!state.localFlight && distPx <= 2) return {
		toast: `Flagship is already holding at (${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)}).`,
		sound: "click"
	};
	if (state.localFlight && state.localFlight.targetPoiId === null && Math.hypot(state.localFlight.toX - coordCheck.x, state.localFlight.toY - coordCheck.y) <= 2) return {
		toast: `Already flying toward coordinates (${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)}).`,
		sound: "click"
	};
	const label = `(${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)})`;
	const headingDeg = distPx > .5 ? Number((Math.atan2(coordCheck.y - curPos.y, coordCheck.x - curPos.x) * 180 / Math.PI).toFixed(1)) : curPos.headingDeg;
	const speedMult = Math.max(.8, Math.min(2.4, shipCruiseSpeedMult(state)));
	const durationMs = Math.round(Math.max(850, Math.min(5400, distPx * 18 / speedMult)));
	const rerouted = Boolean(state.localFlight);
	state.dockedStation = null;
	state.currentPoiId = null;
	state.localPosition = {
		nodeId,
		x: curPos.x,
		y: curPos.y,
		headingDeg
	};
	state.localFlight = {
		scope: "system",
		nodeId,
		targetPoiId: null,
		destinationLabel: label,
		fromX: curPos.x,
		fromY: curPos.y,
		toX: coordCheck.x,
		toY: coordCheck.y,
		elapsedMs: 0,
		durationMs,
		headingDeg
	};
	const msg = rerouted ? `Rerouted sublight course toward ${label}.` : `Plotted sublight course toward ${label}.`;
	if (!quiet) addFeed(state, msg, now);
	if (quiet) return {};
	return {
		toast: msg,
		sound: "launch",
		burstColor: "#64f4df",
		floatText: `COURSE → ${label}`
	};
}
function cancelLocalFlight(state, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Cannot cancel local maneuver while in sector warp transit.",
		sound: "warn"
	};
	if (!state.localFlight) return {
		toast: "No active local sublight course to cancel.",
		sound: "click"
	};
	const curPos = getFlagshipLocalPosition(state);
	state.localFlight = null;
	state.localPosition = {
		nodeId: curPos.nodeId,
		x: Number(curPos.x.toFixed(1)),
		y: Number(curPos.y.toFixed(1)),
		headingDeg: curPos.headingDeg
	};
	const nearbyPoi = state.sector.nodes.find((n) => n.id === curPos.nodeId)?.system?.pois.find((p) => !p.consumed && Math.hypot(p.x - curPos.x, p.y - curPos.y) <= getPoiApproachRangePx(p) + .5);
	state.currentPoiId = nearbyPoi ? nearbyPoi.id : null;
	const msg = `Stopped sublight course — holding position at (${Math.round(curPos.x)}, ${Math.round(curPos.y)}).`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "click",
		floatText: "ALL STOP"
	};
}
function dockAtStation(state, nodeId, poiId, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Cannot dock while in sector warp transit.",
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Flagship must be in ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} to dock.`,
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed && p.kind === "base" && p.station);
	if (!node || !poi || !poi.station) return {
		toast: "Dockable space station not found.",
		sound: "warn"
	};
	if (state.localFlight) return {
		toast: `Wait until local approach to ${poi.name} completes before docking.`,
		sound: "warn"
	};
	if (isDockedAt(state, state.currentNodeId) && !isDockedAt(state, nodeId, poiId)) return {
		toast: "Undock from your current station before docking elsewhere.",
		sound: "warn"
	};
	const alreadyDockedHere = isDockedAt(state, nodeId, poiId);
	if (!alreadyDockedHere) {
		if (!isWithinDockingRange(state, nodeId, poiId)) {
			const dist = Math.round(getDistanceToPoi(state, nodeId, poiId) ?? 999);
			return {
				toast: `Outside docking range of ${poi.name} (${dist}px > ${getPoiDockingRangePx(poi)}px). Fly within approach range first.`,
				sound: "warn"
			};
		}
		state.dockedStation = {
			depth: state.sector.depth,
			nodeId,
			poiId: poi.id
		};
		state.currentPoiId = poi.id;
		state.localFlight = null;
		state.localPosition = {
			nodeId,
			...getStationMoorPosition(getOrbitalPoi(node, poi.id, state.calendar.simTimeMs) || poi)
		};
	}
	const cdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (poi.station.level - 1) * 2);
	const rem = Math.ceil((poi.station.lastDockAt + cdSec * 1e3 - now) / 1e3);
	if (poi.station.lastDockAt > 0 && rem > 0) {
		if (!alreadyDockedHere) {
			const msg = `Docked at ${poi.name} (recharge bay cooling ${rem}s).`;
			addFeed(state, msg, now);
			return {
				toast: msg,
				sound: "success",
				burstColor: "#64f4df",
				floatText: "DOCKED"
			};
		}
		return {
			toast: `Station docking bay recharging (${rem}s).`,
			sound: "warn"
		};
	}
	poi.station.lastDockAt = now;
	const lv = poi.station.level;
	const warpGain = (poi.station.specialty === "Orbital" ? INITIAL_PRICES.station.dockWarpChargeGain + 14 : INITIAL_PRICES.station.dockWarpChargeGain) + (lv - 1) * 8;
	state.warpCharge = Math.min(100, state.warpCharge + warpGain);
	const hullHealed = Math.min(state.ship.hullMax - state.ship.hullHp, 25 + lv * 12);
	state.ship.hullHp += hullHealed;
	const msg = `Docked at ${poi.name} Mk.${lv} (+${warpGain}% Warp${hullHealed > 0 ? `, +${Math.round(hullHealed)} Hull HP` : ""})`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#64f4df",
		floatText: hullHealed > 0 ? `+${Math.round(hullHealed)} HP · +${warpGain}% Warp` : `+${warpGain}% Warp`
	};
}
function undockFromStation(state, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Cannot undock during sector warp transit.",
		sound: "warn"
	};
	if (!isDockedAt(state, state.currentNodeId) || !state.dockedStation) return {
		toast: "Flagship is not currently docked at any station.",
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === state.dockedStation.nodeId);
	const stPoi = node?.system?.pois.find((p) => p.id === state.dockedStation.poiId);
	state.dockedStation = null;
	state.localFlight = null;
	if (stPoi) {
		state.localPosition = {
			nodeId: state.currentNodeId,
			...getStationUndockPosition(getOrbitalPoi(node, stPoi.id, state.calendar.simTimeMs) || stPoi)
		};
		state.currentPoiId = stPoi.id;
	} else state.currentPoiId = null;
	const msg = stPoi ? `Undocked from ${stPoi.name}. Sublight thrusters online.` : "Undocked into local space.";
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "launch",
		burstColor: "#64f4df",
		floatText: "UNDOCKED"
	};
}
function claimSystemStation(state, nodeId, poiId, now = Date.now()) {
	const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, "claim this station");
	if (dockErr) return dockErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && p.kind === "base" && p.station);
	if (!node || !poi || !poi.station) return {};
	if (isHeliosAnchorStation(state.sector.depth, nodeId, poiId)) return {
		toast: `${poi.name} is League-owned and League-operated; starter storage is already open, but League sovereignty cannot be claimed.`,
		sound: "warn"
	};
	if (poi.station.claimed) return {
		toast: "Station is already under your banner.",
		sound: "warn"
	};
	const crCost = INITIAL_PRICES.station.claimCredits;
	const dataCost = INITIAL_PRICES.station.claimData;
	const ferCost = INITIAL_PRICES.station.claimFerronium;
	const haveFer = getFreeShipCargoQty(state, "ferronium");
	if (state.credits < crCost || state.data < dataCost || haveFer < ferCost) return {
		toast: `Claim requires ${crCost} CR, ${dataCost} Data & ${ferCost}x Ferronium in Ship Cargo.`,
		sound: "warn"
	};
	state.credits -= crCost;
	state.data -= dataCost;
	consumeShipCargo(state, "ferronium", ferCost);
	poi.station.claimed = true;
	syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
	shiftReputation(state, poi.station.faction, 8);
	const msg = `Claimed ${poi.name} (${poi.station.specialty})! Warehouse & Facility Control unlocked.`;
	addFeed(state, msg, now);
	addDiscovery(state, `Claimed ${poi.name}`, `${poi.station.specialty} station & Warehouse brought under Starward ownership.`, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#9ec5ff",
		floatText: "STATION CLAIMED"
	};
}
function upgradeSystemStation(state, nodeId, poiId, now = Date.now()) {
	const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, "upgrade this station");
	if (dockErr) return dockErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && p.kind === "base" && p.station);
	if (!node || !poi || !poi.station) return {
		toast: "Space Station not found.",
		sound: "warn"
	};
	if (poi.station.level >= INITIAL_PRICES.station.maxLevel) return {
		toast: `${poi.name} is already at maximum Mk.${INITIAL_PRICES.station.maxLevel}!`,
		sound: "warn"
	};
	const cost = stationUpgradeCost(poi.station.level);
	const haveFer = getFreeShipCargoQty(state, "ferronium");
	if (state.credits < cost.credits || state.data < cost.data || haveFer < cost.ferronium) return {
		toast: `Need ${formatNum(cost.credits)} CR, ${cost.data} Data${cost.ferronium > 0 ? ` & ${cost.ferronium}x Ferronium in Ship Cargo` : ""}.`,
		sound: "warn"
	};
	state.credits -= cost.credits;
	state.data -= cost.data;
	if (cost.ferronium > 0) consumeShipCargo(state, "ferronium", cost.ferronium);
	poi.station.level += 1;
	poi.station.storageCapacity = INITIAL_PRICES.prototype.stationBaseStorageCap + (poi.station.level - 1) * INITIAL_PRICES.prototype.stationStoragePerLevel;
	if (poi.station.level >= 2) {
		const caps = new Set(getStationCapabilities(poi));
		caps.add("advanced_engineering");
		caps.add("research_lab");
		poi.station.capabilities = [...caps];
	}
	syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
	const msg = `Upgraded ${poi.name} to Mk.${poi.station.level}! (+20% ${node.name} System yield)`;
	addFeed(state, msg, now);
	addDiscovery(state, `${poi.name} Expanded to Mk.${poi.station.level}`, `${poi.station.specialty} modules upgraded in ${node.name}.`, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#9ec5ff",
		floatText: `STATION Mk.${poi.station.level}`
	};
}
function refineMineralAtStation(state, nodeId, poiId, _goodId, _now = Date.now()) {
	const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, "use station refinery");
	if (dockErr) return dockErr;
	return {
		toast: "Instant mineral cash-out is retired. Process raw ores through Refinery Facility Jobs and trade physical goods or sell unique Research Reports.",
		sound: "warn"
	};
}
function acceptFactionContract(state, contractId, now = Date.now()) {
	if (state.shipTravel || state.localFlight || !isDockedAt(state, state.currentNodeId) || !state.dockedStation) return {
		toast: "Dock at a station first to sign faction contracts.",
		sound: "warn"
	};
	const c = state.contracts.find((x) => x.id === contractId && x.status === "available");
	if (!c) return {
		toast: "Contract unavailable.",
		sound: "warn"
	};
	if (c.kind !== "deliver_good") return {
		toast: "Unbacked speculative contracts are retired. Sign physical freight contracts instead.",
		sound: "warn"
	};
	const stPoi = state.sector.nodes.find((n) => n.id === state.dockedStation.nodeId)?.system?.pois.find((p) => p.id === state.dockedStation.poiId);
	const stMarket = stPoi?.station?.market;
	if (c.creditReward > 0 && stMarket && Math.floor(stMarket.creditReserve ?? 0) < c.creditReward) return {
		toast: `${stPoi?.name || "Station"} lacks reserve liquidity (${Math.floor(stMarket.creditReserve ?? 0)}/${c.creditReward} CR) for this contract.`,
		sound: "warn"
	};
	if (c.creditCost > 0 && state.credits < c.creditCost) return {
		toast: `Need ${formatNum(c.creditCost)} CR to fund this contract.`,
		sound: "warn"
	};
	if (c.goodId && c.goodQty) {
		if (getFreeShipCargoQty(state, c.goodId) < c.goodQty) return {
			toast: `Need ${c.goodQty}x unreserved ${getGoodDef(c.goodId).name} in Cargo Hold.`,
			sound: "warn"
		};
		consumeShipCargo(state, c.goodId, c.goodQty);
		if (stMarket) {
			const cap = stMarket.maxStockUnits ?? 24;
			stMarket.stock[c.goodId] = Math.min(cap * 2, Number(((stMarket.stock[c.goodId] ?? 0) + c.goodQty).toFixed(2)));
		}
	}
	state.credits -= c.creditCost;
	c.status = "active";
	c.startTime = now;
	c.endTime = now + c.durationSec * 1e3;
	addFeed(state, `Accepted Faction Contract: ${c.title} (${c.durationSec}s).`, now);
	return {
		toast: `Started contract: ${c.title} (${c.durationSec}s).`,
		sound: "launch",
		burstColor: "#64f4df"
	};
}
function refreshFactionContracts(state, now = Date.now()) {
	if (state.shipTravel || state.localFlight || !isDockedAt(state, state.currentNodeId)) return {
		toast: "Dock at a station first to update the contract board.",
		sound: "warn"
	};
	const active = state.contracts.filter((c) => c.status === "active");
	const fresh = generateFactionContracts(state.sector.depth, hashSeed(`${state.sector.seed}-${now}`));
	state.contracts = [...active, ...fresh];
	return {
		toast: "Updated Faction Contract board.",
		sound: "scan"
	};
}
function detachCrewFromActivePosts(state, crewId) {
	for (const node of state.sector.nodes) for (const poi of node.system?.pois || []) {
		if (poi.station && poi.station.assignedCrewId === crewId) poi.station.assignedCrewId = null;
		if (poi.hub && poi.hub.outpostCrewId === crewId) poi.hub.outpostCrewId = null;
	}
	for (const sectorDelta of Object.values(state.sectorsByDepth || {})) {
		if (!sectorDelta) continue;
		for (const nodeDelta of Object.values(sectorDelta.nodeDeltas || {})) {
			for (const poiDelta of Object.values(nodeDelta.poiDeltas || {})) {
				if (poiDelta.stationCrewId === crewId) delete poiDelta.stationCrewId;
				if (poiDelta.outpostCrewId === crewId) delete poiDelta.outpostCrewId;
			}
			for (const extraPoi of nodeDelta.extraRandomPois || []) {
				if (extraPoi.station && extraPoi.station.assignedCrewId === crewId) extraPoi.station.assignedCrewId = null;
				if (extraPoi.hub && extraPoi.hub.outpostCrewId === crewId) extraPoi.hub.outpostCrewId = null;
			}
		}
	}
	for (const ship of state.fleet) if (ship.commanderId === crewId) ship.commanderId = null;
}
function assignFleetCommander(state, fleetId, crewId, now = Date.now()) {
	const vessel = state.fleet.find((f) => f.id === fleetId);
	if (!vessel) return {};
	let crew;
	if (crewId !== null) {
		crew = state.crew.find((c) => c.id === crewId);
		if (!crew || crew.rank === "Captain") return {
			toast: "Assign an Officer or Specialist Crew (Captain commands the flagship).",
			sound: "warn"
		};
		if (isCrewBusy(state, crew.id)) return {
			toast: `${crew.name} is busy on a mission.`,
			sound: "warn"
		};
	}
	if (vessel.commanderId && vessel.commanderId !== crewId) {
		const oldCmd = state.crew.find((c) => c.id === vessel.commanderId);
		if (oldCmd && oldCmd.assignment.kind === "fleet" && oldCmd.assignment.fleetId === vessel.id) oldCmd.assignment = { kind: "ship" };
		vessel.commanderId = null;
	}
	if (!crew) {
		addFeed(state, `${vessel.name} switched to Autonomous AI autopilot.`, now);
		return {
			toast: `${vessel.name} running on autopilot.`,
			sound: "click"
		};
	}
	detachCrewFromActivePosts(state, crew.id);
	crew.assignment = {
		kind: "fleet",
		fleetId: vessel.id,
		label: vessel.name
	};
	vessel.commanderId = crew.id;
	addFeed(state, `${crew.name} took command of ${vessel.name}.`, now);
	return {
		toast: `${crew.name} now commands ${vessel.name}!`,
		sound: "success"
	};
}
function repairFleetVessel(state, fleetId, now = Date.now()) {
	const vessel = state.fleet.find((f) => f.id === fleetId);
	if (!vessel) return {};
	if (vessel.hullHp >= vessel.hullMax) return {
		toast: `${vessel.name} is at full hull.`,
		sound: "click"
	};
	const cost = Math.max(18, Math.round((vessel.hullMax - vessel.hullHp) * .9));
	if (state.credits < cost) return {
		toast: `Need ${cost} CR to repair ${vessel.name}.`,
		sound: "warn"
	};
	state.credits -= cost;
	vessel.hullHp = vessel.hullMax;
	vessel.active = true;
	vessel.cycleStart = now;
	vessel.cycleEnd = now + INITIAL_PRICES.fleet.orderCycleSec * 1e3;
	addFeed(state, `Repaired ${vessel.name} to 100% hull (-${cost} CR).`, now);
	return {
		toast: `${vessel.name} repaired & back on patrol!`,
		sound: "success"
	};
}
function supplyCrewGood(state, goodId, now = Date.now()) {
	if (state.crew.length === 0) return {};
	const have = state.cargo[goodId] || 0;
	if (have <= 0) return {
		toast: `No ${getGoodDef(goodId).name} in Cargo Hold.`,
		sound: "warn"
	};
	state.cargo[goodId] = have - 1;
	if (state.cargo[goodId] === 0) delete state.cargo[goodId];
	const medicBonus = getShipSkillPools(state).medical * 2;
	let effect = "";
	if (goodId === "rations" || goodId === "water") {
		for (const c of state.crew) c.morale = Math.min(100, c.morale + 18);
		effect = "+18 Morale to all personnel";
	} else if (goodId === "plants") {
		for (const c of state.crew) {
			c.morale = Math.min(100, c.morale + 22);
			grantCrewXp(c, 10);
		}
		effect = "+22 Morale & +10 XP";
	} else if (goodId === "vitamins") {
		for (const c of state.crew) {
			c.morale = Math.min(100, c.morale + 16);
			c.hp = Math.min(100, c.hp + 20 + medicBonus);
		}
		effect = `+${20 + medicBonus} HP & +16 Morale`;
	} else if (goodId === "medicines") {
		for (const c of state.crew) {
			c.hp = Math.min(100, c.hp + 50 + medicBonus);
			c.morale = Math.min(100, c.morale + 10);
		}
		effect = `Treated injuries (+${50 + medicBonus} HP)`;
	}
	addFeed(state, `Distributed 1x ${getGoodDef(goodId).name}: ${effect}.`, now);
	return {
		toast: `${getGoodDef(goodId).name} used: ${effect}.`,
		sound: "success",
		burstColor: "#5eead4"
	};
}
function assignCrewToFacility(state, crewId, assignment, now = Date.now()) {
	const crew = state.crew.find((c) => c.id === crewId);
	if (!crew) return {};
	if (crew.rank === "Captain" && assignment.kind !== "ship") return {
		toast: "The Captain remains aboard the Flagship bridge.",
		sound: "warn"
	};
	if (isCrewBusy(state, crewId)) return {
		toast: `${crew.name} is currently flying an expedition.`,
		sound: "warn"
	};
	if (assignment.kind === "fleet") return {};
	if (assignment.kind === "ship") {
		detachCrewFromActivePosts(state, crew.id);
		crew.assignment = { kind: "ship" };
		addFeed(state, `${crew.name} returned to Flagship Bridge duty.`, now);
		return {
			toast: `${crew.name} assigned aboard Flagship.`,
			sound: "click"
		};
	}
	if (assignment.depth !== state.sector.depth) return {};
	const node = state.sector.nodes.find((n) => n.id === assignment.nodeId);
	const poi = node?.system?.pois.find((p) => p.id === assignment.poiId);
	if (!node || !poi) return {};
	if (assignment.kind === "station") {
		if (!poi.station?.claimed) return {};
		const prevOccupantId = poi.station.assignedCrewId;
		if (prevOccupantId && prevOccupantId !== crew.id) {
			const prevOccupant = state.crew.find((c) => c.id === prevOccupantId);
			if (prevOccupant && prevOccupant.id === prevOccupantId && prevOccupant.assignment.kind === "station" && prevOccupant.assignment.depth === state.sector.depth && prevOccupant.assignment.nodeId === node.id && prevOccupant.assignment.poiId === poi.id) prevOccupant.assignment = { kind: "ship" };
		}
		detachCrewFromActivePosts(state, crew.id);
		poi.station.assignedCrewId = crew.id;
		crew.assignment = { ...assignment };
		return {
			toast: `${crew.name} now oversees ${poi.name} (+55% yield)!`,
			sound: "success"
		};
	}
	if (assignment.kind === "outpost") {
		if (!poi.hub?.outpostSettled) return {};
		const prevOccupantId = poi.hub.outpostCrewId;
		if (prevOccupantId && prevOccupantId !== crew.id) {
			const prevOccupant = state.crew.find((c) => c.id === prevOccupantId);
			if (prevOccupant && prevOccupant.id === prevOccupantId && prevOccupant.assignment.kind === "outpost" && prevOccupant.assignment.depth === state.sector.depth && prevOccupant.assignment.nodeId === node.id && prevOccupant.assignment.poiId === poi.id) prevOccupant.assignment = { kind: "ship" };
		}
		detachCrewFromActivePosts(state, crew.id);
		poi.hub.outpostCrewId = crew.id;
		crew.assignment = { ...assignment };
		return {
			toast: `${crew.name} now manages ${poi.name} Outpost (+55% yield)!`,
			sound: "success"
		};
	}
	return {};
}
function upgradeShipBay(state, key, now = Date.now()) {
	const cost = shipBayCost(key, state.ship);
	if (state.credits < cost.credits || state.data < cost.data) return {
		toast: `Need ${formatNum(cost.credits)} CR${cost.data > 0 ? ` + ${cost.data} Data` : ""} for bay upgrade.`,
		sound: "warn"
	};
	state.credits -= cost.credits;
	state.data -= cost.data;
	if (key === "drive") state.ship.driveLevel += 1;
	if (key === "cargo") state.ship.cargoLevel += 1;
	if (key === "mining") state.ship.miningLevel += 1;
	if (key === "scanner") {
		state.ship.scannerLevel += 1;
		if (state.ship.scannerLevel % 2 === 1) state.ship.probesTotal += 1;
	}
	if (key === "capacitor") state.ship.capacitorLevel += 1;
	if (key === "hardpoint") state.ship.hardpointLevel += 1;
	if (key === "quarters") state.ship.quartersLevel += 1;
	if (key === "officers") state.ship.officersLevel += 1;
	const lvMap = {
		drive: state.ship.driveLevel,
		cargo: state.ship.cargoLevel,
		mining: state.ship.miningLevel,
		scanner: state.ship.scannerLevel,
		capacitor: state.ship.capacitorLevel,
		hardpoint: state.ship.hardpointLevel,
		quarters: state.ship.quartersLevel,
		officers: state.ship.officersLevel
	};
	const msg = `${{
		drive: "Helios Drive",
		cargo: "Cargo Hold",
		mining: "Mining Rig",
		scanner: "Sensor & Probe Array",
		capacitor: "Warp Core",
		hardpoint: "Defense Hardpoint",
		quarters: "Crew Quarters (+2 Crew Cap)",
		officers: "Officer Cabins (+1 Officer Cap)"
	}[key]} upgraded to Mk.${lvMap[key]}`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#64f4df"
	};
}
function upgradeShipHullTier(state, now = Date.now()) {
	if (state.ship.hullTier >= 3) return {
		toast: "Ship Hull is already at Aegis Cruiser Tier 3!",
		sound: "warn"
	};
	const cost = hullTierUpgradeCost(state.ship.hullTier);
	const haveFer = getFreeShipCargoQty(state, "ferronium");
	if (state.credits < cost.credits || state.data < cost.data || haveFer < cost.ferronium) return {
		toast: `Hull Frame requires ${formatNum(cost.credits)} CR, ${cost.data} Data & ${cost.ferronium}x Ferronium in Ship Cargo.`,
		sound: "warn"
	};
	state.credits -= cost.credits;
	state.data -= cost.data;
	consumeShipCargo(state, "ferronium", cost.ferronium);
	state.ship.hullTier += 1;
	state.ship.hullMax += INITIAL_PRICES.hullTierUpgrade.hpGainPerTier;
	state.ship.hullHp = state.ship.hullMax;
	const tierName = state.ship.hullTier === 2 ? "Horizon Frigate" : "Aegis Cruiser";
	const msg = `Hull Rebuilt to Tier ${state.ship.hullTier} (${tierName})! +1 Officer & +1 Crew Berth, Fleet Hangar expanded!`;
	addFeed(state, msg, now);
	addDiscovery(state, `Ship Evolved: ${tierName}`, `Hull structural expansion complete (${state.ship.hullMax} HP).`, now);
	return {
		toast: msg,
		sound: "jump",
		warpStreak: true,
		burstColor: "#64f4df",
		floatText: `HULL TIER ${state.ship.hullTier}`
	};
}
function repairShipHull(state, now = Date.now()) {
	const missing = state.ship.hullMax - state.ship.hullHp;
	if (missing <= 1) return {
		toast: "Hull integrity is already at 100%.",
		sound: "click"
	};
	if (getFreeShipCargoQty(state, "ferronium") > 0) {
		consumeShipCargo(state, "ferronium", 1);
		state.ship.hullHp = Math.min(state.ship.hullMax, state.ship.hullHp + 45);
		addFeed(state, "Used 1x Ferronium plating to repair +45 Hull HP.", now);
		return {
			toast: "Repaired +45 Hull HP using 1x Ferronium.",
			sound: "success"
		};
	}
	const crCost = Math.max(20, Math.round(missing * 1.4));
	if (state.credits < crCost) return {
		toast: `Need ${crCost} CR (or 1x Ferronium) for field hull repair.`,
		sound: "warn"
	};
	state.credits -= crCost;
	state.ship.hullHp = state.ship.hullMax;
	addFeed(state, `Field nanite patch restored Hull to 100% (-${crCost} CR).`, now);
	return {
		toast: `Hull repaired to 100% (-${crCost} CR).`,
		sound: "success"
	};
}
function dispatchCrewMission(state, nodeId, crewId, now = Date.now()) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	if (!node || !node.revealed || node.id === 0) return {
		toast: "Select a revealed outer star node first.",
		sound: "warn"
	};
	if (isNodeBusy(state, nodeId)) return {
		toast: `${node.name} already has an active vessel en route.`,
		sound: "warn"
	};
	const crew = state.crew.find((c) => c.id === crewId);
	if (!crew) return {
		toast: "Explorer not found.",
		sound: "warn"
	};
	if (crew.assignment.kind !== "ship") return {
		toast: `${crew.name} is stationed off-ship. Reassign to Ship first.`,
		sound: "warn"
	};
	if (isCrewBusy(state, crewId)) return {
		toast: `${crew.name} is currently on another flight.`,
		sound: "warn"
	};
	const origin = getFlagshipSectorPosition(state);
	const distLy = calculateDistanceLy(origin.x, origin.y, node.x, node.y);
	const distFactor = Math.max(.65, Math.min(1.65, distLy / 4.2));
	const driveSpeed = shipCruiseSpeedMult(state);
	const navSpeed = crew.role === "Pilot" ? .85 : 1;
	const baseSec = 13 + node.riskTier * 5 + state.sector.depth * 2;
	const durationSec = Math.max(6, Math.round(baseSec * distFactor * navSpeed / driveSpeed));
	state.missions.push({
		id: `m-crew-${hashSeed(`${nodeId}-${crewId}-${now}`)}`,
		scope: "sector",
		kind: "crew",
		nodeId,
		crewId,
		label: `${crew.name} → ${node.name}`,
		originNodeId: state.currentNodeId,
		originX: Number(origin.x.toFixed(1)),
		originY: Number(origin.y.toFixed(1)),
		startTime: now,
		endTime: now + durationSec * 1e3,
		durationSec,
		ready: false
	});
	addFeed(state, `Dispatched ${crew.name} (${crew.role}) to ${node.name} (${durationSec}s).`, now);
	return {
		toast: `${crew.name} launched toward ${node.name} (${durationSec}s).`,
		popup: null,
		sound: "launch",
		burstColor: crew.color
	};
}
function launchProbeMission(state, nodeId, now = Date.now()) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	if (!node || !node.revealed || node.id === 0) return {
		toast: "Target node must be revealed first.",
		sound: "warn"
	};
	if (isNodeBusy(state, nodeId)) return {
		toast: `${node.name} already has an active probe or explorer.`,
		sound: "warn"
	};
	if (activeProbeCount(state) >= maxActiveProbes(state)) return {
		toast: "All Recon Probes are deployed. Upgrade Sensor Array or wait for return.",
		sound: "warn"
	};
	const origin = getFlagshipSectorPosition(state);
	const distLy = calculateDistanceLy(origin.x, origin.y, node.x, node.y);
	const distFactor = Math.max(.65, Math.min(1.65, distLy / 4.2));
	const probeSpeed = 1 + (state.ship.scannerLevel - 1) * .16 + (state.crew.some((c) => c.role === "Engineer" && c.assignment.kind === "ship") ? .15 : 0);
	const baseSec = 10 + node.riskTier * 5 + state.sector.depth * 1.5;
	const durationSec = Math.max(5, Math.round(baseSec * distFactor / probeSpeed));
	state.missions.push({
		id: `m-probe-${hashSeed(`${nodeId}-${now}`)}`,
		scope: "sector",
		kind: "probe",
		nodeId,
		crewId: null,
		label: `Probe → ${node.name}`,
		originNodeId: state.currentNodeId,
		originX: Number(origin.x.toFixed(1)),
		originY: Number(origin.y.toFixed(1)),
		startTime: now,
		endTime: now + durationSec * 1e3,
		durationSec,
		ready: false
	});
	addFeed(state, `Launched automated Recon Probe to ${node.name} (${durationSec}s).`, now);
	return {
		toast: `Probe inbound to ${node.name} (${durationSec}s).`,
		popup: null,
		sound: "launch",
		burstColor: "#7cc4ff"
	};
}
function launchSystemPoiMission(state, nodeId, poiId, mode, crewId, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Flagship is in sector warp transit — wait until arrival to launch local dispatches.",
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp to ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} first to launch local dispatches.`,
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi || poi.consumed) return {
		toast: "Target is no longer active in this system.",
		sound: "warn"
	};
	if (isPoiBusy(state, nodeId, poiId)) return {
		toast: `${poi.name} is already being surveyed.`,
		sound: "warn"
	};
	if (poi.persistent && poi.lastHarvestedAt > 0) {
		const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1e3;
		const rem = Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1e3);
		if (rem > 0) return {
			toast: `${poi.name} recharging (${rem}s).`,
			sound: "warn"
		};
	}
	let crew;
	if (mode === "crew") {
		if (!crewId) return {
			toast: "Select an explorer.",
			sound: "warn"
		};
		crew = state.crew.find((c) => c.id === crewId);
		if (!crew) return {
			toast: "Personnel not found.",
			sound: "warn"
		};
		if (crew.assignment.kind !== "ship") return {
			toast: `${crew.name} is stationed off-ship.`,
			sound: "warn"
		};
		if (isCrewBusy(state, crew.id)) return {
			toast: `${crew.name} is busy on another flight.`,
			sound: "warn"
		};
	} else if (activeProbeCount(state) >= maxActiveProbes(state)) return {
		toast: "All Recon Probes are currently deployed.",
		sound: "warn"
	};
	const origin = getFlagshipLocalPosition(state);
	const livePoi = getOrbitalPoi(node, poi.id, state.calendar.simTimeMs) || poi;
	const distPx = Math.hypot(livePoi.x - origin.x, livePoi.y - origin.y);
	const distFactor = Math.max(.5, Math.min(2.2, distPx / 140));
	const baseSec = poi.kind === "deposit" ? INITIAL_PRICES.systemPoi.depositCollectSec : poi.kind === "base" ? INITIAL_PRICES.systemPoi.baseVisitSec : poi.kind === "asteroids" ? INITIAL_PRICES.systemPoi.asteroidMineSec : poi.kind === "encounter" ? INITIAL_PRICES.systemPoi.encounterSec : INITIAL_PRICES.systemPoi.planetScanSec;
	const speedMult = mode === "crew" ? shipCruiseSpeedMult(state) * (crew?.role === "Pilot" ? 1.15 : 1) : 1 + (state.ship.scannerLevel - 1) * .16;
	const durationSec = Math.max(2, Math.round(baseSec * distFactor / speedMult));
	state.missions.push({
		id: `m-sys-${hashSeed(`${nodeId}-${poiId}-${now}`)}`,
		scope: "system",
		kind: mode,
		nodeId,
		poiId,
		crewId: crew?.id ?? null,
		label: `${crew ? crew.name : "Probe"} → ${poi.name}`,
		originNodeId: nodeId,
		originX: Number(origin.x.toFixed(1)),
		originY: Number(origin.y.toFixed(1)),
		startTime: now,
		endTime: now + durationSec * 1e3,
		durationSec,
		ready: false
	});
	addFeed(state, `Launched ${crew ? crew.name : "Probe"} to ${poi.name} (${durationSec}s).`, now);
	return {
		toast: `${crew ? crew.name : "Probe"} inbound to ${poi.name} (${durationSec}s).`,
		popup: null,
		sound: "launch",
		burstColor: poi.color
	};
}
function quickCollectSmallPoi(state, nodeId, poiId, now = Date.now()) {
	const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, "tractor-collect drifting deposit");
	if (accessErr) return accessErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi || poi.consumed || poi.kind !== "deposit") return {
		toast: "Only drifting Deposits can be tractor-collected directly.",
		sound: "warn"
	};
	const stationMult = getSystemStationBonus(node);
	const traits = aggregateShipTraitEffects(state.crew);
	const dataGain = Math.max(2, Math.round(poi.dataBonus * stationMult * traits.dataMult));
	const dmGain = poi.dmBonus || 0;
	state.data += dataGain;
	if (dmGain > 0) {
		state.darkMatter += dmGain;
		state.lifetimeDarkMatter += dmGain;
	}
	let cargoText = "";
	const activeDep = poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
	if (activeDep) {
		const def = getGoodDef(activeDep.resourceId);
		const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
		const take = Math.min(2, maxFit);
		if (take > 0) {
			const drawn = consumeDepositUnits(activeDep, take);
			const added = addCargoToHold(state, activeDep.resourceId, drawn.drawn);
			if (added > 0) cargoText = `, +${added}x ${def.name}`;
		}
	} else {
		const fallbackGood = state.sector.depth >= 2 ? "sparklight" : "stardust_ore";
		const oreQty = addCargoToHold(state, fallbackGood, 1);
		if (oreQty > 0) cargoText = `, +${oreQty}x ${getGoodDef(fallbackGood).name}`;
	}
	poi.consumed = true;
	const msg = `Collected ${poi.name}: +${dataGain} Data${cargoText}${dmGain > 0 ? `, +${dmGain} DM` : ""}`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		popup: null,
		burstColor: poi.color,
		sound: "success",
		floatText: `+${dataGain} Data${cargoText}`
	};
}
function resolveAnomalyChoice(state, nodeId, choiceId, now = Date.now()) {
	if (state.shipTravel) return {
		toast: "Wait until warp arrival before investigating an anomaly.",
		sound: "warn"
	};
	if (state.currentNodeId !== nodeId) return {
		toast: `Warp your Flagship to ${state.sector.nodes.find((n) => n.id === nodeId)?.name || "this system"} first to resolve its anomaly.`,
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	if (!node || !node.charted || !node.anomaly || node.anomaly.resolved) return {
		toast: "This anomaly is not ready or has already been resolved.",
		sound: "warn"
	};
	const choice = node.anomaly.choices.find((c) => c.id === choiceId);
	if (!choice) return {
		toast: "Invalid anomaly choice.",
		sound: "warn"
	};
	const traits = aggregateShipTraitEffects(state.crew);
	const medBonus = state.crew.filter((c) => c.role === "Medic" && c.assignment.kind === "ship").reduce((a, c) => a + 5 + c.level * 2, 0);
	const effectiveRisk = Math.max(INITIAL_PRICES.minFloorRiskPct, choice.riskPct - medBonus - (state.ship.scannerLevel - 1) * 3 - Math.round(traits.hazardReducePct * .25));
	const success = hashSeed(`${node.id}-${choiceId}-${now % 1e5}`) % 100 >= effectiveRisk;
	node.anomaly.resolved = true;
	const mult = success ? 1 : .45;
	const dataGain = Math.max(2, Math.round(choice.dataReward * mult * traits.dataMult));
	const dmGain = success ? choice.dmReward : 0;
	state.data += dataGain;
	if (dmGain > 0) {
		state.darkMatter += dmGain;
		state.lifetimeDarkMatter += dmGain;
	}
	let cargoText = "None";
	if (success && choice.goodReward) {
		const added = addCargoToHold(state, choice.goodReward.id, choice.goodReward.qty);
		cargoText = added > 0 ? `+${added}x ${getGoodDef(choice.goodReward.id).name}` : "Hold Full";
	}
	const title = success ? `${node.anomaly.title} — Success` : `${node.anomaly.title} — Turbulent Surge`;
	const summary = success ? choice.logText : `Containment rippled during the maneuver on ${node.name}, forcing an early extraction with partial telemetry.`;
	ensureResearchReport(state, {
		kind: "deep_anomaly",
		node,
		title: `Anomaly Study: ${node.anomaly.title}`,
		subjectName: node.name
	});
	addFeed(state, `${title}: +${dataGain} Data${dmGain > 0 ? `, +${dmGain} DM` : ""}`, now);
	addDiscovery(state, title, summary, now);
	return {
		toast: title,
		burstColor: success ? "#64f4df" : "#ffb469",
		sound: success ? "success" : "warn",
		popup: {
			type: "result",
			title,
			summary,
			stats: [
				{
					label: "Cargo",
					value: cargoText
				},
				{
					label: "Research Data",
					value: `+${dataGain}`
				},
				{
					label: "Dark Matter",
					value: dmGain > 0 ? `+${dmGain}` : "0"
				},
				{
					label: "Result",
					value: success ? "Clean Recovery" : "Turbulent Surge"
				}
			]
		}
	};
}
function upgradeVoidPerk(state, key, now = Date.now()) {
	const cur = state.voidPerks[key] || 0;
	const cost = voidPerkCost(key, cur);
	if (state.darkMatter < cost) return {
		toast: `Need ${cost} Dark Matter for this Void Perk.`,
		sound: "warn"
	};
	state.darkMatter -= cost;
	state.voidPerks[key] = cur + 1;
	const msg = `${{
		warpDrive: "Void Drive Harmonics",
		deepSensors: "Quantum Deep Sensors",
		probeBay: "Auxiliary Probe Rack",
		crewQuarters: "Expanded Crew Berths"
	}[key]} upgraded to Rank ${cur + 1}!`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#b78cff"
	};
}
function recruitCrewMember(state, candidateId, now = Date.now()) {
	const candidate = (state.recruitOffer || []).find((c) => c.id === candidateId);
	if (!candidate) return {
		toast: "Candidate no longer available.",
		sound: "warn"
	};
	if (candidate.rank === "Officer") {
		const officersNow = countOfficers(state);
		if (officersNow >= maxOfficerSlots(state)) return {
			toast: `Officer Cabins full (${officersNow}/${maxOfficerSlots(state)}). Upgrade Officer Cabins or Hull Tier.`,
			sound: "warn"
		};
		const cost = crewHireCost(officersNow, "Officer");
		if (state.credits < cost) return {
			toast: `Need ${formatNum(cost)} Credits to commission Officer ${candidate.name}.`,
			sound: "warn"
		};
		state.credits -= cost;
	} else {
		const crewNow = countEnlistedCrew(state);
		if (crewNow >= maxCrewSlots(state)) return {
			toast: `Crew Quarters full (${crewNow}/${maxCrewSlots(state)}). Upgrade Crew Quarters or Hull Tier.`,
			sound: "warn"
		};
		const cost = crewHireCost(crewNow, "Crew");
		if (state.credits < cost) return {
			toast: `Need ${formatNum(cost)} Credits to hire ${candidate.name}.`,
			sound: "warn"
		};
		state.credits -= cost;
	}
	state.crew.push(candidate);
	state.recruitOffer = generateCrewCandidates(hashSeed(`refresh-${now}-${state.crew.length}`), state.crew.map((c) => c.name), void 0, 4);
	const msg = `Hired ${candidate.rank} ${candidate.name} (${candidate.role}).`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: ROLE_META[candidate.role].color
	};
}
function refreshCrewPool(state, now = Date.now()) {
	const cost = INITIAL_PRICES.crewRefreshDataCost;
	if (state.data < cost) return {
		toast: `Need ${cost} Research Data to broadcast a new recruitment beacon.`,
		sound: "warn"
	};
	state.data -= cost;
	state.recruitOffer = generateCrewCandidates(hashSeed(`beacon-${now}-${state.data}`), state.crew.map((c) => c.name), void 0, 4);
	return {
		toast: "New Officer & Crew candidates arrived on comms.",
		sound: "scan",
		burstColor: "#7cc4ff"
	};
}
function dismissCrewMember(state, crewId, now = Date.now()) {
	const target = state.crew.find((c) => c.id === crewId);
	if (!target) return {};
	if (target.rank === "Captain") return {
		toast: "Your Captain is permanent and cannot be dismissed.",
		sound: "warn"
	};
	if (isCrewBusy(state, crewId)) return {
		toast: "Wait until this explorer returns from mission before dismissing.",
		sound: "warn"
	};
	detachCrewFromActivePosts(state, target.id);
	const idx = state.crew.findIndex((c) => c.id === crewId);
	const [removed] = state.crew.splice(idx, 1);
	addFeed(state, `${removed.rank} ${removed.name} discharged from payroll.`, now);
	return {
		toast: `${removed.name} dismissed.`,
		sound: "click"
	};
}
function executeSectorJump(state, now = Date.now()) {
	const preview = sectorJumpDarkMatterPreview(state);
	if (preview.chartedCount < 2) return {
		toast: "Chart at least 2 outer star systems before unlocking the next sector.",
		sound: "warn"
	};
	const curDepth = state.sector.depth;
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.sectorsByDepth[curDepth] = dehydrateSector(state.sector);
	const existingHist = state.sectorHistory.findIndex((h) => h.depth === curDepth);
	const entry = {
		depth: curDepth,
		seed: state.sector.seed,
		name: state.sector.name,
		chartedCount: preview.chartedCount
	};
	if (existingHist >= 0) state.sectorHistory[existingHist] = entry;
	else state.sectorHistory.unshift(entry);
	const nextDepth = curDepth + 1;
	state.unlockedSectorDepth = Math.max(state.unlockedSectorDepth, nextDepth);
	const nextSector = state.sectorsByDepth[nextDepth] ? hydrateSector(state.sectorsByDepth[nextDepth]) : generateSector(nextDepth, hashSeed(`sector-${nextDepth}-${state.lifetimeDarkMatter}-${now % 1e5}`));
	const dmGain = nextDepth >= state.unlockedSectorDepth ? preview.total : Math.max(1, Math.floor(preview.total / 2));
	state.darkMatter += dmGain;
	state.lifetimeDarkMatter += dmGain;
	if ((state.cargo.rations || 0) > 0 && state.crew.length > 0) {
		state.cargo.rations = (state.cargo.rations || 1) - 1;
		if (state.cargo.rations === 0) delete state.cargo.rations;
		for (const c of state.crew) c.morale = Math.min(100, c.morale + 10);
	}
	state.missions = [];
	const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
	const awaySimMs = Math.max(0, Math.min(864e5, state.calendar.simTimeMs - prevSectorWatermark));
	state.sector = nextSector;
	if (awaySimMs > 0) {
		tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
		advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
	}
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.currentNodeId = 0;
	const anchorSt = nextSector.nodes[0] ? getStationInNode(nextSector.nodes[0]) : void 0;
	state.currentPoiId = anchorSt ? anchorSt.id : null;
	state.shipTravel = null;
	state.localFlight = null;
	state.dockedStation = null;
	state.localPosition = anchorSt ? {
		nodeId: 0,
		...getStationUndockPosition(anchorSt)
	} : {
		nodeId: 0,
		x: 502,
		y: 232,
		headingDeg: -22
	};
	state.sectorsByDepth[nextDepth] = dehydrateSector(nextSector);
	state.contracts = [...state.contracts.filter((c) => c.status === "active"), ...generateFactionContracts(nextDepth, nextSector.seed)];
	state.warpCharge = 100;
	addFeed(state, `Unlocked Sector ${nextDepth}: ${nextSector.name} (+${dmGain} Dark Matter banked)!`, now);
	emitEvent(state, {
		severity: "important",
		category: "exploration",
		title: `Arrived in Sector ${nextDepth}: ${nextSector.name}`,
		detail: `Automatic system discovery is disabled.`,
		realTimeMs: now
	});
	addDiscovery(state, `Cleared Blur: ${nextSector.name} (S${nextDepth})`, `Sector ${nextDepth} horizon unlocked (+${dmGain} Dark Matter). All previous sectors stay visitable.`, now);
	return {
		toast: `Entered ${nextSector.name} (Sector ${nextDepth})!`,
		sound: "jump",
		warpStreak: true,
		burstColor: "#b78cff",
		popup: {
			type: "result",
			title: `Sector ${nextDepth}: ${nextSector.name}`,
			summary: `Sector horizon entered! Credits, Cargo Hold, Crew, Fleet Ships, and Stations remain intact.`,
			stats: [
				{
					label: "Unlocked Horizon",
					value: `Sector ${state.unlockedSectorDepth}`
				},
				{
					label: "Dark Matter Earned",
					value: `+${dmGain}`
				},
				{
					label: "Total Dark Matter",
					value: `${state.darkMatter}`
				},
				{
					label: "Star Systems",
					value: `${nextSector.nodes.length}`
				}
			]
		}
	};
}
function visitUnlockedSector(state, targetDepth, now = Date.now()) {
	if (targetDepth > state.unlockedSectorDepth || targetDepth < 1) return {
		toast: "This sector is still shrouded behind unexplored hyper-lanes.",
		sound: "warn"
	};
	if (targetDepth === state.sector.depth) return { popup: null };
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.sectorsByDepth[state.sector.depth] = dehydrateSector(state.sector);
	const delta = state.sectorsByDepth[targetDepth];
	if (!delta) return {
		toast: "Sector chart unavailable.",
		sound: "warn"
	};
	state.missions = [];
	const nextSector = hydrateSector(delta);
	const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
	const awaySimMs = Math.max(0, Math.min(864e5, state.calendar.simTimeMs - prevSectorWatermark));
	state.sector = nextSector;
	if (awaySimMs > 0) {
		tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
		advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
	}
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.currentNodeId = 0;
	const anchorSt = state.sector.nodes[0] ? getStationInNode(state.sector.nodes[0]) : void 0;
	state.currentPoiId = null;
	state.shipTravel = null;
	state.localFlight = null;
	state.dockedStation = null;
	state.localPosition = anchorSt ? {
		nodeId: 0,
		...getStationUndockPosition(anchorSt)
	} : {
		nodeId: 0,
		x: 502,
		y: 232,
		headingDeg: -22
	};
	state.contracts = [...state.contracts.filter((c) => c.status === "active"), ...generateFactionContracts(targetDepth, state.sector.seed)];
	addFeed(state, `Navigated back to Sector ${targetDepth}: ${state.sector.name}.`, now);
	return {
		toast: `Returned to ${state.sector.name} (Sector ${targetDepth}).`,
		sound: "jump",
		warpStreak: true,
		popup: null
	};
}
function warpToSystem(state, targetNodeId, now = Date.now()) {
	if (isDockedAt(state, state.currentNodeId)) return {
		toast: "Undock from station before engaging Warp Drive.",
		sound: "warn"
	};
	const target = state.sector.nodes.find((n) => n.id === targetNodeId);
	if (!target) return {
		toast: "Destination star system not found.",
		sound: "warn"
	};
	if (!target.revealed) return {
		toast: "Cannot warp into uncharted fog — reveal the system through a connected route first.",
		sound: "warn"
	};
	const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
	if (state.shipTravel && state.shipTravel.toNodeId === target.id) return {
		toast: `Flagship already en route to ${target.name}.`,
		sound: "click"
	};
	if (!state.shipTravel && target.id === curNode.id) {
		ensureNodeSystem(target, state.sector.depth, state.sector.seed);
		return {
			toast: `Flagship already stationed at ${target.name}.`,
			sound: "click"
		};
	}
	const pos = getFlagshipSectorPosition(state);
	const toX = target.x + 17;
	const toY = target.y - 14;
	const distLy = calculateDistanceLy(pos.x, pos.y, target.x, target.y);
	const specs = getWarpDriveSpecs(state);
	if (distLy > specs.maxRangeLy) return {
		toast: `${target.name} is ${distLy} LY away (max warp range ${specs.maxRangeLy} LY). Upgrade Warp Drive or hop via closer systems.`,
		sound: "warn"
	};
	state.currentPoiId = null;
	state.localFlight = null;
	state.dockedStation = null;
	const headingDeg = Number((Math.atan2(toY - pos.y, toX - pos.x) * 180 / Math.PI).toFixed(1));
	const speedMult = Math.max(1, Math.min(2, shipCruiseSpeedMult(state)));
	const durationMs = Math.round(Math.max(1400, Math.min(6200, distLy * 280 / speedMult)));
	const rerouted = Boolean(state.shipTravel);
	state.shipTravel = {
		scope: "sector",
		fromNodeId: state.currentNodeId,
		toNodeId: target.id,
		fromX: pos.x,
		fromY: pos.y,
		toX,
		toY,
		elapsedMs: 0,
		durationMs,
		headingDeg
	};
	const msg = rerouted ? `Rerouted flagship toward ${target.name} (${distLy} LY).` : `Launched flagship toward ${target.name} (${distLy} LY transit).`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "launch",
		warpStreak: true,
		burstColor: target.color,
		floatText: `COURSE SET → ${target.name.toUpperCase()}`
	};
}
function warpToNeighborSector(state, markerId, now = Date.now()) {
	if (isDockedAt(state, state.currentNodeId)) return {
		toast: "Undock from station before engaging Warp Drive.",
		sound: "warn"
	};
	const marker = state.sector.neighborMarkers?.find((m) => m.id === markerId);
	if (!marker || !marker.discovered) return {
		toast: "Outer sector beacon not yet discovered.",
		sound: "warn"
	};
	const specs = getWarpDriveSpecs(state);
	if (marker.distanceLy > specs.maxRangeLy) return {
		toast: `Sector Jump to ${marker.name} requires ${marker.distanceLy} LY range (current max ${specs.maxRangeLy} LY). Upgrade Warp Drive.`,
		sound: "warn"
	};
	const curDepth = state.sector.depth;
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.sectorsByDepth[curDepth] = dehydrateSector(state.sector);
	const nextDepth = marker.targetDepth;
	state.unlockedSectorDepth = Math.max(state.unlockedSectorDepth, nextDepth);
	const existingNext = state.sectorsByDepth[nextDepth];
	const nextSector = existingNext ? hydrateSector(existingNext) : generateSector(nextDepth, hashSeed(`sector-${nextDepth}-${state.sector.seed}-${marker.id}`));
	state.missions = [];
	const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
	const awaySimMs = Math.max(0, Math.min(864e5, state.calendar.simTimeMs - prevSectorWatermark));
	state.sector = nextSector;
	if (awaySimMs > 0) {
		tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
		advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
	}
	state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
	state.currentNodeId = 0;
	const anchorSt = nextSector.nodes[0] ? getStationInNode(nextSector.nodes[0]) : void 0;
	state.currentPoiId = anchorSt ? anchorSt.id : null;
	state.shipTravel = null;
	state.localFlight = null;
	state.dockedStation = null;
	state.localPosition = anchorSt ? {
		nodeId: 0,
		...getStationUndockPosition(anchorSt)
	} : {
		nodeId: 0,
		x: 502,
		y: 232,
		headingDeg: -22
	};
	state.sectorsByDepth[nextDepth] = dehydrateSector(nextSector);
	state.contracts = [...state.contracts.filter((c) => c.status === "active"), ...generateFactionContracts(nextDepth, nextSector.seed)];
	emitEvent(state, {
		severity: "important",
		category: "exploration",
		title: `Jumped to Sector ${nextDepth}: ${nextSector.name}`,
		detail: `Navigated ${marker.distanceLy} LY border crossing from ${marker.name} beacon.`,
		realTimeMs: now
	});
	addFeed(state, `Warped across sector border into ${nextSector.name} (S${nextDepth}).`, now);
	return {
		toast: `Crossed sector border into ${nextSector.name} (Sector ${nextDepth})!`,
		sound: "jump",
		warpStreak: true,
		burstColor: "#b78cff",
		popup: null
	};
}
function canLandOnSurface(state, nodeId, poiId) {
	const poi = state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((item) => item.id === poiId);
	return Boolean(poi && (poi.kind === "planet" || poi.kind === "moon") && !poi.consumed && !poi.subtitle.includes("Gas Giant") && !rejectUnlessLocalPoiApproach(state, nodeId, poiId, "land on the surface"));
}
function collectSurfaceSample(state, nodeId, poiId, depositId, now = Date.now()) {
	const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, "collect a surface sample");
	if (accessErr) return accessErr;
	const poi = state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((item) => item.id === poiId);
	const deposit = poi?.deposits?.find((item) => item.id === depositId && item.surveyState === "surveyed");
	if (!poi || !["planet", "moon"].includes(poi.kind) || !deposit || deposit.depleted || deposit.remainingQuantity < 1) return {
		toast: "No surveyed sample remains at this site.",
		sound: "warn"
	};
	const fit = Math.floor((maxCargoCapacity(state) - usedCargoWeight(state)) / getGoodDef(deposit.resourceId).weight);
	if (fit < 1) return {
		toast: "Flagship cargo hold is full.",
		sound: "warn"
	};
	const drawn = consumeDepositUnits(deposit, Math.min(fit, state.anchorProgress.life?.equipment === "survey_kit" ? 2 : 1)).drawn;
	addCargoToHold(state, deposit.resourceId, drawn);
	addFeed(state, `Collected ${getGoodDef(deposit.resourceId).name} at ${poi.name}.`, now);
	return {
		toast: `Collected ${drawn} ${getGoodDef(deposit.resourceId).name}.`,
		sound: "success"
	};
}
function exploreCelestialBody(state, nodeId, poiId, now = Date.now()) {
	const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, "survey surface targets");
	if (accessErr) return accessErr;
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId && (p.kind === "planet" || p.kind === "moon"));
	if (!node || !poi) return {
		toast: "Celestial target not found.",
		sound: "warn"
	};
	if (Boolean(poi.explored) && Boolean(poi.installationsRevealed) && (poi.deposits ?? []).every((deposit) => deposit.surveyState === "surveyed" || deposit.depleted) && (!poi.hasCommercialInfrastructure || Boolean(poi.commercialFacilityDiscovered))) {
		state.currentPoiId = poi.id;
		return {
			toast: `${poi.name} surface survey already complete. Dispatch probes for deeper reconnaissance.`,
			sound: "click"
		};
	}
	const firstTime = !poi.explored;
	poi.explored = true;
	poi.installationsRevealed = true;
	revealPoiDepositsOnSurvey(poi, "surface");
	const hasCommercialHub = poi.kind === "planet" && (poi.hasCommercialInfrastructure ?? Boolean(poi.hub));
	const discoveredHub = Boolean(hasCommercialHub && !poi.commercialFacilityDiscovered);
	if (hasCommercialHub) {
		poi.commercialFacilityDiscovered = true;
		poi.hasCommercialInfrastructure = true;
	}
	syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
	state.currentPoiId = poi.id;
	const dataGain = firstTime ? Math.max(4, poi.dataBonus) : 0;
	if (dataGain > 0) state.data += dataGain;
	if (firstTime) {
		const profile = getPlanetaryProfile(state.sector.seed, node, poi);
		ensureResearchReport(state, {
			kind: "surface_survey",
			node,
			poi,
			title: profile ? `${profile.classification} Survey: ${poi.name}` : `Surface Survey: ${poi.name}`,
			subjectName: poi.name
		});
	}
	let storeMsg = "";
	if (firstTime) {
		const dep = findPoiDepositForResource(poi, poi.kind === "moon" ? "stardust_ore" : poi.hub ? "water" : "stardust_ore") || poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
		if (dep && !dep.depleted && dep.remainingQuantity > 0 && isValidPhysicalGoodId(dep.resourceId)) {
			const sampleGood = dep.resourceId;
			const sampleDef = getGoodDef(sampleGood);
			if (Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / sampleDef.weight) >= 1) storeMsg = addCargoToHold(state, sampleGood, consumeDepositUnits(dep, 1).drawn) > 0 ? `, +1x ${sampleDef.name} → Ship Cargo` : ", Ship Cargo Full";
			else if (poi.hub?.outpostSettled) {
				const res = consumeDepositUnits(dep, 1);
				if (addGoodToLocation(state, {
					kind: "outpost",
					depth: state.sector.depth,
					nodeId,
					poiId
				}, sampleGood, res.drawn).added > 0) storeMsg = `, +1x ${sampleDef.name} → Outpost Storage`;
				else {
					dep.remainingQuantity += res.drawn;
					dep.depleted = false;
					dep.surveyState = "surveyed";
					storeMsg = ", Hold & Outpost Full";
				}
			} else storeMsg = ", Ship Cargo Full";
		}
	}
	const title = firstTime ? `Surveyed ${poi.name}` : `Cataloged ${poi.name} Installations`;
	const hubNote = discoveredHub && poi.hub ? ` · Revealed ${poi.hub.archetype} Market` : "";
	const rewardSummary = dataGain > 0 ? `+${dataGain} Data${storeMsg}` : "Installations Verified";
	addFeed(state, `${title}: ${rewardSummary}${hubNote}.`, now);
	emitEvent(state, {
		severity: "routine",
		category: "exploration",
		title,
		detail: `${poi.kind === "moon" ? "Lunar" : "Planetary"} survey complete (${rewardSummary}${hubNote}).`,
		realTimeMs: now
	});
	return {
		toast: `${title} (${rewardSummary}${hubNote}).`,
		sound: "success",
		burstColor: poi.color,
		floatText: dataGain > 0 ? `+${dataGain} Data` : "SURVEYED"
	};
}
function transferCargoBetweenLocationsAction(state, fromKey, toKey, goodId, qty, transferAll, now = Date.now()) {
	const fromRef = decodeLocationKey(fromKey);
	const toRef = decodeLocationKey(toKey);
	if (!fromRef || !toRef) return {
		toast: "Invalid storage selection.",
		sound: "warn"
	};
	if (transferAll) {
		const res = transferAllEligibleBetweenLocations(state, fromRef, toRef);
		if (res.totalUnitsMoved <= 0) return {
			toast: res.skippedReason || "Nothing eligible to transfer.",
			sound: "warn"
		};
		const msg = `Transferred ${res.totalUnitsMoved} units across ${res.itemCount} item type(s).`;
		addFeed(state, msg, now);
		return {
			toast: msg,
			sound: "click"
		};
	}
	if (!goodId) return {
		toast: "Select a commodity to transfer.",
		sound: "warn"
	};
	const res = transferGoodsBetweenLocations(state, fromRef, toRef, goodId, qty);
	if (!res.ok) return {
		toast: res.reason || "Transfer blocked.",
		sound: "warn"
	};
	const msg = `Moved ${res.movedQty}x ${getGoodDef(goodId).name} instantly (0s transit).`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "click"
	};
}
function startFacilityActivityAction(state, recipeId, nodeId, poiId, scheduleOffsetSimMs = 0, now = Date.now()) {
	const recipe = ACTIVITY_RECIPES.find((r) => r.id === recipeId);
	if (!recipe) return {
		toast: "Unknown facility activity.",
		sound: "warn"
	};
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = poiId ? node?.system?.pois.find((p) => p.id === poiId) : void 0;
	const caps = recipe.locationKind === "outpost" ? poi ? getOutpostCapabilities(poi) : [] : poi ? getStationCapabilities(poi) : ["ordinary_engineering"];
	const res = startOrScheduleActivity(state, {
		recipe,
		nodeId,
		poiId,
		facilityLabel: poi?.name || `${node?.name || "System"} Station`,
		facilityCaps: caps,
		scheduleOffsetSimMs,
		nowReal: now
	});
	if (!res.ok) return {
		toast: res.message,
		sound: "warn"
	};
	addFeed(state, res.message, now);
	return {
		toast: res.message,
		sound: "launch",
		burstColor: "#64f4df"
	};
}
function cancelActivityAction(state, activityId, now = Date.now()) {
	const res = cancelScheduledActivity(state, activityId, now);
	if (!res.ok) return {
		toast: res.message,
		sound: "warn"
	};
	addFeed(state, res.message, now);
	return {
		toast: res.message,
		sound: "click"
	};
}
function setSimSpeedAction(state, speed) {
	if (speed !== 0 && speed !== 1 && speed !== 2) return {
		toast: "Simulation speed must be 0, 1 or 2.",
		sound: "warn"
	};
	state.calendar.speed = speed;
	return {
		toast: speed === 0 ? "Simulation paused." : `Simulation speed set to ${speed}×.`,
		sound: "click"
	};
}
function setPowerProfileAction(state, profile) {
	setPowerProfile(state, profile);
	return {
		toast: `Power Profile switched to ${profile.toUpperCase()}.`,
		sound: "click"
	};
}
function reorderCustomPowerAction(state, moduleId, dir) {
	moveCustomPriorityModule(state, moduleId, dir);
	return {
		toast: "Updated Custom Power Priority order.",
		sound: "click"
	};
}
function acknowledgeCriticalEventAction(state, eventId) {
	if (eventId === "all") {
		acknowledgeAllCriticalAndResume(state);
		return {
			toast: "All critical alerts acknowledged — simulation resumed.",
			sound: "success",
			popup: null
		};
	}
	acknowledgeEvent(state, eventId);
	const rem = getUnacknowledgedCriticalEvents(state).length;
	return {
		toast: rem === 0 ? "Alert acknowledged — simulation resumed." : `Alert acknowledged (${rem} critical remaining).`,
		sound: "click",
		...rem === 0 ? { popup: null } : {}
	};
}
function setOfflineBehaviorAction(state, behavior) {
	state.calendar.offlineScheduledBehavior = behavior;
	return {
		toast: `Offline Scheduled Starts: ${behavior === "execute" ? "Execute Automatically" : "Wait for Confirmation"}.`,
		sound: "click"
	};
}
function toggleActivityNotificationPrefAction(state, kind) {
	state.calendar.notificationPrefs[kind] = !state.calendar.notificationPrefs[kind];
	return {
		toast: `Updated ${kind} offline notification preference.`,
		sound: "click"
	};
}
function dismissOfflineSummaryAction(state) {
	state.pendingOfflineSummary = null;
	return {
		popup: null,
		sound: "click"
	};
}
function startFacilityProductionJobAction(state, nodeId, poiId, facilityId, recipeId, now = Date.now()) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		toast: "Target location not found.",
		sound: "warn"
	};
	const accessErr = poi.kind === "base" ? rejectUnlessDockedAtStation(state, nodeId, poiId, "manage station facilities") : rejectUnlessLocalPoiApproach(state, nodeId, poiId, "operate planetary facilities");
	if (accessErr) return accessErr;
	const res = startProductionJob(poi, facilityId, recipeId, state.calendar.simTimeMs, { requirePlayerControl: true });
	if (!res.ok) return {
		toast: res.reason || "Could not start facility production.",
		sound: "warn"
	};
	const msg = `Started ${getProductionRecipe(recipeId)?.title || recipeId} at ${poi.name}.`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "launch",
		burstColor: "#64f4df"
	};
}
function toggleFacilityAction(state, nodeId, poiId, facilityId, enabled, now = Date.now()) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		toast: "Target location not found.",
		sound: "warn"
	};
	const accessErr = poi.kind === "base" ? rejectUnlessDockedAtStation(state, nodeId, poiId, "control station facilities") : rejectUnlessLocalPoiApproach(state, nodeId, poiId, "control surface facilities");
	if (accessErr) return accessErr;
	const res = toggleFacilityEnabled(poi, facilityId, enabled);
	if (!res.ok) return {
		toast: res.reason || "Facility toggle rejected.",
		sound: "warn"
	};
	const msg = `${res.enabled ? "Enabled" : "Disabled"} facility at ${poi.name}.`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "click"
	};
}
function sellResearchReportAction(state, reportId, nodeId, poiId, now = Date.now()) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		toast: "Buyer location not found.",
		sound: "warn"
	};
	const accessErr = poi.kind === "base" ? rejectUnlessDockedAtStation(state, nodeId, poiId, "sell research reports") : rejectUnlessLocalPoiApproach(state, nodeId, poiId, "access archive buyer");
	if (accessErr) return accessErr;
	const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
	if (!buyer.eligible) return {
		toast: buyer.reason || "No research archive buyer at this location.",
		sound: "warn"
	};
	const res = sellResearchReport(state, reportId, nodeId, poiId);
	if (!res.ok) return {
		toast: res.reason || "Report sale failed.",
		sound: "warn"
	};
	const msg = `Sold "${res.report?.title}" to ${buyer.buyerLabel} (+${formatNum(res.valueCr)} CR).`;
	addFeed(state, msg, now);
	return {
		toast: msg,
		sound: "success",
		burstColor: "#9ec5ff",
		floatText: `+${formatNum(res.valueCr)} CR`
	};
}
// src/scripts/fx.ts
var FRAME_MS = 1e3 / INITIAL_PRICES.targetFps;
var EffectsEngine = class {
	constructor() {
		this.spaceCanvas = null;
		this.fxCanvas = null;
		this.spaceCtx = null;
		this.fxCtx = null;
		this.nebulaCanvas = null;
		this.stars = [];
		this.dust = [];
		this.bursts = [];
		this.rings = [];
		this.warpBoost = 0;
		this.vfxEnabled = true;
		this.rafId = 0;
		this.lastFrameAt = 0;
		this.animTime = 0;
		this.audioCtx = null;
		this.floatLayer = null;
		this.width = 1280;
		this.height = 720;
		this.onResize = () => this.resize();
	}
	init() {
		if (typeof window === "undefined") return;
		this.spaceCanvas = document.getElementById("space-canvas");
		this.fxCanvas = document.getElementById("fx-canvas");
		this.floatLayer = document.getElementById("float-layer");
		this.spaceCtx = this.spaceCanvas?.getContext("2d") ?? null;
		this.fxCtx = this.fxCanvas?.getContext("2d") ?? null;
		this.nebulaCanvas = document.createElement("canvas");
		this.resize();
		window.addEventListener("resize", this.onResize);
		const spectralHues = [
			{
				hue: 212,
				sat: 46
			},
			{
				hue: 196,
				sat: 58
			},
			{
				hue: 174,
				sat: 64
			},
			{
				hue: 36,
				sat: 72
			},
			{
				hue: 26,
				sat: 52
			}
		];
		this.stars = Array.from({ length: 132 }, (_, i) => {
			const layer = i < 72 ? 0 : i < 112 ? 1 : 2;
			const spec = spectralHues[Math.floor(Math.random() * spectralHues.length)];
			const z = layer === 0 ? .16 + Math.random() * .24 : layer === 1 ? .44 + Math.random() * .34 : .85 + Math.random() * .45;
			return {
				x: Math.random() * this.width,
				y: Math.random() * this.height,
				z,
				size: layer === 0 ? .7 + Math.random() * .6 : layer === 1 ? 1 + Math.random() * .8 : 1.5 + Math.random() * 1.1,
				hue: layer === 0 ? 216 : spec.hue,
				sat: layer === 0 ? 32 : spec.sat,
				phase: Math.random() * Math.PI * 2,
				sparkle: layer === 2 && i % 5 === 0
			};
		});
		this.dust = Array.from({ length: 18 }, () => ({
			x: Math.random() * this.width,
			y: Math.random() * this.height,
			vx: -.14 - Math.random() * .2,
			vy: (Math.random() - .5) * .08,
			r: 1.2 + Math.random() * 2.2,
			alpha: .06 + Math.random() * .1
		}));
		this.renderStaticSpace();
		this.startLoop();
	}
	buildNebulaCache() {
		if (!this.nebulaCanvas) return;
		const nw = Math.max(320, Math.floor(this.width * .5));
		const nh = Math.max(200, Math.floor(this.height * .5));
		this.nebulaCanvas.width = nw;
		this.nebulaCanvas.height = nh;
		const ctx = this.nebulaCanvas.getContext("2d");
		if (!ctx) return;
		ctx.clearRect(0, 0, nw, nh);
		const clouds = [
			[
				nw * .18,
				nh * .26,
				nw * .42,
				"rgba(32, 92, 132, 0.2)",
				"rgba(32, 92, 132, 0)"
			],
			[
				nw * .78,
				nh * .34,
				nw * .38,
				"rgba(84, 54, 128, 0.16)",
				"rgba(84, 54, 128, 0)"
			],
			[
				nw * .52,
				nh * .78,
				nw * .46,
				"rgba(30, 108, 106, 0.14)",
				"rgba(30, 108, 106, 0)"
			],
			[
				nw * .86,
				nh * .8,
				nw * .28,
				"rgba(154, 106, 62, 0.1)",
				"rgba(154, 106, 62, 0)"
			]
		];
		for (const [cx, cy, r, c0, c1] of clouds) {
			const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
			grad.addColorStop(0, c0);
			grad.addColorStop(.55, c0.replace(/0\.\d+\)$/, "0.06)"));
			grad.addColorStop(1, c1);
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, nw, nh);
		}
		ctx.save();
		ctx.translate(nw * .5, nh * .48);
		ctx.rotate(-.34);
		const band = ctx.createLinearGradient(0, -nh * .24, 0, nh * .24);
		band.addColorStop(0, "rgba(0,0,0,0)");
		band.addColorStop(.45, "rgba(84, 136, 178, 0.08)");
		band.addColorStop(.55, "rgba(130, 172, 198, 0.06)");
		band.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = band;
		ctx.fillRect(-nw, -nh * .24, nw * 2, nh * .48);
		ctx.restore();
	}
	renderStaticSpace() {
		if (!this.spaceCtx) return;
		const ctx = this.spaceCtx;
		ctx.clearRect(0, 0, this.width, this.height);
		if (this.nebulaCanvas) ctx.drawImage(this.nebulaCanvas, 0, 0, this.width, this.height);
		for (const s of this.stars) {
			ctx.fillStyle = `hsla(${s.hue}, ${s.sat}%, 86%, ${.22 + s.z * .48})`;
			ctx.beginPath();
			ctx.arc(s.x, s.y, s.size * .68, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	pause() {
		if (this.rafId) window.cancelAnimationFrame(this.rafId);
		this.rafId = 0;
	}
	startLoop() {
		if (this.rafId || !this.spaceCanvas || !this.vfxEnabled || document.hidden) return;
		this.lastFrameAt = 0;
		const loop = (now) => {
			this.rafId = window.requestAnimationFrame(loop);
			if (now - this.lastFrameAt < FRAME_MS) return;
			const dtScale = Math.min(2.5, (now - (this.lastFrameAt || now)) / FRAME_MS);
			this.lastFrameAt = now;
			this.tick(dtScale || 1);
		};
		this.rafId = window.requestAnimationFrame(loop);
	}
	setVfxEnabled(enabled) {
		this.vfxEnabled = enabled;
		if (this.spaceCanvas) this.spaceCanvas.style.display = enabled ? "block" : "none";
		if (this.fxCanvas) this.fxCanvas.style.display = enabled ? "block" : "none";
		if (enabled) this.startLoop();
		else this.pause();
	}
	resize() {
		if (typeof window === "undefined") return;
		this.width = window.innerWidth;
		this.height = window.innerHeight;
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
		for (const c of [this.spaceCanvas, this.fxCanvas]) {
			if (!c) continue;
			c.width = Math.floor(this.width * dpr);
			c.height = Math.floor(this.height * dpr);
			c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		this.buildNebulaCache();
	}
	triggerBurst(x, y, color = "#64f4df", count = 16) {
		if (!this.vfxEnabled || this.prefersReducedMotion()) return;
		const cx = x > 0 ? x : this.width * .5;
		const cy = y > 0 ? y : this.height * .45;
		this.rings.push({
			x: cx,
			y: cy,
			r: 8,
			maxR: 78,
			life: 1,
			color
		});
		this.rings.push({
			x: cx,
			y: cy,
			r: 4,
			maxR: 46,
			life: .85,
			color: "#ffffff"
		});
		for (let i = 0; i < count; i++) {
			const a = Math.PI * 2 * i / count + Math.random() * .35;
			const spd = 2.6 + Math.random() * 5.2;
			this.bursts.push({
				x: cx,
				y: cy,
				vx: Math.cos(a) * spd,
				vy: Math.sin(a) * spd,
				life: 1,
				maxLife: .5 + Math.random() * .35,
				color,
				size: 1.5 + Math.random() * 2.1
			});
		}
	}
	triggerWarpStreak() {
		if (!this.vfxEnabled || this.prefersReducedMotion()) return;
		this.warpBoost = 1;
		this.triggerBurst(this.width * .5, this.height * .45, "#b78cff", 28);
	}
	spawnFloatText(text, x, y, warn = false) {
		if (!this.floatLayer || typeof document === "undefined") return;
		const el = document.createElement("div");
		el.className = warn ? "float-pop warn" : "float-pop";
		el.textContent = text;
		el.style.left = `${x ?? this.width * .5}px`;
		el.style.top = `${y ?? this.height * .26}px`;
		this.floatLayer.appendChild(el);
		window.setTimeout(() => el.remove(), 960);
	}
	playTone(kind, sfxEnabled) {
		if (!sfxEnabled || typeof window === "undefined") return;
		try {
			const Ctor = window.AudioContext || window.webkitAudioContext;
			if (!Ctor) return;
			if (!this.audioCtx) this.audioCtx = new Ctor();
			if (this.audioCtx.state === "suspended") this.audioCtx.resume();
			const now = this.audioCtx.currentTime;
			const osc = this.audioCtx.createOscillator();
			const gain = this.audioCtx.createGain();
			osc.connect(gain);
			gain.connect(this.audioCtx.destination);
			const p = {
				click: {
					f1: 520,
					f2: 680,
					dur: .055,
					type: "triangle",
					vol: .04
				},
				scan: {
					f1: 310,
					f2: 940,
					dur: .22,
					type: "sine",
					vol: .055
				},
				launch: {
					f1: 240,
					f2: 520,
					dur: .15,
					type: "triangle",
					vol: .05
				},
				success: {
					f1: 440,
					f2: 880,
					dur: .2,
					type: "sine",
					vol: .065
				},
				warn: {
					f1: 260,
					f2: 170,
					dur: .18,
					type: "sawtooth",
					vol: .04
				},
				jump: {
					f1: 180,
					f2: 1120,
					dur: .38,
					type: "sine",
					vol: .075
				}
			}[kind];
			osc.type = p.type;
			osc.frequency.setValueAtTime(p.f1, now);
			osc.frequency.exponentialRampToValueAtTime(p.f2, now + p.dur);
			gain.gain.setValueAtTime(p.vol, now);
			gain.gain.exponentialRampToValueAtTime(.001, now + p.dur);
			osc.start(now);
			osc.stop(now + p.dur + .02);
		} catch {}
	}
	prefersReducedMotion() {
		return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	}
	tick(dtScale) {
		if (!this.vfxEnabled || this.prefersReducedMotion()) return;
		this.animTime += .04 * dtScale;
		if (this.spaceCtx) {
			const ctx = this.spaceCtx;
			ctx.clearRect(0, 0, this.width, this.height);
			if (this.nebulaCanvas) ctx.drawImage(this.nebulaCanvas, 0, 0, this.width, this.height);
			this.warpBoost = Math.max(0, this.warpBoost - .036 * dtScale);
			const speedMult = (1 + this.warpBoost * 16) * dtScale;
			for (const s of this.stars) {
				s.x -= s.z * .42 * speedMult;
				if (s.x < -12) {
					s.x = this.width + 8;
					s.y = Math.random() * this.height;
				}
				const twinkle = .8 + .2 * Math.sin(this.animTime * (.9 + s.z * 1.4) + s.phase);
				const alpha = (.24 + s.z * .56) * twinkle;
				ctx.fillStyle = `hsla(${s.hue}, ${s.sat}%, 85%, ${alpha.toFixed(3)})`;
				if (this.warpBoost > .06) {
					const streak = s.size + this.warpBoost * 34 * s.z;
					ctx.fillRect(s.x, s.y - s.size * .35, streak, Math.max(.8, s.size * .72));
				} else {
					ctx.beginPath();
					ctx.arc(s.x, s.y, s.size * .68, 0, Math.PI * 2);
					ctx.fill();
					if (s.sparkle && twinkle > .88) {
						const arm = s.size * 2.5;
						ctx.strokeStyle = `hsla(${s.hue}, ${s.sat}%, 92%, ${(alpha * .42).toFixed(3)})`;
						ctx.lineWidth = .8;
						ctx.beginPath();
						ctx.moveTo(s.x - arm, s.y);
						ctx.lineTo(s.x + arm, s.y);
						ctx.moveTo(s.x, s.y - arm);
						ctx.lineTo(s.x, s.y + arm);
						ctx.stroke();
					}
				}
			}
			for (const d of this.dust) {
				d.x += d.vx * speedMult;
				d.y += d.vy * dtScale;
				if (d.x < -6) d.x = this.width + 6;
				if (d.y < -6) d.y = this.height + 6;
				if (d.y > this.height + 6) d.y = -6;
				ctx.fillStyle = `rgba(170, 214, 224, ${d.alpha})`;
				ctx.beginPath();
				ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		if (this.fxCtx) {
			const ctx = this.fxCtx;
			ctx.clearRect(0, 0, this.width, this.height);
			for (let i = this.rings.length - 1; i >= 0; i--) {
				const ring = this.rings[i];
				ring.r += (ring.maxR - ring.r) * .22 * dtScale;
				ring.life -= .068 * dtScale;
				if (ring.life <= 0) {
					this.rings.splice(i, 1);
					continue;
				}
				ctx.save();
				ctx.globalAlpha = ring.life * .72;
				ctx.strokeStyle = ring.color;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
				ctx.stroke();
				ctx.restore();
			}
			for (let i = this.bursts.length - 1; i >= 0; i--) {
				const p = this.bursts[i];
				p.x += p.vx * dtScale;
				p.y += p.vy * dtScale;
				p.vx *= .93;
				p.vy *= .93;
				p.life -= .06 / p.maxLife * dtScale;
				if (p.life <= 0) {
					this.bursts.splice(i, 1);
					continue;
				}
				ctx.save();
				ctx.globalAlpha = Math.max(0, p.life);
				ctx.fillStyle = p.color;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size * .7, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}
		}
	}
	destroy() {
		if (this.rafId && typeof window !== "undefined") {
			window.cancelAnimationFrame(this.rafId);
			this.rafId = 0;
		}
		if (typeof window !== "undefined") window.removeEventListener("resize", this.onResize);
	}
};
var fx = new EffectsEngine();
// src/scripts/music.ts
var MUSIC_TRACKS = [
	{
		id: "dark",
		title: "Abyssal Drift",
		mood: "Dark & Mysterious",
		description: "Deep sub-bass drones, Phrygian shimmer echoes, and sparse void bells.",
		bpm: 64
	},
	{
		id: "hopeful",
		title: "Solar Horizon",
		mood: "Hopeful & Warm",
		description: "Lydian synth pads, warm pulse bass, and ascending starlight chimes.",
		bpm: 84
	},
	{
		id: "exploration",
		title: "Frontier Peak",
		mood: "Exciting Exploration",
		description: "Driving analog space-synth arpeggios, bright lead melody, and pulsing bass.",
		bpm: 112
	}
];
var TRACK_PATTERNS = {
	dark: {
		chords: [
			[
				73.42,
				110,
				155.56
			],
			[
				69.3,
				103.83,
				146.83
			],
			[
				65.41,
				98,
				146.83
			],
			[
				73.42,
				116.54,
				155.56
			]
		],
		lead: [
			293.66,
			0,
			311.13,
			0,
			261.63,
			293.66,
			0,
			220,
			233.08,
			0,
			196,
			0,
			220,
			0,
			174.61,
			0
		],
		bass: [
			73.42,
			0,
			73.42,
			0,
			69.3,
			0,
			69.3,
			0,
			65.41,
			0,
			65.41,
			0,
			73.42,
			0,
			58.27,
			0
		],
		stepSec: .468,
		padWave: "sawtooth",
		leadWave: "sine",
		cutoff: 540
	},
	hopeful: {
		chords: [
			[
				130.81,
				196,
				246.94,
				293.66
			],
			[
				146.83,
				220,
				261.63,
				329.63
			],
			[
				110,
				164.81,
				246.94,
				293.66
			],
			[
				98,
				146.83,
				196,
				246.94
			]
		],
		lead: [
			523.25,
			0,
			587.33,
			659.25,
			0,
			739.99,
			659.25,
			0,
			587.33,
			523.25,
			0,
			493.88,
			523.25,
			0,
			392,
			0
		],
		bass: [
			130.81,
			130.81,
			0,
			130.81,
			146.83,
			146.83,
			0,
			146.83,
			110,
			110,
			0,
			110,
			98,
			98,
			0,
			98
		],
		stepSec: .357,
		padWave: "triangle",
		leadWave: "triangle",
		cutoff: 1250
	},
	exploration: {
		chords: [
			[
				110,
				164.81,
				220,
				261.63
			],
			[
				87.31,
				130.81,
				174.61,
				220
			],
			[
				98,
				146.83,
				196,
				246.94
			],
			[
				130.81,
				196,
				246.94,
				293.66
			]
		],
		lead: [
			440,
			523.25,
			659.25,
			523.25,
			587.33,
			659.25,
			783.99,
			659.25,
			523.25,
			587.33,
			659.25,
			880,
			783.99,
			659.25,
			587.33,
			523.25
		],
		bass: [
			110,
			110,
			220,
			110,
			87.31,
			87.31,
			174.61,
			87.31,
			98,
			98,
			196,
			98,
			130.81,
			130.81,
			261.63,
			130.81
		],
		stepSec: .268,
		padWave: "sawtooth",
		leadWave: "sawtooth",
		cutoff: 1750
	}
};
var LOOKAHEAD_MS = 50;
var SCHEDULE_AHEAD_SEC = .18;
/**
* Web Audio API Lookahead Scheduler + Shared Filter Bus + Limiter.
* Queues notes onto the hardware audio clock ahead of time so mobile UI/animation
* work never causes rhythmic jitter or audio crackling.
*/
var SpaceMusicSynth = class {
	constructor() {
		this.ctx = null;
		this.masterGain = null;
		this.sharedFilter = null;
		this.compressor = null;
		this.timerId = 0;
		this.stepIndex = 0;
		this.nextNoteTime = 0;
		this.enabled = true;
		this.track = "hopeful";
		this.volume = .45;
		this.started = false;
	}
	configure(enabled, track, volume) {
		const trackChanged = this.track !== track;
		this.enabled = enabled;
		this.track = track;
		this.volume = Math.max(0, Math.min(1, volume));
		if (this.masterGain && this.ctx) {
			const target = this.enabled ? this.volume * .3 : 0;
			this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, .06);
		}
		if (this.sharedFilter && this.ctx) this.sharedFilter.frequency.setTargetAtTime(TRACK_PATTERNS[this.track].cutoff, this.ctx.currentTime, .12);
		if (!this.enabled) {
			this.stopLoop();
			return;
		}
		if (this.started && (trackChanged || !this.timerId)) {
			if (trackChanged) this.stepIndex = 0;
			this.startLoop();
		}
	}
	unlockAndStart() {
		if (typeof window === "undefined") return;
		try {
			const Ctor = window.AudioContext || window.webkitAudioContext;
			if (!Ctor) return;
			if (!this.ctx) {
				this.ctx = new Ctor({ latencyHint: "playback" });
				this.sharedFilter = this.ctx.createBiquadFilter();
				this.sharedFilter.type = "lowpass";
				this.sharedFilter.frequency.value = TRACK_PATTERNS[this.track].cutoff;
				this.sharedFilter.Q.value = 1.2;
				this.compressor = this.ctx.createDynamicsCompressor();
				this.compressor.threshold.value = -16;
				this.compressor.knee.value = 12;
				this.compressor.ratio.value = 4;
				this.masterGain = this.ctx.createGain();
				this.masterGain.gain.value = this.enabled ? this.volume * .3 : 0;
				this.sharedFilter.connect(this.compressor);
				this.compressor.connect(this.masterGain);
				this.masterGain.connect(this.ctx.destination);
			}
			if (this.ctx.state === "suspended") this.ctx.resume();
			this.started = true;
			if (this.enabled && !this.timerId) this.startLoop();
		} catch {}
	}
	startLoop() {
		this.stopLoop();
		if (!this.enabled || !this.ctx || !this.sharedFilter) return;
		this.nextNoteTime = this.ctx.currentTime + .04;
		this.scheduler();
		this.timerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS);
	}
	stopLoop() {
		if (this.timerId && typeof window !== "undefined") {
			window.clearInterval(this.timerId);
			this.timerId = 0;
		}
	}
	scheduler() {
		if (!this.enabled || !this.ctx || !this.sharedFilter) return;
		if (this.ctx.state !== "running") return;
		const pattern = TRACK_PATTERNS[this.track];
		if (this.nextNoteTime < this.ctx.currentTime - .5) this.nextNoteTime = this.ctx.currentTime + .04;
		while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
			this.scheduleStep(this.stepIndex, this.nextNoteTime);
			this.nextNoteTime += pattern.stepSec;
			this.stepIndex = (this.stepIndex + 1) % 64;
		}
	}
	scheduleStep(stepIndex, when) {
		const pattern = TRACK_PATTERNS[this.track];
		const step = stepIndex % 16;
		const chordIdx = Math.floor(step / 4) % pattern.chords.length;
		const stepSec = pattern.stepSec;
		if (step % 4 === 0) {
			const chord = pattern.chords[chordIdx];
			const dur = stepSec * 3.85;
			for (const freq of chord) this.scheduleVoice(freq, when, dur, pattern.padWave, .075, .14);
		}
		const bassFreq = pattern.bass[step];
		if (bassFreq > 0) this.scheduleVoice(bassFreq, when, stepSec * (this.track === "dark" ? 1.65 : .88), this.track === "dark" ? "sine" : "triangle", this.track === "exploration" ? .18 : .14, .02);
		const leadFreq = pattern.lead[step];
		if (leadFreq > 0) this.scheduleVoice(leadFreq, when, stepSec * (this.track === "exploration" ? .92 : 1.5), pattern.leadWave, this.track === "exploration" ? .11 : .085, .025);
	}
	/** Silence audio while the app is in the background. */
	suspend() {
		this.stopLoop();
		this.ctx?.suspend().catch(() => void 0);
	}
	resume() {
		if (!this.started || !this.ctx) return;
		this.ctx.resume().then(() => {
			if (this.enabled && !this.timerId) this.startLoop();
		}).catch(() => void 0);
	}
	scheduleVoice(freq, startTime, durationSec, wave, peakGain, attackSec) {
		if (!this.ctx || !this.sharedFilter) return;
		const osc = this.ctx.createOscillator();
		const env = this.ctx.createGain();
		osc.type = wave;
		osc.frequency.setValueAtTime(freq, startTime);
		env.gain.setValueAtTime(1e-4, startTime);
		env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(attackSec, durationSec * .4));
		env.gain.exponentialRampToValueAtTime(1e-4, startTime + durationSec);
		osc.connect(env);
		env.connect(this.sharedFilter);
		osc.start(startTime);
		osc.stop(startTime + durationSec + .03);
	}
};
var musicSynth = new SpaceMusicSynth();
// src/scripts/storage.ts
var DB_NAME = "starward-frontier-db";
var DB_VERSION = 1;
var STORE_SAVES = "saves";
var STORE_META = "meta";
var META_ACTIVE_SLOT = "activeSlot";
var SAVE_SLOTS = [
	"slot-1",
	"slot-2",
	"slot-3"
];
var StorageError = class extends Error {
	constructor(code, message, options) {
		super(message);
		this.name = "StorageError";
		this.code = code;
		this.slotId = options?.slotId;
		this.schemaVersion = options?.schemaVersion;
		this.cause = options?.cause;
	}
};
var memorySaves = /* @__PURE__ */ new Map();
var memoryActiveSlot = "slot-1";
var dbPromise = null;
var activeDb = null;
var dbOpenState = "unopened";
var lastStorageError = null;
var slotQueues = /* @__PURE__ */ new Map();
function getIndexedDbFactory() {
	if (typeof window !== "undefined" && typeof window.indexedDB !== "undefined") return window.indexedDB;
	if (typeof globalThis !== "undefined" && typeof globalThis.indexedDB !== "undefined") return globalThis.indexedDB;
}
function isIndexedDbSupported() {
	return getIndexedDbFactory() !== void 0;
}
function getStorageStatus() {
	if (!isIndexedDbSupported()) return {
		backend: "memory",
		persistent: false,
		supported: false,
		available: true,
		availability: "volatile-memory",
		lastError: lastStorageError
	};
	if (dbOpenState === "failed") return {
		backend: "indexeddb",
		persistent: false,
		supported: true,
		available: false,
		availability: "open-failed",
		lastError: lastStorageError
	};
	if (dbOpenState === "open" && activeDb !== null) return {
		backend: "indexeddb",
		persistent: true,
		supported: true,
		available: true,
		availability: "persistent",
		lastError: lastStorageError
	};
	return {
		backend: "indexeddb",
		persistent: false,
		supported: true,
		available: false,
		availability: "uninitialized",
		lastError: lastStorageError
	};
}
function formatErrDetail(err) {
	if (err instanceof Error) return err.message || err.name;
	if (err && typeof err === "object" && "message" in err) return String(err.message);
	return String(err ?? "Unknown storage error");
}
function invalidateDbConnection(targetDb, nextOpenState) {
	if (!targetDb || activeDb === targetDb) {
		activeDb = null;
		dbPromise = null;
		if (nextOpenState) dbOpenState = nextOpenState;
		else if (dbOpenState === "open") dbOpenState = "unopened";
	}
}
function isInvalidStateError(err) {
	if (!err || typeof err !== "object") return false;
	return ("name" in err ? String(err.name) : "") === "InvalidStateError";
}
function getSlotQueue(slotId) {
	let q = slotQueues.get(slotId);
	if (!q) {
		q = {
			tail: Promise.resolve(),
			pendingSave: null
		};
		slotQueues.set(slotId, q);
	}
	return q;
}
function enqueueSlotOperation(slotId, op) {
	const queue = getSlotQueue(slotId);
	queue.pendingSave = null;
	const run = queue.tail.then(op);
	queue.tail = run.then(() => void 0, () => void 0);
	return run;
}
function isValidSlotId(val) {
	return val === "slot-1" || val === "slot-2" || val === "slot-3";
}
function isValidPayloadShape(raw) {
	if (!raw || typeof raw !== "object") return false;
	const obj = raw;
	if (typeof obj.schemaVersion !== "number" || !Number.isFinite(obj.schemaVersion)) return false;
	if (!obj.currentSector || typeof obj.currentSector !== "object") return false;
	if (typeof obj.currentSector.depth !== "number" || !Number.isFinite(obj.currentSector.depth)) return false;
	if (typeof obj.currentSector.seed !== "number" || !Number.isFinite(obj.currentSector.seed)) return false;
	return true;
}
function obliterateLegacyStorage() {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.removeItem("starward-v2");
		window.localStorage.removeItem("starward-devtest-v1");
	} catch {}
}
function openDatabase() {
	const factory = getIndexedDbFactory();
	if (!factory) return Promise.resolve(null);
	if (dbPromise) return dbPromise;
	let shouldCache = true;
	const pending = new Promise((resolve, reject) => {
		try {
			const req = factory.open(DB_NAME, DB_VERSION);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(STORE_SAVES)) db.createObjectStore(STORE_SAVES, { keyPath: "slotId" });
				if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META);
				if (req.transaction) req.transaction.onabort = () => {
					shouldCache = false;
					invalidateDbConnection(void 0, "failed");
					const err = new StorageError("TRANSACTION_ABORTED", "IndexedDB schema upgrade transaction aborted.", { cause: req.transaction?.error ?? req.error });
					lastStorageError = err.message;
					reject(err);
				};
			};
			req.onblocked = () => {
				shouldCache = false;
				invalidateDbConnection(void 0, "failed");
				const err = new StorageError("OPEN_BLOCKED", "IndexedDB upgrade is blocked by another open tab or connection.");
				lastStorageError = err.message;
				reject(err);
			};
			req.onerror = () => {
				shouldCache = false;
				invalidateDbConnection(void 0, "failed");
				const cause = req.error;
				const err = new StorageError("OPEN_FAILED", `Failed to open IndexedDB (${formatErrDetail(cause)}).`, { cause });
				lastStorageError = err.message;
				reject(err);
			};
			req.onsuccess = () => {
				const db = req.result;
				activeDb = db;
				dbOpenState = "open";
				db.onclose = () => {
					shouldCache = false;
					invalidateDbConnection(db, "unopened");
				};
				db.onversionchange = () => {
					shouldCache = false;
					try {
						db.close();
					} catch {}
					invalidateDbConnection(db, "unopened");
				};
				lastStorageError = null;
				resolve(db);
			};
		} catch (cause) {
			shouldCache = false;
			invalidateDbConnection(void 0, "failed");
			const err = new StorageError("OPEN_FAILED", `Failed to initialize IndexedDB (${formatErrDetail(cause)}).`, { cause });
			lastStorageError = err.message;
			reject(err);
		}
	});
	dbPromise = shouldCache ? pending : null;
	return pending;
}
function idbGet(db, store, key) {
	return new Promise((resolve, reject) => {
		let settled = false;
		let hasResult = false;
		let capturedResult;
		const finishResolve = (val) => {
			if (settled) return;
			settled = true;
			resolve(val);
		};
		const finishReject = (code, message, cause) => {
			if (settled) return;
			settled = true;
			const err = new StorageError(code, message, { cause });
			lastStorageError = err.message;
			reject(err);
		};
		try {
			const tx = db.transaction(store, "readonly");
			const req = tx.objectStore(store).get(key);
			req.onerror = () => {
				const cause = req.error ?? tx.error;
				finishReject("READ_FAILED", `IndexedDB read failed for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			tx.onerror = () => {
				const cause = tx.error ?? req.error;
				finishReject("READ_FAILED", `IndexedDB read transaction failed for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			tx.onabort = () => {
				const cause = tx.error ?? req.error;
				finishReject("TRANSACTION_ABORTED", `IndexedDB read transaction aborted for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			req.onsuccess = () => {
				capturedResult = req.result;
				hasResult = true;
			};
			tx.oncomplete = () => {
				if (hasResult) finishResolve(capturedResult);
				else finishReject("READ_FAILED", `IndexedDB read transaction completed without request result for "${key}".`, tx.error);
			};
		} catch (cause) {
			if (isInvalidStateError(cause)) invalidateDbConnection(db, "unopened");
			finishReject("READ_FAILED", `IndexedDB read threw for "${key}" (${formatErrDetail(cause)}).`, cause);
		}
	});
}
function idbPut(db, store, value, key) {
	return new Promise((resolve, reject) => {
		let settled = false;
		const finishResolve = () => {
			if (settled) return;
			settled = true;
			resolve();
		};
		const finishReject = (code, message, cause) => {
			if (settled) return;
			settled = true;
			const err = new StorageError(code, message, { cause });
			lastStorageError = err.message;
			reject(err);
		};
		try {
			const tx = db.transaction(store, "readwrite");
			const os = tx.objectStore(store);
			const req = key !== void 0 ? os.put(value, key) : os.put(value);
			req.onerror = () => {
				const cause = req.error ?? tx.error;
				finishReject("WRITE_FAILED", `IndexedDB write request failed (${formatErrDetail(cause)}).`, cause);
			};
			tx.onerror = () => {
				const cause = tx.error ?? req.error;
				finishReject("WRITE_FAILED", `IndexedDB write transaction failed (${formatErrDetail(cause)}).`, cause);
			};
			tx.onabort = () => {
				const cause = tx.error ?? req.error;
				finishReject("TRANSACTION_ABORTED", `IndexedDB write transaction aborted (${formatErrDetail(cause)}).`, cause);
			};
			tx.oncomplete = () => {
				finishResolve();
			};
		} catch (cause) {
			if (isInvalidStateError(cause)) invalidateDbConnection(db);
			finishReject("WRITE_FAILED", `IndexedDB write threw (${formatErrDetail(cause)}).`, cause);
		}
	});
}
function idbDelete(db, store, key) {
	return new Promise((resolve, reject) => {
		let settled = false;
		const finishResolve = () => {
			if (settled) return;
			settled = true;
			resolve();
		};
		const finishReject = (code, message, cause) => {
			if (settled) return;
			settled = true;
			const err = new StorageError(code, message, { cause });
			lastStorageError = err.message;
			reject(err);
		};
		try {
			const tx = db.transaction(store, "readwrite");
			const req = tx.objectStore(store).delete(key);
			req.onerror = () => {
				const cause = req.error ?? tx.error;
				finishReject("DELETE_FAILED", `IndexedDB delete failed for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			tx.onerror = () => {
				const cause = tx.error ?? req.error;
				finishReject("DELETE_FAILED", `IndexedDB delete transaction failed for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			tx.onabort = () => {
				const cause = tx.error ?? req.error;
				finishReject("TRANSACTION_ABORTED", `IndexedDB delete transaction aborted for "${key}" (${formatErrDetail(cause)}).`, cause);
			};
			tx.oncomplete = () => {
				finishResolve();
			};
		} catch (cause) {
			if (isInvalidStateError(cause)) invalidateDbConnection(db);
			finishReject("DELETE_FAILED", `IndexedDB delete threw for "${key}" (${formatErrDetail(cause)}).`, cause);
		}
	});
}
async function performSaveWrite(payload) {
	const cloned = structuredClone(payload);
	const db = await openDatabase();
	if (!db) {
		memorySaves.set(cloned.slotId, cloned);
		return {
			slotId: cloned.slotId,
			backend: "memory",
			persistent: false,
			savedAt: cloned.savedAt
		};
	}
	try {
		await idbPut(db, STORE_SAVES, cloned);
	} catch (err) {
		if (err instanceof StorageError) {
			const wrapped = new StorageError(err.code, `Failed to save ${cloned.slotId}: ${err.message}`, {
				slotId: cloned.slotId,
				cause: err
			});
			lastStorageError = wrapped.message;
			throw wrapped;
		}
		throw err;
	}
	lastStorageError = null;
	memorySaves.set(cloned.slotId, structuredClone(cloned));
	return {
		slotId: cloned.slotId,
		backend: "indexeddb",
		persistent: true,
		savedAt: cloned.savedAt
	};
}
async function performSlotDelete(slotId) {
	const db = await openDatabase();
	if (!db) {
		memorySaves.delete(slotId);
		return;
	}
	try {
		await idbDelete(db, STORE_SAVES, slotId);
	} catch (err) {
		if (err instanceof StorageError) {
			const wrapped = new StorageError(err.code, `Failed to delete ${slotId}: ${err.message}`, {
				slotId,
				cause: err
			});
			lastStorageError = wrapped.message;
			throw wrapped;
		}
		throw err;
	}
	lastStorageError = null;
	memorySaves.delete(slotId);
}
async function getActiveSlotId() {
	const db = await openDatabase();
	if (!db) return memoryActiveSlot;
	const val = await idbGet(db, STORE_META, META_ACTIVE_SLOT);
	lastStorageError = null;
	if (isValidSlotId(val)) {
		memoryActiveSlot = val;
		return val;
	}
	return memoryActiveSlot;
}
async function setActiveSlotId(slotId) {
	const now = Date.now();
	const db = await openDatabase();
	if (!db) {
		memoryActiveSlot = slotId;
		return {
			slotId,
			backend: "memory",
			persistent: false,
			savedAt: now
		};
	}
	await idbPut(db, STORE_META, slotId, META_ACTIVE_SLOT);
	lastStorageError = null;
	memoryActiveSlot = slotId;
	return {
		slotId,
		backend: "indexeddb",
		persistent: true,
		savedAt: now
	};
}
async function initAndLoadActiveState(now = Date.now()) {
	obliterateLegacyStorage();
	return loadSlot(await getActiveSlotId(), now);
}
function loadSlot(slotId, now = Date.now()) {
	return enqueueSlotOperation(slotId, async () => {
		const db = await openDatabase();
		const rawFromStore = db ? await idbGet(db, STORE_SAVES, slotId) : memorySaves.get(slotId);
		const rawPayload = rawFromStore === void 0 ? void 0 : structuredClone(rawFromStore);
		if (rawPayload === void 0) {
			const fresh = createFreshState(slotId, now);
			await performSaveWrite(dehydrateState(fresh, now));
			return fresh;
		}
		if (!isValidPayloadShape(rawPayload)) {
			const err = new StorageError("CORRUPT_SAVE", `Save slot ${slotId} contains unreadable or malformed data. Existing data has been preserved.`, { slotId });
			lastStorageError = err.message;
			throw err;
		}
		if (rawPayload.schemaVersion !== 3) {
			const err = new StorageError("INCOMPATIBLE_SCHEMA", `Save slot ${slotId} uses schema v${rawPayload.schemaVersion}, expected v3. Existing save has been preserved.`, {
				slotId,
				schemaVersion: rawPayload.schemaVersion
			});
			lastStorageError = err.message;
			throw err;
		}
		let hydrated;
		try {
			hydrated = hydrateState(rawPayload, slotId, now);
		} catch (cause) {
			const err = new StorageError("CORRUPT_SAVE", `Failed to hydrate save slot ${slotId} (${formatErrDetail(cause)}). Existing data has been preserved.`, {
				slotId,
				cause
			});
			lastStorageError = err.message;
			throw err;
		}
		lastStorageError = null;
		memorySaves.set(slotId, structuredClone(rawPayload));
		return hydrated;
	});
}
function saveSlot(state, now = Date.now(), targetSlotId = state.slotId) {
	const payload = dehydrateState(state, now);
	payload.slotId = targetSlotId;
	const queue = getSlotQueue(targetSlotId);
	return new Promise((resolve, reject) => {
		if (queue.pendingSave) {
			queue.pendingSave.payload = payload;
			queue.pendingSave.waiters.push({
				resolve,
				reject
			});
			return;
		}
		const batch = {
			payload,
			waiters: [{
				resolve,
				reject
			}]
		};
		queue.pendingSave = batch;
		queue.tail = queue.tail.then(async () => {
			if (queue.pendingSave === batch) queue.pendingSave = null;
			try {
				const result = await performSaveWrite(batch.payload);
				for (const w of batch.waiters) w.resolve(result);
			} catch (err) {
				for (const w of batch.waiters) w.reject(err);
			}
		});
	});
}
function deleteSlot(slotId) {
	return enqueueSlotOperation(slotId, () => performSlotDelete(slotId));
}
async function listSaveSlots() {
	return Promise.all(SAVE_SLOTS.map((slotId) => enqueueSlotOperation(slotId, async () => {
		const db = await openDatabase();
		const backend = db ? "indexeddb" : "memory";
		const rawPayload = db ? await idbGet(db, STORE_SAVES, slotId) : memorySaves.get(slotId);
		if (rawPayload === void 0) return {
			slotId,
			exists: false,
			savedAt: 0,
			sectorDepth: 0,
			sectorName: "Empty Slot",
			darkMatter: 0,
			crewCount: 0,
			status: "empty",
			storageBackend: backend
		};
		if (!isValidPayloadShape(rawPayload)) return {
			slotId,
			exists: true,
			savedAt: 0,
			sectorDepth: 0,
			sectorName: "Corrupted Save Data",
			darkMatter: 0,
			crewCount: 0,
			status: "corrupt",
			errorMessage: "Unreadable save payload.",
			storageBackend: backend
		};
		if (rawPayload.schemaVersion !== 3) return {
			slotId,
			exists: true,
			savedAt: rawPayload.savedAt || 0,
			sectorDepth: rawPayload.currentSector.depth,
			sectorName: `Incompatible Schema (v${rawPayload.schemaVersion})`,
			darkMatter: rawPayload.darkMatter || 0,
			crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
			status: "incompatible",
			schemaVersion: rawPayload.schemaVersion,
			errorMessage: `Requires schema v3 (found v${rawPayload.schemaVersion}).`,
			storageBackend: backend
		};
		try {
			const sec = hydrateSector(rawPayload.currentSector);
			const knownSystemsCount = sec.nodes.filter((n) => n.revealed).length;
			const chartedSystemsCount = sec.nodes.filter((n) => n.charted).length;
			const totalSystemsCount = sec.nodes.length;
			const curNode = typeof rawPayload.currentNodeId === "number" ? sec.nodes.find((n) => n.id === rawPayload.currentNodeId) : sec.nodes[0];
			const currentSystemName = curNode && curNode.revealed ? curNode.name : "Helios Anchor";
			const hideBasinName = sec.depth === 1 && knownSystemsCount <= 1;
			return {
				slotId,
				exists: true,
				savedAt: rawPayload.savedAt || 0,
				sectorDepth: rawPayload.currentSector.depth,
				sectorName: hideBasinName ? currentSystemName : sec.name,
				currentSystemName,
				knownSystemsCount,
				chartedSystemsCount,
				totalSystemsCount,
				darkMatter: rawPayload.darkMatter || 0,
				crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
				status: "valid",
				schemaVersion: rawPayload.schemaVersion,
				storageBackend: backend
			};
		} catch (cause) {
			return {
				slotId,
				exists: true,
				savedAt: rawPayload.savedAt || 0,
				sectorDepth: rawPayload.currentSector.depth || 0,
				sectorName: "Corrupted Save Data",
				darkMatter: rawPayload.darkMatter || 0,
				crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
				status: "corrupt",
				errorMessage: formatErrDetail(cause),
				storageBackend: backend
			};
		}
	})));
}
// src/ui/displaySettings.ts
var TEXT_SIZE_STORAGE_KEY = "starward_text_size_v1";
var TEXT_SIZE_OPTIONS = [
	{
		id: "compact",
		label: "Compact",
		desc: "13px · High information density"
	},
	{
		id: "normal",
		label: "Normal",
		desc: "14.5px · Default balanced scale"
	},
	{
		id: "large",
		label: "Large",
		desc: "16.5px · Comfortable reading"
	},
	{
		id: "xlarge",
		label: "Extra Large",
		desc: "18.5px · High legibility"
	}
];
function isValidTextSize(value) {
	return value === "compact" || value === "normal" || value === "large" || value === "xlarge";
}
function getStoredTextSize() {
	try {
		if (typeof localStorage === "undefined") return "normal";
		const raw = localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
		return isValidTextSize(raw) ? raw : "normal";
	} catch {
		return "normal";
	}
}
function applyTextSizeToDocument(size) {
	if (typeof document !== "undefined" && document.documentElement) document.documentElement.dataset.textSize = size;
}
function setTextSizePreference(size) {
	const next = isValidTextSize(size) ? size : "normal";
	try {
		if (typeof localStorage !== "undefined") localStorage.setItem(TEXT_SIZE_STORAGE_KEY, next);
	} catch {}
	applyTextSizeToDocument(next);
	return next;
}
function initTextSizePreference() {
	const current = getStoredTextSize();
	applyTextSizeToDocument(current);
	return current;
}
// src/ui/orientation.ts
/**
* Pure orientation classifier using viewport dimensions with Screen Orientation API hint.
*/
function evaluateOrientation(width, height, screenOrientationType, mediaMatchesPortrait) {
	if (width > 0 && height > 0) {
		const isPortrait = height > width + 1;
		return {
			orientation: isPortrait ? "portrait" : "landscape",
			isPortrait,
			width,
			height
		};
	}
	if (typeof mediaMatchesPortrait === "boolean") return {
		orientation: mediaMatchesPortrait ? "portrait" : "landscape",
		isPortrait: mediaMatchesPortrait,
		width,
		height
	};
	const typePortrait = Boolean(screenOrientationType && screenOrientationType.startsWith("portrait"));
	return {
		orientation: typePortrait ? "portrait" : "landscape",
		isPortrait: typePortrait,
		width,
		height
	};
}
async function tryLockLandscapeOrientation() {
	if (typeof window === "undefined" || typeof screen === "undefined") return {
		status: "unsupported",
		message: "Orientation lock unavailable outside a browser viewport."
	};
	const orientationApi = screen.orientation;
	if (!orientationApi || typeof orientationApi.lock !== "function") return {
		status: "unsupported",
		message: "This browser does not allow script-forced rotation. Rotate your device physically to landscape."
	};
	try {
		await orientationApi.lock("landscape");
		return {
			status: "locked",
			message: "Landscape lock active."
		};
	} catch {
		return {
			status: "rejected",
			message: "Automatic rotation was blocked by the browser or requires fullscreen mode. Rotate your device physically to landscape."
		};
	}
}
/**
* Watches live orientation/resize changes, hides/disables #app during portrait orientation,
* renders the Starward rotate-device gate, attempts optional Screen Orientation lock safely,
* and restores the map interface on return to landscape.
*/
var OrientationController = class {
	constructor(options) {
		this.current = "landscape";
		this.lockMessage = "";
		this.mediaQuery = null;
		this.mounted = false;
		this.destroyed = false;
		this.handleViewportChange = () => {
			this.sync();
		};
		this.handleMediaChange = () => {
			this.sync();
		};
		this.handleGateClick = (ev) => {
			if (!ev.target?.closest("[data-action=\"attempt-landscape-lock\"]")) return;
			this.requestLandscapeLockFromGesture();
		};
		this.appRoot = options.appRoot;
		this.gateEl = options.gateEl;
		this.onRestoredLandscape = options.onRestoredLandscape;
	}
	mount() {
		if (this.mounted) {
			this.sync();
			return;
		}
		this.mounted = true;
		this.destroyed = false;
		this.renderGateHtml();
		this.gateEl.addEventListener("click", this.handleGateClick);
		window.addEventListener("resize", this.handleViewportChange, { passive: true });
		window.addEventListener("orientationchange", this.handleViewportChange, { passive: true });
		if (typeof window.matchMedia === "function") {
			this.mediaQuery = window.matchMedia("(orientation: portrait)");
			this.mediaQuery.addEventListener?.("change", this.handleMediaChange);
		}
		const initial = this.measure();
		this.applyState(initial.orientation, false);
		if (initial.isPortrait) tryLockLandscapeOrientation().then((res) => {
			if (this.destroyed || res.status === "locked") return;
			this.lockMessage = res.message;
			this.updateGateNote();
		});
	}
	destroy() {
		this.destroyed = true;
		this.mounted = false;
		this.gateEl.removeEventListener("click", this.handleGateClick);
		window.removeEventListener("resize", this.handleViewportChange);
		window.removeEventListener("orientationchange", this.handleViewportChange);
		this.mediaQuery?.removeEventListener?.("change", this.handleMediaChange);
		this.mediaQuery = null;
	}
	getCurrentOrientation() {
		return this.current;
	}
	sync() {
		if (this.destroyed) return;
		const measured = this.measure();
		if (measured.orientation !== this.current) this.applyState(measured.orientation, true);
	}
	measure() {
		return evaluateOrientation(window.innerWidth || document.documentElement.clientWidth || 0, window.innerHeight || document.documentElement.clientHeight || 0, typeof screen !== "undefined" ? screen.orientation?.type : void 0, this.mediaQuery ? this.mediaQuery.matches : void 0);
	}
	applyState(next, fromTransition) {
		this.current = next;
		const isPortrait = next === "portrait";
		document.documentElement.dataset.orientation = next;
		if (isPortrait) {
			this.appRoot.hidden = true;
			this.appRoot.setAttribute("aria-hidden", "true");
			this.appRoot.inert = true;
			this.gateEl.hidden = false;
			this.gateEl.setAttribute("aria-hidden", "false");
		} else {
			this.appRoot.hidden = false;
			this.appRoot.removeAttribute("aria-hidden");
			this.appRoot.inert = false;
			this.gateEl.hidden = true;
			this.gateEl.setAttribute("aria-hidden", "true");
			if (fromTransition) {
				this.lockMessage = "";
				this.updateGateNote();
				window.requestAnimationFrame(() => {
					if (!this.destroyed) this.onRestoredLandscape?.();
				});
			}
		}
	}
	async requestLandscapeLockFromGesture() {
		const elem = document.documentElement;
		if (!document.fullscreenElement && typeof elem.requestFullscreen === "function") try {
			await elem.requestFullscreen();
		} catch {}
		const res = await tryLockLandscapeOrientation();
		if (this.destroyed) return;
		this.lockMessage = res.message;
		this.updateGateNote();
		this.sync();
	}
	updateGateNote() {
		const noteEl = this.gateEl.querySelector("[data-bind=\"orientation-lock-msg\"]");
		if (noteEl) noteEl.textContent = this.lockMessage || "Starward is engineered for wide-viewport spacecraft instrumentation and unobstructed tactical star maps.";
	}
	renderGateHtml() {
		this.gateEl.innerHTML = `
      <div class="orientation-card">
        <div class="orientation-kicker">ATTITUDE HOLD · LANDSCAPE REQUIRED</div>
        <div class="orientation-icon" aria-hidden="true">
          <svg viewBox="0 0 120 84" width="120" height="84">
            <rect x="38" y="8" width="44" height="68" rx="7" fill="none" stroke="rgba(146,173,214,0.34)" stroke-width="1.6" stroke-dasharray="3 3"/>
            <rect x="22" y="20" width="76" height="44" rx="7" fill="rgba(10, 22, 46, 0.9)" stroke="#64f4df" stroke-width="2"/>
            <circle cx="60" cy="42" r="10" fill="none" stroke="#64f4df" stroke-width="1.4"/>
            <line x1="44" y1="42" x2="76" y2="42" stroke="#64f4df" stroke-width="1.2"/>
            <path d="M96 14 A22 22 0 0 1 108 34" fill="none" stroke="#ffb469" stroke-width="2" stroke-linecap="round"/>
            <polygon points="108,38 103,31 112,31" fill="#ffb469"/>
          </svg>
        </div>
        <h1>Rotate Device to Landscape</h1>
        <p class="dim" data-bind="orientation-lock-msg">
          Starward is engineered for wide-viewport spacecraft instrumentation and unobstructed tactical star maps.
        </p>
        <div class="orientation-actions">
          <button type="button" class="primary" data-action="attempt-landscape-lock">Switch to Landscape</button>
        </div>
        <div class="orientation-footnote">
          Simulation timers and active ship operations keep running in the background while portrait view hides bridge controls.
        </div>
      </div>
    `;
	}
};
// src/ui/flightVisuals.ts
function flightTrailStart(origin, position, length = 28) {
	const dx = position.x - origin.x;
	const dy = position.y - origin.y;
	const distance = Math.hypot(dx, dy);
	if (distance <= length || distance === 0) return origin;
	const scale = length / distance;
	return {
		x: position.x - dx * scale,
		y: position.y - dy * scale
	};
}
// src/scripts/anchorLife.ts
var ANCHOR_NPCS = {
	elenar: {
		name: "Elenar",
		role: "Chief Mechanic · Home Bay",
		lines: [
			"Coffee’s still bitter, floor’s still slick, and your mug’s waiting by the bench. Check the workshop assembly manifold before you jump.",
			"You tuned it by ear again, didn’t you? *She rolls her eyes, smiling.* Take the Survey Kit for the road—or the extra credits if your hull needs padding.",
			"Don’t look so shocked the light’s still on. Somebody has to keep a clean socket ready for when you track stardust back across my bay."
		]
	},
	kael: {
		name: "Kael",
		role: "Salvage Broker · Lantern Quarter",
		lines: ["Used to dodge security drones just to trade me bent coils. Now look at you—picking freight lanes. Check which docks are running short before you buy.", "Old parts tell honest stories, kid. Never pay Guild prices when a frontier outpost is hungry for raw ore or clean water."]
	},
	iona: {
		name: "Iona",
		role: "Hydroponics Keeper · Canopy",
		lines: ["The upper canopy shifts color when the smelters bank down for dusk. Quietest hour on Anchor, if you know where to stand.", "Out on the rim worlds, clean rations are worth more than shiny chrome. Remember where you smelled real dirt first."]
	}
};
var ANCHOR_DISCOVERIES = {
	canopy: "A weathered seed vault preserves Anchor’s first real soil samples—and someone scribbled \"keep the mint alive\" inside the lid.",
	north: "An old glass panel carries the port founders’ survey marks, worn smooth by decades of wet sleeves.",
	northfreight: "A stained freight ledger lists an abandoned supply route—and an uncollected crate of tools marked with Elenar’s old shop stamp.",
	lantern: "Inside a dented brass lantern waits a handwritten alley map, the safest shortcuts from the slums marked in faded chalk.",
	center: "A darkened brass plate marks the first colony touchdown. Someone polished the corner where workers lean while waiting on rain.",
	foundry: "A cooled casting bears the stamp of a workshop that closed before you were born—two initials filed cleanly underneath.",
	oldhab: "A sealed tin capsule holds scrawled notes from Anchor’s earliest tenants: complaints about leaks, recipes for broth, and stubborn hope.",
	south: "A pitted beacon marker records the port’s earliest departures, each name scratched by a wrench before liftoff.",
	cargo: "A crumpled shipping manifest hints at a vanished hauler that left the rim lights dark."
};
/**
* Short, warm post-launch notes waiting on the home terminal as the player explores further out.
*/
function getElenarLetter(state) {
	const discoveries = state.discoveries.length;
	const depth = state.sector.depth;
	const launched = Boolean(state.anchorProgress.story.completed || state.anchorProgress.story.flags.launched);
	const hesitated = Boolean(state.anchorProgress.story.flags.hesitated);
	const questDone = state.anchorProgress.life?.quest === "complete";
	if (!launched) return {
		subject: "Don’t forget the jacket",
		stamp: "Workshop · Bay 4",
		body: "If you’re reading this upstairs instead of checking the seal lines, I swear I’m shutting off your kettle. Coffee’s hot downstairs whenever you’re ready to talk."
	};
	if (depth >= 2 || discoveries >= 4) return {
		subject: "Heard you crossed the rim",
		stamp: `Relay ping · Sector ${depth}`,
		body: `Kael swears somebody matching your ship’s awful paint touch-ups passed a League beacon with ${discoveries} logged finds. I told him you learned to fly right—he just laughed.\n\nKeep the left manifold tight, eat real food, and stop by when you need a floor that doesn’t hum under your heels.`
	};
	if (questDone || discoveries >= 1) return {
		subject: "Your mug’s still on the shelf",
		stamp: "Workshop · After shift",
		body: `Bay 4 feels twice as wide without that hull sitting in the middle of it. I kept your cracked coffee mug right next to the calipers so I stop reaching for two.\n\nSaw your ship clear the outer lane. Proud of you, kid. Even if you still refuse to double-tape your splices.`
	};
	return {
		subject: hesitated ? "Glad you took a breath" : "First light off-world",
		stamp: "Launch Pad · Morning",
		body: hesitated ? "Took me a minute to stop staring at the empty floodlights after you lifted off. Taking an extra breath before jumping isn’t weakness—it’s how you make sure you come back.\n\nRoom’s staying yours. Lock stays oiled." : "Rain let up ten minutes after you broke haze. Typical Anchor timing. If your first jump makes the deck shiver, that’s just the manifold bragging about your tuning.\n\nWrite when you find something prettier than rust."
	};
}
function anchorEnvironment(simMs) {
	const { hour, minute, totalCycles } = getStarwardDateParts(simMs);
	return {
		daylight: Math.max(0, Math.min(1, Math.sin((hour + minute / 100 - 5) / 14 * Math.PI))),
		rain: totalCycles % 5 === 2 && (hour < 9 || hour > 15) || totalCycles % 5 === 4 && hour < 5
	};
}
function anchorNpcPositions(simMs) {
	const { hour, minute } = getStarwardDateParts(simMs);
	const schedules = {
		elenar: [
			[
				0,
				"center",
				405,
				284
			],
			[
				8,
				"center",
				382,
				526
			],
			[
				15,
				"foundry",
				405,
				565
			],
			[
				19,
				"center",
				405,
				284
			]
		],
		kael: [
			[
				0,
				"lantern",
				405,
				284
			],
			[
				6,
				"lantern",
				735,
				284
			],
			[
				14,
				"south",
				405,
				565
			],
			[
				19,
				"lantern",
				405,
				284
			]
		],
		iona: [
			[
				0,
				"canopy",
				405,
				284
			],
			[
				7,
				"north",
				735,
				284
			],
			[
				14,
				"canopy",
				405,
				565
			],
			[
				19,
				"canopy",
				405,
				284
			]
		]
	};
	return Object.keys(schedules).map((id) => {
		const schedule = schedules[id];
		let index = 0;
		for (let i = 0; i < schedule.length; i++) if (hour >= schedule[i][0]) index = i;
		const [start, district, x, y] = schedule[index], end = schedule[index + 1]?.[0] ?? 20;
		return {
			id,
			district,
			x: x + Math.round(Math.sin((hour - start + minute / 100) / Math.max(1, end - start) * Math.PI) * 12),
			y
		};
	});
}
function anchorLifeAction(state, action, npc) {
	const life = state.anchorProgress.life;
	if (action === "none" || action === "plant" || action === "lamp" || action === "rug") {
		life.furniture = action;
		return "Home furniture updated.";
	}
	if (action.startsWith("discover:")) {
		const district = action.slice(9);
		if (!ANCHOR_DISCOVERIES[district]) return "Unknown discovery.";
		life.discoveries ??= [];
		if (life.discoveries.includes(district)) return ANCHOR_DISCOVERIES[district];
		life.discoveries.push(district);
		life.xp += 10;
		return `${ANCHOR_DISCOVERIES[district]} +10 XP.`;
	}
	if (action === "accept" && life.quest === "available") {
		life.quest = "accepted";
		return "Workshop check accepted.";
	}
	if (action === "inspect" && life.quest === "accepted") {
		life.quest = "checked";
		return "Manifold checked. Report back to Elenar.";
	}
	if ((action === "report" || action === "report_cash") && npc === "elenar" && life.quest === "checked") {
		life.quest = "complete";
		life.xp += 50;
		life.relationships.elenar = Math.min(100, (life.relationships.elenar || 0) + 10);
		life.kitUnlocked = action === "report";
		state.credits += action === "report" ? 75 : 125;
		return action === "report" ? "Workshop check complete. +75 CR, +50 XP and Survey Kit unlocked." : "Workshop check complete. +125 CR and +50 XP.";
	}
	if (action === "talk" && npc) {
		life.relationships[npc] = Math.min(100, (life.relationships[npc] || 0) + 1);
		return "Conversation recorded.";
	}
	if (action === "buy_kit" && life.quest === "complete" && !life.kitUnlocked) {
		if (state.credits < 100) return "Survey Kit costs 100 CR.";
		state.credits -= 100;
		life.kitUnlocked = true;
		return "Survey Kit purchased.";
	}
	if (action === "equip" && life.kitUnlocked) {
		life.equipment = life.equipment === "standard" ? "survey_kit" : "standard";
		return `Equipped ${life.equipment === "survey_kit" ? "Survey Kit" : "standard gear"}.`;
	}
	if (action === "standard" || action === "amber" || action === "teal") {
		life.decor = action;
		return "Home furnishing updated.";
	}
	return "No change.";
}
// src/ui/html.ts
var HTML_ENTITIES = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
};
function escapeHtml(s) {
	return s.replace(/[&<>"']/g, (ch) => HTML_ENTITIES[ch]);
}
// src/ui/storyVisuals.ts
var PAINTED_ASSETS = {
	portraitElenar: "/art/portrait-elenar.jpg",
	portraitKael: "/art/portrait-kael.jpg",
	portraitPilot: "/art/portrait-pilot.jpg",
	bgSpaceHorizon: "/art/bg-space-horizon.jpg",
	sceneWorkshop: "/art/scene-workshop.jpg",
	sceneLaunchpad: "/art/scene-launchpad.jpg"
};
function getSpeakerPortraitUrl(speaker) {
	const key = speaker.trim().toLowerCase();
	if (key.includes("elenar")) return PAINTED_ASSETS.portraitElenar;
	if (key.includes("kael")) return PAINTED_ASSETS.portraitKael;
	if (key.includes("pilot") || key.includes("captain") || key === "you") return PAINTED_ASSETS.portraitPilot;
	return null;
}
function getSceneBannerUrl(sceneOrLocation) {
	const key = sceneOrLocation.trim().toLowerCase();
	if (key.includes("launch") || key.includes("pad") || key.includes("cockpit") || key.includes("south") || key.includes("cargo") || key.includes("station") || key.includes("space") || key.includes("orbit")) return PAINTED_ASSETS.sceneLaunchpad;
	return PAINTED_ASSETS.sceneWorkshop;
}
function fallbackMonogramSvg(speaker) {
	return `<svg viewBox="0 0 80 80" width="80" height="80" class="portrait-fallback" aria-hidden="true">
    <rect width="80" height="80" fill="#131d28"/>
    <circle cx="40" cy="30" r="14" fill="#253445"/>
    <path d="M16 74c3-16 14-24 24-24s21 8 24 24" fill="#1d2b3a"/>
    <text x="40" y="70" text-anchor="middle" font-family="Chakra Petch, sans-serif" font-size="14" fill="#c8a05e" font-weight="600">${escapeHtml((speaker.trim()[0] || "?").toUpperCase())}</text>
  </svg>`;
}
function renderPortraitFrame(speaker, size = "md") {
	const url = getSpeakerPortraitUrl(speaker);
	const cls = size === "sm" ? "portrait-frame portrait-sm" : "portrait-frame";
	if (!url) return `<div class="${cls}" aria-hidden="true">${fallbackMonogramSvg(speaker)}</div>`;
	return `<div class="${cls}"><img src="${url}" alt="${escapeHtml(speaker)}" loading="lazy"/></div>`;
}
function renderSceneBanner(sceneOrLocation, kicker, title, subtitle) {
	return `
    <div class="scene-banner" style="background-image:url('${getSceneBannerUrl(sceneOrLocation)}')">
      <div class="scene-banner-scrim">
        <div class="scene-banner-kicker">${escapeHtml(kicker)}</div>
        <h2 class="scene-banner-title">${escapeHtml(title)}</h2>
        ${subtitle ? `<p class="scene-banner-sub">${escapeHtml(subtitle)}</p>` : ""}
      </div>
    </div>
  `;
}
// src/ui/hud.ts
function renderHudBar(state, activeSystemNodeId, activeInterface = { kind: "none" }) {
	const cargoUsed = usedCargoWeight(state);
	const cargoMax = maxCargoCapacity(state);
	const cargoPct = cargoUsed / Math.max(1, cargoMax) * 100;
	const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
	const destNode = state.shipTravel ? state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId) : null;
	const activeSystemNode = activeSystemNodeId !== null ? state.sector.nodes.find((n) => n.id === activeSystemNodeId) : null;
	const critCount = getUnacknowledgedCriticalEvents(state).length;
	const impCount = getUnacknowledgedImportantEvents(state).length;
	const speeds = [
		{
			s: 0,
			lbl: "||"
		},
		{
			s: 1,
			lbl: "1×"
		},
		{
			s: 2,
			lbl: "2×"
		}
	];
	const dockedPoi = isDockedAt(state, curNode.id) ? curNode?.system?.pois.find((p) => p.id === state.dockedStation?.poiId) : null;
	const localFlightPoi = state.localFlight?.targetPoiId ? state.sector.nodes.find((n) => n.id === state.localFlight?.nodeId)?.system?.pois.find((p) => p.id === state.localFlight?.targetPoiId) : null;
	const localFlightCoordLabel = state.localFlight && !localFlightPoi ? state.localFlight.destinationLabel || `(${Math.round(state.localFlight.toX)}, ${Math.round(state.localFlight.toY)})` : null;
	const locationShort = state.shipTravel ? `Transit → ${destNode?.name || "System"}` : localFlightPoi ? `Approach → ${localFlightPoi.name}` : localFlightCoordLabel ? `Course → ${localFlightCoordLabel}` : activeSystemNode ? dockedPoi && activeSystemNode.id === curNode.id ? `Docked · ${dockedPoi.name}` : `S${state.sector.depth} / ${activeSystemNode.name}${activeSystemNode.id !== state.currentNodeId ? " (Remote)" : ""}` : dockedPoi ? `Docked · ${dockedPoi.name}` : `S${state.sector.depth} · ${curNode?.name || "Anchor"}`;
	const menuOpen = activeInterface.kind === "navMenu";
	const simPausedCrit = state.calendar.pausedByCriticalEvent;
	const simPausedUser = !simPausedCrit && state.calendar.speed === 0;
	const clockDisplay = simPausedCrit ? "PAUSED (CRIT)" : simPausedUser ? `|| ${formatHudClock(state.calendar.simTimeMs)}` : formatHudClock(state.calendar.simTimeMs);
	return `
    <div class="hud-left">
      <button type="button" class="hud-loc-btn ${state.shipTravel || state.localFlight ? "in-transit" : ""}" data-action="open-popup" data-popup="jump" title="Sector Navigator &amp; Active Location">
        <span class="hud-emblem" aria-hidden="true">✦</span>
        <span class="hud-loc-text">
          <span class="hud-brand-word">STARWARD</span>
          <span class="hud-loc-sub" data-bind="loc-sub">${escapeHtml(locationShort)}</span>
        </span>
      </button>
    </div>

    <div class="hud-telemetry" aria-label="Essential Ship Telemetry">
      <div class="hud-stat">
        <span class="hud-stat-label">Credits</span>
        <span class="hud-stat-val sd num" data-bind="cr">${formatNum(state.credits)}</span>
      </div>

      <button type="button" class="hud-stat-btn ${cargoPct >= 95 ? "warn-btn" : ""}" data-action="open-popup" data-popup="cargo" title="Ship Cargo Hold">
        <span class="hud-stat-label">Hold</span>
        <span class="hud-stat-val num" data-bind="cargo-hold">${cargoUsed} / ${cargoMax} t</span>
      </button>

    </div>

    <div class="hud-right">
      <div class="hud-time-cluster" aria-label="Starward Time &amp; Speed">
        <span class="hud-clock-btn ${simPausedCrit ? "danger" : simPausedUser ? "warn-btn" : ""}" title="Starward time">
          <span class="num" data-bind="sim-clock">${escapeHtml(clockDisplay)}</span>
        </span>
        <button type="button" class="hud-pause-btn ${simPausedUser ? "active" : ""}" data-action="set-speed" data-speed="${simPausedUser ? 1 : 0}" aria-label="${simPausedUser ? "Resume simulation" : "Pause simulation"}" title="${simPausedUser ? "Resume simulation" : "Pause simulation"}">${simPausedUser ? "&#9654;" : "&#10074;&#10074;"}</button>
        <details class="hud-speed-picker">
        <summary aria-label="Simulation speed">${state.calendar.speed === 0 ? "0" : state.calendar.speed}&times;</summary>
        <div class="speed-group" role="group" aria-label="Simulation Speed">
          ${speeds.filter((sp) => sp.s !== 0).map((sp) => `<button type="button" class="speed-btn ${!simPausedCrit && state.calendar.speed === sp.s ? "active" : ""}" data-action="set-speed" data-speed="${sp.s}">${sp.lbl}</button>`).join("")}
        </div>
        </details>
      </div>

      <button type="button" class="hud-alert-btn ${critCount > 0 ? "danger crit-pulse" : impCount > 0 ? "warn-btn" : ""}" data-action="open-popup" data-popup="${critCount > 0 ? "criticalAlerts" : "events"}" title="Alerts &amp; Log">
        <span>Log</span>
        ${critCount > 0 ? `<span class="hud-count crit">${critCount}!</span>` : impCount > 0 ? `<span class="hud-count">${impCount}</span>` : ""}
      </button>

      <button type="button" class="hud-menu-btn ${menuOpen ? "active" : "primary"}" data-action="toggle-nav-menu" aria-expanded="${menuOpen ? "true" : "false"}" title="Open Ship &amp; Sector Menu">
        <span>${menuOpen ? "Close" : "Menu"}</span>
      </button>
    </div>
  `;
}
function renderImportantBanner(state) {
	const critCount = getUnacknowledgedCriticalEvents(state).length;
	if (critCount > 0) return `
      <div class="important-banner crit">
        <span><b>CRITICAL (${critCount}):</b> Sim auto-paused pending review.</span>
        <button type="button" class="danger banner-btn" data-action="open-popup" data-popup="criticalAlerts">Review &amp; Resume</button>
      </div>
    `;
	return "";
}
function renderMapEdgeControls(state, activeSystemNodeId, zoom) {
	return `
    ${activeSystemNodeId !== null ? "<div class=\"map-view-navigation\"><button type=\"button\" data-action=\"exit-system\">&larr; Sector Map</button></div>" : ""}
    ${activeSystemNodeId === state.currentNodeId ? "<div class=\"map-view-navigation flight-key-hint\">WASD / arrows · steer</div>" : ""}
    ${activeSystemNodeId === state.currentNodeId && state.localFlight ? "<div class=\"map-view-navigation\"><button type=\"button\" data-action=\"cancel-local-flight\">All Stop</button></div>" : ""}
    <div class="map-sector-label"><span>Sector ${String(state.sector.depth).padStart(2, "0")}</span><strong>${escapeHtml(state.sector.name)}</strong></div>
    <div class="map-zoom-controls" aria-label="Map zoom controls">
      <button type="button" data-action="zoom-out" title="Zoom out">&minus;</button>
      <button type="button" data-action="zoom-reset" title="Reset camera" data-bind="zoom-level">${zoom.toFixed(1)}&times;</button>
      <button type="button" data-action="zoom-in" title="Zoom in">+</button>
    </div>
  `;
}
// src/ui/mapViewport.ts
var DEFAULT_BASE_W = 900;
var DEFAULT_BASE_H = 520;
var MIN_ZOOM = .85;
var MAX_ZOOM = 4.5;
var LONG_PRESS_MS = 460;
var POINTER_MOVE_TOLERANCE_PX = 8;
/**
* Vector SVG camera controller supporting Android 2-finger pinch-to-zoom,
* smooth 1-finger panning with bounded slack, wheel zoom, reliable touch long-press,
* and orientation-safe resize syncing.
*/
var MapViewportController = class {
	constructor() {
		this.zoom = 1;
		this.cx = DEFAULT_BASE_W / 2;
		this.cy = DEFAULT_BASE_H / 2;
		this.pointers = /* @__PURE__ */ new Map();
		this.pointerStart = /* @__PURE__ */ new Map();
		this.lastPinchDist = 0;
		this.dragMoved = false;
		this.suppressClickUntil = 0;
		this.stageEl = null;
		this.zoomReadoutEl = null;
		this.longPressHandler = null;
		this.longPressTimer = null;
		this.longPressRingTimer = null;
		this.longPressPointerId = null;
		this.longPressOrigin = null;
		this.longPressTarget = null;
		this.longPressRingEl = null;
		this.onStagePointerDown = (e) => this.onPointerDown(e);
		this.onStagePointerMove = (e) => this.onPointerMove(e);
		this.onStagePointerUp = (e) => this.onPointerUp(e);
		this.onStageContextMenu = (e) => {
			if (this.stageEl && this.stageEl.contains(e.target)) e.preventDefault();
		};
		this.onStageWheel = (e) => {
			if (!this.stageEl || !this.stageEl.contains(e.target)) return;
			if (e.target?.closest?.(".anchor-world-view, .planet-surface-view")) return;
			e.preventDefault();
			this.cancelLongPress();
			const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
			this.zoomAroundClientPoint(factor, e.clientX, e.clientY);
		};
	}
	getBaseDims() {
		const svg = this.stageEl?.querySelector(".map-svg");
		const bw = Number(svg?.dataset.baseW || DEFAULT_BASE_W);
		const bh = Number(svg?.dataset.baseH || DEFAULT_BASE_H);
		return {
			baseW: Number.isFinite(bw) && bw > 0 ? bw : DEFAULT_BASE_W,
			baseH: Number.isFinite(bh) && bh > 0 ? bh : DEFAULT_BASE_H
		};
	}
	bindStage(stageEl) {
		this.unbindStage();
		this.stageEl = stageEl;
		stageEl.addEventListener("pointerdown", this.onStagePointerDown);
		stageEl.addEventListener("pointermove", this.onStagePointerMove);
		stageEl.addEventListener("pointerup", this.onStagePointerUp);
		stageEl.addEventListener("pointercancel", this.onStagePointerUp);
		stageEl.addEventListener("wheel", this.onStageWheel, { passive: false });
		stageEl.addEventListener("contextmenu", this.onStageContextMenu);
	}
	unbindStage() {
		this.cancelLongPress();
		this.clearLongPressRing();
		if (!this.stageEl) return;
		this.stageEl.removeEventListener("pointerdown", this.onStagePointerDown);
		this.stageEl.removeEventListener("pointermove", this.onStagePointerMove);
		this.stageEl.removeEventListener("pointerup", this.onStagePointerUp);
		this.stageEl.removeEventListener("pointercancel", this.onStagePointerUp);
		this.stageEl.removeEventListener("wheel", this.onStageWheel);
		this.stageEl.removeEventListener("contextmenu", this.onStageContextMenu);
		this.pointers.clear();
		this.pointerStart.clear();
		this.lastPinchDist = 0;
		this.dragMoved = false;
		this.stageEl = null;
	}
	setLongPressHandler(handler) {
		this.longPressHandler = handler;
	}
	setZoomReadoutElement(el) {
		this.zoomReadoutEl = el;
	}
	shouldSuppressClick(now = Date.now()) {
		return now < this.suppressClickUntil;
	}
	getZoom() {
		return this.zoom;
	}
	reset() {
		const { baseW, baseH } = this.getBaseDims();
		this.zoom = 1;
		this.cx = baseW / 2;
		this.cy = baseH / 2;
		this.applyToStage();
	}
	recalculateOnResize() {
		this.applyToStage();
	}
	zoomBy(factor) {
		const svg = this.stageEl?.querySelector(".map-svg");
		if (!svg) return;
		const rect = svg.getBoundingClientRect();
		this.zoomAroundClientPoint(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
	}
	clientToWorld(clientX, clientY) {
		const { baseW, baseH } = this.getBaseDims();
		const rect = (this.stageEl?.querySelector(".map-svg"))?.getBoundingClientRect();
		if (!rect || rect.width <= 0 || rect.height <= 0) return {
			worldX: Math.round(this.cx),
			worldY: Math.round(this.cy)
		};
		const viewW = baseW / this.zoom;
		const viewH = baseH / this.zoom;
		const minX = this.cx - viewW / 2;
		const minY = this.cy - viewH / 2;
		const worldX = minX + (clientX - rect.left) / rect.width * viewW;
		const worldY = minY + (clientY - rect.top) / rect.height * viewH;
		return {
			worldX: Number(Math.max(0, Math.min(baseW, worldX)).toFixed(1)),
			worldY: Number(Math.max(0, Math.min(baseH, worldY)).toFixed(1))
		};
	}
	applyToStage() {
		if (!this.stageEl) return;
		const svg = this.stageEl.querySelector(".map-svg");
		if (!svg) return;
		const { baseW, baseH } = this.getBaseDims();
		this.clampCamera(baseW, baseH);
		const w = baseW / this.zoom;
		const h = baseH / this.zoom;
		const x = this.cx - w / 2;
		const y = this.cy - h / 2;
		svg.setAttribute("viewBox", `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
		this.stageEl.style.setProperty("--map-zoom", this.zoom.toFixed(2));
		this.stageEl.classList.toggle("map-zoomed-deep", this.zoom >= 1.65);
		const readout = this.zoomReadoutEl?.querySelector("[data-bind=\"zoom-level\"]") || this.stageEl.querySelector("[data-bind=\"zoom-level\"]");
		if (readout) readout.textContent = `${this.zoom.toFixed(1)}×`;
	}
	clampCamera(baseW, baseH) {
		this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom));
		const viewW = baseW / this.zoom;
		const viewH = baseH / this.zoom;
		const slackX = 110;
		const slackY = 75;
		const minCx = Math.min(baseW / 2, viewW / 2 - slackX);
		const maxCx = Math.max(baseW / 2, baseW - viewW / 2 + slackX);
		const minCy = Math.min(baseH / 2, viewH / 2 - slackY);
		const maxCy = Math.max(baseH / 2, baseH - viewH / 2 + slackY);
		this.cx = Math.max(minCx, Math.min(maxCx, this.cx));
		this.cy = Math.max(minCy, Math.min(maxCy, this.cy));
	}
	zoomAroundClientPoint(factor, clientX, clientY) {
		const svg = this.stageEl?.querySelector(".map-svg");
		if (!svg) return;
		const rect = svg.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const { baseW, baseH } = this.getBaseDims();
		const oldZoom = this.zoom;
		const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oldZoom * factor));
		if (Math.abs(newZoom - oldZoom) < .001) return;
		const nx = (clientX - rect.left) / rect.width - .5;
		const ny = (clientY - rect.top) / rect.height - .5;
		const worldX = this.cx + nx * (baseW / oldZoom);
		const worldY = this.cy + ny * (baseH / oldZoom);
		this.zoom = newZoom;
		this.cx = worldX - nx * (baseW / newZoom);
		this.cy = worldY - ny * (baseH / newZoom);
		this.applyToStage();
	}
	cancelLongPress() {
		if (this.longPressTimer !== null) {
			clearTimeout(this.longPressTimer);
			this.longPressTimer = null;
		}
		this.longPressPointerId = null;
		this.longPressOrigin = null;
		this.longPressTarget = null;
	}
	clearLongPressRing() {
		if (this.longPressRingTimer !== null) {
			clearTimeout(this.longPressRingTimer);
			this.longPressRingTimer = null;
		}
		if (this.longPressRingEl) {
			this.longPressRingEl.remove?.();
			this.longPressRingEl = null;
		}
	}
	showLongPressFeedback(clientX, clientY) {
		this.clearLongPressRing();
		if (!this.stageEl || typeof document === "undefined" || !document.createElement) return;
		const rect = this.stageEl.getBoundingClientRect?.();
		if (!rect) return;
		const ring = document.createElement("div");
		ring.className = "map-longpress-ring";
		ring.setAttribute("aria-hidden", "true");
		ring.style.left = `${(clientX - rect.left).toFixed(1)}px`;
		ring.style.top = `${(clientY - rect.top).toFixed(1)}px`;
		this.stageEl.appendChild(ring);
		this.longPressRingEl = ring;
		this.longPressRingTimer = setTimeout(() => {
			this.clearLongPressRing();
		}, 640);
	}
	onPointerDown(e) {
		const target = e.target;
		if (target?.closest?.(".anchor-world-view, .planet-surface-view")) return;
		if (target?.closest?.("button")) return;
		if (e.pointerType === "mouse" && e.button !== 0) return;
		this.pointers.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
		this.pointerStart.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
		this.dragMoved = false;
		if (this.pointers.size >= 2) {
			this.cancelLongPress();
			if (this.pointers.size === 2) this.lastPinchDist = this.computePinchDistance();
			return;
		}
		if (this.pointers.size === 1 && this.longPressHandler) {
			this.cancelLongPress();
			const pointerId = e.pointerId;
			this.longPressPointerId = pointerId;
			this.longPressOrigin = {
				clientX: e.clientX,
				clientY: e.clientY
			};
			this.longPressTarget = target;
			this.longPressTimer = setTimeout(() => {
				if (this.longPressPointerId !== pointerId || this.pointers.size !== 1 || this.dragMoved || !this.longPressOrigin || !this.stageEl) return;
				const { clientX, clientY } = this.longPressOrigin;
				const pressTarget = this.longPressTarget;
				this.cancelLongPress();
				this.suppressClickUntil = Date.now() + 480;
				this.showLongPressFeedback(clientX, clientY);
				const { worldX, worldY } = this.clientToWorld(clientX, clientY);
				this.longPressHandler?.({
					clientX,
					clientY,
					worldX,
					worldY,
					target: pressTarget
				});
			}, LONG_PRESS_MS);
		}
	}
	onPointerMove(e) {
		const prev = this.pointers.get(e.pointerId);
		if (!prev) return;
		const dxPx = e.clientX - prev.x;
		const dyPx = e.clientY - prev.y;
		this.pointers.set(e.pointerId, {
			x: e.clientX,
			y: e.clientY
		});
		if (this.pointers.size >= 2) {
			this.cancelLongPress();
			if (this.pointers.size === 2) {
				const dist = this.computePinchDistance();
				if (this.lastPinchDist > 0 && dist > 0) {
					const pts = [...this.pointers.values()];
					const midX = (pts[0].x + pts[1].x) / 2;
					const midY = (pts[0].y + pts[1].y) / 2;
					this.zoomAroundClientPoint(dist / this.lastPinchDist, midX, midY);
					this.dragMoved = true;
				}
				this.lastPinchDist = dist;
			}
			return;
		}
		if (this.pointers.size === 1) {
			const start = this.pointerStart.get(e.pointerId) || prev;
			const totalDist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
			if (totalDist >= POINTER_MOVE_TOLERANCE_PX) this.cancelLongPress();
			if (totalDist < POINTER_MOVE_TOLERANCE_PX && !this.dragMoved) return;
			const svg = this.stageEl?.querySelector(".map-svg");
			if (!svg) return;
			const rect = svg.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			const { baseW, baseH } = this.getBaseDims();
			const worldPerPxX = baseW / this.zoom / rect.width;
			const worldPerPxY = baseH / this.zoom / rect.height;
			this.cx -= dxPx * worldPerPxX;
			this.cy -= dyPx * worldPerPxY;
			this.dragMoved = true;
			this.applyToStage();
		}
	}
	onPointerUp(e) {
		this.pointers.delete(e.pointerId);
		this.pointerStart.delete(e.pointerId);
		if (e.pointerId === this.longPressPointerId || this.pointers.size !== 1) this.cancelLongPress();
		if (this.pointers.size < 2) this.lastPinchDist = 0;
		if (this.dragMoved) {
			this.suppressClickUntil = Date.now() + 140;
			this.dragMoved = false;
		}
	}
	computePinchDistance() {
		const pts = [...this.pointers.values()];
		if (pts.length < 2) return 0;
		return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
	}
};
// src/ui/navMenu.ts
function renderNavMenuHtml(state, activeSystemNodeId) {
	const cargoUsed = usedCargoWeight(state);
	const cargoMax = maxCargoCapacity(state);
	const officers = countOfficers(state);
	const enlisted = countEnlistedCrew(state);
	const offCap = maxOfficerSlots(state);
	const crewCap = maxCrewSlots(state);
	const fleetCap = maxFleetSlots(state);
	const jumpInfo = sectorJumpDarkMatterPreview(state);
	const warpSpecs = getWarpDriveSpecs(state);
	const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
	const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
	const revealedCount = state.sector.nodes.filter((n) => n.revealed).length;
	const menuItem = (title, meta, actionAttrs, tone = "default") => `
    <button type="button" class="nav-tile ${tone !== "default" ? `tone-${tone}` : ""}" ${actionAttrs}>
      <span class="nav-tile-title">${title}</span>
      <span class="nav-tile-meta num">${meta}</span>
    </button>
  `;
	return `
    <div class="nav-head-row">
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Ship &amp; Chart</div>
          <h2>Menu</h2>
        </div>
        <button type="button" class="popup-close" data-action="close-overlay">Map</button>
      </div>
    </div>

    <div class="nav-status-line num">
      <span>Data <b>${formatNum(state.data)}</b></span>
      <span>Dark Matter <b style="color:var(--purple)">${formatNum(state.darkMatter)}</b></span>
      <span>Probes <b>${freeProbes}/${maxActiveProbes(state)}</b></span>
      <span>Jump <b>${warpSpecs.maxRangeLy} LY</b></span>
    </div>

    <div class="nav-groups">
      <section class="nav-group">
        <div class="nav-group-title">Navigate &amp; Explore</div>
        <div class="nav-tile-grid">
          ${menuItem("Sector Map &amp; Jump", `Sector ${state.sector.depth}/${state.unlockedSectorDepth} · ${jumpInfo.chartedCount}/2 Charted`, "data-action=\"open-popup\" data-popup=\"jump\"", jumpInfo.chartedCount >= 2 ? "accent" : "default")}
          ${menuItem(`Current System: ${escapeHtml(curNode.name)}`, `${revealedCount}/${state.sector.nodes.length} Revealed · Scans &amp; Sites`, `data-action="inspect-node" data-node="${curNode.id}"`)}
${state.activeCardRun ? `          ${menuItem("Active Expedition", `In progress: ${escapeHtml(state.activeCardRun.sourceLabel)}`, "data-action=\"open-popup\" data-popup=\"cards\"", "warn")}` : ""}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Cargo &amp; Logistics</div>
        <div class="nav-tile-grid">
          ${menuItem("Cargo Hold &amp; Storage", `${cargoUsed}/${cargoMax}t · ${state.shipTravel ? "Locked in Transit" : "Ready to transfer"}`, "data-action=\"open-popup\" data-popup=\"cargo\"")}
        </div>
      </section>

      <section class="nav-group">
        <details class="nav-disclosure" data-nav-section="crew">
        <summary class="nav-group-title">Crew, Operations &amp; Standing</summary>
        <div class="nav-tile-grid">
          ${menuItem("Crew Roster", `${officers}/${offCap} Officers · ${enlisted}/${crewCap} Crew`, "data-action=\"open-popup\" data-popup=\"crew\"")}
          ${menuItem("Factions &amp; Standing", `League ${state.reputation.league} · Guild ${state.reputation.guild} · Syn ${state.reputation.syndicate}`, "data-action=\"open-popup\" data-popup=\"factions\"")}
${state.fleet.length > 0 ? `          ${menuItem("Fleet Hangar", `${state.fleet.length}/${fleetCap} Ships`, "data-action=\"open-popup\" data-popup=\"fleet\"")}` : ""}
        </div>
        </details>
      </section>

      <section class="nav-group">
        <details class="nav-disclosure" data-nav-section="records">
        <summary class="nav-group-title">Records &amp; Settings</summary>
        <div class="nav-tile-grid">
          ${menuItem("Discoveries", `${state.discoveries.length} Logged`, "data-action=\"open-popup\" data-popup=\"codex\" data-codex-tab=\"discoveries\"")}
          ${menuItem("Captain’s Log", `${state.feed.length} Recent Entries`, "data-action=\"open-popup\" data-popup=\"codex\" data-codex-tab=\"feed\"")}
          ${menuItem("Save, Audio &amp; Settings", `Slot ${state.slotId.replace("slot-", "")} Active`, "data-action=\"open-popup\" data-popup=\"codex\" data-codex-tab=\"settings\"")}
        </div>
        </details>
      </section>
    </div>
  `;
}
// src/scripts/settlements.ts
var FIRST_NAMES = [
	"Maren",
	"Tomas",
	"Darek",
	"Nia",
	"Hector",
	"Sora",
	"Bram",
	"Lin",
	"Oren",
	"Kira",
	"Vance",
	"Tessa"
];
var LAST_NAMES = [
	"Voss",
	"Kerr",
	"Mendez",
	"Okafor",
	"Sato",
	"Halvors",
	"Bain",
	"Cade",
	"Reyes",
	"Noel",
	"Tarn",
	"Pike"
];
var ARCHETYPE_DETAILS = {
	Mining: {
		label: "Mining Boomtown",
		mottos: ["Dust pays the bills; water keeps you alive.", "Deep veins, short shifts, louder rigs."],
		sceneKey: "workshop",
		roles: [
			"Rig Foreman",
			"Ore Broker",
			"Shift Mechanic"
		]
	},
	Industrial: {
		label: "Foundry Port",
		mottos: ["If it burns clean, it wasn’t forged here.", "Hot steel, cold rain, steady contracts."],
		sceneKey: "workshop",
		roles: [
			"Bay Chief",
			"Salvage Broker",
			"Hull Welder"
		]
	},
	Agrarian: {
		label: "Agrarian Dome",
		mottos: ["Under cracked glass, green still holds.", "Soil over steel every season."],
		sceneKey: "launchpad",
		roles: [
			"Dome Warden",
			"Seed Trader",
			"Water Engineer"
		]
	},
	Research: {
		label: "Research Enclave",
		mottos: ["Measure twice. Launch when the static clears.", "Quiet instruments hear the deep rim."],
		sceneKey: "launchpad",
		roles: [
			"Field Archivist",
			"Sensor Tech",
			"Supply Clerk"
		]
	},
	Orbital: {
		label: "Orbital Trade Port",
		mottos: ["Every hold passes through; few stay empty.", "Fair rates for punctual captains."],
		sceneKey: "launchpad",
		roles: [
			"Portmaster",
			"Dock Broker",
			"Fuel Steward"
		]
	},
	Medical: {
		label: "Medical Station",
		mottos: ["Clean air, steady hands, honest ledgers.", "No ship turns away with an empty medbay."],
		sceneKey: "launchpad",
		roles: [
			"Med Officer",
			"Supply Broker",
			"Dock Warden"
		]
	},
	Frontier: {
		label: "Frontier Port",
		mottos: ["Last warm lantern before the deep dark.", "Patches hold longer when you weld them yourself."],
		sceneKey: "launchpad",
		roles: [
			"Portmaster",
			"Salvage Broker",
			"Fuel Hand"
		]
	},
	Refinery: {
		label: "Refinery Station",
		mottos: ["Crack the rock, bottle the spark.", "No sparks near the lower tanks."],
		sceneKey: "workshop",
		roles: [
			"Reactor Lead",
			"Tank Broker",
			"Dock Mechanic"
		]
	},
	Outpost: {
		label: "Frontier Outpost",
		mottos: ["Small lights hold back a wide dark.", "Built by hand. Held by grit."],
		sceneKey: "launchpad",
		roles: [
			"Site Steward",
			"Comms Hand",
			"Supply Runner"
		]
	}
};
function buildMarketReason(poi, fallbackLabel) {
	const market = poi.station?.market || poi.hub?.market;
	if (!market) return `${fallbackLabel} living off local reserves — survey deposits or settle a foothold to unlock regular freight.`;
	const produces = market.produces.slice(0, 2).map((id) => getGoodDef(id).name);
	const consumes = market.consumes.slice(0, 2).map((id) => getGoodDef(id).name);
	if (produces.length && consumes.length) return `Local crews turn out cheap ${produces.join(" & ")}, but are paying high for ${consumes.join(" & ")}.`;
	if (produces.length) return `Surplus ${produces.join(" & ")} stacked along the docks — good spot to load cheap before jumping.`;
	if (consumes.length) return `Dock warehouses are running thin on ${consumes.join(" & ")} — haulers get top rates here.`;
	return `Balanced stocks at this ${fallbackLabel.toLowerCase()} — check neighboring docks for sharper spreads.`;
}
function buildRumor(archetype, marketReason, rng) {
	const pool = [
		marketReason,
		`Keep your hull lights low past the outer buoys — freighters have been spotting salvage drifting silent.`,
		`A tired hauler captain left half a ledger behind saying remote rim stations pay double when a shift burns dry.`,
		archetype === "Mining" || archetype === "Industrial" ? `One rig boss told me his crews work double shifts whenever fresh rations hit the bay.` : `Dock hands always remember captains who haul what’s actually needed instead of dumping scrap.`
	];
	return pool[Math.floor(rng() * pool.length)];
}
/**
* Generates a reproducible, atmospheric settlement profile for any civilized planet hub or station.
*/
function generateSettlementProfile(poi, sectorSeed, nodeId) {
	const rng = mulberry32(hashSeed(`${sectorSeed}:${nodeId}:${poi.id}:settlement`));
	const key = poi.station?.specialty || poi.hub?.archetype || "Outpost";
	const meta = ARCHETYPE_DETAILS[key] || ARCHETYPE_DETAILS.Outpost;
	const motto = meta.mottos[Math.floor(rng() * meta.mottos.length)];
	const marketReason = buildMarketReason(poi, meta.label);
	const usedNames = /* @__PURE__ */ new Set();
	const pickName = () => {
		for (let i = 0; i < 8; i++) {
			const name = `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
			if (!usedNames.has(name)) {
				usedNames.add(name);
				return name;
			}
		}
		return "J. Mercer";
	};
	const contacts = meta.roles.slice(0, 2).map((role, idx) => ({
		name: pickName(),
		role,
		speakerKey: idx === 1 ? "kael" : "local",
		rumor: idx === 0 ? marketReason : buildRumor(key, marketReason, rng)
	}));
	return {
		archetypeLabel: meta.label,
		motto,
		marketReason,
		sceneKey: meta.sceneKey,
		contacts
	};
}
// src/ui/panels.ts
function isShipStationedAt(state, nodeId) {
	return !state.shipTravel && state.currentNodeId === nodeId;
}
function getRemoteActionReason(state, nodeName) {
	if (state.shipTravel) {
		const dest = state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId);
		return `Flagship is currently in warp transit${dest ? ` toward ${dest.name}` : ""}. Wait for arrival.`;
	}
	return `Requires Flagship stationed in ${nodeName}.`;
}
function getUnreservedGoodQty(state, goodId) {
	const held = Math.max(0, Math.floor(state.cargo[goodId] || 0));
	const reserved = Math.max(0, Math.floor(state.shipReservedCargo?.[goodId] || 0));
	return Math.max(0, held - reserved);
}
function arrowBtn(detailKey, currentDetail, label = "Inspect details") {
	const open = currentDetail === detailKey;
	return `<button type="button" class="arrow-expand-btn ${open ? "active" : ""}" data-action="toggle-detail" data-detail="${escapeHtml(detailKey)}" aria-expanded="${open ? "true" : "false"}" aria-label="${escapeHtml(label)}" title="Expand telemetry detail">${open ? "▼" : "▶"}</button>`;
}
function renderDetailCloseHeader(kicker, kickerStyle = "") {
	return `
    <div class="detail-drawer-head">
      <div class="popup-kicker"${kickerStyle ? ` style="${kickerStyle}"` : ""}>${kicker}</div>
      <button type="button" class="drawer-close" data-action="close-detail" aria-label="Close detail panel">✕</button>
    </div>
  `;
}
function wrapWithDrawer(mainHtml, drawerHtml) {
	if (!drawerHtml) return {
		html: mainHtml,
		hasDrawer: false
	};
	return {
		hasDrawer: true,
		html: `
      <div class="popup-split">
        <div class="popup-main">${mainHtml}</div>
        <aside class="detail-drawer" aria-label="Expanded Detail Panel">${drawerHtml}</aside>
      </div>
    `
	};
}
function getGoodExpectedOutputText(recipe) {
	switch (recipe.id) {
		case "ship_reactor_repair": return "Output: Core Restored (0% Damage)";
		case "ship_reactor_output": return "Output: +7 MW Reactor Capacity";
		case "ship_reactor_efficiency": return "Output: Lower Reserve Drain";
		case "ship_distributor_up": return "Output: +8 MW Bus Delivery";
		case "ship_reserve_up": return "Output: +55 MWs Battery Reserve";
		case "ship_warp_range_up": return "Output: +3.8 LY Warp Range";
		case "ship_scanner_array_up": return "Output: +3.5 LY Scan Range";
		case "ship_cargo_mod_up": return "Output: +14t Flagship Hold";
		case "outpost_cargo_module": return "Output: +16u Outpost Storage";
		case "outpost_process_ore": return "Output: +1 Ferronium → Outpost Storage";
		case "research_telemetry_pack": return "Output: +24 Research Data";
		default: return "Output: Facility Completion";
	}
}
function getRecipeDestinationLabel(recipe) {
	if (recipe.locationKind === "ship") return "Flagship Systems / Hold";
	if (recipe.locationKind === "outpost") return "Outpost Local Storage";
	return "Station Operations / Research";
}
function renderProductionRecipeCard(state, recipe, facilityPoi, facilityCaps, atCurrentSystem, targetNodeId, options = {}) {
	const el = evaluateRecipeEligibility(state, recipe, facilityPoi, facilityCaps, atCurrentSystem, targetNodeId);
	const invView = getLocationInventoryView(state, recipe.locationKind === "ship" ? { kind: "ship" } : recipe.locationKind === "outpost" && facilityPoi ? {
		kind: "outpost",
		depth: state.sector.depth,
		nodeId: targetNodeId,
		poiId: facilityPoi.id
	} : facilityPoi ? {
		kind: "station",
		depth: state.sector.depth,
		nodeId: targetNodeId,
		poiId: facilityPoi.id
	} : { kind: "ship" });
	const matChips = [];
	if (recipe.creditsCost > 0) {
		const ok = state.credits >= recipe.creditsCost;
		matChips.push(`<span class="prod-mat-chip ${ok ? "ok" : "missing"}"><b class="num">${formatNum(state.credits)}/${formatNum(recipe.creditsCost)}</b> CR</span>`);
	}
	if ((recipe.dataCost || 0) > 0) {
		const reqData = recipe.dataCost || 0;
		const ok = state.data >= reqData;
		matChips.push(`<span class="prod-mat-chip ${ok ? "ok" : "missing"}"><b class="num">${state.data}/${reqData}</b> Data</span>`);
	}
	for (const [gid, reqQty] of Object.entries(recipe.materials)) {
		const def = getGoodDef(gid);
		const avail = invView ? getAvailableQtyAtLocation(invView, gid) : 0;
		const ok = avail >= reqQty;
		matChips.push(`<span class="prod-mat-chip ${ok ? "ok" : "missing"}">${goodIconSvg(gid, 13)}<b class="num">${avail}/${reqQty}</b> ${escapeHtml(def.name)}</span>`);
	}
	const reqCapText = recipe.requiredCapabilities.map((c) => CAPABILITY_LABELS[c]).join(" · ");
	const statusChip = el.canStartNow ? "<span class=\"state-chip on\">READY</span>" : el.canScheduleFuture ? "<span class=\"state-chip off\">CREDITS/DATA</span>" : "<span class=\"state-chip crit\">BLOCKED</span>";
	const actionsHtml = options.showSchedule ? `
      <button type="button" class="${el.canStartNow ? "primary" : ""}" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ""} data-offset="0" ${el.canStartNow ? "" : "disabled"}>Now</button>
      <button type="button" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ""} data-offset="${STARWARD_HOUR_MS}" ${el.canScheduleFuture ? "" : "disabled"}>+1h</button>
      <button type="button" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ""} data-offset="${STARWARD_CYCLE_MS}" ${el.canScheduleFuture ? "" : "disabled"}>+1C</button>
    ` : `<button type="button" class="${el.canStartNow ? "primary" : ""}" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ""} data-offset="0" ${el.canStartNow ? "" : "disabled"}>Start</button>`;
	return `
    <div class="prod-card">
      <div class="prod-card-head">
        <div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b>${escapeHtml(recipe.title)}</b>
            ${statusChip}
            <span class="dim num" style="font-size:0.74rem">${formatStarwardDuration(recipe.durationSimMs)}</span>
          </div>
          <div class="dim" style="font-size:0.76rem;margin-top:2px">${escapeHtml(getGoodExpectedOutputText(recipe))} · Dest: ${escapeHtml(getRecipeDestinationLabel(recipe))}</div>
        </div>
        <div class="prod-card-actions">${actionsHtml}</div>
      </div>
      <div class="prod-mats-row">${matChips.join("")}</div>
      ${!el.canStartNow && el.missingReasons[0] ? `<div class="dim" style="font-size:0.75rem;color:var(--warn)">${escapeHtml(el.missingReasons[0])}</div>` : `<div class="dim" style="font-size:0.74rem">Source: ${escapeHtml(el.materialSourceLabel)} · Req: ${escapeHtml(reqCapText)}</div>`}
      <details class="prod-card-details">
        <summary>Operation Specs &amp; Restrictions</summary>
        <div class="dim" style="font-size:0.76rem;padding-top:4px">${escapeHtml(recipe.description)}${recipe.prereqDesc ? ` · Prereq: ${escapeHtml(recipe.prereqDesc)}.` : ""}</div>
      </details>
    </div>
  `;
}
function renderGoodDetailDrawer(state, goodId, extraHtml = "") {
	const def = getGoodDef(goodId);
	const held = state.cargo[goodId] || 0;
	const free = getUnreservedGoodQty(state, goodId);
	const hoarded = getTotalHoardedQty(state, goodId);
	const cornered = isMarketCornered(state, goodId);
	const hubProducers = Object.entries(HUB_CHAINS).filter(([, chain]) => chain.produces.includes(goodId)).map(([name]) => `${name} Hub`);
	const stationProducers = Object.entries(STATION_CHAINS).filter(([, chain]) => chain.produces.includes(goodId)).map(([name]) => `${name} Station`);
	const producersList = [...hubProducers, ...stationProducers];
	const hubConsumers = Object.entries(HUB_CHAINS).filter(([, chain]) => chain.consumes.includes(goodId)).map(([name]) => `${name} Hub`);
	const stationConsumers = Object.entries(STATION_CHAINS).filter(([, chain]) => chain.consumes.includes(goodId)).map(([name]) => `${name} Station`);
	const consumersList = [...hubConsumers, ...stationConsumers];
	const relatedRecipes = ACTIVITY_RECIPES.filter((r) => (r.materials[goodId] || 0) > 0 || r.id === "outpost_process_ore" && goodId === "ferronium");
	const stockLocations = listAllLocationInventories(state).filter((v) => (v.held[goodId] || 0) > 0).map((v) => {
		const q = Math.floor(v.held[goodId] || 0);
		const avail = getAvailableQtyAtLocation(v, goodId);
		const accessTag = v.kind === "ship" ? "Active Hold" : v.reachableForTransfer ? "Transfer Ready" : "Remote / Locked";
		return `<div class="dim" style="font-size:0.78rem">• <b>${escapeHtml(v.label)}:</b> <span class="num">${q}</span> (${avail} free · ${accessTag})</div>`;
	});
	const catLabel = def.category === "mineral" ? "Mineral Resource" : "Trade Commodity";
	return `
    ${renderDetailCloseHeader("Commodity Codex &amp; Logistics Intel")}
    <h3 style="display:flex;align-items:center;gap:6px">${goodIconSvg(def.id, 20)}<span>${escapeHtml(def.name)}</span></h3>
    <div class="dim" style="font-size:0.76rem;margin-bottom:6px">${escapeHtml(def.classification)} · ${catLabel} · ${def.weight}t/unit · Rarity ${def.rarity}</div>
    <div class="dim" style="margin:6px 0">${escapeHtml(def.description)}</div>
    <div class="stat-grid" style="grid-template-columns:1fr 1fr">
      <div class="stat-tile"><span>Base Value</span><b class="num">${def.baseCredits} CR</b></div>
      <div class="stat-tile"><span>Ship Hold / Hoard</span><b class="num">${free}${held > free ? `/${held}` : ""} · ${hoarded}</b></div>
    </div>
    <div class="dim" style="font-size:0.8rem;margin:6px 0"><b>Origin:</b> ${escapeHtml(def.origin)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px"><b>Production Method:</b> ${escapeHtml(def.productionMethod)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px"><b>Applications:</b> ${escapeHtml(def.usage)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px">
      <b>Industrial Processing:</b> ${goodId === "stardust_ore" ? "Smelted 2× Stardust Ore → 1× Ferronium at an Ore Refinery or Settled Outpost" : def.category === "mineral" ? "Processed in powered Facilities (Foundry / Electronics / Assay Lab) or traded at Commodity Markets" : "Traded at Markets, supplied to crew, or consumed by Facility recipes"}
    </div>
    <div class="dim" style="font-size:0.78rem;margin-bottom:6px">
      <b>Produced By:</b> ${producersList.length ? escapeHtml(producersList.join(", ")) : "Field extraction / refinery"}<br/>
      <b>Consumed By:</b> ${consumersList.length ? escapeHtml(consumersList.join(", ")) : "Specialist contracts"}
    </div>
    ${relatedRecipes.length > 0 ? `<div class="dim" style="font-size:0.78rem;margin-bottom:6px"><b>Facility Recipes:</b> ${relatedRecipes.map((r) => `${escapeHtml(r.title)} (${r.id === "outpost_process_ore" && goodId === "ferronium" ? "produces 1×" : `uses ${r.materials[goodId]}×`})`).join(" · ")}</div>` : ""}
    ${stockLocations.length > 0 ? `<div class="stat-tile" style="margin-top:6px"><span>Known Stored Stock</span>${stockLocations.join("")}</div>` : ""}
    <div class="stat-tile" style="margin-top:6px">
      <span>Cornering Status</span>
      <b style="color:${cornered ? "#ffb469" : "#9ec5ff"}">${cornered ? "MONOPOLY SURGE ACTIVE" : `Need ${INITIAL_PRICES.economy.monopolyStockThreshold}+ Hoarded`}</b>
    </div>
    ${extraHtml}
  `;
}
function renderOverlayControls(backLabel, closeLabel = "Close", allowClose = true, closeAction = "close-overlay") {
	const backBtn = backLabel ? `<button type="button" class="overlay-back-btn" data-action="overlay-back">← ${escapeHtml(backLabel)}</button>` : "";
	const closeBtn = allowClose ? `<button type="button" class="popup-close" data-action="${escapeHtml(closeAction)}">${escapeHtml(closeLabel)}</button>` : "";
	if (!backBtn && !closeBtn) return "";
	return `<div class="overlay-head-controls">${backBtn}${closeBtn}</div>`;
}
function renderContextDrawerHtml(state, selection, now = Date.now(), activeSystemNodeId = null) {
	if (!selection) return "";
	const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
	const warpSpecs = getWarpDriveSpecs(state);
	const shipPos = getFlagshipSectorPosition(state);
	if (selection.kind === "flagship") {
		const destNode = state.shipTravel ? state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId) : null;
		const travelPct = state.shipTravel ? Math.min(100, Math.round(state.shipTravel.elapsedMs / Math.max(1, state.shipTravel.durationMs) * 100)) : 0;
		const localPos = getFlagshipLocalPosition(state);
		const dockedPoi = isDockedAt(state, curNode.id) ? curNode.system?.pois.find((p) => p.id === state.dockedStation?.poiId) : void 0;
		const activeLocalFlight = !state.shipTravel && state.localFlight?.nodeId === curNode.id ? state.localFlight : null;
		const localTargetPoi = activeLocalFlight?.targetPoiId ? curNode.system?.pois.find((p) => p.id === activeLocalFlight.targetPoiId) : void 0;
		const localTargetCoord = activeLocalFlight && !localTargetPoi ? activeLocalFlight.destinationLabel || `(${Math.round(activeLocalFlight.toX)}, ${Math.round(activeLocalFlight.toY)})` : null;
		const localPct = activeLocalFlight ? Math.min(100, Math.round(activeLocalFlight.elapsedMs / Math.max(1, activeLocalFlight.durationMs) * 100)) : 0;
		const cargoUsed = usedCargoWeight(state);
		const cargoMax = maxCargoCapacity(state);
		const locationLabel = state.shipTravel ? `In Warp Transit (${travelPct}%)` : localTargetPoi ? `Approaching ${escapeHtml(localTargetPoi.name)} (<span class="num" data-bind="local-flight-pct">${localPct}%</span>)` : localTargetCoord ? `Course to ${escapeHtml(localTargetCoord)} (<span class="num" data-bind="local-flight-pct">${localPct}%</span>)` : dockedPoi ? `Docked · ${escapeHtml(dockedPoi.name)}` : `${escapeHtml(curNode.name)} System`;
		const summaryLine = state.shipTravel ? `Warping toward <b>${escapeHtml(destNode?.name || "destination")}</b>. Docking, local surveys, and cargo transfers resume upon arrival.` : localTargetPoi ? `Sublight thrusters engaged toward <b>${escapeHtml(localTargetPoi.name)}</b> inside <b>${escapeHtml(curNode.name)}</b>.` : localTargetCoord ? `Sublight course plotted to local coordinates <b class="num">${escapeHtml(localTargetCoord)}</b> inside <b>${escapeHtml(curNode.name)}</b>.` : dockedPoi ? `Moored at <b>${escapeHtml(dockedPoi.name)}</b> in <b>${escapeHtml(curNode.name)}</b>. Station markets and warehouse storage are accessible. Undock to maneuver or warp.` : `Holding local position (<span class="num">${Math.round(localPos.x)}, ${Math.round(localPos.y)}</span>) in <b>${escapeHtml(curNode.name)}</b> (${escapeHtml(state.sector.name)}).`;
		return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">Flagship Telemetry · Tier ${state.ship.hullTier}</div>
          <h3>Starward Flagship</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Location Status</span><b>${locationLabel}</b></div>
        <div class="stat-tile"><span>Cargo Hold</span><b class="num">${cargoUsed}/${cargoMax}t</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">${summaryLine}</p>
      <div class="drawer-actions">
        ${dockedPoi ? `<button type="button" class="primary" data-action="undock-station">Undock from ${escapeHtml(dockedPoi.name)}</button>` : ""}
        ${activeLocalFlight ? `<button type="button" class="warn-btn" data-action="cancel-local-flight">Cancel Course (All Stop)</button>` : ""}
        <button type="button" data-action="open-popup" data-popup="cargo" data-push-back="true">Cargo Hold &amp; Transfers</button>
        <button type="button" data-action="open-popup" data-popup="crew" data-push-back="true">Crew Roster</button>
        ${!state.shipTravel && curNode.entered ? `<button type="button" data-action="enter-system" data-node="${curNode.id}">Open ${escapeHtml(curNode.name)} System Map</button>` : ""}
        <button type="button" data-action="open-popup" data-popup="jump" data-push-back="true">Sector Navigator &amp; Jump</button>
      </div>
    `;
	}
	if (selection.kind === "empty") {
		const sysNodeId = selection.nodeId ?? activeSystemNodeId;
		const sysNode = sysNodeId !== null ? state.sector.nodes.find((n) => n.id === sysNodeId && n.system) : void 0;
		if (sysNode) {
			const coordCheck = validateSystemCoordinates(selection.worldX, selection.worldY);
			const isHere = !state.shipTravel && state.currentNodeId === sysNode.id;
			const dockedHere = isHere && isDockedAt(state, sysNode.id);
			const enginesPowered = true;
			const localPos = getFlagshipLocalPosition(state);
			const distPx = isHere ? Math.round(Math.hypot(selection.worldX - localPos.x, selection.worldY - localPos.y)) : null;
			const activeFlight = isHere && state.localFlight?.nodeId === sysNode.id ? state.localFlight : null;
			const canPlot = Boolean(coordCheck.valid && isHere && !dockedHere && enginesPowered);
			const blockReason = !coordCheck.valid ? coordCheck.reason || "Coordinates are outside navigable system boundaries." : state.shipTravel ? "Flagship is currently in sector warp transit. Wait for arrival before plotting local coordinates." : !isHere ? `Flagship is currently in ${curNode.name}. Warp to ${sysNode.name} first to fly to these coordinates.` : dockedHere ? "Flagship is docked. Undock from your station before engaging sublight thrusters." : "";
			const coordLabel = `${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}`;
			return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${escapeHtml(sysNode.name)} · Free Navigation</div>
            <h3>Local System Coordinates</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Selected Point</span><b class="num">${coordLabel}</b></div>
          <div class="stat-tile"><span>From Flagship</span><b class="num">${distPx !== null ? `${distPx}u` : "Remote System"}</b></div>
          <div class="stat-tile"><span>Navigable Bounds</span><b class="num" style="color:${coordCheck.valid ? "var(--accent)" : "var(--warn)"}">${coordCheck.valid ? "Valid Sector Space" : "Out of Bounds"}</b></div>
          <div class="stat-tile"><span>Sublight Drive</span><b style="color:var(--accent)">Online</b></div>
        </div>
        <p class="dim" style="font-size:0.82rem">Open space inside <b>${escapeHtml(sysNode.name)}</b>. Plot a direct sublight course to hold position at these exact coordinates.</p>
        ${blockReason ? `<div class="warn-callout">${escapeHtml(blockReason)}</div>` : ""}
        <div class="drawer-actions">
          ${dockedHere ? `<button type="button" data-action="undock-station">Undock from Station</button>` : ""}
          <button type="button" class="${canPlot ? "primary" : ""}" data-action="fly-coords" data-node="${sysNode.id}" data-x="${selection.worldX}" data-y="${selection.worldY}" ${canPlot ? "" : "disabled"}>
            ${activeFlight ? `Reroute Here (${coordLabel})${distPx !== null ? ` · ${distPx}u` : ""}` : `Plot Course (${coordLabel})${distPx !== null ? ` · ${distPx}u` : ""}`}
          </button>
          ${activeFlight ? `<button type="button" class="warn-btn" data-action="cancel-local-flight">Cancel Active Course</button>` : ""}
          <button type="button" data-action="select-flagship">Inspect Flagship</button>
        </div>
      `;
		}
		const distLy = calculateDistanceLy(shipPos.x, shipPos.y, selection.worldX, selection.worldY);
		return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">Deep Space Telemetry</div>
          <h3>Sector Coordinates</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Sector Grid</span><b class="num">${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}</b></div>
        <div class="stat-tile"><span>From Flagship</span><b class="num">${distLy} LY</b></div>
        <div class="stat-tile"><span>Warp Reach</span><b class="num" style="color:${distLy <= warpSpecs.maxRangeLy ? "var(--accent)" : "var(--warn)"}">${distLy <= warpSpecs.maxRangeLy ? "In Warp Range" : `${warpSpecs.maxRangeLy} LY Max`}</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">Open interstellar space in <b>${escapeHtml(state.sector.name)}</b>. Warp Drive locks onto revealed star beacons; enter a star system map to plot free sublight coordinates.</p>
      <div class="drawer-actions">
        ${!state.shipTravel && curNode.entered ? `<button type="button" class="primary" data-action="enter-system" data-node="${curNode.id}">Enter ${escapeHtml(curNode.name)} System Map</button>` : ""}
        <button type="button" data-action="select-flagship">Inspect Flagship</button>
      </div>
    `;
	}
	if (selection.kind === "neighbor") {
		const marker = state.sector.neighborMarkers?.find((m) => m.id === selection.markerId);
		if (!marker || !marker.discovered) return "";
		const inTransit = Boolean(state.shipTravel);
		const canReach = !inTransit && marker.distanceLy <= warpSpecs.maxRangeLy;
		const disabledReason = inTransit ? "Flagship is currently in warp transit. Wait for arrival before jumping sectors." : marker.distanceLy > warpSpecs.maxRangeLy ? `Requires ${marker.distanceLy} LY warp range (Flagship max ${warpSpecs.maxRangeLy} LY). Upgrade Warp Drive.` : "";
		return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker" style="color:var(--purple)">Outer Sector Beacon</div>
          <h3>${escapeHtml(marker.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Destination</span><b>Sector ${marker.targetDepth}</b></div>
        <div class="stat-tile"><span>Jump Distance</span><b class="num">${marker.distanceLy} LY</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">Cross the outer basin rim into Sector ${marker.targetDepth}. Progress in ${escapeHtml(state.sector.name)} is saved intact.</p>
      ${disabledReason ? `<div class="warn-callout">${escapeHtml(disabledReason)}</div>` : ""}
      <div class="drawer-actions">
        <button type="button" class="${canReach ? "primary" : ""}" data-action="warp-neighbor" data-marker="${escapeHtml(marker.id)}" ${canReach ? "" : "disabled"}>
          Jump to Sector ${marker.targetDepth} (${marker.distanceLy} LY)
        </button>
      </div>
    `;
	}
	if (selection.kind === "node") {
		const node = state.sector.nodes.find((n) => n.id === selection.nodeId);
		if (!node || !node.revealed) return "";
		const isHere = node.id === curNode.id && !state.shipTravel;
		const isInbound = state.shipTravel?.toNodeId === node.id;
		const dockedBeforeWarp = isDockedAt(state, curNode.id);
		const distLy = calculateDistanceLy(shipPos.x, shipPos.y, node.x, node.y);
		const inWarpRange = distLy <= warpSpecs.maxRangeLy;
		const canWarp = !isHere && !isInbound && !dockedBeforeWarp && inWarpRange;
		const sys = node.system;
		const configLabel = sys.centralConfig === "black_hole" ? "Black Hole Accretion" : sys.centralConfig === "ternary" ? "Ternary Star" : sys.isBinary ? "Binary Star" : "Single Star";
		const warpDisabledReason = isHere ? "Flagship currently stationed in this system." : isInbound ? "Flagship currently flying toward this system." : dockedBeforeWarp ? "Undock from your current station before engaging Warp Drive." : !inWarpRange ? `Too far: ${distLy} LY > ${warpSpecs.maxRangeLy} LY max range. Hop via closer system or upgrade Warp Drive.` : "";
		const moonsCount = node.entered ? sys.pois.filter((p) => p.kind === "moon").length : node.moons;
		const stationPoi = node.entered ? sys.pois.find((p) => p.kind === "base" && p.station) : void 0;
		const anomHtml = node.charted && node.anomaly && !node.anomaly.resolved ? `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">
             <b>Anomaly: ${escapeHtml(node.anomaly.title)}</b>
             <div class="dim" style="font-size:0.78rem;margin:4px 0">${escapeHtml(node.anomaly.description)}</div>
             ${!isHere ? `<div class="dim" style="font-size:0.75rem;color:var(--warn)">${escapeHtml(getRemoteActionReason(state, node.name))}</div>` : ""}
             ${node.anomaly.choices.map((c) => `<button type="button" style="width:100%;margin-top:5px;text-align:left;font-size:0.78rem" data-action="resolve-anomaly" data-node="${node.id}" data-choice="${escapeHtml(c.id)}" ${isHere ? "" : "disabled"}>
                   <b>${escapeHtml(c.label)}</b> · ${escapeHtml(c.detail)}
                 </button>`).join("")}
           </div>` : "";
		return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.biome)} · ${node.entered ? configLabel : "Unentered Signal"}</div>
          <h3>${escapeHtml(node.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Distance</span><b class="num">${isHere ? "0.0 LY (Here)" : isInbound ? `${distLy} LY (Inbound)` : `${distLy} LY`}</b></div>
        <div class="stat-tile"><span>Warp Range</span><b class="num" style="color:${inWarpRange ? "var(--accent)" : "var(--warn)"}">${warpSpecs.maxRangeLy} LY max</b></div>
        <div class="stat-tile"><span>System State</span><b>${isInbound ? "Approaching" : node.entered ? "Entered" : "Discovered"}</b></div>
        <div class="stat-tile"><span>Satellites</span><b>${node.entered ? `${sys.pois.filter((p) => p.kind === "planet").length}P · ${moonsCount}M` : "Uncharted"}</b></div>
      </div>
      ${warpDisabledReason && !isHere ? `<div class="warn-callout">${escapeHtml(warpDisabledReason)}</div>` : ""}
      ${anomHtml}
      <div class="drawer-actions">
        ${!isHere && !isInbound && dockedBeforeWarp ? `<button type="button" data-action="undock-station">Undock from Current Station</button>` : ""}
        ${!isHere && !isInbound ? `<button type="button" class="${canWarp ? "primary" : ""}" data-action="warp-system" data-node="${node.id}" ${canWarp ? "" : "disabled"}>
                 Fly to ${escapeHtml(node.name)} (${distLy} LY)
               </button>` : ""}
        <button type="button" class="${isHere ? "primary" : ""}" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? "" : "disabled"} title="${node.entered ? "Open Local System Map" : "Arrive here first to enter this system"}">
          ${isHere ? `Open ${escapeHtml(node.name)} System Map` : node.entered && !state.shipTravel ? `Open ${escapeHtml(node.name)} System Map` : "Arrive First to Enter System"}
        </button>
        ${stationPoi && isHere && isDockedAt(state, node.id, stationPoi.id) ? `<button type="button" data-action="open-popup" data-popup="cargo" data-target="station:${state.sector.depth}:${node.id}:${escapeHtml(stationPoi.id)}" data-push-back="true">
                 Transfer Station Storage
               </button>` : ""}
        <button type="button" data-action="inspect-node" data-node="${node.id}" data-push-back="true">Full Ops &amp; Probes</button>
      </div>
    `;
	}
	if (selection.kind === "poi") {
		const node = state.sector.nodes.find((n) => n.id === selection.nodeId);
		const poi = node && getOrbitalPoi(node, selection.poiId, state.calendar.simTimeMs);
		if (!node || !poi) return "";
		const isHere = isShipStationedAt(state, node.id);
		const remoteReason = getRemoteActionReason(state, node.name);
		const dockedHere = isDockedAt(state, node.id, poi.id);
		const dockedElsewhere = isDockedAt(state, node.id) && !dockedHere;
		const flyingHere = state.localFlight?.nodeId === node.id && state.localFlight.targetPoiId === poi.id;
		const flyingOther = Boolean(state.localFlight && !flyingHere);
		const inApproach = isWithinApproachRange(state, node.id, poi.id);
		const inDockRange = poi.kind === "base" ? isWithinDockingRange(state, node.id, poi.id) : false;
		const distPx = getDistanceToPoi(state, node.id, poi.id);
		const rangeLimit = poi.kind === "base" ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
		const withinOpRange = poi.kind === "base" ? inDockRange : inApproach;
		const flyPct = flyingHere && state.localFlight ? Math.min(100, Math.round(state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs) * 100)) : 0;
		const canOperateLocal = isHere && !dockedElsewhere && !state.localFlight && inApproach;
		const poiAccessBanner = !isHere ? `<div class="warn-callout">${escapeHtml(remoteReason)}</div>` : flyingHere ? `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>) — operations unlock on arrival.</div>` : dockedElsewhere ? `<div class="warn-callout">Currently docked at another station. Undock before flying to ${escapeHtml(poi.name)}.</div>` : poi.kind === "base" && !dockedHere ? !inDockRange ? `<div class="warn-callout">Distance ${Math.round(distPx ?? 0)}u (docking range ${rangeLimit}u). Fly within range before docking.</div>` : `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">Within docking range (${Math.round(distPx ?? 0)}u / ${rangeLimit}u). Dock to access station services &amp; storage.</div>` : poi.kind !== "base" && !inApproach ? `<div class="warn-callout">Distance ${Math.round(distPx ?? 0)}u (approach range ${rangeLimit}u). Fly within approach range to interact.</div>` : "";
		const localFlightBtn = !isHere || dockedHere ? "" : dockedElsewhere ? `<button type="button" data-action="undock-station">Undock from Current Station</button>` : flyingHere ? `<button type="button" disabled>Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>)</button>` : !withinOpRange ? `<button type="button" class="primary" data-action="fly-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" >
                 ${`Fly to ${escapeHtml(poi.name)} (${Math.round(distPx ?? 0)}u)`}
               </button>` : "";
		if (poi.kind === "moon" || poi.kind === "planet") {
			const exploredLabel = poi.explored ? "Surveyed" : "Unsurveyed";
			const parentPlanet = poi.parentPlanetId ? node.system.pois.find((p) => p.id === poi.parentPlanetId) : void 0;
			const hub = poi.hub;
			const marketAccess = hub ? evaluateMarketAccess(state, node.id, poi.id) : null;
			const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
			const activeMission = state.missions.find((m) => m.scope === "system" && m.nodeId === node.id && m.poiId === poi.id);
			const probeCount = poi.probeSurveyCount ?? (poi.probeSurveyed ? 1 : 0);
			const probeStatusText = activeMission ? `${activeMission.kind === "crew" ? "Crew" : "Probe"} En Route (${formatDuration(Math.max(0, (activeMission.endTime - now) / 1e3))})` : probeCount > 0 ? `Recon Complete (${probeCount}×)` : "Not Yet Probed";
			const installationsLabel = !poi.installationsRevealed && !hub?.outpostSettled ? "Unknown (Survey Reveals)" : hub?.outpostSettled ? `Outpost Lv.${hub.outpostLevel}${commercialKnown ? ` · ${hub.archetype} Hub` : ""}` : commercialKnown && hub ? `${hub.archetype} Hub` : "No Pre-Existing Market";
			const marketStatusText = commercialKnown && hub ? marketAccess?.allowed ? `Open (${formatNum(hub.market.creditReserve ?? 900)} CR Liquidity)` : marketAccess?.reason || "Locked" : poi.explored ? "None Discovered" : "Unconfirmed";
			const bodyDescription = !poi.explored && poi.kind === "planet" ? `Uncharted planet in ${node.name}. Survey up close to uncover deposits, settlements, or markets.` : commercialKnown && hub ? generateSettlementProfile(poi, state.sector.seed, node.id).marketReason : poi.description;
			hub && !hub.outpostSettled && canOperateLocal && state.credits >= INITIAL_PRICES.outpost.settleCredits && getUnreservedGoodQty(state, "rations") >= INITIAL_PRICES.outpost.settleRations && (getUnreservedGoodQty(state, "water"), INITIAL_PRICES.outpost.settleWater);
			hub?.outpostSettled && getLocationInventoryView(state, {
				kind: "outpost",
				depth: state.sector.depth,
				nodeId: node.id,
				poiId: poi.id
			});
			hub?.outpostSettled && getOutpostCapabilities(poi);
			hub?.outpostSettled && ACTIVITY_RECIPES.filter((r) => r.locationKind === "outpost");
			const deposits = poi.deposits || [];
			const depositSummaryHtml = deposits.length > 0 ? `<div class="stat-tile" style="margin:6px 0">
               <span>Natural Deposits (${deposits.length})</span>
               ${deposits.map((d) => {
				if (!poi.explored && d.surveyState === "unscanned") return `<div class="dim" style="font-size:0.76rem">• Unsurveyed Geological Vein — run Surface Survey</div>`;
				const gName = getGoodDef(d.resourceId).name;
				const badge = d.depleted ? `<span class="state-chip crit">DEPLETED</span>` : `<span class="num">${d.remainingQuantity}/${d.initialQuantity}u</span>`;
				return `<div class="dim" style="font-size:0.76rem;display:flex;justify-content:space-between;gap:6px"><span>• ${escapeHtml(gName)} (Q${d.quality})</span>${badge}</div>`;
			}).join("")}
             </div>` : "";
			(poi.facilities || []).filter((f) => f.activeJob && f.activeJob.status !== "completed").length;
			return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${poi.kind === "moon" ? `Moon of ${escapeHtml(parentPlanet?.name || node.name)}` : "Planetary Body"} · (${Math.round(poi.x)}, ${Math.round(poi.y)})</div>
            <h3>${escapeHtml(poi.name)}</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Surface Survey</span><b style="color:${poi.explored ? "var(--accent)" : "var(--warn)"}">${exploredLabel}</b></div>
          <div class="stat-tile"><span>Installations</span><b>${escapeHtml(installationsLabel)}</b></div>
          <div class="stat-tile"><span>Probe Recon</span><b style="color:${probeCount > 0 ? "var(--accent)" : "var(--dim)"}">${escapeHtml(probeStatusText)}</b></div>
          <div class="stat-tile"><span>Resource Potential</span><b class="num">x${poi.yieldMult} · +${poi.dataBonus} Data</b></div>
          ${commercialKnown && hub ? `<div class="stat-tile" style="grid-column:span 2"><span>Commercial Market</span><b style="font-size:0.82rem;color:${marketAccess?.allowed ? "var(--accent)" : "var(--dim)"}">${escapeHtml(marketStatusText)}</b></div>` : ""}
        </div>
        ${depositSummaryHtml}
        
        <p class="dim" style="font-size:0.82rem">${escapeHtml(bodyDescription)}</p>
        ${poiAccessBanner}
        <div class="drawer-actions">
          ${localFlightBtn}
          ${poi.explored ? `<div class="stat-tile"><span>Surface Survey Status</span><b style="color:var(--accent)">Survey Complete · Initial samples logged</b></div>` : `<button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="explore-celestial" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? "" : "disabled"}>
                   Survey Surface &amp; Collect Samples (+${poi.dataBonus} Data)
                 </button>`}
          <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">
            ${commercialKnown ? "Open Hub Market &amp; Reconnaissance" : "Open Surface Intel &amp; Probe Dispatch"}
          </button>
          
          
        </div>
        
      `;
		}
		if (poi.kind === "base" && poi.station) {
			const st = poi.station;
			const isAnchor = isHeliosAnchorStation(state.sector.depth, node.id, poi.id);
			const caps = getStationCapabilities(poi);
			const stView = getLocationInventoryView(state, {
				kind: "station",
				depth: state.sector.depth,
				nodeId: node.id,
				poiId: poi.id
			});
			const dockCdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (st.level - 1) * 2);
			const dockRem = st.lastDockAt > 0 ? Math.max(0, Math.ceil((st.lastDockAt + dockCdSec * 1e3 - now) / 1e3)) : 0;
			ACTIVITY_RECIPES.filter((r) => r.locationKind === "station");
			const canDockBtn = isHere && !dockedElsewhere && !flyingHere && !flyingOther && inDockRange;
			const stFacilities = poi.facilities || [];
			const stPower = poi.locationPower;
			const stRunning = stFacilities.filter((f) => f.activeJob && f.activeJob.status === "running").length;
			const storageRightLabel = isAnchor ? "League Leased Starter" : st.claimed ? "Player Owned" : stView?.storageRights === "withdraw_only" ? "Withdraw Only (Unclaimed)" : "Locked (Unclaimed)";
			const settlement = generateSettlementProfile(poi, state.sector.seed, node.id);
			const leadContact = settlement.contacts[0];
			return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${escapeHtml(settlement.archetypeLabel)} · Mk.${st.level}${dockedHere ? " · DOCKED" : ""}</div>
            <h3>${escapeHtml(poi.name)}</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="settlement-drawer-note">
          <p class="settlement-motto">“${escapeHtml(settlement.motto)}”</p>
          <p class="dim" style="font-size:0.78rem;margin:4px 0 0">${escapeHtml(settlement.marketReason)}</p>
          ${leadContact ? `<div class="dim" style="font-size:0.73rem;margin-top:4px">Contact: <b>${escapeHtml(leadContact.name)}</b> · ${escapeHtml(leadContact.role)}</div>` : ""}
        </div>
        <div class="cap-strip">
          ${caps.map((c) => `<span class="cap-tag">${escapeHtml(CAPABILITY_LABELS[c])}</span>`).join("")}
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Station Storage</span><b class="num">${stView ? `${stView.usedCapacity}/${stView.maxCapacity}u` : "N/A"}</b><div class="dim" style="font-size:0.72rem">${escapeHtml(storageRightLabel)}</div></div>
          <div class="stat-tile"><span>Docking &amp; Power</span><b>${dockedHere ? "Docked" : st.claimed ? "Owned" : isAnchor ? "League Starter" : "Neutral Dock"}</b><div class="dim num" style="font-size:0.72rem">${stPower ? `${stPower.allocatedMw}/${stPower.supplyMw} MW · ${stFacilities.length} Fac (${stRunning} Run)` : `${stFacilities.length} Facilities`}</div></div>
        </div>
        ${poiAccessBanner}
        <div class="drawer-actions">
          ${localFlightBtn}
          ${dockedHere ? `<button type="button" class="primary" data-action="undock-station">Undock from ${escapeHtml(poi.name)}</button>
                 <button type="button" data-action="dock-station" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${dockRem > 0 ? "disabled" : ""}>
                   ${dockRem > 0 ? `Recharge Bay Cooling (${dockRem}s)` : "Repair Hull &amp; Recharge Warp"}
                 </button>` : `<button type="button" class="${canDockBtn ? "primary" : ""}" data-action="dock-station" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canDockBtn ? "" : "disabled"}>
                   ${!isHere ? "Dock at Station (Remote)" : !inDockRange ? "Dock at Station (Approach First)" : dockRem > 0 ? "Dock at Station (No Recharge)" : "Dock &amp; Recharge"}
                 </button>`}
          <button type="button" data-action="open-popup" data-popup="cargo" data-target="station:${state.sector.depth}:${node.id}:${escapeHtml(poi.id)}" data-push-back="true" ${dockedHere ? "" : "disabled"}>
            Transfer Ship ↔ Station Storage
          </button>
          <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">
            Full Station Console (Market &amp; Contracts)
          </button>
        </div>
        
      `;
		}
		const fieldDepositsHtml = renderPoiDepositsSectionHtml(poi);
		return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.name)} · ${escapeHtml(poi.subtitle)}</div>
          <h3>${escapeHtml(poi.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <p class="dim" style="font-size:0.82rem">${escapeHtml(poi.description)}</p>
      ${fieldDepositsHtml}
      ${poiAccessBanner}
      <div class="drawer-actions">
        ${localFlightBtn}
        ${poi.kind === "deposit" ? `<button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="quick-collect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? "" : "disabled"}>Tractor Collect Deposit</button>` : poi.kind === "asteroids" ? `<button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="start-mining-cards" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? "" : "disabled"}>Launch Rolling Mining Run</button>` : `<button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="start-encounter-cards" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? "" : "disabled"}>Open Encounter Deck</button>`}
        <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">Open Detailed Operations</button>
      </div>
    `;
	}
	return "";
}
function renderCargoTransfersPopupHtml(state, _targetKeyParam, qty, backLabel, detailId) {
	const views = listAllLocationInventories(state);
	const ship = views.find((v) => v.kind === "ship");
	const dock = isDockedAt(state) ? views.find((v) => v.ref.kind === "station" && v.ref.nodeId === state.currentNodeId && v.ref.poiId === state.dockedStation?.poiId && v.reachableForTransfer) : void 0;
	const pct = Math.min(100, Math.round(ship.usedCapacity / Math.max(1, ship.maxCapacity) * 100));
	let drawerHtml = null;
	if (detailId?.startsWith("good:")) {
		const id = detailId.slice(5);
		const good = getGoodDef(id);
		if (good) {
			const available = getAvailableQtyAtLocation(ship, id);
			const held = Math.floor(ship.held[id] || 0);
			const dockStock = dock ? getAvailableQtyAtLocation(dock, id) : 0;
			const storeMax = dock?.canDeposit ? Math.min(available, Math.floor((dock.maxCapacity - dock.usedCapacity) / good.weight)) : 0;
			const loadMax = dock?.canWithdraw ? Math.min(dockStock, Math.floor((ship.maxCapacity - ship.usedCapacity) / good.weight)) : 0;
			const max = Math.min(15, Math.max(available, storeMax, loadMax));
			const amount = Math.max(1, Math.min(qty, max));
			drawerHtml = `
        ${renderDetailCloseHeader("Resource details")}
        <div class="cargo-detail-art" style="--resource-color:${good.color}">${goodIllustrationSvg(id, 96)}</div>
        <h3>${escapeHtml(good.name)}</h3>
        <div class="cargo-detail-meta">${good.rarity} · ${good.weight} t per unit</div>
        <p>${escapeHtml(good.description)}</p>
        <div class="cargo-detail-section"><b>Uses</b><p>${escapeHtml(good.usage)}</p></div>
        <div class="cargo-detail-section"><b>Found or produced</b><p>${escapeHtml(good.origin)}</p></div>
        ${held > available ? `<p class="dim">Reserved: ${held - available}</p>` : ""}
        ${max > 0 ? `<div class="cargo-detail-actions">
          <div class="slider-row cargo-quantity">
            <label for="cargo-quantity">Quantity</label>
            <input id="cargo-quantity" type="range" min="1" max="${max}" value="${amount}" data-action="trade-slider"/>
            <b class="num">${amount}</b>
          </div>
          ${storeMax > 0 && dock ? `<button type="button" class="primary" data-cargo-label="Store" data-cargo-max="${storeMax}" data-action="transfer-good" data-from="ship" data-to="${escapeHtml(dock.key)}" data-good="${id}" data-qty="${Math.min(amount, storeMax)}">Store ${Math.min(amount, storeMax)}</button>` : ""}
          ${loadMax > 0 && dock ? `<button type="button" class="primary" data-cargo-label="Load" data-cargo-max="${loadMax}" data-action="transfer-good" data-from="${escapeHtml(dock.key)}" data-to="ship" data-good="${id}" data-qty="${Math.min(amount, loadMax)}">Load ${Math.min(amount, loadMax)}</button>` : ""}
          ${available > 0 ? `<button type="button" class="danger" data-cargo-label="Jettison" data-cargo-max="${available}" data-action="ask-jettison-cargo" data-good="${id}" data-qty="${Math.min(amount, available)}">Jettison ${Math.min(amount, available)}</button>` : ""}
        </div>` : ""}
      `;
		}
	}
	const wrapped = wrapWithDrawer(`
    <div class="popup-head"><div><div class="popup-kicker">Ship inventory</div><h2>Cargo Hold</h2></div>
      ${renderOverlayControls(backLabel, "Close")}</div>
    <div class="cargo-capacity-panel">
      <div class="cargo-capacity-heading">
        <div><span class="cargo-caption">Hold capacity</span><strong class="num">${ship.usedCapacity} / ${ship.maxCapacity} t</strong></div>
        <span class="cargo-free-capacity num">${Math.max(0, ship.maxCapacity - ship.usedCapacity)} t free</span>
      </div>
      <div class="cargo-capacity-track" role="progressbar" aria-label="Cargo capacity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    </div>
    <div class="cargo-resource-heading"><h3>Resources</h3><span>Select a card for details</span></div>
    <div class="cargo-resource-grid" aria-label="Cargo resources">
      ${GOODS_LIST.map((g) => {
		const held = Math.floor(ship.held[g.id] || 0);
		const open = detailId === `good:${g.id}`;
		return `<button type="button" class="cargo-resource-card ${held ? "has-stock" : ""} ${open ? "active" : ""}" style="--resource-color:${g.color}" data-action="toggle-detail" data-detail="good:${g.id}" aria-expanded="${open}">
          <span class="cargo-resource-art" aria-hidden="true">${goodIllustrationSvg(g.id)}</span>
          <span class="cargo-resource-name">${escapeHtml(g.name)}</span>
          <span class="cargo-resource-qty num">${held} in hold</span>
        </button>`;
	}).join("")}
    </div>
  `, drawerHtml);
	return {
		html: wrapped.html,
		hasDrawer: wrapped.hasDrawer,
		narrow: false
	};
}
function renderCriticalAlertsPopupHtml(state) {
	const crits = getUnacknowledgedCriticalEvents(state);
	return {
		narrow: true,
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:var(--danger)">Emergency Interrupt · Simulation Paused</div>
          <h2>Critical Alerts (${crits.length})</h2>
        </div>
        ${crits.length === 0 ? renderOverlayControls(null, "Close") : ""}
      </div>
      ${crits.length === 0 ? `<p class="dim">All critical alerts are cleared.</p>
             <div style="display:flex;justify-content:flex-end"><button type="button" class="primary" data-action="close-overlay">Resume</button></div>` : `
            <p class="dim">Simulation time is paused until you review and acknowledge these urgent alerts:</p>
            ${crits.map((e) => `
                <div class="warn-callout" style="border-color:rgba(255,122,122,0.7);background:rgba(62,16,28,0.65);margin-bottom:8px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <b style="color:#ffd4d4">${escapeHtml(e.title)}</b>
                    <span class="dim num" style="font-size:0.74rem">${formatStarwardDateShort(e.simTimeMs)}</span>
                  </div>
                  <div class="dim" style="font-size:0.8rem;margin:4px 0">${escapeHtml(e.detail)}</div>
                  <div style="display:flex;justify-content:flex-end">
                    <button type="button" style="min-height:30px;padding:3px 9px;font-size:0.76rem" data-action="ack-critical" data-id="${escapeHtml(e.id)}">Acknowledge</button>
                  </div>
                </div>
              `).join("")}
            <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px">
              <button type="button" class="primary" data-action="ack-critical" data-id="all">Acknowledge All &amp; Resume Sim</button>
            </div>
          `}
    `
	};
}
function renderEventsHistoryPopupHtml(state, _filters, backLabel) {
	return {
		narrow: true,
		hasDrawer: false,
		html: `<div class="popup-head"><h2>Alerts &amp; Activity</h2>${renderOverlayControls(backLabel, "Close")}</div>
      <div class="drawer-actions"><button type="button" data-action="ack-all-events">Mark all read</button></div>
      ${state.events.length ? state.events.slice(0, 30).map((e) => `
        <div class="row-item"><div><b>${escapeHtml(e.title)}</b>
          <div class="dim">${escapeHtml(e.detail)}</div>
          <small class="dim">${formatStarwardDateShort(e.simTimeMs)}</small></div>
          ${!e.acknowledged ? `<button type="button" data-action="read-event" data-id="${escapeHtml(e.id)}">Read</button>` : ""}
        </div>`).join("") : "<p class=\"dim\">No alerts yet.</p>"}`
	};
}
function renderOfflineSummaryPopupHtml(state) {
	const sum = state.pendingOfflineSummary;
	const prefs = state.calendar.notificationPrefs;
	return {
		narrow: true,
		hasDrawer: false,
		html: `
      <div class="ship-log-dispatch">
        <div class="popup-head">
          <div>
            <div class="popup-kicker ship-log-kicker">Brass Telegraph · Ship’s Log</div>
            <h2>While You Were Away</h2>
          </div>
          <button type="button" class="popup-close" data-action="dismiss-offline">Close</button>
        </div>
        ${sum ? `
              <div class="stat-grid ship-log-stats">
                <div class="stat-tile"><span>Away</span><b class="num">${formatDuration(sum.elapsedRealSec)}</b>${sum.elapsedRealSec > sum.cappedRealSec ? "<div class=\"dim\" style=\"font-size:0.72rem\">24h log cap</div>" : ""}</div>
                <div class="stat-tile"><span>Voyage Time</span><b class="num">${formatStarwardDuration(sum.elapsedSimMs)}</b></div>
                <div class="stat-tile"><span>Logged Data</span><b class="num">+${sum.dataEarned}</b></div>
              </div>
              ${sum.completedActivities.length > 0 ? `<div class="popup-kicker ship-log-section">Finished Entries</div>` + sum.completedActivities.map((a) => `<div class="row-item ship-log-entry"><b>${escapeHtml(a.title)}</b><span class="dim">${escapeHtml(a.detail)}</span></div>`).join("") : ""}
              ${sum.cancelledScheduled.length > 0 ? `<div class="popup-kicker" style="color:var(--warn);margin-top:10px">Unfulfilled Orders</div>` + sum.cancelledScheduled.map((c) => `<div class="row-item ship-log-entry"><b>${escapeHtml(c.title)}</b><span class="dim">${escapeHtml(c.reason)}</span></div>`).join("") : ""}
              ${sum.runningActivities.length > 0 ? `<div class="popup-kicker ship-log-section">Still Underway</div>` + sum.runningActivities.map((r) => `<div class="row-item ship-log-entry"><b>${escapeHtml(r.title)}</b><span class="num">${r.progressPct}%</span></div>`).join("") : ""}
            ` : `<p class="dim">The logbook is quiet—nothing new to report yet.</p>`}

        <details class="ship-log-settings">
          <summary>Log filter settings</summary>
          <div class="ship-log-filter-row">
            ${[
			{
				k: "upgrade",
				label: "Ship Upgrades"
			},
			{
				k: "repair",
				label: "Core Repairs"
			},
			{
				k: "research",
				label: "Research"
			},
			{
				k: "outpost_build",
				label: "Outpost Modules"
			},
			{
				k: "processing",
				label: "Ore Processing"
			}
		].map((x) => `<button type="button" class="${prefs[x.k] ? "primary" : "muted-btn"}" data-action="toggle-notif-pref" data-kind="${x.k}">${prefs[x.k] ? "✓ " : ""}${x.label}</button>`).join("")}
          </div>
        </details>

        <div class="ship-log-actions">
          <button type="button" class="primary" data-action="dismiss-offline">Back to the Helm</button>
        </div>
      </div>
    `
	};
}
function renderPrototypeNotePopupHtml(backLabel) {
	return {
		narrow: false,
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Architecture &amp; Reconciliation Reference</div>
          <h2>Starward Full Prototype Notes</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      <div class="entity-card" style="margin-bottom:10px">
        <b>Active Prototype Loops (Implemented &amp; Testable)</b>
        <div class="dim" style="font-size:0.82rem;line-height:1.55">
          • <b>Fog &amp; Discovery:</b> Sector 1 begins with only Helios Anchor revealed; automatic system discovery is disabled.<br/>
          • <b>Lazy Solar Systems &amp; Moons:</b> Systems generate deterministically on first warp entry (Single, Binary, Ternary, or Black Hole) with independently selectable Moons.<br/>
          • <b>Power Network:</b> Single Reactor (Output/Efficiency/Reliability/Damage), Distributor Limit, Reserve, and 4 preset + Custom reorderable Load Shedding profiles. Critical Life Support failure auto-pauses sim.<br/>
          • <b>Physical Location Inventories:</b> Instant 0s transfers Ship ↔ Station / Outpost / Fleet. Ship upgrades draw exclusively from Flagship Cargo.<br/>
          • <b>Starward Calendar:</b> 100s/100m/20h Cycle, 7C Week, 28C Period, 12P Year, ||/1×/2× speeds, 24h capped 1× offline return summary, and Scheduled Activities with immediate reservation.
        </div>
      </div>
      <div class="entity-card" style="border-color:rgba(255,180,105,0.45)">
        <div class="popup-kicker" style="color:var(--warn)">Reconciliation Items (Existing Mechanics vs New Spec)</div>
        <div class="dim" style="font-size:0.82rem;line-height:1.55">
          • <b>Crew Roster &amp; Fleet Ships:</b> Kept active &amp; scoped cleanly (Task 002) while blueprint states Station/Outpost crew should eventually focus on logistics automation &amp; specialized output.<br/>
          • <b>Dark Matter &amp; Incremental Bays:</b> Void Perks and legacy Ship Bay upgrades remain intact alongside new physical-material timed facility activities.<br/>
          • <b>Logistics Automation:</b> Automated shuttle drones/vehicles are surfaced as a Concept Preview and not yet simulated.<br/>
          Prototype values are defined in the game configuration. Current design priorities are in <code>DESIGN/</code>.<br/>
        </div>
      </div>
    `
	};
}
function renderPoiDepositsSectionHtml(poi) {
	const deposits = poi.deposits || [];
	if (!deposits.length) return "";
	return `<section class="extraction-deposits">
    <div class="extraction-heading"><h3>Resource deposits</h3><span>${deposits.length} detected</span></div>
    <div class="extraction-grid">
      ${deposits.map((d) => {
		if (!poi.explored && d.surveyState === "unscanned") return `<article class="extraction-card unknown">
            <div class="extraction-art" aria-hidden="true">?</div>
            <div><h4>Unidentified deposit</h4><p>Survey the surface to reveal composition.</p></div>
          </article>`;
		const good = getGoodDef(d.resourceId);
		const pct = d.initialQuantity > 0 ? Math.max(0, Math.min(100, Math.round(d.remainingQuantity / d.initialQuantity * 100))) : 0;
		const facilities = d.suitableFacilityTypes.map((ft) => FACILITY_TYPE_CATALOG[ft].label).join(", ");
		return `<article class="extraction-card" style="--resource-color:${good.color}">
          <div class="extraction-art" aria-hidden="true">${goodIllustrationSvg(good.id, 48)}</div>
          <div class="extraction-card-body">
            <div class="extraction-title"><h4>${escapeHtml(good.name)}</h4><span>${d.depleted ? "Depleted" : "Available"}</span></div>
            <p class="num">${d.remainingQuantity} / ${d.initialQuantity} units</p>
            <div class="extraction-meter" aria-label="${pct}% remaining"><i style="width:${pct}%"></i></div>
            <details><summary>Deposit details</summary>
              <p>Quality ×${d.quality} · Difficulty ${d.difficulty}<br>Base rate ${d.baseRatePerCycle}/cycle<br>${escapeHtml(facilities)}</p>
            </details>
          </div>
        </article>`;
	}).join("")}
    </div>
  </section>`;
}
function renderResearchArchiveBuyerHtml(state, nodeId, poiId, canTransact) {
	const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
	const reports = state.researchReports || [];
	if (!buyer.eligible) return `
      <div class="stat-tile" style="margin-top:12px">
        <span>Research Report Archive</span>
        <div class="dim" style="font-size:0.78rem;margin-top:4px">${escapeHtml(buyer.reason || "No research archive buyer at this location.")}</div>
      </div>
    `;
	const reportRows = reports.length === 0 ? `<div class="dim" style="padding:8px 0">No unique discovery Research Reports logged yet. Chart systems, survey surfaces, or resolve anomalies to compile reports.</div>` : reports.map((rep) => {
		const alreadySold = rep.soldToEntityId !== null;
		const affordable = buyer.creditReserve >= rep.creditValue;
		const canSell = canTransact && !alreadySold && affordable;
		return `
              <div class="row-item">
                <div>
                  <b>${escapeHtml(rep.title)}</b>
                  <span class="state-chip ${alreadySold ? "off" : "on"}">${alreadySold ? "SOLD" : "UNSOLD"}</span>
                  <div class="dim num" style="font-size:0.76rem">
                    ${escapeHtml(rep.subjectName)} · Rarity x${rep.rarityScore} · Value ${formatNum(rep.creditValue)} CR
                    ${alreadySold ? ` · Purchased by ${escapeHtml(rep.soldToLabel || rep.soldToEntityId || "Buyer")}` : ""}
                  </div>
                </div>
                <button type="button" class="${canSell ? "primary" : ""}" data-action="sell-research-report" data-report="${escapeHtml(rep.id)}" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canSell ? "" : "disabled"}>
                  ${alreadySold ? "Sold Globally" : !affordable ? "Low Buyer Reserve" : `Sell (+${formatNum(rep.creditValue)} CR)`}
                </button>
              </div>
            `;
	}).join("");
	return `
    <div style="margin-top:14px">
      <div class="popup-kicker">Research Archive Buyer · ${escapeHtml(buyer.buyerLabel)} (Reserve: ${formatNum(buyer.creditReserve)} CR)</div>
      <div class="dim" style="font-size:0.76rem;margin-bottom:6px">Unique discovery reports sell globally once for Credits without erasing Codex or map discoveries.</div>
      ${reportRows}
    </div>
  `;
}
// src/ui/planetaryScience.ts
function renderPlanetaryScience(node, poi, sectorSeed) {
	if (!poi.explored && !poi.probeSurveyed) return "";
	const profile = getPlanetaryProfile(sectorSeed, node, poi);
	if (!profile) return "";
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
    ${poi.probeSurveyed ? `<div class="science-feature"><span>Notable finding</span><b>${escapeHtml(profile.feature.name)}</b><p>${escapeHtml(profile.feature.description)}</p><small>${escapeHtml(profile.feature.measurement)}</small></div>` : "<p class=\"science-hint\">A probe can identify a notable scientific feature.</p>"}
  </section>`;
}
// src/ui/popups.ts
function getExploreMilestonesHtml(poi, busy, hasCommercial, commercialKnown) {
	const probeCount = poi.probeSurveyCount ?? (poi.probeSurveyed ? 1 : 0);
	const probeStatus = busy ? "Survey En Route" : probeCount > 0 || poi.probeSurveyed ? `Complete (${Math.max(1, probeCount)}×)` : "Not Probed";
	const infraStatus = hasCommercial ? commercialKnown ? "Market Discovered" : "Unconfirmed (Survey Req)" : poi.explored ? "None Confirmed" : "Unconfirmed";
	return `
    <div class="explore-milestone-grid">
      <div class="stat-tile"><span>1. Coordinates</span><b class="num">(${Math.round(poi.x)}, ${Math.round(poi.y)})</b></div>
      <div class="stat-tile"><span>2. Surface Survey</span><b style="color:${poi.explored ? "var(--accent)" : "var(--warn)"}">${poi.explored ? "Complete" : `Pending (+${poi.dataBonus} Data)`}</b></div>
      <div class="stat-tile"><span>3. Installations</span><b>${poi.installationsRevealed ? "Revealed" : "Unconfirmed"}</b></div>
      <div class="stat-tile"><span>4. Probe Recon</span><b style="color:${probeCount > 0 || poi.probeSurveyed ? "var(--accent)" : "var(--text)"}">${escapeHtml(probeStatus)}</b></div>
      <div class="stat-tile"><span>5. Commercial Hub</span><b style="color:${commercialKnown ? "var(--accent)" : "var(--dim)"}">${escapeHtml(infraStatus)}</b></div>
      <div class="stat-tile"><span>6. Yield Potential</span><b class="num">x${poi.yieldMult}</b></div>
    </div>
    <div class="cargo-isolation-note dim">
      <b>Surface Survey vs Unmanned Probes:</b> Surface Survey runs once per body to reveal pre-existing installations and any commercial hub without fabricating markets. Unmanned Probes conduct repeatable deep scans launched from your flagship's current position.
    </div>
  `;
}
function renderMarketConsoleHtml(state, node, poi, market, faction, facilityLabel, marketAccess, skillsTrade, detailId, tradeSliderQty, marketUi, now) {
	const factionMeta = FACTIONS_CATALOG[faction];
	const rep = state.reputation[faction] || 0;
	const feeRate = getTradeFeeRate(poi);
	const usedCargo = usedCargoWeight(state);
	const maxCargo = maxCargoCapacity(state);
	const cargoLeft = Math.max(0, maxCargo - usedCargo);
	const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
	const maxReserveCr = Math.round(market.maxCreditReserve ?? defaultMaxRes);
	const reserveCr = Math.round(market.creditReserve ?? Math.round(maxReserveCr / 3));
	const reservePct = Math.max(0, Math.min(100, Math.round(reserveCr / Math.max(1, maxReserveCr) * 100)));
	const side = marketUi?.side === "sell" ? "sell" : "buy";
	const reqInputsStarved = market.consumes.filter((req) => (market.stock[req] ?? 0) < 1).length;
	const demandTargets = GOODS_LIST.filter((g) => market.consumes.includes(g.id) || (market.stock[g.id] ?? 0) <= 3 || isMarketCornered(state, g.id));
	let selectedGoodId = marketUi?.selectedGoodId || null;
	if (!selectedGoodId || !getGoodDef(selectedGoodId)) {
		if (side === "sell") selectedGoodId = (demandTargets.find((g) => getUnreservedGoodQty(state, g.id) > 0) || GOODS_LIST.find((g) => getUnreservedGoodQty(state, g.id) > 0) || demandTargets[0] || GOODS_LIST[0]).id;
		else selectedGoodId = (GOODS_LIST.find((g) => market.produces.includes(g.id) && Math.floor(market.stock[g.id] ?? 0) > 0) || GOODS_LIST.find((g) => Math.floor(market.stock[g.id] ?? 0) > 0) || GOODS_LIST[0]).id;
	}
	const selectedDef = getGoodDef(selectedGoodId);
	const selectedBuyQ = getDynamicMarketPrice(selectedDef.id, market, faction, "buy", state, skillsTrade);
	const selectedSellQ = getDynamicMarketPrice(selectedDef.id, market, faction, "sell", state, skillsTrade);
	const selectedStock = selectedBuyQ.stock;
	const selectedHeld = state.cargo[selectedDef.id] || 0;
	const selectedReserved = state.shipReservedCargo?.[selectedDef.id] || 0;
	const selectedFree = getUnreservedGoodQty(state, selectedDef.id);
	const allLocViews = listAllLocationInventories(state);
	const hereStationView = poi.kind === "base" && poi.station ? getLocationInventoryView(state, {
		kind: "station",
		depth: state.sector.depth,
		nodeId: node.id,
		poiId: poi.id
	}) : poi.kind === "planet" && poi.hub?.outpostSettled ? getLocationInventoryView(state, {
		kind: "outpost",
		depth: state.sector.depth,
		nodeId: node.id,
		poiId: poi.id
	}) : null;
	const accessibleStorageSources = allLocViews.filter((v) => v.kind !== "ship" && v.reachableForTransfer && getAvailableQtyAtLocation(v, selectedDef.id) > 0).map((v) => ({
		view: v,
		avail: getAvailableQtyAtLocation(v, selectedDef.id)
	}));
	const remoteStorageSources = allLocViews.filter((v) => v.kind !== "ship" && !v.reachableForTransfer && (v.held[selectedDef.id] || 0) > 0).map((v) => ({
		view: v,
		held: Math.floor(v.held[selectedDef.id] || 0)
	}));
	const accessibleTotalAvail = accessibleStorageSources.reduce((sum, s) => sum + s.avail, 0);
	const remoteTotalHeld = remoteStorageSources.reduce((sum, s) => sum + s.held, 0);
	const hereLocalAvail = hereStationView ? getAvailableQtyAtLocation(hereStationView, selectedDef.id) : 0;
	const hereLocalHeld = hereStationView ? Math.floor(hereStationView.held[selectedDef.id] || 0) : 0;
	const maxBuyByCargo = Math.floor(cargoLeft / Math.max(1, selectedDef.weight));
	const maxBuyByPhysical = Math.min(selectedStock, maxBuyByCargo);
	let maxBuyAffordable = 0;
	for (let q = 1; q <= maxBuyByPhysical; q++) if (quoteTrade(selectedDef.id, poi, "buy", state, skillsTrade, q).total <= state.credits) maxBuyAffordable = q;
	else break;
	let maxSellByReserve = 0;
	for (let q = 1; q <= selectedFree; q++) if (quoteTrade(selectedDef.id, poi, "sell", state, skillsTrade, q).total <= reserveCr) maxSellByReserve = q;
	else break;
	const maxUsefulQty = side === "buy" ? Math.max(1, maxBuyAffordable) : Math.max(1, maxSellByReserve);
	const activeQty = Math.max(1, Math.min(999, Math.floor(marketUi?.qty ?? tradeSliderQty ?? 1)));
	const order = quoteTrade(selectedDef.id, poi, side, state, skillsTrade, activeQty);
	let disabledReason = "";
	if (!marketAccess.allowed) disabledReason = marketAccess.reason;
	else if (side === "buy") {
		if (selectedStock <= 0) disabledReason = `${selectedDef.name} stock is depleted at ${poi.name}.`;
		else if (maxBuyByCargo <= 0) disabledReason = `Ship Cargo Hold is full (${usedCargo}/${maxCargo}t). Free hold space or deposit to Station Storage.`;
		else if (activeQty > selectedStock) disabledReason = `Only ${selectedStock} units of ${selectedDef.name} remain in market stock.`;
		else if (activeQty > maxBuyByCargo) disabledReason = `Order weight (${activeQty * selectedDef.weight}t) exceeds ${cargoLeft}t free Ship Cargo.`;
		else if (state.credits < order.total) disabledReason = `Insufficient Credits: need ${formatNum(order.total)} CR (${formatNum(state.credits)} CR available).`;
	} else if (selectedFree <= 0) {
		if (selectedReserved > 0) disabledReason = `Held ${selectedDef.name} (${selectedReserved}t) in Ship Cargo is reserved for a scheduled activity.`;
		else if (accessibleTotalAvail > 0) {
			const srcLabels = accessibleStorageSources.map((s) => `${s.avail}× at ${s.view.label}`).join(", ");
			disabledReason = `${selectedDef.name} is in accessible storage (${srcLabels}), not in your Flagship Cargo Hold. Markets sell strictly from Ship Cargo — transfer it to Ship Hold first.`;
		} else if (hereStationView && hereLocalHeld > 0 && !hereStationView.reachableForTransfer) disabledReason = `${hereLocalHeld}× ${selectedDef.name} is stored in ${hereStationView.label}, which cannot be transferred right now (${hereStationView.unreachableReason || "Dock first"}).`;
		else if (remoteTotalHeld > 0) {
			const remLabels = remoteStorageSources.map((s) => `${s.held}× at ${s.view.label}`).join(", ");
			disabledReason = `${selectedDef.name} is stored remotely (${remLabels}). Markets cannot pull remote warehouse stock; travel there and load it into your Flagship Hold.`;
		} else disabledReason = `No unreserved ${selectedDef.name} in Ship Cargo Hold to sell.`;
	} else if (activeQty > selectedFree) disabledReason = `Only ${selectedFree} unreserved units of ${selectedDef.name} in Ship Cargo Hold.`;
	else if (reserveCr < order.total) disabledReason = `${poi.name} market credit reserve (${formatNum(reserveCr)} CR) cannot cover +${formatNum(order.total)} CR payout.`;
	const canConfirmOrder = disabledReason === "";
	const unitSellMin = quoteTrade(selectedDef.id, poi, "sell", state, skillsTrade, 1).total;
	const canSellAllSafe = marketAccess.allowed && selectedFree > 0 && maxSellByReserve > 0 && reserveCr >= unitSellMin;
	const afterCargoUsed = side === "buy" ? usedCargo + activeQty * selectedDef.weight : Math.max(0, usedCargo - activeQty * selectedDef.weight);
	const afterMarketStock = side === "buy" ? Math.max(0, selectedStock - activeQty) : selectedStock + activeQty;
	const afterReserveCr = side === "buy" ? Math.min(maxReserveCr, reserveCr + order.total) : Math.max(0, reserveCr - order.total);
	const feedbackHtml = marketUi?.feedback && marketUi.feedback.nodeId === node.id && marketUi.feedback.poiId === poi.id && now - marketUi.feedback.at <= 25e3 ? `<div class="${marketUi.feedback.ok ? "market-feedback-ok" : "warn-callout"}">${escapeHtml(marketUi.feedback.message)}</div>` : "";
	const prodChipsHtml = market.produces.length ? market.produces.map((gid) => {
		const g = getGoodDef(gid);
		const q = quoteTrade(gid, poi, "buy", state, skillsTrade, 1);
		const st = Math.floor(market.stock[gid] ?? 0);
		return `<button type="button" class="market-intel-btn surplus" data-action="select-market-good" data-good="${gid}" data-side="buy">${goodIconSvg(gid, 14)}${escapeHtml(g.name)} · ${q.firstUnit} CR (${st} stk)</button>`;
	}).join("") : "<span class=\"dim\" style=\"font-size:0.78rem\">No primary exports</span>";
	const demandChipsHtml = demandTargets.length ? demandTargets.slice(0, 6).map((g) => {
		const q = quoteTrade(g.id, poi, "sell", state, skillsTrade, 1);
		const st = Math.floor(market.stock[g.id] ?? 0);
		const free = getUnreservedGoodQty(state, g.id);
		const tag = isMarketCornered(state, g.id) ? "MONOPOLY" : st <= 3 ? `LOW (${st})` : `Stock ${st}`;
		return `<button type="button" class="market-intel-btn shortage" data-action="select-market-good" data-good="${g.id}" data-side="sell">${goodIconSvg(g.id, 14)}${escapeHtml(g.name)} · +${q.firstUnit} CR · ${tag}${free > 0 ? ` · Hold ${free}` : ""}</button>`;
	}).join("") : "<span class=\"dim\" style=\"font-size:0.78rem\">Balanced local inventory</span>";
	const rowsHtml = GOODS_LIST.map((g) => {
		const buyQ = getDynamicMarketPrice(g.id, market, faction, "buy", state, skillsTrade);
		const sellQ = getDynamicMarketPrice(g.id, market, faction, "sell", state, skillsTrade);
		const buyListed = quoteTrade(g.id, poi, "buy", state, skillsTrade, 1).firstUnit;
		const sellListed = quoteTrade(g.id, poi, "sell", state, skillsTrade, 1).firstUnit;
		const have = state.cargo[g.id] || 0;
		const free = getUnreservedGoodQty(state, g.id);
		const localStgQty = hereStationView ? Math.floor(hereStationView.held[g.id] || 0) : 0;
		const remoteStgQty = allLocViews.filter((v) => v.kind !== "ship" && v.key !== hereStationView?.key).reduce((acc, v) => acc + Math.floor(v.held[g.id] || 0), 0);
		const roleLabel = market.produces.includes(g.id) ? `Produces${reqInputsStarved > 0 ? " (Slowed)" : ""}` : market.consumes.includes(g.id) ? "High Demand" : "Transit";
		const isSel = g.id === selectedDef.id;
		const activePrice = side === "buy" ? buyListed : sellListed;
		const scarcityTag = buyQ.stock <= 2 ? " · Low Stock" : buyQ.stock >= 12 ? " · Surplus" : "";
		const storageNote = localStgQty > 0 ? ` · Stg ${localStgQty}` : remoteStgQty > 0 ? ` · Rem ${remoteStgQty}` : "";
		return `
      <div style="display:flex;gap:6px;align-items:stretch">
        <button type="button" class="market-good-row ${isSel ? "selected" : ""}" data-action="select-market-good" data-good="${g.id}">
          <div class="market-good-meta">
            <b style="display:inline-flex;align-items:center">${goodIconSvg(g.id, 16)}${escapeHtml(g.name)} <span class="dim" style="font-weight:400;font-size:0.74rem;margin-left:4px">(${g.weight}t)</span></b>
            <div class="dim" style="font-size:0.76rem">${roleLabel}${scarcityTag}${sellQ.monopolyCornered ? " · <b style=\"color:var(--warn)\">MONOPOLY</b>" : ""}</div>
          </div>
          <div class="market-good-prices">
            <b class="num" style="color:${side === "buy" ? "#d6fff8" : "var(--warn)"}">${activePrice} CR</b>
            <span class="dim num" style="font-size:0.74rem">Stk ${buyQ.stock} · Hold ${free}${have > free ? `/${have}` : ""}${storageNote}</span>
          </div>
        </button>
        ${arrowBtn(`good:${g.id}`, detailId, `Inspect ${g.name} details`)}
      </div>
    `;
	}).join("");
	const roleSummary = market.produces.includes(selectedDef.id) ? "Local Producer (Discounted Supply)" : market.consumes.includes(selectedDef.id) ? "Industrial Consumer (Premium Demand)" : "Transit Commodity";
	const primaryTransferSource = accessibleStorageSources[0];
	const holdFitQty = Math.floor(cargoLeft / Math.max(1, selectedDef.weight));
	const transferMoveQty = primaryTransferSource ? Math.max(0, Math.min(activeQty, primaryTransferSource.avail, holdFitQty)) : 0;
	const transferActionHtml = primaryTransferSource && (side === "sell" || selectedFree === 0) ? `<div class="market-transfer-bar">
           <span class="dim" style="font-size:0.76rem">
             ${escapeHtml(primaryTransferSource.view.label)}: <b class="num">${primaryTransferSource.avail}</b> free
             ${holdFitQty <= 0 ? " · Ship Hold Full" : ""}
           </span>
           <button type="button" class="${selectedFree <= 0 && transferMoveQty > 0 ? "primary" : ""}" style="min-height:34px;padding:4px 10px;font-size:0.78rem" data-action="transfer-to-hold" data-from="${escapeHtml(primaryTransferSource.view.key)}" data-good="${selectedDef.id}" data-qty="${Math.max(1, transferMoveQty || Math.min(activeQty, primaryTransferSource.avail))}" ${transferMoveQty > 0 ? "" : "disabled"}>
             ${transferMoveQty > 0 ? `Transfer ${transferMoveQty} to Ship Hold` : "Ship Hold Full"}
           </button>
         </div>` : "";
	const settlementInfo = generateSettlementProfile(poi, state.sector.seed, node.id);
	let bestBuyer = null;
	if (side === "buy") {
		const buyUnit = order.firstUnit;
		for (const candNode of state.sector.nodes) {
			if (!candNode.revealed || !candNode.system) continue;
			for (const candPoi of candNode.system.pois) {
				if (candNode.id === node.id && candPoi.id === poi.id) continue;
				if (!(candPoi.station?.market || (candPoi.commercialFacilityDiscovered ? candPoi.hub?.market : void 0))) continue;
				const sellPrice = quoteTrade(selectedDef.id, candPoi, "sell", state, skillsTrade, 1).firstUnit;
				const profit = sellPrice - buyUnit;
				if (profit > 0 && (!bestBuyer || profit > bestBuyer.profit)) bestBuyer = {
					label: candNode.id === node.id ? candPoi.name : `${candPoi.name} (${candNode.name})`,
					sellPrice,
					profit
				};
			}
		}
	}
	const profitHintHtml = side === "buy" ? bestBuyer ? `<div class="profit-hint">Best known buyer: <b>${escapeHtml(bestBuyer.label)}</b> pays ~<span class="num">${bestBuyer.sellPrice} CR</span> (<b class="num">+${bestBuyer.profit} CR/u</b>)</div>` : `<div class="profit-hint muted">Explore more docks to compare nearby sell prices for ${escapeHtml(selectedDef.name)}.</div>` : "";
	return `
    ${!marketAccess.allowed && marketAccess.stage === "embargoed" ? `<div class="warn-callout" style="margin-bottom:10px">${escapeHtml(marketAccess.reason)}</div>` : ""}
    <div class="market-reason-banner">${escapeHtml(settlementInfo.marketReason)}</div>
    <div class="market-overview-grid">
      <div class="stat-tile">
        <span>Facility &amp; Tariff</span>
        <b>${escapeHtml(facilityLabel)} · ${(feeRate * 100).toFixed(0)}% Fee</b>
        <div class="dim" style="font-size:0.74rem;color:${factionMeta.color}">${escapeHtml(factionMeta.shortName)} (${rep >= 0 ? `+${rep}` : rep})</div>
      </div>
      <div class="stat-tile">
        <span>Buyer Credit Reserve</span>
        <b class="num">${formatNum(reserveCr)} / ${formatNum(maxReserveCr)} CR</b>
        <div class="bar"><i style="width:${reservePct}%"></i></div>
      </div>
      <div class="stat-tile">
        <span>Ship Credits</span>
        <b class="num">${formatNum(state.credits)} CR</b>
        <div class="dim" style="font-size:0.74rem">Available to spend</div>
      </div>
      <div class="stat-tile">
        <span>Flagship Cargo Hold</span>
        <b class="num">${usedCargo}/${maxCargo}t (${cargoLeft}t free)</b>
        <div class="dim" style="font-size:0.74rem">Isolated from Market &amp; Storage</div>
      </div>
    </div>

    <div class="market-intel-strip">
      <div class="market-intel-box">
        <div class="popup-kicker" style="margin:0;color:var(--accent)">Local Production (Surplus to Buy)</div>
        <div class="dim" style="font-size:0.76rem">${reqInputsStarved > 0 ? `${reqInputsStarved} input shortage(s) slowing local output` : "All local production inputs supplied"}</div>
        <div class="market-intel-chips">${prodChipsHtml}</div>
      </div>
      <div class="market-intel-box">
        <div class="popup-kicker" style="margin:0;color:var(--warn)">Local Needs &amp; Shortages (Best to Sell)</div>
        <div class="dim" style="font-size:0.76rem">Tap any highlighted commodity to prepare a trade order</div>
        <div class="market-intel-chips">${demandChipsHtml}</div>
      </div>
    </div>

    <div class="market-mode-bar">
      <div class="market-side-toggle" role="group" aria-label="Trade Mode">
        <button type="button" class="${side === "buy" ? "active" : ""}" data-action="set-market-side" data-side="buy">Buy from Market</button>
        <button type="button" class="${side === "sell" ? "active" : ""}" data-action="set-market-side" data-side="sell">Sell from Hold</button>
      </div>
      <span class="dim" style="font-size:0.78rem">Select a commodity row or press <b>▶</b> for Codex details</span>
    </div>

    <div class="market-console-grid">
      <div class="market-goods-list">${rowsHtml}</div>
      <div class="market-ticket-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <div class="popup-kicker" style="margin-bottom:2px">${side === "buy" ? "Purchase Order Ticket" : "Sale Order Ticket"}</div>
            <h3 style="margin:0;display:flex;align-items:center">${goodIconSvg(selectedDef.id, 18)}${escapeHtml(selectedDef.name)}</h3>
            <div class="dim" style="font-size:0.78rem">${roleSummary} · ${selectedDef.weight}t/unit</div>
          </div>
          ${arrowBtn(`good:${selectedDef.id}`, detailId, `Inspect ${selectedDef.name} details`)}
        </div>

        <div class="stat-grid" style="margin:0;grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Market Stock</span><b class="num">${selectedStock} units</b></div>
          <div class="stat-tile"><span>Ship Cargo Hold</span><b class="num">${selectedFree} free (${selectedHeld} held)</b></div>
          ${hereStationView ? `<div class="stat-tile"><span>Local Facility Storage</span><b class="num">${hereLocalAvail}${hereLocalHeld > hereLocalAvail ? `/${hereLocalHeld}` : ""} (${hereStationView.reachableForTransfer ? "Connected" : "Locked"})</b></div>` : accessibleTotalAvail > 0 ? `<div class="stat-tile"><span>Accessible Storage</span><b class="num">${accessibleTotalAvail} ready</b></div>` : ""}
          ${remoteTotalHeld > 0 ? `<div class="stat-tile"><span>Remote Storage</span><b class="num">${remoteTotalHeld} (Not Local)</b></div>` : ""}
        </div>

        <div class="market-qty-controls">
          <span class="dim" style="font-size:0.8rem;margin-right:auto">Qty (<b class="num">${activeQty}×</b> · ${activeQty * selectedDef.weight}t)</span>
          <button type="button" data-action="set-market-qty" data-qty="${Math.max(1, activeQty - 1)}">−</button>
          <button type="button" class="${activeQty === 1 ? "primary" : ""}" data-action="set-market-qty" data-qty="1">1</button>
          <button type="button" class="${activeQty === 5 ? "primary" : ""}" data-action="set-market-qty" data-qty="5">5</button>
          <button type="button" data-action="set-market-qty" data-qty="${Math.min(999, activeQty + 1)}">+</button>
          <button type="button" data-action="set-market-qty" data-qty="${maxUsefulQty}">Max (${maxUsefulQty})</button>
        </div>

        <div class="market-breakdown">
          <div class="market-line"><span class="dim">First Unit Quote</span><b class="num">${order.firstUnit} CR (x${(side === "buy" ? selectedBuyQ : selectedSellQ).scarcityMult.toFixed(2)})</b></div>
          <div class="market-line"><span class="dim">Gross Subtotal (${activeQty}×)</span><b class="num">${formatNum(order.gross)} CR</b></div>
          <div class="market-line"><span class="dim">Tariff / Fee (${(order.feeRate * 100).toFixed(0)}%)</span><b class="num">${side === "buy" ? "+" : "−"}${formatNum(order.fee)} CR</b></div>
          <div class="market-line" style="font-size:0.94rem;padding-top:3px"><b>${side === "buy" ? "Total Purchase Cost" : "Net Sale Payout"}</b><b class="num" style="color:${side === "buy" ? "#d6fff8" : "var(--accent)"}">${side === "buy" ? `−${formatNum(order.total)}` : `+${formatNum(order.total)}`} CR</b></div>
        </div>

        <div class="dim" style="font-size:0.78rem;display:flex;flex-direction:column;gap:3px">
          <div>Ship Cargo: <b class="num">${usedCargo}t → ${afterCargoUsed}t / ${maxCargo}t</b></div>
          <div>Market Stock: <b class="num">${selectedStock} → ${afterMarketStock}</b> · Reserve: <b class="num">${formatNum(reserveCr)} → ${formatNum(afterReserveCr)} CR</b></div>
        </div>

        ${profitHintHtml}
        ${disabledReason ? `<div class="warn-callout">${escapeHtml(disabledReason)}</div>` : ""}
        ${transferActionHtml}
        ${feedbackHtml}

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${side === "buy" ? `<button type="button" class="${canConfirmOrder ? "primary" : ""}" style="flex:1" data-action="buy-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${activeQty}" ${canConfirmOrder ? "" : "disabled"}>Confirm Buy (${activeQty}×)</button>` : `<button type="button" class="${canConfirmOrder ? "primary" : ""}" style="flex:1" data-action="sell-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${activeQty}" ${canConfirmOrder ? "" : "disabled"}>Confirm Sell (${activeQty}×)</button>
                 <button type="button" data-action="sell-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${Math.max(1, maxSellByReserve)}" ${canSellAllSafe ? "" : "disabled"}>Sell All Covered (${Math.max(0, maxSellByReserve)}×)</button>`}
        </div>
      </div>
    </div>
  `;
}
function renderTradeSlider(qty, label = "Trade Qty") {
	return `
    <div class="slider-row">
      <span class="dim" style="font-size:0.8rem">${label}</span>
      <button type="button" class="slider-arrow-btn" data-action="step-slider" data-delta="-1">◀</button>
      <input type="range" min="1" max="15" value="${qty}" data-action="trade-slider"/>
      <button type="button" class="slider-arrow-btn" data-action="step-slider" data-delta="1">▶</button>
      <b class="num" style="min-width:26px;text-align:right" data-bind="slider-qty">${qty}×</b>
    </div>
  `;
}
function planetEmblemSvg(node) {
	const ring = node.hasRings ? `<ellipse cx="54" cy="54" rx="44" ry="14" fill="none" stroke="${node.color}" stroke-width="2.6" stroke-opacity="0.7" transform="rotate(-22 54 54)"/>` : "";
	return `
    <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
      <defs>
        <radialGradient id="pl-${node.id}" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="35%" stop-color="${node.color}"/>
          <stop offset="100%" stop-color="#081326"/>
        </radialGradient>
      </defs>
      <circle cx="54" cy="54" r="46" fill="${node.color}" fill-opacity="0.1"/>
      <circle cx="54" cy="54" r="28" fill="url(#pl-${node.id})" stroke="${node.color}" stroke-opacity="0.7" stroke-width="1.5"/>
      ${ring}
    </svg>
  `;
}
function poiEmblemSvg(poi) {
	if (poi.kind === "base" && poi.station) {
		const lv = poi.station.level;
		return `
      <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
        <circle cx="54" cy="54" r="42" fill="none" stroke="#64f4df" stroke-opacity="${lv >= 3 || poi.station.claimed ? .58 : .22}" stroke-width="1.6" stroke-dasharray="4 4"/>
        ${lv >= 2 ? "<rect x=\"14\" y=\"47\" width=\"18\" height=\"14\" rx=\"3\" fill=\"#2c5f9e\" stroke=\"#8de4ff\"/><rect x=\"76\" y=\"47\" width=\"18\" height=\"14\" rx=\"3\" fill=\"#2c5f9e\" stroke=\"#8de4ff\"/>" : ""}
        <polygon points="54,24 78,39 78,69 54,84 30,69 30,39" fill="#173866" stroke="#9ec5ff" stroke-width="2.4"/>
        <circle cx="54" cy="54" r="10" fill="#64f4df"/>
        ${lv >= 4 ? "<circle cx=\"54\" cy=\"20\" r=\"4\" fill=\"#b78cff\"/><circle cx=\"54\" cy=\"88\" r=\"4\" fill=\"#b78cff\"/>" : ""}
      </svg>
    `;
	}
	return `
    <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
      <circle cx="54" cy="54" r="44" fill="${poi.color}" fill-opacity="0.12" stroke="${poi.color}" stroke-opacity="0.3" stroke-dasharray="4 4"/>
      <circle cx="54" cy="54" r="26" fill="${poi.color}" fill-opacity="0.88" stroke="#ffffff" stroke-width="1.4"/>
      ${poi.hasRings ? `<ellipse cx="54" cy="54" rx="42" ry="13" fill="none" stroke="${poi.color}" stroke-width="2.2" transform="rotate(-18 54 54)"/>` : ""}
    </svg>
  `;
}
function crewPortraitSvg(crew) {
	const rng = mulberry32(hashSeed(crew.portraitSeed));
	const skinTones = [
		"#f3c6a5",
		"#d99e7a",
		"#8e5d45",
		"#b9d8f2",
		"#c8b8ef"
	];
	const skin = skinTones[Math.floor(rng() * skinTones.length)];
	const visorGlow = crew.color;
	return `
    <svg viewBox="0 0 74 86" width="74" height="86" aria-hidden="true">
      <path d="M12 86 C14 62, 60 62, 62 86 Z" fill="#182a4c" stroke="${visorGlow}" stroke-width="1.5"/>
      <circle cx="37" cy="36" r="19" fill="#0d1b36" stroke="${visorGlow}" stroke-width="1.8"/>
      <circle cx="37" cy="36" r="13.5" fill="${skin}"/>
      <rect x="26" y="30" width="22" height="7.5" rx="3.5" fill="#09152b" stroke="${visorGlow}" stroke-width="1.2"/>
      <circle cx="32.5" cy="33.8" r="1.6" fill="${visorGlow}"/>
      <circle cx="41.5" cy="33.8" r="1.6" fill="${visorGlow}"/>
    </svg>
  `;
}
function renderCrewDispatchList(state, targetAction, nodeId, poiId, allowDispatch = true) {
	return `
    <div class="dispatch-grid">
      ${state.crew.filter((c) => c.assignment.kind === "ship").map((c) => {
		const busy = isCrewBusy(state, c.id);
		const disabled = !allowDispatch || Boolean(busy);
		return `
            <div class="entity-card">
              <div class="crew-card-row">
                <div class="portrait-box">${crewPortraitSvg(c)}</div>
                <div>
                  <span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b>
                  <div style="color:${c.color};font-size:0.8rem;font-weight:600">${c.role} · Lv.${c.level}</div>
                  <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(" · ")}</div>
                </div>
              </div>
              <button type="button" class="${disabled ? "" : "primary"}" data-action="${targetAction}" data-node="${nodeId}" ${poiId ? `data-poi="${escapeHtml(poiId)}"` : ""} data-crew="${escapeHtml(c.id)}" ${disabled ? "disabled" : ""}>
                ${busy ? `Busy (${escapeHtml(busy.label)})` : !allowDispatch ? "Ship Must Station Here" : `Dispatch ${escapeHtml(c.name)}`}
              </button>
            </div>
          `;
	}).join("")}
    </div>
  `;
}
function renderNodePopup(state, nodeId, now, backLabel) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	if (!node) return {
		html: "",
		hasDrawer: false
	};
	if (!node.revealed) return {
		hasDrawer: false,
		html: `
        <div class="popup-head">
          <div>
            <div class="popup-kicker">Shrouded Signal</div>
            <h2>Uncharted Coordinates</h2>
          </div>
          ${renderOverlayControls(backLabel, "Close")}
        </div>
        <p class="dim">This system is undiscovered. Automatic discovery is disabled.</p>
      `
	};
	const activeMission = isNodeBusy(state, node.id);
	const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
	const riskLabel = [
		"Safe",
		"Low",
		"Moderate",
		"High"
	][node.riskTier] ?? "High";
	const sys = node.system;
	const activePois = sys?.pois.filter((p) => !p.consumed).length ?? 0;
	const isHere = isShipStationedAt(state, node.id);
	const isInbound = state.shipTravel?.toNodeId === node.id;
	const dockedBeforeWarp = isDockedAt(state, state.currentNodeId);
	const knownCount = state.sector.nodes.filter((n) => n.revealed).length;
	let body = "";
	if (node.id === 0) body = `
      <p class="dim">Home system inside <b>${knownCount > 1 ? escapeHtml(state.sector.name) : `Sector ${state.sector.depth}`}</b>. Enter to mine the Asteroid Belt, trade supply chains, or access starter storage at Helios Station.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
        ${!isHere && !isInbound && dockedBeforeWarp ? `<button type="button" data-action="undock-station">Undock First</button>` : ""}
        ${!isHere && !isInbound ? `<button type="button" class="primary" data-action="warp-system" data-node="${node.id}" ${dockedBeforeWarp ? "disabled" : ""}>Fly to ${escapeHtml(node.name)}</button>` : ""}
        <button type="button" class="primary" data-action="enter-system" data-node="${node.id}" ${state.shipTravel ? "disabled" : ""}>Enter ${escapeHtml(node.name)} System</button>
        <button type="button" data-action="open-popup" data-popup="cargo" data-push-back="true">Cargo Hold</button>
      </div>
    `;
	else if (activeMission) {
		const rem = Math.max(0, (activeMission.endTime - now) / 1e3);
		const pct = Math.max(4, Math.min(100, (now - activeMission.startTime) / Math.max(1e3, activeMission.endTime - activeMission.startTime) * 100));
		body = `
      <div style="margin-bottom:12px">
        <button type="button" class="primary" style="width:100%" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? "" : "disabled"}>
          Enter ${escapeHtml(node.name)} System Map (${sys.isBinary ? "Binary Star" : "Single Star"} · ${activePois} Targets)
        </button>
      </div>
      <div class="stat-tile">
        <span>Active Sector Expedition</span>
        <b>${escapeHtml(activeMission.label)} · ${formatDuration(rem)} remaining</b>
        <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      </div>
    `;
	} else {
		const anomalySection = node.charted && node.anomaly && !node.anomaly.resolved ? `
          <div style="margin:14px 0;padding:14px;border-radius:14px;border:1px solid rgba(100,244,223,0.48);background:rgba(12,32,58,0.68)">
            <div class="popup-kicker">Sector Anomaly Detected</div>
            <h3>${escapeHtml(node.anomaly.title)}</h3>
            <p class="dim" style="margin:6px 0 8px">${escapeHtml(node.anomaly.description)}</p>
            ${!isHere ? `<div class="warn-callout" style="margin-bottom:6px">${escapeHtml(getRemoteActionReason(state, node.name))}</div>` : ""}
            ${node.anomaly.choices.map((c) => `
              <button type="button" class="choice-card" data-action="resolve-anomaly" data-node="${node.id}" data-choice="${escapeHtml(c.id)}" ${isHere ? "" : "disabled"}>
                <b>${escapeHtml(c.label)}</b>
                <span class="dim">${escapeHtml(c.detail)} · Min Floor Hazard ${Math.max(INITIAL_PRICES.minFloorRiskPct, c.riskPct)}%</span>
              </button>
            `).join("")}
          </div>
        ` : "";
		body = `
      ${!isHere && !isInbound && dockedBeforeWarp ? `<div class="warn-callout" style="margin-bottom:10px">Undock from your current station before engaging Warp Drive.</div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        ${!isHere && !isInbound && dockedBeforeWarp ? `<button type="button" data-action="undock-station">Undock Station</button>` : ""}
        ${!isHere && !isInbound ? `<button type="button" class="primary" style="flex:1" data-action="warp-system" data-node="${node.id}" ${dockedBeforeWarp ? "disabled" : ""}>
                 Fly to ${escapeHtml(node.name)}
               </button>` : isInbound ? `<button type="button" style="flex:1" disabled>In Transit to ${escapeHtml(node.name)}</button>` : ""}
        <button type="button" class="${isHere ? "primary" : ""}" style="flex:1" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? "" : "disabled"}>
          ${node.entered || isHere ? `Open ${escapeHtml(node.name)} System Map` : "Arrive First to Enter System"}
        </button>
      </div>
      ${anomalySection}
      <div class="row-item">
        <div>
          <b>Sector Recon Probe</b>
          <div class="dim">Charts this system &amp; reveals hyper-lanes · ${freeProbes}/${maxActiveProbes(state)} probes ready</div>
        </div>
        <button type="button" class="${freeProbes > 0 ? "primary" : ""}" data-action="launch-probe" data-node="${node.id}" ${freeProbes > 0 ? "" : "disabled"}>
          Launch Probe
        </button>
      </div>
      <div style="margin-top:10px">
        <div class="popup-kicker">Or Dispatch Bridge Personnel</div>
        ${renderCrewDispatchList(state, "dispatch-crew", node.id)}
      </div>
    `;
	}
	return {
		hasDrawer: false,
		html: `
        <div class="popup-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.biome)} · ${escapeHtml(sys.classification)}</div>
          <h2>${escapeHtml(node.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      <div class="node-hero">
        <div class="node-emblem">${planetEmblemSvg(node)}</div>
        <div class="stat-grid" style="margin:0">
          <div class="stat-tile"><span>Yield Multiplier</span><b>x${node.rewardMult}</b></div>
          <div class="stat-tile"><span>Hazard Tier</span><b>${riskLabel}</b></div>
          <div class="stat-tile"><span>Sector Status</span><b>${node.charted ? "Charted" : "Uncharted"}</b></div>
          <div class="stat-tile"><span>Dark Matter Vein</span><b>${node.dmDeposit > 0 ? `${node.dmDeposit} DM` : "None"}</b></div>
        </div>
      </div>
      ${body}
    `
	};
}
function renderSystemPoiPopup(state, nodeId, poiId, tradeTab, detailId, tradeSliderQty, now, backLabel, marketUi) {
	const node = state.sector.nodes.find((n) => n.id === nodeId);
	const poi = node?.system?.pois.find((p) => p.id === poiId);
	if (!node || !poi) return {
		html: "",
		hasDrawer: false
	};
	const npcSurvey = getKnownNpcSurvey(state, nodeId, poi);
	const surveyCredit = npcSurvey ? `<div class="stat-tile" style="margin:8px 0">
    <span>Faction survey record</span><b style="color:${FACTIONS_CATALOG[npcSurvey.faction].color}">${escapeHtml(FACTIONS_CATALOG[npcSurvey.faction].name)}</b>
    <div class="dim">${formatStarwardDateShort(npcSurvey.discoveredSimMs)} · Independent survey</div>
  </div>` : "";
	const scienceHtml = renderPlanetaryScience(node, poi, state.sector.seed);
	const busy = isPoiBusy(state, nodeId, poiId);
	const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
	const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1e3;
	const onCooldown = poi.persistent && poi.lastHarvestedAt > 0 && now < poi.lastHarvestedAt + cdMs;
	const cdSec = onCooldown ? Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1e3) : 0;
	const skills = getShipSkillPools(state);
	const isHere = isShipStationedAt(state, nodeId);
	const dockedHere = isDockedAt(state, nodeId, poiId);
	const dockedElsewhere = isDockedAt(state, nodeId) && !dockedHere;
	const flyingHere = state.localFlight?.nodeId === nodeId && state.localFlight.targetPoiId === poiId;
	const flyingOther = Boolean(state.localFlight && !flyingHere);
	const inApproach = isWithinApproachRange(state, nodeId, poiId);
	const inDockRange = poi.kind === "base" ? isWithinDockingRange(state, nodeId, poiId) : false;
	const distPx = getDistanceToPoi(state, nodeId, poiId);
	const rangeLimit = poi.kind === "base" ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
	const canOperateLocal = isHere && !dockedElsewhere && !state.localFlight && inApproach;
	const canVisitAnchorHome = state.sector.depth === 1 && nodeId === 0 && poi.id === "planet-0" && poi.kind === "planet" && canOperateLocal;
	const flyPct = flyingHere && state.localFlight ? Math.min(100, Math.round(state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs) * 100)) : 0;
	const flyActionInline = isHere && !dockedHere ? dockedElsewhere ? ` <button type="button" style="min-height:30px;padding:3px 9px;font-size:0.78rem;margin-left:8px" data-action="undock-station">Undock</button>` : flyingHere ? "" : (poi.kind === "base" ? !inDockRange : !inApproach) ? ` <button type="button" class="primary" style="min-height:30px;padding:3px 9px;font-size:0.78rem;margin-left:8px" data-action="fly-poi" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" >${`Fly Here (${Math.round(distPx ?? 0)}u)`}</button>` : "" : "";
	const remoteBanner = !isHere ? `<div class="warn-callout" style="margin-bottom:10px">${escapeHtml(getRemoteActionReason(state, node.name))}</div>` : flyingHere ? `<div class="warn-callout" style="margin-bottom:10px;border-color:rgba(100,244,223,0.45)">Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>) — local services unlock upon arrival.</div>` : dockedElsewhere ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Undock from your current station before interacting here.</span>${flyActionInline}</div>` : poi.kind === "base" && !dockedHere ? !inDockRange ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Distance ${Math.round(distPx ?? 0)}u (docking range ${rangeLimit}u). Fly closer before docking.</span>${flyActionInline}</div>` : `<div class="warn-callout" style="margin-bottom:10px;border-color:rgba(100,244,223,0.45);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Within docking corridor (${Math.round(distPx ?? 0)}u). Dock to access station markets, refinery, storage, and contracts.</span><button type="button" class="primary" style="min-height:30px;padding:3px 9px;font-size:0.78rem" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}">Dock Now</button></div>` : poi.kind !== "base" && !inApproach ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Distance ${Math.round(distPx ?? 0)}u (approach range ${rangeLimit}u). Fly within approach range to interact.</span>${flyActionInline}</div>` : "";
	let drawerHtml = null;
	if (detailId?.startsWith("good:")) {
		const gid = detailId.slice(5);
		if (getGoodDef(gid)) {
			const mkt = poi.station?.market || (poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered ? poi.hub?.market : void 0);
			const faction = getPoiFaction(poi);
			let extra = "";
			if (mkt) {
				const b = getDynamicMarketPrice(gid, mkt, faction, "buy", state, skills.trade);
				const s = getDynamicMarketPrice(gid, mkt, faction, "sell", state, skills.trade);
				extra = `
          <div class="stat-tile" style="margin-top:8px">
            <span>Local Supply Chain</span>
            <b style="font-size:0.86rem">${mkt.produces.includes(gid) ? "Local Producer (Surplus)" : mkt.consumes.includes(gid) ? "Industrial Consumer (High Demand)" : "Transit Commodity"}</b>
            <div class="dim">Stock: ${b.stock} · Scarcity x${s.scarcityMult.toFixed(2)}</div>
          </div>
        `;
			}
			drawerHtml = renderGoodDetailDrawer(state, gid, extra);
		}
	}
	if (poi.kind === "planet" && poi.hub) {
		const hub = poi.hub;
		const factionMeta = FACTIONS_CATALOG[hub.faction];
		const marketAccess = evaluateMarketAccess(state, nodeId, poiId);
		const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
		const activeTab = tradeTab === "trade" ? "trade" : "overview";
		const tabBar = `
      <div class="tab-strip">
        <button type="button" class="${activeTab === "overview" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="overview">Planet &amp; Outpost</button>
        ${poi.frontierOutpost ? "" : `<button type="button" class="${activeTab === "trade" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="trade" ${commercialKnown ? "" : "disabled"}>${commercialKnown ? "Commercial Market" : "Market (Survey Required)"}</button>`}
      </div>
    `;
		let inner = "";
		if (activeTab === "trade") {
			if (!commercialKnown) inner = `
          ${remoteBanner}
          <div class="warn-callout" style="margin-top:8px">
            <b>Commercial Infrastructure Unrevealed</b>
            <div class="dim" style="margin-top:4px">${escapeHtml(marketAccess.reason)}</div>
          </div>
          ${!poi.explored ? `<div style="margin-top:10px"><button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>Survey Surface Sites (+${poi.dataBonus} Data)</button></div>` : ""}
        `;
			else inner = `
          ${remoteBanner}
          ${renderMarketConsoleHtml(state, node, poi, hub.market, hub.faction, `${hub.archetype} Hub`, marketAccess, skills.trade, detailId, tradeSliderQty, marketUi, now)}
        `;
		} else {
			canOperateLocal && !hub.outpostSettled && state.credits >= INITIAL_PRICES.outpost.settleCredits && getUnreservedGoodQty(state, "rations") >= INITIAL_PRICES.outpost.settleRations && (getUnreservedGoodQty(state, "water"), INITIAL_PRICES.outpost.settleWater);
			const outpostCaps = hub.outpostSettled ? getOutpostCapabilities(poi) : [];
			hub.outpostSettled && `${ACTIVITY_RECIPES.filter((r) => r.locationKind === "outpost").map((r) => renderProductionRecipeCard(state, r, poi, outpostCaps, isHere, nodeId)).join("")}`;
			const outpostCard = "";
			const surveySurfaceRow = !poi.explored ? `<div class="row-item">
             <div>
               <b>Geological &amp; Surface Survey</b>
               <div class="dim">Reveal pre-existing planetary installations &amp; any commercial facility (+${poi.dataBonus} Data, one-time discovery)</div>
             </div>
             <button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>Survey Surface</button>
           </div>` : `<div class="stat-tile" style="margin-bottom:8px">
             <span>Surface Survey</span>
             <b style="color:var(--accent)">Complete · Installations &amp; ${commercialKnown ? "Commercial Hub" : "Deposits"} Cataloged</b>
           </div>`;
			const surveyRow = busy ? `<div class="stat-tile"><span>Probe Recon Active</span><b>${escapeHtml(busy.label)} · ${formatDuration(Math.max(0, (busy.endTime - now) / 1e3))}</b></div>` : onCooldown ? `<div class="stat-tile"><span>Surface Probe Cooling</span><b>Ready in ${formatDuration(cdSec)}</b></div>` : `<div class="row-item">
               <div><b>Send Unmanned Recon Probe</b><div class="dim">Launches from current flagship position · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
               <button type="button" class="${isHere && freeProbes > 0 ? "primary" : ""}" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? "" : "disabled"}>Launch Probe</button>
             </div>`;
			inner = `${remoteBanner}${getExploreMilestonesHtml(poi, busy, true, commercialKnown)}${surveySurfaceRow}${renderPoiDepositsSectionHtml(poi)}${outpostCard}${commercialKnown && hub.archetype === "Research" ? renderResearchArchiveBuyerHtml(state, nodeId, poiId, canOperateLocal) : ""}${surveyRow}`;
		}
		const kickerLabel = poi.frontierOutpost ? `${node.name} · Frontier Outpost` : commercialKnown ? `${node.name} · ${factionMeta.shortName} ${hub.archetype} Hub` : `${node.name} · ${poi.explored ? "Surveyed Planet" : "Unconfirmed Planet"}`;
		const heroSummary = poi.frontierOutpost ? "<p class=\"dim\">Your frontier outpost provides storage and local facilities.</p>" : commercialKnown ? `<p class="dim" style="margin:0 0 8px">${escapeHtml(hub.archetype)} commercial market active. Trade goods within approach range.</p>
         <div class="dim" style="font-size:0.8rem">
           <b>Produces:</b> ${hub.market.produces.map((id) => getGoodDef(id).name).join(", ")}<br/>
           <b>Consumes:</b> ${hub.market.consumes.map((id) => getGoodDef(id).name).join(", ")}
         </div>` : `<p class="dim" style="margin:0 0 8px">Unconfirmed planetary surface in ${escapeHtml(node.name)}.</p>
         <div class="dim" style="font-size:0.8rem">Survey surface sites within approach range to reveal any pre-existing installations or commercial markets.</div>`;
		const planetSettlement = commercialKnown ? generateSettlementProfile(poi, state.sector.seed, nodeId) : null;
		const planetBanner = planetSettlement ? `${renderSceneBanner(planetSettlement.sceneKey, kickerLabel, poi.name, planetSettlement.motto)}
         ${planetSettlement.contacts[0] ? `<div class="settlement-card">${renderPortraitFrame(planetSettlement.contacts[0].speakerKey === "kael" ? "Kael" : poi.name, "sm")}<div><div class="settlement-contact-head"><b>${escapeHtml(planetSettlement.contacts[0].name)}</b><span>${escapeHtml(planetSettlement.contacts[0].role)}</span></div><p>${escapeHtml(planetSettlement.contacts[0].rumor)}</p></div></div>` : ""}` : "";
		return wrapWithDrawer(`
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:${commercialKnown ? factionMeta.color : "var(--dim)"}">${escapeHtml(kickerLabel)}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      ${planetBanner || `<div class="node-hero"><div class="node-emblem">${poiEmblemSvg(poi)}</div><div>${heroSummary}</div></div>`}
      ${surveyCredit}
      ${scienceHtml}
      ${tabBar}
      ${state.sector.depth === 1 && nodeId === 0 && poi.id === "planet-0" && poi.kind === "planet" ? `<div class="row-item" style="margin-top:8px"><div><b>Home Alley · Lower Port</b><div class="dim">Visit the pilot’s home on Anchor. Your ship must be in local approach range.</div></div><button type="button" class="${canVisitAnchorHome ? "primary" : ""}" data-action="enter-anchor-home" ${canVisitAnchorHome ? "" : "disabled"}>Visit Home</button></div>` : ""}
      ${inner}
    `, drawerHtml);
	}
	if (poi.kind === "base" && poi.station) {
		const st = poi.station;
		const isAnchor = isHeliosAnchorStation(state.sector.depth, nodeId, poiId);
		const canUseVault = st.claimed || isAnchor;
		const factionMeta = FACTIONS_CATALOG[st.faction];
		const dockCdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (st.level - 1) * 2);
		const dockRem = st.lastDockAt > 0 ? Math.max(0, Math.ceil((st.lastDockAt + dockCdSec * 1e3 - now) / 1e3)) : 0;
		const upCost = stationUpgradeCost(st.level);
		const freeFer = getUnreservedGoodQty(state, "ferronium");
		const canDockHere = isHere && !dockedElsewhere && !flyingHere && !flyingOther && inDockRange;
		const canClaim = !isAnchor && dockedHere && !st.claimed && state.credits >= INITIAL_PRICES.station.claimCredits && state.data >= INITIAL_PRICES.station.claimData && freeFer >= INITIAL_PRICES.station.claimFerronium;
		const canUp = dockedHere && st.level < INITIAL_PRICES.station.maxLevel && state.credits >= upCost.credits && state.data >= upCost.data && freeFer >= upCost.ferronium;
		const stationMarketAccess = evaluateMarketAccess(state, nodeId, poiId);
		const tabBar = `
      <div class="tab-strip">
        <button type="button" class="${tradeTab === "overview" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="overview">Station Ops</button>
        <button type="button" class="${tradeTab === "market" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="market">Station Market</button>
 <button type="button" class="${tradeTab === "trade" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="trade">Storage</button>
        <button type="button" class="${tradeTab === "contracts" ? "active" : ""}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="contracts">Contracts</button>
      </div>
    `;
		let inner = "";
		if (tradeTab === "market") inner = `
        ${remoteBanner}
        ${renderMarketConsoleHtml(state, node, poi, st.market, st.faction, `${st.specialty} Station Mk.${st.level}`, stationMarketAccess, skills.trade, detailId, tradeSliderQty, marketUi, now)}
      `;
		else if (tradeTab === "trade") {
			const stationStorageView = getLocationInventoryView(state, {
				kind: "station",
				depth: state.sector.depth,
				nodeId,
				poiId
			});
			const canDepositVault = Boolean(stationStorageView?.canDeposit);
			const canWithdrawVault = Boolean(stationStorageView?.canWithdraw);
			const legacyWithdrawOnly = stationStorageView?.storageRights === "withdraw_only";
			const vaultHtml = canUseVault || legacyWithdrawOnly ? `
          <div style="margin-top:14px">
            <div class="popup-kicker" style="color:var(--warn)">${isAnchor ? "League Starter Storage Vault (Leased)" : legacyWithdrawOnly ? "Legacy Station Warehouse (Withdraw Only Until Claimed)" : "Hoarding Warehouse"} (${tradeSliderQty}x Batch)</div>
            ${renderTradeSlider(tradeSliderQty, "Vault Qty")}
            <div class="scroll-list-box">
              ${GOODS_LIST.map((g) => {
				const held = state.cargo[g.id] || 0;
				const free = getUnreservedGoodQty(state, g.id);
				const vaulted = st.warehouse?.[g.id] || 0;
				const cornered = isMarketCornered(state, g.id);
				return `
                  <div class="row-item">
                    <div>
                      <b style="display:inline-flex;align-items:center">${goodIconSvg(g.id, 16)}${escapeHtml(g.name)}</b>
                      ${cornered ? "<span class=\"badge-count\" style=\"color:var(--warn)\">MONOPOLY</span>" : ""}
                      <div class="dim num" style="font-size:0.78rem">Ship Free: ${free}${held > free ? ` (${held} Hold)` : ""} · Station Vault: ${vaulted}</div>
                    </div>
                    <div style="display:flex;gap:5px;align-items:center">
                      <button type="button" style="min-height:32px;padding:3px 9px;font-size:0.78rem" data-action="deposit-warehouse" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-good="${g.id}" data-qty="${tradeSliderQty}" ${dockedHere && canDepositVault && free > 0 ? "" : "disabled"}>Store ${tradeSliderQty}</button>
                      <button type="button" style="min-height:32px;padding:3px 9px;font-size:0.78rem" data-action="withdraw-warehouse" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-good="${g.id}" data-qty="${tradeSliderQty}" ${dockedHere && canWithdrawVault && vaulted > 0 ? "" : "disabled"}>Load ${tradeSliderQty}</button>
                      ${arrowBtn(`good:${g.id}`, detailId, `Inspect ${g.name} details`)}
                    </div>
                  </div>
                `;
			}).join("")}
            </div>
          </div>
        ` : `<p class="dim" style="margin-top:14px">Claim Station Ownership on the <b>Station Ops</b> tab to unlock the Hoarding Warehouse Vault.</p>`;
			inner = `
        ${remoteBanner}
        
        ${renderResearchArchiveBuyerHtml(state, nodeId, poiId, dockedHere)}
        ${vaultHtml}
      `;
		} else if (tradeTab === "contracts") {
			const activeList = state.contracts.filter((c) => c.status === "active");
			const availList = state.contracts.filter((c) => c.status === "available");
			inner = `
        ${remoteBanner}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span class="dim">Earn Credits, Data, Dark Matter &amp; Faction Rep</span>
          <button type="button" style="min-height:34px;padding:4px 10px;font-size:0.82rem" data-action="refresh-contracts" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${dockedHere ? "" : "disabled"}>Refresh Board</button>
        </div>
        ${activeList.map((c) => {
				const rem = Math.max(0, ((c.endTime || now) - now) / 1e3);
				const pct = Math.max(4, Math.min(100, (now - (c.startTime || now)) / Math.max(1e3, c.durationSec * 1e3) * 100));
				return `
              <div class="stat-tile" style="margin-bottom:8px">
                <span>Active · ${escapeHtml(c.faction)}</span>
                <b>${escapeHtml(c.title)} · ${formatDuration(rem)}</b>
                <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
              </div>
            `;
			}).join("")}
        ${availList.map((c) => {
				const costText = [c.creditCost > 0 ? `${formatNum(c.creditCost)} CR` : "", c.goodId && c.goodQty ? `${c.goodQty}x ${getGoodDef(c.goodId).name}` : ""].filter(Boolean).join(" + ");
				const rewardText = [
					c.creditReward > 0 ? `+${formatNum(c.creditReward)} CR` : "",
					c.dataReward > 0 ? `+${c.dataReward} Data` : "",
					c.dmReward > 0 ? `+${c.dmReward} DM` : "",
					c.repReward ? `+${c.repReward} Rep` : ""
				].filter(Boolean).join(" · ");
				const reqQty = c.goodQty || 1;
				const freeQty = c.goodId ? getUnreservedGoodQty(state, c.goodId) : 0;
				const heldQty = c.goodId ? state.cargo[c.goodId] || 0 : 0;
				const canAccept = dockedHere && state.credits >= c.creditCost && (!c.goodId || freeQty >= reqQty);
				const reserveNote = c.goodId && heldQty >= reqQty && freeQty < reqQty ? ` (${heldQty - freeQty} reserved)` : "";
				return `
              <div class="row-item">
                <div>
                  <b>${escapeHtml(c.title)}</b> <span class="dim">(${escapeHtml(c.faction)} · ${c.durationSec}s)</span>
                  <div class="dim">${escapeHtml(c.description)}</div>
                  <div class="dim num" style="color:var(--accent);font-size:0.78rem">Cost: ${costText || "Free"}${reserveNote} → Reward: ${rewardText}</div>
                </div>
                <button type="button" class="${canAccept ? "primary" : ""}" data-action="accept-contract" data-contract="${escapeHtml(c.id)}" ${canAccept ? "" : "disabled"}>Sign</button>
              </div>
            `;
			}).join("")}
      `;
		} else inner = `
        ${remoteBanner}
        <div class="row-item" style="border-top:0;padding-top:4px">
          <div>
            <b>${dockedHere ? "Docking Mooring &amp; Recharge Bay" : "Dock, Repair Hull &amp; Recharge"}</b>
            <div class="dim">${dockedHere ? `Docked at ${escapeHtml(poi.name)} · Undock to maneuver or engage Warp Drive` : `Restores Hull HP &amp; +Warp Charge at ${st.specialty} Station`}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${dockedHere ? `<button type="button" class="primary" data-action="undock-station">Undock</button>
                   <button type="button" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${dockRem > 0 ? "disabled" : ""}>${dockRem > 0 ? `Cooling (${dockRem}s)` : "Recharge"}</button>` : `<button type="button" class="${canDockHere ? "primary" : ""}" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canDockHere ? "" : "disabled"}>
                     ${!isHere ? "Remote" : !inDockRange ? "Approach First" : dockRem > 0 ? "Dock Now" : "Dock &amp; Recharge"}
                   </button>`}
          </div>
        </div>
        ${isAnchor ? `<div class="stat-tile" style="margin:8px 0">
                 <span>Owner: Frontier Trade League · Starter Port</span>
                 <b>League-Operated Starter Storage &amp; Market Access</b>
                 <div class="dim">Helios Anchor remains League property. You hold permanent docking, commercial market, refinery, and starter storage access here, without private station ownership.</div>
               </div>` : st.claimed ? `<div class="stat-tile" style="margin:8px 0">
                   <span>Station Owned (${st.specialty}) · Warehouse &amp; Facilities Active</span>
                   <b>Player-Controlled Warehouse &amp; Industrial Facilities</b>
                   <div class="dim">${st.assignedCrewId ? "Commander stationed" : "Unassigned — assign Crew in Crew Roster"}</div>
                 </div>` : `<div class="row-item">
                   <div>
                     <b>Claim Station Ownership</b>
                     <div class="dim">Unlock Warehouse Vault &amp; Facility Control · ${INITIAL_PRICES.station.claimCredits} CR + ${INITIAL_PRICES.station.claimData} Data + ${INITIAL_PRICES.station.claimFerronium}x Ferronium</div>
                   </div>
                   <button type="button" class="${canClaim ? "primary" : ""}" data-action="claim-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canClaim ? "" : "disabled"}>Claim</button>
                 </div>`}
        <div class="row-item">
          <div>
            <b>Expand Station Modules (Mk.${st.level}/${INITIAL_PRICES.station.maxLevel})</b>
            <div class="dim">+20% ${escapeHtml(node.name)} System yield, storage capacity &amp; facility throughput</div>
          </div>
          ${st.level >= INITIAL_PRICES.station.maxLevel ? "<span class=\"badge-count\">MAX Mk.4</span>" : `<button type="button" class="${canUp ? "primary" : ""}" data-action="upgrade-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canUp ? "" : "disabled"}>
                   ${formatNum(upCost.credits)} CR + ${upCost.data} Data${upCost.ferronium > 0 ? ` + ${upCost.ferronium} Fer` : ""}
                 </button>`}
        </div>
      `;
		const stationSettlement = generateSettlementProfile(poi, state.sector.seed, nodeId);
		const stationContact = stationSettlement.contacts[1] || stationSettlement.contacts[0];
		return wrapWithDrawer(`
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:${factionMeta.color}">${escapeHtml(node.name)} · ${escapeHtml(factionMeta.shortName)} · ${st.claimed ? "Owned" : isAnchor ? "League Starter" : "Neutral"} ${escapeHtml(stationSettlement.archetypeLabel)} Mk.${st.level}${dockedHere ? " · DOCKED" : ""}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      ${renderSceneBanner(stationSettlement.sceneKey, `${stationSettlement.archetypeLabel} · Bonus ×${getSystemStationBonus(node).toFixed(2)}`, poi.name, stationSettlement.motto)}
      ${stationContact ? `<div class="settlement-card">${renderPortraitFrame(stationContact.speakerKey === "kael" ? "Kael" : poi.name, "sm")}<div><div class="settlement-contact-head"><b>${escapeHtml(stationContact.name)}</b><span>${escapeHtml(stationContact.role)}</span></div><p>${escapeHtml(stationContact.rumor)}</p></div></div>` : ""}
      ${tabBar}
      ${inner}
    `, drawerHtml);
	}
	let body = "";
	const depositsSection = renderPoiDepositsSectionHtml(poi);
	if (poi.kind === "asteroids") body = `
      ${remoteBanner}
      ${depositsSection}
      <div class="extraction-actions">
        <div class="extraction-action">
          <div><b>Mining run</b><p>Draw a mining encounter from this belt's finite deposits.</p></div>
          <button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="start-mining-cards" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>Start run</button>
        </div>
      </div>
      ${busy ? `<div class="stat-tile"><span>Active Belt Probe/Crew</span><b>${escapeHtml(busy.label)} · ${formatDuration(Math.max(0, (busy.endTime - now) / 1e3))}</b></div>` : `<div class="extraction-action">
               <div><b>Send Automated Mining Probe</b><div class="dim">Extracts from finite belt deposits · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
               <button type="button" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? "" : "disabled"}>Launch Probe</button>
             </div>`}
    `;
	else if (poi.kind === "encounter") body = `
      ${remoteBanner}
      <div style="margin:10px 0 12px">
        <button type="button" class="${canOperateLocal ? "primary" : ""}" style="width:100%" data-action="start-encounter-cards" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>
          Open Rolling Encounter Deck
        </button>
      </div>
      <div class="row-item">
        <div><b>Send Recon Probe First</b><div class="dim">${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
        <button type="button" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? "" : "disabled"}>Launch Probe</button>
      </div>
    `;
	else if (busy) {
		const rem = Math.max(0, (busy.endTime - now) / 1e3);
		body = `${remoteBanner}${poi.kind === "planet" || poi.kind === "moon" ? getExploreMilestonesHtml(poi, busy, false, false) : ""}${depositsSection}<div class="stat-tile"><span>Survey Active</span><b>${escapeHtml(busy.label)} · ${formatDuration(rem)} remaining</b></div>`;
	} else if (onCooldown) body = `${remoteBanner}${poi.kind === "planet" || poi.kind === "moon" ? getExploreMilestonesHtml(poi, busy, false, false) : ""}${depositsSection}<div class="stat-tile"><span>Surface Survey Cooling</span><b>Ready in ${formatDuration(cdSec)}</b></div>`;
	else {
		const isCelestialBody = poi.kind === "planet" || poi.kind === "moon";
		body = `
      ${remoteBanner}
      ${isCelestialBody ? getExploreMilestonesHtml(poi, busy, false, false) : ""}
      ${depositsSection}
      ${isCelestialBody && !poi.explored ? `<div class="row-item">
               <div><b>Surface Geological Survey</b><div class="dim">One-time discovery &amp; installation scan (+${poi.dataBonus} Data, finite deposit sample)</div></div>
               <button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>Survey Surface</button>
             </div>` : isCelestialBody ? `<div class="stat-tile" style="margin-bottom:8px"><span>Geological Survey</span><b style="color:var(--accent)">Surface Surveyed · Initial discovery complete (No Commercial Market)</b></div>` : ""}
      ${poi.kind === "deposit" ? `<div class="row-item">
               <div><b>Tractor-Beam Harvest</b><div class="dim">Draws finite ore from remaining deposit reserves</div></div>
               <button type="button" class="${canOperateLocal ? "primary" : ""}" data-action="quick-collect-poi" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? "" : "disabled"}>Collect Now</button>
             </div>` : ""}
      <div class="row-item">
        <div><b>Send Unmanned Recon Probe</b><div class="dim">Launches from flagship coordinates · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
        <button type="button" class="${isHere && freeProbes > 0 ? "primary" : ""}" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? "" : "disabled"}>Launch Probe</button>
      </div>
      <div style="margin-top:10px">
        <div class="popup-kicker">Or Dispatch Personnel</div>
        ${renderCrewDispatchList(state, "launch-sys-crew", nodeId, poiId, isHere)}
      </div>
    `;
	}
	return {
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.name)} System · ${escapeHtml(poi.subtitle)}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      <div class="node-hero">
        <div class="node-emblem">${poiEmblemSvg(poi)}</div>
        <div>
          <p class="dim" style="margin:0 0 10px">${escapeHtml(poi.description)}</p>
          <div class="stat-grid" style="margin:0">
            <div class="stat-tile"><span>System Bonus</span><b>x${getSystemStationBonus(node).toFixed(2)}</b></div>
            <div class="stat-tile"><span>Yield Mult</span><b>x${poi.yieldMult}</b></div>
            <div class="stat-tile"><span>Data Bonus</span><b>+${poi.dataBonus}</b></div>
          </div>
        </div>
      </div>
      ${surveyCredit}
      ${scienceHtml}
      ${body}
    `
	};
}
function encounterArt(family) {
	return `<svg viewBox="0 0 80 64" class="enc-art" aria-hidden="true">
    <path d="M8 54 40 42 72 54 40 62Z" fill="currentColor" opacity=".12"/>
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${{
		vein: "<path d=\"M35 49 29 31 40 15 51 30 46 49Z M29 31 40 36 51 30 M40 15 40 36 46 49\"/>",
		contact: "<circle cx=\"40\" cy=\"33\" r=\"9\"/><ellipse cx=\"40\" cy=\"33\" rx=\"23\" ry=\"8\" transform=\"rotate(-22 40 33)\"/>",
		hazard: "<path d=\"M40 13 62 48 18 48Z M40 24V36 M40 41V43\"/>",
		hostile: "<path d=\"M40 13 57 20 54 38 40 50 26 38 23 20Z M31 30 49 30 M40 22V39\"/>"
	}[family] || ""}</g>
    <circle cx="13" cy="17" r="1.3" fill="currentColor" opacity=".5"/>
    <circle cx="65" cy="12" r="1" fill="currentColor" opacity=".7"/>
  </svg>`;
}
function renderCardsPopup(state, backLabel) {
	const run = state.activeCardRun;
	if (!run) return {
		hasDrawer: false,
		html: `
        <div class="popup-head">
          <div><div class="popup-kicker">Exploration Deck</div><h2>No Active Card Draw</h2></div>
          ${renderOverlayControls(backLabel, "Close")}
        </div>
        <p class="dim">Enter a Star System and click <b>Sweep Contacts</b>, an <b>Asteroid Belt</b>, or a <b>Rolling Encounter</b> to draw from the deck.</p>
      `
	};
	const traits = aggregateShipTraitEffects(state.crew);
	const captain = state.crew.find((c) => c.rank === "Captain" && c.assignment.kind === "ship" && c.hp > 10);
	const captainCanAct = Boolean(captain && !run.captainUsed && run.phase === "rigging");
	const cardsHtml = run.cards.map((c, idx) => {
		const isDrawn = run.drawnIndex === idx;
		if (run.phase === "resolved" || run.phase === "drawn" && !isDrawn) return "";
		const isRisky = c.family === "hazard" || c.family === "hostile";
		return `
        <article class="enc-card ${c.family} ${isDrawn ? "drawn-focus" : ""}">
          <div class="enc-card-visual">
            <span class="enc-card-number">CARD ${String(idx + 1).padStart(2, "0")}</span>
            ${encounterArt(c.family)}
          </div>
          <div class="enc-card-copy">
            <div class="enc-card-category">${escapeHtml(c.subtitle)}</div>
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.detail)}</p>
          </div>
          ${run.phase === "rigging" ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                   ${run.controlsLeft > 0 ? `<button type="button" data-action="reroll-card" data-index="${idx}">Replace card</button>` : ""}
                   ${isRisky && captainCanAct ? `<button type="button" class="void-btn" style="min-height:32px;padding:4px 8px;font-size:0.74rem" data-action="captain-override" data-index="${idx}" title="Captain Command Override (Once per draw)">Capt Override</button>` : ""}
                 </div>` : ""}
        </article>
      `;
	}).join("");
	let footer = "";
	if (run.phase === "rigging") footer = `
      <div class="enc-deck-footer">
        <span class="dim">Replace a card or draw from the deck.</span>
        <span class="enc-controls">Replacements left: <b>${run.controlsLeft}</b></span>
        <button type="button" class="primary" data-action="draw-card">Draw outcome</button>
      </div>
    `;
	else if (run.phase === "drawn" && run.drawnIndex !== null) {
		const drawn = run.cards[run.drawnIndex];
		footer = `
      <div style="margin-top:10px;padding:12px;border-radius:14px;border:1px solid rgba(255,180,105,0.48);background:rgba(44,22,22,0.45)">
        <div class="popup-kicker" style="color:var(--warn)">Card Pulled: ${escapeHtml(drawn.title)}</div>
        <div class="dim" style="margin-bottom:8px">
          Traits Active · Hazard Reduction -${traits.hazardReducePct}% · Floor Risk ≥ ${Math.max(INITIAL_PRICES.minFloorRiskPct, drawn.floorRiskPct)}% (Never 0%)
        </div>
        <button type="button" class="choice-card" data-action="resolve-card-tactic" data-tactic="safe">
          <b>${escapeHtml(drawn.tacticSafeLabel || "Safe Evasion")}</b>
          <span class="dim">Mitigated Hull risk (min ${Math.max(INITIAL_PRICES.minFloorRiskPct, drawn.floorRiskPct)}% floor) · Partial Mineral/Data salvage</span>
        </button>
        <button type="button" class="choice-card" data-action="resolve-card-tactic" data-tactic="bold">
          <b>${escapeHtml(drawn.tacticBoldLabel || "Bold Push")}</b>
          <span class="dim">Full Mineral &amp; Data haul · High chance of Hull &amp; Crew stress</span>
        </button>
      </div>
    `;
	} else if (run.phase === "resolved") footer = `
      <p class="dim" style="margin-top:8px">${escapeHtml(run.outcomeSummary || "")}</p>
      <div class="stat-grid">
        ${(run.outcomeStats || []).map((s) => `<div class="stat-tile"><span>${escapeHtml(s.label)}</span><b>${escapeHtml(s.value)}</b></div>`).join("")}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
        <button type="button" class="primary" data-action="close-overlay">Continue</button>
      </div>
    `;
	return {
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Encounter deck</div>
          <h2>${escapeHtml(run.sourceLabel)}</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      <div class="rolling-card-grid">${cardsHtml}</div>
      ${footer}
    `
	};
}
function renderCargoPopup(state, targetLoc, tradeSliderQty = 1, backLabel, detailId) {
	const res = renderCargoTransfersPopupHtml(state, targetLoc, tradeSliderQty, backLabel, detailId);
	return {
		html: res.html,
		hasDrawer: res.hasDrawer
	};
}
function renderCrewPopup(state, detailId, backLabel) {
	const offCount = countOfficers(state);
	const offCap = maxOfficerSlots(state);
	const crewCount = countEnlistedCrew(state);
	const crewCap = maxCrewSlots(state);
	const wageDue = totalPayrollCost(state);
	const traitsAgg = aggregateShipTraitEffects(state.crew);
	const facilities = [];
	for (const node of state.sector.nodes) for (const poi of node.system.pois) {
		if (poi.station?.claimed) facilities.push({
			kind: "station",
			nodeId: node.id,
			poiId: poi.id,
			label: `${poi.name} (${poi.station.specialty})`
		});
		if (poi.hub?.outpostSettled) facilities.push({
			kind: "outpost",
			nodeId: node.id,
			poiId: poi.id,
			label: `${poi.name} Outpost`
		});
	}
	let drawerHtml = null;
	if (detailId?.startsWith("crew:")) {
		const cid = detailId.slice(5);
		const member = state.crew.find((c) => c.id === cid) || (state.recruitOffer || []).find((c) => c.id === cid);
		if (member) {
			const wage = crewMemberWage(member);
			const moraleLabel = member.morale >= 80 ? "Inspired (1.15× Traits)" : member.morale < 40 ? "Low Morale (0.5× Traits!)" : "Steady (1.0×)";
			drawerHtml = `
        ${renderDetailCloseHeader(`${member.rank} Dossier`)}
        <h3>${escapeHtml(member.name)} · ${member.role}</h3>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Salary / 45s</span><b>${wage === 0 ? "Profit Share" : `${wage} CR`}</b></div>
          <div class="stat-tile"><span>Morale Effect</span><b style="font-size:0.84rem">${moraleLabel}</b></div>
        </div>
        <div class="popup-kicker" style="margin-top:8px">Active Traits</div>
        ${member.traits.map((tid) => {
				const def = getTraitDef(tid);
				return `
              <div class="stat-tile" style="margin-top:6px">
                <span style="color:${def.tone === "mixed" ? "var(--warn)" : "var(--accent)"}">${escapeHtml(def.name)}</span>
                <div class="dim" style="font-size:0.8rem">${escapeHtml(def.summary)}</div>
              </div>
            `;
			}).join("")}
        <div class="dim" style="font-size:0.8rem;margin-top:10px">${escapeHtml(ROLE_META[member.role]?.bonus || "")}</div>
      `;
		}
	}
	const supplyStrip = `
    <div class="supply-strip">
      ${[
		"rations",
		"water",
		"plants",
		"vitamins",
		"medicines"
	].map((id) => {
		const def = getGoodDef(id);
		const have = state.cargo[id] || 0;
		const free = getUnreservedGoodQty(state, id);
		return `<button type="button" data-action="supply-crew" data-good="${id}" ${free > 0 && state.crew.length > 0 ? "" : "disabled"}>
            ${goodIconSvg(id, 14)}Use ${escapeHtml(def.name)} (${free}${have > free ? `/${have}` : ""})
          </button>`;
	}).join("")}
    </div>
  `;
	const rosterHtml = `
    <div class="scroll-list-box crew-scroll-grid">
      <div class="dispatch-grid compact-crew-grid">
        ${state.crew.map((c) => {
		const busy = isCrewBusy(state, c.id);
		const xpPct = Math.min(100, Math.round(c.xp / Math.max(1, c.xpNext) * 100));
		const wage = crewMemberWage(c);
		const assignLabel = c.assignment.kind === "ship" ? "Flagship" : c.assignment.label;
		const facButtons = c.rank === "Captain" ? "" : facilities.filter((f) => !((c.assignment.kind === "station" || c.assignment.kind === "outpost") && c.assignment.poiId === f.poiId)).map((f) => `<button type="button" style="min-height:30px;padding:3px 7px;font-size:0.74rem" data-action="assign-crew-facility" data-crew="${escapeHtml(c.id)}" data-kind="${f.kind}" data-node="${f.nodeId}" data-poi="${escapeHtml(f.poiId)}" data-label="${escapeHtml(f.label)}" ${busy ? "disabled" : ""}>Post: ${escapeHtml(f.label.split(" ")[0])}</button>`).join("");
		return `
              <div class="entity-card compact-crew-card">
                <div class="crew-card-row">
                  <div class="portrait-box">${crewPortraitSvg(c)}</div>
                  <div style="min-width:0">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                      <span style="min-width:0"><span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b></span>
                      ${arrowBtn(`crew:${c.id}`, detailId, `Inspect ${c.name} traits`)}
                    </div>
                    <div class="dim num" style="font-size:0.76rem">${c.role} Lv.${c.level} · ${wage === 0 ? "0 CR" : `${wage} CR/45s`}</div>
                    <div class="dim num" style="font-size:0.74rem">HP ${Math.round(c.hp)}% · Mor ${Math.round(c.morale)}% · ${escapeHtml(assignLabel)}</div>
                    <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(" · ")}</div>
                    <div class="bar"><i style="width:${xpPct}%"></i></div>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                  ${c.assignment.kind !== "ship" ? `<button type="button" style="min-height:30px;padding:3px 8px;font-size:0.74rem" data-action="assign-crew-ship" data-crew="${escapeHtml(c.id)}">Return to Ship</button>` : facButtons || `<span class="dim" style="font-size:0.74rem">${c.rank === "Captain" ? "Command" : "Active Duty"}</span>`}
                  ${c.rank !== "Captain" ? `<button type="button" class="danger" style="min-height:30px;padding:3px 8px;font-size:0.74rem" data-action="ask-dismiss-crew" data-crew="${escapeHtml(c.id)}" ${busy ? "disabled" : ""}>Dismiss</button>` : ""}
                </div>
              </div>
            `;
	}).join("")}
      </div>
    </div>
  `;
	const candidatesHtml = (state.recruitOffer || []).map((c) => {
		const isOff = c.rank === "Officer";
		const cost = crewHireCost(isOff ? offCount : crewCount, c.rank);
		const hasRoom = isOff ? offCount < offCap : crewCount < crewCap;
		return `
        <div class="entity-card compact-crew-card">
          <div class="crew-card-row">
            <div class="portrait-box">${crewPortraitSvg(c)}</div>
            <div style="min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                <span style="min-width:0"><span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b></span>
                ${arrowBtn(`crew:${c.id}`, detailId, `Inspect ${c.name} traits`)}
              </div>
              <div style="color:${c.color};font-size:0.78rem;font-weight:600">${c.role} · Wage <span class="num">${crewMemberWage(c)} CR/45s</span></div>
              <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(" · ")}</div>
            </div>
          </div>
          <button type="button" class="primary" style="min-height:36px;padding:6px 10px" data-action="recruit-crew" data-crew="${escapeHtml(c.id)}" ${state.credits >= cost && hasRoom ? "" : "disabled"}>
            ${hasRoom ? `Hire ${c.rank} (${formatNum(cost)} CR)` : `${c.rank} Bays Full`}
          </button>
        </div>
      `;
	}).join("");
	return wrapWithDrawer(`
    <div class="popup-head">
      <div>
        <div class="popup-kicker">1 Captain + Max ${offCap} Officers + Max ${crewCap} Crew</div>
        <h2>Command Roster &amp; Payroll</h2>
      </div>
      ${renderOverlayControls(backLabel, "Close")}
    </div>
    <div class="stat-grid" style="margin-top:0">
      <div class="stat-tile"><span>Officers / Crew</span><b>${offCount}/${offCap} · ${crewCount}/${crewCap}</b></div>
      <div class="stat-tile"><span>Payroll (45s)</span><b style="color:var(--warn)">-${wageDue} CR</b></div>
      <div class="stat-tile"><span>Trait Bonuses</span><b>Mine x${traitsAgg.miningMult.toFixed(2)} · -${traitsAgg.hazardReducePct}% Haz</b></div>
    </div>
    <div class="popup-kicker">Crew Provisions</div>
    ${supplyStrip}
    ${rosterHtml}
    <div class="row-item" style="margin-top:12px">
      <div>
        <div class="popup-kicker">Recruitment Beacon</div>
        <b>Available Officers &amp; Specialists (Click ▶ for trait details)</b>
      </div>
      <button type="button" data-action="refresh-crew" ${state.data >= INITIAL_PRICES.crewRefreshDataCost ? "" : "disabled"}>
        Refresh (${INITIAL_PRICES.crewRefreshDataCost} Data)
      </button>
    </div>
    <div class="scroll-list-box crew-scroll-grid">
      <div class="dispatch-grid compact-crew-grid">${candidatesHtml}</div>
    </div>
  `, drawerHtml);
}
function renderFleetPopup(state, detailId, now = Date.now(), backLabel) {
	const cap = maxFleetSlots(state);
	const cost = fleetDeployCost(state.fleet.length);
	let drawerHtml = null;
	if (detailId?.startsWith("fleet:")) {
		const fid = detailId.slice(6);
		const v = state.fleet.find((x) => x.id === fid);
		if (v) {
			const eligible = state.crew.filter((c) => c.rank !== "Captain" && c.assignment.kind === "ship" && !isCrewBusy(state, c.id));
			const cargoCap = getFleetCargoCapacity(v);
			const cargoUsed = computeMapCapacityUnits(v.cargo);
			const cargoItems = Object.entries(v.cargo || {}).filter(([, q]) => (q || 0) > 0).map(([gid, q]) => `${Math.floor(q || 0)}× ${getGoodDef(gid).name}`);
			drawerHtml = `
        ${renderDetailCloseHeader("Escort Telemetry")}
        <h3>${escapeHtml(v.name)}</h3>
        <div class="dim">${escapeHtml(v.classLabel)} · Hull ${v.hullHp}/${v.hullMax} HP</div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Earned Credits</span><b>${formatNum(v.totalCredits)}</b></div>
          <div class="stat-tile"><span>Earned Data</span><b>${formatNum(v.totalData)}</b></div>
        </div>
        <div class="stat-tile" style="margin-bottom:8px">
          <span>Physical Cargo (${cargoUsed}/${cargoCap} u)</span>
          <div class="dim" style="font-size:0.78rem">${cargoItems.length > 0 ? escapeHtml(cargoItems.join(", ")) : "Empty hold (load via Logistics for physical trades)"}</div>
        </div>
        <div class="dim" style="font-size:0.8rem;margin-bottom:8px"><b>Last Report:</b> ${escapeHtml(v.lastReport)}</div>
        <div class="popup-kicker">Assign Ship Commander</div>
        ${v.commanderId ? `<button type="button" style="width:100%;margin-bottom:6px" data-action="assign-fleet-commander" data-fleet="${escapeHtml(v.id)}" data-crew="">Switch to Autopilot</button>` : ""}
        ${eligible.length > 0 ? eligible.map((c) => `<button type="button" style="width:100%;margin-top:4px" data-action="assign-fleet-commander" data-fleet="${escapeHtml(v.id)}" data-crew="${escapeHtml(c.id)}">Command: ${escapeHtml(c.name)} (${c.rank})</button>`).join("") : "<div class=\"dim\" style=\"font-size:0.78rem\">No idle shipboard Officers/Crew free to command.</div>"}
      `;
		}
	}
	const fleetHtml = state.fleet.length ? state.fleet.map((v) => {
		const cmd = v.commanderId ? state.crew.find((c) => c.id === v.commanderId) : null;
		const rem = v.active ? Math.max(0, Math.ceil((v.cycleEnd - now) / 1e3)) : 0;
		const cargoUsed = computeMapCapacityUnits(v.cargo);
		const cargoCap = getFleetCargoCapacity(v);
		return `
            <div class="entity-card" style="margin-top:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div>
                  <b>${escapeHtml(v.name)}</b> <span class="dim">(${escapeHtml(v.classLabel)})</span>
                  <div class="dim num" style="font-size:0.78rem">Hull ${v.hullHp}/${v.hullMax} · Hold ${cargoUsed}/${cargoCap}u · Cmd: ${cmd ? escapeHtml(cmd.name) : "AI Autopilot"} · ${v.active ? `${rem}s cycle` : "Docked (Repair Needed)"}</div>
                </div>
                ${arrowBtn(`fleet:${v.id}`, detailId)}
              </div>
              <div class="tab-strip" style="margin:4px 0">
                <button type="button" class="${v.order === "trade" ? "active" : ""}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="trade" disabled>Trade</button>
                <button type="button" class="${v.order === "bounty" ? "active" : ""}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="bounty" disabled>Bounty</button>
                <button type="button" class="${v.order === "explore" ? "active" : ""}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="explore" disabled>Explore</button>
              </div>
            </div>
          `;
	}).join("") : `<div class="stat-tile" style="margin-top:10px"><span>Active Escorts: 0/${cap}</span><div class="dim">No deployed escort vessels in this save.</div></div>`;
	return wrapWithDrawer(`
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Autonomous Fleet Hangar (${state.fleet.length}/${cap} Vessels)</div>
        <h2>Fleet Command Hangar</h2>
      </div>
      ${renderOverlayControls(backLabel, "Close")}
    </div>
    <div class="warn-callout" style="margin-bottom:10px">
      <b>Unavailable Until Stage 5 Economy Grounding:</b> Autonomous fleet commissioning and synthetic-yield orders are locked in the UI until Stage 5 replaces currency-printing fleet cycles with physical trade and logistics runs. Existing vessels remain inspectable below.
    </div>
    <div class="row-item" style="border-top:0;padding-top:2px">
      <div>
        <b>Commission Fleet Vessel (${state.fleet.length}/${cap})</b>
        <div class="dim">Cost: ${formatNum(cost.credits)} CR, ${cost.ferronium}x Ferronium, ${cost.data} Data · Gated until Stage 5</div>
      </div>
      <button type="button" data-action="deploy-fleet" disabled>Stage 5 Locked</button>
    </div>
    ${fleetHtml}
  `, drawerHtml);
}
function renderFactionsPopup(state, detailId, backLabel) {
	const factionIds = [
		"league",
		"guild",
		"syndicate"
	];
	let drawerHtml = null;
	if (detailId?.startsWith("faction:")) {
		const fid = detailId.slice(8);
		const meta = FACTIONS_CATALOG[fid];
		if (meta) {
			const rep = state.reputation[fid] || 0;
			drawerHtml = `
        ${renderDetailCloseHeader("Diplomatic Briefing", `color:${meta.color}`)}
        <h3>${escapeHtml(meta.name)}</h3>
        <div class="dim" style="margin:6px 0">${escapeHtml(meta.motto)}</div>
        <div class="stat-tile"><span>Current Standing</span><b>${rep >= 0 ? `+${rep}` : rep} / 100</b></div>
        <div class="dim" style="font-size:0.82rem;margin-top:8px">${escapeHtml(meta.perkSummary)}</div>
        ${fid === "league" ? "<p class=\"dim\">Local traffic · Trade couriers move available goods between League markets when a matching supply route exists.</p>" : fid === "guild" ? "<p class=\"dim\">Local traffic · Survey couriers visit public locations. Guild supply couriers can move goods between matching Guild markets.</p>" : ""}
        <div class="dim" style="font-size:0.78rem;margin-top:8px">Positive Rep grants up to -14% Hub purchase discount and +16% sale payouts.</div>
      `;
		}
	}
	const rows = factionIds.map((fid) => {
		const meta = FACTIONS_CATALOG[fid];
		const rep = state.reputation[fid] || 0;
		const pct = Math.max(4, Math.min(100, Math.round((rep + 100) / 200 * 100)));
		const label = rep >= 40 ? "Allied" : rep >= 10 ? "Cordial" : rep <= -20 ? "Hostile" : "Neutral";
		return `
        <div class="entity-card" style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <b style="color:${meta.color}">${escapeHtml(meta.name)}</b> <span class="badge-count">${label} (${rep >= 0 ? `+${rep}` : rep})</span>
              <div class="dim" style="font-size:0.8rem">${escapeHtml(meta.perkSummary)}</div>
            </div>
            ${arrowBtn(`faction:${fid}`, detailId)}
          </div>
          <div class="rep-bar-track">
            <div class="rep-bar-fill" style="width:${pct}%;background:${meta.color}"></div>
          </div>
        </div>
      `;
	}).join("");
	return wrapWithDrawer(`
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Sector Politics &amp; Standing</div>
        <h2>Faction Reputation</h2>
      </div>
      ${renderOverlayControls(backLabel, "Close")}
    </div>
    <p class="dim" style="margin-top:0">Trade routes, Contracts, Bounty patrols, and Market Hoarding shift faction loyalty across the frontier. Click <b>▶</b> for tariff effects.</p>
    ${rows}
  `, drawerHtml);
}
function renderJumpPopup(state, backLabel) {
	const preview = sectorJumpDarkMatterPreview(state);
	const atFrontier = state.sector.depth === state.unlockedSectorDepth;
	const readyToUnlock = preview.chartedCount >= 2;
	const inTransit = Boolean(state.shipTravel);
	const unlockedCards = Array.from({ length: state.unlockedSectorDepth }, (_, i) => i + 1).map((d) => {
		const isCurrent = d === state.sector.depth;
		const hist = state.sectorHistory.find((h) => h.depth === d);
		return `
        <div class="row-item">
          <div>
            <b>Sector ${d}: ${escapeHtml(isCurrent ? state.sector.name : hist?.name || `Sector ${d}`)}</b>
            <div class="dim">${isCurrent ? "Current Active Sector" : "Unlocked — Safe hyper-lane return anytime"}</div>
          </div>
          ${isCurrent ? "<span class=\"badge-count\">HERE</span>" : `<button type="button" class="primary" data-action="visit-sector" data-depth="${d}" ${inTransit ? "disabled" : ""}>Travel Here</button>`}
        </div>
      `;
	}).join("");
	const blurredNextCards = [state.unlockedSectorDepth + 1, state.unlockedSectorDepth + 2].map((d) => `
      <div class="sector-blurred-tile" style="margin-top:8px">
        <div class="sector-blurred-preview">
          <b>Sector ${d}: [REDACTED HYPER-EXPANSE]</b>
          <div class="dim">High-purity Voidium belts, Deep Research Enclaves &amp; Unknown Anomalies</div>
        </div>
        <div class="dim" style="margin-top:6px;font-size:0.78rem">
          ${d === state.unlockedSectorDepth + 1 ? "Chart 2+ systems in your frontier sector to clear the blur." : `Unlocks after clearing Sector ${d - 1}.`}
        </div>
      </div>
    `).join("");
	return {
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Galaxy Horizon · Sector ${state.unlockedSectorDepth} Unlocked</div>
          <h2>Sector Navigator &amp; Warp Jump</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>

      ${inTransit ? "<div class=\"warn-callout\" style=\"margin-bottom:10px\">Flagship is currently in warp transit — wait for arrival before jumping sectors.</div>" : ""}

      <div class="popup-kicker">Unlocked Sectors</div>
      ${unlockedCards}

      <div style="margin-top:14px">
        <div class="popup-kicker" style="color:var(--purple)">Shrouded Outer Frontier</div>
        ${blurredNextCards}
      </div>

      ${atFrontier ? `<div class="stat-grid" style="margin-top:12px">
               <div class="stat-tile"><span>Charted Outer Systems</span><b>${preview.chartedCount} / 2+ Req</b></div>
               <div class="stat-tile"><span>Jump Dark Matter</span><b style="color:var(--purple)">+${preview.total} DM</b></div>
             </div>
             <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px">
               <button type="button" data-action="close-overlay">Stay Here</button>
               <button type="button" class="void-btn" data-action="execute-jump" ${!inTransit && readyToUnlock ? "" : "disabled"}>
                 Unlock &amp; Jump to Sector ${state.sector.depth + 1} (+${preview.total} DM)
               </button>
             </div>` : `<p class="dim" style="margin-top:12px">Travel back to Sector ${state.unlockedSectorDepth} to push the frontier deeper.</p>`}
    `
	};
}
function renderCodexPopup(state, codexTab, saveSlots, backLabel) {
	let inner = "";
	if (codexTab === "discoveries") {
		const reports = state.researchReports || [];
		const unsoldCount = reports.filter((r) => r.soldToEntityId === null).length;
		const reportsHtml = reports.length > 0 ? `<div class="popup-kicker" style="margin-top:10px">Unique Research Reports (${unsoldCount}/${reports.length} Unsold)</div>` + reports.slice(0, 12).map((r) => `
                <div class="row-item">
                  <div>
                    <b>${escapeHtml(r.title)}</b> <span class="state-chip ${r.soldToEntityId ? "off" : "on"}">${r.soldToEntityId ? "SOLD" : "UNSOLD"}</span>
                    <div class="dim">${escapeHtml(r.subjectName)} · Rarity x${r.rarityScore} · ${formatNum(r.creditValue)} CR${r.soldToEntityId ? ` · Buyer: ${escapeHtml(r.soldToLabel || r.soldToEntityId)}` : " · Bring to Research Archive to sell"}</div>
                  </div>
                  <span class="dim num">S${r.sectorDepth}</span>
                </div>
              `).join("") : "";
		inner = `<div class="stat-grid" style="margin-top:0">
         <div class="stat-tile"><span>Unlocked Frontier</span><b>Sector ${state.unlockedSectorDepth}</b></div>
         <div class="stat-tile"><span>Research Reports</span><b>${unsoldCount} Unsold / ${reports.length}</b></div>
         <div class="stat-tile"><span>Lifetime Credits</span><b>${formatNum(state.lifetimeCredits)}</b></div>
       </div>` + reportsHtml + `<div class="popup-kicker" style="margin-top:10px">Discovery Log (${state.discoveries.length})</div>` + (state.discoveries.length ? state.discoveries.slice(0, 18).map((d) => `
          <div class="row-item">
            <div>
              <b>${escapeHtml(d.title)}</b>
              <div class="dim">${escapeHtml(d.detail)}</div>
            </div>
            <span class="dim num">S${d.depth}</span>
          </div>
        `).join("") : "<p class=\"dim\">No discoveries logged yet.</p>");
	} else if (codexTab === "feed") inner = state.feed.length ? state.feed.slice(0, 20).map((f) => `<div class="row-item"><span>${escapeHtml(f.text)}</span></div>`).join("") : "<p class=\"dim\">Flight log empty.</p>";
	else {
		const trackCards = MUSIC_TRACKS.map((t) => `
      <button type="button" class="track-card ${state.musicTrack === t.id ? "active" : ""}" data-action="select-track" data-track="${t.id}">
        <span class="popup-kicker">${escapeHtml(t.mood)} · ${t.bpm} BPM</span>
        <b>${escapeHtml(t.title)}</b>
        <span class="dim" style="font-size:0.78rem">${escapeHtml(t.description)}</span>
      </button>
    `).join("");
		const currentTextSize = getStoredTextSize();
		const textSizeButtons = TEXT_SIZE_OPTIONS.map((opt) => `
      <button type="button" class="text-size-btn ${currentTextSize === opt.id ? "active" : ""}" data-action="set-text-size" data-size="${opt.id}" title="${escapeHtml(opt.desc)}">
        <b>${escapeHtml(opt.label)}</b>
        <span class="dim" style="font-size:0.72rem">${escapeHtml(opt.desc)}</span>
      </button>
    `).join("");
		const storageStatus = getStorageStatus();
		const slotRows = saveSlots.map((slot) => {
			const isCurrent = slot.slotId === state.slotId;
			const label = slot.slotId.replace("slot-", "Slot ");
			const status = slot.status ?? (slot.exists ? "valid" : "empty");
			let metaText = "Empty Frontier Slot";
			if (status === "valid") {
				const locName = slot.currentSystemName || slot.sectorName || `Sector ${slot.sectorDepth}`;
				const knownTxt = slot.knownSystemsCount ? ` · ${slot.knownSystemsCount} known` : "";
				metaText = `Sector ${slot.sectorDepth} (${escapeHtml(locName)}${knownTxt}) · ${slot.darkMatter} DM · ${slot.crewCount} Crew`;
			} else if (status === "incompatible") metaText = `Incompatible Schema (v${slot.schemaVersion ?? "?"}) — Protected`;
			else if (status === "corrupt" || status === "error") metaText = `Unreadable (${escapeHtml(slot.errorMessage || "Storage error")}) — Preserved`;
			const canLoad = status === "valid" || status === "empty";
			return `
          <div class="row-item">
            <div>
              <b>${label}</b> ${isCurrent ? "<span class=\"badge-count\">ACTIVE</span>" : ""}
              <div class="dim">${metaText}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${isCurrent ? `<button type="button" data-action="save-now">Save</button>` : `<button type="button" class="primary" data-action="switch-slot" data-slot="${slot.slotId}" ${canLoad ? "" : "disabled"}>${status === "valid" ? "Load" : status === "empty" ? "Start Here" : "Locked"}</button>
                     <button type="button" data-action="save-to-slot" data-slot="${slot.slotId}" ${status === "incompatible" ? "disabled" : ""}>Save Here</button>`}
              <button type="button" class="danger" data-action="ask-reset-slot" data-slot="${slot.slotId}" ${!slot.exists && !isCurrent ? "disabled" : ""}>Wipe</button>
            </div>
          </div>
        `;
		}).join("");
		let backendBanner = "Session Memory Save Slots (Volatile — IndexedDB unsupported)";
		if (storageStatus.backend === "indexeddb") {
			if (storageStatus.persistent) backendBanner = "IndexedDB Save Slots (Schema v3 · Persistent)";
			else if (storageStatus.availability === "open-failed") backendBanner = "IndexedDB Save Slots (Unavailable — Database failed to open)";
			else backendBanner = "IndexedDB Save Slots (Connecting)";
		}
		const errorNotice = storageStatus.lastError ? `<div class="dim" style="color:var(--danger,#ff7a7a);margin:6px 0">${escapeHtml(storageStatus.lastError)}</div>` : "";
		inner = `
      <div class="entity-card" style="margin-bottom:14px">
        <div class="popup-kicker">Display &amp; Readability</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <b>Global Text Size</b>
          <span class="dim" style="font-size:0.78rem">Applies across HUD, menus, markets, crew &amp; panels</span>
        </div>
        <div class="text-size-strip" role="group" aria-label="Global Text Size">${textSizeButtons}</div>
      </div>

      <div style="margin-bottom:14px">
        <div class="row-item" style="border-top:0;padding-top:0">
          <div>
            <b>Space Exploration Synth Music</b>
            <div class="dim">Lookahead scheduled (30fps mobile smooth)</div>
          </div>
          <button type="button" class="${state.musicEnabled ? "primary" : "muted-btn"}" data-action="toggle-music">
            ${state.musicEnabled ? "Music: On" : "Music: Muted"}
          </button>
        </div>
        <div class="track-grid">${trackCards}</div>
        <div class="slider-row">
          <label for="music-vol" class="dim">Volume</label>
          <input id="music-vol" type="range" min="0" max="100" value="${Math.round(state.musicVolume * 100)}" data-action="music-volume"/>
          <span class="num dim">${Math.round(state.musicVolume * 100)}%</span>
        </div>
      </div>

      <div class="row-item">
        <div><b>Synthesized Sound Effects</b><div class="dim">Chimes for trades, card draws, and docks</div></div>
        <button type="button" class="${state.sfxEnabled ? "primary" : "muted-btn"}" data-action="toggle-sfx">${state.sfxEnabled ? "On" : "Muted"}</button>
      </div>
      <div class="row-item">
        <div><b>Starfield &amp; Particle VFX (30 FPS)</b><div class="dim">Deep-space starfield &amp; warp bursts</div></div>
        <button type="button" class="${state.vfxEnabled ? "primary" : "muted-btn"}" data-action="toggle-vfx">${state.vfxEnabled ? "On" : "Off"}</button>
      </div>

      <div style="margin-top:14px">
        <div class="popup-kicker">${backendBanner}</div>
        ${errorNotice}
        ${slotRows}
      </div>

      <div class="entity-card" style="margin-top:14px;border-color:rgba(255,122,122,0.45)">
        <div class="popup-kicker" style="color:var(--danger)">Reset Game Data</div>
        <div class="row-item" style="border-top:0;padding:4px 0 0">
          <div>
            <b>Reset Game to Fresh Start</b>
            <div class="dim">Erases current mission progress, credits, resources, cargo, and discoveries back to zero while keeping audio &amp; display settings.</div>
          </div>
          <button type="button" class="danger" data-action="ask-reset-game">Reset Game</button>
        </div>
      </div>
    `;
	}
	return {
		hasDrawer: false,
		html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Ship Archive &amp; Settings</div>
          <h2>Codex, Settings &amp; Saves</h2>
        </div>
        ${renderOverlayControls(backLabel, "Close")}
      </div>
      <div class="tab-strip">
        <button type="button" class="${codexTab === "discoveries" ? "active" : ""}" data-action="codex-tab" data-tab="discoveries">Discoveries</button>
        <button type="button" class="${codexTab === "feed" ? "active" : ""}" data-action="codex-tab" data-tab="feed">Flight Log</button>
        <button type="button" class="${codexTab === "settings" ? "active" : ""}" data-action="codex-tab" data-tab="settings">Settings &amp; Saves</button>
      </div>
      ${inner}
    `
	};
}
function renderPopupHtml(state, popup, codexTab, saveSlots, tradeSliderQty = 1, now = Date.now(), eventFilters = {
	severity: "all",
	category: "all",
	cycle: "all"
}, backLabel, marketUi) {
	if (!popup) return null;
	switch (popup.type) {
		case "node": return {
			...renderNodePopup(state, popup.nodeId, now, backLabel),
			narrow: false
		};
		case "systemPoi": {
			const rendered = renderSystemPoiPopup(state, popup.nodeId, popup.poiId, popup.tradeTab || "overview", popup.detailId, tradeSliderQty, now, backLabel, marketUi);
			const poi = state.sector.nodes.find((node) => node.id === popup.nodeId)?.system?.pois.find((item) => item.id === popup.poiId);
			const surface = poi && (poi.kind === "planet" || poi.kind === "moon") && !poi.subtitle.includes("Gas Giant") ? `<div class="row-item"><div><b>Planetary surface</b><div class="dim">Land to survey terrain, collect samples and inspect outpost sites. Approach the body first.</div></div><button type="button" class="primary" data-action="land-surface" data-node="${popup.nodeId}" data-poi="${escapeHtml(popup.poiId)}" ${canLandOnSurface(state, popup.nodeId, popup.poiId) ? "" : "disabled"}>Land &amp; Explore</button></div>` : "";
			return {
				...rendered,
				html: rendered.html + surface,
				narrow: false
			};
		}
		case "cards": return {
			...renderCardsPopup(state, backLabel),
			narrow: false
		};
		case "cargo": return {
			...renderCargoPopup(state, popup.targetLoc, tradeSliderQty, backLabel, popup.detailId),
			narrow: false
		};
		case "crew": return {
			...renderCrewPopup(state, popup.detailId, backLabel),
			narrow: false
		};
		case "ship": return null;
		case "fleet": return {
			...renderFleetPopup(state, popup.detailId, now, backLabel),
			narrow: false
		};
		case "factions": return {
			...renderFactionsPopup(state, popup.detailId, backLabel),
			narrow: false
		};
		case "jump": return {
			...renderJumpPopup(state, backLabel),
			narrow: false
		};
		case "calendar": return null;
		case "events": return renderEventsHistoryPopupHtml(state, eventFilters, backLabel);
		case "criticalAlerts": return renderCriticalAlertsPopupHtml(state);
		case "offlineSummary": return renderOfflineSummaryPopupHtml(state);
		case "prototypeNote": return renderPrototypeNotePopupHtml(backLabel);
		case "codex": return {
			...renderCodexPopup(state, codexTab, saveSlots, backLabel),
			narrow: false
		};
		case "result": return {
			narrow: true,
			hasDrawer: false,
			html: `
          <div class="popup-head">
            <div>
              <div class="popup-kicker">Telemetry Debrief</div>
              <h2>${escapeHtml(popup.title)}</h2>
            </div>
            ${renderOverlayControls(backLabel, "Close")}
          </div>
          <p class="dim">${escapeHtml(popup.summary)}</p>
          <div class="stat-grid">
            ${popup.stats.map((st) => `
              <div class="stat-tile"><span>${escapeHtml(st.label)}</span><b>${escapeHtml(st.value)}</b></div>
            `).join("")}
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px">
            <button type="button" class="primary" data-action="close-overlay">Continue</button>
          </div>
        `
		};
		case "confirm": {
			const attr = popup.confirmDataAttr || "slot";
			return {
				narrow: true,
				hasDrawer: false,
				html: `
          <div class="popup-head">
            <div>
              <div class="popup-kicker">Confirmation Required</div>
              <h2>${escapeHtml(popup.title)}</h2>
            </div>
            ${renderOverlayControls(backLabel, "Cancel")}
          </div>
          <p class="dim">${escapeHtml(popup.message)}</p>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
            <button type="button" data-action="overlay-back">Cancel</button>
            <button type="button" class="danger" data-action="${escapeHtml(popup.confirmAction)}" ${popup.confirmArg ? `data-${attr}="${escapeHtml(popup.confirmArg)}"` : ""}>Confirm</button>
          </div>
        `
			};
		}
	}
}
// src/ui/artTheme.ts
var DISTRICT_THEMES = {
	canopy: {
		id: "canopy",
		wall: "#486853",
		wallShade: "#2d4537",
		roof: "#30493c",
		roofHighlight: "#6f9c73",
		trim: "#7da87f",
		accent: "#8bc98d",
		windowCool: "#6ba59e",
		windowWarm: "#e6be72",
		atmosphereTint: "rgba(92, 168, 128, 0.08)",
		horizonGlow: "rgba(130, 198, 146, 0.14)",
		groundTint: "#11271e",
		ambientKind: "pollen",
		archetype: "garden",
		banner: "Cultivated Terraces"
	},
	north: {
		id: "north",
		wall: "#446878",
		wallShade: "#2b4552",
		roof: "#2c4a59",
		roofHighlight: "#8bc3c8",
		trim: "#89c4c6",
		accent: "#7ee0d5",
		windowCool: "#8bd6df",
		windowWarm: "#edd08c",
		atmosphereTint: "rgba(104, 198, 206, 0.09)",
		horizonGlow: "rgba(130, 224, 220, 0.15)",
		groundTint: "#0e242a",
		ambientKind: "mist",
		archetype: "conservatory",
		banner: "Bio-Dome Quarter"
	},
	northfreight: {
		id: "northfreight",
		wall: "#525c68",
		wallShade: "#343c46",
		roof: "#343f49",
		roofHighlight: "#7c8b99",
		trim: "#c9985a",
		accent: "#e0a95f",
		windowCool: "#5b8399",
		windowWarm: "#e8b367",
		atmosphereTint: "rgba(166, 140, 108, 0.07)",
		horizonGlow: "rgba(218, 168, 104, 0.12)",
		groundTint: "#171f27",
		ambientKind: "dust",
		archetype: "freight",
		banner: "North Transfer Yards"
	},
	lantern: {
		id: "lantern",
		wall: "#715648",
		wallShade: "#4a372e",
		roof: "#473932",
		roofHighlight: "#9a7a62",
		trim: "#e4a758",
		accent: "#f0b868",
		windowCool: "#5f8490",
		windowWarm: "#ffd285",
		atmosphereTint: "rgba(232, 162, 78, 0.09)",
		horizonGlow: "rgba(244, 182, 92, 0.17)",
		groundTint: "#221814",
		ambientKind: "lanterns",
		archetype: "market",
		banner: "Amber Lantern Walk"
	},
	center: {
		id: "center",
		wall: "#4c6770",
		wallShade: "#31444c",
		roof: "#2d414b",
		roofHighlight: "#7a9ea5",
		trim: "#62b3b0",
		accent: "#64f4df",
		windowCool: "#65a2b0",
		windowWarm: "#ecc073",
		atmosphereTint: "rgba(84, 184, 182, 0.07)",
		horizonGlow: "rgba(104, 212, 204, 0.13)",
		groundTint: "#102325",
		ambientKind: "mist",
		archetype: "port",
		banner: "Anchor Lower Port"
	},
	foundry: {
		id: "foundry",
		wall: "#5a4e4e",
		wallShade: "#3a3233",
		roof: "#3b3335",
		roofHighlight: "#857470",
		trim: "#d67e48",
		accent: "#f29552",
		windowCool: "#65808f",
		windowWarm: "#ffae63",
		atmosphereTint: "rgba(218, 122, 68, 0.09)",
		horizonGlow: "rgba(238, 136, 72, 0.16)",
		groundTint: "#1e1918",
		ambientKind: "sparks",
		archetype: "foundry",
		banner: "Smelter & Forges"
	},
	oldhab: {
		id: "oldhab",
		wall: "#685b60",
		wallShade: "#453b41",
		roof: "#423942",
		roofHighlight: "#968684",
		trim: "#b89882",
		accent: "#d9b594",
		windowCool: "#6c8799",
		windowWarm: "#eab974",
		atmosphereTint: "rgba(176, 146, 142, 0.08)",
		horizonGlow: "rgba(214, 174, 144, 0.13)",
		groundTint: "#1b171b",
		ambientKind: "dust",
		archetype: "habitat",
		banner: "First-Wave Blocks"
	},
	south: {
		id: "south",
		wall: "#4a6470",
		wallShade: "#2e414b",
		roof: "#2c404b",
		roofHighlight: "#7c9ea9",
		trim: "#72b0be",
		accent: "#7cd0e0",
		windowCool: "#6db0c2",
		windowWarm: "#ebc277",
		atmosphereTint: "rgba(92, 168, 198, 0.08)",
		horizonGlow: "rgba(116, 200, 224, 0.14)",
		groundTint: "#0f2027",
		ambientKind: "steam",
		archetype: "port",
		banner: "South Docks & Slips"
	},
	cargo: {
		id: "cargo",
		wall: "#505a65",
		wallShade: "#323a44",
		roof: "#303b45",
		roofHighlight: "#7a8a97",
		trim: "#d6ab5f",
		accent: "#f0c670",
		windowCool: "#5b8498",
		windowWarm: "#f0be6a",
		atmosphereTint: "rgba(196, 164, 96, 0.07)",
		horizonGlow: "rgba(228, 186, 108, 0.13)",
		groundTint: "#151c22",
		ambientKind: "steam",
		archetype: "cargo",
		banner: "Orbital Cargo Terminal"
	}
};
var BIOME_THEMES = {
	verdant: {
		id: "verdant",
		label: "Verdant Frontier",
		elevation: [
			"#1d352f",
			"#274738",
			"#335a43",
			"#446d4c",
			"#5a8056",
			"#769664",
			"#98ad77"
		],
		shadow: "#12241f",
		highlight: "#b8cc8c",
		accent: "#6ee0a8",
		crystalMain: "#b8864c",
		crystalEdge: "#66d9b8",
		crystalCore: "#d9fff1",
		mistTop: "rgba(130, 212, 168, 0.16)",
		mistBottom: "rgba(22, 48, 40, 0.24)",
		backdropInner: "#183732",
		backdropOuter: "#07121b",
		particleColor: "rgba(182, 240, 172, 0.68)",
		particleKind: "spores",
		hasWater: false,
		hasFlora: true,
		hasCraters: false,
		isBanded: false
	},
	ocean: {
		id: "ocean",
		label: "Pelagic Shelf",
		elevation: [
			"#0e253e",
			"#133754",
			"#1b506c",
			"#256c84",
			"#398a9a",
			"#64a6a2",
			"#9ab8a8"
		],
		shadow: "#091a2c",
		highlight: "#cde2dc",
		accent: "#64f4df",
		crystalMain: "#5aa6b0",
		crystalEdge: "#64f4df",
		crystalCore: "#e2fffb",
		mistTop: "rgba(132, 224, 240, 0.18)",
		mistBottom: "rgba(10, 32, 52, 0.28)",
		backdropInner: "#13364e",
		backdropOuter: "#050d1a",
		particleColor: "rgba(204, 248, 255, 0.56)",
		particleKind: "spray",
		hasWater: true,
		hasFlora: true,
		hasCraters: false,
		isBanded: false
	},
	ice: {
		id: "ice",
		label: "Cryo Basin",
		elevation: [
			"#203247",
			"#2e4662",
			"#3f5f7a",
			"#577c96",
			"#769cb2",
			"#9ec0cf",
			"#c9e0e8"
		],
		shadow: "#162436",
		highlight: "#ebf7fa",
		accent: "#88e3ff",
		crystalMain: "#639ab8",
		crystalEdge: "#9aeaff",
		crystalCore: "#f2fcff",
		mistTop: "rgba(186, 232, 255, 0.2)",
		mistBottom: "rgba(18, 34, 54, 0.26)",
		backdropInner: "#1e3952",
		backdropOuter: "#07111e",
		particleColor: "rgba(222, 246, 255, 0.72)",
		particleKind: "snow",
		hasWater: false,
		hasFlora: false,
		hasCraters: true,
		isBanded: false
	},
	rock: {
		id: "rock",
		label: "Basalt Ridge",
		elevation: [
			"#2c2129",
			"#412f34",
			"#584140",
			"#70534a",
			"#8c6958",
			"#a88469",
			"#c4a27f"
		],
		shadow: "#1c151b",
		highlight: "#e2c59d",
		accent: "#f0b169",
		crystalMain: "#bd7c46",
		crystalEdge: "#f2bd76",
		crystalCore: "#fff0c8",
		mistTop: "rgba(232, 168, 112, 0.14)",
		mistBottom: "rgba(34, 22, 24, 0.3)",
		backdropInner: "#36272e",
		backdropOuter: "#0d0c16",
		particleColor: "rgba(255, 198, 128, 0.6)",
		particleKind: "embers",
		hasWater: false,
		hasFlora: false,
		hasCraters: true,
		isBanded: false
	},
	gas: {
		id: "gas",
		label: "Stratosphere Deck",
		elevation: [
			"#32263f",
			"#463554",
			"#5d4467",
			"#765678",
			"#936e88",
			"#b28c99",
			"#d2aeaa"
		],
		shadow: "#21182c",
		highlight: "#efd0ca",
		accent: "#d5a8ff",
		crystalMain: "#a67db3",
		crystalEdge: "#e3baff",
		crystalCore: "#fceeff",
		mistTop: "rgba(218, 174, 232, 0.18)",
		mistBottom: "rgba(42, 26, 56, 0.28)",
		backdropInner: "#37284a",
		backdropOuter: "#0d0a1a",
		particleColor: "rgba(236, 204, 245, 0.5)",
		particleKind: "wisps",
		hasWater: false,
		hasFlora: false,
		hasCraters: false,
		isBanded: true
	}
};
function classifyPlanetBiome(subtitle) {
	const lower = (subtitle || "").toLowerCase();
	if (lower.includes("gas")) return "gas";
	if (lower.includes("cryo") || lower.includes("ice") || lower.includes("frost") || lower.includes("frozen")) return "ice";
	if (lower.includes("ocean") || lower.includes("water") || lower.includes("pelagic") || lower.includes("archipelago")) return "ocean";
	if (lower.includes("verdant") || lower.includes("temperate") || lower.includes("garden") || lower.includes("forest") || lower.includes("jungle")) return "verdant";
	return "rock";
}
function hexToRgb(hex) {
	const clean = hex.replace("#", "");
	const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
	const num = parseInt(full, 16);
	if (!Number.isFinite(num)) return [
		128,
		148,
		168
	];
	return [
		num >> 16 & 255,
		num >> 8 & 255,
		num & 255
	];
}
function rgbToHex(r, g, b) {
	const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
	return `#${clampByte(r).toString(16).padStart(2, "0")}${clampByte(g).toString(16).padStart(2, "0")}${clampByte(b).toString(16).padStart(2, "0")}`;
}
function mixHex(a, b, t) {
	const [ar, ag, ab] = hexToRgb(a);
	const [br, bg, bb] = hexToRgb(b);
	const f = Math.max(0, Math.min(1, t));
	return rgbToHex(ar + (br - ar) * f, ag + (bg - ag) * f, ab + (bb - ab) * f);
}
function shadeColor(hex, amount) {
	return amount >= 0 ? mixHex(hex, "#ffffff", amount) : mixHex(hex, "#060c18", -amount);
}
function rgba(hex, alpha) {
	const [r, g, b] = hexToRgb(hex);
	return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}
/**
* Reusable ship silhouette SVG snippets centered at (0,0) pointing +X.
*/
function renderShipSilhouetteSvg(kind, accentColor = "#d8aa5c", thrusterActive = true) {
	if (kind === "probe") return `
      ${thrusterActive ? `<path d="M-4.5,0 L-12.5,-2.4 L-10,0 L-12.5,2.4 Z" fill="#e59a4a" opacity="0.72"/>
         <ellipse cx="-6.2" cy="0" rx="3.2" ry="1.3" fill="#ffeec2" opacity="0.9"/>` : ""}
      <line x1="-1.5" y1="-7.5" x2="-1.5" y2="7.5" stroke="#b98a4a" stroke-width="1"/>
      <rect x="-3" y="-7.8" width="3" height="3.2" rx="0.6" fill="#5e432c" stroke="#e4bc73" stroke-width="0.5"/>
      <rect x="-3" y="4.6" width="3" height="3.2" rx="0.6" fill="#5e432c" stroke="#e4bc73" stroke-width="0.5"/>
      <polygon points="8.5,0 3,-3.8 -4.5,-2.8 -3.2,0 -4.5,2.8 3,3.8" fill="#8b5a34" stroke="#f0d39a" stroke-width="0.8"/>
      <circle cx="4.2" cy="0" r="1.4" fill="#ffcf78"/>
      <line x1="8.5" y1="0" x2="11.5" y2="0" stroke="#f0d39a" stroke-width="0.75"/>
    `;
	if (kind === "fleet") return `
      ${thrusterActive ? `<path d="M-5.5,0 L-15,-2.8 L-11.8,0 L-15,2.8 Z" fill="#e69e4f" opacity="0.64"/>
         <ellipse cx="-7.5" cy="0" rx="3.6" ry="1.3" fill="#fff3cc" opacity="0.88"/>` : ""}
      <polygon points="10.8,0 4.8,-3.2 -1.6,-6 -6.8,-5.2 -4.2,-1.6 -5.6,0 -4.2,1.6 -6.8,5.2 -1.6,6 4.8,3.2" fill="#3a454f" stroke="#d8ab60" stroke-width="0.9"/>
      <polygon points="9.2,0 2.8,-2.1 -2.8,-1.8 -3.6,0 -2.8,1.8 2.8,2.1" fill="${accentColor}" stroke="#f7e7c4" stroke-width="0.5"/>
      <rect x="2.2" y="-1" width="3.2" height="2" rx="0.6" fill="#181f26"/>
    `;
	if (kind === "league") return `
      <path d="M-8,0 L-14.2,-2.6 L-11.8,0 L-14.2,2.6 Z" fill="#e89e4e" opacity="0.62"/>
      <rect x="-7.4" y="-4.4" width="11" height="8.8" rx="1.4" fill="#5e2f2e" stroke="#d8ab60" stroke-width="0.8"/>
      <line x1="-3.6" y1="-4.4" x2="-3.6" y2="4.4" stroke="#2c1718" stroke-width="1"/>
      <line x1="0.2" y1="-4.4" x2="0.2" y2="4.4" stroke="#2c1718" stroke-width="1"/>
      <polygon points="3.6,-3.8 10,-1.4 10,1.4 3.6,3.8" fill="#8b6239" stroke="#f2d8a6" stroke-width="0.65"/>
      <rect x="5.2" y="-1.1" width="2.4" height="2.2" rx="0.5" fill="#161b20"/>
      <circle cx="-5.4" cy="-2.2" r="0.9" fill="#ffd27d"/>
      <circle cx="-5.4" cy="2.2" r="0.9" fill="#ffd27d"/>
    `;
	if (kind === "guild") return `
      <path d="M-8,0 L-13.5,-2.2 L-11.2,0 L-13.5,2.2 Z" fill="#7cb8b8" opacity="0.58"/>
      <ellipse cx="0" cy="0" rx="4.6" ry="6" fill="none" stroke="#c89e56" stroke-width="1.05"/>
      <polygon points="9.8,0 2.5,-2.7 -7.4,-2.2 -5.8,0 -7.4,2.2 2.5,2.7" fill="#2f4f54" stroke="#e9d2a2" stroke-width="0.75"/>
      <circle cx="1.8" cy="0" r="1.7" fill="#9cded6"/>
      <circle cx="-1.5" cy="0" r="0.9" fill="#102124"/>
    `;
	return `
    ${thrusterActive ? `<path d="M-6.4,-2.4 L-18.2,-3.6 L-13.8,-2.1 L-18.2,-0.7 Z" fill="#e89a48" opacity="0.68"/>
       <path d="M-6.4,2.4 L-18.2,0.7 L-13.8,2.1 L-18.2,3.6 Z" fill="#e89a48" opacity="0.68"/>
       <ellipse cx="-8.6" cy="-2.2" rx="3.4" ry="1.1" fill="#fff0c6" opacity="0.92"/>
       <ellipse cx="-8.6" cy="2.2" rx="3.4" ry="1.1" fill="#fff0c6" opacity="0.92"/>` : `<ellipse cx="-7.5" cy="-2.2" rx="2.4" ry="0.9" fill="#e8a458" opacity="0.58"/>
       <ellipse cx="-7.5" cy="2.2" rx="2.4" ry="0.9" fill="#e8a458" opacity="0.58"/>`}
    <rect x="-7.2" y="-5.8" width="6.2" height="2.6" rx="0.9" fill="#8b5c36" stroke="#e2be79" stroke-width="0.6"/>
    <rect x="-7.2" y="3.2" width="6.2" height="2.6" rx="0.9" fill="#8b5c36" stroke="#e2be79" stroke-width="0.6"/>
    <polygon points="13,0 5.6,-3.4 0.4,-7.4 -5.8,-6.6 -4.4,-3 -6.6,-2.4 -6.6,2.4 -4.4,3 -5.8,6.6 0.4,7.4 5.6,3.4" fill="#2e3c47" stroke="#e4bc72" stroke-width="0.95"/>
    <polygon points="11.4,0 4.6,-2.5 -2.6,-3.1 -5.2,-1.8 -5.2,1.8 -2.6,3.1 4.6,2.5" fill="#4c6b66" stroke="#f0dbb0" stroke-width="0.55"/>
    <line x1="-1.2" y1="-6.6" x2="2.8" y2="-2.9" stroke="#d8ab60" stroke-width="0.75" opacity="0.85"/>
    <line x1="-1.2" y1="6.6" x2="2.8" y2="2.9" stroke="#d8ab60" stroke-width="0.75" opacity="0.85"/>
    <polygon points="5.8,0 2.6,-1.6 0.4,-1.2 0.4,1.2 2.6,1.6" fill="#ffcf78" stroke="#181c20" stroke-width="0.45"/>
    <circle cx="-1.8" cy="-4.6" r="0.85" fill="#ffd98a"/>
    <circle cx="-1.8" cy="4.6" r="0.85" fill="#ffd98a"/>
  `;
}
/**
* Reusable orbital foundry/harbor station SVG with brass docking rings,
* riveted iron hull, copper dish arrays, and warm amber portholes.
*/
function renderStationSvg(poi) {
	const lv = poi.station?.level ?? 1;
	const claimed = Boolean(poi.station?.claimed);
	const strokeCol = claimed ? "#7fd6c8" : "#d8aa5c";
	const hullFill = claimed ? "#244542" : "#323a42";
	const lightCol = claimed ? "#98f0df" : "#ffd27d";
	return `
    ${lv >= 3 || claimed ? `<circle cx="${poi.x}" cy="${poi.y}" r="16.5" fill="none" stroke="${strokeCol}" stroke-opacity="0.78" stroke-width="1.6" stroke-dasharray="${claimed ? "none" : "5 2.5"}"/>
         <circle cx="${poi.x + 16.5}" cy="${poi.y}" r="1.5" fill="${lightCol}"/>
         <circle cx="${poi.x - 16.5}" cy="${poi.y}" r="1.5" fill="${lightCol}"/>
         <circle cx="${poi.x}" cy="${poi.y - 16.5}" r="1.3" fill="#e6ba70"/>
         <circle cx="${poi.x}" cy="${poi.y + 16.5}" r="1.3" fill="#e6ba70"/>` : ""}
    ${lv >= 2 ? `<g pointer-events="none">
           <line x1="${poi.x - 9}" y1="${poi.y}" x2="${poi.x - 19}" y2="${poi.y}" stroke="#b48349" stroke-width="1.4"/>
           <rect x="${poi.x - 21.5}" y="${poi.y - 4.8}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <rect x="${poi.x - 21.5}" y="${poi.y + 1.2}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <line x1="${poi.x + 9}" y1="${poi.y}" x2="${poi.x + 19}" y2="${poi.y}" stroke="#b48349" stroke-width="1.4"/>
           <rect x="${poi.x + 13.5}" y="${poi.y - 4.8}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <rect x="${poi.x + 13.5}" y="${poi.y + 1.2}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
         </g>` : `<g pointer-events="none">
           <rect x="${poi.x - 14.5}" y="${poi.y - 2.2}" width="5.8" height="4.4" rx="0.7" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.55"/>
           <rect x="${poi.x + 8.7}" y="${poi.y - 2.2}" width="5.8" height="4.4" rx="0.7" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.55"/>
         </g>`}
    ${lv >= 4 ? `<line x1="${poi.x}" y1="${poi.y - 9.5}" x2="${poi.x}" y2="${poi.y - 17}" stroke="#d8aa5c" stroke-width="1.2"/>
         <circle cx="${poi.x}" cy="${poi.y - 17}" r="2.2" fill="#ffe0a0" stroke="#181c20" stroke-width="0.5"/>
         <line x1="${poi.x}" y1="${poi.y + 9.5}" x2="${poi.x}" y2="${poi.y + 17}" stroke="#d8aa5c" stroke-width="1.2"/>
         <circle cx="${poi.x}" cy="${poi.y + 17}" r="2.2" fill="#ffe0a0" stroke="#181c20" stroke-width="0.5"/>` : `<line x1="${poi.x}" y1="${poi.y - 8.5}" x2="${poi.x}" y2="${poi.y - 13.5}" stroke="#c69852" stroke-width="1"/>
         <circle cx="${poi.x}" cy="${poi.y - 14}" r="1.6" fill="${lightCol}"/>`}
    <polygon class="node-core" points="${poi.x},${poi.y - 10} ${poi.x + 9},${poi.y - 4.8} ${poi.x + 9},${poi.y + 4.8} ${poi.x},${poi.y + 10} ${poi.x - 9},${poi.y + 4.8} ${poi.x - 9},${poi.y - 4.8}" fill="${hullFill}" stroke="${strokeCol}" stroke-width="1.8" style="color:${strokeCol}"/>
    <polygon points="${poi.x},${poi.y - 5.8} ${poi.x + 5.2},${poi.y - 2.8} ${poi.x + 5.2},${poi.y + 2.8} ${poi.x},${poi.y + 5.8} ${poi.x - 5.2},${poi.y + 2.8} ${poi.x - 5.2},${poi.y - 2.8}" fill="#4a3a2b" stroke="${strokeCol}" stroke-opacity="0.7" stroke-width="0.85"/>
    <circle cx="${poi.x}" cy="${poi.y}" r="2.5" fill="${lightCol}"/>
    <circle cx="${poi.x - 5.8}" cy="${poi.y}" r="0.95" fill="#ffd991"/>
    <circle cx="${poi.x + 5.8}" cy="${poi.y}" r="0.95" fill="#ffd991"/>
  `;
}
/**
* Reusable shaded planet/moon SVG with atmosphere limb glow, cloud bands / craters,
* directional terminator, and front/back ring occlusion.
*/
function renderPlanetSvg(poi, nodeId) {
	const safeId = `p-${nodeId}-${poi.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const r = poi.size;
	const x = poi.x;
	const y = poi.y;
	const biome = classifyPlanetBiome(poi.subtitle);
	const bright = shadeColor(poi.color, .34);
	const dark = shadeColor(poi.color, -.58);
	const rim = biome === "gas" ? "#e7c6ff" : biome === "ice" ? "#c2f0ff" : biome === "ocean" ? "#7ceee6" : biome === "verdant" ? "#9de6b4" : "#f0b880";
	const ringRx = r + 9;
	const ringRy = Math.max(4, Math.round(r * .38));
	const ringBack = poi.hasRings ? `<g transform="rotate(-18 ${x} ${y})" pointer-events="none">
         <path d="M ${x - ringRx} ${y} A ${ringRx} ${ringRy} 0 0 1 ${x + ringRx} ${y}" fill="none" stroke="${poi.color}" stroke-opacity="0.46" stroke-width="3.2"/>
         <path d="M ${x - ringRx + 2.8} ${y} A ${ringRx - 2.8} ${Math.max(2, ringRy - 1.5)} 0 0 1 ${x + ringRx - 2.8} ${y}" fill="none" stroke="${rim}" stroke-opacity="0.34" stroke-width="1"/>
       </g>` : "";
	const ringFront = poi.hasRings ? `<g transform="rotate(-18 ${x} ${y})" pointer-events="none">
         <path d="M ${x + ringRx} ${y} A ${ringRx} ${ringRy} 0 0 1 ${x - ringRx} ${y}" fill="none" stroke="${bright}" stroke-opacity="0.68" stroke-width="3"/>
         <path d="M ${x + ringRx - 2.8} ${y} A ${ringRx - 2.8} ${Math.max(2, ringRy - 1.5)} 0 0 1 ${x - ringRx + 2.8} ${y}" fill="none" stroke="${rim}" stroke-opacity="0.52" stroke-width="0.9"/>
       </g>` : "";
	const surfaceBands = biome === "gas" ? `<rect x="${x - r}" y="${y - r * .55}" width="${r * 2}" height="${r * .24}" fill="${bright}" opacity="0.28"/>
         <rect x="${x - r}" y="${y - r * .14}" width="${r * 2}" height="${r * .22}" fill="${dark}" opacity="0.26"/>
         <rect x="${x - r}" y="${y + r * .26}" width="${r * 2}" height="${r * .2}" fill="${bright}" opacity="0.2"/>` : biome === "ocean" || biome === "verdant" ? `<ellipse cx="${x - r * .2}" cy="${y - r * .18}" rx="${r * .52}" ry="${r * .2}" fill="${biome === "ocean" ? "#eefcff" : "#85bf87"}" opacity="${biome === "ocean" ? .34 : .38}" transform="rotate(-12 ${x} ${y})"/>
           <ellipse cx="${x + r * .15}" cy="${y + r * .28}" rx="${r * .44}" ry="${r * .16}" fill="${biome === "ocean" ? "#70d8c8" : "#325e49"}" opacity="0.34" transform="rotate(-8 ${x} ${y})"/>` : `<circle cx="${x - r * .28}" cy="${y - r * .18}" r="${Math.max(1.5, r * .18)}" fill="${dark}" opacity="0.36"/>
           <circle cx="${x + r * .22}" cy="${y + r * .22}" r="${Math.max(1.2, r * .14)}" fill="${dark}" opacity="0.3"/>`;
	const atmoGlow = poi.kind === "planet" ? `<circle cx="${x}" cy="${y}" r="${r + 4.5}" fill="url(#${safeId}-atmo)" pointer-events="none"/>` : "";
	return `
    <defs>
      <radialGradient id="${safeId}-sphere" cx="32%" cy="28%" r="74%">
        <stop offset="0%" stop-color="${bright}"/>
        <stop offset="52%" stop-color="${poi.color}"/>
        <stop offset="100%" stop-color="${dark}"/>
      </radialGradient>
      <radialGradient id="${safeId}-atmo" cx="50%" cy="50%" r="50%">
        <stop offset="62%" stop-color="${rim}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${rim}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="${safeId}-clip">
        <circle cx="${x}" cy="${y}" r="${r}"/>
      </clipPath>
    </defs>
    ${ringBack}
    ${atmoGlow}
    <circle class="node-core" cx="${x}" cy="${y}" r="${r}" fill="url(#${safeId}-sphere)" stroke="${poi.explored ? "#64f4df" : rim}" stroke-opacity="${poi.explored ? .95 : .65}" stroke-width="${poi.explored ? 1.5 : .95}" style="color:${poi.color}"/>
    <g clip-path="url(#${safeId}-clip)" pointer-events="none">
      ${surfaceBands}
      <circle cx="${x + r * .42}" cy="${y + r * .35}" r="${r * .95}" fill="#030712" opacity="0.34"/>
    </g>
    ${ringFront}
  `;
}
/**
* Reusable atmospheric star SVG with subtle corona rays and photosphere depth.
*/
function renderStarSvg(id, x, y, color, radius) {
	const hot = mixHex(color, "#ffffff", .72);
	const deep = shadeColor(color, -.2);
	const rayLen = radius * 2.5;
	return `
    <defs>
      <radialGradient id="${id}-glow">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.92"/>
        <stop offset="22%" stop-color="${color}" stop-opacity="0.46"/>
        <stop offset="52%" stop-color="${color}" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${id}-core" cx="35%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="34%" stop-color="${hot}"/>
        <stop offset="76%" stop-color="${color}"/>
        <stop offset="100%" stop-color="${deep}"/>
      </radialGradient>
    </defs>
    <g pointer-events="none">
      <circle cx="${x}" cy="${y}" r="${radius * 4.2}" fill="url(#${id}-glow)"/>
      <line x1="${x - rayLen}" y1="${y}" x2="${x + rayLen}" y2="${y}" stroke="${hot}" stroke-opacity="0.22" stroke-width="1.2"/>
      <line x1="${x}" y1="${y - rayLen}" x2="${x}" y2="${y + rayLen}" stroke="${hot}" stroke-opacity="0.22" stroke-width="1.2"/>
      <circle cx="${x}" cy="${y}" r="${radius * 1.24}" fill="none" stroke="${hot}" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="6 5"/>
      <circle cx="${x}" cy="${y}" r="${radius}" fill="url(#${id}-core)" stroke="#ffffff" stroke-opacity="0.82" stroke-width="1.1"/>
      <circle cx="${x - radius * .25}" cy="${y - radius * .22}" r="${radius * .34}" fill="#ffffff" opacity="0.25"/>
    </g>
  `;
}
/**
* Reusable black hole SVG with relativistic accretion disk and lensing halo.
*/
function renderBlackHoleSvg(cx, cy, classification) {
	return `
    <g pointer-events="none">
      <defs>
        <radialGradient id="bh-halo-${cx}-${cy}">
          <stop offset="0%" stop-color="#b78cff" stop-opacity="0.34"/>
          <stop offset="48%" stop-color="#ff9957" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#05060f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="54" fill="url(#bh-halo-${cx}-${cy})"/>
      <g transform="rotate(-15 ${cx} ${cy})">
        <path d="M ${cx - 52} ${cy} A 52 16 0 0 1 ${cx + 52} ${cy}" fill="none" stroke="#ff9d57" stroke-opacity="0.58" stroke-width="4.2"/>
        <path d="M ${cx - 38} ${cy} A 38 11.5 0 0 1 ${cx + 38} ${cy}" fill="none" stroke="#c39bff" stroke-opacity="0.72" stroke-width="2.4"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#ffd8a8" stroke-opacity="0.55" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="18.5" fill="#020309" stroke="#f0deff" stroke-width="1.4"/>
      <g transform="rotate(-15 ${cx} ${cy})">
        <path d="M ${cx + 52} ${cy} A 52 16 0 0 1 ${cx - 52} ${cy}" fill="none" stroke="#ffbc75" stroke-opacity="0.82" stroke-width="3.6"/>
        <path d="M ${cx + 38} ${cy} A 38 11.5 0 0 1 ${cx - 38} ${cy}" fill="none" stroke="#e4d0ff" stroke-opacity="0.86" stroke-width="1.8"/>
      </g>
      <text class="node-sublabel" x="${cx}" y="${cy + 39}" text-anchor="middle">${classification.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text>
    </g>
  `;
}
// src/ui/starMap.ts
function asteroidBeltArcSvg(poi) {
	const rng = mulberry32(Math.round(poi.x * 31 + poi.y * 17 + (poi.angleDeg || 1) * 7));
	const shards = [];
	const count = 18;
	for (let i = 0; i < count; i++) {
		const ang = i / count * Math.PI * 2 + (rng() - .5) * .4;
		const dist = 10 + rng() * 22;
		const sx = poi.x + Math.cos(ang) * dist;
		const sy = poi.y + Math.sin(ang) * dist * .78;
		const sz = 2.1 + rng() * 3.8;
		const isCopper = i % 4 === 0;
		const fill = isCopper ? "#b97b46" : i % 3 === 0 ? "#7c5f48" : i % 2 === 0 ? "#57463e" : "#3d3735";
		shards.push(`<polygon points="${(sx - sz).toFixed(1)},${sy.toFixed(1)} ${sx.toFixed(1)},${(sy - sz * .8).toFixed(1)} ${(sx + sz * .9).toFixed(1)},${(sy + sz * .25).toFixed(1)} ${(sx - sz * .2).toFixed(1)},${(sy + sz * .9).toFixed(1)}" fill="${fill}" stroke="${isCopper ? "#f2cfa0" : shadeColor(fill, .3)}" stroke-width="0.55" opacity="0.92"/>`);
	}
	return `
    <ellipse pointer-events="none" cx="${poi.x}" cy="${poi.y}" rx="34" ry="26" fill="rgba(168, 122, 68, 0.08)" stroke="rgba(216, 170, 92, 0.28)" stroke-width="0.9" stroke-dasharray="3 4"/>
    <g class="node-core" style="color:#d8aa5c">
      ${shards.join("")}
      <polygon points="${poi.x},${poi.y - 7} ${poi.x + 6.5},${poi.y - 1.5} ${poi.x + 4.2},${poi.y + 5.8} ${poi.x - 4.8},${poi.y + 4.5} ${poi.x - 6.2},${poi.y - 2}" fill="#a67242" stroke="#f5deb2" stroke-width="1"/>
      <polygon points="${poi.x - 1},${poi.y - 4.5} ${poi.x + 3.5},${poi.y - 1} ${poi.x},${poi.y + 1.5}" fill="#f5d29c" opacity="0.72"/>
    </g>
  `;
}
function renderCentralConfigSvg(node, cx, cy) {
	const sys = node.system;
	if (sys.centralConfig === "black_hole") return renderBlackHoleSvg(cx, cy, sys.classification);
	const count = sys.centralConfig === "ternary" ? 3 : sys.isBinary ? 2 : 1;
	const stars = sys.stars.slice(0, count);
	if (!stars.length) stars.push({
		name: node.name,
		color: node.color,
		radius: 21
	});
	const positions = stars.length === 3 ? [
		[-20, -8],
		[18, -10],
		[4, 20]
	] : stars.length === 2 ? [[-22, 0], [22, 0]] : [[0, 0]];
	return `<g pointer-events="none">${stars.map((star, i) => renderStarSvg(`system-star-${node.id}-${i}`, cx + positions[i][0], cy + positions[i][1], star.color, star.radius)).join("")}
    <text class="node-sublabel" x="${cx}" y="${cy + (stars.length > 1 ? 55 : stars[0].radius + 23)}" text-anchor="middle">${escapeHtml(stars.length > 1 ? sys.classification : stars[0].name)}</text>
  </g>`;
}
function renderSystemMap(state, node, now, selection) {
	const sys = node.system;
	const cx = 450;
	const cy = 260;
	const starsSvg = renderCentralConfigSvg(node, cx, cy);
	const activePois = getSystemPositions(node, state.calendar.simTimeMs).filter((p) => !p.consumed);
	const orderedPois = [...activePois.filter((p) => p.kind !== "moon"), ...activePois.filter((p) => p.kind === "moon")];
	const flagshipHere = state.currentNodeId === node.id && !state.shipTravel;
	const shipLocal = getFlagshipLocalPosition(state);
	const dockedAnyHere = flagshipHere && isDockedAt(state, node.id);
	const poisSvg = orderedPois.map((poi) => {
		const mission = state.missions.find((m) => m.scope === "system" && m.nodeId === node.id && m.poiId === poi.id);
		const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1e3;
		const onCooldown = poi.persistent && poi.lastHarvestedAt > 0 && now < poi.lastHarvestedAt + cdMs;
		const cdSec = onCooldown ? Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1e3) : 0;
		const isSelected = selection?.kind === "poi" && selection.nodeId === node.id && selection.poiId === poi.id;
		const isDockedHere = flagshipHere && isDockedAt(state, node.id, poi.id);
		const isFlightTarget = flagshipHere && state.localFlight?.nodeId === node.id && state.localFlight.targetPoiId === poi.id;
		let shapeSvg = "";
		if (poi.kind === "moon") {
			const parent = poi.parentPlanetId ? activePois.find((p) => p.id === poi.parentPlanetId) : void 0;
			shapeSvg = `
          ${parent ? `<line pointer-events="none" x1="${parent.x}" y1="${parent.y}" x2="${poi.x}" y2="${poi.y}" stroke="rgba(216,170,92,0.34)" stroke-width="0.9" stroke-dasharray="2 2"/>` : ""}
          ${renderPlanetSvg(poi, node.id)}
        `;
		} else if (poi.kind === "planet") {
			const hubKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
			const hubBeacon = poi.hub && (hubKnown || poi.hub.outpostSettled) ? `<g pointer-events="none">
                 <rect x="${poi.x + poi.size - 1}" y="${poi.y - poi.size - 5}" width="7" height="7" rx="1.4" fill="${poi.hub.outpostSettled ? "#64f4df" : "#f2c166"}" stroke="#061224" stroke-width="0.9"/>
                 <circle cx="${poi.x + poi.size + 2.5}" cy="${poi.y - poi.size - 1.5}" r="1.4" fill="#061224"/>
               </g>` : "";
			shapeSvg = `
          ${renderPlanetSvg(poi, node.id)}
          ${hubBeacon}
        `;
		} else if (poi.kind === "base") shapeSvg = renderStationSvg(poi);
		else if (poi.kind === "asteroids") shapeSvg = asteroidBeltArcSvg(poi);
		else if (poi.kind === "deposit") shapeSvg = `
          <g class="node-core" style="color:#f5c56b">
            <circle cx="${poi.x}" cy="${poi.y}" r="11" fill="rgba(245,197,107,0.12)" pointer-events="none"/>
            <polygon points="${poi.x},${poi.y - 8.5} ${poi.x + 7},${poi.y} ${poi.x},${poi.y + 8.5} ${poi.x - 7},${poi.y}" fill="#e6a94e" stroke="#fff4d1" stroke-width="1.1"/>
            <polygon points="${poi.x},${poi.y - 5.5} ${poi.x + 3.2},${poi.y} ${poi.x},${poi.y + 2} ${poi.x - 3.2},${poi.y}" fill="#fff1bf" opacity="0.72"/>
          </g>
        `;
		else shapeSvg = `
          <circle class="node-anom-ring" cx="${poi.x}" cy="${poi.y}" r="14" style="stroke:#ff7a7a"/>
          <polygon class="node-core" points="${poi.x},${poi.y - 9.5} ${poi.x + 8.5},${poi.y + 6.5} ${poi.x - 8.5},${poi.y + 6.5}" fill="#b33949" stroke="#ffb8c0" stroke-width="1.2" style="color:#ff7a7a"/>
          <polygon points="${poi.x},${poi.y - 4.5} ${poi.x + 2.8},${poi.y + 2.8} ${poi.x - 2.8},${poi.y + 2.8}" fill="#ffe1e4"/>
        `;
		const rangeRingRadius = poi.kind === "base" ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
		const approachRingSvg = isSelected && flagshipHere ? `<circle class="poi-approach-ring" cx="${poi.x}" cy="${poi.y}" r="${rangeRingRadius}"/>` : "";
		const dockedRingSvg = isDockedHere ? `<circle class="poi-docked-ring" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 13}"/>` : "";
		const sub = isDockedHere ? `DOCKED · Mk.${poi.station?.level ?? 1}` : isFlightTarget ? "APPROACHING" : mission ? `${mission.kind === "crew" ? "CREW" : "PROBE"} ${formatDuration((mission.endTime - now) / 1e3)}` : poi.kind === "moon" ? poi.explored ? "MOON · SURVEYED" : "MOON" : poi.kind === "base" && poi.station ? `${poi.station.claimed ? "OWNED" : isHeliosAnchorStation(state.sector.depth, node.id, poi.id) ? "LEAGUE" : "NEUTRAL"} Mk.${poi.station.level}` : poi.kind === "planet" && poi.hub ? poi.commercialFacilityDiscovered ? `${poi.hub.archetype.toUpperCase()}${poi.hub.outpostSettled ? " · OUTPOST" : ""}` : poi.hub.outpostSettled ? "OUTPOST" : poi.explored ? "SURVEYED" : "UNSURVEYED" : onCooldown ? `RECHARGE ${cdSec}s` : poi.subtitle.toUpperCase();
		const labelY = poi.kind === "moon" ? poi.y - poi.size - 6 : poi.y + poi.size + 14;
		const subY = poi.kind === "moon" ? poi.y - poi.size + 2 : poi.y + poi.size + 24;
		const hitRadius = poi.kind === "moon" ? 11 : poi.kind === "asteroids" ? Math.max(15, poi.size + 8) : Math.max(13, poi.size + 5);
		return `
        <g class="map-node orbiting-poi ${isSelected ? "selected" : ""}" data-orbit-x="${poi.x}" data-orbit-y="${poi.y}" tabindex="0" role="button" aria-label="${escapeHtml(poi.name)}" data-action="select-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}">
          <circle class="poi-hit-target" cx="${poi.x}" cy="${poi.y}" r="${hitRadius}" fill="transparent"/>
          ${approachRingSvg}
          ${dockedRingSvg}
          ${isSelected ? `<circle pointer-events="none" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 9}" fill="none" stroke="#e4bc72" stroke-width="1.8"/>` : ""}
          ${mission ? `<circle class="node-busy-ring" cx="${poi.x}" cy="${poi.y}" r="${poi.size + 12}"/>` : ""}
          ${shapeSvg}
          <text class="node-label" x="${poi.x}" y="${labelY}" text-anchor="middle">${escapeHtml(poi.name)}</text>
          ${poi.kind !== "moon" || poi.explored || isFlightTarget ? `<text class="node-sublabel" x="${poi.x}" y="${subY}" text-anchor="middle">${escapeHtml(sub)}</text>` : ""}
        </g>
      `;
	}).join("");
	let navVectorLocalSvg = "";
	if (flagshipHere && selection?.kind === "poi" && selection.nodeId === node.id) {
		const selPoi = activePois.find((p) => p.id === selection.poiId);
		if (selPoi && !isDockedAt(state, node.id, selPoi.id) && (!isWithinApproachRange(state, node.id, selPoi.id) || selPoi.kind === "base" && !isWithinDockingRange(state, node.id, selPoi.id)) && state.localFlight?.targetPoiId !== selPoi.id) {
			const distPx = Math.round(getDistanceToPoi(state, node.id, selPoi.id) ?? 0);
			const lx = Math.round((shipLocal.x + selPoi.x) / 2);
			const ly = Math.round((shipLocal.y + selPoi.y) / 2 - 8);
			navVectorLocalSvg = `
        <line class="nav-vector-local" x1="${shipLocal.x.toFixed(1)}" y1="${shipLocal.y.toFixed(1)}" x2="${selPoi.x.toFixed(1)}" y2="${selPoi.y.toFixed(1)}" stroke="#e4bc72" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.86"/>
        <rect x="${lx - 22}" y="${ly - 9}" width="44" height="15" rx="4" fill="#101318" stroke="#c89e56" stroke-width="0.9"/>
        <text class="node-sublabel num" x="${lx}" y="${ly + 1}" text-anchor="middle" style="fill:#f2d8a6">${distPx}u</text>
      `;
		}
	} else if (selection?.kind === "empty" && (selection.nodeId === void 0 || selection.nodeId === node.id)) {
		const coordOk = validateSystemCoordinates(selection.worldX, selection.worldY).valid;
		const retCol = coordOk ? "#e4bc72" : "#ff8c66";
		const distPx = flagshipHere ? Math.round(Math.hypot(selection.worldX - shipLocal.x, selection.worldY - shipLocal.y)) : 0;
		const lx = Math.round((shipLocal.x + selection.worldX) / 2);
		const ly = Math.round((shipLocal.y + selection.worldY) / 2 - 8);
		navVectorLocalSvg = `
      <g class="coord-target-reticle" data-coord-reticle="true" aria-hidden="true">
        ${flagshipHere && coordOk ? `<line class="nav-vector-local" x1="${shipLocal.x.toFixed(1)}" y1="${shipLocal.y.toFixed(1)}" x2="${selection.worldX.toFixed(1)}" y2="${selection.worldY.toFixed(1)}" stroke="${retCol}" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.86"/>
               <rect x="${lx - 22}" y="${ly - 9}" width="44" height="15" rx="4" fill="#101318" stroke="${retCol}" stroke-width="0.9"/>
               <text class="node-sublabel num" x="${lx}" y="${ly + 1}" text-anchor="middle" style="fill:${retCol}">${distPx}u</text>` : ""}
        <circle cx="${selection.worldX.toFixed(1)}" cy="${selection.worldY.toFixed(1)}" r="10" fill="none" stroke="${retCol}" stroke-width="1.4" stroke-dasharray="3 2"/>
        <line x1="${(selection.worldX - 14).toFixed(1)}" y1="${selection.worldY.toFixed(1)}" x2="${(selection.worldX + 14).toFixed(1)}" y2="${selection.worldY.toFixed(1)}" stroke="${retCol}" stroke-width="1"/>
        <line x1="${selection.worldX.toFixed(1)}" y1="${(selection.worldY - 14).toFixed(1)}" x2="${selection.worldX.toFixed(1)}" y2="${(selection.worldY + 14).toFixed(1)}" stroke="${retCol}" stroke-width="1"/>
        <text class="node-sublabel num" x="${selection.worldX.toFixed(1)}" y="${(selection.worldY + 22).toFixed(1)}" text-anchor="middle" style="fill:${retCol}">${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}</text>
      </g>
    `;
	}
	const lf = flagshipHere && state.localFlight?.nodeId === node.id ? state.localFlight : null;
	const localTrailStart = lf ? flightTrailStart({
		x: lf.fromX,
		y: lf.fromY
	}, shipLocal) : null;
	const localFlightSvg = lf ? `<g class="local-flight-group" aria-hidden="true">
         <line class="local-flight-vector" x1="${lf.fromX.toFixed(1)}" y1="${lf.fromY.toFixed(1)}" x2="${lf.toX.toFixed(1)}" y2="${lf.toY.toFixed(1)}" stroke="rgba(228,188,114,0.42)" stroke-width="1.4" stroke-dasharray="4 4"/>
         <line class="craft-trail local-flight-trail" data-origin-x="${lf.fromX}" data-origin-y="${lf.fromY}" x1="${localTrailStart.x.toFixed(1)}" y1="${localTrailStart.y.toFixed(1)}" x2="${shipLocal.x.toFixed(1)}" y2="${shipLocal.y.toFixed(1)}" stroke="#e6b663" stroke-opacity="0.82"/>
         ${lf.targetPoiId === null ? `<circle cx="${lf.toX.toFixed(1)}" cy="${lf.toY.toFixed(1)}" r="7" fill="none" stroke="#e4bc72" stroke-width="1.3" stroke-dasharray="3 2"/>
                <circle cx="${lf.toX.toFixed(1)}" cy="${lf.toY.toFixed(1)}" r="2.2" fill="#ffd27d"/>` : ""}
       </g>` : "";
	const craftsSvg = state.missions.filter((m) => m.scope === "system" && m.nodeId === node.id).map((m) => {
		const target = activePois.find((p) => p.id === m.poiId);
		if (!target) return "";
		const ax = typeof m.originX === "number" && Number.isFinite(m.originX) ? m.originX : flagshipHere ? shipLocal.x : cx;
		const ay = typeof m.originY === "number" && Number.isFinite(m.originY) ? m.originY : flagshipHere ? shipLocal.y : cy;
		const span = Math.max(1e3, m.endTime - m.startTime);
		const progress = Math.max(.05, Math.min(.98, (now - m.startTime) / span));
		const x = ax + (target.x - ax) * progress;
		const y = ay + (target.y - ay) * progress;
		const angle = Math.atan2(target.y - ay, target.x - ax) * 180 / Math.PI;
		const color = m.kind === "crew" ? "#64f4df" : "#ffb469";
		const trailStart = flightTrailStart({
			x: ax,
			y: ay
		}, {
			x,
			y
		}, 20);
		return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${ax}" data-ay="${ay}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg(m.kind)}
          </g>
        </g>
      `;
	}).join("");
	const isFlagshipSelected = selection?.kind === "flagship";
	const factionTrafficSvg = getFactionTrafficRoutes(node, state.calendar.simTimeMs).map((route) => {
		const pos = getTrafficPosition(route, state, now);
		const color = route.faction === "league" ? "#55dcca" : "#9ec5ff";
		const factionName = route.faction === "league" ? "Frontier Trade League" : "Aethel Science Guild";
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
	}).join("");
	const flagshipSysSvg = flagshipHere ? `<g class="flagship-sprite map-node ${isFlagshipSelected ? "selected" : ""}" tabindex="0" role="button" data-action="select-flagship" data-flagship="system" data-x="${shipLocal.x.toFixed(1)}" data-y="${shipLocal.y.toFixed(1)}" data-heading="${shipLocal.headingDeg.toFixed(1)}" data-in-transit="${shipLocal.inFlight ? "true" : "false"}" data-docked="${dockedAnyHere ? "true" : "false"}" transform="translate(${shipLocal.x.toFixed(1)},${shipLocal.y.toFixed(1)}) rotate(${shipLocal.headingDeg.toFixed(1)})" aria-label="Flagship">
         <circle cx="0" cy="0" r="18" fill="transparent"/>
         <circle cx="0" cy="0" r="${isFlagshipSelected ? 17 : shipLocal.inFlight ? 15.5 : 13.5}" fill="rgba(216,170,92,0.12)" stroke="rgba(228,188,114,${isFlagshipSelected ? "0.96" : dockedAnyHere ? "0.88" : shipLocal.inFlight ? "0.74" : "0.45"})" stroke-width="${isFlagshipSelected ? "1.8" : "1"}" stroke-dasharray="${isFlagshipSelected || dockedAnyHere ? "none" : "2 2"}"/>
         ${renderShipSilhouetteSvg("crew", "#e4bc72", shipLocal.inFlight || !dockedAnyHere)}
       </g>` : "";
	const chartBackdropSvg = `
    <g class="chart-compass-rose" pointer-events="none">
      <line x1="28" y1="${cy}" x2="872" y2="${cy}" stroke="rgba(200, 160, 94, 0.08)" stroke-width="0.8" stroke-dasharray="2 8"/>
      <line x1="${cx}" y1="24" x2="${cx}" y2="496" stroke="rgba(200, 160, 94, 0.08)" stroke-width="0.8" stroke-dasharray="2 8"/>
      <circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="rgba(206, 166, 98, 0.16)" stroke-width="0.9"/>
      ${Array.from({ length: 12 }, (_, i) => {
		const a = i * 30 * Math.PI / 180;
		return `<line x1="${(cx + Math.cos(a) * 58).toFixed(1)}" y1="${(cy + Math.sin(a) * 58).toFixed(1)}" x2="${(cx + Math.cos(a) * (i % 3 === 0 ? 74 : 65)).toFixed(1)}" y2="${(cy + Math.sin(a) * (i % 3 === 0 ? 74 : 65)).toFixed(1)}" stroke="rgba(206, 166, 98, 0.22)" stroke-width="${i % 3 === 0 ? "1.1" : "0.7"}"/>`;
	}).join("")}
    </g>
  `;
	return `
    <svg class="map-svg" viewBox="0 0 900 520" data-base-w="900" data-base-h="520" preserveAspectRatio="xMidYMid meet" aria-label="Star System Map">
      <defs>
        <radialGradient id="sys-glow" cx="50%" cy="50%" r="54%">
          <stop offset="0%" stop-color="${sys.stars[0]?.color || node.color}" stop-opacity="0.22"/>
          <stop offset="55%" stop-color="#8b5e34" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#07080c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="520" fill="url(#sys-glow)"/>
      ${chartBackdropSvg}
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
function renderStarMap(state, activeSystemNodeId, now = Date.now(), _zoom = 1, selection = null) {
	if (activeSystemNodeId !== null) {
		const sysNode = state.sector.nodes.find((n) => n.id === activeSystemNodeId);
		if (sysNode?.system) return renderSystemMap(state, sysNode, now, selection);
	}
	const { sector, missions } = state;
	const w = sector.width || 900;
	const h = sector.height || 520;
	const curNode = sector.nodes.find((n) => n.id === state.currentNodeId) || sector.nodes[0];
	const revealedNodes = sector.nodes.filter((n) => n.revealed);
	const pxPerLy = INITIAL_PRICES.prototype.pxPerLy;
	const warpSpecs = getWarpDriveSpecs(state);
	const warpRadiusPx = Math.round(warpSpecs.maxRangeLy * pxPerLy);
	const gridLines = [
		.25,
		.5,
		.75
	].map((f) => `<line class="map-grid-line" x1="0" y1="${Math.round(h * f)}" x2="${w}" y2="${Math.round(h * f)}"/>`).join("") + [
		.25,
		.5,
		.75
	].map((f) => `<line class="map-grid-line" x1="${Math.round(w * f)}" y1="0" x2="${Math.round(w * f)}" y2="${h}"/>`).join("");
	const starGlowDefs = revealedNodes.map((n) => `<radialGradient id="star-glow-${n.id}"><stop offset="0%" stop-color="${n.color}" stop-opacity="0.8"/><stop offset="20%" stop-color="${n.color}" stop-opacity="0.36"/><stop offset="50%" stop-color="${n.color}" stop-opacity="0.12"/><stop offset="100%" stop-color="${n.color}" stop-opacity="0"/></radialGradient>`).join("");
	const starCoreDefs = revealedNodes.map((n) => `<radialGradient id="star-core-${n.id}" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="${n.color}"/><stop offset="100%" stop-color="${n.color}" stop-opacity="0.8"/></radialGradient>`).join("");
	const fogClearingsSvg = revealedNodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="${n.size * 5}" fill="url(#star-glow-${n.id})" pointer-events="none"/>`).join("");
	const edgesSvg = sector.edges.map((e) => {
		const a = sector.nodes[e.from];
		const b = sector.nodes[e.to];
		if (!a || !b || !a.revealed || !b.revealed) return "";
		const mx = (a.x + b.x) / 2;
		const my = (a.y + b.y) / 2 - 14;
		return `<path class="map-edge" d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}"/>`;
	}).join("");
	let navVectorSvg = "";
	if (selection?.kind === "node" && selection.nodeId !== curNode.id) {
		const dest = sector.nodes.find((n) => n.id === selection.nodeId && n.revealed);
		if (dest) {
			const distLy = calculateDistanceLy(curNode.x, curNode.y, dest.x, dest.y);
			const col = distLy <= warpSpecs.maxRangeLy ? "#64f4df" : "#ffb469";
			const lx = Math.round((curNode.x + dest.x) / 2);
			const ly = Math.round((curNode.y + dest.y) / 2 - 8);
			navVectorSvg = `
        <line x1="${curNode.x}" y1="${curNode.y}" x2="${dest.x}" y2="${dest.y}" stroke="${col}" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.88"/>
        <rect x="${lx - 24}" y="${ly - 9}" width="48" height="16" rx="5" fill="#061224" stroke="${col}" stroke-width="1"/>
        <text class="node-sublabel num" x="${lx}" y="${ly + 2}" text-anchor="middle" style="fill:${col}">${distLy} LY</text>
      `;
		}
	} else if (selection?.kind === "neighbor") {
		const marker = sector.neighborMarkers?.find((m) => m.id === selection.markerId && m.discovered);
		if (marker) {
			const col = marker.distanceLy <= warpSpecs.maxRangeLy ? "#b78cff" : "#ffb469";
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
	const sectorTrailStart = travel ? flightTrailStart({
		x: travel.fromX,
		y: travel.fromY
	}, shipPos) : null;
	const travelTrajectorySvg = travel ? `<g class="ship-flight-group" aria-hidden="true">
         <line class="ship-flight-vector" x1="${travel.fromX.toFixed(1)}" y1="${travel.fromY.toFixed(1)}" x2="${travel.toX.toFixed(1)}" y2="${travel.toY.toFixed(1)}" stroke="rgba(100,244,223,0.35)" stroke-width="1.5" stroke-dasharray="5 5"/>
         <line class="craft-trail ship-flight-trail" data-origin-x="${travel.fromX}" data-origin-y="${travel.fromY}" x1="${sectorTrailStart.x.toFixed(1)}" y1="${sectorTrailStart.y.toFixed(1)}" x2="${shipPos.x.toFixed(1)}" y2="${shipPos.y.toFixed(1)}" stroke="#64f4df" stroke-opacity="0.72"/>
       </g>` : "";
	const isFlagshipSelected = selection?.kind === "flagship";
	const flagshipSectorSvg = `
    <g class="flagship-sprite map-node ${isFlagshipSelected ? "selected" : ""}" tabindex="0" role="button" data-action="select-flagship" data-flagship="sector" data-x="${shipPos.x.toFixed(1)}" data-y="${shipPos.y.toFixed(1)}" data-heading="${shipPos.headingDeg.toFixed(1)}" data-in-transit="${shipPos.inTransit ? "true" : "false"}" transform="translate(${shipPos.x.toFixed(1)},${shipPos.y.toFixed(1)}) rotate(${shipPos.headingDeg.toFixed(1)})" aria-label="Flagship">
      <circle cx="0" cy="0" r="18" fill="transparent"/>
      <circle cx="0" cy="0" r="${isFlagshipSelected ? 16 : shipPos.inTransit ? 14 : 11}" fill="rgba(100,244,223,0.12)" stroke="rgba(100,244,223,${isFlagshipSelected ? "0.95" : shipPos.inTransit ? "0.68" : "0.32"})" stroke-width="${isFlagshipSelected ? "2" : "1"}" stroke-dasharray="${isFlagshipSelected ? "none" : "2 2"}"/>
      ${renderShipSilhouetteSvg("crew", "#64f4df", shipPos.inTransit)}
    </g>
  `;
	const nodesSvg = revealedNodes.map((node) => {
		const mission = missions.find((m) => m.scope === "sector" && m.nodeId === node.id);
		const isFlagshipHere = node.id === curNode.id && !travel;
		const isInboundTarget = Boolean(travel && travel.toNodeId === node.id);
		const isSelected = selection?.kind === "node" && selection.nodeId === node.id;
		const hasAnomaly = node.charted && node.anomaly && !node.anomaly.resolved;
		const distLy = calculateDistanceLy(curNode.x, curNode.y, node.x, node.y);
		const ringSvg = node.hasRings ? `<ellipse cx="${node.x}" cy="${node.y}" rx="${node.size + 9}" ry="${Math.max(4, Math.round(node.size * .42))}" fill="none" stroke="${node.color}" stroke-opacity="0.58" stroke-width="1.5" transform="rotate(-18 ${node.x} ${node.y})"/>` : "";
		const configBadge = node.entered && node.system?.centralConfig === "black_hole" ? `<circle cx="${node.x - node.size - 5}" cy="${node.y - node.size + 1}" r="3.4" fill="#05050a" stroke="#b78cff" stroke-width="1.2"/>` : node.entered && node.system?.isBinary ? `<circle cx="${node.x - node.size - 5}" cy="${node.y - node.size + 1}" r="3" fill="#ffd984" stroke="#ffffff" stroke-width="0.6"/>` : "";
		const statusLabel = isFlagshipHere ? "FLAGSHIP HERE" : isInboundTarget ? "EN ROUTE" : mission ? `${mission.kind === "crew" ? "CREW" : "PROBE"} ${formatDuration((mission.endTime - now) / 1e3)}` : hasAnomaly ? "ANOMALY READY" : node.entered ? `${distLy} LY · CHARTED` : `${distLy} LY · SIGNAL`;
		return `
        <g class="map-node ${isSelected ? "selected" : ""}" tabindex="0" role="button" aria-label="${escapeHtml(node.name)}" data-action="select-node" data-node="${node.id}">
          <circle cx="${node.x}" cy="${node.y}" r="${node.size + 16}" fill="transparent"/>
          <circle class="node-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 10}" ${isSelected ? "style=\"stroke:#64f4df;stroke-width:2;stroke-dasharray:none\"" : ""}/>
          ${mission ? `<circle class="node-busy-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 14}"/>` : ""}
          ${hasAnomaly ? `<circle class="node-anom-ring" cx="${node.x}" cy="${node.y}" r="${node.size + 15}"/>` : ""}
          ${ringSvg}
          <circle class="node-core" cx="${node.x}" cy="${node.y}" r="${node.size}" fill="url(#star-core-${node.id})" stroke="${node.entered ? "#ffffff" : "rgba(255,255,255,0.52)"}" stroke-width="${node.entered ? 1.8 : 1.1}" style="color:${node.color}"/>
          ${configBadge}
          <text class="node-label" x="${node.x}" y="${node.y + node.size + 17}" text-anchor="middle">${escapeHtml(node.name)}</text>
          <text class="node-sublabel" x="${node.x}" y="${node.y + node.size + 28}" text-anchor="middle">${escapeHtml(statusLabel)}</text>
        </g>
      `;
	}).join("");
	const neighborsSvg = (sector.neighborMarkers || []).filter((m) => m.discovered).map((m) => {
		const isSelected = selection?.kind === "neighbor" && selection.markerId === m.id;
		return `
        <g class="map-node ${isSelected ? "selected" : ""}" tabindex="0" role="button" aria-label="${escapeHtml(m.name)}" data-action="select-neighbor" data-marker="${escapeHtml(m.id)}">
          <circle cx="${m.x}" cy="${m.y}" r="18" fill="transparent"/>
          ${isSelected ? `<circle cx="${m.x}" cy="${m.y}" r="15" fill="none" stroke="#64f4df" stroke-width="1.8"/>` : ""}
          <polygon class="node-core" points="${m.x},${m.y - 9} ${m.x + 8},${m.y} ${m.x},${m.y + 9} ${m.x - 8},${m.y}" fill="#2b1b54" stroke="${isSelected ? "#64f4df" : "#b78cff"}" stroke-width="${isSelected ? 2.2 : 1.6}" style="color:#b78cff"/>
          <text class="node-label" x="${m.x}" y="${m.y + 20}" text-anchor="middle" style="fill:#dec8ff">${escapeHtml(m.name)}</text>
          <text class="node-sublabel num" x="${m.x}" y="${m.y + 30}" text-anchor="middle">S${m.targetDepth} · ${m.distanceLy} LY</text>
        </g>
      `;
	}).join("");
	const craftsSvg = missions.filter((m) => m.scope === "sector").map((m) => {
		const target = sector.nodes.find((n) => n.id === m.nodeId);
		if (!target || !target.revealed) return "";
		const originNode = sector.nodes.find((n) => n.id === (m.originNodeId ?? curNode.id)) || curNode;
		const ax = typeof m.originX === "number" && Number.isFinite(m.originX) ? m.originX : originNode.x;
		const ay = typeof m.originY === "number" && Number.isFinite(m.originY) ? m.originY : originNode.y;
		const span = Math.max(1e3, m.endTime - m.startTime);
		const progress = Math.max(.04, Math.min(.98, (now - m.startTime) / span));
		const x = ax + (target.x - ax) * progress;
		const y = ay + (target.y - ay) * progress;
		const angle = Math.atan2(target.y - ay, target.x - ax) * 180 / Math.PI;
		const color = m.kind === "crew" ? "#64f4df" : "#ffb469";
		const trailStart = flightTrailStart({
			x: ax,
			y: ay
		}, {
			x,
			y
		}, 20);
		return `
        <g class="live-craft" data-mission-id="${escapeHtml(m.id)}" data-ax="${ax}" data-ay="${ay}" data-tx="${target.x}" data-ty="${target.y}" data-start="${m.startTime}" data-end="${m.endTime}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-opacity="0.45"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg(m.kind)}
          </g>
        </g>
      `;
	}).join("");
	const fleetSvg = state.fleet.filter((f) => f.active).map((f) => {
		const a = sector.nodes.find((n) => n.id === f.fromNodeId && n.revealed) || curNode;
		const b = sector.nodes.find((n) => n.id === f.toNodeId && n.revealed) || curNode;
		if (!a || !b) return "";
		const span = Math.max(1e3, f.cycleEnd - f.cycleStart);
		const progress = Math.max(.06, Math.min(.96, (now - f.cycleStart) / span));
		const x = a.x + (b.x - a.x) * progress;
		const y = a.y + (b.y - a.y) * progress;
		const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
		const col = f.order === "bounty" ? "#ff7a7a" : f.order === "explore" ? "#7cc4ff" : "#64f4df";
		const trailStart = flightTrailStart(a, {
			x,
			y
		}, 20);
		return `
        <g class="live-craft fleet-craft" data-mission-id="${escapeHtml(f.id)}" data-ax="${a.x}" data-ay="${a.y}" data-tx="${b.x}" data-ty="${b.y}" data-start="${f.cycleStart}" data-end="${f.cycleEnd}">
          <line class="craft-trail" x1="${trailStart.x}" y1="${trailStart.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-opacity="0.5"/>
          <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            ${renderShipSilhouetteSvg("fleet", col)}
          </g>
        </g>
      `;
	}).join("");
	const trafficMarkers = revealedNodes.filter((n) => n.entered).slice(0, 12).flatMap((n) => getFactionTrafficRoutes(n).map((route, index) => {
		const color = route.faction === "league" ? "#55dcca" : "#9ec5ff";
		const x = n.x + (index === 0 ? -1 : 1) * (n.size + 15);
		const y = n.y - n.size - 9;
		const name = route.faction === "league" ? "Frontier Trade League" : "Aethel Science Guild";
		return `<g class="faction-marker" tabindex="0" role="button" aria-label="${name} local traffic"
        data-action="open-popup" data-popup="factions" data-faction="${route.faction}" data-push-back="true">
        <title>${name} · Local traffic</title>
        <circle cx="${x}" cy="${y}" r="9" fill="transparent"/>
        <path d="M ${x - 5} ${y + 3} L ${x} ${y - 5} L ${x + 5} ${y + 3} Z" fill="${color}" stroke="#eaf6ff" stroke-width=".8"/>
      </g>`;
	})).join("");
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
// src/ui/anchorDistrict.ts
var WORLD_W$1 = 1152;
var WORLD_H$1 = 800;
var CANVAS_W = 1280;
var CANVAS_H = 720;
var STREET_VIEW_W = 480;
var STREET_VIEW_H = 270;
var DISTRICTS = [
	["canopy", "Canopy Gardens"],
	["north", "Glass Garden"],
	["northfreight", "North Freight"],
	["lantern", "Lantern Quarter"],
	["center", "Lower Port"],
	["foundry", "Foundry District"],
	["oldhab", "Old Habitats"],
	["south", "South Port"],
	["cargo", "Cargo Terminal"]
];
var DISTRICT_GRID = [
	[
		"canopy",
		0,
		0
	],
	[
		"north",
		1,
		0
	],
	[
		"northfreight",
		2,
		0
	],
	[
		"lantern",
		0,
		1
	],
	[
		"center",
		1,
		1
	],
	[
		"foundry",
		2,
		1
	],
	[
		"oldhab",
		0,
		2
	],
	[
		"south",
		1,
		2
	],
	[
		"cargo",
		2,
		2
	]
];
var mapCache = /* @__PURE__ */ new Map();
function loadMap(id) {
	let pending = mapCache.get(id);
	if (!pending) {
		pending = fetch(`/anchor/districts/${id}.json`).then((response) => {
			if (!response.ok) throw new Error(`Could not load Anchor district ${id}`);
			return response.json();
		});
		mapCache.set(id, pending);
	}
	return pending;
}
function anchorDistrictChoices() {
	return DISTRICTS;
}
var STEAMPUNK_PALETTES = [
	{
		wall: "#6c3a32",
		shade: "#43211d",
		roof: "#2f5f56",
		roofLight: "#5ea596",
		trim: "#cfa056",
		awning: "#6b2928",
		awningStripe: "#dfcfa9",
		pipe: "#b87a4a",
		windowWarm: "#f6c770",
		windowCool: "#4f7a85",
		material: "brick"
	},
	{
		wall: "#81674a",
		shade: "#523f2c",
		roof: "#303b45",
		roofLight: "#667a8c",
		trim: "#dcb56d",
		awning: "#2a4f50",
		awningStripe: "#e5d4b0",
		pipe: "#9c7847",
		windowWarm: "#ffd280",
		windowCool: "#4b6b7d",
		material: "stone"
	},
	{
		wall: "#3e4e5c",
		shade: "#242e38",
		roof: "#252c34",
		roofLight: "#627382",
		trim: "#c79552",
		awning: "#39414a",
		awningStripe: "#c9a66b",
		pipe: "#a96e40",
		windowWarm: "#f5b864",
		windowCool: "#5b8b9e",
		material: "steel"
	},
	{
		wall: "#2e575c",
		shade: "#1b3539",
		roof: "#7c4230",
		roofLight: "#b3664b",
		trim: "#dcb064",
		awning: "#7a3a2b",
		awningStripe: "#ead9b7",
		pipe: "#b58450",
		windowWarm: "#ffcf7a",
		windowCool: "#6ba8ad",
		material: "plaster"
	},
	{
		wall: "#7f7666",
		shade: "#50493e",
		roof: "#2a313a",
		roofLight: "#6e7c8a",
		trim: "#e2be79",
		awning: "#4e333a",
		awningStripe: "#e8dcc4",
		pipe: "#9e7e4f",
		windowWarm: "#f7ca76",
		windowCool: "#526f82",
		material: "stone"
	},
	{
		wall: "#57303b",
		shade: "#351b23",
		roof: "#4e4133",
		roofLight: "#99805b",
		trim: "#d9a95c",
		awning: "#2d3f4d",
		awningStripe: "#dfd1b6",
		pipe: "#be834f",
		windowWarm: "#ffc96e",
		windowCool: "#597489",
		material: "brick"
	},
	{
		wall: "#3c544e",
		shade: "#23332f",
		roof: "#282d33",
		roofLight: "#598d82",
		trim: "#d1a158",
		awning: "#644429",
		awningStripe: "#e2cfab",
		pipe: "#b26e42",
		windowWarm: "#f5c26b",
		windowCool: "#64a39e",
		material: "steel"
	}
];
var CAR_PAINTS = [
	{
		color: "#6e2a2d",
		trim: "#d8ab60",
		cabColor: "#1b2630"
	},
	{
		color: "#2b5246",
		trim: "#cfa056",
		cabColor: "#172326"
	},
	{
		color: "#33485e",
		trim: "#d4b270",
		cabColor: "#16202b"
	},
	{
		color: "#7d5a34",
		trim: "#e6c484",
		cabColor: "#1f2326"
	},
	{
		color: "#453e4d",
		trim: "#c99b57",
		cabColor: "#19202a"
	},
	{
		color: "#2d4b52",
		trim: "#d6ae66",
		cabColor: "#142228"
	},
	{
		color: "#8a6b3e",
		trim: "#f0ce8c",
		cabColor: "#24211e"
	}
];
var AnchorDistrictScene = class {
	constructor(canvas, onDistrict, onInteract = () => {}, onPosition = () => {}, saved, environment = () => ({
		time: 0,
		decor: "standard"
	}), pad, onNearby = () => {}) {
		this.canvas = canvas;
		this.onDistrict = onDistrict;
		this.onInteract = onInteract;
		this.onPosition = onPosition;
		this.environment = environment;
		this.pad = pad;
		this.onNearby = onNearby;
		this.atlas = new Image();
		this.sprites = /* @__PURE__ */ new Map();
		this.map = null;
		this.mapLoadFailed = false;
		this.districtBackground = document.createElement("canvas");
		this.backgroundDirty = true;
		this.district = "center";
		this.room = false;
		this.workshop = false;
		this.building = null;
		this.player = {
			x: 120,
			y: 200
		};
		this.outsidePlayer = {
			x: 120,
			y: 200
		};
		this.camera = {
			x: 0,
			y: 0
		};
		this.zoomMode = "street";
		this.stick = {
			x: 0,
			y: 0
		};
		this.stickPointerId = null;
		this.stickFrame = 0;
		this.stickLast = 0;
		this.walkTargets = [];
		this.walkFrame = 0;
		this.walkLast = 0;
		this.pendingEntry = null;
		this.keys = /* @__PURE__ */ new Set();
		this.keyFrame = 0;
		this.keyLast = 0;
		this.destroyed = false;
		this.loadVersion = 0;
		this.crossing = false;
		this.lastPlayer = {
			x: 0,
			y: 0
		};
		this.stepPhase = 0;
		this.facing = 1;
		this.ambientFrame = 0;
		this.ambientLast = 0;
		this.puddles = [];
		this.grates = [];
		this.roads = [];
		this.cars = [];
		this.cracks = [];
		this.stains = [];
		this.props = [];
		this.chimneys = [];
		this.lastPrompt = "";
		this.roomObstacles = [
			[
				15,
				22,
				16,
				28
			],
			[
				40,
				24,
				42,
				14
			],
			[
				16,
				63,
				25,
				12
			],
			[
				151,
				22,
				42,
				33
			],
			[
				204,
				110,
				26,
				12
			],
			[
				195,
				65,
				12,
				12
			]
		];
		this.ambientTick = (time) => {
			if (this.destroyed) return;
			if (!this.room && this.map && (!this.ambientLast || time - this.ambientLast >= 50)) {
				this.ambientLast = time;
				this.lerpCamera(.2);
				this.drawDistrict();
			}
			this.ambientFrame = requestAnimationFrame(this.ambientTick);
		};
		this.padDown = (event) => {
			if (this.stickPointerId !== null) return;
			event.preventDefault();
			this.stickPointerId = event.pointerId;
			this.pad?.setPointerCapture?.(event.pointerId);
			this.pad?.classList.add("active");
			this.updatePad(event);
		};
		this.padMove = (event) => {
			if (event.pointerId !== this.stickPointerId) return;
			event.preventDefault();
			this.updatePad(event);
		};
		this.padEnd = (event) => {
			if (event.pointerId === this.stickPointerId) this.resetPad();
		};
		this.stickTick = (time) => {
			this.stickFrame = 0;
			if (this.destroyed || !this.stick.x && !this.stick.y) return;
			const dt = this.stickLast ? Math.min(.05, (time - this.stickLast) / 1e3) : .016;
			this.stickLast = time;
			const speed = this.room ? 60 : 72;
			this.movePlayer(this.stick.x * speed * dt, this.stick.y * speed * dt);
			this.stickFrame = requestAnimationFrame(this.stickTick);
		};
		this.onKeyDown = (event) => {
			if (event.target instanceof HTMLElement && event.target.matches("input, textarea, select, [contenteditable=\"true\"], [role=\"dialog\"] *")) return;
			if (event.key.toLowerCase() === "e") {
				if (this.interactNearby()) {
					event.preventDefault();
					return;
				}
			}
			const directions = {
				ArrowUp: [0, -1],
				w: [0, -1],
				ArrowDown: [0, 1],
				s: [0, 1],
				ArrowLeft: [-1, 0],
				a: [-1, 0],
				ArrowRight: [1, 0],
				d: [1, 0]
			};
			const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
			const direction = directions[key];
			if (!direction) return;
			event.preventDefault();
			this.stopWalking();
			if (!this.keys.has(key)) {
				this.keys.add(key);
				this.movePlayer(direction[0] * (this.room ? 2 : 5), direction[1] * (this.room ? 2 : 5));
			}
			if (!this.keyFrame) this.keyFrame = requestAnimationFrame(this.keyTick);
		};
		this.onKeyUp = (event) => {
			this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
		};
		this.clearKeys = () => {
			this.keys.clear();
			if (this.keyFrame) cancelAnimationFrame(this.keyFrame);
			this.keyFrame = 0;
			this.keyLast = 0;
		};
		this.keyTick = (time) => {
			this.keyFrame = 0;
			if (!this.keys.size || this.destroyed) {
				this.keyLast = 0;
				return;
			}
			const dt = this.keyLast ? Math.min(.05, (time - this.keyLast) / 1e3) : 0;
			this.keyLast = time;
			const has = (...keys) => keys.some((key) => this.keys.has(key)) ? 1 : 0;
			const dx = has("d", "ArrowRight") - has("a", "ArrowLeft"), dy = has("s", "ArrowDown") - has("w", "ArrowUp");
			const speed = (this.room ? 58 : 74) * dt / (Math.hypot(dx, dy) || 1);
			this.movePlayer(dx * speed, dy * speed);
			this.keyFrame = requestAnimationFrame(this.keyTick);
		};
		this.onCanvasClick = (event) => {
			if (this.mapLoadFailed) {
				this.setDistrict(this.district);
				return;
			}
			const rect = this.canvas.getBoundingClientRect();
			if (!rect.width || !rect.height) return;
			const fit = typeof getComputedStyle === "function" ? getComputedStyle(this.canvas).objectFit : "fill";
			const bitmapRatio = this.canvas.width / Math.max(1, this.canvas.height);
			const boxRatio = rect.width / rect.height;
			let drawW = rect.width;
			let drawH = rect.height;
			let offsetX = 0;
			let offsetY = 0;
			if (fit === "cover") {
				if (boxRatio > bitmapRatio) {
					drawH = rect.width / bitmapRatio;
					offsetY = (rect.height - drawH) / 2;
				} else {
					drawW = rect.height * bitmapRatio;
					offsetX = (rect.width - drawW) / 2;
				}
			} else if (fit === "contain") {
				if (boxRatio > bitmapRatio) {
					drawW = rect.height * bitmapRatio;
					offsetX = (rect.width - drawW) / 2;
				} else {
					drawH = rect.width / bitmapRatio;
					offsetY = (rect.height - drawH) / 2;
				}
			}
			const nx = (event.clientX - rect.left - offsetX) / drawW;
			const ny = (event.clientY - rect.top - offsetY) / drawH;
			if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
			if (this.room) {
				const rx = nx * 240, ry = ny * 160;
				const objects = [
					[
						195,
						65,
						12,
						12,
						"terminal"
					],
					[
						15,
						22,
						16,
						28,
						"A narrow bed, patched with fabric from the port."
					],
					[
						40,
						24,
						42,
						14,
						"A workbench covered in salvaged parts."
					],
					[
						16,
						63,
						25,
						12,
						"A few crates hold everything you own."
					],
					[
						151,
						22,
						42,
						33,
						"A small table where Elenar used to share meals with you."
					]
				];
				if (this.workshop) {
					objects.length = 0;
					objects.push([
						61,
						67,
						78,
						39,
						"The engine assembly bench. Check the thruster seals and left manifold before launch."
					], [
						15,
						22,
						34,
						14,
						"A workbench lined with tools."
					], [
						151,
						23,
						28,
						12,
						"Workshop diagnostics are standing by."
					]);
				}
				if (this.building) {
					objects.length = 0;
					objects.push([
						15,
						20,
						210,
						32,
						this.building.description || this.building.label
					], [
						60,
						64,
						82,
						42,
						this.building.description || this.building.label
					]);
				}
				const object = objects.find(([left, top, width, height]) => rx >= left && rx <= left + width && ry >= top && ry <= top + height);
				if (object) {
					this.stopWalking();
					this.clearKeys();
					this.onInteract(this.workshop && object[0] === 61 ? "workshop-check" : object[4]);
					return;
				}
				this.walkTargets = [{
					x: Math.max(12, Math.min(228, rx)),
					y: Math.max(17, Math.min(146, ry))
				}];
				this.walkLast = 0;
				if (!this.walkFrame) this.walkFrame = requestAnimationFrame(this.walkTick);
			} else {
				const { w, h } = this.getViewRect();
				const x = this.camera.x + nx * w;
				const y = this.camera.y + ny * h;
				this.stopWalking();
				const discovery = this.discoveryPoint();
				if (discovery && Math.hypot(discovery.x - x, discovery.y - y) < 20) {
					this.pendingEntry = {
						action: `discovery:${this.district}`,
						...discovery
					};
					this.walkToDistrictPoint(discovery.x, discovery.y);
					if (!this.walkTargets.length) this.finishEntry();
					return;
				}
				const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - x, person.y - y) < 18);
				if (npc) {
					this.pendingEntry = {
						action: `npc:${npc.id}`,
						x: npc.x,
						y: npc.y
					};
					this.walkToDistrictPoint(npc.x, npc.y);
					if (!this.walkTargets.length) this.finishEntry();
					return;
				}
				const place = this.map?.layers.find((layer) => layer.name === "Story locations")?.objects?.find((item) => item.properties?.some((p) => p.name === "interior" && p.value) && x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height);
				if (place) {
					const door = {
						x: place.x + place.width / 2,
						y: place.y + place.height + 8
					};
					this.pendingEntry = {
						action: place.name === "PlayerHome" ? "enter-home" : place.name === "ElenarWorkshop" ? "enter-workshop" : `enter-place:${place.name}`,
						...door
					};
					this.walkToDistrictPoint(door.x, door.y);
					if (!this.walkTargets.length) this.finishEntry();
				} else this.walkToDistrictPoint(x, y);
			}
		};
		this.walkTick = (time) => {
			this.walkFrame = 0;
			if (this.destroyed) return;
			const dt = this.walkLast ? Math.min((time - this.walkLast) / 1e3, .05) : 0;
			this.walkLast = time;
			let budget = (this.room ? 58 : 74) * dt;
			while (this.walkTargets.length && budget > 0) {
				const target = this.walkTargets[0];
				const dx = target.x - this.player.x, dy = target.y - this.player.y, distance = Math.hypot(dx, dy);
				if (Math.abs(dx) > .1) this.facing = dx > 0 ? 1 : -1;
				if (distance <= budget) {
					this.player = { ...target };
					this.walkTargets.shift();
					budget -= distance;
				} else {
					const nextX = this.player.x + dx / distance * budget, nextY = this.player.y + dy / distance * budget;
					if (this.room && !this.canWalkRoom(nextX, nextY)) {
						this.walkTargets = [];
						break;
					}
					if (!this.room && this.blocked(nextX, nextY)) {
						this.walkTargets = [];
						break;
					}
					this.player.x = nextX;
					this.player.y = nextY;
					budget = 0;
				}
			}
			this.lerpCamera(.24);
			this.draw();
			if (this.walkTargets.length) this.walkFrame = requestAnimationFrame(this.walkTick);
			else {
				this.walkLast = 0;
				this.finishEntry();
			}
		};
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Canvas rendering is unavailable.");
		this.context = context;
		this.canvas.width = CANVAS_W;
		this.canvas.height = CANVAS_H;
		this.canvas.tabIndex = 0;
		this.canvas.addEventListener("click", this.onCanvasClick);
		window.addEventListener("keydown", this.onKeyDown);
		window.addEventListener("keyup", this.onKeyUp);
		window.addEventListener("blur", this.clearKeys);
		this.pad?.addEventListener("pointerdown", this.padDown);
		this.pad?.addEventListener("pointermove", this.padMove);
		this.pad?.addEventListener("pointerup", this.padEnd);
		this.pad?.addEventListener("pointercancel", this.padEnd);
		this.pad?.addEventListener("lostpointercapture", this.padEnd);
		this.atlas.src = "/anchor/kenney-city.png";
		this.atlas.onload = () => {
			this.backgroundDirty = true;
			this.draw();
		};
		for (const name of [
			"home",
			"homePort",
			"homeMarket",
			"workshop",
			"market",
			"shop",
			"restaurant",
			"industrial",
			"hangar",
			"canopy",
			"frond",
			"pod",
			"matureCanopy",
			"streetLamp",
			"pilot",
			"courier"
		]) {
			const image = new Image();
			image.src = `/anchor/art/${name}.svg`;
			image.onload = () => {
				this.backgroundDirty = true;
				this.draw();
			};
			this.sprites.set(name, image);
		}
		this.snapCamera();
		this.restore(saved);
		this.ambientFrame = requestAnimationFrame(this.ambientTick);
	}
	getViewRect() {
		if (this.zoomMode === "overview") return {
			w: WORLD_W$1,
			h: WORLD_H$1
		};
		return {
			w: STREET_VIEW_W,
			h: STREET_VIEW_H
		};
	}
	targetCamera() {
		const { w, h } = this.getViewRect();
		if (this.zoomMode === "overview") return {
			x: 0,
			y: 0
		};
		return {
			x: Math.max(0, Math.min(WORLD_W$1 - w, this.player.x - w / 2)),
			y: Math.max(0, Math.min(WORLD_H$1 - h, this.player.y - h / 2))
		};
	}
	snapCamera() {
		this.camera = this.targetCamera();
	}
	lerpCamera(alpha = .22) {
		const target = this.targetCamera();
		this.camera.x += (target.x - this.camera.x) * alpha;
		this.camera.y += (target.y - this.camera.y) * alpha;
		if (Math.abs(target.x - this.camera.x) < .25) this.camera.x = target.x;
		if (Math.abs(target.y - this.camera.y) < .25) this.camera.y = target.y;
	}
	toggleZoom() {
		this.zoomMode = this.zoomMode === "street" ? "overview" : "street";
		this.snapCamera();
		this.draw();
		return this.zoomMode;
	}
	getZoomMode() {
		return this.zoomMode;
	}
	interactNearby() {
		if (this.room && !this.workshop && !this.building && Math.hypot(this.player.x - 201, this.player.y - 71) < 22) {
			this.clearKeys();
			this.onInteract("terminal");
			return true;
		}
		if (this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 24) {
			this.clearKeys();
			this.onInteract("workshop-check");
			return true;
		}
		if (!this.room) {
			const discovery = this.discoveryPoint();
			if (discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 26) {
				this.clearKeys();
				this.onInteract(`discovery:${this.district}`);
				return true;
			}
			const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - this.player.x, person.y - this.player.y) < 28);
			if (npc) {
				this.clearKeys();
				this.onInteract(`npc:${npc.id}`);
				return true;
			}
			const place = this.map?.layers.find((layer) => layer.name === "Story locations")?.objects?.find((item) => item.properties?.some((p) => p.name === "interior" && p.value) && Math.hypot(this.player.x - item.x - item.width / 2, this.player.y - item.y - item.height - 8) < 34);
			if (place) {
				this.clearKeys();
				this.onInteract(place.name === "PlayerHome" ? "enter-home" : place.name === "ElenarWorkshop" ? "enter-workshop" : `enter-place:${place.name}`);
				return true;
			}
		}
		return false;
	}
	async restore(saved) {
		const district = DISTRICTS.some(([id]) => id === saved?.district) ? saved.district : "center";
		await this.setDistrict(district);
		if (!saved || this.destroyed || this.district !== district || !this.map) return;
		if (saved.room === "building" && saved.buildingId) this.enterBuilding(saved.buildingId);
		else if (saved.room) this.enterHome(saved.room === "workshop");
		if (this.room && Number.isFinite(saved.outsideX) && Number.isFinite(saved.outsideY)) {
			const x = saved.outsideX, y = saved.outsideY;
			if (x >= 0 && x < WORLD_W$1 && y >= 0 && y < WORLD_H$1 && !this.blocked(x, y)) this.outsidePlayer = {
				x,
				y
			};
		}
		if (this.room ? this.canWalkRoom(saved.x, saved.y) : saved.x >= 0 && saved.x < WORLD_W$1 && saved.y >= 0 && saved.y < WORLD_H$1 && !this.blocked(saved.x, saved.y)) {
			this.player = {
				x: saved.x,
				y: saved.y
			};
			this.snapCamera();
			this.draw();
		}
		this.onDistrict(this.district);
	}
	async setDistrict(id) {
		const version = ++this.loadVersion;
		this.stopWalking();
		this.clearKeys();
		this.district = id;
		this.room = false;
		this.workshop = false;
		this.building = null;
		this.player = {
			x: 120,
			y: 200
		};
		this.canvas.width = CANVAS_W;
		this.canvas.height = CANVAS_H;
		this.canvas.style.removeProperty("--scene-ratio");
		this.map = null;
		this.mapLoadFailed = false;
		let map;
		try {
			map = await loadMap(id);
		} catch {
			map = null;
			mapCache.delete(id);
			if (version === this.loadVersion) this.mapLoadFailed = true;
		}
		if (this.destroyed || version !== this.loadVersion) return;
		this.map = map;
		this.cachedDiscovery = void 0;
		this.generateStreetDetails(id);
		this.backgroundDirty = true;
		if (map) {
			const locations = map.layers.find((layer) => layer.name === "Story locations")?.objects ?? [];
			const landmark = id === "center" ? locations.find((place) => place.name === "PlayerHome") : locations[0];
			const target = landmark ? {
				x: landmark.x + landmark.width / 2,
				y: landmark.y + landmark.height + 12
			} : {
				x: 120,
				y: 200
			};
			let best = 1e400;
			for (let y = 8; y < WORLD_H$1; y += 16) for (let x = 8; x < WORLD_W$1; x += 16) {
				const distance = Math.hypot(x - target.x, y - target.y);
				if (distance < best && !this.blocked(x, y)) {
					best = distance;
					this.player = {
						x,
						y
					};
				}
			}
		}
		this.snapCamera();
		this.onDistrict(id);
		this.draw();
		this.canvas.focus();
	}
	isOnRoad(x, y, pad = 0) {
		for (const r of this.roads) {
			if (r.axis === "h" && y >= r.start - pad && y <= r.end + pad) return true;
			if (r.axis === "v" && x >= r.start - pad && x <= r.end + pad) return true;
		}
		return false;
	}
	detectRoads() {
		const streets = this.map?.layers.find((l) => l.name === "Streets")?.data;
		const buildings = this.map?.layers.find((l) => l.name === "Buildings")?.data;
		if (!streets || !buildings) return [];
		const corridors = [];
		const mergeRuns = (indices, axis) => {
			if (!indices.length) return;
			let start = indices[0], prev = indices[0];
			for (let i = 1; i <= indices.length; i++) {
				const cur = indices[i];
				if (cur === prev + 1) {
					prev = cur;
					continue;
				}
				if (prev - start + 1 >= 2) {
					const s = start * 16, e = (prev + 1) * 16;
					corridors.push({
						axis,
						start: s,
						end: e,
						center: (s + e) / 2
					});
				}
				start = prev = cur;
			}
		};
		const hRows = [];
		for (let y = 0; y < 50; y++) {
			let c = 0;
			for (let x = 0; x < 72; x++) if (streets[y * 72 + x] && !buildings[y * 72 + x]) c++;
			if (c >= 48) hRows.push(y);
		}
		const vCols = [];
		for (let x = 0; x < 72; x++) {
			let c = 0;
			for (let y = 0; y < 50; y++) if (streets[y * 72 + x] && !buildings[y * 72 + x]) c++;
			if (c >= 32) vCols.push(x);
		}
		mergeRuns(hRows, "h");
		mergeRuns(vCols, "v");
		return corridors;
	}
	generateStreetDetails(id) {
		let seed = id.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0) | 0, 17);
		const rand = () => {
			seed = seed * 1664525 + 0x3c6ef35f | 0;
			return (seed >>> 0) % 1e4 / 1e4;
		};
		this.roads = this.detectRoads();
		this.chimneys = [];
		this.cars = [];
		const kinds = [
			"coupe",
			"omnibus",
			"truck",
			"van",
			"roadster"
		];
		for (let rIdx = 0; rIdx < this.roads.length; rIdx++) {
			const road = this.roads[rIdx];
			const halfSpan = Math.max(10, (road.end - road.start) * .25);
			const countPerDir = road.axis === "h" ? 3 : 2;
			for (const dir of [1, -1]) {
				const lanePos = road.axis === "h" ? dir > 0 ? road.center + halfSpan : road.center - halfSpan : dir > 0 ? road.center - halfSpan : road.center + halfSpan;
				const span = road.axis === "h" ? 1372 : 1020;
				const baseSpeed = 28 + rand() * 14;
				for (let c = 0; c < countPerDir; c++) {
					const kind = kinds[Math.floor(rand() * kinds.length)];
					const paint = CAR_PAINTS[Math.floor(rand() * CAR_PAINTS.length)];
					const length = kind === "omnibus" ? 40 : kind === "truck" ? 34 : kind === "van" ? 28 : kind === "coupe" ? 24 : 23;
					const width = kind === "omnibus" || kind === "truck" ? 14 : kind === "van" ? 13 : 11.5;
					const speed = kind === "omnibus" || kind === "truck" ? baseSpeed * .85 : kind === "roadster" ? baseSpeed * 1.18 : baseSpeed;
					this.cars.push({
						axis: road.axis,
						lanePos,
						dir,
						speed,
						offset: c / countPerDir * span + rand() * 60 + rIdx * 47,
						kind,
						color: kind === "omnibus" ? rand() > .5 ? "#7a2f2e" : "#2a5652" : paint.color,
						trim: paint.trim,
						cabColor: paint.cabColor,
						length,
						width
					});
				}
			}
		}
		this.puddles = [];
		for (let i = 0; i < 64; i++) {
			const x = 32 + rand() * 1088;
			const y = 32 + rand() * 736;
			if (this.blocked(x, y)) continue;
			this.puddles.push({
				x,
				y,
				rx: 9 + rand() * 15,
				ry: 4 + rand() * 6.5,
				warm: rand() > .32,
				seed: Math.floor(rand() * 999)
			});
		}
		this.grates = [];
		for (let i = 0; i < 22; i++) {
			const x = 48 + rand() * 1056;
			const y = 48 + rand() * 704;
			if (this.blocked(x, y)) continue;
			this.grates.push({
				x,
				y
			});
		}
		this.cracks = [];
		for (let i = 0; i < 165; i++) {
			const x = 24 + rand() * 1104;
			const y = 24 + rand() * 752;
			if (this.blocked(x, y)) continue;
			const pts = [[x, y]];
			const segs = 3 + Math.floor(rand() * 4);
			let cx = x, cy = y;
			let ang = rand() * Math.PI * 2;
			for (let s = 0; s < segs; s++) {
				ang += (rand() - .5) * 1.15;
				const len = 5 + rand() * 9;
				cx += Math.cos(ang) * len;
				cy += Math.sin(ang) * len;
				pts.push([cx, cy]);
			}
			let branch;
			if (rand() > .42 && pts.length >= 3) {
				const bStart = pts[1];
				const bAng = ang + (rand() > .5 ? .9 : -.9);
				const bLen = 5 + rand() * 8;
				branch = [[bStart[0], bStart[1]], [bStart[0] + Math.cos(bAng) * bLen, bStart[1] + Math.sin(bAng) * bLen]];
			}
			this.cracks.push({
				pts,
				branch,
				width: .65 + rand() * .75,
				onRoad: this.isOnRoad(x, y)
			});
		}
		this.stains = [];
		for (let i = 0; i < 150; i++) {
			const x = 20 + rand() * 1112;
			const y = 20 + rand() * 760;
			if (this.blocked(x, y)) continue;
			const onRoad = this.isOnRoad(x, y);
			const r = rand();
			const kind = onRoad ? r < .28 ? "patch" : r < .56 ? "oil" : r < .8 ? "dirt" : "soot" : r < .45 ? "dirt" : r < .72 ? "soot" : "rust";
			this.stains.push({
				x,
				y,
				rx: kind === "patch" ? 10 + rand() * 14 : 6 + rand() * 14,
				ry: kind === "patch" ? 6 + rand() * 8 : 4 + rand() * 8,
				kind,
				rot: rand() * Math.PI
			});
		}
		this.props = [];
		const locations = this.map?.layers.find((l) => l.name === "Story locations")?.objects ?? [];
		const nearDoor = (x, y) => locations.some((p) => {
			if (!p.properties?.some((pr) => pr.name === "interior" && pr.value)) return false;
			return Math.hypot(x - (p.x + p.width / 2), y - (p.y + p.height + 10)) < 24;
		});
		const propKinds = [
			"hydrant",
			"crates",
			"barrels",
			"bollard",
			"junction",
			"planter"
		];
		for (let i = 0; i < 62; i++) {
			const x = 36 + rand() * 1080;
			const y = 36 + rand() * 728;
			if (this.blocked(x, y) || this.isOnRoad(x, y, 5) || nearDoor(x, y)) continue;
			const nearCurb = this.isOnRoad(x, y, 22);
			const nearWall = this.blocked(x, y - 18) || this.blocked(x - 16, y) || this.blocked(x + 16, y);
			if (!nearCurb && !nearWall) continue;
			if (this.props.some((p) => Math.hypot(p.x - x, p.y - y) < 22)) continue;
			const kind = nearCurb && rand() < .42 ? rand() < .5 ? "bollard" : "hydrant" : propKinds[Math.floor(rand() * propKinds.length)];
			this.props.push({
				x,
				y,
				kind
			});
		}
	}
	enterHome(workshop = false) {
		this.stopWalking();
		this.clearKeys();
		if (!this.room) this.outsidePlayer = { ...this.player };
		this.room = true;
		this.workshop = workshop;
		this.building = null;
		this.canvas.width = 1200;
		this.canvas.height = 800;
		this.canvas.style.setProperty("--scene-ratio", "1.5");
		this.player = {
			x: 120,
			y: 138
		};
		this.canvas.focus();
		this.draw();
	}
	enterBuilding(id) {
		const place = this.map?.layers.find((layer) => layer.name === "Story locations")?.objects?.find((item) => item.name === id);
		const property = (name) => String(place?.properties?.find((p) => p.name === name)?.value ?? "");
		const art = property("interior");
		if (!place || !this.sprites.has(art) || ![
			"home",
			"homePort",
			"homeMarket",
			"workshop",
			"market",
			"shop",
			"restaurant",
			"industrial",
			"hangar"
		].includes(art)) return false;
		this.enterHome(art === "workshop");
		this.building = {
			id,
			label: property("label") || id,
			art,
			description: property("story")
		};
		this.draw();
		return true;
	}
	leaveHome() {
		this.stopWalking();
		this.clearKeys();
		this.room = false;
		this.workshop = false;
		this.building = null;
		this.player = { ...this.outsidePlayer };
		this.canvas.width = CANVAS_W;
		this.canvas.height = CANVAS_H;
		this.canvas.style.removeProperty("--scene-ratio");
		this.snapCamera();
		this.canvas.focus();
		this.draw();
	}
	get inHome() {
		return this.room && !this.workshop && !this.building;
	}
	get inWorkshop() {
		return this.room && this.workshop;
	}
	get buildingLabel() {
		return this.building?.label ?? null;
	}
	get activeDistrict() {
		return this.district;
	}
	refreshEnvironment() {
		if (!this.destroyed) this.draw();
	}
	discoveryPoint() {
		if (!this.map) return null;
		if (this.cachedDiscovery !== void 0) return this.cachedDiscovery;
		for (let radius = 0; radius < 25; radius++) for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
			if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
			const x = 440 + dx * 16, y = 408 + dy * 16;
			if (x >= 16 && x < 1136 && y >= 16 && y < 784 && !this.blocked(x, y)) return this.cachedDiscovery = {
				x,
				y
			};
		}
		return this.cachedDiscovery = null;
	}
	destroy() {
		this.destroyed = true;
		cancelAnimationFrame(this.ambientFrame);
		this.stopWalking();
		this.clearKeys();
		this.resetPad();
		window.removeEventListener("keydown", this.onKeyDown);
		window.removeEventListener("keyup", this.onKeyUp);
		window.removeEventListener("blur", this.clearKeys);
		this.canvas.removeEventListener("click", this.onCanvasClick);
		this.pad?.removeEventListener("pointerdown", this.padDown);
		this.pad?.removeEventListener("pointermove", this.padMove);
		this.pad?.removeEventListener("pointerup", this.padEnd);
		this.pad?.removeEventListener("pointercancel", this.padEnd);
		this.pad?.removeEventListener("lostpointercapture", this.padEnd);
	}
	updatePad(event) {
		if (!this.pad) return;
		const rect = this.pad.getBoundingClientRect();
		const radius = Math.min(rect.width, rect.height) / 2;
		if (!radius) return;
		this.stick = surfaceStick((event.clientX - rect.left - rect.width / 2) / radius, (event.clientY - rect.top - rect.height / 2) / radius);
		this.pad.style.setProperty("--stick-x", `${this.stick.x * 100}%`);
		this.pad.style.setProperty("--stick-y", `${this.stick.y * 100}%`);
		this.stopWalking();
		if (!this.stickFrame && (this.stick.x || this.stick.y)) {
			this.stickLast = 0;
			this.stickFrame = requestAnimationFrame(this.stickTick);
		}
	}
	resetPad() {
		this.stickPointerId = null;
		this.stick = {
			x: 0,
			y: 0
		};
		if (this.stickFrame) cancelAnimationFrame(this.stickFrame);
		this.stickFrame = 0;
		this.stickLast = 0;
		this.pad?.classList.remove("active");
		this.pad?.style.setProperty("--stick-x", "0%");
		this.pad?.style.setProperty("--stick-y", "0%");
	}
	movePlayer(dx, dy) {
		if (Math.abs(dx) > .05) this.facing = dx > 0 ? 1 : -1;
		if (!this.room) {
			const x = this.player.x + dx, y = this.player.y + dy;
			if (x < 0 || x >= WORLD_W$1 || y < 0 || y >= WORLD_H$1) {
				this.crossDistrict(x, y);
				return;
			}
		}
		const valid = (x, y) => this.room ? this.canWalkRoom(x, y) : x >= 0 && x < WORLD_W$1 && y >= 0 && y < WORLD_H$1 && !this.blocked(x, y);
		if (valid(this.player.x + dx, this.player.y)) this.player.x += dx;
		if (valid(this.player.x, this.player.y + dy)) this.player.y += dy;
		this.lerpCamera(.28);
		this.draw();
	}
	async crossDistrict(x, y) {
		if (this.crossing) return;
		const current = DISTRICT_GRID.find(([id]) => id === this.district);
		const gx = current[1] + (x < 0 ? -1 : x >= WORLD_W$1 ? 1 : 0);
		const gy = current[2] + (y < 0 ? -1 : y >= WORLD_H$1 ? 1 : 0);
		const next = DISTRICT_GRID.find(([, cx, cy]) => cx === gx && cy === gy);
		if (!next) return;
		this.crossing = true;
		const version = ++this.loadVersion;
		try {
			const map = await loadMap(next[0]);
			if (this.destroyed || version !== this.loadVersion) return;
			const tx = x < 0 ? 1144 : x >= WORLD_W$1 ? 8 : x, ty = y < 0 ? 792 : y >= WORLD_H$1 ? 8 : y;
			const buildings = map.layers.find((layer) => layer.name === "Buildings")?.data;
			let best = 1e400, point = {
				x: tx,
				y: ty
			};
			for (let cy = 8; cy < WORLD_H$1; cy += 16) for (let cx = 8; cx < WORLD_W$1; cx += 16) {
				if (buildings?.[Math.floor(cy / 16) * 72 + Math.floor(cx / 16)]) continue;
				const distance = Math.hypot(cx - tx, cy - ty);
				if (distance < best) {
					best = distance;
					point = {
						x: cx,
						y: cy
					};
				}
			}
			if (best === 1e400) return;
			this.district = next[0];
			this.map = map;
			this.cachedDiscovery = void 0;
			this.generateStreetDetails(this.district);
			this.player = point;
			this.snapCamera();
			this.backgroundDirty = true;
			this.onDistrict(this.district);
			this.draw();
		} catch {
			mapCache.delete(next[0]);
			this.onInteract("Could not load the neighboring district. Try crossing again.");
		} finally {
			this.crossing = false;
		}
	}
	finishEntry() {
		const entry = this.pendingEntry;
		this.pendingEntry = null;
		if (entry && Math.hypot(this.player.x - entry.x, this.player.y - entry.y) < 34) this.onInteract(entry.action);
	}
	stopWalking() {
		this.pendingEntry = null;
		this.walkTargets = [];
		this.walkLast = 0;
		if (this.walkFrame) cancelAnimationFrame(this.walkFrame);
		this.walkFrame = 0;
	}
	canWalkRoom(x, y) {
		if (x < 12 || x > 228 || y < 17 || y > 146) return false;
		return !(this.building ? [[
			15,
			22,
			210,
			26
		], [
			60,
			64,
			82,
			42
		]] : this.workshop ? [
			[
				15,
				22,
				108,
				14
			],
			[
				151,
				23,
				28,
				12
			],
			[
				208,
				23,
				12,
				25
			],
			[
				61,
				67,
				78,
				39
			],
			[
				16,
				118,
				38,
				11
			],
			[
				175,
				116,
				50,
				14
			]
		] : this.roomObstacles).some(([left, top, width, height]) => x + 3 > left && x - 3 < left + width && y + 3 > top && y - 3 < top + height);
	}
	walkToDistrictPoint(x, y) {
		if (!this.map) return;
		const width = this.map.width, height = this.map.height;
		const cell = (px, py) => [Math.max(0, Math.min(width - 1, Math.floor(px / 16))), Math.max(0, Math.min(height - 1, Math.floor(py / 16)))];
		const [sx, sy] = cell(this.player.x, this.player.y), [gx, gy] = cell(x, y);
		const blocked = (cx, cy) => this.blocked(cx * 16 + 8, cy * 16 + 8);
		let ex = gx, ey = gy;
		if (blocked(ex, ey)) {
			const candidates = [];
			for (let radius = 1; radius <= 5 && !candidates.length; radius++) for (let cy = Math.max(0, gy - radius); cy <= Math.min(height - 1, gy + radius); cy++) for (let cx = Math.max(0, gx - radius); cx <= Math.min(width - 1, gx + radius); cx++) if (!blocked(cx, cy) && Math.max(Math.abs(cx - gx), Math.abs(cy - gy)) === radius) candidates.push([cx, cy]);
			if (!candidates.length) return;
			[ex, ey] = candidates[0];
		}
		const previous = new Int32Array(width * height).fill(-1);
		const start = sy * width + sx, goal = ey * width + ex, queue = [start];
		previous[start] = start;
		for (let head = 0; head < queue.length && previous[goal] === -1; head++) {
			const index = queue[head], cx = index % width, cy = Math.floor(index / width);
			for (const [nx, ny] of [
				[cx + 1, cy],
				[cx - 1, cy],
				[cx, cy + 1],
				[cx, cy - 1]
			]) {
				if (nx < 0 || ny < 0 || nx >= width || ny >= height || blocked(nx, ny)) continue;
				const next = ny * width + nx;
				if (previous[next] !== -1) continue;
				previous[next] = index;
				queue.push(next);
			}
		}
		if (previous[goal] === -1) return;
		const path = [];
		for (let index = goal; index !== start; index = previous[index]) path.push({
			x: index % width * 16 + 8,
			y: Math.floor(index / width) * 16 + 8
		});
		path.reverse();
		this.walkTargets = path;
		this.walkLast = 0;
		if (!this.walkFrame) this.walkFrame = requestAnimationFrame(this.walkTick);
	}
	blocked(x, y) {
		const layer = this.map?.layers.find((candidate) => candidate.name === "Buildings");
		if (!layer?.data) return false;
		const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
		return (layer.data[ty * 72 + tx] ?? 0) !== 0;
	}
	emitPrompt(prompt) {
		if (prompt !== this.lastPrompt) {
			this.lastPrompt = prompt;
			this.onNearby(prompt);
		}
	}
	draw() {
		if (this.room) this.drawRoom();
		else this.drawDistrict();
		if (this.map && !this.destroyed) this.onPosition({
			district: this.district,
			room: this.building ? "building" : this.workshop ? "workshop" : this.room ? "home" : null,
			...this.building ? { buildingId: this.building.id } : {},
			...this.room ? {
				outsideX: this.outsidePlayer.x,
				outsideY: this.outsidePlayer.y
			} : {},
			x: this.player.x,
			y: this.player.y
		});
	}
	drawDistrict() {
		const ctx = this.context;
		const theme = DISTRICT_THEMES[this.district];
		if (this.backgroundDirty) {
			this.districtBackground.width = WORLD_W$1;
			this.districtBackground.height = WORLD_H$1;
			const background = this.districtBackground.getContext("2d");
			if (!background) return;
			const foreground = this.context;
			this.context = background;
			this.drawDistrictBackground();
			this.context = foreground;
			this.backgroundDirty = false;
		}
		ctx.imageSmoothingEnabled = false;
		ctx.fillStyle = "#060c14";
		ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
		if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) {
			ctx.fillStyle = "#08101a";
			ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
			ctx.fillStyle = "#d9c298";
			ctx.font = "600 24px \"Chakra Petch\", sans-serif";
			ctx.textAlign = "center";
			ctx.fillText(this.mapLoadFailed ? "District unavailable · tap to retry" : "Loading Anchor district…", this.canvas.width / 2, this.canvas.height / 2);
			return;
		}
		const env = this.environment(), weather = anchorEnvironment(env.time);
		const t = this.ambientLast / 1e3;
		const moodyDepth = .36 + (1 - weather.daylight) * .36;
		const { w: viewW, h: viewH } = this.getViewRect();
		const scaleX = this.canvas.width / viewW;
		const scaleY = this.canvas.height / viewH;
		ctx.save();
		ctx.scale(scaleX, scaleY);
		ctx.translate(-this.camera.x, -this.camera.y);
		ctx.drawImage(this.districtBackground, 0, 0);
		for (let i = 0; i < this.puddles.length; i++) {
			const p = this.puddles[i];
			if (p.x + p.rx + 6 < this.camera.x || p.x - p.rx - 6 > this.camera.x + viewW || p.y + p.ry + 6 < this.camera.y || p.y - p.ry - 6 > this.camera.y + viewH) continue;
			ctx.save();
			ctx.translate(p.x, p.y);
			ctx.fillStyle = "rgba(4, 8, 14, 0.34)";
			ctx.beginPath();
			ctx.ellipse(0, .8, p.rx + 1.2, p.ry + .8, (p.seed % 5 - 2) * .09, 0, Math.PI * 2);
			ctx.ellipse(p.rx * .55, p.ry * .18, p.rx * .52, p.ry * .62, .2, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = p.warm ? "rgba(218, 168, 92, 0.14)" : "rgba(98, 166, 192, 0.13)";
			ctx.beginPath();
			ctx.ellipse(0, 0, p.rx, p.ry, (p.seed % 5 - 2) * .09, 0, Math.PI * 2);
			ctx.ellipse(p.rx * .55, p.ry * .18, p.rx * .45, p.ry * .52, .2, 0, Math.PI * 2);
			ctx.fill();
			const shimmer = .5 + .5 * Math.sin(t * 2.1 + i * 1.7);
			ctx.fillStyle = p.warm ? `rgba(255, 214, 138, ${.09 + shimmer * .11})` : `rgba(176, 226, 240, ${.08 + shimmer * .09})`;
			ctx.fillRect(-p.rx * .5, -.8, p.rx * .95, 1);
			ctx.fillStyle = `rgba(255, 246, 218, ${.05 + shimmer * .08})`;
			ctx.fillRect(-p.rx * .2, .9, p.rx * .45, .8);
			ctx.restore();
		}
		for (let i = 0; i < this.grates.length; i++) {
			const g = this.grates[i];
			if (g.x + 28 < this.camera.x || g.x - 28 > this.camera.x + viewW || g.y + 28 < this.camera.y || g.y - 28 > this.camera.y + viewH) continue;
			ctx.fillStyle = "#121920";
			ctx.fillRect(g.x - 6, g.y - 3, 12, 6);
			ctx.fillStyle = "#5c4932";
			ctx.fillRect(g.x - 5.5, g.y - 2.5, 11, 5);
			ctx.fillStyle = "#1a232b";
			for (let gx = -4; gx <= 4; gx += 2) ctx.fillRect(g.x + gx, g.y - 1.6, 1.1, 3.2);
			const lift = (t * 14 + i * 7) % 22;
			const alpha = Math.max(0, .18 * (1 - lift / 22));
			const steam = ctx.createRadialGradient(g.x + Math.sin(t + i) * 3.2, g.y - lift, 1, g.x, g.y - lift, 11 + lift * .45);
			if (steam) {
				steam.addColorStop(0, rgba("#d7e0e6", alpha));
				steam.addColorStop(1, "rgba(215, 224, 230, 0)");
				ctx.fillStyle = steam;
				ctx.beginPath();
				ctx.arc(g.x + Math.sin(t + i) * 3.2, g.y - lift, 11 + lift * .45, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		this.drawHoverTraffic(ctx, t, moodyDepth);
		const ship = this.sprites.get(this.district === "center" ? "pilot" : "courier");
		if (ship?.complete && ship.naturalWidth) {
			const phase = this.ambientLast % 32e3 / 32e3;
			const lift = 34 + Math.sin(phase * Math.PI) * 30;
			const x = 900 + Math.sin(phase * Math.PI * 2) * 140, y = 212;
			const shadowScale = Math.max(.45, 1 - lift / 120);
			ctx.fillStyle = rgba("#04080e", .42 * shadowScale);
			ctx.beginPath();
			ctx.ellipse(x + 6, 230, 22 * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
			ctx.fill();
			const glowAlpha = .22 + .08 * Math.sin(t * 9);
			const engineGlow = ctx.createRadialGradient(x, y - lift, 1, x, y - lift, 22);
			if (engineGlow) {
				engineGlow.addColorStop(0, rgba("#ffcb75", glowAlpha));
				engineGlow.addColorStop(.5, rgba(theme.accent, glowAlpha * .45));
				engineGlow.addColorStop(1, rgba(theme.accent, 0));
				ctx.fillStyle = engineGlow;
				ctx.beginPath();
				ctx.arc(x, y - lift, 22, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.drawImage(ship, x - 25, 186 - lift, 50, 28);
		}
		const discovery = this.discoveryPoint();
		if (discovery) this.drawDiscoveryBeacon(ctx, discovery.x, discovery.y, t, theme.accent);
		const npcs = anchorNpcPositions(env.time).filter((person) => person.district === this.district);
		for (const npc of npcs) this.drawNpc(ctx, npc.id, npc.x, npc.y, t);
		this.drawPlayer(this.player.x, this.player.y, this.zoomMode === "street" ? 1.25 : 1.75);
		if (this.walkTargets.length) {
			const dest = this.walkTargets[this.walkTargets.length - 1];
			const pulse = .5 + .5 * Math.sin(t * 6);
			ctx.strokeStyle = rgba("#f0c878", .45 + pulse * .35);
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.ellipse(dest.x, dest.y, 4.5 + pulse * 3, 2.2 + pulse * 1.4, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.fillStyle = `rgba(7, 13, 22, ${moodyDepth * .72})`;
		ctx.fillRect(this.camera.x, this.camera.y, viewW, viewH);
		ctx.save();
		ctx.globalCompositeOperation = "lighter";
		const lamps = this.map.layers.find((layer) => layer.name === "Street lighting")?.objects ?? [];
		for (let i = 0; i < lamps.length; i++) {
			const item = lamps[i];
			const lx = item.x + item.width * .5;
			const ly = item.y + 1;
			if (lx + 52 < this.camera.x || lx - 52 > this.camera.x + viewW || ly + 52 < this.camera.y || ly - 52 > this.camera.y + viewH) continue;
			const flicker = .94 + .06 * Math.sin(t * 2.1 + i * 1.9);
			const radius = 38 + moodyDepth * 14;
			const cone = ctx.createRadialGradient(lx, ly, 1, lx, ly + 8, radius);
			if (cone) {
				cone.addColorStop(0, rgba("#ffd98f", .34 * flicker));
				cone.addColorStop(.42, rgba("#c89242", .16 * flicker));
				cone.addColorStop(1, "rgba(200, 146, 66, 0)");
				ctx.fillStyle = cone;
				ctx.beginPath();
				ctx.arc(lx, ly + 5, radius, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		const locations = this.map.layers.find((layer) => layer.name === "Story locations")?.objects ?? [];
		for (const place of locations) {
			if (!place.properties?.some((p) => p.name === "interior" && p.value)) continue;
			const dx = place.x + place.width / 2;
			const dy = place.y + place.height + 1;
			if (dx + 38 < this.camera.x || dx - 38 > this.camera.x + viewW || dy + 38 < this.camera.y || dy - 38 > this.camera.y + viewH) continue;
			const spill = ctx.createRadialGradient(dx, dy - 3, 1, dx, dy + 8, 28);
			if (spill) {
				spill.addColorStop(0, rgba("#ffca74", .28));
				spill.addColorStop(.55, rgba(theme.accent, .1));
				spill.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = spill;
				ctx.beginPath();
				ctx.arc(dx, dy + 4, 28, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.restore();
		for (let i = 0; i < this.chimneys.length; i++) {
			const ch = this.chimneys[i];
			if (ch.x + 36 < this.camera.x || ch.x - 36 > this.camera.x + viewW || ch.y + 36 < this.camera.y || ch.y - 48 > this.camera.y + viewH) continue;
			for (let p = 0; p < 3; p++) {
				const age = (t * .55 + p / 3 + i * .19) % 1;
				const px = ch.x + age * 14 + Math.sin(t * 1.4 + i + p) * 2.5;
				const py = ch.y - age * 26;
				const rad = ch.size * (.8 + age * 2.4);
				const alpha = (1 - age) * .17;
				const puff = ctx.createRadialGradient(px, py, .5, px, py, rad);
				if (puff) {
					puff.addColorStop(0, rgba("#d7dce2", alpha));
					puff.addColorStop(1, "rgba(215, 220, 226, 0)");
					ctx.fillStyle = puff;
					ctx.beginPath();
					ctx.arc(px, py, rad, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}
		for (let i = 0; i < this.chimneys.length; i++) {
			const ch = this.chimneys[i];
			if (ch.x + 36 < this.camera.x || ch.x - 36 > this.camera.x + viewW || ch.y + 36 < this.camera.y || ch.y - 48 > this.camera.y + viewH) continue;
			for (let p = 0; p < 3; p++) {
				const age = (t * .55 + p / 3 + i * .19) % 1;
				const px = ch.x + age * 14 + Math.sin(t * 1.4 + i + p) * 2.5;
				const py = ch.y - age * 26;
				const rad = ch.size * (.8 + age * 2.4);
				const alpha = (1 - age) * .17;
				const puff = ctx.createRadialGradient(px, py, .5, px, py, rad);
				if (puff) {
					puff.addColorStop(0, rgba("#d7dce2", alpha));
					puff.addColorStop(1, "rgba(215, 220, 226, 0)");
					ctx.fillStyle = puff;
					ctx.beginPath();
					ctx.arc(px, py, rad, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}
		this.drawAmbientEffects(ctx, theme.ambientKind, t, theme.accent);
		const rainCount = weather.rain ? 115 : this.district === "foundry" ? 0 : 42;
		if (rainCount > 0) {
			ctx.strokeStyle = weather.rain ? "rgba(170, 206, 224, 0.36)" : "rgba(165, 198, 218, 0.16)";
			ctx.lineWidth = .7;
			const phase = (this.ambientLast / 16 + env.time / 80) % 1e3;
			for (let i = 0; i < rainCount; i++) {
				const rx = this.camera.x + (i * 137 + phase * 3.2) % viewW;
				const ry = this.camera.y + (i * 83 + phase * 7.6) % viewH;
				ctx.beginPath();
				ctx.moveTo(rx, ry);
				ctx.lineTo(rx - 2.6, ry + 7.5);
				ctx.stroke();
				if (weather.rain && i % 5 === 0) {
					const rip = (phase * .25 + i) % 1 * 4;
					ctx.strokeStyle = `rgba(210, 232, 244, ${Math.max(0, .24 - rip * .055)})`;
					ctx.beginPath();
					ctx.ellipse(rx - 2.6, ry + 8, rip + .8, (rip + .8) * .34, 0, 0, Math.PI * 2);
					ctx.stroke();
					ctx.strokeStyle = "rgba(170, 206, 224, 0.36)";
				}
			}
		}
		const nearbyNpc = npcs.find((person) => Math.hypot(person.x - this.player.x, person.y - this.player.y) < 28);
		const nearbyPlace = locations.find((place) => place.properties?.some((p) => p.name === "interior" && p.value) && Math.hypot(this.player.x - place.x - place.width / 2, this.player.y - place.y - place.height - 8) < 34);
		const placeLabel = nearbyPlace ? String(nearbyPlace.properties?.find((p) => p.name === "label")?.value || nearbyPlace.name) : "";
		const prompt = nearbyNpc ? `Talk to ${ANCHOR_NPCS[nearbyNpc.id].name}` : discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 26 ? "Inspect marker" : nearbyPlace ? `Enter ${placeLabel.replace(/([a-z])([A-Z])/g, "$1 $2")}` : "";
		this.emitPrompt(prompt);
		if (prompt && this.zoomMode === "street") this.drawPrompt(prompt, this.player.x, this.player.y - 16, .72);
		ctx.restore();
		const vignette = ctx.createRadialGradient(this.canvas.width / 2, this.canvas.height / 2, this.canvas.height * .3, this.canvas.width / 2, this.canvas.height / 2, this.canvas.width * .62);
		if (vignette) {
			vignette.addColorStop(0, "rgba(0,0,0,0)");
			vignette.addColorStop(1, "rgba(4, 7, 13, 0.56)");
			ctx.fillStyle = vignette;
			ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
		}
	}
	drawHoverTraffic(ctx, t, moodyDepth) {
		const cars = this.cars;
		if (!cars.length) return;
		const { w: viewW, h: viewH } = this.getViewRect();
		for (let i = 0; i < cars.length; i++) {
			const car = cars[i];
			const span = car.axis === "h" ? 1372 : 1020;
			const raw = (t * car.speed + car.offset) % span;
			const along = car.dir > 0 ? raw - 110 : span - 110 - raw;
			const x = car.axis === "h" ? along : car.lanePos;
			const y = car.axis === "h" ? car.lanePos : along;
			if (x + 68 < this.camera.x || x - 68 > this.camera.x + viewW || y + 68 < this.camera.y || y - 68 > this.camera.y + viewH) continue;
			const vib = Math.sin(t * 26 + i * 3.1) * .25;
			const angle = car.axis === "h" ? car.dir > 0 ? 0 : Math.PI : car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
			const L = car.length, W = car.width, hL = L / 2, hW = W / 2;
			ctx.save();
			ctx.translate(x, y + vib);
			ctx.rotate(angle);
			const beamAlpha = .2 + moodyDepth * .28;
			const beam = ctx.createLinearGradient(hL, 0, hL + 46, 0);
			if (beam) {
				beam.addColorStop(0, rgba("#ffe29c", beamAlpha));
				beam.addColorStop(.55, rgba("#e6b663", beamAlpha * .35));
				beam.addColorStop(1, "rgba(230, 182, 99, 0)");
				ctx.fillStyle = beam;
				ctx.beginPath();
				ctx.moveTo(hL - 1, -hW * .72);
				ctx.lineTo(hL + 46, -hW * 1.9);
				ctx.lineTo(hL + 46, hW * 1.9);
				ctx.lineTo(hL - 1, hW * .72);
				ctx.closePath();
				ctx.fill();
			}
			const tail = ctx.createRadialGradient(-hL - 3, 0, .5, -hL - 5, 0, 11);
			if (tail) {
				tail.addColorStop(0, "rgba(255, 78, 56, 0.42)");
				tail.addColorStop(1, "rgba(255, 78, 56, 0)");
				ctx.fillStyle = tail;
				ctx.beginPath();
				ctx.arc(-hL - 5, 0, 11, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.fillStyle = "rgba(3, 6, 12, 0.62)";
			ctx.fillRect(-hL - 1, -hW + 1.4, L + 2.5, W + .6);
			ctx.fillStyle = "#0e1318";
			ctx.fillRect(-hL + 2.5, -hW - 1.2, 5.5, 2.2);
			ctx.fillRect(-hL + 2.5, hW - 1, 5.5, 2.2);
			ctx.fillRect(hL - 8, -hW - 1.2, 5.5, 2.2);
			ctx.fillRect(hL - 8, hW - 1, 5.5, 2.2);
			ctx.fillStyle = car.trim;
			ctx.fillRect(hL - 8.5, -hW - .6, 6.5, 1.1);
			ctx.fillRect(hL - 8.5, hW - .5, 6.5, 1.1);
			ctx.fillStyle = "#0c1118";
			ctx.fillRect(-hL - .6, -hW - .4, L + 1.2, W + .8);
			ctx.fillStyle = car.color;
			ctx.fillRect(-hL, -hW + .2, L, W - .4);
			ctx.fillStyle = "rgba(255, 240, 210, 0.16)";
			ctx.fillRect(-hL + 1, -hW + .8, L - 2, 1.6);
			ctx.fillStyle = car.trim;
			ctx.fillRect(hL - 1.8, -hW + .8, 1.8, W - 1.6);
			ctx.fillRect(-hL, -hW + 1.2, 1.1, W - 2.4);
			if (car.kind === "omnibus") {
				ctx.fillStyle = "#e6d4b2";
				ctx.fillRect(-hL + 1.5, -hW + 1.3, L - 3, W - 2.6);
				ctx.fillStyle = "#402622";
				ctx.fillRect(-hL + 2.5, -hW + 2.2, L - 5, W - 4.4);
				ctx.fillStyle = "#ffd98e";
				for (let wx = -hL + 3.5; wx < hL - 5; wx += 4.5) {
					ctx.fillRect(wx, -hW + .4, 3, 1.1);
					ctx.fillRect(wx, hW - 1.5, 3, 1.1);
				}
				ctx.fillStyle = car.trim;
				ctx.fillRect(-hL + 3, -.6, L - 8, 1.2);
			} else if (car.kind === "truck") {
				ctx.fillStyle = "#2d353b";
				ctx.fillRect(-hL + 1, -hW + 1.2, L * .62, W - 2.4);
				ctx.fillStyle = "#5c4d3b";
				ctx.fillRect(-hL + 2, -hW + 1.8, L * .56, W - 3.6);
				ctx.fillStyle = "rgba(0,0,0,0.28)";
				ctx.fillRect(-hL + 6, -hW + 1.8, 1.5, W - 3.6);
				ctx.fillRect(-hL + 13, -hW + 1.8, 1.5, W - 3.6);
				ctx.fillStyle = car.cabColor;
				ctx.fillRect(hL - 10, -hW + 1.4, 6, W - 2.8);
				ctx.fillStyle = "#8ad4e2";
				ctx.fillRect(hL - 5.2, -hW + 1.9, 1.6, W - 3.8);
			} else if (car.kind === "van") {
				ctx.fillStyle = shadeColor(car.color, .14);
				ctx.fillRect(-hL + 1, -hW + 1.1, L - 8, W - 2.2);
				ctx.fillStyle = car.trim;
				ctx.fillRect(-hL + 1, -.5, L - 8, 1);
				ctx.fillStyle = car.cabColor;
				ctx.fillRect(hL - 7.5, -hW + 1.5, 4.5, W - 3);
				ctx.fillStyle = "#92d8e4";
				ctx.fillRect(hL - 4, -hW + 1.9, 1.4, W - 3.8);
			} else if (car.kind === "roadster") {
				ctx.fillStyle = "#b97846";
				ctx.fillRect(hL - 9.5, -hW + 2.1, 6, W - 4.2);
				ctx.fillStyle = "#ffbf64";
				ctx.fillRect(hL - 8.5, -hW + 2.8, 4, 1.1);
				ctx.fillRect(hL - 8.5, hW - 3.9, 4, 1.1);
				ctx.fillStyle = car.cabColor;
				ctx.fillRect(-hL + 4, -hW + 1.8, 7.5, W - 3.6);
				ctx.fillStyle = "#8bd9e8";
				ctx.fillRect(-hL + 9.5, -hW + 2.2, 1.7, W - 4.4);
			} else {
				ctx.fillStyle = car.cabColor;
				ctx.fillRect(-hL + 5, -hW + 1.7, 9.5, W - 3.4);
				ctx.fillStyle = "#8ad4e4";
				ctx.fillRect(-hL + 12.6, -hW + 2.1, 1.8, W - 4.2);
				ctx.fillStyle = car.trim;
				ctx.fillRect(-hL + 14.5, -.5, 6, 1);
			}
			ctx.fillStyle = "#fff5cf";
			ctx.fillRect(hL - .8, -hW + 1.2, 1.6, 2.2);
			ctx.fillRect(hL - .8, hW - 3.4, 1.6, 2.2);
			ctx.fillStyle = "#ff523d";
			ctx.fillRect(-hL - .7, -hW + 1.2, 1.2, 2);
			ctx.fillRect(-hL - .7, hW - 3.2, 1.2, 2);
			for (let p = 0; p < 3; p++) {
				const age = (t * 2.2 + p / 3 + i * .27) % 1;
				ctx.fillStyle = `rgba(220, 228, 236, ${(1 - age) * .26})`;
				ctx.beginPath();
				ctx.arc(-hL - 2 - age * 14, -hW * .5 + Math.sin(t * 5 + p) * 1.6, 1.6 + age * 3.4, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.restore();
		}
	}
	drawAmbientEffects(ctx, kind, t, accent) {
		ctx.save();
		if (kind === "pollen" || kind === "dust") {
			const color = kind === "pollen" ? "#b7e6b2" : "#d8c2a0";
			for (let i = 0; i < 28; i++) {
				const x = (i * 97 + t * (kind === "pollen" ? 9 : 14) + Math.sin(t * .8 + i) * 14) % WORLD_W$1;
				const y = (i * 61 + Math.cos(t * .65 + i * 1.3) * 18 + WORLD_H$1) % WORLD_H$1;
				ctx.fillStyle = rgba(color, .24 + .16 * Math.sin(t * 1.7 + i));
				ctx.fillRect(x, y, 1.8, 1.8);
			}
		} else if (kind === "sparks") for (let i = 0; i < 26; i++) {
			const x = (i * 113 + t * 24 + Math.sin(t * 2 + i) * 9) % WORLD_W$1;
			const y = WORLD_H$1 - (i * 73 + t * 38) % WORLD_H$1;
			const a = .4 + .35 * Math.sin(t * 6 + i * 2.1);
			ctx.fillStyle = rgba(i % 2 === 0 ? "#ffab54" : "#ffe3a8", a);
			ctx.fillRect(x, y, 2, 2);
		}
		else if (kind === "lanterns") for (let i = 0; i < 20; i++) {
			const x = (i * 149 + Math.sin(t * .5 + i) * 16 + WORLD_W$1) % WORLD_W$1;
			const y = (i * 89 + Math.cos(t * .4 + i) * 12 + WORLD_H$1) % WORLD_H$1;
			ctx.fillStyle = rgba("#ffd280", .22 + .12 * Math.sin(t * 1.4 + i));
			ctx.beginPath();
			ctx.arc(x, y, 4.2, 0, Math.PI * 2);
			ctx.fill();
		}
		else if (kind === "steam" || kind === "mist") {
			const color = kind === "steam" ? "#c8dae6" : accent;
			for (let i = 0; i < 12; i++) {
				const x = (i * 167 + t * 11) % 1260 - 54;
				const y = 90 + i * 77 % 640;
				const grad = ctx.createRadialGradient(x, y, 4, x, y, 56);
				if (grad) {
					grad.addColorStop(0, rgba(color, kind === "steam" ? .075 : .055));
					grad.addColorStop(1, rgba(color, 0));
					ctx.fillStyle = grad;
					ctx.beginPath();
					ctx.arc(x, y, 56, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}
		ctx.restore();
	}
	drawDiscoveryBeacon(ctx, x, y, t, accent) {
		const pulse = .5 + .5 * Math.sin(t * 3.6);
		ctx.fillStyle = "rgba(4, 8, 14, 0.54)";
		ctx.beginPath();
		ctx.ellipse(x + 1, y + 4.5, 8.5, 3.2, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = rgba(accent, .42 + pulse * .4);
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.ellipse(x, y + 3, 7 + pulse * 5, 2.8 + pulse * 2, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = "#14202b";
		ctx.fillRect(x - 6, y - 4, 12, 8);
		ctx.fillStyle = "#496370";
		ctx.fillRect(x - 5, y - 3, 10, 6);
		ctx.fillStyle = "#1d2d39";
		ctx.fillRect(x - 2.5, y - 10, 5, 9);
		ctx.fillStyle = "#c8a05e";
		ctx.fillRect(x - 1.5, y - 9, 3, 7);
		const glow = ctx.createRadialGradient(x, y - 11, .5, x, y - 11, 9 + pulse * 4);
		if (glow) {
			glow.addColorStop(0, rgba("#fff0b5", .92));
			glow.addColorStop(.45, rgba(accent, .42));
			glow.addColorStop(1, rgba(accent, 0));
			ctx.fillStyle = glow;
			ctx.beginPath();
			ctx.arc(x, y - 11, 9 + pulse * 4, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = "#fff5cf";
		ctx.fillRect(x - 1.5, y - 12, 3, 3);
	}
	drawNpc(ctx, id, x, y, t) {
		const jacket = id === "elenar" ? "#4a5763" : id === "kael" ? "#4b5a42" : "#4a6856";
		const accent = id === "elenar" ? "#e2a35c" : id === "kael" ? "#d4b26a" : "#85c490";
		const hair = id === "elenar" ? "#8c8a88" : id === "kael" ? "#3d3328" : "#4a3d2e";
		const bob = Math.sin(t * 2.1 + x * .1) * .5;
		const sc = this.zoomMode === "street" ? 1.15 : 1.5;
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(sc, sc);
		ctx.fillStyle = "rgba(4, 8, 14, 0.58)";
		ctx.beginPath();
		ctx.ellipse(.5, 5.5, 6.2, 2.4, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#141c24";
		ctx.fillRect(-3.6, .8, 7.2, 4.6);
		ctx.fillStyle = "#2d3a46";
		ctx.fillRect(-2.7, 1.4, 2, 3.4);
		ctx.fillRect(.7, 1.4, 2, 3.4);
		ctx.fillStyle = "#0f161f";
		ctx.fillRect(-4.8, -5.2 + bob, 9.6, 7.4);
		ctx.fillStyle = jacket;
		ctx.fillRect(-3.8, -4.3 + bob, 7.6, 5.6);
		ctx.fillStyle = accent;
		ctx.fillRect(-3.4, -4.3 + bob, 6.8, 1.6);
		ctx.fillStyle = shadeColor(jacket, -.35);
		ctx.fillRect(-.8, -2.2 + bob, 1.6, 3.4);
		ctx.fillStyle = "#0f161f";
		ctx.fillRect(-3.3, -9.5 + bob, 6.6, 5.1);
		ctx.fillStyle = "#d3ad8c";
		ctx.fillRect(-2.4, -8.3 + bob, 4.8, 3.2);
		ctx.fillStyle = hair;
		ctx.fillRect(-2.7, -9.9 + bob, 5.4, 2.2);
		if (id === "kael") {
			ctx.fillStyle = "#d4b26a";
			ctx.fillRect(-2.2, -7.8 + bob, 2, 1.4);
			ctx.fillRect(.3, -7.8 + bob, 2, 1.4);
			ctx.fillStyle = "#9be2e8";
			ctx.fillRect(-1.7, -7.4 + bob, 1, .7);
			ctx.fillRect(.8, -7.4 + bob, 1, .7);
		}
		ctx.restore();
		const name = ANCHOR_NPCS[id].name;
		const fsize = this.zoomMode === "street" ? 6.5 : 8.5;
		ctx.font = `600 ${fsize}px "Chakra Petch", sans-serif`;
		ctx.textAlign = "center";
		const w = ctx.measureText(name).width + 7;
		const h = fsize + 3;
		const ny = y - (this.zoomMode === "street" ? 20 : 24) + bob;
		ctx.fillStyle = "rgba(7, 12, 20, 0.86)";
		ctx.fillRect(x - w / 2, ny, w, h);
		ctx.strokeStyle = rgba(accent, .72);
		ctx.lineWidth = .7;
		ctx.strokeRect(x - w / 2 + .35, ny + .35, w - .7, h - .7);
		ctx.fillStyle = "#f2e4c8";
		ctx.fillText(name, x, ny + fsize + .8);
	}
	drawDistrictBackground() {
		const ctx = this.context;
		const theme = DISTRICT_THEMES[this.district];
		ctx.imageSmoothingEnabled = false;
		ctx.clearRect(0, 0, WORLD_W$1, WORLD_H$1);
		ctx.fillStyle = "#0d141b";
		ctx.fillRect(0, 0, WORLD_W$1, WORLD_H$1);
		if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) return;
		for (const layer of this.map.layers.filter((item) => item.type === "tilelayer")) for (let i = 0; i < (layer.data?.length ?? 0); i++) {
			const gid = (layer.data?.[i] ?? 0) - 1;
			if (gid < 0) continue;
			ctx.drawImage(this.atlas, gid % 37 * 16, Math.floor(gid / 37) * 16, 16, 16, i % 72 * 16, Math.floor(i / 72) * 16, 16, 16);
		}
		ctx.fillStyle = "rgba(10, 16, 24, 0.44)";
		ctx.fillRect(0, 0, WORLD_W$1, WORLD_H$1);
		ctx.fillStyle = theme.atmosphereTint;
		ctx.fillRect(0, 0, WORLD_W$1, WORLD_H$1);
		ctx.strokeStyle = "rgba(8, 12, 18, 0.24)";
		ctx.lineWidth = .7;
		for (let y = 0; y < WORLD_H$1; y += 16) {
			ctx.beginPath();
			ctx.moveTo(0, y + .5);
			ctx.lineTo(WORLD_W$1, y + .5);
			ctx.stroke();
		}
		for (let x = 0; x < WORLD_W$1; x += 16) {
			ctx.beginPath();
			ctx.moveTo(x + .5, 0);
			ctx.lineTo(x + .5, WORLD_H$1);
			ctx.stroke();
		}
		this.drawRoadNetwork(ctx);
		this.drawStreetWear(ctx);
		for (let i = 0; i < 680; i++) {
			const gx = (i * 197 + 13) % WORLD_W$1;
			const gy = (i * 113 + 7) % WORLD_H$1;
			ctx.fillStyle = i % 3 === 0 ? "rgba(10, 12, 15, 0.28)" : i % 5 === 0 ? "rgba(148, 122, 92, 0.14)" : "rgba(205, 214, 222, 0.06)";
			ctx.fillRect(gx, gy, i % 3 + 1, 1);
		}
		if (this.district === "center") {
			ctx.save();
			ctx.fillStyle = "rgba(16, 22, 28, 0.6)";
			ctx.fillRect(862, 180, 134, 64);
			ctx.strokeStyle = "rgba(208, 166, 94, 0.55)";
			ctx.lineWidth = 1.6;
			ctx.strokeRect(865, 183, 128, 58);
			ctx.setLineDash([6, 4]);
			ctx.strokeStyle = "rgba(100, 220, 206, 0.34)";
			ctx.strokeRect(872, 189, 114, 46);
			ctx.setLineDash([]);
			ctx.fillStyle = "#d6b478";
			ctx.font = "bold 8px monospace";
			ctx.textAlign = "center";
			ctx.fillText("PAD 04 · SKIFF BAY", 929, 232);
			ctx.restore();
		}
		this.drawFacades();
		this.drawStreetProps(ctx);
		this.drawPowerLines(ctx);
		const plants = this.map.layers.find((layer) => layer.name === "Native growth")?.objects ?? [];
		for (const plant of plants) {
			const species = plant.properties?.find((property) => property.name === "species")?.value;
			const sprite = this.sprites.get(plant.width > 16 ? "matureCanopy" : String(species));
			if (sprite?.complete && sprite.naturalWidth) {
				ctx.fillStyle = "rgba(4, 9, 16, 0.44)";
				ctx.beginPath();
				ctx.ellipse(plant.x + plant.width * .55, plant.y + plant.height - 2, plant.width * .44, Math.max(3, plant.height * .16), 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.drawImage(sprite, plant.x, plant.y, plant.width, plant.height);
			}
		}
		const lamps = this.map.layers.find((layer) => layer.name === "Street lighting")?.objects ?? [];
		const lamp = this.sprites.get("streetLamp");
		if (lamp?.complete && lamp.naturalWidth) for (const item of lamps) ctx.drawImage(lamp, item.x, item.y - 8, item.width, item.height + 8);
		const horizon = ctx.createRadialGradient(140, 60, 20, 180, 120, 720);
		if (horizon) {
			horizon.addColorStop(0, theme.horizonGlow);
			horizon.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = horizon;
			ctx.fillRect(0, 0, WORLD_W$1, WORLD_H$1);
		}
	}
	drawRoadNetwork(ctx) {
		const hRoads = this.roads.filter((r) => r.axis === "h");
		const vRoads = this.roads.filter((r) => r.axis === "v");
		for (const r of this.roads) if (r.axis === "h") {
			const h = r.end - r.start;
			ctx.fillStyle = "#4a4640";
			ctx.fillRect(0, r.start - 3.5, WORLD_W$1, 3.5);
			ctx.fillRect(0, r.end, WORLD_W$1, 3.5);
			ctx.fillStyle = "#201e1c";
			ctx.fillRect(0, r.start - .8, WORLD_W$1, 1);
			ctx.fillRect(0, r.end - .4, WORLD_W$1, 1.2);
			ctx.fillStyle = "#1c2128";
			ctx.fillRect(0, r.start, WORLD_W$1, h);
			ctx.fillStyle = "rgba(8, 10, 14, 0.34)";
			ctx.fillRect(0, r.start + 9, WORLD_W$1, 5);
			ctx.fillRect(0, r.start + 19, WORLD_W$1, 5);
			ctx.fillRect(0, r.end - 24, WORLD_W$1, 5);
			ctx.fillRect(0, r.end - 14, WORLD_W$1, 5);
			ctx.fillStyle = "rgba(34, 24, 14, 0.42)";
			ctx.fillRect(0, r.start, WORLD_W$1, 5);
			ctx.fillRect(0, r.end - 5, WORLD_W$1, 5);
			ctx.fillStyle = "rgba(42, 34, 24, 0.45)";
			for (let tx = 4; tx < WORLD_W$1; tx += 12) ctx.fillRect(tx, r.center - 6, 2.5, 12);
			ctx.fillStyle = "#6c5a3f";
			ctx.fillRect(0, r.center - 4, WORLD_W$1, 1.2);
			ctx.fillRect(0, r.center + 2.8, WORLD_W$1, 1.2);
			ctx.fillStyle = "rgba(218, 194, 148, 0.28)";
			ctx.fillRect(0, r.center - 4, WORLD_W$1, .5);
			ctx.fillRect(0, r.center + 2.8, WORLD_W$1, .5);
			ctx.fillStyle = "rgba(196, 158, 92, 0.34)";
			for (let lx = 6; lx < WORLD_W$1; lx += 24) {
				ctx.fillRect(lx, r.center - 8, 10, 1.2);
				ctx.fillRect(lx, r.center + 6.8, 10, 1.2);
			}
		} else {
			const w = r.end - r.start;
			ctx.fillStyle = "#4a4640";
			ctx.fillRect(r.start - 3.5, 0, 3.5, WORLD_H$1);
			ctx.fillRect(r.end, 0, 3.5, WORLD_H$1);
			ctx.fillStyle = "#1c2128";
			ctx.fillRect(r.start, 0, w, WORLD_H$1);
			ctx.fillStyle = "rgba(8, 10, 14, 0.34)";
			ctx.fillRect(r.start + 9, 0, 5, WORLD_H$1);
			ctx.fillRect(r.start + 19, 0, 5, WORLD_H$1);
			ctx.fillRect(r.end - 24, 0, 5, WORLD_H$1);
			ctx.fillRect(r.end - 14, 0, 5, WORLD_H$1);
			ctx.fillStyle = "rgba(34, 24, 14, 0.42)";
			ctx.fillRect(r.start, 0, 5, WORLD_H$1);
			ctx.fillRect(r.end - 5, 0, 5, WORLD_H$1);
			ctx.fillStyle = "rgba(42, 34, 24, 0.45)";
			for (let ty = 4; ty < WORLD_H$1; ty += 12) ctx.fillRect(r.center - 6, ty, 12, 2.5);
			ctx.fillStyle = "#6c5a3f";
			ctx.fillRect(r.center - 4, 0, 1.2, WORLD_H$1);
			ctx.fillRect(r.center + 2.8, 0, 1.2, WORLD_H$1);
			ctx.fillStyle = "rgba(196, 158, 92, 0.32)";
			for (let ly = 6; ly < WORLD_H$1; ly += 24) {
				ctx.fillRect(r.center - 8, ly, 1.2, 10);
				ctx.fillRect(r.center + 6.8, ly, 1.2, 10);
			}
		}
		for (const h of hRoads) for (const v of vRoads) {
			ctx.fillStyle = "#1f252d";
			ctx.fillRect(v.start, h.start, v.end - v.start, h.end - h.start);
			ctx.fillStyle = "rgba(196, 186, 162, 0.24)";
			for (let s = h.start + 6; s < h.end - 6; s += 8) {
				ctx.fillRect(v.start - 11, s, 8, 3.8);
				ctx.fillRect(v.end + 3, s, 8, 3.8);
			}
			for (let s = v.start + 6; s < v.end - 6; s += 8) {
				ctx.fillRect(s, h.start - 11, 3.8, 8);
				ctx.fillRect(s, h.end + 3, 3.8, 8);
			}
			ctx.fillStyle = "#2d2822";
			ctx.beginPath();
			ctx.arc(v.center, h.center, 5.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#755c3c";
			ctx.lineWidth = .9;
			ctx.beginPath();
			ctx.arc(v.center, h.center, 4.4, 0, Math.PI * 2);
			ctx.stroke();
		}
	}
	drawStreetWear(ctx) {
		for (const st of this.stains) {
			ctx.save();
			ctx.translate(st.x, st.y);
			ctx.rotate(st.rot);
			if (st.kind === "patch") {
				ctx.fillStyle = "rgba(14, 17, 22, 0.56)";
				ctx.fillRect(-st.rx / 2, -st.ry / 2, st.rx, st.ry);
				ctx.strokeStyle = "rgba(8, 10, 14, 0.65)";
				ctx.lineWidth = .8;
				ctx.strokeRect(-st.rx / 2, -st.ry / 2, st.rx, st.ry);
			} else if (st.kind === "oil") {
				ctx.fillStyle = "rgba(8, 10, 14, 0.48)";
				ctx.beginPath();
				ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "rgba(54, 118, 124, 0.14)";
				ctx.beginPath();
				ctx.ellipse(1, -.5, st.rx * .6, st.ry * .5, .2, 0, Math.PI * 2);
				ctx.fill();
			} else if (st.kind === "dirt") {
				ctx.fillStyle = "rgba(72, 52, 34, 0.34)";
				ctx.beginPath();
				ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
				ctx.fill();
			} else if (st.kind === "rust") {
				ctx.fillStyle = "rgba(98, 48, 28, 0.26)";
				ctx.beginPath();
				ctx.ellipse(0, 0, st.rx * .8, st.ry * .75, 0, 0, Math.PI * 2);
				ctx.fill();
			} else {
				ctx.fillStyle = "rgba(12, 14, 18, 0.32)";
				ctx.beginPath();
				ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.restore();
		}
		ctx.save();
		ctx.lineCap = "round";
		ctx.lineJoin = "round";
		for (const cr of this.cracks) {
			ctx.strokeStyle = cr.onRoad ? "rgba(130, 140, 150, 0.13)" : "rgba(170, 162, 148, 0.11)";
			ctx.lineWidth = cr.width + .6;
			ctx.beginPath();
			ctx.moveTo(cr.pts[0][0] + .5, cr.pts[0][1] + .6);
			for (let i = 1; i < cr.pts.length; i++) ctx.lineTo(cr.pts[i][0] + .5, cr.pts[i][1] + .6);
			ctx.stroke();
			ctx.strokeStyle = cr.onRoad ? "rgba(5, 7, 10, 0.72)" : "rgba(8, 9, 12, 0.58)";
			ctx.lineWidth = cr.width;
			ctx.beginPath();
			ctx.moveTo(cr.pts[0][0], cr.pts[0][1]);
			for (let i = 1; i < cr.pts.length; i++) ctx.lineTo(cr.pts[i][0], cr.pts[i][1]);
			if (cr.branch) {
				ctx.moveTo(cr.branch[0][0], cr.branch[0][1]);
				ctx.lineTo(cr.branch[1][0], cr.branch[1][1]);
			}
			ctx.stroke();
		}
		ctx.restore();
	}
	drawStreetProps(ctx) {
		for (const p of this.props) {
			ctx.fillStyle = "rgba(4, 7, 12, 0.52)";
			ctx.beginPath();
			ctx.ellipse(p.x + 1, p.y + 3, 5.2, 2.2, 0, 0, Math.PI * 2);
			ctx.fill();
			if (p.kind === "hydrant") {
				ctx.fillStyle = "#5c2620";
				ctx.fillRect(p.x - 2.2, p.y - 4.5, 4.4, 7);
				ctx.fillStyle = "#8b3a2e";
				ctx.fillRect(p.x - 1.6, p.y - 4, 3.2, 6);
				ctx.fillStyle = "#c89b52";
				ctx.fillRect(p.x - 2.6, p.y - 2.8, 5.2, 1.4);
				ctx.fillRect(p.x - 1.8, p.y - 5.2, 3.6, 1.2);
			} else if (p.kind === "crates") {
				ctx.fillStyle = "#181410";
				ctx.fillRect(p.x - 5.5, p.y - 4.5, 11, 8);
				ctx.fillStyle = "#6c4d30";
				ctx.fillRect(p.x - 4.8, p.y - 3.8, 9.6, 6.6);
				ctx.fillStyle = "#47311d";
				ctx.fillRect(p.x - 4.8, p.y - .8, 9.6, .8);
				ctx.fillRect(p.x - .5, p.y - 3.8, .9, 6.6);
				ctx.fillStyle = "#997447";
				ctx.fillRect(p.x - 4.8, p.y - 3.8, 9.6, 1.2);
			} else if (p.kind === "barrels") {
				ctx.fillStyle = "#161b20";
				ctx.fillRect(p.x - 4.8, p.y - 4, 4.5, 6.8);
				ctx.fillStyle = "#384b54";
				ctx.fillRect(p.x - 4.2, p.y - 3.5, 3.3, 5.8);
				ctx.fillStyle = "#b48249";
				ctx.fillRect(p.x - 4.3, p.y - 1.5, 3.5, .9);
				ctx.fillStyle = "#161b20";
				ctx.fillRect(p.x + .5, p.y - 2.5, 4.5, 6.5);
				ctx.fillStyle = "#6e3a2e";
				ctx.fillRect(p.x + 1.1, p.y - 2, 3.3, 5.5);
				ctx.fillStyle = "#c89b52";
				ctx.fillRect(p.x + 1, p.y + .2, 3.5, .9);
			} else if (p.kind === "bollard") {
				ctx.fillStyle = "#121820";
				ctx.fillRect(p.x - 1.8, p.y - 4.8, 3.6, 7.6);
				ctx.fillStyle = "#3d4c58";
				ctx.fillRect(p.x - 1.2, p.y - 4.2, 2.4, 6.4);
				ctx.fillStyle = "#d4a65a";
				ctx.fillRect(p.x - 1.3, p.y - 4.2, 2.6, 1.4);
			} else if (p.kind === "junction") {
				ctx.fillStyle = "#141c24";
				ctx.fillRect(p.x - 4, p.y - 6.5, 8, 9.5);
				ctx.fillStyle = "#404e59";
				ctx.fillRect(p.x - 3.3, p.y - 5.8, 6.6, 8.1);
				ctx.fillStyle = "#c6934c";
				ctx.fillRect(p.x - 2.2, p.y - 4.2, 4.4, 1.1);
				ctx.fillStyle = "#64f4df";
				ctx.fillRect(p.x - 1.2, p.y - 1.5, 1.4, 1.4);
			} else {
				ctx.fillStyle = "#5c4128";
				ctx.fillRect(p.x - 5.5, p.y - 2.5, 11, 5.5);
				ctx.fillStyle = "#b4824b";
				ctx.fillRect(p.x - 5.8, p.y - 3.1, 11.6, 1.2);
				ctx.fillStyle = "#2d573c";
				ctx.fillRect(p.x - 4.5, p.y - 5.6, 9, 3.2);
				ctx.fillStyle = "#4b8255";
				ctx.fillRect(p.x - 3.2, p.y - 6.6, 6.4, 2.2);
			}
		}
	}
	drawPowerLines(ctx) {
		const buildings = (this.map?.layers.find((layer) => layer.name === "Story locations")?.objects ?? []).filter((p) => p.width >= 32 && p.height >= 32);
		if (buildings.length < 2) return;
		ctx.save();
		ctx.strokeStyle = "rgba(12, 18, 24, 0.52)";
		ctx.lineWidth = .8;
		for (let i = 0; i < buildings.length - 1 && i < 18; i++) {
			const a = buildings[i];
			const b = buildings[i + 1];
			const dist = Math.hypot(a.x - b.x, a.y - b.y);
			if (dist < 48 || dist > 180) continue;
			const x1 = a.x + a.width * .8, y1 = a.y + 8;
			const x2 = b.x + b.width * .2, y2 = b.y + 8;
			ctx.beginPath();
			ctx.moveTo(x1, y1);
			ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 12, x2, y2);
			ctx.stroke();
		}
		ctx.restore();
	}
	drawRoom() {
		const ctx = this.context;
		ctx.imageSmoothingEnabled = false;
		ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
		const image = this.sprites.get(this.building?.art ?? (this.workshop ? "workshop" : "home"));
		if (image?.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
		else {
			const sx = this.canvas.width / 240, sy = this.canvas.height / 160;
			ctx.fillStyle = "#18212b";
			ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
			ctx.fillStyle = "#2d3a42";
			ctx.fillRect(8 * sx, 16 * sy, 224 * sx, 136 * sy);
		}
		const scale = this.canvas.width / 240;
		const roomWash = ctx.createRadialGradient(this.canvas.width * .45, this.canvas.height * .28, 30, this.canvas.width * .5, this.canvas.height * .5, this.canvas.width * .72);
		if (roomWash) {
			roomWash.addColorStop(0, "rgba(255, 212, 138, 0.14)");
			roomWash.addColorStop(.65, "rgba(12, 20, 32, 0.08)");
			roomWash.addColorStop(1, "rgba(4, 8, 14, 0.46)");
			ctx.fillStyle = roomWash;
			ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
		}
		if (this.inHome) {
			const decor = this.environment().decor;
			if (decor !== "standard") {
				ctx.fillStyle = decor === "amber" ? "rgba(218, 162, 82, 0.16)" : "rgba(66, 207, 182, 0.14)";
				ctx.fillRect(8 * scale, 17 * scale, 224 * scale, 130 * scale);
			}
			const furniture = this.environment().furniture;
			ctx.save();
			ctx.scale(scale, scale);
			if (furniture === "plant") {
				ctx.fillStyle = "rgba(10, 18, 26, 0.35)";
				ctx.beginPath();
				ctx.ellipse(166.5, 122.5, 8.5, 3, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "#19242d";
				ctx.fillRect(159, 111, 13, 12);
				ctx.fillStyle = "#b47e54";
				ctx.fillRect(160, 112, 11, 10);
				ctx.fillStyle = "#d39e72";
				ctx.fillRect(159, 111, 13, 2.5);
				ctx.fillStyle = "#255c43";
				ctx.fillRect(162, 100, 7, 12);
				ctx.fillRect(156, 104, 8, 7);
				ctx.fillRect(167, 102, 8, 7);
				ctx.fillStyle = "#539c6f";
				ctx.fillRect(158, 102, 6, 5);
				ctx.fillRect(166, 100, 6, 5);
				ctx.fillStyle = "#97db8c";
				ctx.fillRect(160, 102, 3, 2);
				ctx.fillRect(167, 99, 3, 3);
			} else if (furniture === "lamp") {
				const pool = ctx.createRadialGradient(163, 110, 2, 163, 110, 32);
				if (pool) {
					pool.addColorStop(0, "rgba(255, 224, 138, 0.48)");
					pool.addColorStop(.55, "rgba(224, 175, 92, 0.2)");
					pool.addColorStop(1, "rgba(224, 175, 92, 0)");
					ctx.fillStyle = pool;
					ctx.beginPath();
					ctx.arc(163, 110, 32, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.fillStyle = "rgba(10, 18, 26, 0.35)";
				ctx.beginPath();
				ctx.ellipse(163.5, 122, 8, 2.5, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "#19242d";
				ctx.fillRect(161.5, 102, 3.5, 18);
				ctx.fillRect(157, 119, 13, 3);
				ctx.fillStyle = "#d6aa62";
				ctx.fillRect(156, 98, 14, 7);
				ctx.fillStyle = "#fff2b8";
				ctx.fillRect(158, 103.5, 10, 2.5);
			} else if (furniture === "rug") {
				ctx.fillStyle = "rgba(8, 14, 22, 0.35)";
				ctx.fillRect(145, 107, 40, 23);
				ctx.fillStyle = "#254a4d";
				ctx.fillRect(146, 106, 38, 22);
				ctx.fillStyle = "#417e80";
				ctx.fillRect(148, 108, 34, 18);
				ctx.fillStyle = "#d6aa62";
				ctx.fillRect(150, 110, 30, 1.5);
				ctx.fillRect(150, 122.5, 30, 1.5);
				ctx.fillStyle = "#7cd0c4";
				ctx.fillRect(156, 114, 18, 6);
				ctx.fillStyle = "#254a4d";
				ctx.fillRect(160, 116, 10, 2);
			}
			ctx.restore();
		}
		this.drawPlayer(this.player.x * scale, this.player.y * scale, scale);
		const roomPrompt = this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 24 ? "Inspect assembly bench" : this.inHome && Math.hypot(this.player.x - 201, this.player.y - 71) < 22 ? "Open home terminal" : "";
		this.emitPrompt(roomPrompt);
		if (roomPrompt) this.drawPrompt(roomPrompt, this.player.x * scale, this.player.y * scale - 15 * scale, scale * .85);
	}
	drawPrompt(text, x, y, scale) {
		const ctx = this.context;
		const fsize = Math.max(5.5, 8.5 * scale);
		ctx.font = `600 ${fsize}px "Chakra Petch", sans-serif`;
		ctx.textAlign = "center";
		const width = ctx.measureText(text).width + 10 * scale;
		const height = fsize + 6 * scale;
		const left = x - width / 2;
		const top = y - height;
		ctx.fillStyle = "rgba(7, 12, 20, 0.9)";
		ctx.fillRect(left, top, width, height);
		ctx.strokeStyle = "rgba(200, 160, 94, 0.8)";
		ctx.lineWidth = Math.max(.6, scale * .65);
		ctx.strokeRect(left, top, width, height);
		ctx.fillStyle = "#f5dfb0";
		ctx.fillText(text, left + width / 2, top + height - 3.6 * scale);
	}
	pickBuildingStyle(interior, hash) {
		const styles = [
			"mansard",
			"deco",
			"gable",
			"vault",
			"turret",
			"awning"
		];
		if (interior === "hangar") return "vault";
		if (interior === "workshop" || interior === "industrial") return hash % 2 === 0 ? "gable" : "turret";
		if (interior === "market" || interior === "shop" || interior === "restaurant") return hash % 3 === 0 ? "mansard" : "awning";
		if (interior === "home" || interior === "homePort" || interior === "homeMarket") return [
			"mansard",
			"deco",
			"awning",
			"turret"
		][Math.abs(hash) % 4];
		return styles[Math.abs(hash) % styles.length];
	}
	drawFacades() {
		const ctx = this.context;
		this.chimneys = [];
		const locations = this.map?.layers.find((layer) => layer.name === "Story locations")?.objects ?? [];
		for (let idx = 0; idx < locations.length; idx++) {
			const place = locations[idx];
			const floors = Number(place.properties?.find((property) => property.name === "floors")?.value ?? 0);
			if (floors <= 0 || place.width < 28 || place.height < 28) continue;
			const px = place.x, py = place.y, pw = place.width, ph = place.height;
			const hash = Math.abs(px * 19 + py * 11 + idx * 37 | 0);
			const interior = String(place.properties?.find((p) => p.name === "interior")?.value ?? "");
			const hasDoor = Boolean(interior);
			const sign = String(place.properties?.find((property) => property.name === "sign")?.value ?? "");
			const pal = STEAMPUNK_PALETTES[interior === "industrial" || interior === "workshop" ? [
				0,
				2,
				6
			][hash % 3] : interior === "hangar" ? [2, 4][hash % 2] : hash % STEAMPUNK_PALETTES.length];
			const style = this.pickBuildingStyle(interior, hash);
			const roofH = style === "gable" || style === "mansard" ? 20 : style === "vault" ? 22 : 16;
			ctx.fillStyle = "rgba(3, 6, 12, 0.72)";
			ctx.fillRect(px + 6, py + 7, pw + 1, ph);
			ctx.fillStyle = "rgba(6, 8, 12, 0.42)";
			ctx.fillRect(px - 2, py + ph - 1, pw + 6, 6);
			ctx.fillStyle = "#0c1118";
			ctx.fillRect(px + 1, py + 2, pw - 2, ph - 3);
			const wallTop = py + roofH;
			const wallH = ph - roofH - 3;
			ctx.fillStyle = pal.wall;
			ctx.fillRect(px + 2, wallTop, pw - 4, wallH);
			ctx.fillStyle = pal.shade;
			ctx.fillRect(px + pw - 10, wallTop, 8, wallH);
			if (pal.material === "brick") {
				ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
				for (let by = wallTop + 3; by < wallTop + wallH - 2; by += 5) {
					ctx.fillRect(px + 2, by, pw - 4, .8);
					const stagger = (by - wallTop) / 5 % 2 === 0 ? 0 : 4;
					for (let bx = px + 4 + stagger; bx < px + pw - 6; bx += 8) ctx.fillRect(bx, by - 4, .7, 4);
				}
			} else if (pal.material === "stone") {
				ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
				for (let by = wallTop + 6; by < wallTop + wallH - 2; by += 7) ctx.fillRect(px + 2, by, pw - 4, .9);
				ctx.fillStyle = "rgba(255, 240, 210, 0.08)";
				for (let bx = px + 14; bx < px + pw - 10; bx += 18) ctx.fillRect(bx, wallTop, .8, wallH);
			} else if (pal.material === "steel") {
				ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
				for (let sx = px + 6; sx < px + pw - 8; sx += 8) ctx.fillRect(sx, wallTop, 1.5, wallH);
				ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
				for (let rx = px + 6; rx < px + pw - 8; rx += 16) {
					ctx.fillRect(rx + 2, wallTop + 2, 1.2, 1.2);
					ctx.fillRect(rx + 2, wallTop + wallH - 4, 1.2, 1.2);
				}
			} else {
				ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
				ctx.fillRect(px + 8 + hash % 18, wallTop + 6, 12, 8);
				ctx.fillRect(px + pw - 26, wallTop + wallH - 18, 10, 10);
			}
			ctx.fillStyle = "rgba(5, 8, 12, 0.24)";
			for (let gx = px + 7; gx < px + pw - 10; gx += 13) ctx.fillRect(gx, wallTop, 2, Math.min(wallH - 4, 10 + (gx + hash & 15)));
			ctx.fillStyle = "rgba(128, 64, 30, 0.14)";
			ctx.fillRect(px + 4, wallTop + 1, 2.5, Math.min(wallH - 6, 16 + hash % 12));
			ctx.fillStyle = "#1b1f25";
			ctx.fillRect(px + 2, py + ph - 6, pw - 4, 5);
			ctx.fillStyle = rgba(pal.trim, .35);
			ctx.fillRect(px + 2, py + ph - 6, pw - 4, 1);
			const step = Math.max(8, Math.floor((wallH - 4) / floors));
			for (let floor = 0; floor <= floors; floor++) {
				const y = wallTop + floor * step;
				if (y < py + ph - 6) {
					ctx.fillStyle = "#161b22";
					ctx.fillRect(px + 2, y, pw - 4, 2);
					ctx.fillStyle = rgba(pal.trim, .42);
					ctx.fillRect(px + 2, y, pw - 4, .8);
				}
			}
			if (style === "mansard") {
				ctx.fillStyle = pal.roof;
				ctx.beginPath();
				ctx.moveTo(px + 1, py + roofH);
				ctx.lineTo(px + 10, py + 2);
				ctx.lineTo(px + pw - 10, py + 2);
				ctx.lineTo(px + pw - 1, py + roofH);
				ctx.closePath();
				ctx.fill();
				ctx.strokeStyle = pal.roofLight;
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				ctx.moveTo(px + 10, py + 2.5);
				ctx.lineTo(px + pw - 10, py + 2.5);
				ctx.stroke();
				ctx.fillStyle = pal.trim;
				for (let cx = px + 14; cx < px + pw - 12; cx += 9) ctx.fillRect(cx, py - 1.5, 1.5, 4);
				for (let dx = px + 14; dx < px + pw - 16; dx += 24) {
					ctx.fillStyle = "#131920";
					ctx.fillRect(dx, py + 6, 10, 11);
					ctx.fillStyle = pal.trim;
					ctx.fillRect(dx - 1, py + 5, 12, 2);
					ctx.fillStyle = pal.windowWarm;
					ctx.fillRect(dx + 2, py + 8, 6, 7);
					ctx.fillStyle = "#131920";
					ctx.fillRect(dx + 4.7, py + 8, .7, 7);
				}
			} else if (style === "deco") {
				ctx.fillStyle = pal.roof;
				ctx.fillRect(px + 2, py + 5, pw - 4, roofH - 5);
				ctx.fillStyle = shadeColor(pal.roof, .14);
				ctx.fillRect(px + pw * .25, py + 1, pw * .5, 8);
				ctx.fillStyle = pal.trim;
				ctx.fillRect(px + pw * .25, py + 1, pw * .5, 1.4);
				ctx.fillRect(px + 2, py + 5, pw - 4, 1.4);
				const ccx = px + pw / 2, ccy = py + 8;
				ctx.fillStyle = "#141920";
				ctx.beginPath();
				ctx.arc(ccx, ccy, 6.2, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = pal.trim;
				ctx.lineWidth = 1.1;
				ctx.beginPath();
				ctx.arc(ccx, ccy, 5.8, 0, Math.PI * 2);
				ctx.stroke();
				ctx.fillStyle = "#fff0be";
				ctx.beginPath();
				ctx.arc(ccx, ccy, 4.4, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = "#181c20";
				ctx.lineWidth = .8;
				ctx.beginPath();
				ctx.moveTo(ccx, ccy);
				ctx.lineTo(ccx, ccy - 3);
				ctx.moveTo(ccx, ccy);
				ctx.lineTo(ccx + 2.4, ccy + 1);
				ctx.stroke();
			} else if (style === "gable") {
				ctx.fillStyle = pal.roof;
				ctx.fillRect(px + 2, py + 5, pw - 4, roofH - 5);
				for (let sx = px + 4; sx < px + pw - 20; sx += 24) {
					ctx.fillStyle = shadeColor(pal.roof, .2);
					ctx.beginPath();
					ctx.moveTo(sx, py + roofH - 2);
					ctx.lineTo(sx + 8, py + 4);
					ctx.lineTo(sx + 22, py + roofH - 2);
					ctx.closePath();
					ctx.fill();
					ctx.fillStyle = rgba(pal.windowCool, .78);
					ctx.fillRect(sx + 4, py + 8, 5, 7);
				}
				const stackX1 = px + pw - 14, stackX2 = px + pw - 26;
				for (const sx of [stackX1, stackX2]) {
					ctx.fillStyle = "#181c22";
					ctx.fillRect(sx - 1, py - 9, 8, 17);
					ctx.fillStyle = "#5c4636";
					ctx.fillRect(sx, py - 8, 6, 15);
					ctx.fillStyle = pal.trim;
					ctx.fillRect(sx - 1, py - 8, 8, 2);
					ctx.fillRect(sx - .5, py - 3, 7, 1.4);
					this.chimneys.push({
						x: sx + 3,
						y: py - 9,
						size: 4.5
					});
				}
			} else if (style === "vault") {
				ctx.fillStyle = pal.roof;
				ctx.beginPath();
				ctx.moveTo(px + 2, py + roofH);
				ctx.quadraticCurveTo(px + pw / 2, py - 8, px + pw - 2, py + roofH);
				ctx.closePath();
				ctx.fill();
				ctx.strokeStyle = pal.trim;
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.moveTo(px + 2, py + roofH);
				ctx.quadraticCurveTo(px + pw / 2, py - 8, px + pw - 2, py + roofH);
				ctx.stroke();
				for (let rx = px + 14; rx < px + pw - 12; rx += 16) {
					ctx.strokeStyle = "rgba(130, 212, 224, 0.45)";
					ctx.lineWidth = 1.2;
					ctx.beginPath();
					ctx.moveTo(rx, py + 5);
					ctx.lineTo(rx, py + roofH - 2);
					ctx.stroke();
				}
			} else if (style === "turret") {
				ctx.fillStyle = pal.roof;
				ctx.fillRect(px + 2, py + 3, pw - 4, roofH - 3);
				ctx.fillStyle = pal.roofLight;
				ctx.fillRect(px + 2, py + 3, pw - 4, 1.6);
				const tx = px + pw - 26, ty = py - 5;
				ctx.fillStyle = "#1b2026";
				ctx.fillRect(tx + 2, ty + 11, 2, 7);
				ctx.fillRect(tx + 12, ty + 11, 2, 7);
				ctx.fillStyle = "#8b5e3c";
				ctx.fillRect(tx, ty + 2, 16, 10);
				ctx.fillStyle = pal.trim;
				ctx.fillRect(tx, ty + 4, 16, 1.2);
				ctx.fillRect(tx, ty + 8.5, 16, 1.2);
				ctx.fillStyle = pal.roof;
				ctx.beginPath();
				ctx.moveTo(tx - 1, ty + 2);
				ctx.lineTo(tx + 8, ty - 5);
				ctx.lineTo(tx + 17, ty + 2);
				ctx.closePath();
				ctx.fill();
				ctx.fillStyle = "#333b42";
				ctx.fillRect(px + 10, py - 5, 5, 12);
				this.chimneys.push({
					x: px + 12.5,
					y: py - 5,
					size: 3.5
				});
			} else {
				ctx.fillStyle = pal.roof;
				ctx.fillRect(px + 2, py + 2, pw - 4, roofH - 2);
				ctx.fillStyle = pal.trim;
				ctx.fillRect(px + 3, py + 2.5, pw - 6, 1.6);
				for (let rx = px + 8; rx < px + pw - 10; rx += 10) {
					ctx.fillStyle = "#1a2128";
					ctx.fillRect(rx, py + 7, 7, 5);
					ctx.fillStyle = pal.roofLight;
					ctx.fillRect(rx + 1, py + 8, 5, 3);
				}
			}
			ctx.fillStyle = pal.pipe;
			const pipeX = hash % 2 === 0 ? px + 4 : px + pw - 6.5;
			ctx.fillRect(pipeX, wallTop + 1, 2.6, wallH - 3);
			ctx.fillStyle = pal.trim;
			for (let pyf = wallTop + 8; pyf < wallTop + wallH - 6; pyf += 14) ctx.fillRect(pipeX - 1, pyf, 4.6, 1.6);
			const winStyle = hash % 4;
			for (let floor = 0; floor < floors; floor++) {
				const y = wallTop + floor * step + (floor === floors - 1 && sign ? 10 : 3);
				if (y + 6 >= py + ph - 6) continue;
				for (let x = px + 10; x + 7 < px + pw - 11; x += 12) {
					const isLit = (x * 5 + floor * 7 + hash) % 5 !== 1 || hasDoor && floor === floors - 1;
					const glow = (x + floor + hash) % 3 === 0 ? pal.windowWarm : "#e9ad5c";
					if (winStyle === 1) {
						ctx.fillStyle = pal.trim;
						ctx.beginPath();
						ctx.arc(x + 3, y + 3, 3.6, 0, Math.PI * 2);
						ctx.fill();
						ctx.fillStyle = isLit ? glow : pal.windowCool;
						ctx.beginPath();
						ctx.arc(x + 3, y + 3, 2.4, 0, Math.PI * 2);
						ctx.fill();
					} else if (winStyle === 2) {
						ctx.fillStyle = "#0f141a";
						ctx.fillRect(x - .8, y, 7.6, 6.2);
						ctx.fillStyle = isLit ? glow : pal.windowCool;
						ctx.fillRect(x, y + 1.2, 6, 4.5);
						ctx.beginPath();
						ctx.arc(x + 3, y + 1.4, 3, Math.PI, 0);
						ctx.fill();
						ctx.fillStyle = "#121820";
						ctx.fillRect(x + 2.6, y - .4, .7, 6);
					} else {
						ctx.fillStyle = "#0f141a";
						ctx.fillRect(x - .8, y - .8, 7.6, 6.6);
						ctx.fillStyle = isLit ? glow : pal.windowCool;
						ctx.fillRect(x, y, 6, 5);
						if (isLit) {
							ctx.fillStyle = "rgba(255, 246, 214, 0.65)";
							ctx.fillRect(x, y, 5, 1.2);
						}
						ctx.fillStyle = "#121820";
						ctx.fillRect(x + 2.6, y, .7, 5);
						ctx.fillRect(x, y + 2.4, 6, .6);
					}
				}
			}
			if (style === "awning" || interior === "market" || interior === "shop" || interior === "restaurant") {
				const ay = py + ph - 16;
				const aw = pw - 16;
				for (let sx = 0; sx < aw; sx += 6) {
					ctx.fillStyle = sx / 6 % 2 === 0 ? pal.awning : pal.awningStripe;
					ctx.fillRect(px + 8 + sx, ay, Math.min(6, aw - sx), 5);
				}
				ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
				ctx.fillRect(px + 8, ay + 5, aw, 2.5);
				ctx.fillStyle = "#ffcf74";
				for (let lx = px + 14; lx < px + pw - 14; lx += 18) ctx.fillRect(lx, ay + 4.5, 2.2, 2.2);
			}
			if (floors >= 3 && pw >= 68 && hash % 2 === 1) {
				const by = wallTop + step + 2;
				if (by < py + ph - 20) {
					ctx.fillStyle = "#13181e";
					ctx.fillRect(px + 12, by + 4, 24, 2);
					ctx.strokeStyle = "#2c353e";
					ctx.lineWidth = .8;
					ctx.strokeRect(px + 12, by, 24, 5);
				}
			}
			if (hasDoor && pw >= 34 && ph >= 34) {
				const dx = Math.round(px + pw / 2 - 7);
				const dy = py + ph - 13;
				ctx.fillStyle = "#0c1118";
				ctx.fillRect(dx - 1, dy - 1, 16, 12);
				ctx.fillStyle = "#263039";
				ctx.fillRect(dx, dy, 14, 11);
				ctx.fillStyle = "#f5c774";
				ctx.fillRect(dx + 2, dy + 1.5, 10, 5.5);
				ctx.fillStyle = pal.trim;
				ctx.fillRect(dx - 2, dy - 2.4, 18, 2);
				ctx.fillStyle = "#ffd98a";
				ctx.fillRect(dx - 4.5, dy + 1, 2.2, 2.6);
				ctx.fillRect(dx + 16.3, dy + 1, 2.2, 2.6);
			}
			if (sign) {
				const y = wallTop + (floors - 1) * step + 1;
				ctx.fillStyle = "#0d1218";
				ctx.fillRect(px + 5, y - 1, pw - 10, 8.8);
				ctx.strokeStyle = pal.trim;
				ctx.lineWidth = .8;
				ctx.strokeRect(px + 5.4, y - .6, pw - 10.8, 8);
				ctx.fillStyle = "#f6dca2";
				ctx.font = "bold 5.6px \"Chakra Petch\", sans-serif";
				ctx.textAlign = "center";
				ctx.fillText(sign.toUpperCase(), px + pw / 2, y + 5, pw - 14);
			}
		}
	}
	drawPlayer(x, y, scale) {
		const ctx = this.context;
		if (Math.hypot(x - this.lastPlayer.x, y - this.lastPlayer.y) > scale * .3) this.stepPhase = (this.stepPhase + 1) % 4;
		this.lastPlayer = {
			x,
			y
		};
		const stride = this.stepPhase === 1 ? .9 * scale : this.stepPhase === 3 ? -.9 * scale : 0;
		const bob = this.stepPhase === 1 || this.stepPhase === 3 ? -.45 * scale : 0;
		ctx.save();
		ctx.translate(x, y);
		ctx.fillStyle = "rgba(4, 8, 14, 0.62)";
		ctx.beginPath();
		ctx.ellipse(.4 * scale, 4.8 * scale, 4.8 * scale, 2 * scale, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#121922";
		ctx.fillRect(-3 * scale, 1.5 * scale, 2.3 * scale, 3.2 * scale + stride);
		ctx.fillRect(.7 * scale, 1.5 * scale, 2.3 * scale, 3.2 * scale - stride);
		ctx.fillStyle = "#3c4c59";
		ctx.fillRect(-2.6 * scale, 1.8 * scale, 1.6 * scale, 2.3 * scale + stride);
		ctx.fillRect(1 * scale, 1.8 * scale, 1.6 * scale, 2.3 * scale - stride);
		ctx.fillStyle = "#25313b";
		ctx.fillRect(-4.1 * scale * this.facing, -3.5 * scale + bob, 2.2 * scale * this.facing, 4.6 * scale);
		ctx.fillStyle = "#0f161f";
		ctx.fillRect(-3.6 * scale, -4.6 * scale + bob, 7.2 * scale, 6.8 * scale);
		ctx.fillStyle = "#35414c";
		ctx.fillRect(-2.9 * scale, -3.9 * scale + bob, 5.8 * scale, 5.4 * scale);
		ctx.fillStyle = "#c8964e";
		ctx.fillRect(-2.9 * scale, -3.9 * scale + bob, 5.8 * scale, 1.5 * scale);
		ctx.fillStyle = "#526270";
		ctx.fillRect(-2.9 * scale, .2 * scale + bob, 5.8 * scale, 1.1 * scale);
		ctx.fillStyle = "#0f161f";
		ctx.fillRect(-2.7 * scale, -7.4 * scale + bob, 5.4 * scale, 3.8 * scale);
		ctx.fillStyle = "#d3ad8c";
		ctx.fillRect(-2 * scale, -6.5 * scale + bob, 4 * scale, 2.6 * scale);
		ctx.fillStyle = "#2e2620";
		ctx.fillRect(-2.3 * scale, -7.6 * scale + bob, 4.6 * scale, 1.6 * scale);
		ctx.fillStyle = "#64f4df";
		ctx.fillRect((this.facing > 0 ? .6 : -1.4) * scale, -5.8 * scale + bob, .8 * scale, .8 * scale);
		ctx.restore();
	}
};
// src/ui/planetSurface.ts
var W = SURFACE_VIEW.width;
var H = SURFACE_VIEW.height;
var WORLD_W = SURFACE_WORLD.width;
var WORLD_H = SURFACE_WORLD.height;
function surfaceSites(poi, seed, nodeId = 0) {
	const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:surface-sites`));
	const slots = [
		{
			x: 70,
			y: 36
		},
		{
			x: 330,
			y: 78
		},
		{
			x: 584,
			y: 260
		},
		{
			x: 280,
			y: 345
		},
		{
			x: 620,
			y: 110
		}
	];
	const sites = (poi.deposits ?? []).map((deposit, index) => {
		const slot = slots[index % slots.length];
		return {
			id: deposit.id,
			kind: "deposit",
			x: slot.x + Math.floor(random() * 9) - 4,
			y: slot.y + Math.floor(random() * 7) - 3
		};
	});
	if (poi.kind === "planet" && !poi.subtitle.includes("Gas Giant")) sites.push({
		id: "outpost",
		kind: "outpost",
		x: 173,
		y: 55
	});
	return sites;
}
var PlanetSurfaceScene = class {
	constructor(canvas, poi, seed, onNear, nodeId = 0, saved, onPosition = () => {}, pad) {
		this.canvas = canvas;
		this.onNear = onNear;
		this.onPosition = onPosition;
		this.pad = pad;
		this.terrain = document.createElement("canvas");
		this.sites = [];
		this.player = {
			x: 28,
			y: 111
		};
		this.camera = {
			x: 0,
			y: 0
		};
		this.stick = {
			x: 0,
			y: 0
		};
		this.pointerId = null;
		this.facing = {
			x: 0,
			y: 1
		};
		this.stride = 0;
		this.target = null;
		this.keys = /* @__PURE__ */ new Set();
		this.frame = 0;
		this.last = 0;
		this.ambientTime = 0;
		this.lastAmbientDraw = 0;
		this.reducedMotion = false;
		this.near = "";
		this.dirty = true;
		this.padDown = (event) => {
			if (this.pointerId !== null) return;
			event.preventDefault();
			this.pointerId = event.pointerId;
			this.pad?.setPointerCapture(event.pointerId);
			this.pad?.classList.add("active");
			this.updatePad(event);
		};
		this.padMove = (event) => {
			if (event.pointerId !== this.pointerId) return;
			event.preventDefault();
			this.updatePad(event);
		};
		this.padEnd = (event) => {
			if (event.pointerId === this.pointerId) this.resetPad();
		};
		this.click = (event) => {
			const r = this.canvas.getBoundingClientRect();
			this.target = {
				x: clampSurface(this.camera.x + (event.clientX - r.left) / r.width * W, 3, WORLD_W - 3),
				y: clampSurface(this.camera.y + (event.clientY - r.top) / r.height * H, 3, WORLD_H - 3)
			};
			this.canvas.focus();
		};
		this.keyDown = (event) => {
			if (event.target instanceof HTMLElement && event.target.matches("input, textarea, select, [role=\"dialog\"] *")) return;
			const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
			if (![
				"w",
				"a",
				"s",
				"d",
				"ArrowUp",
				"ArrowDown",
				"ArrowLeft",
				"ArrowRight"
			].includes(key)) return;
			event.preventDefault();
			this.keys.add(key);
			this.target = null;
		};
		this.keyUp = (event) => {
			this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
		};
		this.blur = () => {
			this.keys.clear();
			this.target = null;
			this.resetPad();
		};
		this.tick = (time) => {
			const dt = this.last ? Math.min(.05, (time - this.last) / 1e3) : 0;
			this.last = time;
			this.ambientTime = time / 1e3;
			const held = (...keys) => keys.some((key) => this.keys.has(key)) ? 1 : 0;
			let dx = held("d", "ArrowRight") - held("a", "ArrowLeft"), dy = held("s", "ArrowDown") - held("w", "ArrowUp");
			const analog = this.pointerId !== null && !dx && !dy;
			if (analog) {
				dx = this.stick.x;
				dy = this.stick.y;
			}
			if (!dx && !dy && this.target) {
				dx = this.target.x - this.player.x;
				dy = this.target.y - this.player.y;
				if (Math.hypot(dx, dy) < 1.2) {
					this.target = null;
					dx = 0;
					dy = 0;
				}
			}
			const n = Math.hypot(dx, dy) || 1, step = Math.min(28 * dt * (analog && !this.target ? Math.min(1, n) : 1), this.target ? n : 1e400);
			if (dx || dy) this.dirty = true;
			const old = { ...this.player };
			this.player.x = clampSurface(this.player.x + dx / n * step, 3, WORLD_W - 3);
			this.player.y = clampSurface(this.player.y + dy / n * step, 3, WORLD_H - 3);
			if (old.x !== this.player.x || old.y !== this.player.y) {
				this.facing = {
					x: dx / n,
					y: dy / n
				};
				this.stride += dt * 12;
				this.onPosition({ ...this.player });
			}
			const desired = surfaceCamera(this.player), ease = 1 - Math.exp(-10 * dt);
			if (Math.hypot(desired.x - this.camera.x, desired.y - this.camera.y) > .01) {
				this.camera.x += (desired.x - this.camera.x) * ease;
				this.camera.y += (desired.y - this.camera.y) * ease;
				this.dirty = true;
			}
			const near = this.sites.find((site) => Math.hypot(site.x - this.player.x, site.y - this.player.y) < 9)?.id ?? "";
			if (near !== this.near) {
				this.near = near;
				this.dirty = true;
				this.onNear(near);
			}
			const ambientDue = !this.reducedMotion && time - this.lastAmbientDraw >= 64;
			if (this.dirty || ambientDue) {
				this.draw();
				this.dirty = false;
				this.lastAmbientDraw = time;
			}
			this.frame = requestAnimationFrame(this.tick);
		};
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("Canvas rendering unavailable");
		this.ctx = ctx;
		this.biome = BIOME_THEMES[classifyPlanetBiome(poi.subtitle)];
		this.reducedMotion = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
		if (saved) this.player = {
			x: clampSurface(saved.x, 3, WORLD_W - 3),
			y: clampSurface(saved.y, 3, WORLD_H - 3)
		};
		this.camera = surfaceCamera(this.player);
		canvas.width = W * 4;
		canvas.height = H * 4;
		canvas.tabIndex = 0;
		this.makeTerrain(poi, seed, nodeId);
		canvas.addEventListener("click", this.click);
		window.addEventListener("keydown", this.keyDown);
		window.addEventListener("keyup", this.keyUp);
		window.addEventListener("blur", this.blur);
		pad?.addEventListener("pointerdown", this.padDown);
		pad?.addEventListener("pointermove", this.padMove);
		pad?.addEventListener("pointerup", this.padEnd);
		pad?.addEventListener("pointercancel", this.padEnd);
		pad?.addEventListener("lostpointercapture", this.padEnd);
		this.frame = requestAnimationFrame(this.tick);
	}
	setSites(sites) {
		this.sites = sites;
		this.dirty = true;
	}
	goTo(id) {
		const site = this.sites.find((s) => s.id === id);
		if (site) this.target = {
			x: site.x,
			y: site.y
		};
	}
	isNear(id) {
		return this.near === id;
	}
	destroy() {
		cancelAnimationFrame(this.frame);
		this.canvas.removeEventListener("click", this.click);
		window.removeEventListener("keydown", this.keyDown);
		window.removeEventListener("keyup", this.keyUp);
		window.removeEventListener("blur", this.blur);
		this.pad?.removeEventListener("pointerdown", this.padDown);
		this.pad?.removeEventListener("pointermove", this.padMove);
		this.pad?.removeEventListener("pointerup", this.padEnd);
		this.pad?.removeEventListener("pointercancel", this.padEnd);
		this.pad?.removeEventListener("lostpointercapture", this.padEnd);
		this.resetPad();
	}
	updatePad(event) {
		if (!this.pad) return;
		const rect = this.pad.getBoundingClientRect(), radius = Math.min(rect.width, rect.height) / 2;
		if (!radius) return;
		this.stick = surfaceStick((event.clientX - rect.left - rect.width / 2) / radius, (event.clientY - rect.top - rect.height / 2) / radius);
		this.pad.style.setProperty("--stick-x", `${this.stick.x * 100}%`);
		this.pad.style.setProperty("--stick-y", `${this.stick.y * 100}%`);
		this.target = null;
	}
	resetPad() {
		this.pointerId = null;
		this.stick = {
			x: 0,
			y: 0
		};
		this.pad?.classList.remove("active");
		this.pad?.style.setProperty("--stick-x", "0%");
		this.pad?.style.setProperty("--stick-y", "0%");
	}
	makeTerrain(poi, seed, nodeId) {
		const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:terrain`));
		const biome = this.biome;
		const palette = biome.elevation;
		this.terrain.width = WORLD_W;
		this.terrain.height = WORLD_H;
		const ctx = this.terrain.getContext("2d");
		const noiseLayer = (scale) => {
			const grid = Array.from({ length: Math.ceil(WORLD_H / scale) + 3 }, () => Array.from({ length: Math.ceil(WORLD_W / scale) + 3 }, random));
			return (x, y) => {
				const gx = Math.max(0, x / scale), gy = Math.max(0, y / scale);
				const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
				const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
				return (grid[iy][ix] * (1 - sx) + grid[iy][ix + 1] * sx) * (1 - sy) + (grid[iy + 1][ix] * (1 - sx) + grid[iy + 1][ix + 1] * sx) * sy;
			};
		};
		const broad = noiseLayer(42), mid = noiseLayer(16), detail = noiseLayer(6);
		const heightMap = new Float32Array(WORLD_W * WORLD_H);
		const craters = [];
		if (biome.hasCraters) for (let i = 0; i < 16; i++) {
			const cx = 36 + random() * (WORLD_W - 72);
			const cy = 28 + random() * (WORLD_H - 56);
			if (Math.hypot(cx - 28, cy - 111) < 28 || Math.hypot(cx - 173, cy - 55) < 26) continue;
			craters.push({
				x: cx,
				y: cy,
				r: 9 + random() * 14
			});
		}
		for (let y = 0; y < WORLD_H; y++) {
			const bandBias = biome.isBanded ? Math.sin(y * .085 + broad(20, y) * 3.1) * .14 : 0;
			for (let x = 0; x < WORLD_W; x++) {
				let h = broad(x, y) * .58 + mid(x, y) * .28 + detail(x, y) * .14 + bandBias;
				if (craters.length) for (let i = 0; i < craters.length; i++) {
					const c = craters[i];
					const dist = Math.hypot(x - c.x, y - c.y);
					if (dist < c.r * 1.18) {
						const t = dist / c.r;
						if (t < .78) h -= (1 - (t / .78) ** 2) * .24;
						else h += Math.sin((t - .78) / .4 * Math.PI) * .12;
					}
				}
				const padDist = Math.hypot(x - 28, y - 111);
				if (padDist < 22) h = h * (padDist / 22) + .44 * (1 - padDist / 22);
				const outDist = Math.hypot(x - 173, y - 55);
				if (outDist < 18) h = h * (outDist / 18) + .54 * (1 - outDist / 18);
				heightMap[y * WORLD_W + x] = Math.max(0, Math.min(.999, h));
			}
		}
		const rgbPalette = palette.map(hexToRgb);
		const levelMap = new Uint8Array(WORLD_W * WORLD_H);
		const pixels = ctx.createImageData(WORLD_W, WORLD_H);
		for (let i = 0; i < heightMap.length; i++) levelMap[i] = Math.max(0, Math.min(6, Math.floor(heightMap[i] * 7)));
		for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
			const idx = y * WORLD_W + x;
			const lv = levelMap[idx];
			const base = rgbPalette[lv];
			const hL = heightMap[y * WORLD_W + Math.max(0, x - 1)];
			const hR = heightMap[y * WORLD_W + Math.min(WORLD_W - 1, x + 1)];
			const hU = heightMap[Math.max(0, y - 1) * WORLD_W + x];
			const hD = heightMap[Math.min(WORLD_H - 1, y + 1) * WORLD_W + x];
			const slope = (hL - hR + (hU - hD)) * 22;
			const contour = x > 0 && levelMap[idx - 1] < lv || y > 0 && levelMap[idx - WORLD_W] < lv ? -10 : 0;
			const oceanSheen = biome.hasWater && lv <= 2 ? Math.sin((x + y * .4) * .25) * 4 : 0;
			const shade = Math.max(-28, Math.min(26, slope * 3.8 + contour + oceanSheen));
			const p = idx * 4;
			pixels.data[p] = Math.max(0, Math.min(255, base[0] + shade));
			pixels.data[p + 1] = Math.max(0, Math.min(255, base[1] + shade));
			pixels.data[p + 2] = Math.max(0, Math.min(255, base[2] + shade));
			pixels.data[p + 3] = 255;
		}
		ctx.putImageData(pixels, 0, 0);
		const forbidden = [
			{
				x: 28,
				y: 111,
				r: 22
			},
			{
				x: 173,
				y: 55,
				r: 16
			},
			{
				x: 70,
				y: 36,
				r: 13
			},
			{
				x: 330,
				y: 78,
				r: 13
			},
			{
				x: 584,
				y: 260,
				r: 13
			},
			{
				x: 280,
				y: 345,
				r: 13
			},
			{
				x: 620,
				y: 110,
				r: 13
			}
		];
		const clear = (px, py) => forbidden.every((z) => Math.hypot(px - z.x, py - z.y) > z.r);
		const propCount = biome.isBanded ? 320 : 680;
		for (let i = 0; i < propCount; i++) {
			const x = Math.floor(random() * (WORLD_W - 10)) + 2;
			const y = Math.floor(random() * (WORLD_H - 10)) + 2;
			if (!clear(x, y)) continue;
			const lv = levelMap[y * WORLD_W + x];
			if (biome.id === "ocean") {
				if (lv <= 2) {
					ctx.fillStyle = palette[4];
					ctx.fillRect(x, y, 5, 1);
					ctx.fillStyle = biome.highlight;
					ctx.fillRect(x + 1, y, 2, 1);
				} else if (random() > .45) {
					ctx.fillStyle = biome.shadow;
					ctx.fillRect(x + 1, y + 3, 5, 2);
					ctx.fillStyle = "#3b6b64";
					ctx.fillRect(x, y + 1, 5, 2);
					ctx.fillStyle = "#8cc9bc";
					ctx.fillRect(x + 1, y, 2, 1);
				}
			} else if (biome.id === "verdant") {
				if (random() > .34) {
					ctx.fillStyle = biome.shadow;
					ctx.fillRect(x + 1, y + 4, 6, 2);
					ctx.fillStyle = palette[1];
					ctx.fillRect(x, y + 1, 7, 3);
					ctx.fillStyle = palette[3];
					ctx.fillRect(x + 1, y, 5, 3);
					ctx.fillStyle = palette[6];
					ctx.fillRect(x + 2, y, 2, 1);
					if (i % 13 === 0) {
						ctx.fillStyle = "#9be8c2";
						ctx.fillRect(x + 4, y + 1, 1, 1);
					}
				} else {
					ctx.fillStyle = biome.shadow;
					ctx.fillRect(x + 1, y + 2, 4, 2);
					ctx.fillStyle = "#5c6c68";
					ctx.fillRect(x, y + 1, 4, 2);
					ctx.fillStyle = "#9bb88c";
					ctx.fillRect(x, y, 2, 1);
				}
			} else if (biome.id === "ice") {
				if (i % 5 === 0) {
					ctx.fillStyle = biome.shadow;
					ctx.fillRect(x + 1, y + 4, 5, 2);
					ctx.fillStyle = palette[3];
					ctx.fillRect(x + 1, y + 1, 3, 4);
					ctx.fillStyle = palette[5];
					ctx.fillRect(x + 2, y - 1, 1, 4);
					ctx.fillStyle = biome.highlight;
					ctx.fillRect(x + 2, y - 1, 1, 2);
				} else {
					ctx.fillStyle = biome.shadow;
					ctx.fillRect(x + 1, y + 2, 4, 2);
					ctx.fillStyle = palette[4];
					ctx.fillRect(x, y + 1, 4, 2);
					ctx.fillStyle = biome.highlight;
					ctx.fillRect(x + 1, y, 2, 1);
				}
			} else if (biome.id === "gas") {
				ctx.fillStyle = rgba(biome.highlight, .28);
				ctx.fillRect(x, y, 9 + i % 6, 1);
				ctx.fillStyle = rgba(biome.shadow, .22);
				ctx.fillRect(x + 2, y + 1, 7, 1);
			} else {
				ctx.fillStyle = biome.shadow;
				ctx.fillRect(x + 1, y + 3, 5, 2);
				ctx.fillStyle = palette[2];
				ctx.fillRect(x, y + 1, 5, 3);
				ctx.fillStyle = palette[5];
				ctx.fillRect(x + 1, y, 3, 1);
				if (i % 19 === 0) {
					ctx.fillStyle = biome.accent;
					ctx.fillRect(x + 2, y + 2, 1, 1);
				}
			}
		}
		ctx.fillStyle = rgba("#0b1520", .34);
		ctx.beginPath();
		ctx.ellipse(27.5, 110.5, 16, 8, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = rgba("#d6aa62", .42);
		ctx.lineWidth = .8;
		ctx.strokeRect(15, 102, 25, 16);
		ctx.fillStyle = "#18242e";
		ctx.fillRect(17, 113, 6, 3);
		ctx.fillRect(31, 113, 6, 3);
		ctx.fillStyle = "#c49654";
		ctx.fillRect(18, 114, 4, 2);
		ctx.fillRect(32, 114, 4, 2);
		ctx.fillStyle = "#14222c";
		ctx.fillRect(16, 102, 22, 12);
		ctx.fillStyle = "#6d8792";
		ctx.fillRect(17, 103, 20, 9);
		ctx.fillStyle = "#9db4bd";
		ctx.fillRect(18, 103, 18, 3);
		ctx.fillStyle = "#183642";
		ctx.fillRect(19, 105, 8, 4);
		ctx.fillStyle = "#64f4df";
		ctx.fillRect(20, 105, 6, 2);
		ctx.fillStyle = "#e5fffb";
		ctx.fillRect(20, 105, 2, 1);
		ctx.fillStyle = "#d6aa62";
		ctx.fillRect(29, 107, 7, 2);
		ctx.fillStyle = "#334854";
		ctx.fillRect(25, 111, 5, 4);
		ctx.fillStyle = "#ffd17d";
		ctx.fillRect(36, 105, 1, 2);
	}
	draw() {
		const ctx = this.ctx;
		const biome = this.biome;
		const t = this.ambientTime;
		ctx.imageSmoothingEnabled = false;
		ctx.setTransform(4, 0, 0, 4, 0, 0);
		const cx = Math.round(this.camera.x), cy = Math.round(this.camera.y);
		ctx.drawImage(this.terrain, cx, cy, W, H, 0, 0, W, H);
		ctx.translate(-cx, -cy);
		for (let i = 0; i < this.sites.length; i++) {
			const site = this.sites[i];
			const { x, y } = site;
			if (site.kind === "outpost") {
				const blink = Math.sin(t * 3.5) > .25;
				ctx.fillStyle = "rgba(7, 15, 24, 0.45)";
				ctx.fillRect(x - 8, y + 3, 18, 4);
				ctx.fillStyle = "#182b3b";
				ctx.fillRect(x - 13, y - 3, 6, 6);
				ctx.fillStyle = "#2d6894";
				ctx.fillRect(x - 12, y - 2, 4, 4);
				ctx.fillStyle = "#7ec8f2";
				ctx.fillRect(x - 12, y - 2, 4, 1);
				ctx.fillStyle = "#14222c";
				ctx.fillRect(x - 7, y - 6, 15, 11);
				ctx.fillStyle = "#6f8b96";
				ctx.fillRect(x - 6, y - 5, 13, 8);
				ctx.fillStyle = "#9db7c0";
				ctx.fillRect(x - 5, y - 5, 11, 2);
				ctx.fillStyle = "#183b47";
				ctx.fillRect(x - 4, y - 2, 9, 2);
				ctx.fillStyle = "#64f4df";
				ctx.fillRect(x - 3, y - 2, 7, 1);
				ctx.fillStyle = "#243540";
				ctx.fillRect(x - 2, y + 1, 5, 4);
				ctx.fillStyle = "#f0c474";
				ctx.fillRect(x - 1, y + 2, 3, 1);
				ctx.fillStyle = "#1f2e3a";
				ctx.fillRect(x + 5, y - 11, 2, 6);
				ctx.fillStyle = blink ? "#64f4df" : "#d6aa62";
				ctx.fillRect(x + 5, y - 12, 2, 2);
			} else {
				const pulse = .6 + .4 * Math.sin(t * 2.8 + i * 1.7);
				ctx.fillStyle = "rgba(7, 15, 24, 0.38)";
				ctx.fillRect(x - 6, y + 2, 13, 3);
				ctx.fillStyle = biome.shadow;
				ctx.fillRect(x - 5, y - 2, 4, 6);
				ctx.fillRect(x - 1, y - 6, 4, 10);
				ctx.fillRect(x + 3, y - 1, 4, 5);
				ctx.fillStyle = biome.crystalMain;
				ctx.fillRect(x - 4, y - 2, 2.5, 5);
				ctx.fillRect(x, y - 5, 2.5, 8);
				ctx.fillRect(x + 3.5, y - 1, 2, 4);
				ctx.fillStyle = biome.crystalEdge;
				ctx.fillRect(x + 1, y - 5, 1, 5);
				ctx.fillRect(x - 3, y - 2, 1, 3);
				ctx.fillStyle = rgba(biome.crystalCore, pulse);
				ctx.fillRect(x + 1, y - 5, 1, 1);
				if (site.rig) {
					ctx.fillStyle = "rgba(7, 15, 24, 0.48)";
					ctx.fillRect(x - 9, y + 3, 19, 4);
					ctx.fillStyle = "#18242e";
					ctx.fillRect(x - 8, y - 4, 16, 9);
					ctx.fillStyle = "#6c8591";
					ctx.fillRect(x - 7, y + 1, 14, 3);
					ctx.fillStyle = "#243542";
					ctx.fillRect(x - 2, y - 13, 4, 14);
					ctx.fillStyle = "#8fa8b2";
					ctx.fillRect(x - 1, y - 12, 2, 11);
					ctx.fillStyle = "#d6aa62";
					ctx.fillRect(x - 6, y - 4, 3.5, 5);
					ctx.fillRect(x + 2.5, y - 4, 3.5, 5);
					ctx.fillStyle = "#f5d799";
					ctx.fillRect(x - 6, y - 4, 3.5, 1);
					ctx.fillRect(x + 2.5, y - 4, 3.5, 1);
					ctx.fillStyle = Math.sin(t * 5 + i) > 0 ? "#64f4df" : "#ffae57";
					ctx.fillRect(x - 1, y - 14, 2, 2);
					ctx.fillStyle = rgba("#64f4df", .55 + .35 * Math.sin(t * 8 + i));
					ctx.fillRect(x - 1, y - 1, 2, 3);
				}
			}
			if (this.near === site.id) {
				ctx.strokeStyle = "#ffe99d";
				ctx.lineWidth = .8;
				const l = x - 8, r = x + 8, top = y - 8, bot = y + 7, c = 3;
				ctx.beginPath();
				ctx.moveTo(l, top + c);
				ctx.lineTo(l, top);
				ctx.lineTo(l + c, top);
				ctx.moveTo(r - c, top);
				ctx.lineTo(r, top);
				ctx.lineTo(r, top + c);
				ctx.moveTo(l, bot - c);
				ctx.lineTo(l, bot);
				ctx.lineTo(l + c, bot);
				ctx.moveTo(r - c, bot);
				ctx.lineTo(r, bot);
				ctx.lineTo(r, bot - c);
				ctx.stroke();
			}
		}
		const { x, y } = this.player;
		ctx.fillStyle = rgba(biome.highlight, .14);
		ctx.beginPath();
		ctx.moveTo(x + this.facing.x * 2, y + this.facing.y * 2);
		ctx.lineTo(x + this.facing.x * 13 - this.facing.y * 4, y + this.facing.y * 13 + this.facing.x * 4);
		ctx.lineTo(x + this.facing.x * 13 + this.facing.y * 4, y + this.facing.y * 13 - this.facing.x * 4);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = "rgba(7, 15, 24, 0.45)";
		ctx.fillRect(x - 4, y + 3, 8, 2.5);
		const step = Math.sin(this.stride) > 0 ? 1 : 0;
		ctx.fillStyle = "#18242e";
		ctx.fillRect(x - 3, y - 4, 6, 8);
		ctx.fillStyle = "#405663";
		ctx.fillRect(x - 2, y + 2, 2, 2 + step);
		ctx.fillRect(x + .5, y + 2, 2, 3 - step);
		ctx.fillStyle = "#d6aa62";
		ctx.fillRect(x - 2, y - 3, 4, 5);
		ctx.fillStyle = "#f5d799";
		ctx.fillRect(x - 2, y - 3, 4, 1);
		ctx.fillStyle = "#64f4df";
		ctx.fillRect(x - 2, y - 5, 4, 2);
		ctx.fillStyle = "#e5fffb";
		ctx.fillRect(x + this.facing.x * 1.5 - .5, y - 5, 1.5, 1);
		ctx.setTransform(4, 0, 0, 4, 0, 0);
		if (!this.reducedMotion) {
			ctx.fillStyle = biome.particleColor;
			const count = biome.particleKind === "snow" ? 20 : 12;
			for (let i = 0; i < count; i++) {
				const px = ((i * 53 + t * (biome.particleKind === "snow" ? 6 : biome.particleKind === "wisps" ? 14 : 4)) % W + W) % W;
				const py = ((i * 37 + t * (biome.particleKind === "snow" ? 9 : biome.particleKind === "embers" ? -8 : 2.5)) % H + H) % H;
				ctx.fillRect(px, py, biome.particleKind === "wisps" ? 3 : 1, 1);
			}
		}
		const topMist = ctx.createLinearGradient(0, 0, 0, 32);
		if (topMist) {
			topMist.addColorStop(0, biome.mistTop);
			topMist.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = topMist;
			ctx.fillRect(0, 0, W, 32);
		}
		const botMist = ctx.createLinearGradient(0, H - 24, 0, H);
		if (botMist) {
			botMist.addColorStop(0, "rgba(0,0,0,0)");
			botMist.addColorStop(1, biome.mistBottom);
			ctx.fillStyle = botMist;
			ctx.fillRect(0, H - 24, W, 24);
		}
		ctx.setTransform(1, 0, 0, 1, 0, 0);
	}
};
// src/scripts/surfaceMining.ts
var fail = (message) => ({
	ok: false,
	message
});
function localPlanet(state, nodeId, poiId) {
	if (state.shipTravel || state.localFlight || state.currentNodeId !== nodeId || isDockedAt(state, nodeId) || !isWithinApproachRange(state, nodeId, poiId)) return;
	return state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((poi) => poi.id === poiId && (poi.kind === "planet" || poi.kind === "moon") && !poi.subtitle.includes("Gas Giant") && !poi.consumed);
}
function free(state, id) {
	return (state.cargo[id] || 0) - (state.shipReservedCargo[id] || 0);
}
function consume(state, id, qty) {
	state.cargo[id] = (state.cargo[id] || 0) - qty;
}
function deploySurfaceRig(state, nodeId, poiId, depositId) {
	const poi = localPlanet(state, nodeId, poiId);
	if (!poi) return fail("Approach a landable planet first.");
	if (getSurfaceRigs(poi).some((rig) => rig.depositId === depositId)) return fail("This deposit already has a deployed rig.");
	if (!poi.deposits?.find((d) => d.id === depositId && d.surveyState === "surveyed" && !d.depleted && d.suitableFacilityTypes.includes("mine"))) return fail("Select a surveyed ore deposit.");
	if (free(state, "mining_rig") < 1) return fail("Purchase a Surface Mining Rig and carry it in your ship.");
	consume(state, "mining_rig", 1);
	const rig = {
		depositId,
		tier: 1,
		enabled: true,
		progress: 0,
		stored: 0
	};
	if (!poi.surfaceRig) poi.surfaceRig = rig;
	else (poi.surfaceRigs ??= []).push(rig);
	return {
		ok: true,
		message: "Mining rig deployed."
	};
}
function manageSurfaceRig(state, nodeId, poiId, action, depositId) {
	const poi = localPlanet(state, nodeId, poiId);
	const rig = poi && getSurfaceRigs(poi).find((item) => !depositId || item.depositId === depositId);
	if (!poi || !rig) return fail("No accessible mining rig.");
	const deposit = poi.deposits?.find((d) => d.id === rig.depositId);
	if (!deposit) return fail("Deposit unavailable.");
	if (action === "toggle") {
		if (!rig.enabled && deposit.depleted) return fail("Deposit depleted.");
		rig.enabled = !rig.enabled;
		return {
			ok: true,
			message: rig.enabled ? "Mining resumed." : "Mining paused."
		};
	}
	if (action === "upgrade") {
		if (rig.tier >= 4) return fail("Rig is at maximum tier.");
		if (free(state, "ship_components") < 1 || free(state, "precision_alloys") < rig.tier) return fail(`Upgrade needs 1 Ship Components and ${rig.tier} Precision Alloys.`);
		consume(state, "ship_components", 1);
		consume(state, "precision_alloys", rig.tier);
		rig.tier++;
		return {
			ok: true,
			message: `Rig upgraded to tier ${rig.tier}.`
		};
	}
	if (action === "collect") {
		const qty = Math.min(rig.stored, Math.floor((maxCargoCapacity(state) - usedCargoWeight(state)) / getGoodDef(deposit.resourceId).weight));
		if (qty <= 0) return fail(rig.stored ? "Flagship cargo hold is full." : "Rig storage is empty.");
		state.cargo[deposit.resourceId] = (state.cargo[deposit.resourceId] || 0) + qty;
		rig.stored -= qty;
		return {
			ok: true,
			message: `Collected ${qty} ${getGoodDef(deposit.resourceId).name}.`
		};
	}
	if (rig.stored > 0) return fail("Collect stored ore before recovering the rig.");
	if (usedCargoWeight(state) + getGoodDef("mining_rig").weight > maxCargoCapacity(state)) return fail("Flagship cargo hold is full.");
	state.cargo.mining_rig = (state.cargo.mining_rig || 0) + 1;
	if (poi.surfaceRig === rig) delete poi.surfaceRig;
	else poi.surfaceRigs = poi.surfaceRigs?.filter((item) => item !== rig);
	return {
		ok: true,
		message: "Rig recovered. Installed upgrades and partial progress were lost."
	};
}
// src/ui/uiState.ts
function cloneInterface(s) {
	if (s.kind === "none" || s.kind === "navMenu") return { kind: s.kind };
	if (s.kind === "contextual") return {
		kind: "contextual",
		selection: { ...s.selection }
	};
	return {
		kind: "popup",
		popup: { ...s.popup }
	};
}
function isSamePrimaryInterface(a, b) {
	if (a.kind !== b.kind) return false;
	if (a.kind === "none" || a.kind === "navMenu") return true;
	if (a.kind === "contextual" && b.kind === "contextual") {
		if (a.selection.kind !== b.selection.kind) return false;
		if (a.selection.kind === "node" && b.selection.kind === "node") return a.selection.nodeId === b.selection.nodeId;
		if (a.selection.kind === "neighbor" && b.selection.kind === "neighbor") return a.selection.markerId === b.selection.markerId;
		if (a.selection.kind === "poi" && b.selection.kind === "poi") return a.selection.nodeId === b.selection.nodeId && a.selection.poiId === b.selection.poiId;
		if (a.selection.kind === "flagship" && b.selection.kind === "flagship") return true;
		if (a.selection.kind === "empty" && b.selection.kind === "empty") return Math.round(a.selection.worldX) === Math.round(b.selection.worldX) && Math.round(a.selection.worldY) === Math.round(b.selection.worldY);
		return false;
	}
	if (a.kind === "popup" && b.kind === "popup") {
		if (a.popup.type !== b.popup.type) return false;
		if (a.popup.type === "ship" && b.popup.type === "ship") return a.popup.tab === b.popup.tab && a.popup.selectedBay === b.popup.selectedBay && a.popup.detailId === b.popup.detailId;
		if (a.popup.type === "systemPoi" && b.popup.type === "systemPoi") return a.popup.nodeId === b.popup.nodeId && a.popup.poiId === b.popup.poiId && a.popup.tradeTab === b.popup.tradeTab && a.popup.detailId === b.popup.detailId;
		if (a.popup.type === "node" && b.popup.type === "node") return a.popup.nodeId === b.popup.nodeId;
		if (a.popup.type === "cargo" && b.popup.type === "cargo") return a.popup.targetLoc === b.popup.targetLoc && a.popup.detailId === b.popup.detailId;
		if (a.popup.type === "crew" && b.popup.type === "crew" || a.popup.type === "fleet" && b.popup.type === "fleet" || a.popup.type === "factions" && b.popup.type === "factions") return a.popup.detailId === b.popup.detailId;
		return true;
	}
	return false;
}
/**
* Single authoritative UI state machine enforcing strict mutual exclusivity:
* at most one primary overlay (navMenu, contextual inspector, or management popup)
* can be active at any time, keeping the space map as the sole base environment.
*/
var UIStateController = class {
	constructor() {
		this.active = { kind: "none" };
		this.backStack = [];
	}
	getActive() {
		return this.active;
	}
	getBackStack() {
		return this.backStack;
	}
	hasBackTarget() {
		return this.backStack.length > 0;
	}
	getBackLabel() {
		const prev = this.backStack[this.backStack.length - 1];
		if (!prev) return null;
		if (prev.kind === "navMenu") return "Menu";
		if (prev.kind === "contextual") return "Selection";
		if (prev.kind === "popup") switch (prev.popup.type) {
			case "criticalAlerts": return "Alerts";
			case "ship": return "Ship";
			case "codex": return "Archive";
			case "node": return "System";
			case "systemPoi": return "System POI";
			default: return "Back";
		}
		return null;
	}
	getActiveContextSelection() {
		return this.active.kind === "contextual" ? this.active.selection : null;
	}
	getActivePopup() {
		return this.active.kind === "popup" ? this.active.popup : null;
	}
	isNavMenuOpen() {
		return this.active.kind === "navMenu";
	}
	isBlockingModalOpen() {
		return this.active.kind === "navMenu" || this.active.kind === "popup";
	}
	/**
	* Determines whether closing the current interface is blocked by unresolved critical alerts.
	*/
	isCriticalLocked(gameState) {
		if (this.active.kind === "popup" && this.active.popup.type === "criticalAlerts") {
			if (!gameState) return true;
			return getUnacknowledgedCriticalEvents(gameState).length > 0;
		}
		return false;
	}
	openNavMenu(gameState) {
		if (this.isCriticalLocked(gameState)) return this.active;
		if (this.active.kind === "navMenu") return this.closeToMap(gameState);
		this.backStack = [];
		this.active = { kind: "navMenu" };
		return this.active;
	}
	selectContext(selection, gameState) {
		if (this.isCriticalLocked(gameState)) return this.active;
		this.backStack = [];
		this.active = {
			kind: "contextual",
			selection: { ...selection }
		};
		return this.active;
	}
	openPopup(popup, options = {}) {
		const next = {
			kind: "popup",
			popup: { ...popup }
		};
		if (isSamePrimaryInterface(this.active, next)) {
			this.active = next;
			return this.active;
		}
		const push = options.pushBack ?? false;
		if (push && this.active.kind !== "none" && !(this.active.kind === "popup" && this.active.popup.type === next.popup.type)) {
			const nextStack = [...this.backStack, cloneInterface(this.active)];
			this.backStack = nextStack.slice(-2);
		} else if (!push && this.active.kind !== "navMenu") {
			if (this.active.kind === "popup" && this.active.popup.type === next.popup.type) {} else this.backStack = [];
		} else if (!push && this.active.kind === "navMenu") this.backStack = [{ kind: "navMenu" }];
		this.active = next;
		return this.active;
	}
	/**
	* Updates parameters (tabs, detail drawers, target locations) on an already-open popup
	* without altering the back stack.
	*/
	updateActivePopup(popup) {
		this.active = {
			kind: "popup",
			popup: { ...popup }
		};
		return this.active;
	}
	goBack(gameState) {
		if (this.isCriticalLocked(gameState)) return this.active;
		const prev = this.backStack.pop();
		if (prev) {
			this.active = prev;
			return this.active;
		}
		return this.closeToMap(gameState);
	}
	closeToMap(gameState) {
		if (this.isCriticalLocked(gameState)) return this.active;
		this.backStack = [];
		this.active = { kind: "none" };
		return this.active;
	}
	handleEscape(gameState) {
		if (this.active.kind === "none") return false;
		if (this.isCriticalLocked(gameState)) return false;
		if (this.backStack.length > 0) {
			this.goBack(gameState);
			return true;
		}
		this.closeToMap(gameState);
		return true;
	}
	applyEnginePopupOutcome(outcomePopup, gameState) {
		if (outcomePopup === null) {
			this.backStack = [];
			this.active = { kind: "none" };
			return this.active;
		}
		if (outcomePopup.type === "criticalAlerts") {
			this.backStack = [];
			this.active = {
				kind: "popup",
				popup: outcomePopup
			};
			return this.active;
		}
		if (this.isCriticalLocked(gameState)) return this.active;
		this.openPopup(outcomePopup, { pushBack: outcomePopup.type === "result" });
		return this.active;
	}
};
// src/ui/shell.ts
var StarwardShell = class {
	constructor(initialState) {
		this.ui = new UIStateController();
		this.activeSystemNodeId = null;
		this.lastMapSelection = null;
		this.shipTab = "power";
		this.eventFilters = {
			severity: "all",
			category: "all",
			cycle: "all"
		};
		this.tradeSliderQty = 1;
		this.marketSide = "buy";
		this.selectedMarketGoodId = null;
		this.marketTradeQty = 1;
		this.marketFeedback = null;
		this.codexTab = "discoveries";
		this.saveSlots = [];
		this.toastTimer = 0;
		this.warpBannerTimer = 0;
		this.lastStorageErrorToastAt = 0;
		this.lastClick = {
			x: 0,
			y: 0
		};
		this.viewport = new MapViewportController();
		this.historyPushed = false;
		this.visualShipPos = null;
		this.shipRafId = 0;
		this.craftRafId = 0;
		this.lastShipRafMs = 0;
		this.anchorHomeOpen = false;
		this.anchorScene = null;
		this.anchorDistrictId = "center";
		this.anchorPanel = null;
		this.anchorNpc = "elenar";
		this.surfaceView = null;
		this.surfaceScene = null;
		this.surfaceLaunchTimer = 0;
		this.anchorLaunchTimer = 0;
		this.lastSteerAt = 0;
		this.mountedRoot = null;
		this.onRootClick = (ev) => this.handleClick(ev);
		this.onRootInput = (ev) => this.handleInput(ev);
		this.onRootKeyDown = (ev) => {
			if (ev.key === "Enter" || ev.key === " ") {
				const target = ev.target?.closest("[data-action]");
				if (target && target.tagName !== "BUTTON") {
					ev.preventDefault();
					if (typeof target.click === "function") target.click();
					else target.dispatchEvent(new MouseEvent("click", {
						bubbles: true,
						cancelable: true
					}));
				}
			}
		};
		this.onUnlockMusic = () => {
			musicSynth.unlockAndStart();
		};
		this.onWindowKeyDown = (ev) => {
			const direction = {
				w: [0, -1],
				a: [-1, 0],
				s: [0, 1],
				d: [1, 0],
				ArrowUp: [0, -1],
				ArrowDown: [0, 1],
				ArrowLeft: [-1, 0],
				ArrowRight: [1, 0]
			}[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
			if (direction && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !this.anchorHomeOpen && !this.surfaceView && this.activeSystemNodeId === this.state.currentNodeId && this.ui.getActive().kind === "none" && this.state.calendar.speed > 0 && !this.state.calendar.pausedByCriticalEvent && !(ev.target instanceof HTMLElement && ev.target.matches("input, textarea, select, [contenteditable=\"true\"]"))) {
				ev.preventDefault();
				const now = Date.now();
				if (now - this.lastSteerAt >= 1100) {
					const pos = getFlagshipLocalPosition(this.state);
					const target = clampSystemCoord(pos.x + direction[0] * 65, pos.y + direction[1] * 65);
					const outcome = flyToSystemCoordinates(this.state, this.state.currentNodeId, target.x, target.y, now, true);
					if (outcome.toast) this.showToast(outcome.toast);
					else {
						this.lastSteerAt = now;
						this.ensureShipAnimationLoop();
					}
				}
				return;
			}
			if (this.surfaceView && ev.key === "Escape") {
				ev.preventDefault();
				this.beginSurfaceLaunch();
				return;
			}
			if (this.anchorHomeOpen) {
				if (ev.key === "Escape") {
					ev.preventDefault();
					if (this.anchorPanel) {
						this.closeAnchorPanel();
						return;
					}
					this.beginAnchorLaunch();
					return;
				}
			}
			if (ev.key === "Escape") {
				if (this.ui.handleEscape(this.state)) {
					if (this.ui.getActive().kind === "none") this.lastMapSelection = null;
					fx.playTone("click", this.state.sfxEnabled);
					this.syncOverlayHistoryState();
					this.renderAll();
				} else if (this.ui.isCriticalLocked(this.state)) this.showToast("Acknowledge critical alerts to resume command.");
			}
		};
		this.onPopState = () => {
			this.historyPushed = false;
			if (this.surfaceView) {
				this.leaveSurface();
				return;
			}
			if (this.anchorHomeOpen) {
				if (this.anchorPanel) {
					this.closeAnchorPanel();
					this.syncOverlayHistoryState();
				} else this.leaveAnchorHome();
				return;
			}
			if (this.ui.getActive().kind !== "none") {
				if (this.ui.isCriticalLocked(this.state)) {
					this.syncOverlayHistoryState();
					this.showToast("Acknowledge critical alerts to resume command.");
					return;
				}
				if (this.ui.hasBackTarget()) {
					this.ui.goBack(this.state);
					this.syncOverlayHistoryState();
				} else {
					this.lastMapSelection = null;
					this.ui.closeToMap(this.state);
				}
				this.renderAll();
			}
		};
		this.state = initialState;
		this.anchorHomeOpen = Boolean(initialState.anchorProgress?.visit);
		const visit = initialState.surfaceVisit;
		if (!this.anchorHomeOpen && visit && visit.nodeId === initialState.currentNodeId && initialState.sector.nodes.find((node) => node.id === visit.nodeId)?.system?.pois.some((poi) => poi.id === visit.poiId && (poi.kind === "planet" || poi.kind === "moon"))) this.surfaceView = {
			nodeId: visit.nodeId,
			poiId: visit.poiId
		};
		this.anchorDistrictId = initialState.anchorProgress?.visit?.district ?? "center";
		initTextSizePreference();
	}
	mount(root) {
		this.destroy();
		this.mountedRoot = root;
		root.innerHTML = `
      <div class="app-shell" data-ui-mode="none">
        <main class="map-stage" id="map-stage" aria-label="Star Sector Map"></main>
        <header class="hud-bar" id="hud-bar"></header>
        <div class="important-banner-slot" id="important-banner" hidden></div>
        <div class="map-edge-layer" id="map-edge-layer"></div>
        <div class="overlay-layer" id="overlay-layer" hidden data-mode="none"></div>
      </div>
      <div class="warp-fx-banner" id="warp-fx-banner" hidden role="status"></div>
      <div id="toast" hidden role="status" aria-live="polite"></div>
    `;
		this.appShellEl = root.querySelector(".app-shell");
		this.hudEl = root.querySelector("#hud-bar");
		this.bannerEl = root.querySelector("#important-banner");
		this.mapEl = root.querySelector("#map-stage");
		this.mapEdgeEl = root.querySelector("#map-edge-layer");
		this.overlayLayerEl = root.querySelector("#overlay-layer");
		this.warpBannerEl = root.querySelector("#warp-fx-banner");
		this.toastEl = root.querySelector("#toast");
		this.viewport.bindStage(this.mapEl);
		this.viewport.setLongPressHandler((ev) => this.handleMapLongPress(ev));
		this.viewport.setZoomReadoutElement(this.mapEdgeEl);
		this.syncVisualShipFromState(true);
		fx.setVfxEnabled(this.state.vfxEnabled);
		musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
		window.addEventListener("pointerdown", this.onUnlockMusic, { once: true });
		window.addEventListener("keydown", this.onUnlockMusic, { once: true });
		root.addEventListener("click", this.onRootClick);
		root.addEventListener("input", this.onRootInput);
		root.addEventListener("keydown", this.onRootKeyDown);
		window.addEventListener("keydown", this.onWindowKeyDown);
		window.addEventListener("popstate", this.onPopState);
		this.refreshSlotSummaries();
		this.renderAll();
		this.ensureShipAnimationLoop();
	}
	destroy() {
		window.clearTimeout(this.surfaceLaunchTimer);
		this.surfaceLaunchTimer = 0;
		window.clearTimeout(this.anchorLaunchTimer);
		this.anchorLaunchTimer = 0;
		this.surfaceScene?.destroy();
		this.surfaceScene = null;
		this.anchorScene?.destroy();
		this.anchorScene = null;
		this.stopShipAnimationLoop();
		if (this.craftRafId) window.cancelAnimationFrame(this.craftRafId);
		this.craftRafId = 0;
		window.clearTimeout(this.toastTimer);
		window.clearTimeout(this.warpBannerTimer);
		this.viewport.setLongPressHandler(null);
		this.viewport.unbindStage();
		if (this.mountedRoot) {
			this.mountedRoot.removeEventListener("click", this.onRootClick);
			this.mountedRoot.removeEventListener("input", this.onRootInput);
			this.mountedRoot.removeEventListener("keydown", this.onRootKeyDown);
			this.mountedRoot = null;
		}
		window.removeEventListener("pointerdown", this.onUnlockMusic);
		window.removeEventListener("keydown", this.onUnlockMusic);
		window.removeEventListener("keydown", this.onWindowKeyDown);
		window.removeEventListener("popstate", this.onPopState);
	}
	getState() {
		return this.state;
	}
	getUIState() {
		return this.ui.getActive();
	}
	recalculateViewport() {
		this.viewport.recalculateOnResize();
	}
	setInitialPopup(popup) {
		if (popup === null) this.ui.closeToMap(this.state);
		else this.ui.openPopup(popup);
		this.syncOverlayHistoryState();
		this.renderHudAndOverlays();
	}
	syncOverlayHistoryState() {
		if (typeof window === "undefined" || !window.history?.pushState) return;
		if ((this.anchorHomeOpen || Boolean(this.surfaceView) || this.ui.getActive().kind !== "none") && !this.historyPushed) try {
			window.history.pushState({ starwardOverlay: true }, "");
			this.historyPushed = true;
		} catch {}
	}
	async refreshSlotSummaries() {
		try {
			this.saveSlots = await listSaveSlots();
		} catch (err) {
			const msg = err instanceof Error ? err.message : String(err ?? "Unknown storage error");
			this.saveSlots = SAVE_SLOTS.map((slotId) => ({
				slotId,
				exists: true,
				savedAt: 0,
				sectorDepth: 0,
				sectorName: "Storage Read Error",
				darkMatter: 0,
				crewCount: 0,
				status: "error",
				errorMessage: msg
			}));
			this.reportStorageError("Unable to list save slots", err, false);
		}
		if (this.ui.getActivePopup()?.type === "codex" && this.codexTab === "settings") this.renderOverlayLayer();
	}
	reportStorageError(context, err, forceToast = true) {
		const detail = err instanceof Error ? err.message : String(err ?? "Unknown storage failure");
		const now = Date.now();
		if (forceToast || now - this.lastStorageErrorToastAt >= 12e3) {
			this.lastStorageErrorToastAt = now;
			this.showToast(`${context}: ${detail}`);
		}
		if (this.ui.getActivePopup()?.type === "codex" && this.codexTab === "settings") this.renderOverlayLayer(now);
	}
	async persistState(now = Date.now(), notifySuccess = false) {
		try {
			const res = await saveSlot(this.state, now);
			if (notifySuccess) {
				await this.refreshSlotSummaries();
				const label = res.slotId.replace("slot-", "Slot ");
				this.showToast(res.persistent ? `Saved ${label} to IndexedDB.` : `Saved ${label} in volatile session memory (IndexedDB unavailable).`);
			}
		} catch (err) {
			this.reportStorageError("Save failed", err, notifySuccess);
		}
	}
	showWarpBanner(label) {
		this.warpBannerEl.hidden = false;
		this.warpBannerEl.innerHTML = `
      <span>✦ ${label}</span>
      <button type="button" class="banner-btn" data-action="skip-warp-fx">Skip FX</button>
    `;
		window.clearTimeout(this.warpBannerTimer);
		this.warpBannerTimer = window.setTimeout(() => {
			this.warpBannerEl.hidden = true;
		}, 1800);
	}
	applyOutcomes(outcomes) {
		let needsRender = false;
		for (const o of outcomes) {
			if (o.toast) this.showToast(o.toast);
			if (o.sound) fx.playTone(o.sound, this.state.sfxEnabled);
			if (o.warpStreak) {
				fx.triggerWarpStreak();
				if (o.toast) this.showWarpBanner(o.toast);
			} else if (o.burstColor) fx.triggerBurst(this.lastClick.x, this.lastClick.y, o.burstColor);
			if (o.floatText) fx.spawnFloatText(o.floatText, this.lastClick.x || void 0, this.lastClick.y || void 0);
			if (o.popup !== void 0) {
				this.ui.applyEnginePopupOutcome(o.popup, this.state);
				this.syncOverlayHistoryState();
			}
			needsRender = true;
		}
		if (needsRender) {
			if (this.activeSystemNodeId !== null && !this.state.sector.nodes.some((n) => n.id === this.activeSystemNodeId)) {
				this.activeSystemNodeId = null;
				this.lastMapSelection = null;
				this.viewport.reset();
			}
			if (this.ui.getActive().kind === "none") this.lastMapSelection = null;
			this.persistState();
			this.renderAll();
		}
	}
	isReducedMotion() {
		return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
	}
	normalizeAngleDeg(deg) {
		return ((deg + 180) % 360 + 360) % 360 - 180;
	}
	lerpAngleDeg(fromDeg, toDeg, alpha) {
		const diff = this.normalizeAngleDeg(toDeg - fromDeg);
		return this.normalizeAngleDeg(fromDeg + diff * alpha);
	}
	computeLiveShipTarget(now = Date.now()) {
		if (this.activeSystemNodeId !== null) {
			if (this.state.shipTravel || this.state.currentNodeId !== this.activeSystemNodeId) return null;
			const base = getFlagshipLocalPosition(this.state);
			const lf = this.state.localFlight;
			if (!lf || lf.nodeId !== this.activeSystemNodeId || this.state.calendar.speed === 0 || this.state.calendar.pausedByCriticalEvent) return {
				scope: "system",
				x: base.x,
				y: base.y,
				headingDeg: base.headingDeg,
				inTransit: base.inFlight
			};
			const localRate = Math.max(1, Math.min(3, this.state.calendar.speed));
			const subTickRealMs = Math.max(0, Math.min(1e3, now - (this.state.lastTick || now)));
			const projectedElapsed = Math.min(lf.durationMs, lf.elapsedMs + subTickRealMs * localRate);
			const t = Math.max(0, Math.min(1, projectedElapsed / Math.max(1, lf.durationMs)));
			return {
				scope: "system",
				x: lf.fromX + (lf.toX - lf.fromX) * t,
				y: lf.fromY + (lf.toY - lf.fromY) * t,
				headingDeg: lf.headingDeg,
				inTransit: true
			};
		}
		const base = getFlagshipSectorPosition(this.state);
		const travel = this.state.shipTravel;
		if (!travel || this.state.calendar.speed === 0 || this.state.calendar.pausedByCriticalEvent) return {
			scope: "sector",
			...base
		};
		const simScale = Math.max(.5, Math.min(4, this.state.calendar.speed));
		const subTickRealMs = Math.max(0, Math.min(1e3, now - (this.state.lastTick || now)));
		const projectedElapsed = Math.min(travel.durationMs, travel.elapsedMs + subTickRealMs * simScale);
		const t = Math.max(0, Math.min(1, projectedElapsed / Math.max(1, travel.durationMs)));
		return {
			scope: "sector",
			x: travel.fromX + (travel.toX - travel.fromX) * t,
			y: travel.fromY + (travel.toY - travel.fromY) * t,
			headingDeg: travel.headingDeg,
			inTransit: true
		};
	}
	syncVisualShipFromState(snap = false) {
		const target = this.computeLiveShipTarget();
		if (!target) {
			this.visualShipPos = null;
			return;
		}
		if (snap || !this.visualShipPos || this.visualShipPos.scope !== target.scope || this.isReducedMotion()) this.visualShipPos = {
			scope: target.scope,
			x: target.x,
			y: target.y,
			headingDeg: target.headingDeg
		};
		this.applyVisualShipToDom();
	}
	updateShipTrail(trail, x, y) {
		if (!trail) return;
		const origin = {
			x: Number(trail.dataset.originX),
			y: Number(trail.dataset.originY)
		};
		if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) return;
		const start = flightTrailStart(origin, {
			x,
			y
		});
		trail.setAttribute("x1", start.x.toFixed(1));
		trail.setAttribute("y1", start.y.toFixed(1));
		trail.setAttribute("x2", x.toFixed(1));
		trail.setAttribute("y2", y.toFixed(1));
	}
	applyVisualShipToDom() {
		if (!this.mapEl || !this.visualShipPos) return;
		if (this.visualShipPos.scope === "sector") {
			if (this.activeSystemNodeId !== null) return;
			const shipEl = this.mapEl.querySelector?.(".flagship-sprite[data-flagship=\"sector\"]");
			if (!shipEl) return;
			const { x, y, headingDeg } = this.visualShipPos;
			shipEl.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`);
			const trail = this.mapEl.querySelector?.(".ship-flight-trail");
			this.updateShipTrail(trail, x, y);
			return;
		}
		if (this.activeSystemNodeId === null || this.activeSystemNodeId !== this.state.currentNodeId) return;
		const shipEl = this.mapEl.querySelector?.(".flagship-sprite[data-flagship=\"system\"]");
		if (!shipEl) return;
		const { x, y, headingDeg } = this.visualShipPos;
		shipEl.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`);
		const trail = this.mapEl.querySelector?.(".local-flight-trail");
		this.updateShipTrail(trail, x, y);
	}
	ensureShipAnimationLoop() {
		if (this.shipRafId || !this.mountedRoot) return;
		if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") return;
		if (this.isReducedMotion()) {
			this.syncVisualShipFromState(true);
			return;
		}
		const target = this.computeLiveShipTarget();
		if (!target) return;
		const activeFlight = target.scope === "sector" ? Boolean(this.state.shipTravel) : Boolean(this.state.localFlight && this.state.localFlight.nodeId === this.activeSystemNodeId && !this.state.shipTravel);
		const sameScopePos = this.visualShipPos && this.visualShipPos.scope === target.scope ? this.visualShipPos : null;
		if (!(activeFlight || Boolean(sameScopePos && (Math.hypot(target.x - sameScopePos.x, target.y - sameScopePos.y) > .35 || Math.abs(this.normalizeAngleDeg(target.headingDeg - sameScopePos.headingDeg)) > .6)))) return;
		this.lastShipRafMs = typeof performance !== "undefined" ? performance.now() : Date.now();
		const tick = (rafNow) => {
			this.shipRafId = 0;
			if (!this.mountedRoot) return;
			const dt = Math.min(.1, Math.max(.004, (rafNow - this.lastShipRafMs) / 1e3));
			this.lastShipRafMs = rafNow;
			const liveTarget = this.computeLiveShipTarget(Date.now());
			if (!liveTarget) {
				this.visualShipPos = null;
				return;
			}
			if (this.isReducedMotion() || !this.visualShipPos || this.visualShipPos.scope !== liveTarget.scope) this.visualShipPos = {
				scope: liveTarget.scope,
				x: liveTarget.x,
				y: liveTarget.y,
				headingDeg: liveTarget.headingDeg
			};
			else {
				const posAlpha = 1 - Math.exp(-14 * dt);
				const rotAlpha = 1 - Math.exp(-10 * dt);
				this.visualShipPos = {
					scope: liveTarget.scope,
					x: this.visualShipPos.x + (liveTarget.x - this.visualShipPos.x) * posAlpha,
					y: this.visualShipPos.y + (liveTarget.y - this.visualShipPos.y) * posAlpha,
					headingDeg: this.lerpAngleDeg(this.visualShipPos.headingDeg, liveTarget.headingDeg, rotAlpha)
				};
			}
			this.applyVisualShipToDom();
			if (!(liveTarget.scope === "sector" ? Boolean(this.state.shipTravel) : Boolean(this.state.localFlight && this.state.localFlight.nodeId === this.activeSystemNodeId && !this.state.shipTravel)) && Math.hypot(liveTarget.x - this.visualShipPos.x, liveTarget.y - this.visualShipPos.y) <= .35 && Math.abs(this.normalizeAngleDeg(liveTarget.headingDeg - this.visualShipPos.headingDeg)) <= .6) {
				this.visualShipPos = {
					scope: liveTarget.scope,
					x: liveTarget.x,
					y: liveTarget.y,
					headingDeg: liveTarget.headingDeg
				};
				this.applyVisualShipToDom();
				return;
			}
			this.shipRafId = window.requestAnimationFrame(tick);
		};
		this.shipRafId = window.requestAnimationFrame(tick);
	}
	stopShipAnimationLoop() {
		if (this.shipRafId && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(this.shipRafId);
		this.shipRafId = 0;
	}
	syncSimulationBeforeFlightAction(now) {
		const outcomes = advanceSimulation(this.state, now);
		if (outcomes.length) this.applyOutcomes(outcomes);
	}
	updateLiveCrafts(now) {
		const orbitalNodes = /* @__PURE__ */ new Map();
		const orbitalTime = getVisualOrbitalTime(this.state, now);
		this.mapEl.querySelectorAll(".orbiting-poi").forEach((el) => {
			const nodeId = Number(el.dataset.node);
			let pois = orbitalNodes.get(nodeId);
			if (!pois) {
				const node = this.state.sector.nodes.find((n) => n.id === nodeId);
				if (!node) return;
				pois = getSystemPositions(node, orbitalTime);
				orbitalNodes.set(nodeId, pois);
			}
			const poi = pois.find((p) => p.id === el.dataset.poi);
			if (!poi) return;
			el.setAttribute("transform", `translate(${(poi.x - Number(el.dataset.orbitX)).toFixed(2)},${(poi.y - Number(el.dataset.orbitY)).toFixed(2)})`);
		});
		const dock = this.state.dockedStation;
		if (dock && dock.nodeId === this.activeSystemNodeId) {
			const poi = orbitalNodes.get(dock.nodeId)?.find((p) => p.id === dock.poiId);
			const ship = this.mapEl.querySelector(".flagship-sprite[data-flagship=\"system\"]");
			if (poi && ship) {
				const moor = getStationMoorPosition(poi);
				ship.setAttribute("transform", `translate(${moor.x},${moor.y}) rotate(${moor.headingDeg})`);
			}
		}
		this.mapEl.querySelectorAll(".faction-traffic").forEach((craft) => {
			const node = this.state.sector.nodes.find((n) => n.id === Number(craft.dataset.node));
			const route = node && getFactionTrafficRoutes(node, orbitalTime).find((r) => r.id === craft.dataset.trafficId);
			if (!route) return;
			const pos = getTrafficPosition(route, this.state, now);
			craft.querySelector("g")?.setAttribute("transform", `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)}) rotate(${pos.angle.toFixed(1)})`);
		});
		this.mapEl.querySelectorAll(".live-craft").forEach((craft) => {
			const ax = Number(craft.dataset.ax || 0);
			const ay = Number(craft.dataset.ay || 0);
			const tx = Number(craft.dataset.tx || 0);
			const ty = Number(craft.dataset.ty || 0);
			const start = Number(craft.dataset.start || now);
			const end = Number(craft.dataset.end || now);
			const progress = Math.max(.04, Math.min(.99, (now - start) / Math.max(1e3, end - start)));
			const x = ax + (tx - ax) * progress;
			const y = ay + (ty - ay) * progress;
			const angle = Math.atan2(ty - ay, tx - ax) * 180 / Math.PI;
			const line = craft.querySelector("line");
			const shipGroup = craft.querySelector("g");
			if (line) {
				const trailStart = flightTrailStart({
					x: ax,
					y: ay
				}, {
					x,
					y
				}, 20);
				line.setAttribute("x1", trailStart.x.toFixed(1));
				line.setAttribute("y1", trailStart.y.toFixed(1));
				line.setAttribute("x2", x.toFixed(1));
				line.setAttribute("y2", y.toFixed(1));
			}
			if (shipGroup) shipGroup.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
		});
	}
	ensureCraftAnimationLoop() {
		if (this.craftRafId || this.isReducedMotion() || typeof window === "undefined" || document.hidden || typeof window.requestAnimationFrame !== "function" || !this.mapEl.querySelector(".live-craft, .faction-traffic, .orbiting-poi")) return;
		let lastFrame = 0;
		const tick = (frame) => {
			this.craftRafId = 0;
			if (!this.mountedRoot || document.hidden || !this.mapEl.querySelector(".live-craft, .faction-traffic, .orbiting-poi")) return;
			if (frame - lastFrame >= 33) {
				this.updateLiveCrafts(Date.now());
				lastFrame = frame;
			}
			if (!this.state.calendar.speed && !this.mapEl.querySelector(".live-craft")) return;
			this.craftRafId = window.requestAnimationFrame(tick);
		};
		this.craftRafId = window.requestAnimationFrame(tick);
	}
	updateLiveTimers(now = Date.now()) {
		this.anchorScene?.refreshEnvironment();
		const lifeHint = this.mapEl.querySelector("#anchor-life-hint");
		if (lifeHint) lifeHint.textContent = this.anchorLifeHint();
		this.updateRigReadout();
		const crEl = this.hudEl.querySelector("[data-bind=\"cr\"]");
		const cargoHoldEl = this.hudEl.querySelector("[data-bind=\"cargo-hold\"]");
		const clockEl = this.hudEl.querySelector("[data-bind=\"sim-clock\"]");
		if (crEl) crEl.textContent = formatNum(this.state.credits);
		if (cargoHoldEl) cargoHoldEl.textContent = `${usedCargoWeight(this.state)} / ${maxCargoCapacity(this.state)} t`;
		if (clockEl) {
			const formattedClock = formatHudClock(this.state.calendar.simTimeMs);
			clockEl.textContent = this.state.calendar.pausedByCriticalEvent ? "PAUSED (CRIT)" : this.state.calendar.speed === 0 ? `|| ${formattedClock}` : formattedClock;
		}
		const locSubEl = this.hudEl.querySelector("[data-bind=\"loc-sub\"]");
		const locBtnEl = this.hudEl.querySelector(".hud-loc-btn");
		if (locSubEl) {
			const travelDest = this.state.shipTravel ? this.state.sector.nodes.find((n) => n.id === this.state.shipTravel?.toNodeId) : null;
			const curNode = this.state.sector.nodes.find((n) => n.id === this.state.currentNodeId) || this.state.sector.nodes[0];
			const dockedPoi = isDockedAt(this.state, curNode.id) ? curNode?.system?.pois.find((p) => p.id === this.state.dockedStation?.poiId) : null;
			const lf = this.state.localFlight;
			const localFlightPoi = lf && lf.targetPoiId ? this.state.sector.nodes.find((n) => n.id === lf.nodeId)?.system?.pois.find((p) => p.id === lf.targetPoiId) : null;
			const localFlightCoordLabel = lf && !lf.targetPoiId ? lf.destinationLabel || `(${Math.round(lf.toX)}, ${Math.round(lf.toY)})` : null;
			const viewNode = this.activeSystemNodeId !== null ? this.state.sector.nodes.find((n) => n.id === this.activeSystemNodeId) : curNode;
			const isRemoteView = this.activeSystemNodeId !== null && this.activeSystemNodeId !== this.state.currentNodeId;
			locSubEl.textContent = travelDest ? `Transit → ${travelDest.name}` : localFlightPoi ? `Approach → ${localFlightPoi.name}` : localFlightCoordLabel ? `Course → ${localFlightCoordLabel}` : this.activeSystemNodeId !== null ? dockedPoi && this.activeSystemNodeId === curNode.id ? `Docked · ${dockedPoi.name}` : `S${this.state.sector.depth} / ${viewNode?.name || "System"}${isRemoteView ? " (Remote)" : ""}` : dockedPoi ? `Docked · ${dockedPoi.name}` : `S${this.state.sector.depth} · ${curNode?.name || "Deep Space"}`;
			if (locBtnEl) locBtnEl.classList.toggle("in-transit", Boolean(this.state.shipTravel || this.state.localFlight));
		}
		if (this.state.localFlight && this.overlayLayerEl) {
			const pctEl = this.overlayLayerEl.querySelector("[data-bind=\"local-flight-pct\"]");
			if (pctEl) pctEl.textContent = `${Math.min(100, Math.round(this.state.localFlight.elapsedMs / Math.max(1, this.state.localFlight.durationMs) * 100))}%`;
		}
		this.ensureShipAnimationLoop();
		this.ensureCraftAnimationLoop();
		if (!this.shipRafId) this.syncVisualShipFromState(this.isReducedMotion());
		if (!this.craftRafId) this.updateLiveCrafts(now);
		this.mapEdgeEl.querySelectorAll("[data-mission-timer]").forEach((el) => {
			el.textContent = formatDuration((Number(el.dataset.end || now) - now) / 1e3);
		});
	}
	renderHudAndOverlays(now = Date.now()) {
		const active = this.ui.getActive();
		this.hudEl.innerHTML = renderHudBar(this.state, this.activeSystemNodeId, active);
		const bannerHtml = renderImportantBanner(this.state);
		if (bannerHtml) {
			this.bannerEl.hidden = false;
			this.bannerEl.innerHTML = bannerHtml;
		} else {
			this.bannerEl.hidden = true;
			this.bannerEl.innerHTML = "";
		}
		this.renderOverlayLayer(now);
		this.appShellEl.dataset.uiMode = this.ui.getActive().kind;
	}
	renderOverlayLayer(now = Date.now()) {
		const active = this.ui.getActive();
		this.overlayLayerEl.dataset.mode = active.kind;
		this.appShellEl.dataset.uiMode = active.kind;
		if (active.kind === "none") {
			this.overlayLayerEl.hidden = true;
			this.overlayLayerEl.innerHTML = "";
			this.overlayLayerEl.removeAttribute("role");
			this.overlayLayerEl.removeAttribute("aria-modal");
			return;
		}
		if (active.kind === "contextual") {
			const html = renderContextDrawerHtml(this.state, active.selection, now, this.activeSystemNodeId);
			if (!html) {
				this.ui.closeToMap(this.state);
				this.overlayLayerEl.hidden = true;
				this.overlayLayerEl.innerHTML = "";
				this.overlayLayerEl.dataset.mode = "none";
				return;
			}
			this.overlayLayerEl.hidden = false;
			this.overlayLayerEl.setAttribute("role", "region");
			this.overlayLayerEl.removeAttribute("aria-modal");
			this.overlayLayerEl.innerHTML = `
        <aside class="context-sheet" aria-label="Selection Inspector">
          ${html}
        </aside>
      `;
			return;
		}
		if (active.kind === "navMenu") {
			const expandedSections = new Set(Array.from(this.overlayLayerEl.querySelectorAll("[data-nav-section][open]")).map((section) => section.dataset.navSection));
			const menuScrollTop = this.overlayLayerEl.querySelector(".nav-menu-panel")?.scrollTop ?? 0;
			this.overlayLayerEl.hidden = false;
			this.overlayLayerEl.setAttribute("role", "dialog");
			this.overlayLayerEl.setAttribute("aria-modal", "true");
			this.overlayLayerEl.innerHTML = `
        <div class="overlay-backdrop" data-backdrop="close">
          <section class="popup-panel nav-menu-panel" aria-label="Command Navigation Menu">
            ${renderNavMenuHtml(this.state, this.activeSystemNodeId)}
          </section>
        </div>
      `;
			this.overlayLayerEl.querySelectorAll("[data-nav-section]").forEach((section) => {
				section.open = expandedSections.has(section.dataset.navSection);
			});
			const menuPanel = this.overlayLayerEl.querySelector(".nav-menu-panel");
			if (menuPanel) menuPanel.scrollTop = menuScrollTop;
			return;
		}
		const backLabel = this.ui.getBackLabel();
		const rendered = renderPopupHtml(this.state, active.popup, this.codexTab, this.saveSlots, this.tradeSliderQty, now, this.eventFilters, backLabel, {
			side: this.marketSide,
			selectedGoodId: this.selectedMarketGoodId,
			qty: this.marketTradeQty,
			feedback: this.marketFeedback
		});
		if (!rendered) {
			this.ui.closeToMap(this.state);
			this.overlayLayerEl.hidden = true;
			this.overlayLayerEl.innerHTML = "";
			this.overlayLayerEl.dataset.mode = "none";
			return;
		}
		this.overlayLayerEl.hidden = false;
		this.overlayLayerEl.setAttribute("role", "dialog");
		this.overlayLayerEl.setAttribute("aria-modal", "true");
		this.overlayLayerEl.innerHTML = `
      <div class="overlay-backdrop" data-backdrop="close">
        <section class="popup-panel ${rendered.narrow ? "narrow" : ""} ${rendered.hasDrawer ? "has-drawer" : ""}">
          ${rendered.html}
        </section>
      </div>
    `;
	}
	renderAll(now = Date.now()) {
		const active = this.ui.getActive();
		const selection = this.ui.getActiveContextSelection() || (active.kind !== "none" ? this.lastMapSelection : null);
		this.hudEl.hidden = this.anchorHomeOpen || Boolean(this.surfaceView);
		this.mapEdgeEl.hidden = this.anchorHomeOpen || Boolean(this.surfaceView);
		this.hudEl.innerHTML = renderHudBar(this.state, this.activeSystemNodeId, active);
		const bannerHtml = renderImportantBanner(this.state);
		if (bannerHtml && !this.anchorHomeOpen && !this.surfaceView) {
			this.bannerEl.hidden = false;
			this.bannerEl.innerHTML = bannerHtml;
		} else {
			this.bannerEl.hidden = true;
			this.bannerEl.innerHTML = "";
		}
		if (this.surfaceView) this.renderSurface();
		else if (this.anchorHomeOpen) {
			if (!this.anchorScene) {
				this.mapEl.innerHTML = this.renderAnchorHome();
				const canvas = this.mapEl.querySelector("#anchor-scene-canvas");
				const pad = this.mapEl.querySelector(".anchor-trackpad");
				if (canvas) this.anchorScene = new AnchorDistrictScene(canvas, (id) => {
					this.anchorDistrictId = id;
					this.mapEl.querySelectorAll("[data-anchor-district]").forEach((button) => {
						button.setAttribute("aria-current", String(button.dataset.anchorDistrict === id));
					});
					const heading = this.mapEl.querySelector("#anchor-district-name");
					if (heading) heading.textContent = anchorDistrictChoices().find(([districtId]) => districtId === id)?.[1] ?? "Anchor";
					const homeButton = this.mapEl.querySelector("[data-action=\"anchor-enter-interior\"]");
					if (homeButton) {
						homeButton.disabled = id !== "center";
						homeButton.textContent = id === "center" ? this.anchorScene?.inHome && !this.anchorScene.inWorkshop ? "Leave Home" : "Home" : "Home";
					}
					const workshop = this.mapEl.querySelector("[data-action=\"anchor-workshop\"]");
					if (workshop) {
						workshop.hidden = id !== "center";
						workshop.textContent = this.anchorScene?.inWorkshop ? "Leave Workshop" : "Workshop";
					}
					const terminal = this.mapEl.querySelector("[data-action=\"anchor-terminal\"]");
					if (terminal) terminal.hidden = !this.anchorScene?.inHome;
					const customize = this.mapEl.querySelector("[data-action=\"anchor-customize\"]");
					if (customize) customize.hidden = !this.anchorScene?.inHome || Boolean(this.anchorScene?.inWorkshop);
					this.syncAnchorBuildingControls();
					this.updateAnchorInteriorHeading();
				}, (message) => {
					if (message === "terminal") {
						this.anchorPanel = "terminal";
						this.renderAnchorPanel();
					} else if (message.startsWith("npc:") && Object.hasOwn(ANCHOR_NPCS, message.slice(4))) {
						this.anchorNpc = message.slice(4);
						anchorLifeAction(this.state, "talk", this.anchorNpc);
						this.persistState();
						this.anchorPanel = "npc";
						this.renderAnchorPanel();
					} else if (message === "workshop-check") {
						this.showToast(anchorLifeAction(this.state, "inspect"));
						this.persistState();
					} else if (message.startsWith("discovery:") && message.slice(10) === this.anchorDistrictId) {
						this.showToast(anchorLifeAction(this.state, `discover:${this.anchorDistrictId}`));
						this.persistState();
					} else if (message === "enter-home" || message === "enter-workshop") {
						const action = message === "enter-home" ? "anchor-enter-interior" : "anchor-workshop";
						this.mapEl.querySelector(`[data-action="${action}"]`)?.click();
					} else if (message.startsWith("enter-place:")) {
						if (this.anchorScene?.enterBuilding(message.slice(12))) {
							this.syncAnchorBuildingControls();
							this.updateAnchorInteriorHeading();
						}
					} else this.showToast(message);
				}, (visit) => {
					this.state.anchorProgress.visit = visit;
				}, this.state.anchorProgress.visit, () => ({
					time: this.state.calendar.simTimeMs,
					decor: this.state.anchorProgress.life?.decor ?? "standard",
					furniture: this.state.anchorProgress.life?.furniture ?? "none"
				}), pad, (prompt) => {
					const btn = this.mapEl.querySelector("[data-action=\"anchor-interact\"]");
					if (!btn) return;
					btn.hidden = !prompt;
					if (prompt) btn.textContent = prompt;
				});
			}
		} else {
			this.anchorScene?.destroy();
			this.anchorScene = null;
			this.mapEl.innerHTML = renderStarMap(this.state, this.activeSystemNodeId, now, this.viewport.getZoom(), selection);
		}
		this.mapEdgeEl.innerHTML = renderMapEdgeControls(this.state, this.activeSystemNodeId, this.viewport.getZoom());
		this.viewport.applyToStage();
		this.syncVisualShipFromState(false);
		this.ensureShipAnimationLoop();
		this.ensureCraftAnimationLoop();
		this.renderOverlayLayer(now);
	}
	renderAnchorHome() {
		return `<section class="anchor-world-view" aria-label="Anchor district">
      <div class="anchor-world-canvas-wrap"><canvas id="anchor-scene-canvas" aria-label="Walkable Anchor district. Use arrow keys, WASD, touch pad, or tap to walk."></canvas></div>
      <div class="anchor-float-top">
        <details class="anchor-district-picker">
          <summary><span class="anchor-picker-kicker">ANCHOR</span><span id="anchor-district-name">${escapeHtml(anchorDistrictChoices().find(([id]) => id === this.anchorDistrictId)?.[1] ?? "Lower Port")}</span></summary>
          <nav class="anchor-district-choices" aria-label="Anchor districts">${anchorDistrictChoices().map(([id, name]) => `<button type="button" data-action="anchor-select-district" data-anchor-district="${id}" aria-current="${id === this.anchorDistrictId}">${name}</button>`).join("")}</nav>
        </details>
        <div id="anchor-life-hint" class="anchor-life-hint">${this.anchorLifeHint()}</div>
        <div class="anchor-float-actions">
          <button type="button" data-action="anchor-enter-interior">Home</button>
          <button type="button" data-action="anchor-workshop">Workshop</button>
          <button type="button" data-action="anchor-leave-building" hidden>Exit</button>
          <button type="button" data-action="anchor-terminal" hidden>Terminal</button>
          <button type="button" data-action="anchor-customize" hidden>Decor</button>
          <button type="button" data-action="anchor-story">Ch. 01</button>
          <button type="button" data-action="anchor-toggle-zoom" aria-label="Toggle street zoom or overview">Overview</button>
          <button type="button" class="primary" data-action="leave-anchor-home">Space</button>
        </div>
      </div>
      <div class="anchor-trackpad" aria-label="Touch movement pad" role="group"><span class="surface-trackpad-knob"></span></div>
      <button type="button" class="primary anchor-interact-btn" data-action="anchor-interact" hidden></button>
      <div id="anchor-panel" class="anchor-panel" role="dialog" aria-modal="true" aria-label="Anchor interaction" hidden></div>
    </section>`;
	}
	anchorLifeHint() {
		const quest = this.state.anchorProgress.life?.quest;
		const launched = this.state.anchorProgress.story.completed || Boolean(this.state.anchorProgress.story.flags.launched);
		const elenar = anchorNpcPositions(this.state.calendar.simTimeMs).find((npc) => npc.id === "elenar");
		const district = anchorDistrictChoices().find(([id]) => id === elenar?.district)?.[1] ?? "Lower Port";
		if (!launched) return `Ch. 01 · Elenar in ${district}`;
		if (quest === "accepted") return "Inspect the bench inside Elenar’s workshop";
		if (quest === "checked") return `Report back to Elenar in ${district}`;
		if (quest === "complete") return `Elenar in ${district} · Check home terminal`;
		return `Elenar in ${district}`;
	}
	closeAnchorPanel() {
		this.anchorPanel = null;
		const panel = this.mapEl.querySelector("#anchor-panel");
		if (panel) {
			panel.hidden = true;
			panel.innerHTML = "";
		}
		this.mapEl.querySelector("#anchor-scene-canvas")?.focus();
	}
	updateAnchorInteriorHeading() {
		const heading = this.mapEl.querySelector("#anchor-district-name");
		if (heading) heading.textContent = this.anchorScene?.buildingLabel ?? (this.anchorScene?.inWorkshop ? "Elenar’s Workshop" : this.anchorScene?.inHome ? "Home Alley" : anchorDistrictChoices().find(([id]) => id === this.anchorDistrictId)?.[1] ?? "Anchor");
		const root = this.mapEl.querySelector(".anchor-world-view");
		if (root) root.classList.toggle("anchor-in-room", Boolean(this.anchorScene?.inHome || this.anchorScene?.inWorkshop || this.anchorScene?.buildingLabel));
		const zoomBtn = this.mapEl.querySelector("[data-action=\"anchor-toggle-zoom\"]");
		if (zoomBtn) zoomBtn.hidden = Boolean(this.anchorScene?.inHome || this.anchorScene?.inWorkshop || this.anchorScene?.buildingLabel);
	}
	syncAnchorBuildingControls() {
		const inside = Boolean(this.anchorScene?.buildingLabel);
		for (const action of [
			"anchor-enter-interior",
			"anchor-workshop",
			"anchor-terminal",
			"anchor-leave-building"
		]) {
			const button = this.mapEl.querySelector(`[data-action="${action}"]`);
			if (!button) continue;
			if (action === "anchor-leave-building") button.hidden = !inside;
			else if (inside) button.hidden = true;
			else if (action === "anchor-enter-interior") button.hidden = false;
		}
	}
	renderSurface() {
		if (!this.surfaceView) return;
		const { nodeId, poiId } = this.surfaceView;
		const poi = this.state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((item) => item.id === poiId);
		if (!poi) {
			this.leaveSurface();
			return;
		}
		if (!this.surfaceScene) {
			this.mapEl.innerHTML = `<section class="planet-surface-view" aria-label="Planetary surface">
        <header><div><div class="popup-kicker">PLANETARY EXPEDITION</div><h1>${escapeHtml(poi.name)}</h1><p>WASD / arrows · click or tap terrain · drag the touch pad to walk</p></div>
        <button class="primary" data-action="surface-exit">Return to orbit</button></header>
        <div class="surface-canvas-wrap"><div class="surface-playfield"><canvas id="planet-surface-canvas" aria-label="Scrollable planetary terrain"></canvas>
          <div class="surface-trackpad" aria-label="Touch movement pad" role="group"><span class="surface-trackpad-knob"></span></div>
        </div></div>
        <div id="surface-operations" class="surface-operations"></div></section>`;
			const canvas = this.mapEl.querySelector("#planet-surface-canvas");
			if (canvas) this.surfaceScene = new PlanetSurfaceScene(canvas, poi, this.state.sector.seed, () => this.renderSurfaceOperations(), nodeId, this.state.surfaceVisit, (position) => {
				this.state.surfaceVisit = {
					nodeId,
					poiId,
					...position
				};
			}, this.mapEl.querySelector(".surface-trackpad"));
		}
		this.renderSurfaceOperations();
	}
	renderSurfaceOperations() {
		if (!this.surfaceView || !this.surfaceScene) return;
		const { nodeId, poiId } = this.surfaceView;
		const poi = this.state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((item) => item.id === poiId);
		const panel = this.mapEl.querySelector("#surface-operations");
		if (!poi || !panel) return;
		const rigs = getSurfaceRigs(poi);
		const known = surfaceSites(poi, this.state.sector.seed, nodeId).filter((site) => site.kind === "outpost" ? Boolean(poi.explored) : poi.deposits?.some((deposit) => deposit.id === site.id && (deposit.surveyState === "surveyed" && !deposit.depleted || rigs.some((rig) => rig.depositId === deposit.id))));
		this.surfaceScene.setSites(known.map((site) => ({
			...site,
			rig: rigs.some((rig) => rig.depositId === site.id)
		})));
		const needsScan = !poi.explored || (poi.deposits ?? []).some((deposit) => !deposit.depleted && deposit.surveyState !== "surveyed");
		panel.innerHTML = `<div class="surface-operations-head"><div><strong>Surface ops</strong> <span class="surface-hint">${escapeHtml(needsScan ? "Next step · Scan terrain to uncover mineral veins and outpost sites." : rigs.length > 0 ? `${rigs.length} active rig${rigs.length === 1 ? "" : "s"} running · Walk close to collect or upgrade.` : known.length ? "Walk to a site to collect samples or deploy a mining rig." : "No active veins remaining on this surface.")}</span></div><button class="primary" data-action="surface-scan" ${needsScan ? "" : "disabled"}>${needsScan ? "Scan terrain" : "Scanned"}</button></div>
      ${known.length ? known.map((site) => {
			const deposit = poi.deposits?.find((item) => item.id === site.id);
			const rig = rigs.find((item) => item.depositId === site.id);
			const label = site.kind === "outpost" ? poi.hub?.outpostSettled ? "Your outpost" : poi.hasCommercialInfrastructure ? "Commercial hub · outpost site" : "Outpost site" : `${getGoodDef(deposit.resourceId).name} · ${deposit.remainingQuantity} left`;
			const near = this.surfaceScene.isNear(site.id);
			const fillPct = rig ? Math.min(100, Math.round(rig.stored / 40 * 100)) : 0;
			return `<div class="surface-site"><div class="surface-site-main"><span>${escapeHtml(label)}</span>${rig ? `<div class="rig-buffer-wrap"><div class="rig-buffer-bar"><i data-rig-bar="${escapeHtml(site.id)}" style="width:${fillPct}%"></i></div><small data-rig-readout="${escapeHtml(site.id)}"></small></div>` : ""}</div><div class="surface-site-actions"><button data-action="surface-walk" data-site="${escapeHtml(site.id)}">Walk here</button>
          ${near && site.kind === "deposit" ? `<button class="primary" data-action="surface-collect" data-site="${escapeHtml(site.id)}">Collect sample</button>` : ""}
          ${near && deposit && !rig && !deposit.depleted && deposit.suitableFacilityTypes.includes("mine") ? `<button class="primary" data-action="rig-deploy" data-site="${escapeHtml(site.id)}">Deploy rig</button>` : ""}
          ${rig && near ? `<button data-action="rig-toggle" data-site="${escapeHtml(site.id)}">${rig.enabled ? "Pause" : "Resume"}</button>
            <button data-action="rig-upgrade" data-site="${escapeHtml(site.id)}" ${rig.tier >= 4 ? "disabled" : ""}>Upgrade</button>
            <button class="primary" data-action="rig-collect" data-site="${escapeHtml(site.id)}">Collect</button><button data-action="rig-recover" data-site="${escapeHtml(site.id)}">Recover</button>` : ""}
          ${near && site.kind === "outpost" && !poi.hub?.outpostSettled ? `<button class="primary" data-action="surface-settle">Settle (${INITIAL_PRICES.outpost.settleCredits} CR)</button>` : ""}</div>
          ${rig ? `<small class="surface-site-note">${poi.hub?.outpostSettled ? "Feeds outpost storage automatically · overflow stays in rig." : "Buffered in rig · settle an outpost to automate pickup."}${near ? " · Recover loses upgrades." : ""}</small>` : near && deposit && !rig && !deposit.depleted && deposit.suitableFacilityTypes.includes("mine") ? `<small class="surface-site-note">Requires a Surface Mining Rig in your ship hold.</small>` : near && site.kind === "outpost" && !poi.hub?.outpostSettled ? `<small class="surface-site-note">Costs ${INITIAL_PRICES.outpost.settleCredits} CR · ${INITIAL_PRICES.outpost.settleRations} rations · ${INITIAL_PRICES.outpost.settleWater} water</small>` : ""}</div>`;
		}).join("") : `<p class="surface-site-note">${needsScan ? "Scan to locate mineral deposits and settlement sites." : "No active sites detected."}</p>`}`;
		this.updateRigReadout();
	}
	updateRigReadout() {
		if (!this.surfaceView) return;
		const { nodeId, poiId } = this.surfaceView;
		const poi = this.state.sector.nodes.find((n) => n.id === nodeId)?.system?.pois.find((p) => p.id === poiId);
		for (const label of this.mapEl.querySelectorAll("[data-rig-readout]")) {
			const rig = poi && getSurfaceRigs(poi).find((item) => item.depositId === label.dataset.rigReadout);
			if (rig) label.textContent = `Mk.${rig.tier} · ${RIG_RATES[rig.tier]}/min · ${rig.stored}/40 stored${rig.enabled ? "" : " · paused"}${rig.stored >= 40 ? " · full" : ` · ${Math.floor(rig.progress * 100)}%`}`;
		}
		for (const bar of this.mapEl.querySelectorAll("[data-rig-bar]")) {
			const rig = poi && getSurfaceRigs(poi).find((item) => item.depositId === bar.dataset.rigBar);
			if (rig) bar.style.width = `${Math.min(100, Math.round(rig.stored / 40 * 100))}%`;
		}
	}
	leaveSurface() {
		window.clearTimeout(this.surfaceLaunchTimer);
		this.surfaceLaunchTimer = 0;
		delete this.state.surfaceVisit;
		this.persistState();
		this.surfaceScene?.destroy();
		this.surfaceScene = null;
		this.surfaceView = null;
		this.renderAll();
	}
	beginSurfaceLaunch() {
		if (!this.surfaceView || this.surfaceLaunchTimer) return;
		const view = this.mapEl.querySelector(".planet-surface-view");
		if (!view || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.leaveSurface();
			return;
		}
		view.classList.add("surface-launching");
		this.surfaceLaunchTimer = window.setTimeout(() => this.leaveSurface(), 650);
	}
	renderAnchorPanel() {
		const panel = this.mapEl.querySelector("#anchor-panel");
		if (!panel || !this.anchorPanel) return;
		const escape = (value) => value.replace(/[&<>"']/g, (c) => ({
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			"\"": "&quot;",
			"'": "&#39;"
		})[c] || c);
		const fmtText = (value) => escape(value).replace(/\n+/g, "</p><p>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
		let body = "";
		if (this.anchorPanel === "terminal") {
			const letter = getElenarLetter(this.state);
			body = `${renderSceneBanner("workshop", "Home Alley · Terminal", "Home Terminal", "Ship cargo locker and messages from Elenar")}
        <div class="elenar-letter">
          <div class="story-dialogue-layout">
            ${renderPortraitFrame("Elenar", "sm")}
            <div class="story-dialogue-text">
              <div class="story-speaker-line"><strong>From Elenar</strong><span>${escape(letter.stamp)}</span></div>
              <div class="elenar-letter-subject">${escape(letter.subject)}</div>
              <p>${fmtText(letter.body)}</p>
            </div>
          </div>
        </div>
        <h3>Cargo Locker</h3>
        <div class="anchor-inventory">${GOODS_LIST.map((good) => {
				const cargo = this.state.cargo[good.id] || 0, locker = this.state.anchorProgress.locker[good.id] || 0;
				const free = cargo - (this.state.shipReservedCargo[good.id] || 0);
				if (!cargo && !locker) return "";
				return `<div class="anchor-inventory-row"><span><strong>${escape(good.name)}</strong><small>Ship ${cargo} · Locker ${locker}</small></span><button data-action="anchor-store" data-good="${good.id}" ${free < 1 ? "disabled" : ""}>Store 1</button><button data-action="anchor-retrieve" data-good="${good.id}" ${locker < 1 ? "disabled" : ""}>Retrieve 1</button></div>`;
			}).join("") || "<p class=\"dim\">Locker is empty. Keep spare gear dry between runs.</p>"}</div>`;
		} else if (this.anchorPanel === "npc") {
			const npc = ANCHOR_NPCS[this.anchorNpc], life = this.state.anchorProgress.life;
			const lineIdx = this.anchorNpc === "elenar" ? life.quest === "checked" ? 1 : life.quest === "complete" ? 2 : 0 : 0;
			body = `${renderSceneBanner(this.anchorNpc === "elenar" ? "workshop" : "launchpad", npc.role, npc.name, `Trust · ${life.relationships[this.anchorNpc] ?? 0}/100`)}
        <div class="story-dialogue-layout">
          ${renderPortraitFrame(npc.name)}
          <div class="story-dialogue-text">
            <p>${fmtText(npc.lines[lineIdx] ?? npc.lines[0])}</p>
          </div>
        </div>
        <div class="anchor-story-choices">
          ${this.anchorNpc === "elenar" && life.quest === "available" ? "<button class=\"primary\" data-action=\"anchor-life\" data-life=\"accept\">Accept workshop check</button>" : ""}
          ${this.anchorNpc === "elenar" && life.quest === "checked" ? "<button class=\"primary\" data-action=\"anchor-life\" data-life=\"report\">Take Survey Kit + 75 CR</button><button data-action=\"anchor-life\" data-life=\"report_cash\">Take 125 CR</button>" : ""}
        </div>
        ${life.quest === "accepted" ? "<p class=\"next-step-strip\">Next step · Inspect the assembly bench inside Elenar’s workshop.</p>" : ""}`;
		} else if (this.anchorPanel === "customize") {
			const life = this.state.anchorProgress.life;
			body = `${renderSceneBanner("workshop", "Home Alley · Quarters", "Home Furnishings", `Level ${1 + Math.floor(life.xp / 100)} · ${life.xp} XP`)}
        <h3>Lighting &amp; Finish</h3><div class="anchor-story-choices">${[
				"standard",
				"amber",
				"teal"
			].map((decor) => `<button data-action="anchor-life" data-life="${decor}" ${life.decor === decor ? "disabled" : ""}>${decor}</button>`).join("")}</div>
        <h3>Floor Item</h3><div class="anchor-story-choices">${[
				"none",
				"plant",
				"lamp",
				"rug"
			].map((item) => `<button data-action="anchor-life" data-life="${item}" ${(life.furniture ?? "none") === item ? "disabled" : ""}>${item}</button>`).join("")}</div>
        ${life.quest === "complete" ? `<div class="anchor-gear-row"><p>Gear · ${life.equipment === "survey_kit" ? "Survey Kit (2× surface samples)" : "Standard gear"}</p>${life.kitUnlocked ? "<button data-action=\"anchor-life\" data-life=\"equip\">Switch gear</button>" : "<button data-action=\"anchor-life\" data-life=\"buy_kit\">Buy Survey Kit · 100 CR</button>"}</div>` : ""}`;
		} else {
			const story = anchorStory(this.state), scene = story.scene(), node = story.node();
			const locLabel = (scene.locationId || "Anchor").replace(/([a-z])([A-Z])/g, "$1 $2");
			if (this.state.anchorProgress.story.completed) body = `${renderSceneBanner("launchpad", "Chapter 01 · Complete", "Before the Launch", "Anchor stays behind in the rain, light burning in Bay 4.")}
          <div class="story-dialogue-layout">
            ${renderPortraitFrame("Pilot")}
            <div class="story-dialogue-text"><p>Your ship is cleared for deep space. Come back to Anchor whenever you want to check the locker or read new notes from Elenar.</p></div>
          </div>`;
			else if (scene.type === "cinematic") body = `${renderSceneBanner(scene.locationId, `Chapter 01 · ${locLabel}`, "Before the Launch")}
          <div class="story-dialogue-layout">
            ${renderPortraitFrame("Pilot")}
            <div class="story-dialogue-text"><p>${fmtText(scene.cameraCue || "")}</p></div>
          </div>
          <div class="anchor-story-choices"><button class="primary" data-action="anchor-story-next">Continue</button><button data-action="anchor-story-next">Skip scene</button></div>`;
			else if (node) {
				const showPortrait = node.speaker === "Elenar" || node.speaker === "Kael" || node.speaker === "Pilot";
				body = `${renderSceneBanner(scene.locationId, `Chapter 01 · ${locLabel}`, node.speaker)}
          <div class="${showPortrait ? "story-dialogue-layout" : "story-narration-block"}">
            ${showPortrait ? renderPortraitFrame(node.speaker) : ""}
            <div class="story-dialogue-text"><p>${fmtText(node.text)}</p></div>
          </div>
          <div class="anchor-story-choices">${node.choices?.length ? node.choices.map((choice, index) => `<button class="${index === 0 ? "primary" : ""}" data-action="anchor-story-choice" data-choice="${index}">${escape(choice.text)}</button>`).join("") : "<button class=\"primary\" data-action=\"anchor-story-next\">Continue</button>"}</div>`;
			}
			if (scene.id === "lantern_quarter" && !this.state.anchorProgress.story.completed) body += "<button class=\"story-skip-link\" data-action=\"anchor-story-skip\">Skip optional visit</button>";
		}
		panel.innerHTML = `<div class="anchor-panel-card"><button class="anchor-panel-close" data-action="anchor-panel-close" aria-label="Close panel">Close</button>${body}</div>`;
		panel.hidden = false;
		panel.querySelector("button.primary, button:not(.anchor-panel-close)")?.focus();
	}
	leaveAnchorHome() {
		window.clearTimeout(this.anchorLaunchTimer);
		this.anchorLaunchTimer = 0;
		this.closeAnchorPanel();
		this.anchorHomeOpen = false;
		delete this.state.anchorProgress.visit;
		this.persistState();
		this.renderAll();
	}
	beginAnchorLaunch() {
		if (this.anchorLaunchTimer) return;
		const view = this.mapEl.querySelector(".anchor-world-view");
		if (!view || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.leaveAnchorHome();
			return;
		}
		view.classList.add("anchor-launching");
		this.anchorLaunchTimer = window.setTimeout(() => this.leaveAnchorHome(), 650);
	}
	showToast(msg) {
		this.toastEl.hidden = false;
		this.toastEl.textContent = msg;
		window.clearTimeout(this.toastTimer);
		this.toastTimer = window.setTimeout(() => {
			this.toastEl.hidden = true;
		}, 3400);
	}
	handleInput(ev) {
		const target = ev.target;
		if (!target) return;
		if (target.dataset.action === "music-volume") {
			const vol = Math.max(0, Math.min(1, Number(target.value) / 100));
			this.state.musicVolume = vol;
			musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
			this.persistState();
			const label = target.nextElementSibling;
			if (label) label.textContent = `${Math.round(vol * 100)}%`;
			return;
		}
		if (target.dataset.action === "trade-slider") {
			this.tradeSliderQty = Math.max(1, Math.min(15, Number(target.value) || 1));
			if (target.id === "cargo-quantity") {
				const actions = target.closest(".cargo-detail-actions");
				const amount = target.parentElement?.querySelector("b");
				if (amount) amount.textContent = String(this.tradeSliderQty);
				actions?.querySelectorAll("[data-cargo-max]").forEach((button) => {
					const quantity = Math.min(this.tradeSliderQty, Number(button.dataset.cargoMax));
					button.dataset.qty = String(quantity);
					button.textContent = `${button.dataset.cargoLabel} ${quantity}`;
				});
				return;
			}
			this.renderOverlayLayer();
		}
	}
	supportsDetailDrawer(popup) {
		if (!popup) return false;
		return popup.type === "crew" || popup.type === "fleet" || popup.type === "factions" || popup.type === "ship" || popup.type === "systemPoi" || popup.type === "cargo";
	}
	async saveToSlot(slotId, now = Date.now()) {
		try {
			const res = await saveSlot(this.state, now, slotId);
			await this.refreshSlotSummaries();
			const label = res.slotId.replace("slot-", "Slot ");
			this.showToast(res.persistent ? `Saved snapshot to ${label} (active slot unchanged: ${this.state.slotId.replace("slot-", "Slot ")}).` : `Saved snapshot to ${label} in session memory.`);
		} catch (err) {
			this.reportStorageError(`Could not save to ${slotId.replace("slot-", "Slot ")}`, err, true);
		}
	}
	async switchSaveSlot(slotId) {
		const switchNow = Date.now();
		try {
			await saveSlot(this.state, switchNow);
			const nextState = await loadSlot(slotId, switchNow);
			nextState.lastTick = switchNow;
			await setActiveSlotId(slotId);
			this.state = nextState;
			this.activeSystemNodeId = null;
			this.lastMapSelection = null;
			this.shipTab = "power";
			this.codexTab = "discoveries";
			this.tradeSliderQty = 1;
			this.marketSide = "buy";
			this.selectedMarketGoodId = null;
			this.marketTradeQty = 1;
			this.marketFeedback = null;
			this.eventFilters = {
				severity: "all",
				category: "all",
				cycle: "all"
			};
			this.stopShipAnimationLoop();
			this.visualShipPos = null;
			this.ui.closeToMap(this.state);
			this.viewport.reset();
			fx.setVfxEnabled(this.state.vfxEnabled);
			musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
			await this.refreshSlotSummaries();
			this.renderAll(switchNow);
			const knownCount = this.state.sector.nodes.filter((n) => n.revealed).length;
			const curNode = this.state.sector.nodes.find((n) => n.id === this.state.currentNodeId) || this.state.sector.nodes[0];
			const locLabel = knownCount <= 1 && this.state.sector.depth === 1 ? curNode?.name || "Helios Anchor" : this.state.sector.name;
			this.showToast(`Loaded ${slotId.replace("slot-", "Slot ")} (${locLabel}).`);
		} catch (err) {
			await this.refreshSlotSummaries();
			this.reportStorageError(`Could not switch to ${slotId.replace("slot-", "Slot ")}`, err, true);
		}
	}
	async wipeSaveSlot(slotId) {
		const now = Date.now();
		try {
			const fresh = createFreshState(slotId, now);
			if (slotId === this.state.slotId) {
				const preserved = {
					sfxEnabled: this.state.sfxEnabled,
					vfxEnabled: this.state.vfxEnabled,
					musicEnabled: this.state.musicEnabled,
					musicTrack: this.state.musicTrack,
					musicVolume: this.state.musicVolume
				};
				await deleteSlot(slotId);
				Object.assign(fresh, preserved);
				await saveSlot(fresh, now);
				this.state = fresh;
				this.activeSystemNodeId = null;
				this.shipTab = "power";
				this.codexTab = "discoveries";
				this.tradeSliderQty = 1;
				this.marketSide = "buy";
				this.selectedMarketGoodId = null;
				this.marketTradeQty = 1;
				this.marketFeedback = null;
				this.eventFilters = {
					severity: "all",
					category: "all",
					cycle: "all"
				};
				this.stopShipAnimationLoop();
				this.visualShipPos = null;
				this.viewport.reset();
				fx.setVfxEnabled(this.state.vfxEnabled);
				musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
				fx.triggerWarpStreak();
			} else await deleteSlot(slotId);
			this.ui.closeToMap(this.state);
			await this.refreshSlotSummaries();
			this.renderAll(now);
			this.showToast(`Wiped ${slotId.replace("slot-", "Slot ")} — fresh frontier initialized at 0 CR.`);
		} catch (err) {
			await this.refreshSlotSummaries();
			this.reportStorageError(`Could not wipe ${slotId.replace("slot-", "Slot ")}`, err, true);
		}
	}
	async resetCurrentGame() {
		const now = Date.now();
		const slotId = this.state.slotId;
		const prefs = {
			sfxEnabled: this.state.sfxEnabled,
			vfxEnabled: this.state.vfxEnabled,
			musicEnabled: this.state.musicEnabled,
			musicTrack: this.state.musicTrack,
			musicVolume: this.state.musicVolume
		};
		try {
			await deleteSlot(slotId);
			const fresh = createFreshState(slotId, now);
			Object.assign(fresh, prefs);
			await saveSlot(fresh, now);
			this.state = fresh;
			this.activeSystemNodeId = null;
			this.shipTab = "power";
			this.codexTab = "discoveries";
			this.tradeSliderQty = 1;
			this.marketSide = "buy";
			this.selectedMarketGoodId = null;
			this.marketTradeQty = 1;
			this.marketFeedback = null;
			this.eventFilters = {
				severity: "all",
				category: "all",
				cycle: "all"
			};
			this.stopShipAnimationLoop();
			this.visualShipPos = null;
			this.lastMapSelection = null;
			this.ui.closeToMap(this.state);
			this.viewport.reset();
			fx.setVfxEnabled(this.state.vfxEnabled);
			musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
			await this.refreshSlotSummaries();
			this.renderAll(now);
			this.showToast("Game reset — fresh frontier started with 0 credits and empty holds.");
		} catch (err) {
			await this.refreshSlotSummaries();
			this.reportStorageError("Could not reset game", err, true);
		}
	}
	handleMapLongPress(ev) {
		if (this.ui.isCriticalLocked(this.state)) {
			this.showToast("Acknowledge critical alerts to resume command.");
			return;
		}
		const now = Date.now();
		const hitActionEl = ev.target?.closest?.("[data-action]");
		if (hitActionEl?.dataset.action === "select-flagship") {
			fx.playTone("scan", this.state.sfxEnabled);
			const sel = { kind: "flagship" };
			this.lastMapSelection = sel;
			this.ui.selectContext(sel, this.state);
			this.syncOverlayHistoryState();
			this.renderAll(now);
			return;
		}
		if (hitActionEl?.dataset.action === "select-node") {
			const nodeId = Number(hitActionEl.dataset.node ?? 0);
			fx.playTone("scan", this.state.sfxEnabled);
			const sel = {
				kind: "node",
				nodeId
			};
			this.lastMapSelection = sel;
			this.ui.selectContext(sel, this.state);
			this.syncOverlayHistoryState();
			this.renderAll(now);
			return;
		}
		if (hitActionEl?.dataset.action === "select-neighbor") {
			const markerId = hitActionEl.dataset.marker ?? "";
			fx.playTone("scan", this.state.sfxEnabled);
			const sel = {
				kind: "neighbor",
				markerId
			};
			this.lastMapSelection = sel;
			this.ui.selectContext(sel, this.state);
			this.syncOverlayHistoryState();
			this.renderAll(now);
			return;
		}
		if (hitActionEl?.dataset.action === "select-poi") {
			const nodeId = Number(hitActionEl.dataset.node ?? 0);
			const poiId = hitActionEl.dataset.poi ?? "";
			fx.playTone("scan", this.state.sfxEnabled);
			const sel = {
				kind: "poi",
				nodeId,
				poiId
			};
			this.lastMapSelection = sel;
			this.ui.selectContext(sel, this.state);
			this.syncOverlayHistoryState();
			this.renderAll(now);
			return;
		}
		if (this.activeSystemNodeId === null) {
			const nearestNode = this.state.sector.nodes.filter((n) => n.revealed).find((n) => Math.hypot(n.x - ev.worldX, n.y - ev.worldY) <= n.size + 18);
			if (nearestNode) {
				fx.playTone("scan", this.state.sfxEnabled);
				const sel = {
					kind: "node",
					nodeId: nearestNode.id
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			const nearestMarker = (this.state.sector.neighborMarkers || []).filter((m) => m.discovered).find((m) => Math.hypot(m.x - ev.worldX, m.y - ev.worldY) <= 20);
			if (nearestMarker) {
				fx.playTone("scan", this.state.sfxEnabled);
				const sel = {
					kind: "neighbor",
					markerId: nearestMarker.id
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
		} else {
			const sysNode = this.state.sector.nodes.find((n) => n.id === this.activeSystemNodeId);
			const nearestPoi = sysNode?.system?.pois.filter((p) => !p.consumed).find((p) => Math.hypot(p.x - ev.worldX, p.y - ev.worldY) <= (p.kind === "moon" ? 11 : Math.max(13, p.size + 5)));
			if (sysNode && nearestPoi) {
				fx.playTone("scan", this.state.sfxEnabled);
				const sel = {
					kind: "poi",
					nodeId: sysNode.id,
					poiId: nearestPoi.id
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
		}
		fx.playTone("scan", this.state.sfxEnabled);
		const sel = this.activeSystemNodeId !== null ? {
			kind: "empty",
			nodeId: this.activeSystemNodeId,
			worldX: Math.round(ev.worldX),
			worldY: Math.round(ev.worldY)
		} : {
			kind: "empty",
			worldX: Math.round(ev.worldX),
			worldY: Math.round(ev.worldY)
		};
		this.lastMapSelection = sel;
		this.ui.selectContext(sel, this.state);
		this.syncOverlayHistoryState();
		this.renderAll(now);
	}
	handleClick(ev) {
		if (this.mapEl.contains(ev.target) && this.viewport.shouldSuppressClick()) return;
		this.lastClick = {
			x: ev.clientX,
			y: ev.clientY
		};
		const targetEl = ev.target;
		if (targetEl?.classList.contains("overlay-backdrop") || targetEl === this.overlayLayerEl) {
			if (this.ui.isBlockingModalOpen()) {
				if (this.ui.isCriticalLocked(this.state)) {
					this.showToast("Acknowledge critical alerts to resume command.");
					return;
				}
				fx.playTone("click", this.state.sfxEnabled);
				this.lastMapSelection = null;
				this.ui.closeToMap(this.state);
				this.renderAll();
				return;
			}
		}
		const trigger = targetEl?.closest("[data-action]");
		if (!trigger) {
			if (this.anchorHomeOpen || this.surfaceView) return;
			if (targetEl && this.mapEl.contains(targetEl)) {
				const uiActive = this.ui.getActive();
				if (this.activeSystemNodeId !== null) {
					const pt = this.viewport.clientToWorld(ev.clientX, ev.clientY);
					const sel = {
						kind: "empty",
						nodeId: this.activeSystemNodeId,
						worldX: Math.round(pt.worldX),
						worldY: Math.round(pt.worldY)
					};
					fx.playTone("scan", this.state.sfxEnabled);
					this.lastMapSelection = sel;
					this.ui.selectContext(sel, this.state);
					this.syncOverlayHistoryState();
					this.renderAll();
					return;
				}
				if (uiActive.kind === "contextual" && uiActive.selection?.kind !== "empty") {
					fx.playTone("click", this.state.sfxEnabled);
					this.lastMapSelection = null;
					this.ui.closeToMap(this.state);
					this.renderAll();
					return;
				}
				if (uiActive.kind === "none" || uiActive.kind === "contextual" && uiActive.selection?.kind === "empty") {
					const pt = this.viewport.clientToWorld(ev.clientX, ev.clientY);
					const sel = {
						kind: "empty",
						worldX: Math.round(pt.worldX),
						worldY: Math.round(pt.worldY)
					};
					fx.playTone("scan", this.state.sfxEnabled);
					this.lastMapSelection = sel;
					this.ui.selectContext(sel, this.state);
					this.syncOverlayHistoryState();
					this.renderAll();
				}
			}
			return;
		}
		const action = trigger.dataset.action;
		const now = Date.now();
		switch (action) {
			case "enter-anchor-home":
				this.anchorHomeOpen = true;
				this.ui.closeToMap(this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			case "land-surface": {
				const nodeId = Number(trigger.dataset.node), poiId = trigger.dataset.poi ?? "";
				if (!canLandOnSurface(this.state, nodeId, poiId)) {
					this.showToast("Approach the planet before landing.");
					return;
				}
				this.surfaceView = {
					nodeId,
					poiId
				};
				this.state.surfaceVisit = {
					nodeId,
					poiId,
					x: 28,
					y: 111
				};
				this.ui.closeToMap(this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "surface-exit":
				this.beginSurfaceLaunch();
				return;
			case "surface-walk":
				this.surfaceScene?.goTo(trigger.dataset.site ?? "");
				return;
			case "surface-scan":
				if (!this.surfaceView) return;
				this.applyOutcomes([exploreCelestialBody(this.state, this.surfaceView.nodeId, this.surfaceView.poiId, now)]);
				return;
			case "surface-collect":
				if (!this.surfaceView || !this.surfaceScene?.isNear(trigger.dataset.site ?? "")) return;
				this.applyOutcomes([collectSurfaceSample(this.state, this.surfaceView.nodeId, this.surfaceView.poiId, trigger.dataset.site ?? "", now)]);
				return;
			case "surface-settle":
				if (!this.surfaceView || !this.surfaceScene?.isNear("outpost")) return;
				this.applyOutcomes([settlePlanetOutpost(this.state, this.surfaceView.nodeId, this.surfaceView.poiId, now)]);
				return;
			case "rig-deploy":
			case "rig-upgrade":
			case "rig-toggle":
			case "rig-collect":
			case "rig-recover": {
				if (!this.surfaceView || !this.surfaceScene) return;
				const { nodeId, poiId } = this.surfaceView;
				const site = trigger.dataset.site ?? "";
				if (!this.surfaceScene.isNear(site)) return;
				this.syncSimulationBeforeFlightAction(now);
				const result = action === "rig-deploy" ? deploySurfaceRig(this.state, nodeId, poiId, site) : manageSurfaceRig(this.state, nodeId, poiId, action.slice(4), site);
				this.showToast(result.message);
				if (result.ok) {
					this.persistState(now);
					this.renderSurfaceOperations();
				}
				return;
			}
			case "leave-anchor-home":
				this.beginAnchorLaunch();
				return;
			case "anchor-select-district": {
				const districtId = trigger.dataset.anchorDistrict;
				const picker = this.mapEl.querySelector(".anchor-district-picker");
				if (picker) picker.open = false;
				if (districtId && anchorDistrictChoices().some(([id]) => id === districtId)) this.anchorScene?.setDistrict(districtId);
				return;
			}
			case "anchor-toggle-zoom": {
				if (!this.anchorScene) return;
				const mode = this.anchorScene.toggleZoom();
				trigger.textContent = mode === "overview" ? "Street" : "Overview";
				this.mapEl.querySelector(".anchor-world-view")?.classList.toggle("anchor-overview-mode", mode === "overview");
				return;
			}
			case "anchor-interact":
				this.anchorScene?.interactNearby();
				return;
			case "anchor-enter-interior": {
				if (!this.anchorScene || this.anchorScene.activeDistrict !== "center") return;
				if (this.anchorScene.inHome && !this.anchorScene.inWorkshop) this.anchorScene.leaveHome();
				else this.anchorScene.enterHome();
				trigger.textContent = this.anchorScene.inHome ? "Leave Home" : "Home";
				const terminal = this.mapEl.querySelector("[data-action=\"anchor-terminal\"]");
				if (terminal) terminal.hidden = !this.anchorScene.inHome;
				const customize = this.mapEl.querySelector("[data-action=\"anchor-customize\"]");
				if (customize) customize.hidden = !this.anchorScene.inHome || this.anchorScene.inWorkshop;
				const workshop = this.mapEl.querySelector("[data-action=\"anchor-workshop\"]");
				if (workshop) workshop.textContent = "Workshop";
				this.updateAnchorInteriorHeading();
				return;
			}
			case "anchor-workshop": {
				if (!this.anchorScene || this.anchorScene.activeDistrict !== "center") return;
				if (this.anchorScene.inWorkshop) this.anchorScene.leaveHome();
				else this.anchorScene.enterHome(true);
				trigger.textContent = this.anchorScene.inWorkshop ? "Leave Workshop" : "Workshop";
				const home = this.mapEl.querySelector("[data-action=\"anchor-enter-interior\"]");
				if (home) home.textContent = "Home";
				const terminal = this.mapEl.querySelector("[data-action=\"anchor-terminal\"]");
				if (terminal) terminal.hidden = true;
				const customize = this.mapEl.querySelector("[data-action=\"anchor-customize\"]");
				if (customize) customize.hidden = true;
				this.updateAnchorInteriorHeading();
				return;
			}
			case "anchor-leave-building": {
				this.anchorScene?.leaveHome();
				const workshop = this.mapEl.querySelector("[data-action=\"anchor-workshop\"]");
				if (workshop) workshop.hidden = this.anchorDistrictId !== "center";
				this.syncAnchorBuildingControls();
				this.updateAnchorInteriorHeading();
				return;
			}
			case "anchor-terminal":
			case "anchor-story":
				this.anchorPanel = action === "anchor-terminal" ? "terminal" : "story";
				this.renderAnchorPanel();
				return;
			case "anchor-customize":
				if (!this.anchorScene?.inHome || this.anchorScene.inWorkshop) return;
				this.anchorPanel = "customize";
				this.renderAnchorPanel();
				return;
			case "anchor-life": {
				const choice = trigger.dataset.life ?? "";
				if (!(this.anchorPanel === "npc" ? this.anchorNpc === "elenar" && [
					"accept",
					"report",
					"report_cash"
				].includes(choice) : this.anchorPanel === "customize" && Boolean(this.anchorScene?.inHome) && !this.anchorScene?.inWorkshop && [
					"standard",
					"amber",
					"teal",
					"equip",
					"buy_kit",
					"none",
					"plant",
					"lamp",
					"rug"
				].includes(choice))) return;
				this.showToast(anchorLifeAction(this.state, choice, this.anchorNpc));
				this.persistState();
				this.anchorScene?.refreshEnvironment();
				this.renderAnchorPanel();
				return;
			}
			case "anchor-panel-close":
				this.closeAnchorPanel();
				return;
			case "anchor-store":
			case "anchor-retrieve": {
				const id = trigger.dataset.good;
				if (this.anchorPanel !== "terminal" || !GOODS_LIST.some((good) => good.id === id)) return;
				this.showToast(moveAnchorCargo(this.state, id, action === "anchor-store" ? "store" : "retrieve"));
				this.persistState(now);
				this.renderAnchorPanel();
				return;
			}
			case "anchor-story-next":
			case "anchor-story-choice":
			case "anchor-story-skip": {
				if (this.anchorPanel !== "story") return;
				const story = anchorStory(this.state);
				const previous = story.scene().id;
				if (action === "anchor-story-choice") story.choose(Number(trigger.dataset.choice));
				else if (action === "anchor-story-skip") story.skipOptional();
				else story.advance();
				this.state.anchorProgress.story = story.snapshot();
				this.persistState(now);
				if (this.state.anchorProgress.story.completed) {
					this.closeAnchorPanel();
					this.leaveAnchorHome();
					this.showToast("Chapter 01 complete. Welcome to space.");
					return;
				}
				if (previous !== story.scene().id) {
					const district = {
						PlayerHome: "center",
						ElenarWorkshop: "foundry",
						LanternQuarter: "lantern",
						LaunchPad: "south",
						Cockpit: "south"
					}[story.scene().locationId];
					if (district) this.anchorScene?.setDistrict(district).then(() => this.renderAnchorPanel());
				}
				this.renderAnchorPanel();
				return;
			}
			case "toggle-nav-menu":
				if (this.ui.isCriticalLocked(this.state)) {
					this.showToast("Acknowledge critical alerts to resume command.");
					return;
				}
				fx.playTone("click", this.state.sfxEnabled);
				this.lastMapSelection = null;
				this.ui.openNavMenu(this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			case "overlay-back":
				fx.playTone("click", this.state.sfxEnabled);
				this.ui.goBack(this.state);
				if (this.ui.getActive().kind === "none") this.lastMapSelection = null;
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			case "close-overlay":
			case "close-popup":
			case "close-drawer":
				if (this.ui.isCriticalLocked(this.state)) {
					this.showToast("Acknowledge critical alerts to resume command.");
					return;
				}
				fx.playTone("click", this.state.sfxEnabled);
				this.lastMapSelection = null;
				this.ui.closeToMap(this.state);
				this.renderAll(now);
				return;
			case "zoom-in":
				this.viewport.zoomBy(1.35);
				return;
			case "zoom-out":
				this.viewport.zoomBy(1 / 1.35);
				return;
			case "zoom-reset":
				this.viewport.reset();
				return;
			case "skip-warp-fx":
				this.warpBannerEl.hidden = true;
				return;
			case "select-flagship": {
				fx.playTone("click", this.state.sfxEnabled);
				const sel = { kind: "flagship" };
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "inspect-space": {
				fx.playTone("scan", this.state.sfxEnabled);
				if (this.activeSystemNodeId !== null) {
					const localPos = getFlagshipLocalPosition(this.state);
					const pt = clampSystemCoord(localPos.x + 48, localPos.y + 32);
					const sel = {
						kind: "empty",
						nodeId: this.activeSystemNodeId,
						worldX: Math.round(pt.x),
						worldY: Math.round(pt.y)
					};
					this.lastMapSelection = sel;
					this.ui.selectContext(sel, this.state);
					this.syncOverlayHistoryState();
					this.renderAll(now);
					return;
				}
				const shipPos = getFlagshipSectorPosition(this.state);
				const sel = {
					kind: "empty",
					worldX: Math.round(shipPos.x + 24),
					worldY: Math.round(shipPos.y + 18)
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "select-node": {
				fx.playTone("click", this.state.sfxEnabled);
				const nodeId = Number(trigger.dataset.node ?? 0);
				if (trigger.dataset.scope === "sector" && this.activeSystemNodeId !== null) {
					this.activeSystemNodeId = null;
					this.visualShipPos = null;
					this.viewport.reset();
				}
				const sel = {
					kind: "node",
					nodeId
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "select-neighbor": {
				fx.playTone("click", this.state.sfxEnabled);
				const sel = {
					kind: "neighbor",
					markerId: trigger.dataset.marker ?? ""
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "select-poi": {
				fx.playTone("click", this.state.sfxEnabled);
				const sel = {
					kind: "poi",
					nodeId: Number(trigger.dataset.node ?? 0),
					poiId: trigger.dataset.poi ?? ""
				};
				this.lastMapSelection = sel;
				this.ui.selectContext(sel, this.state);
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "warp-system": {
				this.syncSimulationBeforeFlightAction(now);
				const nodeId = Number(trigger.dataset.node ?? 0);
				const out = warpToSystem(this.state, nodeId, now);
				if (this.state.shipTravel?.toNodeId === nodeId) {
					this.activeSystemNodeId = null;
					this.visualShipPos = null;
					this.lastMapSelection = null;
					this.ui.closeToMap(this.state);
				}
				this.applyOutcomes([out]);
				this.ensureShipAnimationLoop();
				return;
			}
			case "warp-neighbor": {
				this.syncSimulationBeforeFlightAction(now);
				const markerId = trigger.dataset.marker ?? "";
				const out = warpToNeighborSector(this.state, markerId, now);
				if (out.sound !== "warn") {
					this.activeSystemNodeId = null;
					this.visualShipPos = null;
					this.lastMapSelection = null;
					this.ui.closeToMap(this.state);
					this.viewport.reset();
				}
				this.applyOutcomes([out]);
				return;
			}
			case "fly-poi": {
				this.syncSimulationBeforeFlightAction(now);
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				const out = flyToSystemPoi(this.state, nodeId, poiId, now);
				this.applyOutcomes([out]);
				this.ensureShipAnimationLoop();
				return;
			}
			case "fly-coords": {
				this.syncSimulationBeforeFlightAction(now);
				const nodeId = Number(trigger.dataset.node ?? -1);
				const targetX = Number(trigger.dataset.x);
				const targetY = Number(trigger.dataset.y);
				const out = flyToSystemCoordinates(this.state, nodeId, targetX, targetY, now);
				this.applyOutcomes([out]);
				this.ensureShipAnimationLoop();
				return;
			}
			case "cancel-local-flight": {
				this.syncSimulationBeforeFlightAction(now);
				const out = cancelLocalFlight(this.state, now);
				this.applyOutcomes([out]);
				return;
			}
			case "explore-celestial": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([exploreCelestialBody(this.state, nodeId, poiId, now)]);
				return;
			}
			case "transfer-good": {
				if (this.state.shipTravel) {
					this.showToast("Cargo transfers pause during warp transit.");
					return;
				}
				const fromKey = trigger.dataset.from ?? "";
				const toKey = trigger.dataset.to ?? "";
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? 1);
				this.applyOutcomes([transferCargoBetweenLocationsAction(this.state, fromKey, toKey, goodId, qty, false, now)]);
				return;
			}
			case "transfer-all": {
				if (this.state.shipTravel) {
					this.showToast("Cargo transfers pause during warp transit.");
					return;
				}
				const fromKey = trigger.dataset.from ?? "";
				const toKey = trigger.dataset.to ?? "";
				this.applyOutcomes([transferCargoBetweenLocationsAction(this.state, fromKey, toKey, null, 0, true, now)]);
				return;
			}
			case "select-cargo-target": {
				fx.playTone("click", this.state.sfxEnabled);
				const targetLoc = trigger.dataset.target ?? "";
				this.ui.updateActivePopup({
					type: "cargo",
					targetLoc
				});
				this.renderOverlayLayer(now);
				return;
			}
			case "start-activity": {
				const recipeId = trigger.dataset.recipe ?? "";
				const nodeId = Number(trigger.dataset.node ?? this.state.currentNodeId);
				const poiId = trigger.dataset.poi ? trigger.dataset.poi : void 0;
				const offset = Number(trigger.dataset.offset ?? 0);
				this.applyOutcomes([startFacilityActivityAction(this.state, recipeId, nodeId, poiId, offset, now)]);
				return;
			}
			case "cancel-activity": {
				const id = trigger.dataset.id ?? "";
				this.applyOutcomes([cancelActivityAction(this.state, id, now)]);
				return;
			}
			case "set-speed": {
				this.syncSimulationBeforeFlightAction(now);
				const speed = Number(trigger.dataset.speed ?? 1);
				this.applyOutcomes([setSimSpeedAction(this.state, speed)]);
				return;
			}
			case "set-offline-behavior": {
				const mode = trigger.dataset.mode === "wait" ? "wait" : "execute";
				this.applyOutcomes([setOfflineBehaviorAction(this.state, mode)]);
				return;
			}
			case "set-power-profile": {
				const profile = trigger.dataset.profile || "balanced";
				this.applyOutcomes([setPowerProfileAction(this.state, profile)]);
				return;
			}
			case "move-power-prio": {
				const mod = trigger.dataset.module;
				const dir = Number(trigger.dataset.dir) === -1 ? -1 : 1;
				this.applyOutcomes([reorderCustomPowerAction(this.state, mod, dir)]);
				return;
			}
			case "read-event":
				if (trigger.dataset.id) acknowledgeEvent(this.state, trigger.dataset.id);
				this.renderAll();
				this.persistState();
				return;
			case "ack-all-events":
				for (const event of this.state.events) acknowledgeEvent(this.state, event.id);
				this.applyOutcomes([{ toast: "Alerts marked read." }]);
				return;
			case "ack-critical": {
				const id = trigger.dataset.id ?? "all";
				this.applyOutcomes([acknowledgeCriticalEventAction(this.state, id)]);
				return;
			}
			case "filter-events-sev":
				fx.playTone("click", this.state.sfxEnabled);
				this.eventFilters.severity = trigger.dataset.val || "all";
				this.renderOverlayLayer(now);
				return;
			case "filter-events-cat":
				fx.playTone("click", this.state.sfxEnabled);
				this.eventFilters.category = trigger.dataset.val || "all";
				this.renderOverlayLayer(now);
				return;
			case "toggle-notif-pref": {
				const kind = trigger.dataset.kind;
				if (kind) this.applyOutcomes([toggleActivityNotificationPrefAction(this.state, kind)]);
				return;
			}
			case "dismiss-offline":
				this.applyOutcomes([dismissOfflineSummaryAction(this.state)]);
				return;
			case "set-ship-tab": {
				fx.playTone("click", this.state.sfxEnabled);
				const tab = trigger.dataset.tab;
				if (tab === "power" || tab === "modules" || tab === "facilities") {
					this.shipTab = tab;
					this.ui.updateActivePopup({
						type: "ship",
						tab
					});
					this.renderOverlayLayer(now);
				}
				return;
			}
			case "toggle-detail": {
				fx.playTone("click", this.state.sfxEnabled);
				const key = trigger.dataset.detail ?? "";
				const activePopup = this.ui.getActivePopup();
				if (key && this.supportsDetailDrawer(activePopup)) {
					const nextDetail = activePopup.detailId === key ? void 0 : key;
					if (activePopup.type === "cargo") this.tradeSliderQty = 1;
					this.ui.updateActivePopup({
						...activePopup,
						detailId: nextDetail
					});
					this.renderOverlayLayer(now);
					if (nextDetail) (this.overlayLayerEl?.querySelector?.(".detail-drawer"))?.scrollIntoView?.({
						block: "nearest",
						behavior: "smooth"
					});
				}
				return;
			}
			case "close-detail": {
				fx.playTone("click", this.state.sfxEnabled);
				const activePopup = this.ui.getActivePopup();
				if (this.supportsDetailDrawer(activePopup) && activePopup.detailId) {
					this.ui.updateActivePopup({
						...activePopup,
						detailId: void 0
					});
					this.renderOverlayLayer(now);
				}
				return;
			}
			case "step-slider": {
				fx.playTone("click", this.state.sfxEnabled);
				const delta = Number(trigger.dataset.delta ?? 0);
				this.tradeSliderQty = Math.max(1, Math.min(15, this.tradeSliderQty + delta));
				this.renderOverlayLayer(now);
				return;
			}
			case "open-popup": {
				fx.playTone("click", this.state.sfxEnabled);
				const kind = trigger.dataset.popup;
				const pushBack = trigger.dataset.pushBack === "true";
				if (kind === "ship") {
					const reqTab = trigger.dataset.tab;
					if (reqTab) this.shipTab = reqTab;
					this.ui.openPopup({
						type: "ship",
						tab: this.shipTab
					}, { pushBack });
				} else if (kind === "cargo") this.ui.openPopup({
					type: "cargo",
					targetLoc: trigger.dataset.target || void 0
				}, { pushBack });
				else if (kind === "factions" && (trigger.dataset.faction === "league" || trigger.dataset.faction === "guild")) this.ui.openPopup({
					type: "factions",
					detailId: `faction:${trigger.dataset.faction}`
				}, { pushBack });
				else if (kind === "codex") {
					const reqCodexTab = trigger.dataset.codexTab;
					if (reqCodexTab === "discoveries" || reqCodexTab === "feed" || reqCodexTab === "settings") this.codexTab = reqCodexTab;
					this.ui.openPopup({ type: "codex" }, { pushBack });
					this.refreshSlotSummaries();
				} else if (kind === "crew" || kind === "fleet" || kind === "factions" || kind === "jump" || kind === "cards" || kind === "calendar" || kind === "events" || kind === "criticalAlerts" || kind === "offlineSummary" || kind === "prototypeNote") this.ui.openPopup({ type: kind }, { pushBack });
				else return;
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "select-bay": {
				const bay = trigger.dataset.bay;
				if (bay) {
					fx.playTone("click", this.state.sfxEnabled);
					this.shipTab = "modules";
					this.ui.updateActivePopup({
						type: "ship",
						tab: "modules",
						selectedBay: bay,
						detailId: `bay:${bay}`
					});
					this.renderOverlayLayer(now);
				}
				return;
			}
			case "upgrade-ship-bay": {
				const key = trigger.dataset.key;
				this.applyOutcomes([upgradeShipBay(this.state, key, now)]);
				return;
			}
			case "upgrade-hull-tier":
				this.applyOutcomes([upgradeShipHullTier(this.state, now)]);
				return;
			case "repair-hull":
				this.applyOutcomes([repairShipHull(this.state, now)]);
				return;
			case "deploy-fleet":
			case "set-fleet-order":
				this.showToast("Fleet commissioning and orders unlock in Stage 5 once vessel revenue and upkeep are grounded.");
				return;
			case "assign-fleet-commander": {
				const fleetId = trigger.dataset.fleet ?? "";
				const crewId = trigger.dataset.crew ? trigger.dataset.crew : null;
				this.applyOutcomes([assignFleetCommander(this.state, fleetId, crewId, now)]);
				return;
			}
			case "repair-fleet": {
				const fleetId = trigger.dataset.fleet ?? "";
				this.applyOutcomes([repairFleetVessel(this.state, fleetId, now)]);
				return;
			}
			case "inspect-node": {
				fx.playTone("click", this.state.sfxEnabled);
				const nodeId = Number(trigger.dataset.node ?? 0);
				const pushBack = trigger.dataset.pushBack === "true";
				this.ui.openPopup({
					type: "node",
					nodeId
				}, { pushBack });
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "enter-system": {
				fx.playTone("scan", this.state.sfxEnabled);
				const nodeId = Number(trigger.dataset.node ?? 0);
				const node = this.state.sector.nodes.find((n) => n.id === nodeId);
				if (node && node.revealed && (node.entered || this.state.currentNodeId === nodeId)) {
					this.activeSystemNodeId = nodeId;
					this.visualShipPos = null;
					this.lastMapSelection = null;
					this.ui.closeToMap(this.state);
					this.viewport.reset();
					fx.triggerBurst(this.lastClick.x, this.lastClick.y, node.color, 16);
					this.renderAll(now);
					this.showToast(`Entered ${node.name} local system (${node.system.classification}).`);
				} else this.showToast("Warp to this system first before entering its system map.");
				return;
			}
			case "exit-system":
				fx.playTone("click", this.state.sfxEnabled);
				this.activeSystemNodeId = null;
				this.visualShipPos = null;
				this.lastMapSelection = null;
				this.ui.closeToMap(this.state);
				this.viewport.reset();
				this.renderAll(now);
				return;
			case "inspect-poi": {
				fx.playTone("click", this.state.sfxEnabled);
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const pushBack = trigger.dataset.pushBack === "true";
				const reqTab = trigger.dataset.tab || "overview";
				this.marketTradeQty = 1;
				this.marketFeedback = null;
				this.ui.openPopup({
					type: "systemPoi",
					nodeId,
					poiId,
					tradeTab: reqTab
				}, { pushBack });
				this.syncOverlayHistoryState();
				this.renderAll(now);
				return;
			}
			case "poi-tab": {
				fx.playTone("click", this.state.sfxEnabled);
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const tradeTab = trigger.dataset.tab || "overview";
				this.ui.updateActivePopup({
					type: "systemPoi",
					nodeId,
					poiId,
					tradeTab
				});
				this.renderOverlayLayer(now);
				return;
			}
			case "set-market-side":
				fx.playTone("click", this.state.sfxEnabled);
				this.marketSide = trigger.dataset.side === "sell" ? "sell" : "buy";
				this.marketTradeQty = 1;
				this.renderOverlayLayer(now);
				return;
			case "select-market-good": {
				fx.playTone("click", this.state.sfxEnabled);
				const goodId = trigger.dataset.good;
				if (goodId) this.selectedMarketGoodId = goodId;
				if (trigger.dataset.side === "sell" || trigger.dataset.side === "buy") this.marketSide = trigger.dataset.side;
				this.marketTradeQty = 1;
				this.renderOverlayLayer(now);
				return;
			}
			case "set-market-qty": {
				fx.playTone("click", this.state.sfxEnabled);
				const qty = Number(trigger.dataset.qty ?? 1);
				this.marketTradeQty = Math.max(1, Math.min(999, Number.isFinite(qty) ? Math.floor(qty) : 1));
				this.renderOverlayLayer(now);
				return;
			}
			case "buy-good": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? this.marketTradeQty ?? 1);
				this.selectedMarketGoodId = goodId;
				const outcome = buyHubGood(this.state, nodeId, poiId, goodId, qty, now);
				if (outcome.toast) this.marketFeedback = {
					nodeId,
					poiId,
					ok: outcome.sound !== "warn",
					message: outcome.toast,
					at: now
				};
				this.applyOutcomes([outcome]);
				return;
			}
			case "sell-good": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? this.marketTradeQty ?? 1);
				this.selectedMarketGoodId = goodId;
				const outcome = sellHubGood(this.state, nodeId, poiId, goodId, qty, now);
				if (outcome.toast) this.marketFeedback = {
					nodeId,
					poiId,
					ok: outcome.sound !== "warn",
					message: outcome.toast,
					at: now
				};
				this.applyOutcomes([outcome]);
				return;
			}
			case "transfer-to-hold": {
				if (this.state.shipTravel) {
					this.showToast("Cargo transfers pause during warp transit.");
					return;
				}
				const fromKey = trigger.dataset.from ?? "";
				const goodId = trigger.dataset.good;
				const qty = Math.max(1, Number(trigger.dataset.qty ?? 1));
				if (goodId) this.selectedMarketGoodId = goodId;
				const outcome = transferCargoBetweenLocationsAction(this.state, fromKey, "ship", goodId, qty, false, now);
				const activePopup = this.ui.getActivePopup();
				if (activePopup?.type === "systemPoi" && outcome.toast) this.marketFeedback = {
					nodeId: activePopup.nodeId,
					poiId: activePopup.poiId,
					ok: outcome.sound !== "warn",
					message: outcome.toast,
					at: now
				};
				this.applyOutcomes([outcome]);
				return;
			}
			case "deposit-warehouse": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? 1);
				this.applyOutcomes([depositWarehouseGood(this.state, nodeId, poiId, goodId, qty, now)]);
				return;
			}
			case "withdraw-warehouse": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? 1);
				this.applyOutcomes([withdrawWarehouseGood(this.state, nodeId, poiId, goodId, qty, now)]);
				return;
			}
			case "settle-outpost": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([settlePlanetOutpost(this.state, nodeId, poiId, now)]);
				return;
			}
			case "dock-station": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([dockAtStation(this.state, nodeId, poiId, now)]);
				return;
			}
			case "undock-station":
				this.applyOutcomes([undockFromStation(this.state, now)]);
				return;
			case "claim-station": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([claimSystemStation(this.state, nodeId, poiId, now)]);
				return;
			}
			case "upgrade-station": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([upgradeSystemStation(this.state, nodeId, poiId, now)]);
				return;
			}
			case "refine-mineral": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				const goodId = trigger.dataset.good;
				this.applyOutcomes([refineMineralAtStation(this.state, nodeId, poiId, goodId, now)]);
				return;
			}
			case "start-facility-job": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				const facilityId = trigger.dataset.facility ?? "";
				const recipeId = trigger.dataset.recipe ?? "";
				this.applyOutcomes([startFacilityProductionJobAction(this.state, nodeId, poiId, facilityId, recipeId, now)]);
				return;
			}
			case "toggle-facility": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				const facilityId = trigger.dataset.facility ?? "";
				this.applyOutcomes([toggleFacilityAction(this.state, nodeId, poiId, facilityId, void 0, now)]);
				return;
			}
			case "sell-research-report": {
				const reportId = trigger.dataset.report ?? "";
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([sellResearchReportAction(this.state, reportId, nodeId, poiId, now)]);
				return;
			}
			case "accept-contract": {
				const id = trigger.dataset.contract ?? "";
				this.applyOutcomes([acceptFactionContract(this.state, id, now)]);
				return;
			}
			case "refresh-contracts":
				this.applyOutcomes([refreshFactionContracts(this.state, now)]);
				return;
			case "start-mining-cards": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const poi = this.state.sector.nodes.find((n) => n.id === nodeId)?.system.pois.find((p) => p.id === poiId);
				this.applyOutcomes([startCardRun(this.state, "mining", nodeId, poiId, poi?.name || "Asteroid Belt", now)]);
				return;
			}
			case "start-encounter-cards": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const poi = this.state.sector.nodes.find((n) => n.id === nodeId)?.system.pois.find((p) => p.id === poiId);
				this.applyOutcomes([startCardRun(this.state, "encounter", nodeId, poiId, poi?.name || "Deep Contact", now)]);
				return;
			}
			case "start-sweep-cards": {
				const nodeId = Number(trigger.dataset.node ?? 0);
				const node = this.state.sector.nodes.find((n) => n.id === nodeId);
				this.applyOutcomes([startCardRun(this.state, "sweep", nodeId, void 0, `${node?.name || "System"} Patrol`, now)]);
				return;
			}
			case "reroll-card": {
				const index = Number(trigger.dataset.index ?? -1);
				this.applyOutcomes([rerollCardSlot(this.state, index, now)]);
				return;
			}
			case "captain-override": {
				const index = Number(trigger.dataset.index ?? -1);
				this.applyOutcomes([captainDowngradeCard(this.state, index, now)]);
				return;
			}
			case "draw-card":
				this.applyOutcomes([drawRollingCard(this.state, now)]);
				return;
			case "resolve-card-tactic": {
				const tactic = trigger.dataset.tactic === "bold" ? "bold" : "safe";
				this.applyOutcomes([resolveCardTactic(this.state, tactic, now)]);
				return;
			}
			case "ask-jettison-cargo": {
				const goodId = trigger.dataset.good;
				const qty = Math.max(1, Number(trigger.dataset.qty ?? 1));
				const goodName = getGoodDef(goodId)?.name || goodId;
				this.ui.openPopup({
					type: "confirm",
					title: `Jettison ${qty} × ${goodName}?`,
					message: `Expels ${qty}t of unreserved ${goodName} from your ship cargo hold into deep space. This cannot be undone.`,
					confirmAction: "confirm-jettison-cargo",
					confirmArg: `${goodId}:${qty}`,
					confirmDataAttr: "good"
				}, { pushBack: true });
				this.syncOverlayHistoryState();
				this.renderOverlayLayer(now);
				return;
			}
			case "confirm-jettison-cargo": {
				const [goodId, qtyStr] = (trigger.dataset.good ?? "").split(":");
				const qty = Math.max(1, Number(qtyStr ?? 1));
				if (goodId) {
					this.ui.goBack(this.state);
					this.applyOutcomes([jettisonCargoItem(this.state, goodId, qty, now)]);
				}
				return;
			}
			case "jettison-cargo": {
				const goodId = trigger.dataset.good;
				const qty = Number(trigger.dataset.qty ?? 1);
				this.applyOutcomes([jettisonCargoItem(this.state, goodId, qty, now)]);
				return;
			}
			case "supply-crew": {
				const goodId = trigger.dataset.good;
				this.applyOutcomes([supplyCrewGood(this.state, goodId, now)]);
				return;
			}
			case "assign-crew-ship": {
				const crewId = trigger.dataset.crew ?? "";
				this.applyOutcomes([assignCrewToFacility(this.state, crewId, { kind: "ship" }, now)]);
				return;
			}
			case "assign-crew-facility": {
				const crewId = trigger.dataset.crew ?? "";
				const kind = trigger.dataset.kind === "outpost" ? "outpost" : "station";
				const nodeId = Number(trigger.dataset.node ?? 0);
				const poiId = trigger.dataset.poi ?? "";
				const label = trigger.dataset.label ?? "Facility";
				this.applyOutcomes([assignCrewToFacility(this.state, crewId, {
					kind,
					depth: this.state.sector.depth,
					nodeId,
					poiId,
					label
				}, now)]);
				return;
			}
			case "dispatch-crew": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const crewId = trigger.dataset.crew ?? "";
				this.applyOutcomes([dispatchCrewMission(this.state, nodeId, crewId, now)]);
				return;
			}
			case "launch-probe": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				this.applyOutcomes([launchProbeMission(this.state, nodeId, now)]);
				return;
			}
			case "launch-sys-probe": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([launchSystemPoiMission(this.state, nodeId, poiId, "probe", null, now)]);
				return;
			}
			case "launch-sys-crew": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				const crewId = trigger.dataset.crew ?? "";
				this.applyOutcomes([launchSystemPoiMission(this.state, nodeId, poiId, "crew", crewId, now)]);
				return;
			}
			case "quick-collect-poi": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const poiId = trigger.dataset.poi ?? "";
				this.applyOutcomes([quickCollectSmallPoi(this.state, nodeId, poiId, now)]);
				return;
			}
			case "resolve-anomaly": {
				const nodeId = Number(trigger.dataset.node ?? -1);
				const choiceId = trigger.dataset.choice ?? "";
				this.applyOutcomes([resolveAnomalyChoice(this.state, nodeId, choiceId, now)]);
				return;
			}
			case "upgrade-void": {
				const key = trigger.dataset.key;
				this.applyOutcomes([upgradeVoidPerk(this.state, key, now)]);
				return;
			}
			case "recruit-crew": {
				const id = trigger.dataset.crew ?? "";
				this.applyOutcomes([recruitCrewMember(this.state, id, now)]);
				return;
			}
			case "refresh-crew":
				this.applyOutcomes([refreshCrewPool(this.state, now)]);
				return;
			case "ask-dismiss-crew": {
				const id = trigger.dataset.crew ?? "";
				const crew = this.state.crew.find((c) => c.id === id);
				if (!crew) return;
				this.ui.openPopup({
					type: "confirm",
					title: `Dismiss ${crew.name}?`,
					message: `Permanently removes ${crew.name} (${crew.role} · Rank ${crew.rank}) from your crew roster.`,
					confirmAction: "dismiss-crew",
					confirmArg: id,
					confirmDataAttr: "crew"
				}, { pushBack: true });
				this.syncOverlayHistoryState();
				this.renderOverlayLayer(now);
				return;
			}
			case "dismiss-crew": {
				const id = trigger.dataset.crew ?? "";
				if (this.ui.getActivePopup()?.type === "confirm") this.ui.goBack(this.state);
				this.applyOutcomes([dismissCrewMember(this.state, id, now)]);
				return;
			}
			case "execute-jump":
				this.activeSystemNodeId = null;
				this.lastMapSelection = null;
				this.ui.closeToMap(this.state);
				this.viewport.reset();
				this.applyOutcomes([executeSectorJump(this.state, now)]);
				return;
			case "visit-sector": {
				const depth = Number(trigger.dataset.depth ?? 1);
				this.activeSystemNodeId = null;
				this.lastMapSelection = null;
				this.ui.closeToMap(this.state);
				this.viewport.reset();
				this.applyOutcomes([visitUnlockedSector(this.state, depth, now)]);
				return;
			}
			case "codex-tab": {
				fx.playTone("click", this.state.sfxEnabled);
				const tab = trigger.dataset.tab;
				if (tab === "discoveries" || tab === "feed" || tab === "settings") {
					this.codexTab = tab;
					if (tab === "settings") this.refreshSlotSummaries();
					this.renderOverlayLayer(now);
				}
				return;
			}
			case "toggle-music":
				this.state.musicEnabled = !this.state.musicEnabled;
				musicSynth.unlockAndStart();
				musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
				this.persistState(now);
				this.renderOverlayLayer(now);
				this.showToast(this.state.musicEnabled ? "Space music playing." : "Space music muted.");
				return;
			case "select-track": {
				const track = trigger.dataset.track;
				if (track === "dark" || track === "hopeful" || track === "exploration") {
					this.state.musicTrack = track;
					this.state.musicEnabled = true;
					musicSynth.unlockAndStart();
					musicSynth.configure(true, track, this.state.musicVolume);
					this.persistState(now);
					const meta = MUSIC_TRACKS.find((t) => t.id === track);
					this.renderOverlayLayer(now);
					if (meta) this.showToast(`Now playing: ${meta.title} (${meta.mood})`);
				}
				return;
			}
			case "toggle-sfx":
				this.state.sfxEnabled = !this.state.sfxEnabled;
				fx.playTone("click", this.state.sfxEnabled);
				this.persistState(now);
				this.renderOverlayLayer(now);
				return;
			case "toggle-vfx":
				this.state.vfxEnabled = !this.state.vfxEnabled;
				fx.setVfxEnabled(this.state.vfxEnabled);
				this.persistState(now);
				this.renderOverlayLayer(now);
				return;
			case "set-text-size": {
				const size = trigger.dataset.size ?? "";
				if (isValidTextSize(size)) {
					fx.playTone("click", this.state.sfxEnabled);
					setTextSizePreference(size);
					this.renderAll(now);
					this.showToast(`Text size set to ${size === "xlarge" ? "Extra Large" : size.charAt(0).toUpperCase() + size.slice(1)}.`);
				}
				return;
			}
			case "save-now":
				this.persistState(now, true);
				return;
			case "save-to-slot": {
				const slot = trigger.dataset.slot;
				if (slot === "slot-1" || slot === "slot-2" || slot === "slot-3") this.saveToSlot(slot, now);
				return;
			}
			case "switch-slot": {
				const slot = trigger.dataset.slot;
				if (slot === "slot-1" || slot === "slot-2" || slot === "slot-3") this.switchSaveSlot(slot);
				return;
			}
			case "ask-reset-slot": {
				const slot = trigger.dataset.slot || this.state.slotId;
				this.ui.openPopup({
					type: "confirm",
					title: `Wipe ${slot.replace("slot-", "Slot ")}?`,
					message: "This erases the IndexedDB Seed+Delta save for this slot and restarts with your Captain.",
					confirmAction: "confirm-reset-slot",
					confirmArg: slot
				}, { pushBack: true });
				this.syncOverlayHistoryState();
				this.renderOverlayLayer(now);
				return;
			}
			case "confirm-reset-slot": {
				const slot = trigger.dataset.slot || this.state.slotId;
				this.wipeSaveSlot(slot);
				return;
			}
			case "ask-reset-game":
				this.ui.openPopup({
					type: "confirm",
					title: "Reset Game to Fresh Start?",
					message: "This permanently erases your current mission progression, credits, resources, cargo inventories, fleet, and discoveries back to zero. Audio and display preferences remain intact.",
					confirmAction: "confirm-reset-game"
				}, { pushBack: true });
				this.syncOverlayHistoryState();
				this.renderOverlayLayer(now);
				return;
			case "confirm-reset-game":
				this.resetCurrentGame();
				return;
		}
	}
};
// src/main.ts
function needsOfflineDebrief(summary) {
	return summary.completedActivities.length > 0 || summary.cancelledScheduled.length > 0 || summary.elapsedRealSec >= 1800;
}
function renderBootStorageError(root, err, onRetry) {
	const message = err instanceof Error ? err.message : String(err ?? "Unknown storage failure");
	root.innerHTML = "";
	const wrap = document.createElement("div");
	wrap.className = "overlay-backdrop";
	const panel = document.createElement("section");
	panel.className = "popup-panel narrow";
	const head = document.createElement("div");
	head.className = "popup-head";
	const titleWrap = document.createElement("div");
	const kicker = document.createElement("div");
	kicker.className = "popup-kicker";
	kicker.textContent = "Save Protection";
	const heading = document.createElement("h2");
	heading.textContent = "Unable to Load Save Data";
	titleWrap.append(kicker, heading);
	head.append(titleWrap);
	const msg = document.createElement("p");
	msg.textContent = message;
	const note = document.createElement("p");
	note.className = "dim";
	note.textContent = "Your existing browser save has been preserved and was not overwritten with a new game. Check browser storage permissions or retry loading.";
	const actions = document.createElement("div");
	actions.style.display = "flex";
	actions.style.gap = "8px";
	actions.style.marginTop = "12px";
	const retryBtn = document.createElement("button");
	retryBtn.type = "button";
	retryBtn.className = "primary";
	retryBtn.textContent = "Retry Load";
	retryBtn.addEventListener("click", onRetry);
	actions.append(retryBtn);
	panel.append(head, msg, note, actions);
	wrap.append(panel);
	root.append(wrap);
}
var activeOrientationCtrl = null;
var intervalsStarted = false;
async function bootstrap() {
	initTextSizePreference();
	const root = document.getElementById("app");
	const gateEl = document.getElementById("orientation-gate");
	if (!root) return;
	let shellRef = null;
	if (gateEl && !activeOrientationCtrl) {
		activeOrientationCtrl = new OrientationController({
			appRoot: root,
			gateEl,
			onRestoredLandscape: () => {
				shellRef?.recalculateViewport();
			}
		});
		activeOrientationCtrl.mount();
	}
	fx.init();
	const now = Date.now();
	let state;
	try {
		state = await initAndLoadActiveState(now);
	} catch (err) {
		renderBootStorageError(root, err, () => {
			bootstrap();
		});
		return;
	}
	applyOfflineProgress(state, state.lastTick || now, now);
	if (state.pendingOfflineSummary && !needsOfflineDebrief(state.pendingOfflineSummary)) state.pendingOfflineSummary = null;
	const startupOutcomes = advanceSimulation(state, now);
	const shell = new StarwardShell(state);
	shellRef = shell;
	shell.mount(root);
	if (startupOutcomes.length > 0) shell.applyOutcomes(startupOutcomes);
	if (getUnacknowledgedCriticalEvents(state).length > 0) shell.setInitialPopup({ type: "criticalAlerts" });
	else if (state.pendingOfflineSummary) shell.setInitialPopup({ type: "offlineSummary" });
	await shell.persistState(now);
	if (!intervalsStarted) {
		intervalsStarted = true;
		let timer = 0;
		let lastSave = Date.now();
		let suspendedAt = 0;
		const schedule = () => {
			if (timer || document.hidden) return;
			timer = window.setTimeout(() => {
				timer = 0;
				const t = Date.now();
				const outcomes = advanceSimulation(shell.getState(), t);
				if (outcomes.length) shell.applyOutcomes(outcomes);
				else shell.updateLiveTimers(t);
				if (t - lastSave >= 3e4) {
					lastSave = t;
					shell.persistState(t);
				}
				schedule();
			}, 1e3);
		};
		schedule();
		window.addEventListener("pagehide", () => {
			shell.persistState();
		});
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) {
				window.clearTimeout(timer);
				timer = 0;
				suspendedAt = Date.now();
				const outcomes = advanceSimulation(shell.getState(), suspendedAt);
				if (outcomes.length) shell.applyOutcomes(outcomes);
				shell.persistState();
				musicSynth.suspend();
				fx.pause();
			} else {
				const t = Date.now();
				if (suspendedAt) {
					if (t - suspendedAt >= 15e3) {
						const summary = applyOfflineProgress(shell.getState(), suspendedAt, t);
						if (getUnacknowledgedCriticalEvents(shell.getState()).length) shell.setInitialPopup({ type: "criticalAlerts" });
						else if (summary && needsOfflineDebrief(summary)) shell.setInitialPopup({ type: "offlineSummary" });
						else if (summary) shell.getState().pendingOfflineSummary = null;
					} else {
						const outcomes = advanceSimulation(shell.getState(), t);
						if (outcomes.length) shell.applyOutcomes(outcomes);
					}
					suspendedAt = 0;
					shell.renderAll(t);
				}
				lastSave = t;
				musicSynth.resume();
				fx.startLoop();
				schedule();
			}
		});
	}
}
bootstrap();
