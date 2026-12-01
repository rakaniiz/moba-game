(() => {
"use strict";

const loadScript = src => new Promise((resolve, reject) => {
  const script = document.createElement("script");
  script.src = src; script.onload = resolve; script.onerror = reject;
  document.body.appendChild(script);
});

const deepFreeze = object => {
  Object.values(object).forEach(value => { if (value && typeof value === "object") deepFreeze(value); });
  return Object.freeze(object);
};

const cfg = { vol: .6, sfx: .8, cam: .12, dmg: true, mini: 1, lock: true };
const binds = { s1: "1", s2: "2", s3: "3", s4: "4", recall: "b" };
const AUTO_MANA = 2, FOUNTAIN_RATE = .35, FIRST_WAVE = 3, WAVE_GAP = 30, SEGMENT_HP = 250;
const RECALL_TIME = 3.5, MINION_AGGRO = 14, NET_INTERVAL = 50, MAX_GUESTS = 5;
const SELECT_SECONDS = 15, SELECT_GRACE_MS = 1500, MAX_ITEMS = 6, BASE_CRIT = .12, CRIT_MULTIPLIER = 1.75;
const RIFT_RANGE = 24, RIFT_RADIUS = 5;
const VOLLEY_RANGE = 14, KNIFE_SPREAD = Object.freeze([-.36, -.18, 0, .18, .36]), KNIFE_SLOW = .35, KNIFE_SLOW_TIME = 2;
const MARK_TIME = 3, MARK_HEAL = .3, EDGE_TIME = 4;
const DASH_DISTANCE = 11, DASH_SPEED = 55, DASH_WIDTH = 1.4, DASH_CHARGE_TIME = 4;
const TEMPEST_RADIUS = 7.5, TEMPEST_HEAL = Object.freeze([0, 45, 75, 110]);
const SKILLSHOT_RANGE = 16, STUN_TIME = 2, BOLT_SPEED = 48, LANCE_SPEED = 44;
const SNARE_RADIUS = 5.5, SNARE_DELAY = .35, SNARE_AP_RATIO = .65;
const ECHO_TIME = 4, ECHO_SPEED = .45, ECHO_SPEED_TIME = 2.5;
const MOMENTUM_MAX = 50, MOMENTUM_SPEED = .015, MOMENTUM_AP = 1.2, LANCE_AP_RATIO = .75, NOVA_RADIUS = 9;
const ANNOUNCE_MS = 3500, ANNOUNCE_QUEUED_MS = 1800, MULTI_KILL_WINDOW = 10, ASSIST_WINDOW = 10;
const MINION_SPACING = 1.85;
const HEAVY_IMPACT_DAMAGE = 18, OVERLORD_CRIT = 2.15, PHASE_BOLT_RATIO = .35;
const SURGE_MANA = 25, SURGE_SPEED = .15, SURGE_TIME = 1.5, SURGE_COOLDOWN = 4;
const RUSH_SPEED = 2, RUSH_TIME = 2, BURN_RATIO = .03, BURN_TIME = 2, BURN_TICK = .5;
const ITEMS_URL = "https://raw.githubusercontent.com/RakanisHyper/moba-game/main/items.json?t=";

// Session D: new item hooks, early tower armor, selling and Lyra flight.
const TEMPEST_VOLLEY_EVERY = 4, TEMPEST_VOLLEY_RATIO = .25;
const REND_RATIO = .05, REND_CAP = 70, STICK_REND_DAMAGE = 5, STICK_REND_MAX = 5;
const PURSUIT_SPEED = 2.2;
const STING_HEAL = 15, STING_AP = .1, STING_COOLDOWN = 1.5, STING_SLOW_TIME = 1.5;
const BUZZ_TRIM = .75, BUZZ_AP = 15, BUZZ_TIME = 3;
const EARLY_TOWER_TIME = 300, EARLY_TOWER_DAMAGE = .4;
const SELL_RATIO = .7;
const FLIGHT_STACKS = 25, FLIGHT_HEIGHT = 1.9;

const DRAGON_SPAWN = 300, DRAGON_RESPAWN = 300, DRAGON_REWARD_GOLD = 300, DRAGON_REWARD_XP = 280;
const DRAGON_BUFF_TIME = 120, DRAGON_DAMAGE = 1.15, DRAGON_AP = 25;
const BRUSH_RADIUS = 4.2, BRUSH_REVEAL_DISTANCE = 3.5, REVEAL_TIME = 1.5, STEALTH_OPACITY = .45;
const VISION_RANGE = Object.freeze({ hero: 42, minion: 22, tower: 32, core: 36 });
const OVERDRIVE_TIME = 7, OVERDRIVE_MOVE = .25, OVERDRIVE_VAMP = .2, OVERDRIVE_REFUND = .4;
const OVERDRIVE_AP = Object.freeze([0, .25, .4, .55]), OVERDRIVE_HASTE = Object.freeze([1, 2.5, 3, 3.5]);
const VEXAR_RIFT_AP = .22, KAELEN_LUNGE_AP = .65;
const WALL_CELL = 8, WALL_RADIUS = 1.5, WALL_OFFSET = 11;
const LANE_GAPS = Object.freeze([-88, -44, 0, 44, 88]), LANE_GAP_HALF = 10;
const LANE_WIDTH = 15.5, APPROACH_WIDTH = 11;
const PROFILE_KEY = "aether_profile_v1";

// Multiplayer networking constants.
const HEARTBEAT_MS = 2000, CONNECT_TIMEOUT_MS = 8000, MAX_CONNECT_ATTEMPTS = 3, BUFFER_LIMIT = 65536;
const LIVENESS_MS = 12000, INPUT_KEEPALIVE_MS = 100, INPUT_STALE_MS = 700, ITEMS_RESEND_SNAPSHOTS = 40, SIGNAL_RETRIES = 3;
const PACKET_LIMIT = 15000, PART_SIZE = 5000, MAX_PARTS = 64, PENDING_EVENT_LIMIT = 150, STALL_MS = 3000;
const KEY_EVENTS = Object.freeze(["announce", "recalled", "tamper"]);
const SIGNAL_ERRORS = Object.freeze(["network", "server-error", "socket-error", "socket-closed"]);
const ICE_SERVERS = Object.freeze([
  { urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }
]);
// Optional TURN relays can be supplied before this script loads: window.AETHER_ICE_SERVERS = [{ urls: "turn:host:3478", username, credential }].
const customIceServers = () => {
  const extra = window.AETHER_ICE_SERVERS;
  if (!Array.isArray(extra)) return [];
  return extra
    .filter(server => server && typeof server === "object" && (typeof server.urls === "string" || (Array.isArray(server.urls) && server.urls.length)))
    .map(server => ({ ...server }));
};
const peerOptions = () => ({ config: { iceServers: [...ICE_SERVERS.map(server => ({ ...server })), ...customIceServers()], iceCandidatePoolSize: 2 } });
const LANES = Object.freeze([-1, 0, 1]);
const PEER_ERRORS = Object.freeze({
  "browser-incompatible": "This browser does not support WebRTC",
  disconnected: "Lost connection to the matchmaking server",
  network: "Network error, check your connection",
  "peer-unavailable": "Room not found or the host is offline",
  "server-error": "Matchmaking server error",
  "socket-error": "Matchmaking socket error",
  "socket-closed": "Matchmaking socket closed",
  "unavailable-id": "Room code already in use",
  webrtc: "WebRTC negotiation failed",
  "invalid-id": "Invalid room code",
  "invalid-key": "Invalid matchmaking key",
  "ssl-unavailable": "Secure connection unavailable"
});

const JUNGLE_MONSTERS = deepFreeze({
  stalker: { name: "Shadow Stalker", hp: 520, r: 1.4, dmg: 34, range: 3, rate: 1.3, speed: 6.6 },
  brute: { name: "Stone Brute", hp: 900, r: 1.9, dmg: 46, range: 3.4, rate: .8, speed: 4.2 },
  dragon: { name: "Dragon", hp: 2200, r: 3.4, dmg: 95, range: 5.5, rate: .55, speed: 5.5 }
});

const CHAMPIONS = deepFreeze({
  vexar: {
    name: "Vexar", role: "Ranged AD Carry", range: 11, melee: false,
    base: { hp: 620, mana: 260, regen: 9, ad: 55, as: 1, ms: 9 },
    growth: { hp: 75, mana: 45, regen: 1.5, ad: 3.5 },
    abilities: [
      { name: "Overclocked Barrage", cost: 45, cooldown: 14, aim: "line", range: SKILLSHOT_RANGE, desc: "Hold to aim, release to fire a purple energy bolt (range 16). The first hero, minion or camp it hits is stunned for 2s, and you gain 40% attack speed (+15% per rank) with orbiting rings for 5s." },
      { name: "Phase Surge", cost: 40, cooldown: 13, desc: "Gain a burst of 35% move speed (+6% per rank) that fades over 3s." },
      { name: "Rift Canister", cost: 55, cooldown: 9, aim: "area", range: RIFT_RANGE, desc: "Hold to aim, release to lob a canister (range 24). It opens a radius 5 rift for 2s that slows enemies by 40% and deals purple magic damage every tick: 10 + 8 per rank plus 22% AP (no AD scaling)." },
      { name: "BERSERK", cost: 100, cooldown: 70, desc: "Ultimate. For 7s gain huge attack and move speed and heal for 50% of damage dealt." }
    ]
  },
  kaelen: {
    name: "Kaelen", title: "the Bloodblade", role: "Melee Bruiser", range: 3.4, melee: true,
    base: { hp: 740, mana: 228, regen: 8.5, ad: 62, as: .95, ms: 9.4 },
    growth: { hp: 90, mana: 35, regen: 1.3, ad: 3.8 },
    abilities: [
      { name: "Serrated Volley", cost: 45, cooldown: 10, aim: "cone", range: VOLLEY_RANGE, desc: "Hold to aim. Throw a fan of knives (range 14) that damage, slow 35% for 2s and Blood Mark for 3s. Heal for 30% of damage you deal to marked enemies." },
      { name: "Executioner's Edge", cost: 35, cooldown: 11, desc: "For 4s your next attack is an overhead cleave that always crits for 185% to 245% AD, plus 27 to 87 bonus damage." },
      { name: "Crimson Lunge", cost: 50, cooldown: 15, aim: "dash", range: DASH_DISTANCE, desc: "Hold to aim. Dash 11 units over walls, slicing enemies for purple magic damage: 45 + 22 per rank plus 65% AP (no AD scaling). Hitting a hero, minion or camp grants a free second dash for 4s; cooldown starts afterwards." },
      { name: "Crimson Tempest", cost: 100, cooldown: 80, desc: "Ultimate (levels 6 / 12 / 18). Spin in a radius 7.5 whirlwind for heavy damage, healing 45 / 75 / 110 per hero, minion or camp hit." }
    ]
  },
  lyra: {
    name: "Lyra", title: "the Astral Weaver", role: "Ranged Control Mage", range: 10.5, melee: false,
    base: { hp: 480, mana: 300, regen: 8, ad: 40, as: .82, ms: 8.8 },
    growth: { hp: 64, mana: 35, regen: 0.9, ad: 2.2 },
    abilities: [
      { name: "Astral Lance", cost: 40, cooldown: 10, aim: "line", range: SKILLSHOT_RANGE, desc: "Passive: every lance hit on a hero or monster grants Astral Momentum (+1.5% move speed and +1.2 ability power per stack, max 50). At 25+ stacks Lyra takes flight. Hold to aim, release to fire a piercing lance (range 16) dealing 38 + 20 per rank plus 75% of item power (AP)." },
      { name: "Gravity Snare", cost: 60, cooldown: 16, desc: "Draw an arcane circle (radius 5.5) around you. After 0.35s it detonates, damaging every enemy inside and stunning them for 2s." },
      { name: "Umbral Echo", cost: 50, cooldown: 18, desc: "Leave a Shadow Clone for 4s. Recast before it expires to blink back to it (even over walls) and gain 45% move speed for 2.5s." },
      { name: "Astral Overdrive", cost: 100, cooldown: 80, desc: "Ultimate (levels 6 / 12 / 18). For 7s enter an astral berserk: abilities 1, 2 and 3 recharge 2.5x / 3x / 3.5x faster, 40% of your current 1 and 2 cooldowns refund instantly, and you gain +25% / +40% / +55% AP, +25% move speed and 20% spell vamp." }
    ]
  }
});
const CHAMPION_IDS = Object.freeze(Object.keys(CHAMPIONS));

const STAT_LABELS = deepFreeze({
  ad: ["Attack Damage"], hp: ["Max HP"], as: ["Attack Speed", true], ms: ["Move Speed"], mana: ["Max Mana"],
  regen: ["Mana Regen/s"], lifesteal: ["Lifesteal", true], crit: ["Crit Chance", true], ap: ["Ability Power"]
});

// Offline fallback and base of the item pool: 9 Tier 1 components and 12 Tier 2 legendaries.
// An external items.json is merged on top of these (same id overrides, new ids extend).
const DEFAULT_ITEMS = deepFreeze({
  riftsteel: { name: "Riftsteel Edge", code: "RE", icon: "sword", color: "#60a5fa", tier: 1, price: 350, buildsFrom: [], stats: { ad: 15, hp: 60 } },
  starlight: { name: "Starlight Prism", code: "SP", icon: "prism", color: "#a78bfa", tier: 1, price: 400, buildsFrom: [], stats: { ap: 45, mana: 120 } },
  pulsecoil: { name: "Pulse Coil", code: "PC", icon: "coil", color: "#2dd4bf", tier: 1, price: 350, buildsFrom: [], stats: { as: .2, mana: 60, regen: 2 } },
  titancore: { name: "Titan Core", code: "TC", icon: "core", color: "#f43f5e", tier: 1, price: 450, buildsFrom: [], stats: { hp: 260 } },
  drifttreads: { name: "Drift Treads", code: "DT", icon: "boots", color: "#a3e635", tier: 1, price: 300, buildsFrom: [], stats: { ms: 1 } },
  emberfang: { name: "Emberfang Dagger", code: "EF", icon: "dagger", color: "#fb923c", tier: 1, price: 400, buildsFrom: [], stats: { ad: 12, as: .15 } },
  aetherstone: { name: "Aetherstone Shard", code: "AS", icon: "shard", color: "#38bdf8", tier: 1, price: 400, buildsFrom: [], stats: { ap: 35, mana: 80 } },
  ironhide: { name: "Ironhide Plate", code: "IH", icon: "plate", color: "#94a3b8", tier: 1, price: 400, buildsFrom: [], stats: { hp: 220, ad: 6 } },
  zephyrwing: { name: "Zephyr Wing", code: "ZW", icon: "wing", color: "#67e8f9", tier: 1, price: 350, buildsFrom: [], stats: { ms: .6, as: .1 } },
  bastion: {
    name: "Bastion Greatsword", code: "BG", icon: "greatsword", color: "#38bdf8", tier: 2, price: 1100, buildsFrom: ["riftsteel", "titancore"],
    stats: { ad: 35, hp: 320 }, passive: "Heavy Impact", passiveText: "Basic attacks deal +18 physical damage on hit."
  },
  astral: {
    name: "Astral Conduit", code: "AC", icon: "staff", color: "#8b5cf6", tier: 2, price: 1250, buildsFrom: ["starlight", "pulsecoil"],
    stats: { ap: 85, mana: 450, regen: 14 }, passive: "Astral Surge", passiveText: "Hitting a hero with an ability restores 25 mana and grants +15% move speed for 1.5s (4s cooldown)."
  },
  sanguine: {
    name: "Sanguine Harvester", code: "SH", icon: "scythe", color: "#e11d48", tier: 2, price: 1150, buildsFrom: ["riftsteel", "pulsecoil"],
    stats: { ad: 30, as: .15, lifesteal: .12 }, passive: "Siphon Rush", passiveText: "Fighting enemy heroes grants +2.0 move speed for 2s."
  },
  phase: {
    name: "Phase Striders", code: "PS", icon: "wingboots", color: "#22d3ee", tier: 2, price: 900, buildsFrom: ["drifttreads", "pulsecoil"],
    stats: { ms: 2, as: .25 }, passive: "Phase Bolt", passiveText: "Every 3rd basic attack fires a bolt dealing 35% AD physical damage."
  },
  sovereign: {
    name: "Sovereign Crown", code: "SC", icon: "crown", color: "#facc15", tier: 2, price: 1300, buildsFrom: ["riftsteel", "starlight"],
    stats: { ad: 45, crit: .25 }, passive: "Overlord", passiveText: "Critical strikes deal 215% damage."
  },
  nullfire: {
    name: "Nullfire Reactor", code: "NR", icon: "reactor", color: "#c084fc", tier: 2, price: 1250, buildsFrom: ["starlight", "titancore"],
    stats: { ap: 80, hp: 260, mana: 150 }, passive: "Nullburn", passiveText: "Abilities burn targets for 3% of their max health as magic damage over 2s."
  },
  tempestfang: {
    name: "Tempest Fang", code: "TF", icon: "fang", color: "#fb923c", tier: 2, price: 1200, buildsFrom: ["emberfang", "zephyrwing"],
    stats: { ad: 30, as: .3, ms: .5 }, passive: "Tempest Volley", passiveText: "Every 4th basic attack looses homing bolts at up to 3 nearby enemies, each dealing 25% AD physical damage."
  },
  executionshard: {
    name: "Execution Shard", code: "ES", icon: "blade", color: "#f87171", tier: 2, price: 1250, buildsFrom: ["emberfang", "riftsteel"],
    stats: { ad: 45, crit: .1 }, passive: "Rending Blow", passiveText: "Basic attacks deal bonus physical damage equal to 5% of the target's missing health (max 70)."
  },
  bloodreaver: {
    name: "Bloodreaver", code: "BR", icon: "reaver", color: "#be123c", tier: 2, price: 1300, buildsFrom: ["ironhide", "riftsteel"],
    stats: { ad: 30, hp: 300, lifesteal: .08 }, passive: "Stick & Rend", passiveText: "Consecutive basic attacks on the same target stack Rend (max 5), each stack adding +5 physical damage."
  },
  riftbreaker: {
    name: "Riftbreaker", code: "RB", icon: "bolt", color: "#a3e635", tier: 2, price: 1100, buildsFrom: ["zephyrwing", "ironhide"],
    stats: { ad: 25, hp: 220, ms: 1 }, passive: "Relentless Pursuit", passiveText: "Gain +2.2 move speed while chasing an enemy out of attack range."
  },
  venomorb: {
    name: "Venom Orb", code: "VO", icon: "orb", color: "#4ade80", tier: 2, price: 1250, buildsFrom: ["aetherstone", "ironhide"],
    stats: { ap: 70, hp: 240 }, passive: "Mosquito Sting", passiveText: "Abilities that hit an enemy sting it: slow 40% for 1.5s and heal you for 15 + 10% AP (1.5s cooldown)."
  },
  astralhourglass: {
    name: "Astral Hourglass", code: "AH", icon: "hourglass", color: "#fde047", tier: 2, price: 1300, buildsFrom: ["aetherstone", "starlight"],
    stats: { ap: 75, mana: 300, regen: 8 }, passive: "Arcane Buzz", passiveText: "Casting an ability trims 0.75s off your other basic abilities' cooldowns and grants +15 AP for 3s."
  }
});
let ITEMS = DEFAULT_ITEMS;
let ITEM_IDS = Object.freeze(Object.keys(ITEMS));

const cleanText = (value, max = 60) => String(value).replace(/[<>&"]/g, "").slice(0, max);
const esc = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Passive names are compared by letters only, so "Stick & Rend" still matches after external text cleaning.
const passiveKey = name => String(name).replace(/[^a-z]/gi, "").toLowerCase();

// Validates items.json (or items received from the host) and returns a frozen item table, or null if nothing usable.
const normalizeItems = raw => {
  const source = raw && !Array.isArray(raw) && raw.items ? raw.items : raw;
  const entries = Array.isArray(source) ? source.map(entry => [entry && entry.id, entry]) : Object.entries(source || {});
  const clean = {};
  for (const [id, entry] of entries) {
    if (typeof id !== "string" || !/^[\w-]{1,32}$/.test(id) || !entry || typeof entry !== "object" || typeof entry.name !== "string") continue;
    const price = Number(entry.price);
    if (!Number.isFinite(price) || price < 0 || price > 10000 || !entry.stats || typeof entry.stats !== "object") continue;
    const stats = {};
    for (const key in STAT_LABELS) {
      const value = Number(entry.stats[key]);
      if (Number.isFinite(value) && value !== 0) stats[key] = value;
    }
    const buildsFrom = Array.isArray(entry.buildsFrom) ? entry.buildsFrom.filter(component => typeof component === "string").slice(0, 3) : [];
    clean[id] = {
      name: cleanText(entry.name), code: cleanText(entry.code || entry.name, 3).toUpperCase(),
      icon: /^[a-z]{1,16}$/.test(entry.icon) ? entry.icon : "core",
      color: /^#[0-9a-f]{6}$/i.test(entry.color) ? entry.color : "#9ca3af",
      tier: Number(entry.tier) >= 2 || buildsFrom.length ? 2 : 1,
      price, stats, buildsFrom,
      passive: entry.passive ? cleanText(entry.passive) : "", passiveText: entry.passiveText ? cleanText(entry.passiveText, 200) : ""
    };
    if (Object.keys(clean).length >= 40) break;
  }
  for (const id in clean) clean[id].buildsFrom = clean[id].buildsFrom.filter(component => component !== id && clean[component]);
  return Object.keys(clean).length ? deepFreeze(clean) : null;
};

// External items override items with the same id and extend the pool with new ones.
const mergeItems = external => {
  if (!external) return DEFAULT_ITEMS;
  const merged = { ...DEFAULT_ITEMS, ...external }, result = {};
  for (const id in merged) result[id] = { ...merged[id], buildsFrom: merged[id].buildsFrom.filter(component => component !== id && merged[component]) };
  return deepFreeze(result);
};

const adoptItems = raw => {
  const next = raw && normalizeItems(raw);
  if (!next || JSON.stringify(next) === JSON.stringify(ITEMS)) return false;
  ITEMS = next; ITEM_IDS = Object.freeze(Object.keys(next));
  return true;
};

const loadItems = async () => {
  try {
    const response = await fetch(ITEMS_URL + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("items.json " + response.status);
    return mergeItems(normalizeItems(await response.json()));
  } catch (error) { return DEFAULT_ITEMS; }
};

const describeStats = item => Object.entries(item.stats).filter(([key]) => STAT_LABELS[key]).map(([key, value]) => {
  const [label, percent] = STAT_LABELS[key];
  return `+${percent ? Math.round(value * 100) + "%" : value} ${label}`;
});
const recipeText = item => "Builds from: " + item.buildsFrom.map(id => ITEMS[id].name).join(" + ");
const describeItem = item => [
  ...describeStats(item),
  ...(item.passive ? [`${item.passive}: ${item.passiveText}`] : []),
  ...(item.buildsFrom.length ? [recipeText(item)] : [])
];
const itemTotals = ids => ids.reduce((total, id) => {
  for (const key in total) total[key] += (ITEMS[id] && ITEMS[id].stats[key]) || 0;
  return total;
}, { ad: 0, hp: 0, as: 0, ms: 0, mana: 0, regen: 0, lifesteal: 0, crit: 0, ap: 0 });

// Net price of an item after crediting the components already owned, plus which owned components would be consumed.
const craftPlan = (ownedIds, id) => {
  const item = ITEMS[id], pool = [...ownedIds], used = [];
  let cost = item.price;
  for (const componentId of item.buildsFrom) {
    const index = pool.indexOf(componentId);
    if (index < 0 || !ITEMS[componentId]) continue;
    pool.splice(index, 1); used.push(componentId); cost -= ITEMS[componentId].price;
  }
  return { cost: Math.max(0, cost), used };
};

// Per-component ownership for a recipe (each owned copy is only counted once).
const componentStatus = (ownedIds, id) => {
  const pool = [...ownedIds];
  return ITEMS[id].buildsFrom.map(componentId => {
    const index = pool.indexOf(componentId);
    if (index >= 0) { pool.splice(index, 1); return { id: componentId, owned: true }; }
    return { id: componentId, owned: false };
  });
};

// Quick Buy: complete the item when every component is owned, otherwise buy the next missing component you can afford.
const quickStep = (ownedIds, gold, id) => {
  const item = ITEMS[id];
  if (item.tier >= 2 && ownedIds.includes(id)) return { action: "owned" };
  const missing = componentStatus(ownedIds, id).filter(entry => !entry.owned);
  if (!missing.length) {
    const plan = craftPlan(ownedIds, id);
    return gold >= plan.cost ? { action: "buy", item: id, cost: plan.cost } : { action: "need", cost: plan.cost };
  }
  let cheapest = Infinity, slotBlocked = false;
  for (const entry of missing) {
    const plan = craftPlan(ownedIds, entry.id);
    if (ownedIds.length - plan.used.length >= MAX_ITEMS) { slotBlocked = true; continue; }
    if (gold >= plan.cost) return { action: "buy", item: entry.id, cost: plan.cost };
    cheapest = Math.min(cheapest, plan.cost);
  }
  return cheapest === Infinity && slotBlocked ? { action: "full" } : { action: "need", cost: cheapest === Infinity ? 0 : cheapest };
};

const hasPassive = (hero, name) => {
  if (!hero.st) return false;
  const key = passiveKey(name);
  return hero.st.items.some(id => ITEMS[id] && ITEMS[id].passive && passiveKey(ITEMS[id].passive) === key);
};
const itemIconSvg = id => {
  const item = ITEMS[id], c = item.color;
  const art = {
    sword: `<g transform="rotate(45 32 32)"><path d="M32 3L38 38H26Z" fill="#e5e7eb" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M32 7V37" stroke="#9ca3af" stroke-width="1.5"/><rect x="19" y="38" width="26" height="5" rx="2" fill="${c}"/><rect x="29" y="43" width="6" height="12" fill="#44273f"/><circle cx="32" cy="58" r="4" fill="${c}"/></g>`,
    prism: `<path d="M32 4L52 22L44 56H20L12 22Z" fill="url(#g)" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linejoin="round"/><path d="M12 22H52M32 4L25 22L32 56L39 22Z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/><path d="M50 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fef9c3"/>`,
    coil: `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><ellipse cx="32" cy="14" rx="17" ry="6"/><ellipse cx="32" cy="26" rx="17" ry="6"/><ellipse cx="32" cy="38" rx="17" ry="6"/><ellipse cx="32" cy="50" rx="17" ry="6"/></g><path d="M37 8L24 33H34L27 57L44 28H34Z" fill="#fef9c3" stroke="#24263a" stroke-width="1.5" stroke-linejoin="round"/>`,
    core: `<path d="M32 4L54 16V42L32 60L10 42V16Z" fill="#24263a" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M32 4V20M54 16L42 24M10 16L22 24M32 60V44M54 42L42 36M10 42L22 36" stroke="${c}" stroke-width="2"/><circle cx="32" cy="32" r="12" fill="url(#g)"/><circle cx="32" cy="32" r="4" fill="#fff" opacity=".85"/>`,
    boots: `<path d="M18 6H38V30L54 38Q60 41 60 48V56H14V6Z" fill="${c}" stroke="#24263a" stroke-width="2" stroke-linejoin="round"/><rect x="14" y="52" width="46" height="6" rx="2" fill="#24263a"/><rect x="18" y="9" width="20" height="6" fill="#fff" opacity=".35"/><path d="M18 24L6 16 10 30Z" fill="#e5e7eb"/>`,
    greatsword: `<g transform="rotate(45 32 32)"><path d="M32 -2L43 36H21Z" fill="#e5e7eb" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 4V34" stroke="#9ca3af" stroke-width="2"/><rect x="12" y="36" width="40" height="6" rx="3" fill="${c}"/><rect x="29" y="42" width="6" height="14" fill="#44273f"/><circle cx="32" cy="59" r="4.5" fill="${c}"/></g>`,
    staff: `<g transform="rotate(35 32 32)"><rect x="29.5" y="20" width="5" height="42" rx="2" fill="#6d5a2a"/><rect x="25" y="30" width="14" height="3" rx="1.5" fill="${c}"/><path d="M32 22L21 13 24 3 32 10 40 3 43 13Z" fill="${c}"/><circle cx="32" cy="12" r="7" fill="url(#g)"/></g>`,
    scythe: `<path d="M18 60L40 8" stroke="#6d5a2a" stroke-width="5" stroke-linecap="round"/><path d="M40 8Q64 10 58 36Q54 20 36 19Z" fill="#e5e7eb" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 44L34 46" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
    wingboots: `<path d="M22 10H40V32L55 39Q60 42 60 48V56H17V10Z" fill="${c}" stroke="#24263a" stroke-width="2" stroke-linejoin="round"/><rect x="17" y="52" width="43" height="6" rx="2" fill="#24263a"/><path d="M22 16L3 6 8 22 2 28 10 32 6 40 22 36Z" fill="#f9fafb" stroke="#9ca3af" stroke-width="1.4" stroke-linejoin="round"/>`,
    crown: `<path d="M8 50L12 20L24 34L32 12L40 34L52 20L56 50Z" fill="url(#g)" stroke="#fef9c3" stroke-width="2" stroke-linejoin="round"/><rect x="8" y="50" width="48" height="7" rx="2" fill="${c}" stroke="#fef9c3" stroke-width="1.5"/><circle cx="12" cy="18" r="3.2" fill="#fff"/><circle cx="32" cy="9" r="3.2" fill="#fff"/><circle cx="52" cy="18" r="3.2" fill="#fff"/><circle cx="32" cy="40" r="4" fill="#ef4444" stroke="#fff" stroke-width="1.2"/>`,
    reactor: `<circle cx="32" cy="32" r="23" fill="#24263a" stroke="${c}" stroke-width="3"/><circle cx="32" cy="32" r="15" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4"/><circle cx="32" cy="32" r="10" fill="url(#g)"/><path d="M32 4V16M32 48V60M4 32H16M48 32H60" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fff"/>`,
    dagger: `<g transform="rotate(45 32 32)"><path d="M32 6L37 40H27Z" fill="#fde7d0" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><rect x="22" y="40" width="20" height="4" rx="2" fill="${c}"/><rect x="29" y="44" width="6" height="11" fill="#44273f"/><circle cx="32" cy="58" r="3.5" fill="${c}"/></g><path d="M12 14q-7 9 0 16q7-7 0-16Z" fill="${c}" opacity=".9"/>`,
    shard: `<path d="M32 4L46 24L38 58H26L18 24Z" fill="url(#g)" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linejoin="round"/><path d="M32 4V58M18 24H46" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/><path d="M52 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#e0f2fe"/>`,
    plate: `<path d="M12 10H52V34Q52 52 32 60Q12 52 12 34Z" fill="#475569" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M32 10V58M12 28H52" stroke="${c}" stroke-width="2.5"/><circle cx="32" cy="28" r="5" fill="url(#g)"/>`,
    wing: `<path d="M8 50Q10 20 40 8Q36 22 54 20Q40 26 44 36Q34 34 30 46Q24 40 8 50Z" fill="url(#g)" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linejoin="round"/><path d="M14 46Q26 30 40 14" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" fill="none"/>`,
    fang: `<path d="M14 6Q54 32 14 58" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M14 6V58" stroke="#e5e7eb" stroke-width="1.8"/><path d="M16 32H56" stroke="#fde68a" stroke-width="3"/><path d="M56 32L46 26V38Z" fill="#fff"/><path d="M20 20L48 12M20 44L48 52" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`,
    blade: `<path d="M32 3L44 14L38 40L32 61L26 40L20 14Z" fill="#e5e7eb" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 3V61" stroke="#9ca3af" stroke-width="1.5"/><path d="M12 30L24 34M52 30L40 34" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="22" r="4" fill="${c}"/>`,
    reaver: `<path d="M30 8L34 60" stroke="#6d5a2a" stroke-width="5" stroke-linecap="round"/><path d="M32 12Q60 10 56 34Q46 22 32 28Z" fill="#e5e7eb" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 12Q6 14 10 38Q18 24 32 28Z" fill="#cbd5e1" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="20" r="4" fill="${c}"/>`,
    bolt: `<path d="M38 4L16 36H30L24 60L50 26H35Z" fill="url(#g)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M8 50H24M44 14H58" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
    orb: `<circle cx="32" cy="36" r="22" fill="url(#g)" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/><path d="M32 20Q44 36 32 52Q20 36 32 20Z" fill="#052e16" opacity=".55"/><path d="M52 6L44 20M52 6L57 18" stroke="${c}" stroke-width="3" stroke-linecap="round"/><ellipse cx="23" cy="26" rx="5" ry="3" fill="#fff" opacity=".6"/>`,
    hourglass: `<path d="M16 6H48M16 58H48" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M20 8Q20 28 32 32Q44 28 44 8Z" fill="url(#g)" opacity=".9"/><path d="M20 56Q20 36 32 32Q44 36 44 56Z" fill="#24263a"/><path d="M20 8Q20 28 32 32Q44 28 44 8ZM20 56Q20 36 32 32Q44 36 44 56Z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><path d="M32 36V54" stroke="#fef9c3" stroke-width="2"/>`
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>${art[item.icon] || art.core}</svg>`;
};
const itemIconUri = id => "data:image/svg+xml;utf8," + encodeURIComponent(itemIconSvg(id));

const PORTRAITS = {
  vexar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="pv" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#4c3a8a"/><stop offset="1" stop-color="#110f1d"/></radialGradient></defs><rect width="120" height="120" fill="url(#pv)"/><path d="M14 120L22 96Q60 82 98 96L106 120Z" fill="#4b5068"/><path d="M12 112L26 92 40 106Z" fill="#22d3ee"/><path d="M108 112L94 92 80 106Z" fill="#22d3ee"/><polygon points="60,98 67,109 60,120 53,109" fill="#a78bfa"/><rect x="49" y="74" width="22" height="16" fill="#24263a"/><path d="M34 52L44 26 60 16 76 26 86 52 80 80 60 90 40 80Z" fill="#8087a8" stroke="#24263a" stroke-width="3" stroke-linejoin="round"/><path d="M60 3L68 24 60 19 52 24Z" fill="#22d3ee"/><path d="M39 50H81L77 66H43Z" fill="#a78bfa" stroke="#24263a" stroke-width="2"/><rect x="45" y="55" width="30" height="4" fill="#fef3c7" opacity=".9"/><path d="M47 76H73L66 86H54Z" fill="#24263a"/><path d="M60 26V48" stroke="#24263a" stroke-width="2"/></svg>`,
  kaelen: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="pk" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#5b1230"/><stop offset="1" stop-color="#130810"/></radialGradient></defs><rect width="120" height="120" fill="url(#pk)"/><ellipse cx="20" cy="108" rx="24" ry="16" fill="#44273f"/><ellipse cx="100" cy="108" rx="24" ry="16" fill="#44273f"/><path d="M6 100L0 80 20 94Z" fill="#e11d48"/><path d="M114 100L120 80 100 94Z" fill="#e11d48"/><rect x="48" y="76" width="24" height="16" fill="#24263a"/><path d="M34 40Q16 34 10 10 34 20 44 32Z" fill="#9ca3af"/><path d="M86 40Q104 34 110 10 86 20 76 32Z" fill="#9ca3af"/><path d="M32 52Q34 22 60 18 86 22 88 52L82 80 60 92 38 80Z" fill="#44273f" stroke="#1a0b14" stroke-width="3" stroke-linejoin="round"/><path d="M54 22H66L64 78H56Z" fill="#7f1d1d"/><path d="M37 56L55 60V67L40 65Z" fill="#fb7185"/><path d="M83 56L65 60V67L80 65Z" fill="#fb7185"/><path d="M70 28L84 62" stroke="#e11d48" stroke-width="2.5"/><path d="M45 80H75M47 86H73" stroke="#1a0b14" stroke-width="3"/></svg>`,
  lyra: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="pl" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#312e81"/><stop offset="1" stop-color="#0b0a1c"/></radialGradient><radialGradient id="po" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#8b5cf6"/></radialGradient></defs><rect width="120" height="120" fill="url(#pl)"/><g fill="#e0e7ff"><circle cx="14" cy="16" r="1.5"/><circle cx="104" cy="22" r="1.2"/><circle cx="24" cy="60" r="1"/><circle cx="100" cy="64" r="1.6"/><circle cx="90" cy="10" r="1"/></g><path d="M10 120Q18 92 60 86 102 92 110 120Z" fill="#4c1d95"/><path d="M38 92Q60 110 82 92" fill="none" stroke="#facc15" stroke-width="3"/><path d="M28 64Q28 16 60 14 92 16 92 64L86 92Q60 102 34 92Z" fill="#6d28d9" stroke="#2e1065" stroke-width="3" stroke-linejoin="round"/><ellipse cx="60" cy="62" rx="25" ry="29" fill="#1e1b4b"/><ellipse cx="60" cy="62" rx="21" ry="25" fill="#ddd6fe"/><ellipse cx="52" cy="60" rx="4.5" ry="2.6" fill="#22d3ee"/><ellipse cx="68" cy="60" rx="4.5" ry="2.6" fill="#22d3ee"/><circle cx="52" cy="60" r="1.2" fill="#fff"/><circle cx="68" cy="60" r="1.2" fill="#fff"/><path d="M60 34l2.6 6.2 6.4.5-4.9 4.1 1.6 6.3-5.7-3.5-5.7 3.5 1.6-6.3-4.9-4.1 6.4-.5z" fill="#facc15"/><path d="M55 74Q60 78 65 74" fill="none" stroke="#7c3aed" stroke-width="2"/><ellipse cx="60" cy="10" rx="24" ry="5" fill="none" stroke="#facc15" stroke-width="3"/><circle cx="98" cy="100" r="12" fill="url(#po)"/><circle cx="98" cy="100" r="16" fill="none" stroke="#67e8f9" stroke-width="1.5" opacity=".8"/></svg>`
};

let audioContext;

function beep(freq, duration = .1, type = "square", volume = .12, slide = 0) {
  try {
    audioContext = audioContext || new AudioContext();
    const now = audioContext.currentTime, oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(freq, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + duration);
    gain.gain.setValueAtTime(Math.max(.0001, volume * cfg.vol * cfg.sfx), now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(); oscillator.stop(now + duration);
  } catch (error) { /* audio unavailable */ }
}

// Persistent player profile stored in localStorage under aether_profile_v1.
const xpForLevel = level => 100 + level * 50;
const defaultProfile = () => ({ name: "PLAYER", level: 1, xp: 0, matches: 0, wins: 0, last: "", records: {} });
const loadProfile = () => {
  const profile = defaultProfile();
  const whole = (value, max) => Math.min(max, Math.max(0, Math.floor(Number(value)) || 0));
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (saved && typeof saved === "object") {
      if (typeof saved.name === "string") profile.name = cleanText(saved.name, 14).trim() || profile.name;
      profile.level = Math.max(1, whole(saved.level, 99)); profile.xp = whole(saved.xp, 1e7);
      profile.matches = whole(saved.matches, 1e6); profile.wins = whole(saved.wins, 1e6);
      if (CHAMPION_IDS.includes(saved.last)) profile.last = saved.last;
      for (const id of CHAMPION_IDS) {
        const record = saved.records && saved.records[id];
        if (record && typeof record === "object") profile.records[id] = { k: whole(record.k, 999), d: whole(record.d, 999), a: whole(record.a, 999), cs: whole(record.cs, 9999) };
      }
    }
  } catch (error) { /* storage unavailable or corrupt */ }
  profile.xp = Math.min(profile.xp, xpForLevel(profile.level) - 1);
  return profile;
};
const profile = loadProfile();
const saveProfile = () => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (error) { /* storage unavailable */ } };

// Awards XP and updates the best K/D/A and CS for the champion that was played.
const recordMatch = ({ champion, k, d, a, cs, win }) => {
  const xp = Math.round(55 + (win ? 60 : 0) + k * 10 + a * 5 + cs * .5);
  const score = (kills, deaths, assists) => (kills + assists) / Math.max(1, deaths);
  profile.matches++; if (win) profile.wins++;
  if (CHAMPION_IDS.includes(champion)) {
    profile.last = champion;
    const best = profile.records[champion];
    if (!best) profile.records[champion] = { k, d, a, cs };
    else {
      if (score(k, d, a) > score(best.k, best.d, best.a)) { best.k = k; best.d = d; best.a = a; }
      best.cs = Math.max(best.cs, cs);
    }
  }
  profile.xp += xp;
  let levels = 0;
  while (profile.level < 99 && profile.xp >= xpForLevel(profile.level)) { profile.xp -= xpForLevel(profile.level); profile.level++; levels++; }
  if (profile.level >= 99) profile.xp = Math.min(profile.xp, xpForLevel(99) - 1);
  saveProfile();
  return { xp, levels };
};

// Multiplayer helpers shared by the lobby, champion select and the match.
const defaultChampion = () => (CHAMPION_IDS.includes(profile.last) ? profile.last : CHAMPION_IDS[0]);
const makeMeta = name => ({ name, team: 0, lane: 0, champion: defaultChampion(), ping: -1, locked: false });
const laneName = lane => (lane < 0 ? "Top" : lane > 0 ? "Bot" : "Mid");
const randomCode = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.random() * 32 | 0]).join("");
const describePeerError = err => {
  const type = err && err.type ? String(err.type) : "";
  return `${PEER_ERRORS[type] || "Connection error"}${type ? ` (${type})` : ""}`;
};
// Reliable lane: control messages (hello, lobbyState, select, pick, start, command, ping/pong) always go through.
const textEncoder = new TextEncoder();
// PeerJS rejects JSON packets of about 16 KB or more, so larger messages travel as ordered parts.
const safeSend = (conn, data) => {
  try {
    if (!conn || !conn.open) return false;
    const text = JSON.stringify(data);
    if (textEncoder.encode(text).length <= PACKET_LIMIT) conn.send(data);
    else {
      const count = Math.ceil(text.length / PART_SIZE);
      for (let index = 0; index < count; index++) conn.send({ type: "part", index, count, text: text.slice(index * PART_SIZE, (index + 1) * PART_SIZE) });
    }
    return true;
  } catch (error) { return false; /* connection closing */ }
};
// Fast lane gate: high-frequency traffic (snapshots, input keepalives) is dropped while the DataChannel buffer is backed up.
const canSend = conn => !!conn && conn.open !== false && (!conn.dataChannel || conn.dataChannel.bufferedAmount < BUFFER_LIMIT);
const smoothPing = (previous, sample) => (Number.isFinite(previous) && previous >= 0 ? Math.round(previous * .5 + sample * .5) : sample);
const copyText = async text => {
  try { await navigator.clipboard.writeText(text); return true; } catch (error) { /* fall back below */ }
  try {
    const box = document.createElement("textarea"); box.value = text; box.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(box); box.select();
    const ok = document.execCommand("copy"); box.remove(); return ok;
  } catch (error) { return false; }
};

// Live 3D map backdrop shown behind the menu and pre-game screens; fully disposed once a match starts.
let backdrop = null;

function stopBackdrop() {
  if (backdrop) { backdrop.stop(); backdrop = null; }
}

function startBackdrop() {
  if (backdrop || !window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (error) { return; }
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.domElement.style.cssText = "position:fixed;left:0;top:0;display:block;z-index:1";
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07070f); scene.fog = new THREE.Fog(0x07070f, 120, 320);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 600);
  const resize = () => {
    const width = Math.max(1, innerWidth), height = Math.max(1, innerHeight);
    renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix();
  };
  resize(); addEventListener("resize", resize);
  scene.add(new THREE.HemisphereLight(0xa5b4fc, 0x1a2e1a, .95));
  const sun = new THREE.DirectionalLight(0xfff1dc, .8); sun.position.set(60, 100, 40); scene.add(sun);

  const CORE_X = 165;
  const laneZ = x => 18 + 54 * (1 - (x / 180) ** 2);
  const edgeZ = x => 14 + 84 * Math.max(0, 1 - (x / 185) ** 2);
  const colorOf = team => (team === 0 ? 0x22d3ee : 0xef4444);
  const material = (color, glow = .15, extra = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, flatShading: true, roughness: .7, metalness: .2, ...extra });

  const outline = [];
  for (let x = -185; x <= 185; x += 5) outline.push([x, edgeZ(x)]);
  for (let x = 185; x >= -185; x -= 5) outline.push([x, -edgeZ(x)]);
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1])))), new THREE.MeshStandardMaterial({ color: 0x15281d, roughness: 1, side: THREE.DoubleSide }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  const strip = (points, width, y, stripMaterial) => {
    const positions = [], indices = [];
    points.forEach((point, i) => {
      const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
      const tx = next.x - prev.x, tz = next.z - prev.z, size = Math.hypot(tx, tz) || 1;
      const nx = -tz / size * width / 2, nz = tx / size * width / 2;
      positions.push(point.x + nx, y, point.z + nz, point.x - nx, y, point.z - nz);
      if (i < points.length - 1) { const b = i * 2; indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, stripMaterial));
  };
  const laneMaterial = material(0x2a2c40, .12, { side: THREE.DoubleSide });
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: .65, side: THREE.DoubleSide });
  for (const lane of [-1, 1]) {
    const points = [];
    for (let x = -CORE_X; x <= CORE_X; x += 4) points.push({ x, z: lane * laneZ(x) });
    strip(points, LANE_WIDTH, .08, laneMaterial);
  }
  for (const side of [-1, 1]) {
    const border = [];
    for (let x = -184; x <= 184; x += 4) border.push({ x, z: side * (edgeZ(x) - 1.4) });
    strip(border, 1.6, .12, edgeMaterial);
  }

  // Rocky rim around the arena.
  const rimSpots = [];
  outline.forEach((point, i) => {
    const next = outline[(i + 1) % outline.length], length = Math.hypot(next[0] - point[0], next[1] - point[1]);
    const steps = Math.max(1, Math.round(length / 5));
    for (let k = 0; k < steps; k++) rimSpots.push([point[0] + (next[0] - point[0]) * k / steps, point[1] + (next[1] - point[1]) * k / steps]);
  });
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), material(0x2b2d3f, .05), rimSpots.length);
  const dummy = new THREE.Object3D();
  rimSpots.forEach(([x, z], i) => {
    const size = 2 + Math.random() * 1.6, outward = Math.abs(x) > 183 ? [Math.sign(x) * 3, 0] : [0, (Math.sign(z) || 1) * 3];
    dummy.position.set(x + outward[0], size * .5, z + outward[1]); dummy.rotation.set(Math.random(), Math.random() * 6, 0);
    dummy.scale.set(size, size * (.8 + Math.random() * .6), size); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  });
  rocks.frustumCulled = false; scene.add(rocks);

  const bodies = [], spinners = [];
  const makeStructure = (kind, team, x, z, scale) => {
    const group = new THREE.Group(), stone = material(0x4b5068, .08), dark = material(0x24263a, .05), glow = material(colorOf(team), .9);
    const add = (geometry, mat, y) => { const mesh = new THREE.Mesh(geometry, mat); mesh.position.y = y; group.add(mesh); return mesh; };
    add(new THREE.CylinderGeometry(2.1, 2.5, .8, 8), dark, .4);
    add(new THREE.CylinderGeometry(1.35, 1.75, 2.6, 6), stone, 2.1);
    add(new THREE.CylinderGeometry(.92, 1.25, 2.1, 6), stone, 4.7);
    const crystal = add(new THREE.OctahedronGeometry(.95), glow, 7.7); crystal.scale.y = 1.4;
    const halo = add(new THREE.TorusGeometry(1.5, .1, 6, 28), glow, 7.7); halo.rotation.x = Math.PI / 2;
    group.position.set(x, 0, z); group.scale.setScalar(scale); scene.add(group);
    spinners.push(crystal);
    bodies.push({ kind, team, x, z, structure: true, stealth: false, fogHidden: false, group });
  };
  for (const team of [0, 1]) {
    const side = team === 0 ? -1 : 1;
    makeStructure("core", team, side * CORE_X, 0, 1.9);
    makeStructure("tower", team, side * 142, 0, 1.15);
    for (const lane of [-1, 1]) for (const tx of [70, 112]) makeStructure("tower", team, side * tx, lane * laneZ(side * tx), 1);
  }

  const makeWalker = (team, hero) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(hero ? .8 : .6, hero ? 3 : 1.8, 6), material(colorOf(team), .35)); body.position.y = hero ? 1.5 : .9; group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(hero ? .5 : .35, 8, 6), material(0xe5e7eb, .2)); head.position.y = hero ? 3.4 : 2.1; group.add(head);
    scene.add(group); return group;
  };
  const walkers = [];
  for (const team of [0, 1]) for (const lane of [-1, 1]) for (let i = 0; i < 5; i++) {
    const dir = team === 0 ? 1 : -1, hero = i === 4;
    const walker = {
      kind: hero ? "hero" : "minion", team, lane, dir, speed: hero ? 7.5 : 6, offset: i % 2 ? 1.2 : -1.2, structure: false, stealth: false, fogHidden: false,
      x: -dir * (150 - i * 6 - (hero ? 22 : 0)), z: 0, group: makeWalker(team, hero)
    };
    walkers.push(walker); bodies.push(walker);
  }

  // Visibility-only Fog of War: enemy walkers are hidden outside allied vision, but the ground stays bright.
  const watchedBy = (watchers, body) => watchers.some(watcher => Math.hypot(watcher.x - body.x, watcher.z - body.z) <= VISION_RANGE[watcher.kind]);
  const computeBackdropVision = () => {
    const watchers = bodies.filter(body => body.team === 0 && VISION_RANGE[body.kind]);
    for (const body of bodies) {
      body.fogHidden = !(body.team === 0 || body.structure || (!body.stealth && watchedBy(watchers, body)));
      body.group.visible = !body.fogHidden;
    }
  };

  let angle = Math.random() * 6.28, elapsed = 0, visionTimer = 0, frameId = 0, last = performance.now();
  const loop = now => {
    frameId = requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (document.hidden) return;
    elapsed += dt; angle += dt * .06;
    for (const walker of walkers) {
      walker.x += walker.dir * walker.speed * dt;
      if (walker.x * walker.dir > 150) walker.x = -walker.dir * 150;
      walker.z = walker.lane * laneZ(walker.x) + walker.offset;
      walker.group.position.set(walker.x, Math.abs(Math.sin(elapsed * 6 + walker.x)) * .12, walker.z);
      walker.group.rotation.y = walker.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    spinners.forEach((crystal, i) => { crystal.rotation.y += dt * 1.6; crystal.position.y = 7.7 + Math.sin(elapsed * 2 + i) * .25; });
    visionTimer -= dt;
    if (visionTimer <= 0) { visionTimer = .2; computeBackdropVision(); }
    const targetX = Math.sin(angle * .7) * 40, targetZ = Math.cos(angle * .5) * 15;
    camera.position.set(targetX + Math.cos(angle) * 115, 72 + Math.sin(angle * .8) * 10, targetZ + Math.sin(angle) * 85);
    camera.lookAt(targetX, 0, targetZ);
    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(loop);

  backdrop = {
    stop() {
      cancelAnimationFrame(frameId); removeEventListener("resize", resize);
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) [].concat(object.material).forEach(mat => { if (mat.map) mat.map.dispose(); mat.dispose(); });
      });
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}

class Stats {
  #champion; #hp; #maxHp; #mana; #maxMana; #manaRegen; #gold = 300; #xp = 0; #level = 1;
  #attackDamage; #attackSpeed; #moveSpeed; #lifesteal = 0; #critChance = BASE_CRIT; #abilityPower = 0; #skillPoints = 1; #ultPoints = 0;
  #cooldowns = [0, 0, 0, 0]; #ranks = [0, 0, 0, 0]; #items = [];
  constructor(championId) {
    this.#champion = CHAMPION_IDS.includes(championId) ? championId : "vexar";
    const base = CHAMPIONS[this.#champion].base;
    this.#hp = this.#maxHp = base.hp; this.#mana = this.#maxMana = base.mana; this.#manaRegen = base.regen;
    this.#attackDamage = base.ad; this.#attackSpeed = base.as; this.#moveSpeed = base.ms;
  }
  get hp() { return this.#hp; } get maxHp() { return this.#maxHp; }
  get mana() { return this.#mana; } get maxMana() { return this.#maxMana; } get regen() { return this.#manaRegen; }
  get gold() { return this.#gold; } get xp() { return this.#xp; } get level() { return this.#level; }
  get ad() { return this.#attackDamage; } get as() { return this.#attackSpeed; } get ms() { return this.#moveSpeed; }
  get ap() { return this.#abilityPower; }
  get lifesteal() { return this.#lifesteal; } get crit() { return this.#critChance; }
  get items() { return [...this.#items]; }
  get sp() { return this.#skillPoints; } get up() { return this.#ultPoints; }
  get need() { return this.#level * 110 + 60; }
  rank(i) { return this.#ranks[i]; } cd(i) { return this.#cooldowns[i]; } setCd(i, v) { this.#cooldowns[i] = v; }
  heal(n) { this.#hp = Math.min(this.#maxHp, this.#hp + n); }
  hit(n) { this.#hp = Math.max(0, this.#hp - n); }
  gainMana(n) { this.#mana = Math.min(this.#maxMana, this.#mana + n); }
  refill(frac) {
    this.#hp = Math.min(this.#maxHp, this.#hp + this.#maxHp * frac);
    this.#mana = Math.min(this.#maxMana, this.#mana + this.#maxMana * frac);
  }
  restore() { this.#hp = this.#maxHp; this.#mana = this.#maxMana; }
  useMana(n) { if (this.#mana < n) return false; this.#mana -= n; return true; }
  tick(dt) {
    this.#mana = Math.min(this.#maxMana, this.#mana + this.#manaRegen * 0.45 * dt); this.heal(4 * dt);
    for (let i = 0; i < 4; i++) this.#cooldowns[i] = Math.max(0, this.#cooldowns[i] - dt);
  }
  gain(g) { this.#gold += g; }
  addXp(n) {
    if (this.#level >= 20) return false;
    const growth = CHAMPIONS[this.#champion].growth;
    this.#xp += n; let up = false;
    while (this.#level < 20 && this.#xp >= this.need) {
      this.#xp -= this.need; this.#level++;
      this.#maxHp += growth.hp; this.#hp += growth.hp; this.#maxMana += growth.mana; this.#mana += growth.mana;
      this.#manaRegen += growth.regen; this.#attackDamage += growth.ad; this.#skillPoints++; up = true;
      if (this.#level % 6 === 0) this.#ultPoints++;
    }
    if (this.#level >= 20) this.#xp = 0;
    return up;
  }
  upgrade(i) {
    if (i < 3 && this.#skillPoints > 0 && this.#ranks[i] < 6) { this.#skillPoints--; this.#ranks[i]++; return true; }
    if (i === 3 && this.#ultPoints > 0 && this.#ranks[3] < 3) { this.#ultPoints--; this.#ranks[3]++; return true; }
    return false;
  }
  #applyDelta(delta) {
    this.#attackDamage += delta.ad; this.#attackSpeed += delta.as; this.#moveSpeed += delta.ms; this.#manaRegen += delta.regen;
    this.#lifesteal += delta.lifesteal; this.#critChance += delta.crit; this.#abilityPower += delta.ap;
    this.#maxHp += delta.hp; this.#hp = Math.min(this.#maxHp, Math.max(1, this.#hp + delta.hp));
    this.#maxMana += delta.mana; this.#mana = Math.min(this.#maxMana, Math.max(0, this.#mana + delta.mana));
  }
  buy(id) {
    if (typeof id !== "string" || !ITEM_IDS.includes(id)) return false;
    // Tier 2 legendaries are unique: a second copy can never be bought.
    if (ITEMS[id].tier >= 2 && this.#items.includes(id)) return false;
    const { cost, used } = craftPlan(this.#items, id);
    if (this.#gold < cost || this.#items.length - used.length >= MAX_ITEMS) return false;
    const delta = itemTotals([id]), removed = itemTotals(used);
    for (const key in delta) delta[key] -= removed[key];
    this.#gold -= cost;
    for (const componentId of used) this.#items.splice(this.#items.indexOf(componentId), 1);
    this.#items.push(id);
    this.#applyDelta(delta);
    return true;
  }
  // Sells one owned item for 70% of its gold value and removes its stat bonuses.
  sell(id) {
    const index = typeof id === "string" ? this.#items.indexOf(id) : -1;
    if (index < 0 || !ITEMS[id]) return false;
    const delta = itemTotals([id]);
    for (const key in delta) delta[key] = -delta[key];
    this.#items.splice(index, 1);
    this.#applyDelta(delta);
    this.#gold += Math.round(ITEMS[id].price * SELL_RATIO);
    return true;
  }
  valid() {
    if (this.#items.length > MAX_ITEMS || !this.#items.every(id => ITEM_IDS.includes(id))) return false;
    const legendary = this.#items.filter(id => ITEMS[id].tier >= 2);
    if (new Set(legendary).size !== legendary.length) return false;
    const { base, growth } = CHAMPIONS[this.#champion], bonus = itemTotals(this.#items);
    const lv = this.#level, gained = lv - 1, spent = this.#ranks[0] + this.#ranks[1] + this.#ranks[2];
    return this.#hp <= this.#maxHp + .01 && lv <= 20 && spent <= lv && this.#ranks[3] <= Math.floor(lv / 6)
      && this.#maxHp <= base.hp + growth.hp * gained + bonus.hp + .01
      && this.#attackDamage <= base.ad + growth.ad * gained + bonus.ad + .01
      && this.#attackSpeed <= base.as + bonus.as + .001 && this.#moveSpeed <= base.ms + bonus.ms + .001
      && this.#mana <= this.#maxMana + .01 && this.#maxMana <= base.mana + growth.mana * gained + bonus.mana + .01
      && this.#manaRegen <= base.regen + growth.regen * gained + bonus.regen + .001
      && this.#lifesteal <= bonus.lifesteal + .001 && this.#critChance <= BASE_CRIT + bonus.crit + .001
      && this.#abilityPower <= bonus.ap + .001;
  }
  snapshot() {
    return {
      hp: this.#hp, maxHp: this.#maxHp, mana: this.#mana, maxMana: this.#maxMana, gold: this.#gold, xp: this.#xp,
      need: this.need, level: this.#level, ms: this.#moveSpeed, ap: this.#abilityPower, sp: this.#skillPoints, up: this.#ultPoints,
      ranks: [...this.#ranks], cooldowns: [...this.#cooldowns], items: [...this.#items]
    };
  }
}
Object.freeze(Stats.prototype);

// Read-only mirror used by guests; the real Stats only live on the host. Snapshots may carry only the changed or relevant fields, so updates merge.
function createStatsView(initial) {
  let data = initial;
  const view = { update: next => { data = { ...data, ...next }; }, rank: i => data.ranks[i], cd: i => data.cooldowns[i] };
  ["hp", "maxHp", "mana", "maxMana", "gold", "xp", "need", "level", "ms", "ap", "sp", "up", "items"].forEach(key => {
    Object.defineProperty(view, key, { get: () => data[key] });
  });
  return Object.freeze(view);
}

const start = items => {
  ITEMS = items; ITEM_IDS = Object.freeze(Object.keys(items));
  const css = document.createElement("style");
  css.textContent = `
  #a-ui{position:fixed;inset:0;font:14px system-ui,sans-serif;color:#e5e7eb;user-select:none;z-index:10}
  #a-ui.in-game{pointer-events:none}
  #a-ui .a-screen{position:absolute;inset:0;background:radial-gradient(ellipse at center,#0f0f17f2 0%,#0f0f17b8 60%,#0f0f1780 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;pointer-events:auto}
  #a-ui .a-screen.in{animation:a-in 220ms cubic-bezier(.22,1,.36,1) backwards}
  #a-ui .a-screen.out{animation:a-out 220ms cubic-bezier(.22,1,.36,1) forwards;pointer-events:none}
  #a-ui .a-screen.in>*,#a-ui .a-screen.in .a-cards>*,#a-ui .a-screen.in .a-stagger>*{animation:a-rise 220ms cubic-bezier(.22,1,.36,1) backwards}
  @keyframes a-in{from{opacity:0;transform:translateX(28px) scale(.97)}to{opacity:1;transform:none}}
  @keyframes a-out{from{opacity:1;transform:none}to{opacity:0;transform:translateX(-28px) scale(.97)}}
  @keyframes a-rise{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
  #a-ui h1{color:#8b5cf6;letter-spacing:6px;margin:0 0 12px;text-shadow:0 0 18px #8b5cf666,0 0 2px #22d3ee} #a-ui h2{margin:0;color:#c4b5fd}
  #a-ui button{background:#1a1a28;color:#e5e7eb;border:1px solid #8b5cf6;padding:9px 22px;cursor:pointer;min-width:200px;transition:transform .14s cubic-bezier(.22,1,.36,1),background .14s,border-color .14s,box-shadow .14s}
  #a-ui button:hover{background:#8b5cf6} #a-ui input[type=text]{background:#1a1a28;color:#fff;border:1px solid #444;padding:8px;text-transform:uppercase;width:90px}
  #a-ui .a-screen button:hover{transform:translateY(-2px);border-color:#22d3ee;box-shadow:0 0 14px #22d3ee55}
  #a-ui .a-screen button:active{transform:scale(.98);box-shadow:none}
  #a-ui .a-screen button:disabled{opacity:.6;transform:none;box-shadow:none}
  #a-ui .row{display:flex;gap:10px;align-items:center} #a-ui .grid{display:grid;grid-template-columns:repeat(4,110px);gap:10px}
  #a-ui .slot{height:90px;border:1px dashed #444;display:flex;align-items:center;justify-content:center;color:#777;text-align:center;font-size:12px}
  #a-ui .slot.on{border:1px solid #8b5cf6;color:#c4b5fd}
  #a-ui .a-select{justify-content:flex-start;overflow:auto;padding:16px;box-sizing:border-box}
  .a-select>*{flex-shrink:0} .a-cards{display:flex;flex-wrap:wrap;gap:18px;justify-content:center;margin-top:8px}
  .a-card{width:150px;box-sizing:border-box;background:#161622;border:2px solid #333348;border-radius:10px;padding:12px 10px 10px;cursor:pointer;text-align:center;transition:transform .14s cubic-bezier(.22,1,.36,1),border-color .14s,box-shadow .14s}
  .a-card.on{border-color:#8b5cf6;box-shadow:0 0 18px #8b5cf699}
  #a-ui .a-card:hover{transform:translateY(-2px);border-color:#22d3ee;box-shadow:0 0 16px #22d3ee55}
  #a-ui .a-card:active{transform:scale(.98)}
  .a-portrait{width:120px;height:120px;margin:0 auto 8px;border-radius:50%;overflow:hidden;border:2px solid #8b5cf6;background:#0f0f17}
  .a-portrait svg{width:100%;height:100%;display:block}
  .a-card h3{margin:0 0 6px;color:#c4b5fd;font-size:16px} .a-tag{display:inline-block;border:1px solid #8b5cf6;color:#c4b5fd;font-size:11px;padding:2px 8px}
  #a-ui .a-menuscreen{display:grid;grid-template-columns:1fr minmax(260px,1.1fr) 1fr;grid-template-rows:auto 1fr auto;align-items:stretch;justify-content:stretch;gap:16px;padding:28px 40px;box-sizing:border-box;background:linear-gradient(90deg,#0f0f17f2 0%,#0f0f17a8 50%,#0f0f1766 100%)}
  .a-left{grid-column:1;grid-row:1/4;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:12px}
  #a-ui .a-left h1{font-size:44px;line-height:1.1;margin:0 0 16px;text-shadow:0 0 22px #8b5cf6aa,2px 2px 0 #22d3ee55}
  #a-ui .a-left button{min-width:230px;text-align:left;letter-spacing:3px;padding:12px 24px}
  .a-panel{background:#0f0f17e8;border:1px solid #8b5cf6;border-radius:10px;padding:14px 16px;box-shadow:0 0 24px #8b5cf622;box-sizing:border-box}
  .a-profile{grid-column:3;grid-row:1;justify-self:end;width:250px}
  #a-ui .a-profile input[type=text]{width:100%;box-sizing:border-box;text-transform:none;font-size:16px;font-weight:bold;color:#c4b5fd;border-color:#8b5cf6}
  #a-ui .a-profile input[type=text]:focus{outline:none;border-color:#22d3ee;box-shadow:0 0 10px #22d3ee55}
  .a-lvl{margin-top:8px;font-size:12px;letter-spacing:2px;color:#22d3ee;display:flex;justify-content:space-between}
  .a-xp{height:8px;background:#222;margin:6px 0 2px;border-radius:4px;overflow:hidden} .a-xp i{display:block;height:100%;background:linear-gradient(90deg,#8b5cf6,#22d3ee)}
  .a-xpt{font-size:11px;color:#9ca3af}
  .a-champ{grid-column:2;grid-row:1/4;align-self:center;justify-self:center;width:260px;text-align:center}
  #a-ui .a-champ .a-portrait{width:150px;height:150px;border-color:#22d3ee;box-shadow:0 0 22px #22d3ee44}
  .a-champ .a-label{font-size:11px;letter-spacing:3px;color:#9ca3af;margin-bottom:10px}
  .a-rec{margin-top:10px;font-size:12px;color:#9ca3af;line-height:1.7} .a-rec b{color:#22d3ee}
  .a-quick{grid-column:3;grid-row:3;justify-self:end;align-self:end;width:250px;display:flex;flex-direction:column;gap:6px}
  .a-quick .a-label{font-size:11px;letter-spacing:3px;color:#9ca3af} .a-qline{font-size:12px;color:#c4b5fd} .a-qline b{color:#22d3ee}
  #a-ui .a-quick button{min-width:0;width:100%;margin-top:6px}
  @media(max-width:820px){#a-ui .a-menuscreen{grid-template-columns:1fr;grid-template-rows:none;overflow:auto;padding:18px}.a-left,.a-profile,.a-champ,.a-quick{grid-column:1;grid-row:auto;justify-self:stretch;width:auto}}
  .a-roomcode{font-size:12px;letter-spacing:2px;color:#9ca3af;display:flex;align-items:center;gap:12px}
  .a-roomcode b{color:#22d3ee;font-size:24px;letter-spacing:6px}
  #a-ui .a-roomcode button{min-width:0;padding:5px 12px;font-size:12px;letter-spacing:0}
  .a-lobby{display:grid;grid-template-columns:repeat(2,minmax(280px,360px));gap:16px;max-width:calc(100% - 16px)}
  .a-lteam{background:#0f0f17e8;border:1px solid #8b5cf6;border-radius:10px;padding:10px 12px;box-sizing:border-box;min-height:110px}
  .a-lteam h3{margin:0 0 6px;font-size:14px;letter-spacing:3px}
  .a-lteam.blue h3{color:#22d3ee} .a-lteam.red h3{color:#ef4444}
  .a-lteam.blue{border-color:#22d3ee88} .a-lteam.red{border-color:#ef444488}
  .a-lrow{display:grid;grid-template-columns:38px 1fr auto;gap:8px;align-items:center;padding:5px 4px;border-bottom:1px solid #26263a;font-size:12px}
  .a-lrow.me{background:#1a1a2c} .a-lrow small{color:#9ca3af;font-size:11px}
  .a-lchips{display:flex;gap:6px;align-items:center}
  .a-chip{border:1px solid;padding:2px 8px;font-size:11px;border-radius:4px}
  #a-ui .a-lchips button{min-width:56px;padding:3px 8px;font-size:11px}
  .a-lempty{color:#6b7280;font-size:12px;padding:8px 4px}
  .a-picks{display:flex;gap:10px;justify-content:center}
  .a-pc{width:96px;box-sizing:border-box;background:#161622;border:2px solid #333348;border-radius:8px;padding:6px;text-align:center;cursor:pointer;font-size:12px;color:#c4b5fd;transition:transform .14s cubic-bezier(.22,1,.36,1),border-color .14s,box-shadow .14s}
  .a-pc.on{border-color:#8b5cf6;box-shadow:0 0 14px #8b5cf699}
  #a-ui .a-pc:hover{transform:translateY(-2px);border-color:#22d3ee}
  .a-pc .a-portrait{width:56px;height:56px;margin:0 auto 4px}
  .a-lnote{font-size:12px;color:#9ca3af} .a-linfo{font-size:12px;color:#22d3ee;min-height:16px}
  @media(max-width:760px){.a-lobby{grid-template-columns:1fr}}
  #a-hud{position:absolute;inset:0;pointer-events:none}
  #a-hud .p{background:#0f0f17cc;border:1px solid #8b5cf6;padding:6px 10px}
  #a-top{position:absolute;top:8px;left:50%;transform:translateX(-50%);white-space:pre}
  #a-announce{position:absolute;top:52px;left:50%;transform:translateX(-50%);display:none;white-space:nowrap;font-size:26px;font-weight:900;letter-spacing:3px;padding:8px 28px;background:#0f0f17dd;border:2px solid currentColor;text-shadow:0 0 12px currentColor,0 2px 4px #000;z-index:4}
  #a-announce.show{display:block;animation:a-banner .35s ease-out}
  @keyframes a-banner{from{opacity:0;transform:translateX(-50%) translateY(-18px) scale(.9)}to{opacity:1;transform:translateX(-50%)}}
  #a-bot{position:absolute;bottom:10px;left:50%;width:max-content;transform:translateX(-50%);transform-origin:bottom center;display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
  .a-bar{width:240px;height:16px;background:#222;position:relative;margin:2px 0} .a-bar i{position:absolute;left:0;top:0;bottom:0;transition:width .12s linear}
  .a-bar span{position:absolute;inset:0;text-align:center;font-size:11px;line-height:16px;text-shadow:0 0 2px #000}
  #a-abilities{display:flex;gap:10px;align-items:flex-end}
  .a-slot{position:relative;display:flex;flex-direction:column;align-items:center}
  .a-ab{width:64px;height:64px;background:#1a1a28;border:2px solid #8b5cf6;position:relative;text-align:center}
  .a-ab.armed{border-color:#f43f5e;box-shadow:0 0 14px #f43f5e}
  .a-ab .k{font-size:22px;line-height:40px;display:block} .a-ab .cd{position:absolute;inset:0;background:#000b;color:#fff;font-size:20px;line-height:64px;display:none}
  .a-ab .pips{position:absolute;bottom:1px;left:0;right:0;font-size:8px;color:#8b5cf6} .a-ab .cost{position:absolute;top:1px;right:3px;font-size:10px;color:#38bdf8}
  .a-ab .badge{position:absolute;left:-6px;top:-6px;background:#e11d48;color:#fff;border-radius:8px;font-size:10px;padding:1px 5px;display:none;white-space:nowrap}
  #a-ui .a-slot .plus{position:absolute;left:50%;transform:translateX(-50%);top:-26px;width:24px;height:20px;min-width:0;padding:0;display:none;background:#8b5cf6;color:#fff;border:0;cursor:pointer}
  #a-hud #a-items{display:grid;grid-template-columns:repeat(3,38px);gap:5px;padding:6px}
  .a-item{width:38px;height:31px;box-sizing:border-box;border:1px dashed #444;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:12px}
  .a-item.on{border-style:solid;background:#1a1a28} .a-item img{width:26px;height:26px;display:block;pointer-events:none}
  #a-ui #a-shopbtn{grid-column:1/-1;min-width:0;padding:4px 6px;font-size:11px}
  #a-mm{position:absolute;right:10px;bottom:10px;border:2px solid #8b5cf6;border-radius:50%/50%;background:#0f0f17cc;transform-origin:bottom right}
  #a-shop{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:none;pointer-events:auto;max-height:calc(100% - 60px);max-width:calc(100% - 24px);overflow:auto;z-index:6;padding:14px 16px;box-shadow:0 0 40px #000c,0 0 26px #8b5cf655}
  .a-shophead{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px;color:#c4b5fd}
  .a-shophead span{font-size:11px;color:#9ca3af;flex:1}
  .a-tier{margin:12px 0 0;font-size:11px;letter-spacing:2px;color:#a78bfa}
  .a-shopgrid{display:grid;grid-template-columns:repeat(3,210px);gap:10px;margin-top:8px;align-items:start}
  .a-shopcard{display:flex;flex-direction:column;gap:4px}
  #a-ui #a-shop .a-shopgrid button[data-b]{display:flex;gap:10px;align-items:center;min-width:0;padding:8px 10px;text-align:left;font-size:11px;line-height:1.5}
  #a-ui #a-shop button.off{opacity:.45}
  .a-comps{font-size:11px;line-height:1.5;padding:4px 8px;background:#12121d;border:1px solid #26263a}
  .a-comps .own{color:#4ade80} .a-comps .need{color:#fbbf24}
  #a-ui #a-shop .a-qbtn{min-width:0;width:100%;padding:5px 6px;font-size:11px;border-color:#22d3ee}
  .a-sellrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;min-height:24px;align-items:center}
  #a-ui #a-shop .a-sellrow button{min-width:0;padding:4px 8px;font-size:11px;border-color:#f87171}
  #a-ui #a-shop .a-sellrow button:hover{background:#7f1d1d}
  #a-shop button img{width:52px;height:52px;flex:none;pointer-events:none}
  #a-shop button b{display:block;font-size:12px} #a-shop button em{display:block;font-style:normal;color:#facc15;margin-bottom:2px}
  #a-shop .a-passive{display:block;color:#fcd34d;margin-top:3px} #a-shop .a-recipe{display:block;color:#9ca3af;margin-top:2px}
  #a-ui #a-shop #a-shopx{min-width:0;width:28px;height:28px;padding:0;font-size:20px;line-height:1}
  #a-hud #a-tip{position:absolute;display:none;transform:translateX(-50%);width:max-content;max-width:250px;font-size:12px;line-height:1.4;white-space:pre-line;z-index:7}
  #a-tab{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:none;pointer-events:auto;width:min(980px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;box-sizing:border-box;background:#0f0f17ee;border:1px solid #8b5cf6;padding:14px 16px;z-index:8;box-shadow:0 0 40px #000c,0 0 26px #8b5cf655}
  .a-tabcols{display:grid;grid-template-columns:1fr 1fr;gap:18px}
  .a-team h3{margin:0 0 6px;font-size:15px;letter-spacing:3px}
  .a-team.blue h3{color:#22d3ee} .a-team.red h3{color:#ef4444}
  .a-row{display:grid;grid-template-columns:40px minmax(70px,1fr) 38px 72px 52px auto;gap:8px;align-items:center;padding:4px 6px;border-bottom:1px solid #26263a;font-size:12px}
  .a-row.head{color:#9ca3af;font-size:10px;letter-spacing:1px;border-bottom:1px solid #8b5cf6}
  .a-row.me{background:#1a1a2c} .a-row.dead{opacity:.5}
  .a-sport{width:38px;height:38px;border-radius:50%;overflow:hidden;border:1px solid #8b5cf6} .a-sport svg{width:100%;height:100%;display:block}
  .a-sitems{display:grid;grid-template-columns:repeat(6,24px);gap:3px}
  .a-sitems img,.a-sitems .a-empty{width:24px;height:24px;box-sizing:border-box;display:block}
  .a-sitems .a-empty{border:1px dashed #444}
  .a-f{position:absolute;font-weight:bold;text-shadow:0 0 3px #000;transform:translate(-50%,-50%)}`;
  document.head.appendChild(css);
  const ui = document.createElement("div"); ui.id = "a-ui"; document.body.appendChild(ui);
  startBackdrop();
  if (!backdrop) ui.style.background = "#0f0f17";

  // Swaps screens with a 220ms slide/scale/fade and staggers the entrance of cards and buttons.
  const screen = html => {
    ui.querySelectorAll(":scope > .a-screen").forEach(old => { old.classList.add("out"); setTimeout(() => old.remove(), 220); });
    const element = document.createElement("div"); element.className = "a-screen in"; element.innerHTML = html;
    ui.appendChild(element);
    const stagger = parent => [...parent.children].forEach((child, i) => { child.style.animationDelay = Math.min(i, 8) * 45 + "ms"; });
    stagger(element); element.querySelectorAll(".a-cards, .a-stagger").forEach(stagger);
    return element;
  };

  // Network state. net.onData is the persistent router for every PeerJS connection; net.screen holds the
  // handlers of the active screen (champion select or match) so packets are never lost between screens.
  // net.cleanups collects timers and watchers that resetNetwork() must cancel so rejoining never leaves stale callbacks behind.
  function freshNet() {
    return {
      peer: null, role: "solo", guests: [], hostConn: null, started: false, inGame: false, code: "", rejected: false,
      heartbeat: 0, ping: -1, hostMeta: makeMeta(profile.name), myChoice: defaultChampion(), lobbyState: null, lobbyView: null,
      pending: null, notify: null, screen: null, cleanups: [], onData: route
    };
  }
  const net = freshNet();
  let lobbyBots = true, selectTimer = 0;
  const say = text => { if (net.notify) net.notify(text); };

  function resetNetwork() {
    clearInterval(selectTimer); clearInterval(net.heartbeat);
    const { peer, cleanups } = net;
    (cleanups || []).forEach(cleanup => { try { cleanup(); } catch (error) { /* already cleared */ } });
    Object.assign(net, freshNet());
    if (peer) {
      try { peer.destroy(); } catch (error) { /* already destroyed */ }
      try { peer.removeAllListeners(); } catch (error) { /* listeners already removed */ }
    }
  }

  // Keeps the PeerJS signaling socket alive: on "disconnected" it calls reconnect() with exponential backoff.
  // Existing WebRTC data channels keep working while signaling reconnects.
  function watchSignaling(peer) {
    let tries = 0, timer = 0;
    net.cleanups.push(() => clearTimeout(timer));
    peer.on("open", () => { tries = 0; clearTimeout(timer); });
    peer.on("disconnected", () => {
      if (net.peer !== peer || peer.destroyed) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (net.peer !== peer || peer.destroyed || !peer.disconnected) return;
        try { peer.reconnect(); } catch (error) { /* reconnect unavailable */ }
      }, Math.min(10000, 500 * 2 ** tries));
      tries = Math.min(6, tries + 1);
    });
  }

  // 2s ping/pong keepalive; the pong round trip is the live latency in ms. The beat never waits for a pong,
  // and a peer that stays silent for LIVENESS_MS is treated as disconnected.
  function startHeartbeat() {
    clearInterval(net.heartbeat);
    let lastBeat = Date.now();
    net.heartbeat = setInterval(() => {
      const now = Date.now();
      // If this tab itself was frozen, queued packets have not been read yet, so skip the timeout check once.
      const resumed = now - lastBeat > HEARTBEAT_MS * 2;
      lastBeat = now;
      const silent = conn => !resumed && conn.lastSeen && now - conn.lastSeen > LIVENESS_MS;
      if (net.hostConn) {
        const conn = net.hostConn;
        if (silent(conn)) { hostGone(conn); return; }
        safeSend(conn, { type: "ping", t: now });
      } else {
        net.guests.slice().forEach(conn => {
          if (!conn.open || conn.gone) return;
          if (silent(conn)) { guestGone(conn); return; }
          safeSend(conn, { type: "ping", t: now });
        });
      }
    }, HEARTBEAT_MS);
  }

  function collectPart(data, conn) {
    const { index, count, text } = data;
    if (!Number.isInteger(index) || !Number.isInteger(count) || count > MAX_PARTS || typeof text !== "string") return;
    if (index === 0) conn.parts = [];
    if (!conn.parts || conn.parts.length !== index) { conn.parts = null; return; }
    conn.parts.push(text);
    if (conn.parts.length < count) return;
    const joined = conn.parts.join("");
    conn.parts = null;
    let message;
    try { message = JSON.parse(joined); } catch (error) { return; }
    route(message, conn);
  }

  function route(data, conn) {
    if (!data || typeof data !== "object" || typeof data.type !== "string") return;
    conn.lastSeen = Date.now();
    if (data.type === "part") { if (conn === net.hostConn) collectPart(data, conn); return; }
    if (data.type === "ping") { safeSend(conn, { type: "pong", t: data.t }); return; }
    if (data.type === "pong") {
      const ms = Math.round(Date.now() - Number(data.t));
      if (!Number.isFinite(ms) || ms > 20000) return;
      const sample = Math.max(0, ms);
      if (conn === net.hostConn) { net.ping = smoothPing(net.ping, sample); if (net.lobbyView) net.lobbyView.render(); }
      else if (conn.player) {
        const before = conn.player.ping;
        conn.player.ping = smoothPing(before, sample);
        if (!net.started && (before < 0 || Math.abs(conn.player.ping - before) >= 4)) pushLobby();
      }
      return;
    }
    if (conn === net.hostConn) routeFromHost(data, conn); else routeFromGuest(data, conn);
  }

  function routeFromGuest(data, conn) {
    const player = conn.player;
    if (!player || !net.guests.includes(conn)) return;
    if (data.type === "hello") {
      player.name = cleanText(data.name || "GUEST", 14).trim() || "GUEST";
      if (CHAMPION_IDS.includes(data.champion)) player.champion = data.champion;
      if (!net.started) pushLobby();
    } else if (data.type === "pick") {
      if (CHAMPION_IDS.includes(data.champion)) player.champion = data.champion;
      player.locked = !!data.locked;
      if (!net.started) pushLobby(); else if (net.screen && net.screen.data) net.screen.data(data, conn);
    } else if (net.screen && net.screen.data) net.screen.data(data, conn);
  }

  function routeFromHost(data, conn) {
    if (data.type === "lobbyState") {
      if (net.started || !Array.isArray(data.members)) return;
      net.lobbyState = data;
      if (net.lobbyView) net.lobbyView.render(); else lobbyRoom();
    } else if (data.type === "select") {
      if (!net.started && Array.isArray(data.roster) && Number.isInteger(data.you)) {
        net.started = true; net.lobbyView = null; championSelect(data);
      }
    } else if (data.type === "start") {
      if (!net.inGame && Array.isArray(data.roster) && Number.isInteger(data.you)) {
        adoptItems(data.items); net.started = true; net.lobbyView = null; runGame(data);
      }
    } else if (data.type === "reject") {
      net.rejected = true; say(cleanText(data.reason || "Lobby unavailable.", 80));
    } else if (net.screen && net.screen.data) net.screen.data(data, conn);
    else if (data.type === "snapshot" && data.full) net.pending = data;
  }

  // Lobby members as seen by everyone: seat 0 is the host, seat n is net.guests[n - 1].
  function lobbyMembers() {
    const host = net.hostMeta;
    const members = [{ seat: 0, host: true, name: cleanText(profile.name, 14) || "PLAYER", team: host.team, lane: host.lane, champion: host.champion, ping: -1 }];
    net.guests.forEach((conn, i) => {
      const player = conn.player || makeMeta("GUEST");
      members.push({ seat: i + 1, host: false, name: player.name, team: player.team, lane: player.lane, champion: player.champion, ping: player.ping });
    });
    return members;
  }
  const lobbyData = seat => ({ type: "lobbyState", code: net.code, bots: lobbyBots, you: seat, members: lobbyMembers() });
  function pushLobby() {
    net.guests.forEach((conn, i) => { if (conn.open) safeSend(conn, lobbyData(i + 1)); });
    if (net.lobbyView) net.lobbyView.render();
  }
  const freeLane = team => {
    const used = lobbyMembers().filter(member => member.team === team).map(member => member.lane);
    const free = LANES.find(lane => !used.includes(lane));
    return free === undefined ? LANES[used.length % LANES.length] : free;
  };

  // A guest left, timed out or lost its data channel. Idempotent, so the close event and the liveness check can both call it.
  function guestGone(conn) {
    if (conn.gone || !net.guests.includes(conn)) return;
    conn.gone = true;
    if (net.started) { if (net.screen && net.screen.close) net.screen.close(conn); }
    else { net.guests = net.guests.filter(other => other !== conn); pushLobby(); }
    try { conn.close(); } catch (error) { /* already closed */ }
  }

  // The host closed or went silent. Idempotent for the same reason.
  function hostGone(conn) {
    if (conn !== net.hostConn || net.rejected || conn.gone) return;
    conn.gone = true;
    try { conn.close(); } catch (error) { /* already closed */ }
    if (net.started) { if (net.screen && net.screen.close) net.screen.close(conn); }
    else hostLost();
  }

  function hostAccept(conn) {
    conn.on("open", () => {
      if (net.started || net.guests.length >= MAX_GUESTS) {
        safeSend(conn, { type: "reject", reason: net.started ? "Match already started." : "Lobby is full." });
        setTimeout(() => { try { conn.close(); } catch (error) { /* already closed */ } }, 300);
        return;
      }
      const counts = [0, 0];
      lobbyMembers().forEach(member => { counts[member.team]++; });
      const team = counts[1] < counts[0] ? 1 : 0;
      conn.player = makeMeta("GUEST"); conn.player.team = team; conn.player.lane = freeLane(team);
      conn.lastSeen = Date.now();
      net.guests.push(conn); pushLobby();
      safeSend(conn, { type: "ping", t: Date.now() });
    });
    conn.on("data", data => net.onData(data, conn));
    conn.on("close", () => guestGone(conn));
    conn.on("error", err => say(describePeerError(err)));
  }

  function createRoom(info, tries = 0) {
    resetNetwork(); net.role = "host"; net.code = randomCode();
    net.notify = text => { info.textContent = text; };
    say("Opening room...");
    const peer = net.peer = new Peer("aether-" + net.code, peerOptions());
    watchSignaling(peer);
    peer.on("open", () => {
      if (net.peer !== peer) return;
      startHeartbeat();
      if (!net.lobbyView && !net.started) lobbyRoom();
    });
    peer.on("connection", conn => { if (net.peer === peer) hostAccept(conn); });
    peer.on("error", err => {
      if (net.peer !== peer) return;
      const type = err && err.type;
      if (type === "unavailable-id" && tries < 3) { createRoom(info, tries + 1); return; }
      if (!peer.open && SIGNAL_ERRORS.includes(type) && tries < SIGNAL_RETRIES) {
        say(`${describePeerError(err)}. Retrying...`);
        const retry = setTimeout(() => { if (net.peer === peer) createRoom(info, tries + 1); }, 1000 * (tries + 1));
        net.cleanups.push(() => clearTimeout(retry));
        return;
      }
      say(describePeerError(err));
    });
  }

  // Guests only connect once their own peer is open, with a growing timeout, backoff between up to 3 attempts,
  // and a fresh matchmaking connection if the signaling server itself cannot be reached.
  function joinRoom(code, info, signalTries = 0) {
    resetNetwork(); net.role = "client"; net.code = code;
    net.notify = text => { info.textContent = text; };
    say(signalTries ? `Connecting... matchmaking retry ${signalTries}/${SIGNAL_RETRIES}` : "Connecting...");
    const peer = net.peer = new Peer(peerOptions());
    watchSignaling(peer);
    let attempt = 0, timer = 0, opened = false;
    const openTimer = setTimeout(() => {
      if (net.peer === peer && !peer.open && !attempt) say("Matchmaking server is slow to respond...");
    }, CONNECT_TIMEOUT_MS);
    net.cleanups.push(() => { clearTimeout(timer); clearTimeout(openTimer); });
    const fail = (conn, reason) => {
      if (opened || net.rejected || !conn || conn !== net.hostConn || net.peer !== peer) return;
      clearTimeout(timer); net.hostConn = null;
      try { conn.close(); } catch (error) { /* already closed */ }
      if (attempt < MAX_CONNECT_ATTEMPTS) { say(`${reason}. Retrying...`); timer = setTimeout(tryConnect, 400 + 600 * attempt); }
      else say(`${reason}. Could not join after ${MAX_CONNECT_ATTEMPTS} attempts.`);
    };
    function tryConnect() {
      if (net.peer !== peer || peer.destroyed || net.hostConn) return;
      // PeerJS cannot open a connection while signaling is down, so wait for reconnect() first.
      if (peer.disconnected) { clearTimeout(timer); timer = setTimeout(tryConnect, 800); return; }
      attempt++;
      say(attempt > 1 ? `Connecting... attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}` : "Connecting...");
      const conn = peer.connect("aether-" + code, { reliable: true, serialization: "json" });
      net.hostConn = conn;
      timer = setTimeout(() => fail(conn, "Connection timed out"), CONNECT_TIMEOUT_MS + (attempt - 1) * 2000);
      conn.on("open", () => {
        if (conn !== net.hostConn) return;
        clearTimeout(timer); opened = true; conn.lastSeen = Date.now(); startHeartbeat();
        safeSend(conn, { type: "hello", name: cleanText(profile.name, 14), champion: net.myChoice });
        safeSend(conn, { type: "ping", t: Date.now() });
        say("Connected. Waiting for the host...");
      });
      conn.on("data", data => net.onData(data, conn));
      conn.on("close", () => {
        if (conn !== net.hostConn || net.rejected) return;
        if (!opened) { fail(conn, "Lobby closed or full"); return; }
        hostGone(conn);
      });
      conn.on("error", err => { if (opened) say(describePeerError(err)); else fail(conn, describePeerError(err)); });
    }
    peer.on("open", () => { if (net.peer === peer && !attempt) tryConnect(); });
    peer.on("error", err => {
      if (net.peer !== peer) return;
      const type = err && err.type, text = describePeerError(err);
      if (!peer.open && !attempt && SIGNAL_ERRORS.includes(type) && signalTries < SIGNAL_RETRIES) {
        say(`${text}. Retrying...`);
        const retry = setTimeout(() => { if (net.peer === peer) joinRoom(code, info, signalTries + 1); }, 1000 * (signalTries + 1));
        net.cleanups.push(() => clearTimeout(retry));
        return;
      }
      if (!opened && net.hostConn) fail(net.hostConn, text); else say(text);
    });
  }

  function hostLost() {
    clearInterval(selectTimer);
    const overlay = screen(`<h1>HOST DISCONNECTED</h1><button>Return to menu</button>`);
    overlay.querySelector("button").onclick = () => location.reload();
  }

  function menu() {
    const last = profile.last, record = last && profile.records[last];
    const championCard = last && record
      ? `<div class=a-label>LAST PLAYED</div><div class=a-portrait>${PORTRAITS[last]}</div><h2>${CHAMPIONS[last].name}</h2><span class=a-tag>${CHAMPIONS[last].role}</span>
        <div class=a-rec>BEST K/D/A <b>${record.k} / ${record.d} / ${record.a}</b><br>BEST CS <b>${record.cs}</b></div>`
      : `<div class=a-label>LAST PLAYED</div><div class=a-portrait style="opacity:.45">${PORTRAITS[CHAMPION_IDS[0]]}</div><h2>No matches yet</h2><span class=a-tag>Pick a champion</span>
        <div class=a-rec>Finish a match to set your<br>champion and best <b>K/D/A</b> + <b>CS</b></div>`;
    const need = xpForLevel(profile.level), losses = profile.matches - profile.wins;
    const s = screen(`
      <div class="a-left a-stagger"><h1>AETHER CORE</h1><button id=play>PLAY</button><button id=inv>INVENTORY</button><button id=set>SETTINGS</button></div>
      <div class="a-panel a-profile a-stagger">
        <input type=text id=pname maxlength=14 spellcheck=false>
        <div class=a-lvl><span>LEVEL <b id=plv>${profile.level}</b></span><span>${profile.wins}W / ${losses}L</span></div>
        <div class=a-xp><i style="width:${Math.min(100, profile.xp / need * 100)}%"></i></div><div class=a-xpt>${profile.xp} / ${need} XP</div>
      </div>
      <div class="a-panel a-champ a-stagger">${championCard}</div>
      <div class="a-panel a-quick a-stagger">
        <div class=a-label>STATUS</div>
        <div class=a-qline>Matches played <b>${profile.matches}</b></div>
        <div class=a-qline>Multiplayer <b>${window.Peer ? "Online" : "Offline"}</b></div>
        <div class=a-qline>Shop items <b>${ITEM_IDS.length}</b></div>
        <button id=quick>QUICK PRACTICE</button>
      </div>`);
    s.classList.add("a-menuscreen");
    s.querySelector("#play").onclick = lobby; s.querySelector("#inv").onclick = inventory; s.querySelector("#set").onclick = settings;
    const nameInput = s.querySelector("#pname");
    nameInput.value = profile.name;
    nameInput.onchange = () => {
      profile.name = cleanText(nameInput.value, 14).trim() || "PLAYER"; nameInput.value = profile.name; saveProfile();
    };
    s.querySelector("#quick").onclick = () => {
      resetNetwork(); lobbyBots = true; net.started = true;
      championSelect({ roster: buildRoster([{ team: 0, lane: 0 }], true), you: 0 });
    };
  }

  function inventory() {
    const s = screen(`<h2>INVENTORY</h2><div class=grid><div class="slot on">Skin<br>Vexar Classic</div><div class="slot on">Weapon Trail<br>Violet Pulse</div>${"<div class=slot>Coming Soon</div>".repeat(6)}</div><button id=b>Back</button>`);
    s.querySelector("#b").onclick = menu;
  }

  function settings() {
    const slider = (id, label, min, max, step, val) => `<div class=row>${label}<input type=range id=${id} min=${min} max=${max} step=${step} value=${val}></div>`;
    const s = screen(`<h2>SETTINGS</h2>${slider("vol", "Master", 0, 1, .05, cfg.vol)}${slider("sfx", "SFX", 0, 1, .05, cfg.sfx)}${slider("cam", "Camera smoothness", .01, .5, .01, cfg.cam)}${slider("mini", "Minimap scale", .6, 1.6, .1, cfg.mini)}
      <label><input type=checkbox id=dmg ${cfg.dmg ? "checked" : ""}> Damage numbers</label><label><input type=checkbox id=lock ${cfg.lock ? "checked" : ""}> Camera lock (Y toggles)</label>
      <div class=row id=kb></div><button id=b>Back</button>`);
    ["vol", "sfx", "cam", "mini"].forEach(key => { s.querySelector("#" + key).oninput = e => { cfg[key] = +e.target.value; }; });
    s.querySelector("#dmg").onchange = e => { cfg.dmg = e.target.checked; };
    s.querySelector("#lock").onchange = e => { cfg.lock = e.target.checked; };
    const bindRow = s.querySelector("#kb");
    Object.keys(binds).forEach(name => {
      const button = document.createElement("button"); button.style.minWidth = "80px"; button.textContent = `${name}: ${binds[name]}`;
      button.onclick = () => {
        button.textContent = "press key";
        const capture = e => {
          e.preventDefault(); binds[name] = e.key.toLowerCase(); button.textContent = `${name}: ${binds[name]}`;
          removeEventListener("keydown", capture, true);
        };
        addEventListener("keydown", capture, true);
      };
      bindRow.appendChild(button);
    });
    s.querySelector("#b").onclick = menu;
  }

  // Builds the match roster from the lobby members (humans first, in seat order) and fills empty slots with bots.
  function buildRoster(members, withBots) {
    const roster = [], teamCounts = [0, 0];
    members.forEach(member => roster.push({ team: member.team, lane: member.lane, human: true, seat: teamCounts[member.team]++ }));
    if (withBots) {
      const teamSize = Math.max(2, teamCounts[0], teamCounts[1]);
      for (const team of [0, 1]) {
        for (let botIndex = 0; teamCounts[team] < teamSize; botIndex++) {
          roster.push({ team, lane: botIndex % 2 ? -1 : 1, human: false, seat: teamCounts[team]++ });
        }
      }
    }
    return roster;
  }

  function championSelect({ roster, you }) {
    const isClient = net.role === "client", deadline = Date.now() + SELECT_SECONDS * 1000;
    let choice = isClient ? net.myChoice : net.hostMeta.champion, lockedIn = false, launched = false;
    if (!CHAMPION_IDS.includes(choice)) choice = CHAMPION_IDS[0];
    const cards = CHAMPION_IDS.map(id => {
      const champion = CHAMPIONS[id];
      return `<div class=a-card data-id=${id}><div class=a-portrait>${PORTRAITS[id]}</div><h3>${champion.name}</h3><span class=a-tag>${champion.role}</span></div>`;
    }).join("");
    const s = screen(`<h2>CHAMPION SELECT</h2><div id=timer></div><button id=lockin>Lock In / Enter Arena</button><div id=status></div><div class=a-cards>${cards}</div>`);
    s.classList.add("a-select");
    const cardElements = [...s.querySelectorAll(".a-card")], lockButton = s.querySelector("#lockin"), status = s.querySelector("#status");
    status.textContent = `You are on the ${roster[you].team === 0 ? "Blue" : "Red"} team (${laneName(roster[you].lane)} lane).`;
    const highlight = () => cardElements.forEach(card => card.classList.toggle("on", card.dataset.id === choice));
    const sendPick = () => {
      if (isClient) safeSend(net.hostConn, { type: "pick", champion: choice, locked: lockedIn });
    };
    const lockIn = () => {
      if (lockedIn) return;
      lockedIn = true; lockButton.disabled = true; lockButton.textContent = `Locked: ${CHAMPIONS[choice].name}`;
      status.textContent = "Waiting for the match to start...";
      sendPick(); beep(660, .15, "triangle", .15, 300);
    };
    const launch = () => {
      launched = true;
      const offset = Math.random() * CHAMPION_IDS.length | 0; let botIndex = 0;
      roster.forEach((entry, i) => {
        const guest = net.guests[i - 1];
        if (i === you) entry.champion = choice;
        else if (entry.human) entry.champion = guest && guest.player && CHAMPION_IDS.includes(guest.player.champion) ? guest.player.champion : CHAMPION_IDS[Math.random() * CHAMPION_IDS.length | 0];
        else entry.champion = CHAMPION_IDS[(offset + botIndex++) % CHAMPION_IDS.length];
      });
      net.guests.forEach((conn, i) => { safeSend(conn, { type: "start", roster, you: i + 1, items: ITEMS }); });
      runGame({ roster, you });
    };
    const tick = () => {
      if (launched || net.inGame) return;
      const remaining = Math.max(0, deadline - Date.now());
      s.querySelector("#timer").textContent = `Auto-lock in ${Math.ceil(remaining / 1000)}s`;
      if (!remaining) lockIn();
      if (isClient || !lockedIn) return;
      const everyoneReady = net.guests.every(conn => !conn.open || (conn.player && conn.player.locked));
      if (everyoneReady || Date.now() > deadline + SELECT_GRACE_MS) launch();
    };
    cardElements.forEach(card => {
      card.onclick = () => {
        if (lockedIn) return;
        choice = card.dataset.id;
        if (isClient) net.myChoice = choice; else net.hostMeta.champion = choice;
        highlight(); sendPick(); beep(520, .08, "triangle", .1);
      };
    });
    lockButton.onclick = () => { lockIn(); tick(); };
    if (isClient) net.screen = { close: () => hostLost() };
    else net.screen = { data: () => tick(), close: () => tick() };
    highlight(); sendPick();
    clearInterval(selectTimer); selectTimer = setInterval(tick, 200); tick();
  }

  function startSelect() {
    net.guests = net.guests.filter(conn => conn.open);
    net.role = net.guests.length ? "host" : "solo";
    net.guests.forEach(conn => { if (conn.player) conn.player.locked = false; });
    net.started = true; net.lobbyView = null;
    const roster = buildRoster(lobbyMembers(), lobbyBots);
    net.guests.forEach((conn, i) => { safeSend(conn, { type: "select", roster, you: i + 1 }); });
    championSelect({ roster, you: 0 });
  }

  function lobby() {
    const s = screen(`<h2>PLAY</h2><div class=row><button id=create>Create Lobby</button><input type=text id=code maxlength=6 placeholder=CODE><button id=join style="min-width:80px">Join</button></div>
      <label><input type=checkbox id=bots ${lobbyBots ? "checked" : ""}> Start Practice / Fill empty slots with bots</label><div id=info>Solo practice ready.</div><button id=go>START PRACTICE</button><button id=b>Back</button>`);
    const info = s.querySelector("#info");
    s.querySelector("#bots").onchange = e => { lobbyBots = e.target.checked; };
    s.querySelector("#b").onclick = () => { resetNetwork(); menu(); };
    s.querySelector("#go").onclick = () => {
      resetNetwork(); net.started = true;
      championSelect({ roster: buildRoster([{ team: 0, lane: 0 }], lobbyBots), you: 0 });
    };
    s.querySelector("#create").onclick = () => {
      if (!window.Peer) { info.textContent = "PeerJS unavailable; use practice mode."; return; }
      createRoom(info);
    };
    s.querySelector("#join").onclick = () => {
      const code = s.querySelector("#code").value.trim().toUpperCase();
      if (!window.Peer || !/^[A-Z0-9]{6}$/.test(code)) { info.textContent = window.Peer ? "Enter a 6-character code." : "PeerJS unavailable; use practice mode."; return; }
      joinRoom(code, info);
    };
  }

  // Lobby Roster: host plus guests with team, lane, ping and live champion preview, synced via lobbyState / pick.
  function lobbyRoom() {
    const isHostView = net.role === "host";
    const s = screen(`<h2>LOBBY</h2>
      <div class=a-roomcode>ROOM CODE <b id=rcode></b>${isHostView ? `<button id=copy>Copy Room Code</button>` : ""}</div>
      <div id=roster class=a-lobby></div>
      <div class=a-lnote>YOUR CHAMPION</div><div id=picks class=a-picks></div>
      ${isHostView ? `<label><input type=checkbox id=lbots ${lobbyBots ? "checked" : ""}> Fill empty slots with bots</label>` : ""}
      <div id=lnote class=a-lnote></div><div id=info class=a-linfo></div>
      <div class=row>${isHostView ? `<button id=go>CHAMPION SELECT</button>` : ""}<button id=b>Leave</button></div>`);
    s.classList.add("a-select");
    s.querySelector("#rcode").textContent = net.code;
    const roster = s.querySelector("#roster"), picks = s.querySelector("#picks"), note = s.querySelector("#lnote"), info = s.querySelector("#info");
    picks.innerHTML = CHAMPION_IDS.map(id => `<div class=a-pc data-id=${id}><div class=a-portrait>${PORTRAITS[id]}</div>${CHAMPIONS[id].name}</div>`).join("");
    const pickElements = [...picks.querySelectorAll(".a-pc")];
    net.notify = text => { info.textContent = text; };
    say(isHostView ? "Share the room code with your friends." : "Waiting for the host to start Champion Select...");

    const teamColor = team => (team === 1 ? "#ef4444" : "#22d3ee");
    const chip = (text, color) => `<span class=a-chip style="color:${color};border-color:${color}">${text}</span>`;
    const rowMarkup = (member, me) => {
      const champion = CHAMPIONS[member.champion] ? member.champion : CHAMPION_IDS[0];
      const ping = member.host ? "HOST" : member.ping < 0 ? "..." : `${member.ping} ms`;
      const pingColor = member.host ? "#c4b5fd" : member.ping < 0 ? "#9ca3af" : member.ping < 90 ? "#4ade80" : member.ping < 180 ? "#facc15" : "#f87171";
      const controls = isHostView
        ? `<button data-seat=${member.seat} data-act=team style="color:${teamColor(member.team)};border-color:${teamColor(member.team)}">${member.team ? "Red" : "Blue"}</button><button data-seat=${member.seat} data-act=lane>${laneName(member.lane)}</button>`
        : chip(member.team ? "Red" : "Blue", teamColor(member.team)) + chip(laneName(member.lane), "#c4b5fd");
      return `<div class="a-lrow${member.seat === me ? " me" : ""}"><div class=a-sport>${PORTRAITS[champion]}</div><div><b>${cleanText(member.name, 14)}</b>${member.seat === me ? " (you)" : ""}<br><small>${CHAMPIONS[champion].name} · <span style="color:${pingColor}">${ping}</span></small></div><div class=a-lchips>${controls}</div></div>`;
    };
    const render = () => {
      const data = isHostView ? lobbyData(0) : net.lobbyState;
      if (!data || !Array.isArray(data.members)) return;
      const members = data.members.map(member => ({
        seat: Number(member.seat) || 0, host: !!member.host, name: String(member.name || "PLAYER"), team: member.team === 1 ? 1 : 0,
        lane: LANES.includes(member.lane) ? member.lane : 0, champion: member.champion, ping: Number.isFinite(member.ping) ? member.ping : -1
      }));
      const me = Number(data.you) || 0, current = isHostView ? net.hostMeta.champion : net.myChoice;
      const mine = !isHostView && net.ping >= 0 && members.find(member => member.seat === me);
      if (mine) mine.ping = net.ping;
      pickElements.forEach(card => card.classList.toggle("on", card.dataset.id === current));
      const column = team => {
        const rows = members.filter(member => member.team === team).map(member => rowMarkup(member, me)).join("") || `<div class=a-lempty>No players</div>`;
        return `<div class="a-lteam ${team ? "red" : "blue"}"><h3>${team ? "RED TEAM" : "BLUE TEAM"}</h3>${rows}</div>`;
      };
      roster.innerHTML = column(0) + column(1);
      note.textContent = `${members.length} player${members.length === 1 ? "" : "s"} in the room · Bot fill ${data.bots ? "ON" : "OFF"}`;
    };
    net.lobbyView = { render };

    const choose = id => {
      if (isHostView) { net.hostMeta.champion = id; pushLobby(); }
      else {
        net.myChoice = id; safeSend(net.hostConn, { type: "pick", champion: id, locked: false });
        const mine = net.lobbyState && net.lobbyState.members.find(member => member.seat === net.lobbyState.you);
        if (mine) mine.champion = id;
        render();
      }
      beep(520, .08, "triangle", .1);
    };
    pickElements.forEach(card => { card.onclick = () => choose(card.dataset.id); });

    if (isHostView) {
      roster.onclick = e => {
        const button = e.target.closest("button[data-act]");
        if (!button) return;
        const seat = Number(button.dataset.seat);
        const meta = seat === 0 ? net.hostMeta : net.guests[seat - 1] && net.guests[seat - 1].player;
        if (!meta) return;
        if (button.dataset.act === "team") meta.team = meta.team ? 0 : 1;
        else meta.lane = LANES[(LANES.indexOf(meta.lane) + 1) % LANES.length];
        beep(480, .06, "triangle", .08); pushLobby();
      };
      s.querySelector("#lbots").onchange = e => { lobbyBots = e.target.checked; pushLobby(); };
      s.querySelector("#go").onclick = startSelect;
      const copyButton = s.querySelector("#copy");
      copyButton.onclick = async () => {
        const ok = await copyText(net.code);
        copyButton.textContent = ok ? "Copied!" : "Copy failed";
        setTimeout(() => { copyButton.textContent = "Copy Room Code"; }, 1500);
      };
    }
    s.querySelector("#b").onclick = () => { resetNetwork(); lobby(); };
    render();
  }

  function runGame({ roster, you }) {
    clearInterval(selectTimer); net.inGame = true;
    stopBackdrop(); ui.style.background = "";
    const isClient = net.role === "client", isHost = net.role === "host";
    const W = 180, CORE_X = 165, GUARD_X = 142, FOUNTAIN_X = 162, FOUNTAIN_RADIUS = 12, MINION_START = 150;
    const laneZ = x => 18 + 54 * (1 - (x / 180) ** 2);
    const edgeZ = x => 14 + 84 * Math.max(0, 1 - (x / 185) ** 2);
    const outerZ = x => laneZ(x) + (edgeZ(x) - laneZ(x)) * .7;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const colorOf = team => (team === 0 ? 0x22d3ee : team === 1 ? 0xef4444 : 0xa3e635);
    const hex = color => "#" + color.toString(16).padStart(6, "0");
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const roundTo = (value, places = 1) => { const scale = 10 ** places; return Math.round(value * scale) / scale; };
    const sideOf = team => (team === 0 ? -1 : 1);
    const teamName = team => (team === 0 ? "BLUE" : "RED");
    const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, "0")}`;

    // Stealth bush patches (mirrored into all four quadrants).
    const brushSpots = [[0, 18], [24, 0], [0, 56], [28, 60], [58, 46], [96, 36]];
    const brushCenters = [];
    for (const [bx, bz] of brushSpots) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = bx * sx, z = bz * sz;
      if (!brushCenters.some(center => center[0] === x && center[1] === z)) brushCenters.push([x, z]);
    }
    const brushIndex = unit => {
      for (let i = 0; i < brushCenters.length; i++) if (Math.hypot(unit.x - brushCenters[i][0], unit.z - brushCenters[i][1]) < BRUSH_RADIUS) return i;
      return -1;
    };
    const hides = unit => unit.kind === "hero" || unit.kind === "minion";

    // Jungle layout: camp alcoves (inner = Stone Brutes, outer = Shadow Stalkers) and the 5-minute center Dragon.
    const campSpots = [[-42, 0, "brute"], [42, 0, "brute"], [0, 38, "brute"], [0, -38, "brute"], [-75, 22, "stalker"], [-75, -22, "stalker"], [75, 22, "stalker"], [75, -22, "stalker"]];

    // Walls are circle colliders kept in a coarse grid; units are pushed out, dashes and blinks skip them and land clear.
    const wallGrid = new Map(), wallSpots = [], wallLines = [];
    const addWall = (x, z, r, tall) => {
      const spot = { x, z, r, tall }, key = Math.floor(x / WALL_CELL) + "," + Math.floor(z / WALL_CELL);
      wallSpots.push(spot);
      if (!wallGrid.has(key)) wallGrid.set(key, []);
      wallGrid.get(key).push(spot);
    };
    const insideWall = (x, z, pad = 0) => {
      const cx = Math.floor(x / WALL_CELL), cz = Math.floor(z / WALL_CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const list = wallGrid.get((cx + i) + "," + (cz + j));
        if (list) for (const wall of list) if (Math.hypot(x - wall.x, z - wall.z) < wall.r + pad) return true;
      }
      return false;
    };
    const resolveWalls = unit => {
      for (let pass = 0; pass < 2; pass++) {
        const cx = Math.floor(unit.x / WALL_CELL), cz = Math.floor(unit.z / WALL_CELL);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const list = wallGrid.get((cx + i) + "," + (cz + j));
          if (!list) continue;
          for (const wall of list) {
            let dx = unit.x - wall.x, dz = unit.z - wall.z, d = Math.hypot(dx, dz);
            const minimum = wall.r + unit.r * .6;
            if (d >= minimum) continue;
            if (d < .001) { dx = 1; dz = 0; d = 1; }
            unit.x = wall.x + dx / d * minimum; unit.z = wall.z + dz / d * minimum;
          }
        }
      }
    };
    const wallBlocked = (a, b) => {
      const steps = Math.ceil(dist(a, b) / 2);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (insideWall(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, .5)) return true;
      }
      return false;
    };
    // Melee units ignore targets they cannot walk to because of a wall.
    const reachable = (unit, other) => !unit.melee || !wallBlocked(unit, other);

    function layoutWalls() {
      for (const lane of [-1, 1]) for (const side of [-1, 1]) {
        let line = [];
        for (let x = -122; x <= 122; x += 2.4) {
          if (LANE_GAPS.some(gap => Math.abs(x - gap) < LANE_GAP_HALF)) {
            if (line.length > 1) wallLines.push(line);
            line = []; continue;
          }
          const slope = -lane * x / 300, norm = Math.hypot(slope, 1);
          const wx = x - slope / norm * side * WALL_OFFSET, wz = lane * laneZ(x) + side * WALL_OFFSET / norm;
          addWall(wx, wz, WALL_RADIUS, 1); line.push({ x: wx, z: wz });
        }
        if (line.length > 1) wallLines.push(line);
      }
      for (let k = 0; k < 36; k++) {
        const angle = k / 36 * Math.PI * 2;
        if ([0, 1, 2, 3].some(quarter => angleGap(angle, quarter * Math.PI / 2) < .42)) continue;
        addWall(Math.cos(angle) * 11, Math.sin(angle) * 11, 1.7, 1.7);
      }
      for (const [cx, cz] of campSpots) {
        const openAngle = Math.atan2(-cz, -cx);
        for (let k = 0; k < 24; k++) {
          const angle = k / 24 * Math.PI * 2;
          if (angleGap(angle, openAngle) < .85) continue;
          addWall(cx + Math.cos(angle) * 7.5, cz + Math.sin(angle) * 7.5, 1.7, 1.6);
        }
      }
    }
    layoutWalls();

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:fixed;left:0;top:0;display:block;z-index:5";
    document.body.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07070f); scene.fog = new THREE.Fog(0x07070f, 130, 260);
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 600);
    // setSize also writes the canvas CSS size, so it must run after cssText is assigned.
    const resize = () => {
      const width = Math.max(1, innerWidth), height = Math.max(1, innerHeight);
      renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix();
    };
    resize(); addEventListener("resize", resize);
    scene.add(new THREE.HemisphereLight(0xa5b4fc, 0x1a2e1a, .75));
    const sun = new THREE.DirectionalLight(0xfff1dc, .85);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006;
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 240 });
    scene.add(sun, sun.target);
    // A fixed light pool avoids shader recompiles when projectiles appear or vanish.
    const lightPool = Array.from({ length: 10 }, () => { const light = new THREE.PointLight(0xffffff, 0, 24, 2); scene.add(light); return light; });

    const geometryCache = {};
    const geo = (type, ...args) => {
      const key = type + args.join(",");
      return geometryCache[key] || (geometryCache[key] = new THREE[type + "Geometry"](...args));
    };
    const standard = (color, glow = .1, extra = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, flatShading: true, roughness: .65, metalness: .2, ...extra });
    const glowMaterial = (color, opacity = 1, additive = false) => new THREE.MeshBasicMaterial({
      color, transparent: opacity < 1 || additive, opacity, side: THREE.DoubleSide,
      depthWrite: opacity === 1 && !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const basicCache = {};
    const sharedBasic = (color, opacity = 1, additive = false) => {
      const key = `${color}|${opacity}|${additive}`;
      return basicCache[key] || (basicCache[key] = glowMaterial(color, opacity, additive));
    };
    const part = (parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) => {
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = shadow; parent.add(mesh); return mesh;
    };
    const pivot = (parent, x = 0, y = 0, z = 0) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };
    const flatRing = (parent, inner, outer, material, y = .1, segments = 48) => {
      const mesh = part(parent, geo("Ring", inner, outer, segments), material, 0, y, 0, false);
      mesh.rotation.x = -Math.PI / 2; return mesh;
    };
    // A flat circle sector whose centre line points along local +z.
    const flatSector = (parent, radius, spread, segments, material, y, z = 0) => {
      const mesh = part(parent, geo("Circle", radius, segments, -spread / 2, spread), material, 0, y, z, false);
      mesh.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); return mesh;
    };

    function canvasTexture(size, paint, repeatX = 1, repeatY = 1) {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
      paint(canvas.getContext("2d"), size);
      const texture = new THREE.CanvasTexture(canvas);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(repeatX, repeatY);
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    }
    const jungleTexture = canvasTexture(512, (ctx, size) => {
      ctx.fillStyle = "#13251c"; ctx.fillRect(0, 0, size, size);
      const shades = ["#183024", "#1d3a27", "#102019", "#244530", "#1a2b26"];
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = shades[i % shades.length]; ctx.beginPath();
        ctx.ellipse(Math.random() * size, Math.random() * size, 3 + Math.random() * 16, 2 + Math.random() * 9, Math.random() * 3.14, 0, 6.29); ctx.fill();
      }
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = Math.random() < .5 ? "#3f6b3a" : "#0c1712";
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2 + Math.random() * 3);
      }
    }, 1 / 36, 1 / 36);
    const dirtTexture = canvasTexture(256, (ctx, size) => {
      ctx.fillStyle = "#3a2d1f"; ctx.fillRect(0, 0, size, size);
      const shades = ["#2f2418", "#46351f", "#2a3320", "#3b4a2a", "#33291c"];
      for (let i = 0; i < 700; i++) {
        ctx.fillStyle = shades[i % shades.length]; ctx.beginPath();
        ctx.ellipse(Math.random() * size, Math.random() * size, 2 + Math.random() * 9, 1 + Math.random() * 5, Math.random() * 3.14, 0, 6.29); ctx.fill();
      }
    });
    const stoneTexture = canvasTexture(256, (ctx, size) => {
      ctx.fillStyle = "#171824"; ctx.fillRect(0, 0, size, size);
      const tile = size / 4;
      for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
        const x = col * tile + (row % 2) * tile / 2, shade = 48 + Math.random() * 24 | 0;
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 18})`; ctx.fillRect(x + 3, row * tile + 3, tile - 6, tile - 6);
        ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(x + 3, row * tile + 3, tile - 6, 4);
        ctx.fillStyle = "rgba(0,0,0,.3)";
        for (let i = 0; i < 7; i++) ctx.fillRect(x + 6 + Math.random() * (tile - 14), row * tile + 6 + Math.random() * (tile - 14), 3, 2);
      }
    });
    const runeTexture = canvasTexture(256, (ctx, size) => {
      ctx.strokeStyle = "#a78bfa"; ctx.shadowColor = "#8b5cf6"; ctx.shadowBlur = 14; ctx.lineWidth = 6;
      for (const y of [30, size - 30]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke(); }
      for (let i = 0; i < 4; i++) {
        const x = 32 + i * 64;
        ctx.beginPath(); ctx.moveTo(x - 14, 80); ctx.lineTo(x + 12, 110); ctx.lineTo(x - 10, 145); ctx.lineTo(x + 14, 178);
        ctx.moveTo(x, 75); ctx.lineTo(x, 182); if (i % 2) ctx.arc(x, 128, 20, 0, 6.29);
        ctx.stroke();
      }
    });

    function ribbon(points, width, y, material, tileLength) {
      const positions = [], uvs = [], indices = [];
      let length = 0;
      points.forEach((point, i) => {
        const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
        const tx = next.x - prev.x, tz = next.z - prev.z, size = Math.hypot(tx, tz) || 1;
        const nx = -tz / size * width / 2, nz = tx / size * width / 2;
        if (i) length += dist(point, points[i - 1]);
        positions.push(point.x + nx, y, point.z + nz, point.x - nx, y, point.z - nz);
        uvs.push(length / tileLength, 0, length / tileLength, 1);
        if (i < points.length - 1) { const b = i * 2; indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices); geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material); mesh.receiveShadow = true; scene.add(mesh); return mesh;
    }

    const outline = [];
    for (let x = -185; x <= 185; x += 5) outline.push([x, edgeZ(x)]);
    for (let x = 185; x >= -185; x -= 5) outline.push([x, -edgeZ(x)]);

    function buildArena() {
      const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1])));
      const ground = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ map: jungleTexture, roughness: 1, side: THREE.DoubleSide }));
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

      const stone = new THREE.MeshStandardMaterial({ map: stoneTexture, roughness: .9, side: THREE.DoubleSide });
      for (const lane of [-1, 1]) {
        const lanePoints = [];
        for (let x = -CORE_X; x <= CORE_X; x += 3) lanePoints.push({ x, z: lane * laneZ(x) });
        ribbon(lanePoints, LANE_WIDTH, .08, stone, 9);
        for (const side of [-1, 1]) {
          const approach = Array.from({ length: 9 }, (_, i) => ({ x: side * (CORE_X - 15 * i / 8), z: lane * laneZ(side * MINION_START) * i / 8 }));
          ribbon(approach, APPROACH_WIDTH, .05, stone, 9);
        }
      }

      // Sunken dirt and moss jungle paths linking the camps, the center and the lane cut-throughs.
      const dirt = new THREE.MeshStandardMaterial({ map: dirtTexture, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const moss = new THREE.MeshStandardMaterial({ color: 0x1f3d25, roughness: 1, transparent: true, opacity: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const jungleRoutes = [];
      const addRoute = (points, mirrorX, mirrorZ) => {
        for (const sx of mirrorX ? [-1, 1] : [1]) for (const sz of mirrorZ ? [-1, 1] : [1]) jungleRoutes.push(points.map(([x, z]) => [x * sx, z * sz]));
      };
      addRoute([[0, 0], [18, 0], [35, 0]], true, false);
      addRoute([[0, 0], [0, 19], [0, 31]], false, true);
      addRoute([[26, 0], [38, 13], [56, 19], [68, 21]], true, true);
      addRoute([[0, 22], [12, 34], [12, 52], [2, 64], [0, 70]], true, true);
      addRoute([[36, 8], [42, 28], [44, 50], [44, 68]], true, true);
      addRoute([[56, 19], [70, 38], [82, 50], [88, 58]], true, true);
      const corridor = [];
      for (let x = -130; x <= 130; x += 20) corridor.push([x, outerZ(x)]);
      addRoute(corridor, false, true);
      for (const route of jungleRoutes) {
        const smooth = new THREE.SplineCurve(route.map(([x, z]) => new THREE.Vector2(x, z))).getPoints(route.length * 8).map(p => ({ x: p.x, z: p.y }));
        ribbon(smooth, 7.4, .04, moss, 8); ribbon(smooth, 5, .06, dirt, 8);
      }

      const runes = new THREE.MeshBasicMaterial({ map: runeTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      for (const side of [-1, 1]) {
        const border = [], cap = [];
        for (let x = -184; x <= 184; x += 4) border.push({ x, z: side * (edgeZ(x) - 1.4) });
        for (let z = -13; z <= 13; z += 2) cap.push({ x: side * 184, z });
        ribbon(border, 2.4, .12, runes, 9); ribbon(cap, 2.4, .13, runes, 9);
      }
      wallLines.forEach(line => ribbon(line, 1.1, 2.7, runes, 8));

      const rim = [];
      outline.forEach((point, i) => {
        const next = outline[(i + 1) % outline.length], length = Math.hypot(next[0] - point[0], next[1] - point[1]);
        const steps = Math.max(1, Math.round(length / 4));
        for (let k = 0; k < steps; k++) rim.push({ x: point[0] + (next[0] - point[0]) * k / steps, z: point[1] + (next[1] - point[1]) * k / steps });
      });
      const dummy = new THREE.Object3D();
      const instances = (geometry, material, transforms) => {
        const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
        transforms.forEach((t, i) => {
          dummy.position.set(t.x, t.y, t.z); dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
          dummy.scale.set(t.sx, t.sy, t.sz); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
      };
      const outward = (p, amount) => ({
        x: p.x + (Math.abs(p.x) > 183 ? Math.sign(p.x) * amount : 0),
        z: p.z + (Math.abs(p.x) > 183 ? 0 : (Math.sign(p.z) || 1) * amount)
      });
      const rocks = [], crystals = [];
      rim.forEach((p, i) => {
        for (let row = 0; row < 2; row++) {
          const spot = outward(p, 2.8 + row * 3.4), size = 2 + Math.random() * 1.6;
          rocks.push({ ...spot, y: .6 + row * .8, rx: Math.random(), ry: Math.random() * 6, sx: size, sy: size * (.7 + Math.random() * .6 + row * .4), sz: size });
        }
        if (i % 7 === 0) {
          const spot = outward(p, 1.4);
          for (let k = 0; k < 4; k++) crystals.push({ x: spot.x + Math.random() * 2.4 - 1.2, y: 1.8, z: spot.z + Math.random() * 1.6 - .8, rx: Math.random() * .6 - .3, rz: Math.random() * .6 - .3, sx: .6, sy: 1 + Math.random() * 1.4, sz: .6 });
        }
      });
      instances(geo("Dodecahedron", 1, 0), standard(0x2b2d3f, .03), rocks);
      instances(geo("Octahedron", 1, 0), standard(0x8b5cf6, .9), crystals);

      // Lane boundary walls, the center pit cliffs and the camp alcoves: rocky blocks with purple rune crystals.
      const wallRocks = [], wallCrystals = [];
      wallSpots.forEach((spot, i) => {
        const size = spot.r * 1.25, height = size * .9 * spot.tall;
        wallRocks.push({ x: spot.x, y: height * .6, z: spot.z, rx: Math.random() * .3, ry: Math.random() * 6, sx: size, sy: height, sz: size });
        if (spot.tall > 1) wallRocks.push({ x: spot.x + Math.random() - .5, y: height * 1.5, z: spot.z + Math.random() - .5, ry: Math.random() * 6, sx: size * .75, sy: height * .6, sz: size * .75 });
        if (i % 3 === 0) wallCrystals.push({ x: spot.x + Math.random() - .5, y: height * (spot.tall > 1 ? 2.1 : 1.5), z: spot.z + Math.random() - .5, rx: Math.random() * .5 - .25, rz: Math.random() * .5 - .25, sx: .45, sy: 1 + Math.random() * .9, sz: .45 });
      });
      instances(geo("Dodecahedron", 1, 0), standard(0x343650, .06), wallRocks);
      instances(geo("Octahedron", 1, 0), standard(0x8b5cf6, .95), wallCrystals);

      const blades = [], placed = new Set();
      for (const [bx, bz] of brushSpots) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = bx * sx, z = bz * sz, key = `${x},${z}`;
        if (placed.has(key)) continue;
        placed.add(key);
        for (let k = 0; k < 34; k++) {
          const angle = Math.random() * 6.29, radius = Math.sqrt(Math.random()) * BRUSH_RADIUS, height = .8 + Math.random() * .8;
          blades.push({ x: x + Math.cos(angle) * radius, y: height, z: z + Math.sin(angle) * radius, rx: Math.random() * .4 - .2, rz: Math.random() * .4 - .2, sx: .7, sy: height, sz: .7 });
        }
      }
      instances(geo("Cone", .6, 2, 4), standard(0x16a34a, .18, { transparent: true, opacity: .72 }), blades);
    }
    buildArena();
    const pads = [-1, 1].map(side => ({ x: side * FOUNTAIN_X, z: 0, r: FOUNTAIN_RADIUS }));
    pads.forEach((pad, team) => {
      const group = pivot(scene, pad.x, 0, 0);
      const disc = part(group, geo("Circle", pad.r, 48), sharedBasic(colorOf(team), .16), 0, .15, 0, false);
      disc.rotation.x = -Math.PI / 2;
      flatRing(group, pad.r - .4, pad.r, sharedBasic(colorOf(team), .65), .18);
      flatRing(group, pad.r * .5, pad.r * .5 + .2, sharedBasic(colorOf(team), .4), .18);
    });
    const onPad = hero => Math.hypot(hero.x - pads[hero.team].x, hero.z - pads[hero.team].z) < FOUNTAIN_RADIUS;

    let units = [], projectiles = [], zones = [], over = false, winnerTeam = null, time = 0, waveTimer = FIRST_WAVE, wave = 0, locked = false;
    let nextId = 1, shake = 0, player = null, eventQueue = [], bannerTimer = 0, dragonIn = DRAGON_SPAWN;
    let bannerQueue = [], bannerBusy = false, bannerShownAt = 0;
    const unitById = new Map(), camps = [], heroes = [], cores = [], visible = [new Set(), new Set()];
    const fx = [], floats = [], particles = [], ghosts = [];

    const burst = (x, y, z, color, count = 8, speed = 6) => {
      for (let i = 0; i < count && particles.length < 500; i++) {
        const mesh = part(scene, geo("Box", .28, .28, .28), sharedBasic(color), x, y, z, false);
        particles.push({ mesh, vx: (Math.random() - .5) * speed, vy: Math.random() * speed * .8, vz: (Math.random() - .5) * speed, life: .5 });
      }
    };
    const sparkle = (x, z, color) => {
      if (particles.length >= 500) return;
      const mesh = part(scene, geo("Box", .28, .28, .28), sharedBasic(color), x + (Math.random() - .5) * 2.4, .3, z + (Math.random() - .5) * 2.4, false);
      particles.push({ mesh, vx: 0, vy: 3 + Math.random() * 2, vz: 0, life: .8, rise: true });
    };
    const addEffect = (mesh, from, to, duration, delay = 0, spin = 0) => {
      mesh.scale.setScalar(from); mesh.visible = delay <= 0;
      fx.push({ mesh, from, to, duration, t: -delay, spin });
    };
    const ring = (x, z, radius, color, duration = .5) => {
      const mesh = flatRing(scene, .85, 1, glowMaterial(color, .99), .22, 32);
      mesh.position.x = x; mesh.position.z = z; addEffect(mesh, .5, .5 + radius, duration);
    };
    const slash = (sx, sz, tx, tz, color) => {
      const mesh = part(scene, geo("Plane", 1.8, .22), glowMaterial(color, .99), tx, 1.4, tz, false);
      mesh.rotation.set(0, Math.atan2(tx - sx, tz - sz), .7); addEffect(mesh, .5, 1.3, .18);
    };
    const arc = (x, z, facing, radius, color, duration = .25, delay = 0, spin = 0) => {
      const mesh = part(scene, geo("Ring", .58, 1, 32, 1, -1.15, 2.3), glowMaterial(color, .85, true), x, 1.1, z, false);
      mesh.rotation.set(-Math.PI / 2, 0, facing - Math.PI / 2); addEffect(mesh, radius * .7, radius, duration, delay, spin);
    };
    const streak = (sx, sz, tx, tz, color) => {
      const mesh = part(scene, geo("Box", .9, .08, DASH_DISTANCE), glowMaterial(color, .8, true), (sx + tx) / 2, .9, (sz + tz) / 2, false);
      mesh.rotation.y = Math.atan2(tx - sx, tz - sz); addEffect(mesh, 1, 1, .35);
    };
    const tempest = (x, z, radius) => {
      ring(x, z, radius, 0xff1744, .6); ring(x, z, radius * .6, 0x8b5cf6, .45);
      for (let i = 0; i < 4; i++) arc(x, z, i * Math.PI / 2, radius, i % 2 ? 0x8b5cf6 : 0xff1744, .6, i * .08, 13);
      burst(x, 1.4, z, 0xff1744, 30, 14);
    };
    const nova = (x, z, radius) => {
      ring(x, z, radius, 0xa78bfa, .7); ring(x, z, radius * .55, 0x67e8f9, .5);
      for (let i = 0; i < 6; i++) arc(x, z, i * Math.PI / 3, radius, i % 2 ? 0x67e8f9 : 0xa78bfa, .6, i * .06, 9);
      burst(x, 1.4, z, 0xa78bfa, 32, 14);
    };
    const floatText = (x, z, text, color = "#fff", y = 3, force = false) => {
      if (!cfg.dmg && !force) return;
      const el = document.createElement("div"); el.className = "a-f"; el.textContent = text; el.style.color = color; hud.appendChild(el);
      floats.push({ el, x, y, z, t: 0 });
    };
    const animate = (id, key, duration) => { const unit = unitById.get(id); if (unit) unit[key] = duration; };

    function chime() {
      [[130.81, 0], [196, 160], [261.63, 320]].forEach(([freq, delay]) => setTimeout(() => {
        beep(freq, 1.6, "sine", .3); beep(freq * 2, 1.1, "triangle", .08);
      }, delay));
      beep(65.4, 2, "sine", .35);
    }
    // Banners are queued so back-to-back hero kills and tower kills never overwrite each other.
    function nextBanner() {
      const banner = bannerQueue.shift();
      clearTimeout(bannerTimer);
      if (!banner) { bannerBusy = false; bannerEl.classList.remove("show"); return; }
      bannerBusy = true; bannerShownAt = performance.now();
      bannerEl.textContent = banner.text; bannerEl.style.color = banner.color;
      bannerEl.classList.remove("show"); void bannerEl.offsetWidth; bannerEl.classList.add("show");
      chime();
      bannerTimer = setTimeout(nextBanner, bannerQueue.length ? ANNOUNCE_QUEUED_MS : ANNOUNCE_MS);
    }
    function showAnnouncement(text, color) {
      if (bannerQueue.length < 8) bannerQueue.push({ text, color });
      if (!bannerBusy) { nextBanner(); return; }
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(nextBanner, Math.max(0, ANNOUNCE_QUEUED_MS - (performance.now() - bannerShownAt)));
    }

    const effects = {
      ring, burst, slash, arc, streak, tempest, nova,
      sound: beep,
      shake: amount => { shake = Math.max(shake, amount); },
      swing: id => { const unit = unitById.get(id); if (unit) { unit.kick = .3; unit.aim = .45; } },
      cleave: id => animate(id, "cleave", .5),
      spin: id => animate(id, "spin", .8),
      dash: id => animate(id, "dashFx", .25),
      damage: (targetId, sourceId, amount, crit, x, z, color, magic) => {
        const target = unitById.get(targetId); if (target) target.flash = .08;
        if (target && target.fogHidden) return;
        if (sourceId === player.id || targetId === player.id) floatText(x, z, Math.round(amount) + (crit ? "!" : ""), crit ? "#fbbf24" : magic ? "#c084fc" : targetId === player.id ? "#f87171" : "#fff");
        burst(x, 1.6, z, magic ? 0xc084fc : color, 3, 4);
      },
      // Early-game turret armor feedback for the attacker.
      armor: (sourceId, x, z, height) => {
        if (sourceId !== player.id) return;
        floatText(x, z, "🛡 FORTIFIED -60%", "#93c5fd", (height || 9) + 2, true);
        ring(x, z, 3.5, 0x93c5fd, .35);
      },
      reward: (x, z, gold) => floatText(x, z, "+" + gold, "#facc15", 4),
      fountain: (heroId, x, z, hp, mana) => {
        if (heroId !== player.id) return;
        if (hp >= 1) floatText(x - 1.4, z, "+" + Math.round(hp) + " HP", "#4ade80", 3.4);
        if (mana >= 1) floatText(x + 1.4, z, "+" + Math.round(mana) + " MP", "#60a5fa", 3);
      },
      recalled: heroId => { if (heroId === player.id) openShop(); },
      tamper: () => floatText(player.x, player.z, "Integrity violation", "#f87171", 5),
      announce: (text, color) => showAnnouncement(text, hex(color)),
      momentum: (heroId, x, z, stacks) => {
        if (heroId !== player.id) return;
        floatText(x, z, `Astral Momentum x${stacks}`, "#c4b5fd", 4.5);
        if (stacks === FLIGHT_STACKS) floatText(x, z, "FLIGHT!", "#67e8f9", 6, true);
      }
    };
    // Events sent to guests keep two decimals at most to stay compact.
    const emit = (name, ...args) => {
      if (!document.hidden) effects[name](...args);
      if (isHost) eventQueue.push([name, ...args.map(value => (typeof value === "number" ? roundTo(value, 2) : value))]);
    };

    function createModel(kind, team, ranged, champion, variant) {
      const model = new THREE.Group(), materials = [], palette = {}, rig = {};
      const paint = (color, glow = .12) => {
        const key = `${color}|${glow}`;
        if (!palette[key]) {
          palette[key] = standard(color, glow); palette[key].userData = { color, glow };
          materials.push(palette[key]);
        }
        return palette[key];
      };
      const teamColor = colorOf(team), armor = paint(0x4b5068, .08), dark = paint(0x24263a, .05), accent = paint(teamColor, .35), bright = paint(teamColor, 1);
      let height = 3;

      if (kind === "hero" && champion === "kaelen") {
        const crimson = paint(0xe11d48, .9), violet = paint(0x7c3aed, .85), plate = paint(0x44273f, .12), steel = paint(0x9ca3af, .12);
        rig.hips = pivot(model, 0, 1.35, 0);
        part(rig.hips, geo("Box", 1.05, .38, .66), dark);
        part(rig.hips, geo("Box", .46, .62, .1), plate, 0, -.4, .38);
        part(rig.hips, geo("Box", .5, .08, .12), crimson, 0, -.7, .39);
        rig.torso = pivot(rig.hips, 0, .15, 0);
        part(rig.torso, geo("Cylinder", .9, .55, 1.1, 6), plate, 0, .6, 0);
        part(rig.torso, geo("Box", 1.3, .34, .82), armor, 0, 1, 0);
        part(rig.torso, geo("Box", .16, .72, .12), accent, 0, .56, .7);
        part(rig.torso, geo("Octahedron", .25), crimson, 0, 1, .5);
        const head = pivot(rig.torso, 0, 1.5, .04);
        part(head, geo("Dodecahedron", .42, 0), armor);
        part(head, geo("Box", .5, .1, .12), crimson, 0, .02, .38);
        for (const side of [-1, 1]) part(head, geo("Cone", .12, .7, 5), steel, side * .42, .38, 0).rotation.z = -side * .75;
        rig.pauldrons = [-1, 1].map(side => {
          const group = pivot(rig.torso, side * 1.12, 1.14, 0);
          part(group, geo("Dodecahedron", .6, 0), plate).scale.set(1.15, .85, 1.1);
          part(group, geo("Box", .9, .16, .86), accent, 0, -.28, 0);
          part(group, geo("Cone", .17, .75, 4), crimson, side * .24, .54, .08).rotation.z = -side * .55;
          part(group, geo("Cone", .13, .5, 4), violet, side * .55, .28, -.12).rotation.z = -side * 1;
          return group;
        });
        rig.arms = [-1, 1].map(side => {
          const arm = pivot(rig.torso, side * 1.08, .92, 0);
          part(arm, geo("Box", .36, .55, .38), dark, 0, -.26, 0);
          part(arm, geo("Box", .42, .5, .44), armor, 0, -.72, 0);
          part(arm, geo("Box", .52, .34, .54), accent, 0, -1.05, 0);
          return arm;
        });
        rig.weapon = pivot(rig.arms[1], 0, -1.08, .05);
        part(rig.weapon, geo("Cylinder", .09, .09, .72, 6), dark, 0, 0, -.05).rotation.x = Math.PI / 2;
        part(rig.weapon, geo("Octahedron", .18), violet, 0, 0, -.48);
        part(rig.weapon, geo("Box", .92, .18, .18), violet, 0, 0, .36);
        part(rig.weapon, geo("Box", .46, .09, 2.2), crimson, 0, 0, 1.52);
        part(rig.weapon, geo("Box", .13, .15, 2.1), violet, 0, 0, 1.48);
        const tip = part(rig.weapon, geo("Cone", .32, .7, 4), crimson, 0, 0, 2.96);
        tip.rotation.x = Math.PI / 2; tip.scale.z = .22;
        rig.cape = pivot(rig.torso, 0, 1.05, -.64);
        part(rig.cape, geo("Box", 1.3, .78, .06), paint(0x7f1d1d, .25), 0, -.39, 0);
        rig.capeTail = pivot(rig.cape, 0, -.78, 0);
        part(rig.capeTail, geo("Box", 1.42, .74, .05), paint(0x581c3c, .25), 0, -.37, 0);
        part(rig.capeTail, geo("Box", 1.44, .08, .07), accent, 0, -.74, 0);
        rig.legs = [-1, 1].map(side => {
          const leg = pivot(rig.hips, side * .34, 0, 0);
          part(leg, geo("Box", .44, .66, .46), armor, 0, -.34, 0);
          part(leg, geo("Box", .36, .6, .38), dark, 0, -.9, 0);
          part(leg, geo("Box", .5, .24, .66), accent, 0, -1.23, .08);
          return leg;
        });
        height = 4.2;
      } else if (kind === "hero" && champion === "lyra") {
        const robe = paint(0x4c1d95, .3), robeLight = paint(0x7c3aed, .4), gold = paint(0xfacc15, .55), skin = paint(0xe9d5ff, .1), eyeGlow = paint(0x67e8f9, 1);
        rig.hips = pivot(model, 0, 1.75, 0);
        part(rig.hips, geo("Cone", 1.15, 2, 8), robe, 0, -.4, 0);
        part(rig.hips, geo("Torus", 1.12, .07, 6, 24), gold, 0, -1.4, 0).rotation.x = Math.PI / 2;
        rig.legs = [-1, 1].map(side => {
          const sash = pivot(rig.hips, side * .38, -.1, .45);
          part(sash, geo("Box", .3, 1.2, .06), robeLight, 0, -.6, 0);
          part(sash, geo("Box", .3, .07, .08), gold, 0, -1.2, 0);
          return sash;
        });
        rig.torso = pivot(rig.hips, 0, .6, 0);
        part(rig.torso, geo("Cylinder", .5, .78, 1, 8), robe, 0, .3, 0);
        part(rig.torso, geo("Torus", .66, .06, 6, 20), gold, 0, -.15, 0).rotation.x = Math.PI / 2;
        part(rig.torso, geo("Octahedron", .2), eyeGlow, 0, .35, .52);
        part(rig.torso, geo("Cylinder", .62, .5, .25, 8), robeLight, 0, .85, 0);
        const head = pivot(rig.torso, 0, 1.3, 0);
        part(head, geo("Sphere", .36, 10, 8), skin, 0, 0, .04);
        part(head, geo("Cone", .62, 1.1, 8), robeLight, 0, .28, -.12);
        for (const side of [-1, 1]) part(head, geo("Box", .1, .05, .05), eyeGlow, side * .14, .04, .37, false);
        part(head, geo("Octahedron", .08), eyeGlow, 0, .24, .33, false);
        rig.halo = part(head, geo("Torus", .7, .035, 6, 28), gold, 0, .95, -.1, false);
        rig.halo.rotation.x = Math.PI / 2;
        rig.pauldrons = [-1, 1].map(side => {
          const group = pivot(rig.torso, side * .7, .9, 0);
          part(group, geo("Dodecahedron", .26, 0), gold);
          part(group, geo("Octahedron", .17), eyeGlow, side * .16, .36, 0, false);
          return group;
        });
        rig.arms = [-1, 1].map(side => {
          const arm = pivot(rig.torso, side * .72, .78, 0);
          part(arm, geo("Cylinder", .13, .26, .95, 6), robeLight, 0, -.5, 0);
          part(arm, geo("Torus", .2, .045, 6, 12), gold, 0, -.95, 0).rotation.x = Math.PI / 2;
          part(arm, geo("Sphere", .13, 6, 6), skin, 0, -1.05, 0);
          return arm;
        });
        rig.weapon = pivot(rig.arms[1], 0, -1.05, .05);
        rig.orb = pivot(rig.weapon, 0, -.45, 0);
        part(rig.orb, geo("Sphere", .32, 10, 8), sharedBasic(0xe0f2fe), 0, 0, 0, false);
        part(rig.orb, geo("Sphere", .6, 10, 8), sharedBasic(0x8b5cf6, .3, true), 0, 0, 0, false);
        rig.orbRings = [0, 1].map(i => part(rig.orb, geo("Torus", .6 + i * .12, .03, 6, 24), sharedBasic(i ? 0xfacc15 : 0x67e8f9, .9, true), 0, 0, 0, false));
        rig.cape = pivot(rig.torso, 0, .9, -.45);
        part(rig.cape, geo("Box", .95, .9, .05), robeLight, 0, -.45, 0);
        rig.capeTail = pivot(rig.cape, 0, -.9, 0);
        part(rig.capeTail, geo("Box", 1.1, 1, .05), robe, 0, -.5, 0);
        part(rig.capeTail, geo("Box", 1.12, .07, .07), gold, 0, -1, 0);
        // Astral wings, only shown (and flapping) while Lyra is in flight mode.
        rig.wings = [-1, 1].map(side => {
          const wing = pivot(rig.torso, side * .3, .9, -.5);
          part(wing, geo("Cone", .32, 2.6, 4), sharedBasic(0x67e8f9, .55, true), side * 1.1, .4, 0, false).rotation.z = -side * 1.25;
          part(wing, geo("Cone", .22, 1.8, 4), sharedBasic(0xc4b5fd, .6, true), side * .85, -.1, 0, false).rotation.z = -side * 1.5;
          wing.visible = false; return wing;
        });
        rig.motes = pivot(model, 0, 2.6, 0);
        for (let k = 0; k < 5; k++) {
          const angle = k * Math.PI * 2 / 5;
          part(rig.motes, geo("Octahedron", .13), sharedBasic(k % 2 ? 0x67e8f9 : 0xc4b5fd, .95, true), Math.cos(angle) * 1.5, Math.sin(k * 1.7) * .4, Math.sin(angle) * 1.5, false);
        }
        height = 4.6;
      } else if (kind === "hero") {
        const violet = paint(0xa78bfa, 1), steel = paint(0x8087a8, .1);
        rig.hips = pivot(model, 0, 1.35, 0);
        part(rig.hips, geo("Box", .82, .34, .52), dark);
        rig.torso = pivot(rig.hips, 0, .15, 0);
        part(rig.torso, geo("Cylinder", .66, .42, 1, 6), armor, 0, .55, 0);
        part(rig.torso, geo("Box", .9, .2, .62), accent, 0, .98, 0);
        part(rig.torso, geo("Octahedron", .22), violet, 0, .62, .52);
        const head = pivot(rig.torso, 0, 1.45, 0);
        part(head, geo("Icosahedron", .4, 0), steel);
        part(head, geo("Box", .52, .12, .14), bright, 0, .04, .35);
        part(head, geo("Cone", .12, .55, 4), accent, 0, .48, -.05);
        rig.pauldrons = [-1, 1].map(side => {
          const group = pivot(rig.torso, side * .96, 1.14, 0);
          part(group, geo("Dodecahedron", .36, 0), accent);
          part(group, geo("Cone", .13, .42, 4), violet, side * .14, .34, 0).rotation.z = -side * .5;
          return group;
        });
        rig.arms = [-1, 1].map(side => {
          const arm = pivot(rig.torso, side * .8, .92, 0);
          part(arm, geo("Box", .24, .55, .26), dark, 0, -.26, 0);
          part(arm, geo("Box", .22, .48, .23), steel, 0, -.72, 0);
          part(arm, geo("Box", .4, .4, .44), accent, 0, -1.04, 0);
          const dial = part(arm, geo("Torus", .34, .05, 6, 16), violet, 0, -.94, 0); dial.rotation.x = Math.PI / 2;
          return arm;
        });
        rig.muzzle = part(rig.arms[1], geo("Octahedron", .45), sharedBasic(0xfef3c7, .9, true), 0, -1.5, 0, false);
        rig.muzzle.visible = false;
        rig.cape = pivot(rig.torso, 0, 1.08, -.5);
        part(rig.cape, geo("Box", 1.05, .72, .06), paint(0x5b21b6, .25), 0, -.36, 0);
        rig.capeTail = pivot(rig.cape, 0, -.72, 0);
        part(rig.capeTail, geo("Box", 1.2, .76, .05), paint(0x4c1d95, .25), 0, -.38, 0);
        part(rig.capeTail, geo("Box", 1.22, .08, .07), accent, 0, -.76, 0);
        rig.legs = [-1, 1].map(side => {
          const leg = pivot(rig.hips, side * .27, 0, 0);
          part(leg, geo("Box", .3, .66, .32), armor, 0, -.34, 0);
          part(leg, geo("Box", .25, .6, .26), dark, 0, -.9, 0);
          part(leg, geo("Box", .34, .22, .52), accent, 0, -1.23, .08);
          return leg;
        });
        height = 4;
      } else if (kind === "minion" && !ranged) {
        rig.hips = pivot(model, 0, .78, 0);
        part(rig.hips, geo("Box", .82, .76, .56), armor, 0, .4, 0);
        part(rig.hips, geo("Box", .6, .4, .62), accent, 0, .46, 0);
        for (const side of [-1, 1]) part(rig.hips, geo("Dodecahedron", .24, 0), accent, side * .5, .74, 0);
        part(rig.hips, geo("Cylinder", .24, .32, .42, 6), dark, 0, 1.05, 0);
        part(rig.hips, geo("Box", .36, .08, .08), bright, 0, 1.07, .29);
        part(rig.hips, geo("Cone", .09, .34, 4), accent, 0, 1.42, 0);
        part(rig.hips, geo("Box", .14, .76, .62), accent, -.6, .32, .18);
        rig.weapon = pivot(rig.hips, .55, .56, 0);
        part(rig.weapon, geo("Box", .18, .5, .2), dark, 0, -.2, 0);
        part(rig.weapon, geo("Box", .1, .14, 1.15), paint(0xd1d5db, .2), 0, -.42, .55);
        rig.legs = [-1, 1].map(side => {
          const leg = pivot(rig.hips, side * .23, 0, 0);
          part(leg, geo("Box", .25, .76, .28), dark, 0, -.39, 0);
          return leg;
        });
        height = 2.4;
      } else if (kind === "minion") {
        rig.hips = pivot(model, 0, 0, 0);
        part(rig.hips, geo("Cone", .72, 1.6, 7), accent, 0, .8, 0);
        part(rig.hips, geo("Cylinder", .34, .46, .3, 7), armor, 0, 1.3, 0);
        part(rig.hips, geo("Sphere", .28, 7, 6), dark, 0, 1.64, 0);
        part(rig.hips, geo("Cone", .42, .66, 7), accent, 0, 1.98, -.08);
        for (const side of [-1, 1]) part(rig.hips, geo("Box", .08, .07, .06), sharedBasic(0xffffff), side * .1, 1.65, .27, false);
        rig.weapon = pivot(rig.hips, .58, 1.25, .1);
        part(rig.weapon, geo("Cylinder", .06, .06, 1.8, 5), paint(0x78553a, .05), 0, -.15, 0);
        part(rig.weapon, geo("Octahedron", .26), bright, 0, .9, 0);
        height = 2.5;
      } else if (kind === "tower") {
        part(model, geo("Cylinder", 2.1, 2.5, .8, 8), dark, 0, .4, 0);
        part(model, geo("Cylinder", 1.35, 1.75, 2.6, 6), armor, 0, 2.1, 0);
        part(model, geo("Cylinder", 1.65, 1.65, .35, 8), accent, 0, 3.5, 0);
        part(model, geo("Cylinder", .92, 1.25, 2.1, 6), armor, 0, 4.7, 0);
        part(model, geo("Cylinder", 1.45, .95, .55, 6), dark, 0, 6, 0);
        for (let k = 0; k < 4; k++) {
          const angle = k * Math.PI / 2;
          part(model, geo("Cone", .26, 1.3, 4), accent, Math.cos(angle) * 1.2, 6.8, Math.sin(angle) * 1.2);
          part(model, geo("Box", .5, 2.2, .5), dark, Math.cos(angle) * 1.75, 1.5, Math.sin(angle) * 1.75);
        }
        rig.crystal = pivot(model, 0, 7.7, 0);
        part(rig.crystal, geo("Octahedron", .95), bright).scale.y = 1.4;
        rig.halo = part(model, geo("Torus", 1.5, .1, 6, 28), bright, 0, 7.7, 0, false);
        height = 9;
      } else if (kind === "core") {
        part(model, geo("Cylinder", 4.8, 5.6, .9, 10), dark, 0, .45, 0);
        part(model, geo("Cylinder", 3.4, 4, .9, 10), armor, 0, 1.3, 0);
        rig.crystal = pivot(model, 0, 6.6, 0);
        part(rig.crystal, geo("Octahedron", 2.6), paint(teamColor, .8)).scale.y = 1.8;
        rig.rings = [4.4, 3.5].map(radius => part(model, geo("Torus", radius, .18, 6, 36), bright, 0, 6, 0, false));
        rig.shards = pivot(model, 0, 4, 0);
        for (let k = 0; k < 6; k++) {
          const angle = k * Math.PI / 3;
          part(rig.shards, geo("Octahedron", .6), accent, Math.cos(angle) * 5.2, k % 2, Math.sin(angle) * 5.2).scale.y = 2;
        }
        height = 12;
      } else if (variant === "dragon") {
        const scale = paint(0x991b1b, .3), belly = paint(0xf59e0b, .35), bone = paint(0xe7e5c4, .12), ember = paint(0xfb923c, 1), membrane = paint(0x7c2d12, .3);
        rig.baseY = 2.7; rig.headZ = 3.4;
        rig.hips = pivot(model, 0, 2.7, 0);
        part(rig.hips, geo("Dodecahedron", 2.2, 0), scale).scale.set(1, .85, 1.7);
        part(rig.hips, geo("Dodecahedron", 1.9, 0), belly, 0, -.6, .1).scale.set(.85, .6, 1.5);
        for (let k = 0; k < 6; k++) part(rig.hips, geo("Cone", .3, 1.1 - k * .08, 4), bone, 0, 1.75 - Math.abs(k - 2) * .1, 2.1 - k * .8);
        part(rig.hips, geo("Dodecahedron", .9, 0), scale, 0, .7, 2.4);
        part(rig.hips, geo("Dodecahedron", .75, 0), scale, 0, 1, 3);
        rig.head = pivot(rig.hips, 0, 1.1, 3.4);
        part(rig.head, geo("Dodecahedron", 1.05, 0), scale).scale.set(.9, .8, 1.3);
        part(rig.head, geo("Box", .9, .5, 1.1), scale, 0, -.25, .9);
        part(rig.head, geo("Box", .8, .2, 1), dark, 0, -.65, .7);
        for (const side of [-1, 1]) {
          part(rig.head, geo("Cone", .22, 1.6, 5), bone, side * .55, .8, -.3).rotation.z = -side * .45;
          part(rig.head, geo("Box", .18, .12, .12), ember, side * .42, .22, .75, false);
        }
        rig.wings = [-1, 1].map(side => {
          const wing = pivot(rig.hips, side * 1.6, 1.4, -.3);
          part(wing, geo("Box", 4.6, .1, 3), membrane, side * 2.4, 0, -.3);
          part(wing, geo("Box", 4.8, .2, .25), bone, side * 2.4, .08, .9);
          part(wing, geo("Cone", .2, 1.2, 4), bone, side * 4.8, .05, .9).rotation.z = -side * Math.PI / 2;
          return wing;
        });
        rig.tail = pivot(rig.hips, 0, .1, -2.6);
        part(rig.tail, geo("Cone", .9, 4.5, 5), scale, 0, 0, -2.2).rotation.x = -Math.PI / 2;
        part(rig.tail, geo("Octahedron", .5), ember, 0, 0, -4.7).scale.z = 1.6;
        rig.legs = [[-1.3, 1.2], [1.3, 1.2], [-1.3, -1.3], [1.3, -1.3]].map(([x, z]) => {
          const leg = pivot(rig.hips, x, -.9, z);
          part(leg, geo("Box", .7, 1.6, .8), scale, 0, -.8, 0);
          part(leg, geo("Box", .8, .25, 1.1), bone, 0, -1.6, .2);
          return leg;
        });
        height = 8.5;
      } else if (variant === "stalker") {
        const fur = paint(0x3b0764, .35), spike = paint(0xc4b5fd, .4), eye = paint(0xf0abfc, 1);
        rig.baseY = 1.25; rig.headZ = 1.35;
        rig.hips = pivot(model, 0, 1.25, 0);
        part(rig.hips, geo("Dodecahedron", 1, 0), fur).scale.set(.85, .7, 1.5);
        for (let k = 0; k < 5; k++) part(rig.hips, geo("Cone", .16, .85, 4), spike, 0, .7, 1 - k * .5);
        part(rig.hips, geo("Cone", .3, 1.8, 5), fur, 0, .1, -1.8).rotation.x = -Math.PI / 2;
        rig.head = pivot(rig.hips, 0, .3, 1.35);
        part(rig.head, geo("Dodecahedron", .55, 0), fur).scale.set(.9, .8, 1.25);
        for (const side of [-1, 1]) {
          part(rig.head, geo("Box", .14, .1, .1), eye, side * .24, .12, .55, false);
          part(rig.head, geo("Cone", .12, .5, 4), spike, side * .3, .55, -.1);
        }
        rig.legs = [[-.55, .7], [.55, .7], [-.55, -.7], [.55, -.7]].map(([x, z]) => {
          const leg = pivot(rig.hips, x, -.4, z);
          part(leg, geo("Box", .26, .85, .28), dark, 0, -.42, 0);
          return leg;
        });
        height = 2.8;
      } else {
        const stone = paint(0x6b7280, .1), moss = paint(0x4d7c0f, .2), rune = paint(0xa78bfa, 1);
        rig.baseY = 1.9; rig.headZ = 1.5;
        rig.hips = pivot(model, 0, 1.9, 0);
        part(rig.hips, geo("Dodecahedron", 1.5, 0), stone).scale.set(1.1, .95, 1.25);
        part(rig.hips, geo("Dodecahedron", .8, 0), moss, .4, .9, -.2);
        part(rig.hips, geo("Dodecahedron", .6, 0), moss, -.6, .7, .6);
        for (let k = 0; k < 3; k++) part(rig.hips, geo("Octahedron", .3), rune, (k - 1) * .6, 1.35, -.3 + k * .2).scale.y = 2;
        rig.head = pivot(rig.hips, 0, .35, 1.5);
        part(rig.head, geo("Dodecahedron", .7, 0), stone).scale.set(1, .85, 1);
        part(rig.head, geo("Box", .8, .12, .12), rune, 0, .1, .6, false);
        part(rig.head, geo("Box", .9, .3, .5), dark, 0, -.4, .35);
        rig.legs = [[-.9, .8], [.9, .8], [-.9, -.8], [.9, -.8]].map(([x, z]) => {
          const leg = pivot(rig.hips, x, -.5, z);
          part(leg, geo("Box", .7, 1.2, .7), stone, 0, -.6, 0);
          part(leg, geo("Box", .8, .25, .9), dark, 0, -1.2, .1);
          return leg;
        });
        height = 4.4;
      }
      return { model, materials, rig, h: height };
    }

    function spawn(kind, team, x, z, props = {}, id = null) {
      const root = new THREE.Group(), visual = createModel(kind, team, props.ranged, props.champion, props.variant);
      root.add(visual.model); root.position.set(x, 0, z); scene.add(root);
      const facing = team === 0 ? Math.PI / 2 : -Math.PI / 2;
      visual.model.rotation.y = facing;
      const unit = {
        id: id === null ? nextId++ : id, kind, team, x, z, prevX: x, prevZ: z, netX: x, netZ: z, facing, vel: 0, stride: Math.random() * 6,
        r: 1, maxHp: props.hp || 1, hp: props.hp || 1, dmg: 0, range: 0, cd: 0, rate: 1, speed: 0, slow: 0, knifeSlow: 0, stun: 0,
        marks: {}, markTime: 0, markMesh: null, stunMesh: null, shieldMesh: null, cleave: 0, spin: 0, dashFx: 0,
        kick: 0, aim: 0, flash: 0, flashing: false, aimId: 0, burn: null, lateral: 0, root, armorAt: -99,
        variant: "", reveal: 0, stealth: false, bush: -1, fogHidden: false, ghostly: false, swings: 0, stuck: 0, ...visual, ...props
      };
      if (kind === "tower") {
        unit.ringMesh = flatRing(scene, unit.range - .25, unit.range, glowMaterial(colorOf(team), .22), .2, 64);
        unit.ringMesh.position.x = x; unit.ringMesh.position.z = z;
        unit.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: colorOf(team) }));
        unit.line.visible = false; unit.line.frustumCulled = false; scene.add(unit.line);
      }
      units.push(unit); unitById.set(unit.id, unit); return unit;
    }
    function removeUnit(unit) {
      scene.remove(unit.root); unit.materials.forEach(material => material.dispose());
      if (unit.ringMesh) { scene.remove(unit.ringMesh); unit.ringMesh.material.dispose(); }
      if (unit.line) { scene.remove(unit.line); unit.line.geometry.dispose(); unit.line.material.dispose(); }
      unitById.delete(unit.id);
    }

    const hostile = (a, b) => !b.dead && a.team !== b.team && ((a.team !== 2 && b.team !== 2) || a.kind === "hero" || b.kind === "hero");
    // Outer towers are always open; inner towers need their outer, the guardian needs one cleared lane, the core needs the guardian.
    const open = unit => {
      if (unit.tier === "inner" || unit.tier === "core") return unit.prot.dead;
      if (unit.tier === "guard") return unit.gate.some(tower => tower.dead);
      return true;
    };
    const isStructure = unit => unit.kind === "tower" || unit.kind === "core";
    // Fog of War and bush stealth: a team can only target enemies in its visible set (own units and structures are always seen).
    const seenBy = (team, unit) => team === 2 || unit.team === team || visible[team].has(unit.id);
    const nearest = (from, range, predicate = () => true) => {
      let best = null, bestDistance = range;
      for (const other of units) {
        if (!hostile(from, other)) continue;
        const d = dist(from, other) - other.r;
        if (d >= bestDistance || !seenBy(from.team, other) || !predicate(other)) continue;
        bestDistance = d; best = other;
      }
      return best;
    };
    const nextStructure = (team, from) => {
      let best = null, bestDistance = 1e9;
      for (const unit of units) {
        if (unit.team !== team || unit.dead || !isStructure(unit) || !open(unit)) continue;
        const d = dist(from, unit);
        if (d < bestDistance) { bestDistance = d; best = unit; }
      }
      return best;
    };
    const hpOf = unit => (unit.st ? unit.st.hp : unit.hp);
    const maxOf = unit => (unit.st ? unit.st.maxHp : unit.maxHp);
    const slowFactor = unit => (unit.slow > 0 ? .6 : unit.knifeSlow > 0 ? 1 - KNIFE_SLOW : 1);
    const faceToward = (unit, tx, tz) => { unit.facing = Math.atan2(tx - unit.x, tz - unit.z); };
    const clampArena = unit => {
      unit.x = clamp(unit.x, -W, W);
      const limit = edgeZ(unit.x) - 1.5; unit.z = clamp(unit.z, -limit, limit);
    };
    const keepInArena = unit => {
      clampArena(unit);
      if (!unit.flying) resolveWalls(unit);
    };
    // Dashes and blinks pass over walls but must finish outside every wall collider.
    const landOutsideWalls = (unit, dx = 0, dz = 0) => {
      for (let i = 0; i < 12 && insideWall(unit.x, unit.z, unit.r * .6); i++) {
        if (dx || dz) { unit.x += dx * .5; unit.z += dz * .5; clampArena(unit); } else break;
      }
      resolveWalls(unit); clampArena(unit);
    };
    const moveToward = (unit, tx, tz, speed, dt) => {
      const dx = tx - unit.x, dz = tz - unit.z, d = Math.hypot(dx, dz);
      if (d < .05) return;
      faceToward(unit, tx, tz);
      const step = Math.min(d, speed * dt); unit.x += dx / d * step; unit.z += dz / d * step;
      keepInArena(unit);
    };
    const aimDirection = (unit, tx, tz) => {
      const dx = tx - unit.x, dz = tz - unit.z, length = Math.hypot(dx, dz);
      if (!(length > .01)) return { x: Math.sin(unit.facing), z: Math.cos(unit.facing), length: 0 };
      return { x: dx / length, z: dz / length, length };
    };
    const segmentDistance = (point, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz || 1;
      const t = clamp(((point.x - ax) * dx + (point.z - az) * dz) / lengthSquared, 0, 1);
      return Math.hypot(point.x - ax - dx * t, point.z - az - dz * t);
    };

    // Bush stealth: heroes and minions inside a patch are hidden unless revealed by timer, by an enemy in the same patch or within 3.5 units.
    function updateStealth() {
      for (const unit of units) unit.bush = !unit.dead && hides(unit) ? brushIndex(unit) : -1;
      for (const unit of units) {
        unit.stealth = unit.bush >= 0 && !(unit.reveal > 0)
          && !units.some(other => !other.dead && hides(other) && other.team !== unit.team && (other.bush === unit.bush || dist(other, unit) < BRUSH_REVEAL_DISTANCE));
      }
    }
    // Fog of War: enemies are visible only inside allied vision (hero 42, minion 22, tower 32, core 36) and when not stealthed.
    function computeVision(team) {
      const set = visible[team]; set.clear();
      const watchers = units.filter(unit => unit.team === team && !unit.dead && VISION_RANGE[unit.kind]);
      for (const unit of units) {
        if (unit.dead) continue;
        if (unit.team === team || isStructure(unit)) { set.add(unit.id); continue; }
        if (unit.stealth) continue;
        if (watchers.some(watcher => dist(watcher, unit) <= VISION_RANGE[watcher.kind])) set.add(unit.id);
      }
    }

    // shape: 0 homing/orb sphere, 1 knife, 2 Vexar bolt, 3 Lyra lance.
    function createShotMesh(color, size, shape = 0, angle = 0) {
      if (shape === 1) {
        const group = pivot(scene, 0, 1.7, 0);
        [[.22, 1.4, sharedBasic(0xffe4e6)], [.5, 2.1, sharedBasic(color, .4, true)]].forEach(([width, length, material]) => {
          const blade = part(group, geo("Cone", width, length, 4), material, 0, 0, 0, false);
          blade.rotation.x = Math.PI / 2; blade.scale.z = .35;
        });
        group.rotation.y = angle; return group;
      }
      if (shape === 2 || shape === 3) {
        const group = pivot(scene, 0, 1.8, 0);
        if (shape === 2) {
          part(group, geo("Sphere", size, 10, 8), sharedBasic(0xf5d0fe), 0, 0, 0, false);
          part(group, geo("Sphere", size * 1.8, 10, 8), sharedBasic(color, .35, true), 0, 0, 0, false);
          part(group, geo("Cone", size * 1.5, 3.2, 8), sharedBasic(color, .45, true), 0, 0, -1.6, false).rotation.x = -Math.PI / 2;
        } else {
          part(group, geo("Cone", size * .75, 4.4, 6), sharedBasic(0xecfeff), 0, 0, 0, false).rotation.x = Math.PI / 2;
          part(group, geo("Cone", size * 1.5, 4.8, 6), sharedBasic(color, .35, true), 0, 0, -.2, false).rotation.x = Math.PI / 2;
          part(group, geo("Torus", size * 1.6, .06, 6, 20), sharedBasic(0xc4b5fd, .8, true), 0, 0, -1.2, false);
        }
        group.rotation.y = angle; return group;
      }
      const mesh = part(scene, geo("Sphere", size, 8, 8), sharedBasic(color), 0, 1.8, 0, false);
      part(mesh, geo("Sphere", size * 1.9, 8, 8), sharedBasic(color, .28, true), 0, 0, 0, false);
      return mesh;
    }
    function shoot(source, target, damage, color, crit = false, speed = 32) {
      const projectile = { id: nextId++, x: source.x, y: 1.9, z: source.z, t: target, dmg: damage, src: source, color, size: .3, speed, crit, mesh: createShotMesh(color, .3) };
      projectile.mesh.position.set(source.x, 1.9, source.z);
      projectiles.push(projectile); return projectile;
    }

    // Item passives and combat triggers that fire whenever a hero damages something.
    function heroHitEffects(source, target, ability) {
      if (target.kind === "hero" && target.team !== source.team) {
        for (const hero of [source, target]) if (hasPassive(hero, "Siphon Rush")) hero.b.rush = RUSH_TIME;
        if (ability && hasPassive(source, "Astral Surge") && source.surgeCd <= 0) {
          source.surgeCd = SURGE_COOLDOWN; source.b.surge = SURGE_TIME; source.st.gainMana(SURGE_MANA);
          emit("ring", source.x, source.z, 3, 0x8b5cf6, .4);
        }
      }
      if (ability && !isStructure(target) && hasPassive(source, "Nullburn")) {
        target.burn = { left: BURN_TIME, tick: BURN_TICK, damage: maxOf(target) * BURN_RATIO * BURN_TICK / BURN_TIME, source };
      }
      // Mosquito Sting: ability hits slow the target and heal the caster.
      if (ability && !isStructure(target) && hasPassive(source, "Mosquito Sting") && source.stingCd <= 0) {
        source.stingCd = STING_COOLDOWN; source.st.heal(STING_HEAL + STING_AP * apOf(source));
        target.slow = Math.max(target.slow, STING_SLOW_TIME);
        emit("burst", target.x, 1.6, target.z, 0x4ade80, 6, 5);
      }
    }

    function hurt(target, amount, source, crit = false, ability = false, magic = false) {
      if (target.dead || over || !open(target)) return 0;
      // Early-game fortification: towers take 60% less damage until 5:00.
      if (target.kind === "tower" && time < EARLY_TOWER_TIME) {
        amount *= EARLY_TOWER_DAMAGE;
        if (time - target.armorAt > 1.2) { target.armorAt = time; emit("armor", source ? source.id : 0, target.x, target.z, target.h); }
      }
      const dealt = Math.min(amount, hpOf(target));
      if (target.st) target.st.hit(amount); else target.hp -= amount;
      if (target.kind === "hero") target.recall = 0;
      if (target.kind === "hero" && source && source.kind === "hero" && source.team !== target.team) target.damagers[source.id] = time;
      if (target.kind === "camp" && source && source.kind === "hero") target.aggro = source;
      if (source && source.b && source.b.ult > 0) {
        if (source.champion === "vexar") source.st.heal(amount * .5);
        else if (source.champion === "lyra" && ability) source.st.heal(dealt * OVERDRIVE_VAMP);
      }
      if (source && !source.dead && target.marks[source.id] > 0) source.st.heal(dealt * MARK_HEAL);
      emit("damage", target.id, source ? source.id : 0, amount, crit, target.x, target.z, colorOf(target.team), magic);
      if (source && source.kind === "hero" && !source.dead) heroHitEffects(source, target, ability);
      if (hpOf(target) <= 0) kill(target, source);
      return dealt;
    }

    function applyStun(target, duration) {
      if (target.dead || isStructure(target) || !open(target)) return;
      target.stun = Math.max(target.stun, duration);
      if (target.kind === "hero") { target.recall = 0; target.dash = null; endDashCharge(target); resolveWalls(target); }
      emit("burst", target.x, target.h + 1, target.z, 0xfde047, 8, 5); emit("sound", 700, .12, "triangle", .1, -250);
    }

    function endDashCharge(hero) {
      if (!(hero.b.charge > 0)) return;
      hero.b.charge = 0; hero.st.setCd(2, hero.chargeCooldown);
    }

    function announceHeroKill(target, source) {
      const victim = CHAMPIONS[target.champion].name.toUpperCase();
      if (source && source.kind === "hero" && source.team !== target.team) {
        const count = time - source.streak.last <= MULTI_KILL_WINDOW ? source.streak.count + 1 : 1;
        source.streak = { count, last: time };
        const suffix = count === 2 ? " DOUBLE KILL!" : count === 3 ? " TRIPLE KILL!" : count >= 4 ? " QUADRA KILL!" : "";
        emit("announce", `${CHAMPIONS[source.champion].name.toUpperCase()} SLAIN ${victim}!${suffix}`, colorOf(source.team));
      } else emit("announce", `${victim} HAS BEEN EXECUTED!`, colorOf(1 - target.team));
    }

    function kill(target, source) {
      target.dead = true;
      const color = colorOf(target.team), dragonKill = target.variant === "dragon";
      if (target.kind === "tower" || target.kind === "core") {
        emit("shake", 1.4); emit("ring", target.x, target.z, 14, color, .9);
        emit("burst", target.x, 4, target.z, color, 40, 14); emit("sound", 90, .6, "sawtooth", .3, -50);
        if (target.kind === "tower") emit("announce", `${teamName(target.team)} ${target.label} DESTROYED!`, color);
      } else emit("burst", target.x, 1, target.z, color, 12, 7);
      if (target.kind === "hero") {
        emit("shake", .5); target.deaths++; target.respawn = 5 + target.st.level * 1.5;
        announceHeroKill(target, source);
        target.root.visible = false; target.target = null; target.moveTo = null; target.recall = 0;
        target.dash = null; target.b.edge = 0; target.b.dragon = 0; endDashCharge(target);
        if (target.b.echo > 0) { target.b.echo = 0; target.st.setCd(2, target.echoCooldown); }
        target.b.blink = 0; target.b.surge = 0; target.b.rush = 0; target.b.buzz = 0; target.stun = 0; target.burn = null;
        target.marks = {}; target.markTime = 0; target.slow = 0; target.knifeSlow = 0; target.rend = null;
        emit("sound", 200, .4, "sawtooth", .2, -150);
      }
      const gold = dragonKill ? DRAGON_REWARD_GOLD : { minion: 22, camp: 75, hero: 300, tower: 150, core: 0 }[target.kind] || 0;
      const xp = dragonKill ? DRAGON_REWARD_XP : { minion: 42, camp: 90, hero: 200, tower: 100 }[target.kind] || 0;
      if (source && source.kind === "hero") {
        source.st.gain(gold); emit("reward", target.x, target.z, gold);
        if (target.kind === "minion" || target.kind === "camp") source.cs++;
        if (target.kind === "hero") source.kills++;
        if (target.kind === "camp") {
          if (dragonKill) {
            source.b.dragon = DRAGON_BUFF_TIME; source.st.heal(source.st.maxHp * .3);
            emit("ring", source.x, source.z, 8, 0xf59e0b, .8);
          } else { source.b.ad = 30; source.st.heal(source.st.maxHp * .15); emit("ring", source.x, source.z, 4, 0xa3e635, .6); }
        }
      }
      // Assists: teammates of the killer who damaged the victim hero recently.
      if (target.kind === "hero") {
        if (source && source.kind === "hero") {
          for (const id in target.damagers) {
            const helper = unitById.get(Number(id));
            if (helper && helper !== source && helper.kind === "hero" && helper.team === source.team && time - target.damagers[id] <= ASSIST_WINDOW) helper.assists++;
          }
        }
        target.damagers = {};
      }
      if (dragonKill) {
        const slayer = source && source.kind === "hero" ? source : null;
        emit("announce", slayer ? `${teamName(slayer.team)} TEAM SLAYED THE DRAGON!` : "THE DRAGON HAS BEEN SLAIN!", slayer ? colorOf(slayer.team) : 0xf59e0b);
        emit("shake", 1.2); emit("burst", target.x, 3, target.z, 0xf97316, 40, 14);
      }
      const nearby = heroes.filter(hero => hero.team !== target.team && !hero.dead && dist(hero, target) < 30 && (!dragonKill || !source || source.team === hero.team));
      nearby.forEach(hero => {
        if (hero.st.addXp(xp / nearby.length)) { emit("ring", hero.x, hero.z, 6, 0xfacc15, .8); emit("sound", 660, .3, "triangle", .2, 400); }
      });
      if (target.kind === "camp") { const camp = camps.find(c => c.unit === target); if (camp) camp.timer = camp.respawn; }
      if (target.kind === "core") finish(target.team === 0 ? 1 : 0);
      if (target.kind !== "hero") removeUnit(target);
    }

    function attack(unit, target) {
      unit.cd = 1 / unit.rate; unit.reveal = REVEAL_TIME; faceToward(unit, target.x, target.z); emit("swing", unit.id);
      if (unit.melee) {
        emit("slash", unit.x, unit.z, target.x, target.z, unit.kind === "minion" ? colorOf(unit.team) : 0xffffff);
        emit("burst", target.x, 1.4, target.z, 0xffffff, 3, 4);
        hurt(target, unit.dmg, unit);
      } else shoot(unit, target, unit.dmg, unit.kind === "tower" ? colorOf(unit.team) : 0xfde68a, false, unit.kind === "tower" ? 34 : 24);
    }

    function dragonSlam(dragon) {
      for (const enemy of units) {
        if (enemy.kind !== "hero" || enemy.dead || dist(dragon, enemy) > 8) continue;
        hurt(enemy, 70, dragon);
      }
      emit("ring", dragon.x, dragon.z, 8, 0xf97316, .6); emit("burst", dragon.x, 1, dragon.z, 0xf97316, 24, 12);
      emit("shake", .7); emit("sound", 90, .5, "sawtooth", .25, -40);
    }

    for (const team of [0, 1]) {
      const side = sideOf(team), inners = [];
      const core = spawn("core", team, side * CORE_X, 0, { hp: 4000, r: 3.5, tier: "core", label: "AETHER CORE" });
      const guard = spawn("tower", team, side * GUARD_X, 0, { hp: 2600, r: 1.8, range: 19, dmg: 110, rate: .8, tier: "guard", gate: inners, label: "CORE GUARDIAN" });
      core.prot = guard; cores.push(core);
      for (const lane of [-1, 1]) {
        const laneName = lane < 0 ? "TOP" : "BOTTOM";
        const outer = spawn("tower", team, side * 70, lane * laneZ(side * 70), { hp: 2200, r: 1.8, range: 17, dmg: 90, rate: .8, tier: "outer", label: `OUTER ${laneName} TOWER` });
        inners.push(spawn("tower", team, side * 112, lane * laneZ(side * 112), { hp: 2400, r: 1.8, range: 17, dmg: 95, rate: .8, tier: "inner", prot: outer, label: `INNER ${laneName} TOWER` }));
      }
    }
    const monsterProps = (variant, x, z) => {
      const monster = JUNGLE_MONSTERS[variant];
      return { variant, hp: monster.hp, r: monster.r, dmg: monster.dmg, range: monster.range, rate: monster.rate, melee: true, speed: monster.speed, flying: variant === "dragon", home: { x, z } };
    };
    for (const [campX, campZ, variant] of campSpots) {
      const camp = { timer: 0, unit: null, respawn: 60 };
      camp.make = () => { camp.unit = spawn("camp", 2, campX, campZ, monsterProps(variant, campX, campZ)); };
      camp.make(); camps.push(camp);
    }
    // The Dragon only appears from minute 5, then respawns 5 minutes after each death.
    const dragonCamp = { timer: 0, unit: null, respawn: DRAGON_RESPAWN, dragon: true };
    dragonCamp.make = () => {
      dragonCamp.unit = spawn("camp", 2, 0, 0, monsterProps("dragon", 0, 0));
      emit("announce", "THE DRAGON HAS AWAKENED AT THE CENTER!", 0xf59e0b);
      emit("ring", 0, 0, 10, 0xf59e0b, .8); emit("shake", .8); emit("sound", 80, 1, "sawtooth", .3, -30);
    };
    camps.push(dragonCamp);

    const routes = {};
    for (const lane of [-1, 1]) {
      const waypoints = Array.from({ length: 15 }, (_, i) => {
        const x = -MINION_START + i * (MINION_START * 2 / 14);
        return { x, z: lane * laneZ(x) };
      });
      routes[lane] = [
        [...waypoints, { x: CORE_X, z: 0 }],
        [...waypoints.slice().reverse(), { x: -CORE_X, z: 0 }]
      ];
    }

    function spawnWave() {
      wave++;
      const formation = [[1.5, -1.5], [1.5, 0], [1.5, 1.5], [-1.5, -.9], [-1.5, .9]];
      for (const team of [0, 1]) for (const lane of [-1, 1]) {
        const side = sideOf(team), startX = side * MINION_START;
        formation.forEach(([forward, sideways], i) => {
          const ranged = i >= 3;
          spawn("minion", team, startX - side * forward, lane * laneZ(startX) + sideways, {
            hp: 280 + wave * 10, dmg: ranged ? 20 : 16, range: ranged ? 8 : 2.2, melee: !ranged, ranged,
            rate: .9, speed: 6, r: .8, path: routes[lane][team], wp: 0, scan: 0, focus: null, lateral: sideways * 1.6
          });
        });
      }
    }

    // Aim point shifted sideways so allied minions approach from different angles; the shift fades out near the goal.
    function flankPoint(unit, tx, tz, scale) {
      const dx = tx - unit.x, dz = tz - unit.z, length = Math.hypot(dx, dz) || 1;
      const offset = unit.lateral * scale * Math.min(1, length / 8);
      return { x: tx - dz / length * offset, z: tz + dx / length * offset };
    }
    function spreadOut(unit, dt) {
      let pushX = 0, pushZ = 0;
      for (const other of units) {
        if (other === unit || other.kind !== "minion" || other.team !== unit.team || other.dead) continue;
        let dx = unit.x - other.x, dz = unit.z - other.z, gap = Math.hypot(dx, dz);
        if (gap >= MINION_SPACING) continue;
        if (gap < .01) { dx = unit.id % 2 ? 1 : -1; dz = 0; gap = 1; }
        const weight = (MINION_SPACING - gap) / MINION_SPACING;
        pushX += dx / gap * weight; pushZ += dz / gap * weight;
      }
      if (!pushX && !pushZ) return;
      const forwardX = Math.sin(unit.facing), forwardZ = Math.cos(unit.facing), sideX = forwardZ, sideZ = -forwardX;
      const across = pushX * sideX + pushZ * sideZ, along = (pushX * forwardX + pushZ * forwardZ) * .35;
      const moveX = sideX * across + forwardX * along, moveZ = sideZ * across + forwardZ * along;
      const magnitude = Math.hypot(moveX, moveZ) || 1, strength = Math.min(1, magnitude) / magnitude * unit.speed * .6 * dt;
      unit.x += moveX * strength; unit.z += moveZ * strength;
      keepInArena(unit);
    }

    function minionStep(unit, dt) {
      if (unit.stun > 0) return;
      const speed = unit.speed * slowFactor(unit);
      let foe = unit.focus && !unit.focus.dead && open(unit.focus) && seenBy(unit.team, unit.focus) && dist(unit, unit.focus) - unit.focus.r < MINION_AGGRO + 2 && reachable(unit, unit.focus) ? unit.focus : null;
      unit.scan -= dt;
      if (unit.scan <= 0 || (unit.focus && !foe)) {
        unit.scan = .3;
        if (!foe || foe.kind !== "minion") foe = nearest(unit, MINION_AGGRO, e => e.kind === "minion" && reachable(unit, e)) || nearest(unit, MINION_AGGRO, e => open(e) && reachable(unit, e));
      }
      unit.focus = foe;
      if (foe) {
        if (dist(unit, foe) - foe.r > unit.range) {
          const approach = flankPoint(unit, foe.x, foe.z, unit.ranged ? .5 : 1);
          moveToward(unit, approach.x, approach.z, speed, dt);
        } else if (unit.cd <= 0) attack(unit, foe);
        spreadOut(unit, dt);
        return;
      }
      const direction = unit.team === 0 ? 1 : -1, last = unit.path.length - 1;
      while (unit.wp < last && (unit.path[unit.wp].x - unit.x) * direction <= 1.5) unit.wp++;
      let goal = unit.path[unit.wp];
      if (unit.wp === last) goal = nextStructure(1 - unit.team, unit) || goal;
      const approach = flankPoint(unit, goal.x, goal.z, 1);
      moveToward(unit, approach.x, approach.z, speed, dt);
      spreadOut(unit, dt);
    }

    function createHeroVisuals(hero) {
      const lyra = hero.champion === "lyra";
      const [flameColor, ringColor, orbOdd, orbEven] = lyra ? [0x22d3ee, 0x8b5cf6, 0x67e8f9, 0xc4b5fd] : [0xdc2626, 0x9333ea, 0xf43f5e, 0xa855f7];
      const orbit = pivot(hero.root, 0, 1.9, 0);
      for (let k = 0; k < 3; k++) {
        const band = part(orbit, geo("Torus", 1.55, .07, 6, 32), sharedBasic(0xa855f7, .85, true), 0, 0, 0, false);
        band.rotation.set(Math.PI / 2 + (k - 1) * .65, k * 1.05, 0);
      }
      const aura = pivot(hero.root, 0, 0, 0);
      const flame = part(aura, geo("Cylinder", 1.15, 1.7, 3.8, 16, 1, true), sharedBasic(flameColor, .2, true), 0, 1.9, 0, false);
      flatRing(aura, 1.8, 2.3, sharedBasic(ringColor, .75, true), .25);
      const orbs = Array.from({ length: lyra ? 10 : 6 }, (_, i) => part(aura, geo("Sphere", .17, 8, 8), sharedBasic(i % 2 ? orbOdd : orbEven, .95, true), 0, 1, 0, false));
      const swirl = lyra ? [0, 1].map(i => {
        const group = pivot(aura, 0, 1 + i * 1.3, 0);
        part(group, geo("Torus", 1.9 + i * .4, .06, 6, 36), sharedBasic(i ? 0x8b5cf6 : 0x22d3ee, .85, true), 0, 0, 0, false).rotation.x = Math.PI / 2 + (i ? .25 : -.25);
        return group;
      }) : [];
      const recall = pivot(hero.root, 0, .3, 0);
      flatRing(recall, 2.1, 2.3, sharedBasic(0x8b5cf6, .35, true), 0);
      const segments = Array.from({ length: 36 }, (_, i) => {
        const angle = i / 36 * Math.PI * 2;
        const segment = part(recall, geo("Box", .3, .14, .5), sharedBasic(0xc084fc), Math.sin(angle) * 2.7, 0, Math.cos(angle) * 2.7, false);
        segment.rotation.y = angle; return segment;
      });
      const beam = part(recall, geo("Cylinder", 1.6, 1.6, 7, 20, 1, true), sharedBasic(0x8b5cf6, .16, true), 0, 3.5, 0, false);
      const edge = flatRing(hero.root, 1.5, 1.85, sharedBasic(0xff1744, .75, true), .27);
      orbit.visible = aura.visible = recall.visible = edge.visible = false;
      // Flight mode ground shadow and aura ring (Lyra, 25+ Astral Momentum).
      let flightAura = null;
      if (lyra) {
        flightAura = pivot(hero.root, 0, 0, 0);
        const shadow = part(flightAura, geo("Circle", 1.5, 28), sharedBasic(0x000000, .35), 0, .2, 0, false);
        shadow.rotation.x = -Math.PI / 2;
        flatRing(flightAura, 1.7, 2.1, sharedBasic(0x67e8f9, .7, true), .22, 40);
        flatRing(flightAura, 2.5, 2.65, sharedBasic(0xc4b5fd, .5, true), .22, 40);
        flightAura.visible = false;
      }
      hero.visuals = { orbit, aura, flame, orbs, swirl, recall, segments, beam, edge, flightAura, ghostTimer: 0, trailTimer: 0, sparkTimer: 0, momentumTimer: 0, clone: null };
    }

    roster.forEach(entry => {
      const side = sideOf(entry.team), offsetZ = [0, 4, -4][entry.seat % 3];
      const champion = CHAMPION_IDS.includes(entry.champion) ? entry.champion : "vexar", kit = CHAMPIONS[champion];
      const hero = spawn("hero", entry.team, side * FOUNTAIN_X, offsetZ, {
        r: 1, champion, range: kit.range, st: new Stats(champion), isBot: !entry.human, lane: entry.lane, kills: 0, deaths: 0, assists: 0, cs: 0, respawn: 0, damagers: {},
        melee: kit.melee, recall: 0, rate: 1, dmg: 0, target: null, targetId: 0, moveTo: null, retreat: false, input: { x: 0, z: 0 }, inputAt: 0,
        dash: null, chargeCooldown: 0, echoCooldown: 0, wantedItem: null, surgeCd: 0, phaseCount: 0, streak: { count: 0, last: -999 },
        rend: null, volleyCount: 0, stingCd: 0, chasing: false, flight: 0
      });
      hero.b = {
        as: 0, asM: 0, ms: 0, msM: 0, ult: 0, ultAs: 0, ultMs: 0, ultAp: 0, ultHaste: 1, ad: 0, edge: 0, edgeRank: 0, charge: 0,
        momentum: 0, echo: 0, echoX: 0, echoZ: 0, blink: 0, surge: 0, rush: 0, dragon: 0, buzz: 0
      };
      hero.pad = { t: 0, hp: 0, mp: 0 };
      hero.st.upgrade(entry.human && champion !== "lyra" ? 2 : 0);
      if (isClient) hero.st = createStatsView(hero.st.snapshot());
      createHeroVisuals(hero); heroes.push(hero);
    });
    player = heroes[you];
    const playerKit = CHAMPIONS[player.champion];
    let camX = player.x, camZ = player.z, trackedX = player.x, trackedZ = player.z, trackedDead = false;

    const recastTime = hero => (hero.champion === "lyra" ? hero.b.echo : hero.champion === "kaelen" ? hero.b.charge : 0);
    const attackSpeedOf = hero => hero.st.as * (1 + (hero.b.as > 0 ? hero.b.asM : 0) + (hero.b.ult > 0 ? hero.b.ultAs : 0));
    const moveSpeedOf = hero => {
      const multiplier = 1 + (hero.b.ms > 0 ? hero.b.msM * hero.b.ms / 3 : 0) + (hero.b.ult > 0 ? hero.b.ultMs : 0)
        + (hero.b.blink > 0 ? ECHO_SPEED : 0) + hero.b.momentum * MOMENTUM_SPEED + (hero.b.surge > 0 ? SURGE_SPEED : 0);
      const pursuit = hero.chasing && hasPassive(hero, "Relentless Pursuit") ? PURSUIT_SPEED : 0;
      return (hero.st.ms * multiplier + (hero.b.rush > 0 ? RUSH_SPEED : 0) + pursuit) * slowFactor(hero);
    };
    const apOf = hero => (hero.st.ap + hero.b.momentum * MOMENTUM_AP + (hero.b.dragon > 0 ? DRAGON_AP : 0) + (hero.b.buzz > 0 ? BUZZ_AP : 0)) * (1 + (hero.b.ult > 0 ? hero.b.ultAp : 0));

    function boltImpact(bolt, target) {
      const hero = bolt.src;
      hurt(target, bolt.dmg, hero, false, true);
      applyStun(target, STUN_TIME);
      if (!hero.dead) {
        hero.b.as = 5; hero.b.asM = .4 + .15 * (bolt.rank - 1);
        emit("ring", hero.x, hero.z, 3.5, 0xa78bfa, .5);
      }
      emit("burst", target.x, 1.6, target.z, 0xc084fc, 16, 9); emit("ring", target.x, target.z, 3, 0xc084fc, .4);
      emit("sound", 360, .25, "sawtooth", .15, 300);
    }

    const vexarCasts = [
      (hero, rank, tx, tz) => {
        const aim = aimDirection(hero, tx, tz), angle = Math.atan2(aim.x, aim.z);
        const bolt = { id: nextId++, bolt: true, x: hero.x, y: 1.8, z: hero.z, dx: aim.x, dz: aim.z, angle, left: SKILLSHOT_RANGE, speed: BOLT_SPEED, src: hero, color: 0xc084fc, size: .5, rank, dmg: 45 + 30 * rank + hero.st.ad * .7 };
        bolt.mesh = createShotMesh(bolt.color, bolt.size, 2, angle); bolt.mesh.position.set(bolt.x, bolt.y, bolt.z); projectiles.push(bolt);
        hero.facing = angle; emit("swing", hero.id); emit("sound", 260, .25, "sawtooth", .15, 600);
      },
      (hero, rank) => {
        hero.b.ms = 3; hero.b.msM = .35 + .06 * (rank - 1);
        emit("ring", hero.x, hero.z, 3, 0x38bdf8, .4); emit("sound", 500, .25, "triangle", .15, 600);
      },
      (hero, rank, tx, tz) => {
        const aim = aimDirection(hero, tx, tz);
        const orb = { id: nextId++, orb: true, x: hero.x, y: 1.7, z: hero.z, dx: aim.x, dz: aim.z, left: Math.min(aim.length, RIFT_RANGE), src: hero, color: 0xe879f9, size: .7, speed: 30, rank };
        orb.mesh = createShotMesh(orb.color, orb.size); orb.mesh.position.set(orb.x, orb.y, orb.z); projectiles.push(orb);
        faceToward(hero, tx, tz); emit("swing", hero.id); emit("sound", 180, .3, "square", .15, 300);
      },
      (hero, rank) => {
        hero.b.ult = 7; hero.b.ultAs = [0, .5, .8, 1.2][rank]; hero.b.ultMs = [0, .4, .5, .6][rank]; hero.b.ultAp = 0; hero.b.ultHaste = 1;
        emit("ring", hero.x, hero.z, 7, 0xdc2626, .8); emit("shake", .6); emit("sound", 110, .8, "sawtooth", .25, 300);
      }
    ];

    const kaelenCasts = [
      (hero, rank, tx, tz) => {
        const aim = aimDirection(hero, tx, tz), heading = Math.atan2(aim.x, aim.z), hits = new Set();
        const damage = 40 + 22 * rank + hero.st.ad * .6;
        for (const offset of KNIFE_SPREAD) {
          const angle = heading + offset;
          const knife = { id: nextId++, knife: true, x: hero.x, y: 1.7, z: hero.z, dx: Math.sin(angle), dz: Math.cos(angle), angle, left: VOLLEY_RANGE, speed: 40, src: hero, color: 0xf43f5e, size: .25, dmg: damage, hits };
          knife.mesh = createShotMesh(knife.color, knife.size, 1, angle); knife.mesh.position.set(knife.x, knife.y, knife.z); projectiles.push(knife);
        }
        hero.facing = heading; emit("swing", hero.id); emit("sound", 820, .18, "sawtooth", .12, -500);
      },
      (hero, rank) => {
        hero.b.edge = EDGE_TIME; hero.b.edgeRank = rank;
        emit("ring", hero.x, hero.z, 3.2, 0xff1744, .45); emit("sound", 220, .3, "square", .14, 420);
      },
      (hero, rank, tx, tz, { cooldown, recast }) => {
        const aim = aimDirection(hero, tx, tz);
        hero.b.charge = 0; hero.recall = 0; hero.target = null; hero.moveTo = null;
        hero.facing = Math.atan2(aim.x, aim.z);
        hero.dash = { dx: aim.x, dz: aim.z, left: DASH_DISTANCE, hits: new Set(), damage: 45 + 22 * rank + KAELEN_LUNGE_AP * apOf(hero), canReset: !recast, cooldown };
        emit("dash", hero.id); emit("streak", hero.x, hero.z, hero.x + aim.x * DASH_DISTANCE, hero.z + aim.z * DASH_DISTANCE, 0xff1744);
        emit("sound", 420, .22, "sawtooth", .15, 520);
      },
      (hero, rank) => {
        const damage = 80 + 90 * rank + hero.st.ad * .9;
        let struck = 0;
        for (const enemy of units) {
          if (!hostile(hero, enemy) || !open(enemy) || dist(hero, enemy) - enemy.r > TEMPEST_RADIUS) continue;
          if (!isStructure(enemy)) struck++;
          hurt(enemy, damage, hero, false, true);
        }
        hero.st.heal(struck * TEMPEST_HEAL[rank]);
        emit("spin", hero.id); emit("tempest", hero.x, hero.z, TEMPEST_RADIUS); emit("shake", .9);
        emit("sound", 130, .7, "sawtooth", .25, 380);
      }
    ];

    const lyraCasts = [
      (hero, rank, tx, tz) => {
        const aim = aimDirection(hero, tx, tz), angle = Math.atan2(aim.x, aim.z);
        const lance = { id: nextId++, lance: true, x: hero.x, y: 1.8, z: hero.z, dx: aim.x, dz: aim.z, angle, left: SKILLSHOT_RANGE, speed: LANCE_SPEED, src: hero, color: 0x67e8f9, size: .45, dmg: 38 + 20 * rank + LANCE_AP_RATIO * apOf(hero), hits: new Set() };
        lance.mesh = createShotMesh(lance.color, lance.size, 3, angle); lance.mesh.position.set(lance.x, lance.y, lance.z); projectiles.push(lance);
        hero.facing = angle; emit("swing", hero.id); emit("sound", 620, .25, "sine", .15, 500);
      },
      (hero, rank) => {
        zones.push({ id: nextId++, kind: 1, x: hero.x, z: hero.z, r: SNARE_RADIUS, t: SNARE_DELAY, tick: 0, src: hero, rank, ...createSnareMesh(hero.x, hero.z, SNARE_RADIUS) });
        emit("sound", 260, .35, "sine", .16, 500);
      },
      (hero, rank, tx, tz, { cooldown, recast }) => {
        if (recast) {
          emit("burst", hero.x, 1.5, hero.z, 0xa78bfa, 24, 10);
          hero.x = hero.b.echoX; hero.z = hero.b.echoZ; hero.recall = 0;
          landOutsideWalls(hero);
          hero.b.echo = 0; hero.b.blink = ECHO_SPEED_TIME;
          emit("burst", hero.x, 1.5, hero.z, 0x7c3aed, 30, 12); emit("ring", hero.x, hero.z, 5, 0xa78bfa, .5);
          emit("shake", .3); emit("sound", 480, .3, "triangle", .16, 500);
          return;
        }
        hero.b.echo = ECHO_TIME; hero.b.echoX = hero.x; hero.b.echoZ = hero.z; hero.echoCooldown = cooldown; hero.st.setCd(2, 0);
        emit("ring", hero.x, hero.z, 3, 0x7c3aed, .5); emit("burst", hero.x, 1.5, hero.z, 0x7c3aed, 16, 8); emit("sound", 300, .3, "sine", .15, -120);
      },
      // Astral Overdrive: faster 1/2/3 cooldowns, bonus AP, move speed and spell vamp for 7s.
      (hero, rank) => {
        const stats = hero.st;
        hero.b.ult = OVERDRIVE_TIME; hero.b.ultAs = 0; hero.b.ultMs = OVERDRIVE_MOVE;
        hero.b.ultAp = OVERDRIVE_AP[rank]; hero.b.ultHaste = OVERDRIVE_HASTE[rank];
        for (const slot of [0, 1]) stats.setCd(slot, stats.cd(slot) * (1 - OVERDRIVE_REFUND));
        emit("nova", hero.x, hero.z, NOVA_RADIUS); emit("ring", hero.x, hero.z, 6, 0x22d3ee, .7);
        emit("shake", .6); emit("sound", 150, .7, "sawtooth", .22, 450);
      }
    ];
    const castTable = { vexar: vexarCasts, kaelen: kaelenCasts, lyra: lyraCasts };

    function cast(hero, slot, tx, tz) {
      if (over || hero.dead || hero.stun > 0 || (!hero.isBot && locked)) return;
      const stats = hero.st, rank = stats.rank(slot), ability = CHAMPIONS[hero.champion].abilities[slot];
      const recast = slot === 2 && recastTime(hero) > 0;
      if (!rank || (!recast && (stats.cd(slot) > 0 || !stats.useMana(ability.cost)))) return;
      const cooldown = ability.cooldown - (slot < 3 ? rank : rank * 8);
      stats.setCd(slot, cooldown);
      hero.reveal = REVEAL_TIME;
      castTable[hero.champion][slot](hero, rank, tx, tz, { cooldown, recast });
      // Arcane Buzz: every cast trims the other basic abilities' cooldowns and grants bonus AP.
      if (hasPassive(hero, "Arcane Buzz")) {
        for (let other = 0; other < 3; other++) if (other !== slot) stats.setCd(other, Math.max(0, stats.cd(other) - BUZZ_TRIM));
        hero.b.buzz = BUZZ_TIME; emit("ring", hero.x, hero.z, 2.8, 0x38bdf8, .35);
      }
    }

    function dashStep(hero, dt) {
      const dash = hero.dash, travel = Math.min(dash.left, DASH_SPEED * dt), fromX = hero.x, fromZ = hero.z;
      hero.x += dash.dx * travel; hero.z += dash.dz * travel; clampArena(hero); dash.left -= travel;
      for (const enemy of units) {
        if (!hostile(hero, enemy) || !open(enemy) || dash.hits.has(enemy)) continue;
        if (segmentDistance(enemy, fromX, fromZ, hero.x, hero.z) > enemy.r + DASH_WIDTH) continue;
        dash.hits.add(enemy);
        emit("slash", fromX, fromZ, enemy.x, enemy.z, 0xff1744);
        hurt(enemy, dash.damage, hero, false, true, true);
        if (dash.canReset && !isStructure(enemy)) {
          dash.canReset = false; hero.b.charge = DASH_CHARGE_TIME; hero.chargeCooldown = dash.cooldown; hero.st.setCd(2, 0);
        }
      }
      if (dash.left <= .001) { hero.dash = null; landOutsideWalls(hero, dash.dx, dash.dz); }
    }

    function createZoneMesh(x, z, radius) {
      const group = pivot(scene, x, 0, z);
      const disc = part(group, geo("Circle", radius, 6), sharedBasic(0xc026d3, .3), 0, .24, 0, false); disc.rotation.x = -Math.PI / 2;
      const key = "vortex" + radius;
      if (!geometryCache[key]) {
        const positions = [];
        for (let i = 0; i < 160; i++) {
          const f = (i + 1) / 160, angle = (i % 4) * Math.PI / 2 + f * 7;
          positions.push(Math.cos(angle) * radius * f, .3 + (1 - f) * 3.6 + Math.random() * .4, Math.sin(angle) * radius * f);
        }
        geometryCache[key] = new THREE.BufferGeometry();
        geometryCache[key].setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      }
      geometryCache.vortexMaterials = geometryCache.vortexMaterials || [0xf0abfc, 0x818cf8].map(color =>
        new THREE.PointsMaterial({ color, size: .5, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }));
      const layers = geometryCache.vortexMaterials.map((material, i) => {
        const points = new THREE.Points(geometryCache[key], material); points.rotation.y = i * Math.PI / 4;
        points.scale.setScalar(1 - i * .25); group.add(points); return points;
      });
      return { mesh: group, disc, layers };
    }

    function createSnareMesh(x, z, radius) {
      const group = pivot(scene, x, 0, z);
      const disc = part(group, geo("Circle", radius, 48), sharedBasic(0x7c3aed, .2, true), 0, .24, 0, false); disc.rotation.x = -Math.PI / 2;
      flatRing(group, radius - .3, radius, sharedBasic(0xc4b5fd, .95, true), .27, 64);
      const spin = pivot(group, 0, .3, 0);
      flatRing(spin, radius * .62, radius * .62 + .18, sharedBasic(0x67e8f9, .8, true), 0, 48);
      for (let k = 0; k < 6; k++) {
        const angle = k * Math.PI / 3;
        part(spin, geo("Box", .2, .05, radius * .5), sharedBasic(0xe9d5ff, .85, true), Math.sin(angle) * radius * .33, 0, Math.cos(angle) * radius * .33, false).rotation.y = angle;
      }
      return { mesh: group, disc, layers: [], spin };
    }

    function detonate(orb) {
      zones.push({ id: nextId++, kind: 0, x: orb.x, z: orb.z, r: RIFT_RADIUS, t: 2, tick: 0, src: orb.src, rank: orb.rank, ...createZoneMesh(orb.x, orb.z, RIFT_RADIUS) });
      emit("ring", orb.x, orb.z, RIFT_RADIUS, 0xe879f9, .4); emit("burst", orb.x, 1, orb.z, 0xe879f9, 18, 9); emit("sound", 120, .4, "sawtooth", .2, -60);
    }

    function snareBurst(zone) {
      const hero = zone.src, damage = 48 + 28 * zone.rank + SNARE_AP_RATIO * apOf(hero);
      for (const enemy of units) {
        if (!hostile(hero, enemy) || !open(enemy) || Math.hypot(enemy.x - zone.x, enemy.z - zone.z) > zone.r + enemy.r * .5) continue;
        hurt(enemy, damage, hero, false, true);
        applyStun(enemy, STUN_TIME);
      }
      emit("ring", zone.x, zone.z, zone.r, 0xc4b5fd, .5); emit("burst", zone.x, 1.2, zone.z, 0x8b5cf6, 26, 12);
      emit("shake", .5); emit("sound", 190, .4, "sawtooth", .2, -80);
    }

    function gainMomentum(hero) {
      if (hero.dead) return;
      hero.b.momentum = Math.min(MOMENTUM_MAX, hero.b.momentum + 1);
      emit("momentum", hero.id, hero.x, hero.z, hero.b.momentum);
      emit("ring", hero.x, hero.z, 2.4, 0xc4b5fd, .4);
    }

    const applyLifesteal = (hero, dealt) => { if (!hero.dead && hero.st.lifesteal > 0) hero.st.heal(dealt * hero.st.lifesteal); };

    function fireHero(hero, target) {
      const stats = hero.st, empowered = hero.b.edge > 0;
      const crit = empowered || Math.random() < stats.crit;
      let damage = stats.ad * (hero.b.ad > 0 ? 1.15 : 1) * (hero.b.dragon > 0 ? DRAGON_DAMAGE : 1);
      hero.reveal = REVEAL_TIME;
      if (empowered) {
        const rank = hero.b.edgeRank;
        damage = damage * (1.85 + .12 * (rank - 1)) + 15 + 12 * rank; hero.b.edge = 0;
      } else if (crit) damage *= hasPassive(hero, "Overlord") ? OVERLORD_CRIT : CRIT_MULTIPLIER;
      if (hasPassive(hero, "Heavy Impact")) damage += HEAVY_IMPACT_DAMAGE;
      // Rending Blow: bonus damage from the target's missing health.
      if (hasPassive(hero, "Rending Blow")) damage += Math.min(REND_CAP, Math.max(0, maxOf(target) - hpOf(target)) * REND_RATIO);
      // Stick & Rend: consecutive hits on the same target stack bonus damage.
      if (hasPassive(hero, "Stick & Rend")) {
        hero.rend = hero.rend && hero.rend.id === target.id ? { id: target.id, count: Math.min(STICK_REND_MAX, hero.rend.count + 1) } : { id: target.id, count: 1 };
        damage += STICK_REND_DAMAGE * hero.rend.count;
      }
      hero.cd = 1 / attackSpeedOf(hero); faceToward(hero, target.x, target.z); emit("swing", hero.id);
      const phaseBolt = () => {
        if (!hasPassive(hero, "Phase Bolt") || ++hero.phaseCount % 3) return;
        shoot(hero, target, stats.ad * PHASE_BOLT_RATIO, 0x22d3ee, false, 46);
        emit("sound", 900, .06, "triangle", .08, -300);
      };
      // Tempest Volley: every 4th basic attack fires homing bolts at the target and up to two nearby enemies.
      const tempestVolley = () => {
        if (!hasPassive(hero, "Tempest Volley") || ++hero.volleyCount % TEMPEST_VOLLEY_EVERY) return;
        const extra = units.filter(other => other !== target && hostile(hero, other) && open(other) && seenBy(hero.team, other) && dist(hero, other) - other.r <= hero.range + 3).slice(0, 2);
        [target, ...extra].forEach(victim => shoot(hero, victim, stats.ad * TEMPEST_VOLLEY_RATIO, 0xfb923c, false, 44));
        emit("ring", hero.x, hero.z, 2.6, 0xfb923c, .3); emit("sound", 760, .1, "triangle", .1, -200);
      };
      if (hero.melee) {
        if (empowered) {
          emit("cleave", hero.id); emit("arc", hero.x, hero.z, hero.facing, 5.2, 0xff1744, .4, .18);
          emit("burst", target.x, 1.6, target.z, 0xff1744, 18, 10); emit("shake", .4); emit("sound", 150, .35, "sawtooth", .22, -90);
        } else {
          emit("arc", hero.x, hero.z, hero.facing, 3.9, crit ? 0xfbbf24 : 0xf43f5e, .22);
          emit("sound", crit ? 430 : 260, .08, "sawtooth", .09, -140);
        }
        applyLifesteal(hero, hurt(target, damage, hero, crit)); stats.gainMana(AUTO_MANA);
        phaseBolt(); tempestVolley();
        return;
      }
      const shotColor = hero.champion === "lyra" ? 0x67e8f9 : hero.b.as > 0 ? 0xe879f9 : 0xa78bfa;
      const main = shoot(hero, target, damage, shotColor, crit);
      main.refund = AUTO_MANA; main.basic = true;
      if (hero.b.as > 0) shoot(hero, target, damage * .3, 0xf0abfc, false, 40).basic = true;
      emit("sound", crit ? 700 : 520, .06, "square", .08, -200);
      phaseBolt(); tempestVolley();
    }
    function botCast(hero, foe, distance) {
      const stats = hero.st, isHero = foe.kind === "hero", gap = distance - foe.r;
      if (hero.champion === "vexar") {
        if (isHero) { cast(hero, 2, foe.x, foe.z); if (stats.hp < stats.maxHp * .7) cast(hero, 3); }
        if ((isHero || stats.mana > stats.maxMana * .5) && gap < SKILLSHOT_RANGE - 3) cast(hero, 0, foe.x, foe.z);
        if (distance > 8) cast(hero, 1);
        return;
      }
      if (hero.champion === "lyra") {
        // Astral Overdrive: pop it when fighting a hero with abilities on cooldown so the faster recharge matters.
        if (isHero && hero.b.ult <= 0 && gap < 12 && (stats.cd(0) > 1 || stats.cd(1) > 1)) cast(hero, 3);
        if (hero.b.echo > 0 && stats.hp < stats.maxHp * .4) cast(hero, 2);
        else if (hero.b.echo <= 0 && isHero && stats.hp < stats.maxHp * .75 && gap < 9) cast(hero, 2);
        if ((isHero || stats.mana > stats.maxMana * .6) && gap < SKILLSHOT_RANGE - 3) cast(hero, 0, foe.x, foe.z);
        if (gap < SNARE_RADIUS - 1 && (isHero || stats.mana > stats.maxMana * .7)) cast(hero, 1);
        return;
      }
      if (isHero || stats.mana > stats.maxMana * .6) cast(hero, 0, foe.x, foe.z);
      if (gap < 6) cast(hero, 1);
      if (isHero && gap > 4) cast(hero, 2, foe.x, foe.z);
      if (isHero && gap < 6 && stats.hp < stats.maxHp * .8) cast(hero, 3);
    }

    function botThink(hero, dt) {
      const stats = hero.st, side = sideOf(hero.team), home = pads[hero.team];
      for (let i = 0; i < 4; i++) if (stats.rank(i) < (i < 3 ? 6 : 3)) stats.upgrade(i);
      if (!hero.wantedItem) hero.wantedItem = ITEM_IDS[Math.random() * ITEM_IDS.length | 0];
      // Legendaries are unique, so a bot never keeps chasing one it already owns.
      if (ITEMS[hero.wantedItem] && ITEMS[hero.wantedItem].tier >= 2 && stats.items.includes(hero.wantedItem)) hero.wantedItem = null;
      else if (!ITEMS[hero.wantedItem]) hero.wantedItem = null;
      else if (stats.buy(hero.wantedItem)) hero.wantedItem = null;
      if (stats.hp < stats.maxHp * .35) hero.retreat = true;
      if (hero.retreat) {
        if (hero.champion === "lyra" && hero.b.echo > 0) cast(hero, 2);
        if (dist(hero, home) > 5) moveToward(hero, home.x, home.z, moveSpeedOf(hero), dt);
        if (stats.hp >= stats.maxHp * .9) hero.retreat = false;
        return;
      }
      const foe = nearest(hero, 13, e => e.kind === "hero" && reachable(hero, e))
        || nearest(hero, 13, e => (e.kind === "minion" || e.kind === "tower" || e.kind === "core") && open(e) && reachable(hero, e));
      if (foe) {
        const d = dist(hero, foe);
        if (d - foe.r > hero.range - (hero.melee ? .4 : 1)) { hero.chasing = foe.kind === "hero"; moveToward(hero, foe.x, foe.z, moveSpeedOf(hero), dt); }
        else {
          faceToward(hero, foe.x, foe.z);
          if (hero.cd <= 0) fireHero(hero, foe);
        }
        botCast(hero, foe, d);
        return;
      }
      const direction = -side;
      if (hero.x * direction >= MINION_START - 2) {
        const goal = nextStructure(1 - hero.team, hero) || cores[1 - hero.team];
        moveToward(hero, goal.x, goal.z, moveSpeedOf(hero), dt);
      } else {
        const x = clamp(hero.x + direction * 14, -MINION_START, MINION_START);
        moveToward(hero, x, hero.lane * laneZ(x), moveSpeedOf(hero), dt);
      }
    }

    function fountain(hero, dt) {
      const stats = hero.st, hpBefore = stats.hp, manaBefore = stats.mana, pad = hero.pad;
      stats.refill(FOUNTAIN_RATE * dt);
      const gainedHp = stats.hp - hpBefore, gainedMana = stats.mana - manaBefore;
      if (gainedHp <= 0 && gainedMana <= 0) { pad.t = 0; pad.hp = 0; pad.mp = 0; return; }
      pad.hp += gainedHp; pad.mp += gainedMana; pad.t += dt;
      if (pad.t >= .5) {
        if (!hero.isBot) emit("fountain", hero.id, hero.x, hero.z, pad.hp, pad.mp);
        pad.t = 0; pad.hp = 0; pad.mp = 0;
      }
    }

    function controlHero(hero, dt) {
      if (hero.target && !seenBy(hero.team, hero.target)) hero.target = null;
      let { x: vx, z: vz } = hero.input;
      if (vx || vz) {
        const length = Math.hypot(vx, vz); vx /= length; vz /= length;
        hero.target = null; hero.moveTo = null; hero.recall = 0;
        moveToward(hero, hero.x + vx, hero.z + vz, moveSpeedOf(hero), dt);
      } else if (hero.recall > 0) {
        hero.recall -= dt;
        if (hero.recall <= 0) {
          hero.recall = 0;
          emit("burst", hero.x, 2, hero.z, 0x8b5cf6, 20, 9);
          hero.x = sideOf(hero.team) * FOUNTAIN_X; hero.z = 0;
          emit("ring", hero.x, hero.z, 6, 0x8b5cf6, .6); emit("sound", 400, .4, "triangle", .15, 400);
          emit("recalled", hero.id);
        }
      } else if (hero.target && !hero.target.dead) {
        if (dist(hero, hero.target) - hero.target.r > hero.range) {
          hero.chasing = hero.target.kind === "hero";
          moveToward(hero, hero.target.x, hero.target.z, moveSpeedOf(hero), dt);
        } else {
          faceToward(hero, hero.target.x, hero.target.z);
          if (hero.cd <= 0 && !locked) fireHero(hero, hero.target);
        }
      } else if (hero.moveTo) {
        moveToward(hero, hero.moveTo.x, hero.moveTo.z, moveSpeedOf(hero), dt);
        if (Math.hypot(hero.moveTo.x - hero.x, hero.moveTo.z - hero.z) < .3) hero.moveTo = null;
      }
      hero.targetId = hero.target && !hero.target.dead ? hero.target.id : 0;
    }

    function heroStep(hero, dt) {
      const stats = hero.st;
      if (hero.dead) {
        hero.respawn -= dt;
        if (hero.respawn <= 0) {
          hero.dead = false; stats.restore(); hero.root.visible = true; hero.retreat = false;
          hero.x = sideOf(hero.team) * FOUNTAIN_X; hero.z = 0;
        }
        return;
      }
      stats.tick(dt);
      // Astral Overdrive makes Lyra's abilities 1, 2 and 3 recharge faster on top of the normal tick.
      if (hero.champion === "lyra" && hero.b.ult > 0) {
        for (let slot = 0; slot < 3; slot++) stats.setCd(slot, Math.max(0, stats.cd(slot) - dt * (hero.b.ultHaste - 1)));
      }
      if (hero.b.dragon > 0) { stats.heal(stats.maxHp * .012 * dt); stats.gainMana(stats.maxMana * .02 * dt); }
      for (const key of ["as", "ms", "ult", "ad", "edge", "blink", "surge", "rush", "dragon", "buzz"]) hero.b[key] = Math.max(0, hero.b[key] - dt);
      hero.surgeCd = Math.max(0, hero.surgeCd - dt); hero.stingCd = Math.max(0, hero.stingCd - dt);
      if (hero.b.charge > 0) {
        if (hero.b.charge <= dt) endDashCharge(hero); else hero.b.charge -= dt;
      }
      if (hero.b.echo > 0) {
        hero.b.echo -= dt;
        if (hero.b.echo <= 0) {
          hero.b.echo = 0; stats.setCd(2, hero.echoCooldown);
          emit("burst", hero.b.echoX, 1.5, hero.b.echoZ, 0x7c3aed, 14, 7);
        }
      }
      if (onPad(hero)) fountain(hero, dt);
      if (hero.stun > 0) return;
      hero.chasing = false;
      if (hero.dash) dashStep(hero, dt);
      else if (hero.isBot) botThink(hero, dt);
      else controlHero(hero, dt);
    }

    function handleCommand(hero, command) {
      const slotValid = Number.isInteger(command.slot) && command.slot >= 0 && command.slot < 4;
      const pointValid = Number.isFinite(command.x) && Number.isFinite(command.z);
      if (command.name === "cast" && slotValid && pointValid) cast(hero, command.slot, command.x, command.z);
      if (command.name === "upgrade" && slotValid) hero.st.upgrade(command.slot);
      if (command.name === "buy" && !hero.dead && onPad(hero)) hero.st.buy(command.item);
      if (command.name === "sell" && !hero.dead && onPad(hero)) hero.st.sell(command.item);
      if (hero.dead || over) return;
      if (command.name === "move" && pointValid) {
        hero.moveTo = { x: clamp(command.x, -W, W), z: clamp(command.z, -98, 98) };
        hero.target = null; hero.recall = 0;
      }
      if (command.name === "target") {
        const target = unitById.get(command.id);
        if (target && hostile(hero, target) && open(target) && seenBy(hero.team, target)) { hero.target = target; hero.moveTo = null; hero.recall = 0; }
      }
      if (command.name === "recall" && !onPad(hero) && hero.recall <= 0 && !hero.dash && hero.stun <= 0) {
        hero.recall = RECALL_TIME; hero.target = null; hero.moveTo = null;
        emit("sound", 240, .5, "sine", .12, 300);
      }
    }
    const issue = command => {
      if (!isClient) handleCommand(player, command);
      else safeSend(net.hostConn, { type: "command", ...command });
    };

    const keys = {}, mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), raycaster = new THREE.Raycaster(), groundPoint = new THREE.Vector3(), pointer = new THREE.Vector2();
    const groundAt = () => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set((mouse.x - rect.left) / rect.width * 2 - 1, -((mouse.y - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      raycaster.ray.intersectPlane(plane, groundPoint); return groundPoint;
    };
    const pick = () => {
      const point = groundAt(); let best = null, bestDistance = 1e9;
      for (const unit of units) {
        if (!hostile(player, unit) || unit.fogHidden) continue;
        const d = Math.hypot(unit.x - point.x, unit.z - point.z) - unit.r;
        if (d < 2.5 && d < bestDistance) { bestDistance = d; best = unit; }
      }
      return best;
    };
    const readMovement = () => ({ x: (keys.d ? 1 : 0) - (keys.a ? 1 : 0), z: (keys.s ? 1 : 0) - (keys.w ? 1 : 0) });
    const upgradeSkill = slot => {
      const stats = player.st;
      const allowed = slot < 3 ? stats.sp > 0 && stats.rank(slot) < 6 : stats.up > 0 && stats.rank(3) < 3;
      if (!allowed) return;
      issue({ name: "upgrade", slot }); beep(880, .15, "triangle", .12);
    };
    const isLockedStructure = unit => isStructure(unit) && !open(unit);
    function showInvulnerable(target) {
      floatText(target.x, target.z, "🛡 INVULNERABLE", "#93c5fd", target.h + 2, true);
      ring(target.x, target.z, target.r + 3, 0x93c5fd, .5); beep(220, .18, "triangle", .12, -60);
    }

    let aiming = null, spaceTargetId = 0;
    const castAtCursor = slot => { const point = groundAt(); issue({ name: "cast", slot, x: point.x, z: point.z }); };
    const canAim = slot => {
      const stats = player.st;
      const ready = (slot === 2 && recastTime(player) > 0) || (stats.cd(slot) <= 0 && stats.mana >= playerKit.abilities[slot].cost);
      return !player.dead && !over && player.stun <= 0 && stats.rank(slot) > 0 && ready;
    };
    const lockHovered = () => {
      if (player.dead || over) return;
      const target = pick(), id = target ? target.id : 0;
      if (id && id !== spaceTargetId) {
        if (isLockedStructure(target)) showInvulnerable(target); else issue({ name: "target", id });
      }
      spaceTargetId = id;
    };

    addEventListener("keydown", e => {
      const key = e.key.toLowerCase(); keys[key] = true;
      if (key === "tab") { e.preventDefault(); showScoreboard(); return; }
      if (key === "escape") { aiming = null; closeShop(); }
      const slot = [binds.s1, binds.s2, binds.s3, binds.s4].indexOf(key);
      if (slot >= 0) {
        if (e.ctrlKey) { e.preventDefault(); upgradeSkill(slot); }
        else if (!playerKit.abilities[slot].aim) castAtCursor(slot);
        else if (!e.repeat && canAim(slot)) aiming = { slot, key };
      }
      if (key === " ") { e.preventDefault(); if (!e.repeat) { spaceTargetId = 0; lockHovered(); } }
      if (key === binds.recall && !e.repeat && !player.dead && !over) {
        if (onPad(player)) { if (shopEl.style.display === "block") closeShop(); else openShop(); }
        else { closeShop(); issue({ name: "recall" }); }
      }
      if (key === "y") cfg.lock = !cfg.lock;
    });
    addEventListener("keyup", e => {
      const key = e.key.toLowerCase(); keys[key] = false;
      if (key === "tab") { e.preventDefault(); hideScoreboard(); }
      if (key === " ") spaceTargetId = 0;
      if (aiming && aiming.key === key) { const { slot } = aiming; aiming = null; castAtCursor(slot); }
    });
    addEventListener("blur", () => { Object.keys(keys).forEach(key => { keys[key] = false; }); aiming = null; spaceTargetId = 0; hideScoreboard(); });
    addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });

    const blockContextMenu = e => { e.preventDefault(); e.stopPropagation(); };
    [window, document, renderer.domElement].forEach(node => node.addEventListener("contextmenu", blockContextMenu, { capture: true, passive: false }));
    renderer.domElement.addEventListener("mousedown", e => {
      if (e.button !== 2) return;
      e.preventDefault(); mouse.x = e.clientX; mouse.y = e.clientY;
      if (aiming) { aiming = null; return; }
      const target = pick(), point = groundAt();
      if (target && isLockedStructure(target)) { showInvulnerable(target); return; }
      issue(target ? { name: "target", id: target.id } : { name: "move", x: point.x, z: point.z });
      ring(point.x, point.z, 1.2, target ? 0xef4444 : 0xffffff, .3);
    });

    let zoom = 58, zoomTarget = 58;
    renderer.domElement.addEventListener("wheel", e => {
      e.preventDefault(); zoomTarget = clamp(zoomTarget + Math.sign(e.deltaY) * 4, 35, 85);
    }, { passive: false });

    ui.innerHTML = ""; ui.classList.add("in-game");
    const hud = document.createElement("div"); hud.id = "a-hud"; ui.appendChild(hud);
    const abilityMarkup = playerKit.abilities.map((ability, i) =>
      `<div class=a-slot><button class=plus>+</button><div class=a-ab data-i=${i}><span class=cost>${ability.cost}</span><span class=k></span><span class=pips></span><div class=cd></div><span class=badge></span></div></div>`).join("");
    hud.innerHTML = `<div id=a-top class=p></div><div id=a-announce></div>
      <div id=a-bot><div class=p><div style="font-size:18px;color:#c4b5fd">LV <b id=lv>1</b> <span style="font-size:13px">${playerKit.name}</span></div><div class=a-bar><i id=hpb style="background:#22c55e"></i><span id=hpt></span></div><div class=a-bar><i id=mpb style="background:#3b82f6"></i><span id=mpt></span></div><div class=a-bar style="height:8px"><i id=xpb style="background:#a855f7"></i></div><div id=kda></div><div id=gold style="color:#facc15"></div></div>
      <div id=a-abilities>${abilityMarkup}</div><div id=a-items class=p>${"<div class=a-item></div>".repeat(MAX_ITEMS)}<button id=a-shopbtn>SHOP [${binds.recall.toUpperCase()}]</button></div></div>
      <canvas id=a-mm width=200 height=120></canvas>
      <div id=a-shop class=p><div class=a-shophead><b>SHOP</b><span>fountain only, ${binds.recall.toUpperCase()} or Esc closes</span><button id=a-shopx>×</button></div><div id=a-shopbody></div></div>
      <div id=a-tab></div>
      <div id=a-tip class=p></div>`;
    const barCanvas = document.createElement("canvas");
    barCanvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    hud.insertBefore(barCanvas, hud.firstChild);
    const barCtx = barCanvas.getContext("2d"), barVector = new THREE.Vector3();
    const $h = selector => hud.querySelector(selector);
    const shopEl = $h("#a-shop"), shopBody = $h("#a-shopbody"), minimap = $h("#a-mm"), miniCtx = minimap.getContext("2d"), tooltip = $h("#a-tip"), bannerEl = $h("#a-announce"), scoreEl = $h("#a-tab");
    const abilitySlots = [...hud.querySelectorAll(".a-slot")], itemSlots = [...hud.querySelectorAll(".a-item")];
    let shopCards = [], sellRow = null, sellSignature = "", scoreVisible = false, scoreSignature = "";
    const openShop = () => { if (!player.dead && onPad(player)) shopEl.style.display = "block"; };
    const closeShop = () => { shopEl.style.display = "none"; };
    $h("#a-shopx").onclick = e => { e.currentTarget.blur(); closeShop(); };
    $h("#a-shopbtn").onclick = e => {
      e.currentTarget.blur();
      if (player.dead || over) return;
      if (onPad(player)) { if (shopEl.style.display === "block") closeShop(); else openShop(); }
      else floatText(player.x, player.z, "Shop only at the fountain", "#fbbf24", 4, true);
    };

    // Hold-Tab scoreboard: Blue and Red teams with portraits, level, K / D / A, CS and all six item slots.
    const showScoreboard = () => { scoreVisible = true; scoreSignature = ""; scoreEl.style.display = "block"; };
    const hideScoreboard = () => { scoreVisible = false; scoreEl.style.display = "none"; };
    const itemTitle = id => {
      const item = ITEMS[id];
      return item ? `${item.name}\n${describeItem(item).join("\n")}`.replace(/"/g, "&quot;") : "";
    };
    const scoreRow = hero => {
      const stats = hero.st, owned = stats.items;
      const slots = Array.from({ length: MAX_ITEMS }, (_, i) => owned[i] && ITEMS[owned[i]]
        ? `<img src="${itemIconUri(owned[i])}" title="${itemTitle(owned[i])}" alt="" draggable="false">`
        : `<span class=a-empty></span>`).join("");
      return `<div class="a-row${hero === player ? " me" : ""}${hero.dead ? " dead" : ""}"><div class=a-sport>${PORTRAITS[hero.champion]}</div><div><b>${CHAMPIONS[hero.champion].name}</b>${hero === player ? " (you)" : ""}</div><div>Lv ${stats.level}</div><div>${hero.kills} / ${hero.deaths} / ${hero.assists}</div><div>${hero.cs} CS</div><div class=a-sitems>${slots}</div></div>`;
    };
    function updateScoreboard() {
      const signature = heroes.map(hero => `${hero.champion},${hero.st.level},${hero.kills},${hero.deaths},${hero.assists},${hero.cs},${hero.dead ? 1 : 0},${hero.st.items.join("+")}`).join("|");
      if (signature === scoreSignature) return;
      scoreSignature = signature;
      const header = `<div class="a-row head"><span></span><span>HERO</span><span>LV</span><span>K / D / A</span><span>CS</span><span>ITEMS</span></div>`;
      const column = (team, title, cls) => `<div class="a-team ${cls}"><h3>${title}</h3>${header}${heroes.filter(hero => hero.team === team).map(scoreRow).join("")}</div>`;
      scoreEl.innerHTML = `<div class=a-tabcols>${column(0, "BLUE TEAM", "blue")}${column(1, "RED TEAM", "red")}</div>`;
    }

    const attachTooltip = (element, content) => {
      element.addEventListener("mouseenter", () => {
        const rect = element.getBoundingClientRect();
        tooltip.textContent = content(); tooltip.style.display = "block";
        const half = tooltip.offsetWidth / 2;
        tooltip.style.left = clamp(rect.left + rect.width / 2, half + 6, Math.max(half + 6, innerWidth - half - 6)) + "px";
        tooltip.style.bottom = innerHeight - rect.top + 32 + "px";
      });
      element.addEventListener("mouseleave", () => { tooltip.style.display = "none"; });
    };
    abilitySlots.forEach((slotEl, i) => {
      slotEl.querySelector(".plus").onclick = e => { e.currentTarget.blur(); upgradeSkill(i); };
      const ability = playerKit.abilities[i];
      attachTooltip(slotEl.querySelector(".a-ab"), () => `${ability.name}\n${ability.desc}`);
    });
    itemSlots.forEach((slotEl, i) => attachTooltip(slotEl, () => {
      const item = ITEMS[player.st.items[i]];
      return item ? `${item.name}\n${describeItem(item).join("\n")}` : "Empty item slot";
    }));

    // Each shop card: the item button, plus (Tier 2 only) component ownership and a Quick Buy button.
    const shopCardMarkup = id => {
      const item = ITEMS[id];
      const passive = item.passive ? `<span class=a-passive>${esc(item.passive)}: ${esc(item.passiveText)}</span>` : "";
      const extras = item.buildsFrom.length ? `<div class=a-comps></div><button class=a-qbtn data-q="${id}"></button>` : "";
      return `<div class=a-shopcard data-card="${id}"><button data-b="${id}"><img src="${itemIconUri(id)}" alt="" draggable="false"><span><b style="color:${item.color}">${esc(item.name)}</b><em>${item.price}g</em>${describeStats(item).join("<br>")}${passive}</span></button>${extras}</div>`;
    };
    // Your items (sell row) first, then Tier 1 components, then the Tier 2 legendaries that are crafted from them.
    function rebuildShop() {
      const sellMarkup = `<div class=a-tier>YOUR ITEMS · CLICK TO SELL FOR ${Math.round(SELL_RATIO * 100)}% GOLD (FOUNTAIN ONLY)</div><div id=a-sellrow class=a-sellrow></div>`;
      shopBody.innerHTML = sellMarkup + [[1, "TIER 1 · COMPONENTS"], [2, "TIER 2 · LEGENDARY ITEMS (ONE COPY EACH)"]].map(([tier, title]) => {
        const ids = ITEM_IDS.filter(id => ITEMS[id].tier === tier);
        return ids.length ? `<div class=a-tier>${title}</div><div class=a-shopgrid>${ids.map(shopCardMarkup).join("")}</div>` : "";
      }).join("");
      sellRow = shopEl.querySelector("#a-sellrow"); sellSignature = "";
      shopCards = [...shopEl.querySelectorAll(".a-shopcard")];
      shopCards.forEach(card => {
        const button = card.querySelector("button[data-b]");
        button.onclick = () => {
          button.blur();
          const id = button.dataset.b, stats = player.st, plan = craftPlan(stats.items, id);
          const owned = ITEMS[id].tier >= 2 && stats.items.includes(id);
          if (!owned && stats.gold >= plan.cost && stats.items.length - plan.used.length < MAX_ITEMS && onPad(player) && !player.dead) beep(700, .1, "triangle");
          issue({ name: "buy", item: id });
        };
        const quick = card.querySelector("button[data-q]");
        if (quick) quick.onclick = () => {
          quick.blur();
          const stats = player.st, step = quickStep(stats.items, stats.gold, quick.dataset.q);
          if (step.action === "buy" && onPad(player) && !player.dead) {
            beep(700, .1, "triangle");
            issue({ name: "buy", item: step.item });
          }
        };
      });
      sellRow.onclick = e => {
        const button = e.target.closest("button[data-s]");
        if (!button || player.dead || !onPad(player)) return;
        beep(420, .12, "triangle", .1, -120);
        issue({ name: "sell", item: button.dataset.s });
      };
    }
    rebuildShop();
    hud.addEventListener("mousedown", e => { if (e.button === 2) aiming = null; });

    const bottomBar = $h("#a-bot");
    const fitHud = () => {
      const room = innerWidth - 2 * (200 * cfg.mini + 20);
      bottomBar.style.transform = `translateX(-50%) scale(${clamp(room / (bottomBar.offsetWidth || 1), .65, 1)})`;
    };
    fitHud(); addEventListener("resize", fitHud);

    function drawBars() {
      const rect = renderer.domElement.getBoundingClientRect(), w = rect.width, h = rect.height, dpr = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(w * dpr), pixelHeight = Math.round(h * dpr);
      if (barCanvas.width !== pixelWidth || barCanvas.height !== pixelHeight) { barCanvas.width = pixelWidth; barCanvas.height = pixelHeight; }
      Object.assign(barCanvas.style, { left: rect.left + "px", top: rect.top + "px", width: w + "px", height: h + "px" });
      barCtx.setTransform(dpr, 0, 0, dpr, 0, 0); barCtx.clearRect(0, 0, w, h);
      camera.updateMatrixWorld();
      const scale = clamp(h / 900, .75, 1.3), widths = { minion: 44, camp: 58, hero: 86, tower: 92, core: 130 };
      barCtx.textAlign = "center"; barCtx.textBaseline = "middle"; barCtx.font = `bold ${Math.round(11 * scale)}px system-ui,sans-serif`;
      for (const unit of units) {
        if (unit.dead || !unit.root.visible) continue;
        const max = maxOf(unit), hp = clamp(hpOf(unit), 0, max);
        if (!(max > 0) || !(hp > 0)) continue;
        barVector.set(unit.x, unit.h + .8 + (unit.flight || 0) * FLIGHT_HEIGHT, unit.z).project(camera);
        if (barVector.z >= 1 || barVector.z < -1 || Math.abs(barVector.x) > 1.15 || Math.abs(barVector.y) > 1.15) continue;
        const barWidth = (unit.variant === "dragon" ? 160 : widths[unit.kind] || 44) * scale, barHeight = (unit.kind === "hero" ? 9 : 6) * scale;
        const x = (barVector.x * .5 + .5) * w - barWidth / 2, y = (-barVector.y * .5 + .5) * h;
        const fill = unit === player ? "#22d3ee" : unit.team === player.team ? "#22c55e" : unit.team === 2 ? "#facc15" : "#dc143c";
        const fortified = unit.kind === "tower" && time < EARLY_TOWER_TIME;
        barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, y - 1.5, barWidth + 3, barHeight + 3);
        barCtx.fillStyle = "#1c1d27"; barCtx.fillRect(x, y, barWidth, barHeight);
        barCtx.fillStyle = fill; barCtx.fillRect(x, y, barWidth * hp / max, barHeight);
        barCtx.fillStyle = "rgba(255,255,255,.2)"; barCtx.fillRect(x, y, barWidth * hp / max, barHeight * .35);
        if (barWidth / (max / SEGMENT_HP) >= 3) {
          barCtx.fillStyle = "rgba(0,0,0,.8)";
          for (let v = SEGMENT_HP; v < max; v += SEGMENT_HP) barCtx.fillRect(x + barWidth * v / max - .5, y, 1, barHeight);
        }
        if (fortified) {
          barCtx.lineWidth = 2; barCtx.strokeStyle = "#93c5fd";
          barCtx.strokeRect(x - 1.5, y - 1.5, barWidth + 3, barHeight + 3);
        }

        let topY = y - 6 * scale;
        if (unit.markTime > 0) {
          const d = 6 * scale, cx = x + barWidth / 2, cy = topY - d;
          barCtx.beginPath();
          barCtx.moveTo(cx, cy - d); barCtx.lineTo(cx + d, cy); barCtx.lineTo(cx, cy + d); barCtx.lineTo(cx - d, cy);
          barCtx.closePath(); barCtx.fillStyle = "#f43f5e"; barCtx.fill();
          barCtx.lineWidth = 1.5; barCtx.strokeStyle = "#ffe4e6"; barCtx.stroke();
          topY = cy - d - 5 * scale;
        }
        if (unit.stun > 0) {
          const sw = barWidth * .75, sh = 4 * scale, sx = x + (barWidth - sw) / 2, sy = topY - sh;
          barCtx.fillStyle = "#05060a"; barCtx.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
          barCtx.fillStyle = "#fde047"; barCtx.fillRect(sx, sy, sw * clamp(unit.stun / STUN_TIME, 0, 1), sh);
          barCtx.fillStyle = "#fef08a"; barCtx.fillText("STUNNED", x + barWidth / 2, sy - 7 * scale);
          topY = sy - 14 * scale;
        }
        if (unit === player && unit.stealth) {
          barCtx.fillStyle = "#c4b5fd"; barCtx.fillText("STEALTHED", x + barWidth / 2, topY - 4 * scale);
          topY -= 14 * scale;
        }
        if (fortified) {
          barCtx.fillStyle = "#93c5fd";
          barCtx.fillText(`🛡 FORTIFIED -60% · ${clock(EARLY_TOWER_TIME - time)}`, x + barWidth / 2, topY - 4 * scale);
          topY -= 14 * scale;
        }

        if (unit.kind !== "hero") continue;
        const manaHeight = 4 * scale, manaY = y + barHeight + 3, mana = clamp(unit.st.mana / unit.st.maxMana, 0, 1);
        barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, manaY - 1.5, barWidth + 3, manaHeight + 3);
        barCtx.fillStyle = "#1c1d27"; barCtx.fillRect(x, manaY, barWidth, manaHeight);
        barCtx.fillStyle = "#3b82f6"; barCtx.fillRect(x, manaY, barWidth * mana, manaHeight);
        const radius = 9 * scale, badgeX = x - radius - 4 * scale, badgeY = y + (barHeight + 3 + manaHeight) / 2;
        barCtx.beginPath(); barCtx.arc(badgeX, badgeY, radius, 0, Math.PI * 2); barCtx.fillStyle = "#0f0f17"; barCtx.fill();
        barCtx.lineWidth = 2; barCtx.strokeStyle = fill; barCtx.stroke();
        barCtx.fillStyle = "#fff"; barCtx.fillText(String(unit.st.level), badgeX, badgeY + .5);
        if (unit.recall > 0) {
          const recallY = topY - 8 * scale, progress = clamp(1 - unit.recall / RECALL_TIME, 0, 1);
          barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, recallY - 1.5, barWidth + 3, 8 * scale + 3);
          barCtx.fillStyle = "#a855f7"; barCtx.fillRect(x, recallY, barWidth * progress, 8 * scale);
          barCtx.fillStyle = "#e9d5ff"; barCtx.fillText(`RECALL ${unit.recall.toFixed(1)}s`, x + barWidth / 2, recallY - 10 * scale);
        }
      }
    }

    const miniFog = document.createElement("canvas"); miniFog.width = 200; miniFog.height = 120;
    const miniFogCtx = miniFog.getContext("2d");
    function drawMinimap() {
      minimap.style.transform = `scale(${cfg.mini})`;
      const mapX = x => (x + 185) / 370 * 200, mapZ = z => (z + 98) / 196 * 120;
      miniCtx.clearRect(0, 0, 200, 120); miniCtx.beginPath();
      outline.forEach((p, i) => (i ? miniCtx.lineTo(mapX(p[0]), mapZ(p[1])) : miniCtx.moveTo(mapX(p[0]), mapZ(p[1]))));
      miniCtx.closePath(); miniCtx.strokeStyle = "#8b5cf6"; miniCtx.lineWidth = 1; miniCtx.stroke();
      miniCtx.strokeStyle = "#3b3d55"; miniCtx.lineWidth = 3;
      for (const lane of [-1, 1]) {
        miniCtx.beginPath();
        for (let x = -CORE_X; x <= CORE_X; x += 15) miniCtx[x === -CORE_X ? "moveTo" : "lineTo"](mapX(x), mapZ(lane * laneZ(x)));
        miniCtx.stroke();
      }
      miniCtx.strokeStyle = "#f59e0b88"; miniCtx.lineWidth = 1; miniCtx.beginPath(); miniCtx.arc(mapX(0), mapZ(0), 6, 0, 6.29); miniCtx.stroke();

      // Minimap vision cutouts: unseen areas are dimmed, using the same radii as computeVision.
      miniFogCtx.globalCompositeOperation = "source-over"; miniFogCtx.clearRect(0, 0, 200, 120);
      miniFogCtx.fillStyle = "rgba(3,4,10,.68)"; miniFogCtx.fillRect(0, 0, 200, 120);
      miniFogCtx.globalCompositeOperation = "destination-out";
      for (const unit of units) {
        const range = VISION_RANGE[unit.kind];
        if (!range || unit.team !== player.team || unit.dead) continue;
        const radius = range * 200 / 370;
        miniFogCtx.save(); miniFogCtx.translate(mapX(unit.x), mapZ(unit.z)); miniFogCtx.scale(1, (120 / 196) / (200 / 370));
        const gradient = miniFogCtx.createRadialGradient(0, 0, radius * .5, 0, 0, radius);
        gradient.addColorStop(0, "rgba(0,0,0,1)"); gradient.addColorStop(1, "rgba(0,0,0,0)");
        miniFogCtx.fillStyle = gradient; miniFogCtx.beginPath(); miniFogCtx.arc(0, 0, radius, 0, 6.29); miniFogCtx.fill();
        miniFogCtx.restore();
      }
      miniCtx.drawImage(miniFog, 0, 0);

      for (const unit of units) {
        if (unit.dead || unit.fogHidden) continue;
        miniCtx.fillStyle = unit.variant === "dragon" ? "#f59e0b" : hex(colorOf(unit.team));
        const size = unit.variant === "dragon" ? 8 : unit.kind === "core" ? 7 : unit.kind === "tower" ? 5 : unit.kind === "hero" ? 6 : unit.kind === "camp" ? 4 : 2.5;
        miniCtx.fillRect(mapX(unit.x) - size / 2, mapZ(unit.z) - size / 2, size, size);
      }
      miniCtx.strokeStyle = "#fff"; miniCtx.lineWidth = 1; miniCtx.strokeRect(mapX(player.x) - 4, mapZ(player.z) - 4, 8, 8);
    }

    // Live latency next to the match clock: guests see their own ping, the host sees the worst connected guest.
    const pingText = () => {
      if (isClient) {
        const lastSeen = net.hostConn && net.hostConn.lastSeen;
        const stalled = lastSeen && Date.now() - lastSeen > STALL_MS;
        return `   ${net.ping < 0 ? "..." : net.ping} ms${stalled ? "   CONNECTION UNSTABLE" : ""}`;
      }
      if (!isHost) return "";
      const connected = net.guests.filter(conn => conn.open && !conn.gone && conn.player);
      if (!connected.length) return "";
      const worst = Math.max(...connected.map(conn => conn.player.ping));
      return `   ${worst < 0 ? "..." : worst} ms`;
    };

    function updateHud() {
      const stats = player.st, hpNow = clamp(stats.hp, 0, stats.maxHp), manaNow = clamp(stats.mana, 0, stats.maxMana);
      $h("#lv").textContent = stats.level;
      $h("#hpb").style.width = clamp(hpNow / stats.maxHp * 100, 0, 100) + "%"; $h("#hpt").textContent = `${Math.ceil(hpNow)} / ${Math.round(stats.maxHp)}`;
      $h("#mpb").style.width = clamp(manaNow / stats.maxMana * 100, 0, 100) + "%"; $h("#mpt").textContent = `${Math.ceil(manaNow)} / ${Math.round(stats.maxMana)}`;
      $h("#xpb").style.width = (stats.level >= 20 ? 100 : stats.xp / stats.need * 100) + "%";
      $h("#kda").textContent = `K ${player.kills}  D ${player.deaths}  A ${player.assists}  CS ${player.cs}`;
      $h("#gold").textContent = `Gold ${Math.floor(stats.gold)}`;
      const minutes = String(Math.floor(time / 60)).padStart(2, "0"), seconds = String(Math.floor(time % 60)).padStart(2, "0");
      const dragonAlive = units.some(unit => unit.variant === "dragon" && !unit.dead), eta = Math.ceil(dragonIn);
      const dragonText = dragonAlive ? "DRAGON ALIVE" : `DRAGON ${Math.floor(eta / 60)}:${String(eta % 60).padStart(2, "0")}`;
      $h("#a-top").textContent = `${minutes}:${seconds}   ${dragonText}` + (time < EARLY_TOWER_TIME ? "   TURRET ARMOR" : "") + (player.stealth ? "   STEALTHED" : "") + (locked ? "   TAMPER LOCK" : "") + pingText() + (player.dead ? `   Respawn ${Math.ceil(Math.max(0, player.respawn))}s` : "");

      abilitySlots.forEach((slotEl, i) => {
        const box = slotEl.querySelector(".a-ab"), rank = stats.rank(i), maxRank = i === 3 ? 3 : 6, cooldown = stats.cd(i);
        box.querySelector(".k").textContent = [binds.s1, binds.s2, binds.s3, binds.s4][i].toUpperCase();
        box.querySelector(".pips").textContent = "●".repeat(rank) + "○".repeat(maxRank - rank);
        const overlay = box.querySelector(".cd"); overlay.style.display = cooldown > 0 ? "block" : "none"; overlay.textContent = Math.ceil(cooldown);
        box.style.opacity = rank ? 1 : .45;
        slotEl.querySelector(".plus").style.display = (i < 3 ? stats.sp > 0 && rank < 6 : stats.up > 0 && rank < 3) ? "block" : "none";
        const badge = box.querySelector(".badge");
        const recast = i === 2 ? recastTime(player) : 0;
        const overdrive = i === 3 && player.champion === "lyra" ? player.b.ult : 0;
        const armed = (i === 1 && player.champion === "kaelen" && player.b.edge > 0) || recast > 0 || overdrive > 0;
        box.classList.toggle("armed", armed);
        if (recast > 0) {
          badge.style.display = "block";
          badge.textContent = player.champion === "kaelen" ? `2x ${recast.toFixed(1)}s` : `${recast.toFixed(1)}s`;
        } else if (overdrive > 0) {
          badge.style.display = "block"; badge.textContent = `${overdrive.toFixed(1)}s`;
        } else if (i === 0 && player.champion === "lyra" && player.b.momentum > 0) {
          badge.style.display = "block"; badge.textContent = player.b.momentum >= FLIGHT_STACKS ? `FLY x${player.b.momentum}` : `x${player.b.momentum}`;
        } else badge.style.display = "none";
      });

      const equipped = stats.items;
      itemSlots.forEach((slotEl, i) => {
        const id = equipped[i], item = ITEMS[id];
        if (item) {
          slotEl.classList.add("on"); slotEl.style.borderColor = item.color;
          if (slotEl.dataset.item !== id) {
            slotEl.dataset.item = id;
            slotEl.innerHTML = `<img src="${itemIconUri(id)}" alt="${item.code}" draggable="false">`;
          }
        } else if (slotEl.dataset.item || slotEl.classList.contains("on")) {
          delete slotEl.dataset.item; slotEl.classList.remove("on"); slotEl.style.borderColor = ""; slotEl.innerHTML = "";
        }
      });
      const atPad = !player.dead && onPad(player);
      shopCards.forEach(card => {
        const id = card.dataset.card, item = ITEMS[id];
        if (!item) return;
        const owned = item.tier >= 2 && equipped.includes(id);
        const plan = craftPlan(equipped, id), slotFree = equipped.length - plan.used.length < MAX_ITEMS;
        const main = card.querySelector("button[data-b]");
        main.classList.toggle("off", owned || !(atPad && slotFree && stats.gold >= plan.cost));
        const priceEl = main.querySelector("em");
        const label = owned ? "OWNED" : plan.used.length ? `${plan.cost}g (${plan.used.length} owned)` : `${item.price}g`;
        if (priceEl.dataset.v !== label) { priceEl.dataset.v = label; priceEl.textContent = label; }
        const comps = card.querySelector(".a-comps"), quick = card.querySelector("button[data-q]");
        if (!comps || !quick) return;
        const markup = owned
          ? `<span class=own>✔ OWNED (one copy per hero)</span>`
          : componentStatus(equipped, id).map(entry => entry.owned
            ? `<span class=own>✔ ${esc(ITEMS[entry.id].name)} OWNED</span>`
            : `<span class=need>✖ ${esc(ITEMS[entry.id].name)} NEEDED (${ITEMS[entry.id].price}g)</span>`).join("<br>");
        if (comps.dataset.v !== markup) { comps.dataset.v = markup; comps.innerHTML = markup; }
        const step = quickStep(equipped, stats.gold, id);
        const text = step.action === "owned" ? "OWNED"
          : step.action === "buy" ? (step.item === id ? `QUICK BUY: complete item (${step.cost}g)` : `QUICK BUY: ${ITEMS[step.item].name} (${step.cost}g)`)
            : step.action === "full" ? "INVENTORY FULL" : `NEED ${step.cost}g`;
        if (quick.dataset.v !== text) { quick.dataset.v = text; quick.textContent = text; }
        quick.classList.toggle("off", step.action !== "buy" || !atPad);
      });
      if (sellRow) {
        const signature = (atPad ? "1" : "0") + equipped.join(",");
        if (signature !== sellSignature) {
          sellSignature = signature;
          sellRow.innerHTML = equipped.length
            ? equipped.map(id => ITEMS[id]
              ? `<button data-s="${id}" class="${atPad ? "" : "off"}" title="Sell for ${Math.round(ITEMS[id].price * SELL_RATIO)}g">${esc(ITEMS[id].name)} +${Math.round(ITEMS[id].price * SELL_RATIO)}g</button>` : "").join("")
            : `<span class=a-lempty>No items to sell</span>`;
        }
      }
      if (!atPad) closeShop();
      if (scoreVisible) updateScoreboard();
    }

    function showOverlay(title, detail = "") {
      const overlay = document.createElement("div"); overlay.className = "a-screen in"; overlay.style.zIndex = 20; overlay.style.background = "#0f0f17ee";
      overlay.innerHTML = `<h1>${title}</h1>${detail ? `<div style="color:#22d3ee;letter-spacing:2px">${detail}</div>` : ""}<button>Return to menu</button>`;
      overlay.querySelector("button").onclick = () => location.reload(); ui.appendChild(overlay);
    }

    function finish(winner) {
      if (over) return;
      over = true; winnerTeam = winner;
      const won = winner === player.team;
      const result = recordMatch({ champion: player.champion, k: player.kills, d: player.deaths, a: player.assists, cs: player.cs, win: won });
      const detail = `+${result.xp} XP${result.levels ? ` · LEVEL UP! LV ${profile.level}` : ""} · K/D/A ${player.kills}/${player.deaths}/${player.assists} · CS ${player.cs}`;
      setTimeout(() => showOverlay(won ? "VICTORY" : "DEFEAT", detail), 1500);
    }

    function step(dt) {
      time += dt; waveTimer -= dt;
      if (waveTimer <= 0) { waveTimer += WAVE_GAP; spawnWave(); }
      camps.forEach(camp => {
        if (!camp.unit) { if (camp.dragon && time >= DRAGON_SPAWN) camp.make(); return; }
        if (camp.unit.dead) { camp.timer -= dt; if (camp.timer <= 0) camp.make(); }
      });
      dragonIn = !dragonCamp.unit ? Math.max(0, DRAGON_SPAWN - time) : dragonCamp.unit.dead ? Math.max(0, dragonCamp.timer) : 0;
      if (!locked && !heroes.every(hero => hero.st.valid())) { locked = true; emit("tamper"); }
      if (!player.isBot) player.input = readMovement();
      if (keys[" "] && spaceTargetId) lockHovered();
      updateStealth(); computeVision(0); computeVision(1);

      for (const unit of units) {
        if (over) break;
        if (unit.dead && unit.kind !== "hero") continue;
        unit.cd -= dt; unit.slow = Math.max(0, unit.slow - dt); unit.knifeSlow = Math.max(0, unit.knifeSlow - dt); unit.stun = Math.max(0, unit.stun - dt);
        unit.reveal = Math.max(0, unit.reveal - dt);
        let bestMark = 0;
        for (const id in unit.marks) {
          unit.marks[id] -= dt;
          if (unit.marks[id] <= 0) delete unit.marks[id];
          else bestMark = Math.max(bestMark, unit.marks[id]);
        }
        unit.markTime = bestMark;

        if (unit.burn && !unit.dead) {
          unit.burn.left -= dt; unit.burn.tick -= dt;
          if (unit.burn.tick <= 0) { unit.burn.tick += BURN_TICK; hurt(unit, unit.burn.damage, unit.burn.source); }
          if (unit.burn && unit.burn.left <= 0) unit.burn = null;
          if (unit.dead && unit.kind !== "hero") continue;
        }

        if (unit.kind === "minion") minionStep(unit, dt);
        else if (unit.kind === "tower") {
          const foe = unit.stun > 0 ? null : nearest(unit, unit.range, e => e.kind === "minion") || nearest(unit, unit.range);
          unit.aimId = foe ? foe.id : 0;
          if (foe && unit.cd <= 0) attack(unit, foe);
        } else if (unit.kind === "camp") {
          if (unit.stun > 0) continue;
          const leash = unit.variant === "dragon" ? 22 : 18;
          const target = unit.aggro && !unit.aggro.dead && dist(unit.home, unit.aggro) < leash ? unit.aggro : null;
          if (target) {
            if (dist(unit, target) > unit.range) {
              const beforeX = unit.x, beforeZ = unit.z;
              moveToward(unit, target.x, target.z, unit.speed, dt);
              unit.stuck = Math.hypot(unit.x - beforeX, unit.z - beforeZ) < unit.speed * dt * .25 ? unit.stuck + dt : 0;
              if (unit.stuck > 1.2) { unit.aggro = null; unit.stuck = 0; }
            } else if (unit.cd <= 0) {
              attack(unit, target);
              if (unit.variant === "dragon" && ++unit.swings % 3 === 0) dragonSlam(unit);
            }
          } else {
            unit.aggro = null; moveToward(unit, unit.home.x, unit.home.z, unit.speed, dt);
            unit.hp = Math.min(unit.maxHp, unit.hp + (unit.variant === "dragon" ? 90 : 40) * dt);
          }
        } else if (unit.kind === "hero") heroStep(unit, dt);
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        let done = false;
        if (p.orb) {
          const travel = p.speed * dt; p.x += p.dx * travel; p.z += p.dz * travel; p.left -= travel;
          const hit = units.some(e => hostile(p.src, e) && open(e) && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1);
          if (hit || p.left <= 0) { detonate(p); done = true; }
        } else if (p.bolt) {
          const travel = p.speed * dt; p.x += p.dx * travel; p.z += p.dz * travel; p.left -= travel;
          const hit = units.find(e => hostile(p.src, e) && open(e) && Math.hypot(e.x - p.x, e.z - p.z) < e.r + .9);
          if (hit) { boltImpact(p, hit); done = true; }
          else if (p.left <= 0) done = true;
        } else if (p.knife) {
          const travel = p.speed * dt; p.x += p.dx * travel; p.z += p.dz * travel; p.left -= travel;
          for (const e of units) {
            if (!hostile(p.src, e) || !open(e) || p.hits.has(e) || Math.hypot(e.x - p.x, e.z - p.z) > e.r + .8) continue;
            p.hits.add(e);
            hurt(e, p.dmg, p.src, false, true);
            if (!e.dead && !isStructure(e)) {
              e.knifeSlow = Math.max(e.knifeSlow, KNIFE_SLOW_TIME);
              e.marks[p.src.id] = MARK_TIME; e.markTime = Math.max(e.markTime, MARK_TIME);
            }
          }
          if (p.left <= 0) done = true;
        } else if (p.lance) {
          const travel = p.speed * dt; p.x += p.dx * travel; p.z += p.dz * travel; p.left -= travel;
          for (const e of units) {
            if (!hostile(p.src, e) || !open(e) || p.hits.has(e) || Math.hypot(e.x - p.x, e.z - p.z) > e.r + .9) continue;
            p.hits.add(e);
            hurt(e, p.dmg, p.src, false, true);
            if (!isStructure(e)) gainMomentum(p.src);
          }
          if (p.left <= 0) done = true;
        } else if (p.t.dead) done = true;
        else {
          const dx = p.t.x - p.x, dz = p.t.z - p.z, d = Math.hypot(dx, dz), travel = p.speed * dt;
          if (d < Math.max(travel, .8 + p.t.r * .3)) {
            const dealt = hurt(p.t, p.dmg, p.src, p.crit);
            if (p.basic) applyLifesteal(p.src, dealt);
            if (p.refund && p.src.st) p.src.st.gainMana(p.refund);
            done = true;
          } else { p.x += dx / d * travel; p.z += dz / d * travel; }
        }
        if (done) { scene.remove(p.mesh); projectiles.splice(i, 1); }
      }

      for (let i = zones.length - 1; i >= 0; i--) {
        const zone = zones[i]; zone.t -= dt; zone.tick -= dt;
        if (zone.kind === 0 && zone.tick <= 0) {
          zone.tick = .25;
          for (const e of units) {
            if (hostile(zone.src, e) && open(e) && Math.hypot(e.x - zone.x, e.z - zone.z) < zone.r + e.r * .5) {
              hurt(e, 10 + 8 * zone.rank + VEXAR_RIFT_AP * apOf(zone.src), zone.src, false, true, true); e.slow = .4;
            }
          }
        }
        if (zone.t <= 0) {
          if (zone.kind === 1) snareBurst(zone);
          scene.remove(zone.mesh); zones.splice(i, 1);
        }
      }
      units = units.filter(unit => !unit.dead || unit.kind === "hero");
    }
    const shotKind = shot => shot.kind || (shot.orb ? "orb" : shot.bolt ? "bolt" : shot.knife ? "knife" : shot.lance ? "lance" : "homing");
    const SHOT_SHAPE = { homing: 0, orb: 0, knife: 1, bolt: 2, lance: 3 };
    const SHOT_HEIGHT = { homing: 1.9, orb: 1.7, knife: 1.7, bolt: 1.8, lance: 1.8 };
    const clientShots = new Map();
    let animTime = 0, firstSnapshot = true;

    // Snapshots leave out zero, false and empty values; the receiver restores the defaults.
    const nonZero = fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value));

    // Fields that never change after spawning are only sent the first time a guest hears about a unit.
    const describeUnit = unit => ({ kind: unit.kind, team: unit.team, maxHp: unit.maxHp, ...nonZero({ variant: unit.variant, ranged: !!unit.ranged }) });
    const packUnit = unit => ({
      id: unit.id, x: roundTo(unit.x), z: roundTo(unit.z), facing: roundTo(unit.facing, 2), hp: Math.round(unit.hp),
      ...nonZero({
        stealth: !!unit.stealth, stun: roundTo(unit.stun, 2), slow: roundTo(unit.slow, 2), knifeSlow: roundTo(unit.knifeSlow, 2),
        markTime: roundTo(unit.markTime, 2), aimId: unit.aimId, cd: unit.kind === "tower" ? roundTo(Math.max(0, unit.cd), 2) : 0
      })
    });
    // Only the owner of a hero needs gold, experience, ranks and cooldowns.
    const packHero = (hero, owned, withItems) => {
      const full = hero.st.snapshot();
      const stats = {
        hp: Math.ceil(full.hp), maxHp: roundTo(full.maxHp), mana: Math.floor(full.mana), maxMana: roundTo(full.maxMana), level: full.level
      };
      if (owned) Object.assign(stats, {
        gold: Math.floor(full.gold), xp: roundTo(full.xp), need: full.need, ms: roundTo(full.ms, 2), ap: roundTo(full.ap),
        sp: full.sp, up: full.up, ranks: full.ranks, cooldowns: full.cooldowns.map(value => roundTo(value, 2))
      });
      if (withItems) stats.items = full.items;
      const buffs = Object.fromEntries(Object.entries(hero.b).map(([key, value]) => [key, roundTo(value, 2)]));
      if (!buffs.echo) { buffs.echoX = 0; buffs.echoZ = 0; }
      return {
        x: roundTo(hero.x), z: roundTo(hero.z), facing: roundTo(hero.facing, 2), buffs: nonZero(buffs), stats,
        ...nonZero({
          dead: !!hero.dead, kills: hero.kills, deaths: hero.deaths, assists: hero.assists, cs: hero.cs,
          recall: roundTo(hero.recall, 2), respawn: roundTo(hero.respawn, 1), stun: roundTo(hero.stun, 2), slow: roundTo(hero.slow, 2),
          knifeSlow: roundTo(hero.knifeSlow, 2), markTime: roundTo(hero.markTime, 2), stealth: !!hero.stealth,
          targetId: hero.targetId, dashing: !!hero.dash
        })
      };
    };
    // A shot is described once; later snapshots only move it.
    const packShot = (shot, known) => {
      const position = { id: shot.id, x: roundTo(shot.x), z: roundTo(shot.z) };
      if (known) return position;
      return {
        ...position, kind: shotKind(shot), color: shot.color, size: shot.size,
        ...nonZero({
          dx: roundTo(shot.dx || 0, 4), dz: roundTo(shot.dz || 0, 4), speed: shot.dx !== undefined ? shot.speed : 0,
          angle: roundTo(shot.angle || 0, 3), srcId: shot.src ? shot.src.id : 0
        })
      };
    };
    const packZone = zone => ({ id: zone.id, x: roundTo(zone.x), z: roundTo(zone.z), r: zone.r, t: roundTo(zone.t, 2), ...nonZero({ kind: zone.kind }) });

    // Drops the oldest cosmetic events first when a slow guest falls behind.
    const trimEvents = events => {
      let excess = events.length - PENDING_EVENT_LIMIT;
      return excess <= 0 ? events : events.filter(([name]) => KEY_EVENTS.includes(name) || excess-- <= 0);
    };
    const createSync = () => ({ sent: 0, units: new Map(), shots: new Set(), items: [], events: [], sentOver: false });

    // Changes are tracked per guest and only committed after a successful send, so a skipped snapshot loses nothing.
    function broadcast() {
      const frameEvents = eventQueue.splice(0);
      if (!net.guests.some(conn => conn.open)) return;
      const living = units.filter(unit => unit.kind !== "hero" && !unit.dead).map(unit => {
        const state = packUnit(unit);
        return { unit, state, signature: JSON.stringify(state) };
      });
      const livingIds = new Set(living.map(entry => entry.unit.id));
      const base = {
        type: "snapshot", time: roundTo(time, 2), wave, dragonIn: roundTo(dragonIn, 1), zones: zones.map(packZone),
        ...(locked ? { locked } : {}), ...(over ? { over, winner: winnerTeam } : {})
      };
      net.guests.forEach((conn, index) => {
        if (!conn.open || conn.gone) return;
        const sync = conn.sync || (conn.sync = createSync());
        sync.events = trimEvents(sync.events.concat(frameEvents));
        // Backpressure guard: skip while the DataChannel is backed up. The match result is always sent.
        if (!canSend(conn) && !(over && !sync.sentOver)) return;
        const seat = index + 1, team = heroes[seat].team, resendItems = sync.sent % ITEMS_RESEND_SNAPSHOTS === 0;
        const itemSignatures = heroes.map(hero => hero.st.items.join("+"));
        const sentNow = safeSend(conn, {
          ...base,
          ...(sync.sent ? {} : { full: true }),
          units: living.filter(entry => sync.units.get(entry.unit.id) !== entry.signature)
            .map(entry => (sync.units.has(entry.unit.id) ? entry.state : { ...describeUnit(entry.unit), ...entry.state })),
          gone: [...sync.units.keys()].filter(id => !livingIds.has(id)),
          heroes: heroes.map((hero, i) => packHero(hero, i === seat, resendItems || itemSignatures[i] !== sync.items[i])),
          shots: projectiles.map(shot => packShot(shot, sync.shots.has(shot.id))),
          hidden: units.filter(unit => !unit.dead && !seenBy(team, unit)).map(unit => unit.id),
          events: sync.events
        });
        if (!sentNow) return;
        sync.sent++; sync.sentOver = over; sync.events = []; sync.items = itemSignatures;
        sync.units = new Map(living.map(entry => [entry.unit.id, entry.signature]));
        sync.shots = new Set(projectiles.map(shot => shot.id));
      });
    }
    function applySnapshot(data) {
      time = data.time; wave = data.wave; dragonIn = data.dragonIn; locked = !!data.locked;
      const hidden = new Set(data.hidden);
      for (const info of data.units) {
        let unit = unitById.get(info.id);
        if (!unit) {
          if (!info.kind || info.kind === "tower" || info.kind === "core") continue;
          const props = info.kind === "camp" ? monsterProps(info.variant, info.x, info.z)
            : { hp: info.maxHp, dmg: 0, range: 0, melee: !info.ranged, ranged: !!info.ranged, r: .8 };
          unit = spawn(info.kind, info.team, info.x, info.z, props, info.id);
        }
        unit.netX = info.x; unit.netZ = info.z; unit.facing = info.facing;
        unit.hp = info.hp; unit.maxHp = info.maxHp || unit.maxHp; unit.stealth = !!info.stealth;
        unit.stun = info.stun || 0; unit.slow = info.slow || 0; unit.knifeSlow = info.knifeSlow || 0; unit.markTime = info.markTime || 0;
        unit.aimId = info.aimId || 0;
        if (unit.kind === "tower") unit.cd = info.cd || 0;
      }
      // The first snapshot lists every living unit; later ones name the units that disappeared.
      const listed = new Set(data.units.map(info => info.id)), gone = new Set(data.gone);
      for (const unit of units) {
        if (unit.kind === "hero" || unit.dead) continue;
        if (data.full ? !listed.has(unit.id) : gone.has(unit.id)) { unit.dead = true; removeUnit(unit); }
        else unit.fogHidden = hidden.has(unit.id);
      }
      units = units.filter(unit => !unit.dead || unit.kind === "hero");

      data.heroes.forEach((info, index) => {
        const hero = heroes[index];
        if (!hero) return;
        hero.netX = info.x; hero.netZ = info.z; hero.facing = info.facing;
        if (firstSnapshot) { hero.x = info.x; hero.z = info.z; }
        Object.assign(hero, {
          dead: !!info.dead, kills: info.kills || 0, deaths: info.deaths || 0, assists: info.assists || 0, cs: info.cs || 0,
          recall: info.recall || 0, respawn: info.respawn || 0, stun: info.stun || 0, slow: info.slow || 0, knifeSlow: info.knifeSlow || 0,
          markTime: info.markTime || 0, stealth: !!info.stealth, targetId: info.targetId || 0, dashing: !!info.dashing,
          fogHidden: hidden.has(hero.id)
        });
        for (const key in hero.b) hero.b[key] = info.buffs[key] || 0;
        hero.st.update(info.stats);
      });
      firstSnapshot = false;

      const seenShots = new Set();
      for (const info of data.shots) {
        seenShots.add(info.id);
        let shot = clientShots.get(info.id);
        if (!shot) {
          if (!info.kind) continue;
          const mesh = createShotMesh(info.color, info.size, SHOT_SHAPE[info.kind], info.angle || 0);
          shot = {
            id: info.id, kind: info.kind, mesh, x: info.x, z: info.z, color: info.color, srcId: info.srcId || 0,
            dx: info.dx || 0, dz: info.dz || 0, speed: info.speed || 0
          };
          clientShots.set(info.id, shot); projectiles.push(shot);
        }
        shot.netX = info.x; shot.netZ = info.z;
        if (shot.speed) { shot.x = info.x; shot.z = info.z; }
      }
      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (seenShots.has(projectiles[i].id)) continue;
        scene.remove(projectiles[i].mesh); clientShots.delete(projectiles[i].id); projectiles.splice(i, 1);
      }

      const seenZones = new Set();
      for (const info of data.zones) {
        seenZones.add(info.id);
        let zone = zones.find(other => other.id === info.id);
        if (!zone) {
          const kind = info.kind || 0;
          zone = { id: info.id, kind, x: info.x, z: info.z, r: info.r, t: info.t, ...(kind ? createSnareMesh(info.x, info.z, info.r) : createZoneMesh(info.x, info.z, info.r)) };
          zones.push(zone);
        }
        zone.t = info.t;
      }
      for (let i = zones.length - 1; i >= 0; i--) {
        if (seenZones.has(zones[i].id)) continue;
        scene.remove(zones[i].mesh); zones.splice(i, 1);
      }

      if (!document.hidden) {
        for (const [name, ...args] of data.events) if (effects[name]) effects[name](...args);
      }
      if (data.over && !over) finish(data.winner);
    }

    function interpolate(dt) {
      const blend = Math.min(1, dt * 14);
      for (const unit of units) {
        if (unit.dead && unit.kind !== "hero") continue;
        if (Math.hypot(unit.netX - unit.x, unit.netZ - unit.z) > 10) { unit.x = unit.netX; unit.z = unit.netZ; }
        else { unit.x += (unit.netX - unit.x) * blend; unit.z += (unit.netZ - unit.z) * blend; }
      }
      for (const shot of projectiles) {
        if (shot.speed) { shot.x += shot.dx * shot.speed * dt; shot.z += shot.dz * shot.speed * dt; }
        else { shot.x += (shot.netX - shot.x) * Math.min(1, dt * 20); shot.z += (shot.netZ - shot.z) * Math.min(1, dt * 20); }
      }
    }

    // Match handlers plug into the persistent router (net.onData) through net.screen.
    if (isHost) {
      net.screen = {
        data: (data, conn) => {
          const seat = net.guests.indexOf(conn), hero = seat >= 0 ? heroes[seat + 1] : null;
          if (!hero || !data) return;
          if (data.type === "input" && Number.isFinite(data.x) && Number.isFinite(data.z)) {
            hero.input = { x: clamp(data.x, -1, 1), z: clamp(data.z, -1, 1) };
            hero.inputAt = performance.now();
          } else if (data.type === "command" && typeof data.name === "string") {
            handleCommand(hero, { name: data.name, slot: data.slot, x: data.x, z: data.z, id: data.id, item: data.item });
          }
        },
        close: conn => {
          const seat = net.guests.indexOf(conn), hero = seat >= 0 ? heroes[seat + 1] : null;
          if (!hero) return;
          hero.isBot = true; hero.input = { x: 0, z: 0 }; hero.wantedItem = null;
        }
      };
      // Guests who dropped during champion select are handed to a bot straight away.
      net.guests.forEach(conn => { if (!conn.open || conn.gone) net.screen.close(conn); });
    } else if (isClient) {
      net.screen = {
        data: data => { if (data && data.type === "snapshot") applySnapshot(data); },
        close: () => {
          if (over) return;
          over = true; showOverlay("HOST DISCONNECTED");
        }
      };
      if (net.pending) { const queued = net.pending; net.pending = null; applySnapshot(queued); }
    }

    // Animation
    function animateStructure(unit, dt) {
      const { rig } = unit;
      rig.crystal.rotation.y += dt * 1.6;
      rig.crystal.position.y = (unit.kind === "core" ? 6.6 : 7.7) + Math.sin(animTime * 2 + unit.id) * .25;
      if (unit.kind === "core") {
        rig.rings[0].rotation.y += dt * .8; rig.rings[0].rotation.x += dt * .5;
        rig.rings[1].rotation.y -= dt * 1.1; rig.rings[1].rotation.z += dt * .6;
        rig.shards.rotation.y += dt * .5;
        return;
      }
      rig.halo.rotation.y += dt * 1.5;
      const target = unit.aimId ? unitById.get(unit.aimId) : null;
      const beamOn = !!target && !target.dead && !target.fogHidden && unit.cd > 1 / unit.rate - .2;
      unit.line.visible = beamOn;
      if (beamOn) {
        const position = unit.line.geometry.attributes.position;
        position.setXYZ(0, unit.x, 7.7, unit.z); position.setXYZ(1, target.x, 1.8, target.z);
        position.needsUpdate = true;
      }
    }

    function animateMonster(unit, dt, walkPhase, swingAmp) {
      const { rig } = unit, dragon = unit.variant === "dragon", stalker = unit.variant === "stalker";
      const lunge = unit.kick > 0 ? Math.sin((1 - unit.kick / .3) * Math.PI) : 0;
      const strideScale = dragon ? .5 : stalker ? 1.1 : .75;
      rig.legs.forEach((leg, index) => { leg.rotation.x = walkPhase * strideScale * (index === 0 || index === 3 ? 1 : -1); });
      rig.hips.position.y = rig.baseY + Math.abs(Math.sin(unit.stride)) * swingAmp * .2 + (dragon ? .35 + Math.sin(animTime * 2.2 + unit.id) * .25 : 0);
      rig.hips.rotation.z = unit.stun > 0 ? Math.sin(animTime * 28) * .08 : Math.sin(unit.stride) * swingAmp * .05;
      rig.head.position.z = rig.headZ + lunge * (dragon ? 1.6 : .9);
      rig.head.rotation.x = lunge * .5;
      if (!dragon) return;
      const flap = Math.sin(animTime * (4 + swingAmp * 3)) * .55 + .15;
      rig.wings[0].rotation.z = -flap; rig.wings[1].rotation.z = flap;
      rig.tail.rotation.y = Math.sin(animTime * 2 + unit.id) * .35 + lunge * .4;
    }

    function animateMinion(unit, walkPhase, swingAmp) {
      const { rig } = unit;
      if (rig.hipBase === undefined) rig.hipBase = rig.hips.position.y;
      rig.hips.position.y = rig.hipBase + Math.abs(Math.sin(unit.stride)) * swingAmp * .08;
      if (rig.legs) { rig.legs[0].rotation.x = walkPhase * .9; rig.legs[1].rotation.x = -walkPhase * .9; }
      const progress = unit.kick > 0 ? 1 - unit.kick / .3 : 0;
      rig.weapon.rotation.x = unit.melee
        ? (unit.kick > 0 ? -1.5 + progress * 2.2 : -.2 + walkPhase * .15)
        : (unit.kick > 0 ? -.9 + progress * .9 : 0);
      rig.hips.rotation.z = unit.stun > 0 ? Math.sin(animTime * 28) * .08 : 0;
    }

    function animateHeroBody(hero, dt, walkPhase, swingAmp) {
      const { rig } = hero, lyra = hero.champion === "lyra";
      if (rig.hipBase === undefined) rig.hipBase = rig.hips.position.y;
      // Lyra Flight Mode: blend into a floating glide while she has 25+ Astral Momentum stacks.
      const flightGoal = lyra && !hero.dead && hero.b.momentum >= FLIGHT_STACKS ? 1 : 0;
      hero.flight = (hero.flight || 0) + (flightGoal - (hero.flight || 0)) * Math.min(1, dt * 5);
      const flight = lyra ? hero.flight : 0, grounded = 1 - flight;
      const legSwing = walkPhase * (lyra ? .25 : .9) * grounded;
      rig.legs[0].rotation.x = legSwing + flight * (.35 + Math.sin(animTime * 3) * .12);
      rig.legs[1].rotation.x = -legSwing + flight * (.35 + Math.sin(animTime * 3 + 1.2) * .12);
      rig.hips.position.y = rig.hipBase + Math.abs(Math.sin(hero.stride)) * swingAmp * .1 * grounded
        + (lyra ? .15 * grounded + Math.sin(animTime * 2) * .12 + flight * (FLIGHT_HEIGHT + Math.sin(animTime * 2.4) * .22) : 0);
      rig.hips.rotation.z = hero.stun > 0 ? Math.sin(animTime * 28) * .07 : 0;

      let lean = Math.min(hero.vel, 10) * .012 + flight * (.2 + Math.min(hero.vel, 10) * .02), twist = 0;
      let leftArm = -walkPhase * .8 * grounded, rightArm = walkPhase * .8 * grounded, leftSpread = -flight * .5, rightSpread = flight * .5;
      const dashing = isClient ? hero.dashing : !!hero.dash;
      if (dashing || hero.dashFx > 0) { lean = .7; leftArm = rightArm = .9; }
      if (hero.cleave > 0) {
        const progress = 1 - hero.cleave / .5;
        rightArm = -2.9 + progress * 3.1; lean = -.25 + progress * .75;
      } else if (hero.kick > 0 && hero.melee) rightArm = -1.9 + (1 - hero.kick / .3) * 2.3;
      else if (hero.aim > 0 && !hero.melee) rightArm = -1.45;
      if (hero.spin > 0) {
        twist = (1 - hero.spin / .8) * Math.PI * 4;
        leftSpread = -1.3; rightSpread = 1.3; leftArm = rightArm = -.2;
      }
      rig.torso.rotation.set(lean, twist, 0);
      rig.arms[0].rotation.set(leftArm, 0, leftSpread); rig.arms[1].rotation.set(rightArm, 0, rightSpread);

      rig.cape.rotation.x = Math.min(.9, .08 + hero.vel * .05 + flight * .35);
      rig.capeTail.rotation.x = rig.cape.rotation.x * .6 + Math.sin(animTime * 4 + hero.id) * .1;
      if (rig.muzzle) rig.muzzle.visible = hero.kick > .12;
      if (lyra) {
        rig.halo.rotation.z += dt * 1.5;
        rig.motes.rotation.y += dt * 1.2; rig.motes.position.y = 2.6 + Math.sin(animTime * 2) * .15 + flight * 1.2;
        rig.orb.scale.setScalar(1 + Math.sin(animTime * 4) * .1 + flight * .15);
        rig.orbRings.forEach((band, i) => { band.rotation.x += dt * (i ? -2.4 : 2.4); band.rotation.y += dt * 1.6; });
        rig.wings.forEach((wing, i) => {
          const side = i ? 1 : -1;
          wing.visible = flight > .04;
          wing.scale.setScalar(.4 + .6 * flight);
          wing.rotation.z = side * (.15 + Math.sin(animTime * 5 + i) * .25);
        });
      }
    }

    function animateUnit(unit, dt) {
      if (!isClient) unit.fogHidden = !seenBy(player.team, unit);
      else unit.cd = Math.max(0, unit.cd - dt);
      const shown = !unit.dead && !unit.fogHidden;
      unit.root.visible = shown;
      if (unit.ringMesh) unit.ringMesh.visible = shown;
      if (unit.line && !shown) unit.line.visible = false;
      for (const key of ["kick", "aim", "cleave", "spin", "dashFx", "flash"]) unit[key] = Math.max(0, unit[key] - dt);

      const moved = dt > 0 ? Math.hypot(unit.x - unit.prevX, unit.z - unit.prevZ) / dt : 0;
      unit.prevX = unit.x; unit.prevZ = unit.z;
      if (!shown) return;
      unit.root.position.set(unit.x, 0, unit.z);
      unit.vel += (Math.min(moved, 40) - unit.vel) * Math.min(1, dt * 10);

      const flashing = unit.flash > 0;
      if (flashing !== unit.flashing) {
        unit.flashing = flashing;
        for (const material of unit.materials) {
          material.emissive.setHex(flashing ? 0xffffff : material.userData.color);
          material.emissiveIntensity = flashing ? .85 : material.userData.glow;
        }
      }
      const ghostly = unit === player && unit.stealth;
      if (ghostly !== unit.ghostly) {
        unit.ghostly = ghostly;
        for (const material of unit.materials) {
          material.transparent = ghostly; material.opacity = ghostly ? STEALTH_OPACITY : 1; material.needsUpdate = true;
        }
      }

      if (unit.kind === "tower" || unit.kind === "core") { animateStructure(unit, dt); return; }
      const turn = Math.atan2(Math.sin(unit.facing - unit.model.rotation.y), Math.cos(unit.facing - unit.model.rotation.y));
      unit.model.rotation.y += turn * Math.min(1, dt * 16);
      const swingAmp = Math.min(1, unit.vel / 3);
      unit.stride += dt * (3 + Math.min(unit.vel, 12) * 1.1);
      const walkPhase = Math.sin(unit.stride) * swingAmp;
      if (unit.kind === "camp") animateMonster(unit, dt, walkPhase, swingAmp);
      else if (unit.kind === "hero") animateHeroBody(unit, dt, walkPhase, swingAmp);
      else animateMinion(unit, walkPhase, swingAmp);
    }

    function spawnGhost(hero, color) {
      if (ghosts.length >= 60) return;
      const mesh = part(scene, geo("Cylinder", .55, .7, 3.4, 8), glowMaterial(color, .45, true), hero.x, 1.7, hero.z, false);
      mesh.rotation.y = hero.facing; ghosts.push({ mesh, life: .35 });
    }

    function createEchoClone() {
      const group = pivot(scene, 0, 0, 0), glow = sharedBasic(0x8b5cf6, .45, true), core = sharedBasic(0xc4b5fd, .7, true);
      part(group, geo("Cone", 1, 2.6, 8), glow, 0, 1.3, 0, false);
      part(group, geo("Sphere", .4, 8, 8), core, 0, 3, 0, false);
      part(group, geo("Torus", .75, .04, 6, 24), core, 0, 3.7, 0, false).rotation.x = Math.PI / 2;
      flatRing(group, 1.4, 1.7, sharedBasic(0x7c3aed, .7, true), .25, 32);
      return group;
    }

    function animateHeroEffects(hero, dt) {
      const fxState = hero.visuals, buffs = hero.b, shown = hero.root.visible;
      const color = hero.champion === "kaelen" ? 0xff1744 : hero.champion === "lyra" ? 0x8b5cf6 : colorOf(hero.team);

      fxState.orbit.visible = buffs.as > 0;
      if (buffs.as > 0) { fxState.orbit.rotation.y += dt * 5; fxState.orbit.rotation.x = Math.sin(animTime * 2) * .15; }

      const overdrive = buffs.ult > 0, lyra = hero.champion === "lyra";
      fxState.aura.visible = overdrive;
      if (overdrive) {
        fxState.aura.rotation.y += dt * (lyra ? 2 : 3);
        const pulse = 1 + Math.sin(animTime * 10) * .08;
        fxState.flame.scale.set(pulse, 1 + Math.sin(animTime * 7) * .1, pulse);
        fxState.orbs.forEach((orb, i) => {
          const angle = animTime * (lyra ? 3.2 : 4.5) + i * Math.PI * 2 / fxState.orbs.length, radius = 2.1 + Math.sin(animTime * 3 + i) * .25;
          orb.position.set(Math.cos(angle) * radius, 1.1 + (i % 3) * .9 + Math.sin(animTime * 5 + i) * .2, Math.sin(angle) * radius);
        });
        fxState.swirl.forEach((group, i) => {
          group.rotation.y += dt * (i ? -3.5 : 3.5); group.rotation.x = Math.sin(animTime * 2 + i) * .2;
        });
      }

      fxState.recall.visible = hero.recall > 0;
      if (hero.recall > 0) {
        const progress = clamp(1 - hero.recall / RECALL_TIME, 0, 1);
        fxState.recall.rotation.y += dt * 3;
        fxState.segments.forEach((segment, i) => { segment.position.y = Math.max(0, Math.sin(animTime * 6 + i * .5)) * (.3 + progress); });
        fxState.beam.scale.set(1, .25 + progress * .75, 1); fxState.beam.rotation.y += dt * 2;
      }
      fxState.edge.visible = buffs.edge > 0;
      if (buffs.edge > 0) fxState.edge.rotation.z += dt * 4;

      if (shown) {
        const dashing = isClient ? hero.dashing : !!hero.dash;
        fxState.ghostTimer -= dt;
        if (fxState.ghostTimer <= 0 && (dashing || (overdrive && hero.vel > 2))) {
          fxState.ghostTimer = dashing ? .05 : .09; spawnGhost(hero, color);
        }
        const hasted = buffs.ms > 0 || buffs.blink > 0 || buffs.surge > 0 || buffs.rush > 0 || overdrive;
        fxState.trailTimer -= dt;
        if (fxState.trailTimer <= 0 && hasted && hero.vel > 3) { fxState.trailTimer = .06; burst(hero.x, .4, hero.z, color, 1, 2); }
        fxState.sparkTimer -= dt;
        if (fxState.sparkTimer <= 0 && buffs.dragon > 0) { fxState.sparkTimer = .08; sparkle(hero.x, hero.z, 0xf59e0b); }
        fxState.momentumTimer -= dt;
        if (fxState.momentumTimer <= 0 && buffs.momentum > 0) {
          fxState.momentumTimer = Math.max(.08, .5 - buffs.momentum * .01); sparkle(hero.x, hero.z, 0xc4b5fd);
        }
      }

      // Flight mode ground shadow and aura ring under a hovering Lyra.
      if (fxState.flightAura) {
        const lift = hero.flight || 0;
        fxState.flightAura.visible = lift > .05;
        if (lift > .05) {
          fxState.flightAura.rotation.y += dt * 1.2;
          fxState.flightAura.scale.setScalar((.7 + lift * .5) * (1 + Math.sin(animTime * 3) * .05));
        }
      }

      if (!lyra) return;
      const echoActive = buffs.echo > 0 && !hero.dead && !hero.fogHidden;
      if (echoActive && !fxState.clone) fxState.clone = createEchoClone();
      if (!fxState.clone) return;
      fxState.clone.visible = echoActive;
      if (echoActive) {
        fxState.clone.position.set(buffs.echoX, Math.sin(animTime * 3) * .15, buffs.echoZ);
        fxState.clone.rotation.y += dt * 1.5; fxState.clone.scale.setScalar(1 + Math.sin(animTime * 5) * .04);
      }
    }

    // Previews
    const previewFill = sharedBasic(0xf43f5e, .28, true), previewEdge = sharedBasic(0xfda4af, .8, true);
    const lineGroup = pivot(scene), linePlane = part(lineGroup, geo("Plane", 1, 1), previewFill, 0, .3, 0, false);
    linePlane.rotation.x = -Math.PI / 2;
    const coneGroup = pivot(scene); flatSector(coneGroup, 1, .85, 24, previewFill, .3);
    const areaGroup = pivot(scene), areaDisc = part(areaGroup, geo("Circle", RIFT_RADIUS, 40), previewFill, 0, .3, 0, false);
    areaDisc.rotation.x = -Math.PI / 2; flatRing(areaGroup, RIFT_RADIUS - .35, RIFT_RADIUS, previewEdge, .32, 48);
    const rangeRing = flatRing(scene, .985, 1, sharedBasic(0xffffff, .35, true), .28, 72);
    const attackRing = flatRing(scene, .985, 1, sharedBasic(0xf87171, .3, true), .26, 64);
    const targetRing = flatRing(scene, 1.3, 1.6, sharedBasic(0xef4444, .9, true), .3, 32);
    const previewNodes = [lineGroup, coneGroup, areaGroup, rangeRing, attackRing, targetRing];

    function updatePreviews(dt) {
      previewNodes.forEach(node => { node.visible = false; });
      if (player.dead || over) return;
      const target = player.targetId ? unitById.get(player.targetId) : null;
      if (target && !target.dead && target.root.visible) {
        targetRing.visible = true; targetRing.position.set(target.x, .3, target.z);
        targetRing.scale.setScalar(target.r * .9 + .4); targetRing.rotation.z += dt * 2;
        attackRing.visible = true; attackRing.position.set(player.x, .26, player.z); attackRing.scale.setScalar(player.range);
      }
      if (!aiming) return;
      const ability = playerKit.abilities[aiming.slot], point = groundAt(), aim = aimDirection(player, point.x, point.z);
      const heading = Math.atan2(aim.x, aim.z);
      rangeRing.visible = true; rangeRing.position.set(player.x, .28, player.z); rangeRing.scale.setScalar(ability.range);
      if (ability.aim === "line" || ability.aim === "dash") {
        const width = ability.aim === "dash" ? DASH_WIDTH * 2 : 1.8;
        lineGroup.visible = true; lineGroup.position.set(player.x, 0, player.z); lineGroup.rotation.y = heading;
        linePlane.scale.set(width, ability.range, 1); linePlane.position.z = ability.range / 2;
      } else if (ability.aim === "cone") {
        coneGroup.visible = true; coneGroup.position.set(player.x, 0, player.z); coneGroup.rotation.y = heading;
        coneGroup.scale.setScalar(ability.range);
      } else if (ability.aim === "area") {
        const reach = Math.min(aim.length, ability.range);
        areaGroup.visible = true; areaGroup.position.set(player.x + aim.x * reach, 0, player.z + aim.z * reach);
      }
    }

    function updateCamera(dt) {
      zoom += (zoomTarget - zoom) * Math.min(1, dt * 8);
      if (trackedDead && !player.dead) { trackedX = player.x; trackedZ = player.z; }
      trackedDead = !!player.dead;
      if (cfg.lock) { trackedX = player.x; trackedZ = player.z; }
      else {
        const edge = 28, pan = 70 * dt;
        if (mouse.x < edge) trackedX -= pan; else if (mouse.x > innerWidth - edge) trackedX += pan;
        if (mouse.y < edge) trackedZ -= pan; else if (mouse.y > innerHeight - edge) trackedZ += pan;
        trackedX = clamp(trackedX, -W, W); trackedZ = clamp(trackedZ, -100, 100);
      }
      const follow = 1 - Math.pow(cfg.cam, dt * 6);
      camX += (trackedX - camX) * follow; camZ += (trackedZ - camZ) * follow;
      shake = Math.max(0, shake - dt * 3);
      const shakeX = (Math.random() - .5) * shake * 1.2, shakeZ = (Math.random() - .5) * shake * 1.2;
      camera.position.set(camX + shakeX, zoom * .82, camZ + zoom * .5 + shakeZ);
      camera.lookAt(camX, 0, camZ); camera.updateMatrixWorld();
      sun.position.set(camX + 40, 90, camZ + 30); sun.target.position.set(camX, 0, camZ); sun.target.updateMatrixWorld();
    }

    function updateLights() {
      const spots = [];
      for (const shot of projectiles) {
        const kind = shotKind(shot);
        if (kind === "homing" || kind === "knife") continue;
        spots.push({ x: shot.x, y: shot.y || SHOT_HEIGHT[kind], z: shot.z, color: shot.color, power: 1.4 });
      }
      for (const zone of zones) spots.push({ x: zone.x, y: 2, z: zone.z, color: zone.kind ? 0x8b5cf6 : 0xe879f9, power: 1.2 });
      for (const hero of heroes) {
        if (hero.b.ult > 0 && hero.root.visible) spots.push({ x: hero.x, y: 2.5, z: hero.z, color: hero.champion === "lyra" ? 0x8b5cf6 : 0xdc2626, power: 1.6 });
      }
      spots.sort((a, b) => Math.hypot(a.x - camX, a.z - camZ) - Math.hypot(b.x - camX, b.z - camZ));
      lightPool.forEach((light, i) => {
        const spot = spots[i];
        if (!spot) { light.intensity = 0; return; }
        light.color.setHex(spot.color); light.position.set(spot.x, spot.y, spot.z); light.intensity = spot.power;
      });
    }

    function render(dt) {
      animTime += dt;
      for (const unit of units) animateUnit(unit, dt);
      for (const hero of heroes) animateHeroEffects(hero, dt);

      for (const shot of projectiles) {
        const kind = shotKind(shot), source = shot.src || unitById.get(shot.srcId);
        shot.mesh.position.set(shot.x, shot.y || SHOT_HEIGHT[kind], shot.z);
        shot.mesh.visible = !(source && source.fogHidden);
        if (kind === "orb" || kind === "homing") shot.mesh.rotation.y += dt * 8;
      }
      for (const zone of zones) {
        if (isClient) zone.t -= dt;
        if (zone.kind === 0) zone.layers.forEach((layer, i) => { layer.rotation.y += dt * (i ? -2.5 : 3); });
        else {
          zone.spin.rotation.y += dt * 4;
          zone.mesh.scale.setScalar(.35 + clamp(1 - zone.t / SNARE_DELAY, 0, 1) * .65);
        }
      }

      for (let i = fx.length - 1; i >= 0; i--) {
        const effect = fx[i];
        effect.t += dt;
        if (effect.t < 0) continue;
        const progress = Math.min(1, effect.t / effect.duration), material = effect.mesh.material;
        if (effect.base === undefined) effect.base = material.opacity;
        effect.mesh.visible = true;
        effect.mesh.scale.setScalar(effect.from + (effect.to - effect.from) * progress);
        if (effect.spin) effect.mesh.rotation.z += effect.spin * dt;
        material.opacity = effect.base * (1 - progress * progress);
        if (progress >= 1) { scene.remove(effect.mesh); material.dispose(); fx.splice(i, 1); }
      }
      for (let i = ghosts.length - 1; i >= 0; i--) {
        const ghost = ghosts[i];
        ghost.life -= dt;
        if (ghost.life <= 0) { scene.remove(ghost.mesh); ghost.mesh.material.dispose(); ghosts.splice(i, 1); continue; }
        ghost.mesh.material.opacity = ghost.life / .35 * .45;
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.life -= dt;
        if (particle.life <= 0) { scene.remove(particle.mesh); particles.splice(i, 1); continue; }
        if (!particle.rise) particle.vy -= 18 * dt;
        particle.mesh.position.x += particle.vx * dt; particle.mesh.position.y += particle.vy * dt; particle.mesh.position.z += particle.vz * dt;
        particle.mesh.scale.setScalar(Math.max(.1, particle.life / .5));
      }

      updateCamera(dt);
      updatePreviews(dt);
      updateLights();

      for (let i = floats.length - 1; i >= 0; i--) {
        const item = floats[i];
        item.t += dt;
        if (item.t > 1.1) { item.el.remove(); floats.splice(i, 1); continue; }
        barVector.set(item.x, item.y + item.t * 2, item.z).project(camera);
        item.el.style.left = (barVector.x * .5 + .5) * innerWidth + "px";
        item.el.style.top = (-barVector.y * .5 + .5) * innerHeight + "px";
        item.el.style.opacity = barVector.z < 1 ? String(1 - item.t / 1.1) : "0";
      }

      drawBars(); updateHud(); drawMinimap();
      renderer.render(scene, camera);
    }

    // Main loop
    let lastTime = performance.now(), lastSend = 0, lastInputKey = "", lastInputAt = 0;

    function syncNetwork(now) {
      if (isHost) {
        if (now - lastSend >= NET_INTERVAL) { lastSend = now; broadcast(); }
      } else if (isClient && net.hostConn && net.hostConn.open) {
        // Direction changes go out at once; while moving, a keepalive follows unless the channel is backed up.
        const movement = readMovement(), key = movement.x + "," + movement.z, changed = key !== lastInputKey;
        const keepalive = (movement.x || movement.z) && now - lastInputAt >= INPUT_KEEPALIVE_MS && canSend(net.hostConn);
        if ((changed || keepalive) && safeSend(net.hostConn, { type: "input", x: movement.x, z: movement.z })) {
          lastInputKey = key; lastInputAt = now;
        }
      }
    }

    // A guest whose input packets stop arriving must not keep walking forever.
    function expireStaleInput(now) {
      for (const hero of heroes) {
        if (hero === player || hero.isBot || (!hero.input.x && !hero.input.z)) continue;
        if (now - hero.inputAt > INPUT_STALE_MS) hero.input = { x: 0, z: 0 };
      }
    }

    function tick(now) {
      const elapsed = Math.min(2, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (isHost) expireStaleInput(now);
      if (!isClient) {
        for (let remaining = elapsed; remaining > 0; remaining -= .05) step(Math.min(.05, remaining));
      }
      syncNetwork(now);
      return Math.min(elapsed, .1);
    }

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = tick(now);
      if (document.hidden) return;
      if (isClient) interpolate(dt);
      render(dt);
    }

    // Keeps the host simulation and snapshots running while the tab is in the background.
    try {
      const workerUrl = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),50)"], { type: "text/javascript" }));
      const ticker = new Worker(workerUrl);
      ticker.onmessage = () => { if (document.hidden) tick(performance.now()); };
    } catch (error) { /* background ticking unavailable */ }

    requestAnimationFrame(frame);
  }

  // Closing the tab tells the other players immediately instead of waiting for the timeout.
  addEventListener("pagehide", event => { if (!event.persisted && net.peer) net.peer.destroy(); });
  menu();
};

Promise.all([
  loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"),
  loadScript("https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js").catch(() => null),
  loadItems()
]).then(([, , items]) => start(items));
})();
