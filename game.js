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
const ANNOUNCE_MS = 3500, ANNOUNCE_QUEUED_MS = 1800, MULTI_KILL_WINDOW = 10;
const MINION_SPACING = 1.85;
const HEAVY_IMPACT_DAMAGE = 18, OVERLORD_CRIT = 2.15, PHASE_BOLT_RATIO = .35;
const SURGE_MANA = 25, SURGE_SPEED = .15, SURGE_TIME = 1.5, SURGE_COOLDOWN = 4;
const RUSH_SPEED = 2, RUSH_TIME = 2, BURN_RATIO = .03, BURN_TIME = 2, BURN_TICK = .5;
const ITEMS_URL = "https://raw.githubusercontent.com/RakanisHyper/moba-game/main/items.json?t=";

const CHAMPIONS = deepFreeze({
  vexar: {
    name: "Vexar", role: "Ranged AD Carry", range: 11, melee: false,
    base: { hp: 620, mana: 260, regen: 9, ad: 55, as: 1, ms: 9 },
    growth: { hp: 75, mana: 45, regen: 1.5, ad: 3.5 },
    abilities: [
      { name: "Overclocked Barrage", cost: 45, cooldown: 14, aim: "line", range: SKILLSHOT_RANGE, desc: "Hold to aim, release to fire a purple energy bolt (range 16). The first hero, minion or camp it hits is stunned for 2s, and you gain 40% attack speed (+15% per rank) with orbiting rings for 5s." },
      { name: "Phase Surge", cost: 40, cooldown: 13, desc: "Gain a burst of 35% move speed (+6% per rank) that fades over 3s." },
      { name: "Rift Canister", cost: 55, cooldown: 9, aim: "area", range: RIFT_RANGE, desc: "Hold to aim, release to lob a canister (range 24). It opens a radius 5 rift for 2s that damages and slows enemies by 40%." },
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
      { name: "Crimson Lunge", cost: 50, cooldown: 15, aim: "dash", range: DASH_DISTANCE, desc: "Hold to aim. Dash 11 units, slicing enemies. Hitting a hero, minion or camp grants a free second dash for 4s; cooldown starts afterwards." },
      { name: "Crimson Tempest", cost: 100, cooldown: 80, desc: "Ultimate (levels 6 / 12 / 18). Spin in a radius 7.5 whirlwind for heavy damage, healing 45 / 75 / 110 per hero, minion or camp hit." }
    ]
  },
  lyra: {
    name: "Lyra", title: "the Astral Weaver", role: "Ranged Control Mage", range: 10.5, melee: false,
    base: { hp: 480, mana: 300, regen: 8, ad: 40, as: .82, ms: 8.8 },
    growth: { hp: 64, mana: 35, regen: 0.9, ad: 2.2 },
    abilities: [
      { name: "Astral Lance", cost: 40, cooldown: 10, aim: "line", range: SKILLSHOT_RANGE, desc: "Passive: every lance hit on a hero or monster grants Astral Momentum (+1.5% move speed and +1.2 ability power per stack, max 50). Hold to aim, release to fire a piercing lance (range 16) dealing 38 + 20 per rank plus 75% of item power (AP)." },
      { name: "Gravity Snare", cost: 60, cooldown: 16, desc: "Draw an arcane circle (radius 5.5) around you. After 0.35s it detonates, damaging every enemy inside and stunning them for 2s." },
      { name: "Umbral Echo", cost: 50, cooldown: 18, desc: "Leave a Shadow Clone for 4s. Recast before it expires to blink back to it and gain 45% move speed for 2.5s." },
      { name: "Astral Collapse", cost: 100, cooldown: 80, desc: "Ultimate (levels 6 / 12 / 18). Detonate a radius 9 starburst for heavy AP-scaled damage and slow enemies for 2s." }
    ]
  }
});
const CHAMPION_IDS = Object.freeze(Object.keys(CHAMPIONS));

const STAT_LABELS = deepFreeze({
  ad: ["Attack Damage"], hp: ["Max HP"], as: ["Attack Speed", true], ms: ["Move Speed"], mana: ["Max Mana"],
  regen: ["Mana Regen/s"], lifesteal: ["Lifesteal", true], crit: ["Crit Chance", true], ap: ["Ability Power"]
});

// Offline fallback: the same 11 items that ship in items.json (5 Tier 1 components, 6 Tier 2 legendaries).
const DEFAULT_ITEMS = deepFreeze({
  riftsteel: { name: "Riftsteel Edge", code: "RE", icon: "sword", color: "#60a5fa", tier: 1, price: 350, buildsFrom: [], stats: { ad: 15, hp: 60 } },
  starlight: { name: "Starlight Prism", code: "SP", icon: "prism", color: "#a78bfa", tier: 1, price: 400, buildsFrom: [], stats: { ap: 45, mana: 120 } },
  pulsecoil: { name: "Pulse Coil", code: "PC", icon: "coil", color: "#2dd4bf", tier: 1, price: 350, buildsFrom: [], stats: { as: .2, mana: 60, regen: 2 } },
  titancore: { name: "Titan Core", code: "TC", icon: "core", color: "#f43f5e", tier: 1, price: 450, buildsFrom: [], stats: { hp: 260 } },
  drifttreads: { name: "Drift Treads", code: "DT", icon: "boots", color: "#a3e635", tier: 1, price: 300, buildsFrom: [], stats: { ms: 1 } },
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
  }
});
let ITEMS = DEFAULT_ITEMS;
let ITEM_IDS = Object.freeze(Object.keys(ITEMS));

const cleanText = (value, max = 60) => String(value).replace(/[<>&"]/g, "").slice(0, max);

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
    return normalizeItems(await response.json()) || DEFAULT_ITEMS;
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
const hasPassive = (hero, name) => !!hero.st && hero.st.items.some(id => ITEMS[id] && ITEMS[id].passive === name);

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
    reactor: `<circle cx="32" cy="32" r="23" fill="#24263a" stroke="${c}" stroke-width="3"/><circle cx="32" cy="32" r="15" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4"/><circle cx="32" cy="32" r="10" fill="url(#g)"/><path d="M32 4V16M32 48V60M4 32H16M48 32H60" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fff"/>`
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
  valid() {
    if (this.#items.length > MAX_ITEMS || !this.#items.every(id => ITEM_IDS.includes(id))) return false;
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

// Read-only mirror used by guests; the real Stats only live on the host.
function createStatsView(initial) {
  let data = initial;
  const view = { update: next => { data = next; }, rank: i => data.ranks[i], cd: i => data.cooldowns[i] };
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
  #a-ui .a-screen{position:absolute;inset:0;background:#0f0f17;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;pointer-events:auto}
  #a-ui h1{color:#8b5cf6;letter-spacing:6px;margin:0 0 12px} #a-ui h2{margin:0;color:#c4b5fd}
  #a-ui button{background:#1a1a28;color:#e5e7eb;border:1px solid #8b5cf6;padding:9px 22px;cursor:pointer;min-width:200px}
  #a-ui button:hover{background:#8b5cf6} #a-ui input[type=text]{background:#1a1a28;color:#fff;border:1px solid #444;padding:8px;text-transform:uppercase;width:90px}
  #a-ui .row{display:flex;gap:10px;align-items:center} #a-ui .grid{display:grid;grid-template-columns:repeat(4,110px);gap:10px}
  #a-ui .slot{height:90px;border:1px dashed #444;display:flex;align-items:center;justify-content:center;color:#777;text-align:center;font-size:12px}
  #a-ui .slot.on{border:1px solid #8b5cf6;color:#c4b5fd}
  #a-ui .a-select{justify-content:flex-start;overflow:auto;padding:16px;box-sizing:border-box}
  .a-select>*{flex-shrink:0} .a-cards{display:flex;flex-wrap:wrap;gap:18px;justify-content:center;margin-top:8px}
  .a-card{width:150px;box-sizing:border-box;background:#161622;border:2px solid #333348;border-radius:10px;padding:12px 10px 10px;cursor:pointer;text-align:center}
  .a-card.on{border-color:#8b5cf6;box-shadow:0 0 18px #8b5cf699}
  .a-portrait{width:120px;height:120px;margin:0 auto 8px;border-radius:50%;overflow:hidden;border:2px solid #8b5cf6;background:#0f0f17}
  .a-portrait svg{width:100%;height:100%;display:block}
  .a-card h3{margin:0 0 6px;color:#c4b5fd;font-size:16px} .a-tag{display:inline-block;border:1px solid #8b5cf6;color:#c4b5fd;font-size:11px;padding:2px 8px}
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
  .a-shopgrid{display:grid;grid-template-columns:repeat(3,210px);gap:10px;margin-top:8px}
  #a-ui #a-shop .a-shopgrid button{display:flex;gap:10px;align-items:center;min-width:0;padding:8px 10px;text-align:left;font-size:11px;line-height:1.5}
  #a-ui #a-shop button.off{opacity:.45}
  #a-shop button img{width:52px;height:52px;flex:none;pointer-events:none}
  #a-shop button b{display:block;font-size:12px} #a-shop button em{display:block;font-style:normal;color:#facc15;margin-bottom:2px}
  #a-shop .a-passive{display:block;color:#fcd34d;margin-top:3px} #a-shop .a-recipe{display:block;color:#9ca3af;margin-top:2px}
  #a-ui #a-shop #a-shopx{min-width:0;width:28px;height:28px;padding:0;font-size:20px;line-height:1}
  #a-hud #a-tip{position:absolute;display:none;transform:translateX(-50%);width:max-content;max-width:250px;font-size:12px;line-height:1.4;white-space:pre-line;z-index:7}
  .a-f{position:absolute;font-weight:bold;text-shadow:0 0 3px #000;transform:translate(-50%,-50%)}`;
  document.head.appendChild(css);
  const ui = document.createElement("div"); ui.id = "a-ui"; document.body.appendChild(ui);
  const screen = html => { ui.innerHTML = `<div class="a-screen">${html}</div>`; return ui.firstChild; };
  const net = { peer: null, role: "solo", guests: [], hostConn: null, started: false, inGame: false, onData: null, onClose: null };
  let lobbyBots = true, selectTimer = 0;

  function resetNetwork() {
    clearInterval(selectTimer);
    if (net.peer) net.peer.destroy();
    Object.assign(net, { peer: null, role: "solo", guests: [], hostConn: null, started: false, inGame: false, onData: null, onClose: null });
  }

  function menu() {
    const s = screen(`<h1>AETHER CORE</h1><button id=play>PLAY</button><button id=inv>INVENTORY</button><button id=set>SETTINGS</button>`);
    s.querySelector("#play").onclick = lobby; s.querySelector("#inv").onclick = inventory; s.querySelector("#set").onclick = settings;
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

  function buildRoster(humanCount, withBots) {
    const roster = [], teamCounts = [0, 0];
    for (let i = 0; i < humanCount; i++) {
      const team = i % 2;
      roster.push({ team, lane: i === 0 ? 0 : (i % 4 < 2 ? 1 : -1), human: true, seat: teamCounts[team]++ });
    }
    if (withBots) {
      const teamSize = Math.max(2, Math.ceil(humanCount / 2));
      for (const team of [0, 1]) {
        for (let botIndex = 0; teamCounts[team] < teamSize; botIndex++) {
          roster.push({ team, lane: botIndex % 2 ? -1 : 1, human: false, seat: teamCounts[team]++ });
        }
      }
    }
    return roster;
  }

  function championSelect({ roster, you }) {
    let choice = CHAMPION_IDS[0], lockedIn = false, launched = false;
    const isClient = net.role === "client", deadline = Date.now() + SELECT_SECONDS * 1000, picks = new Map();
    const cards = CHAMPION_IDS.map(id => {
      const champion = CHAMPIONS[id];
      return `<div class=a-card data-id=${id}><div class=a-portrait>${PORTRAITS[id]}</div><h3>${champion.name}</h3><span class=a-tag>${champion.role}</span></div>`;
    }).join("");
    const s = screen(`<h2>CHAMPION SELECT</h2><div id=timer></div><button id=lockin>Lock In / Enter Arena</button><div id=status></div><div class=a-cards>${cards}</div>`);
    s.classList.add("a-select");
    const cardElements = [...s.querySelectorAll(".a-card")], lockButton = s.querySelector("#lockin"), status = s.querySelector("#status");
    status.textContent = `You are on the ${roster[you].team === 0 ? "Blue" : "Red"} team.`;
    const highlight = () => cardElements.forEach(card => card.classList.toggle("on", card.dataset.id === choice));
    const sendPick = () => {
      if (isClient && net.hostConn && net.hostConn.open) net.hostConn.send({ type: "pick", champion: choice, locked: lockedIn });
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
        if (i === you) entry.champion = choice;
        else if (entry.human) entry.champion = picks.has(i) ? picks.get(i).champion : CHAMPION_IDS[Math.random() * CHAMPION_IDS.length | 0];
        else entry.champion = CHAMPION_IDS[(offset + botIndex++) % CHAMPION_IDS.length];
      });
      net.guests.forEach((conn, i) => { if (conn.open) conn.send({ type: "start", roster, you: i + 1, items: ITEMS }); });
      runGame({ roster, you });
    };
    const tick = () => {
      if (launched || net.inGame) return;
      const remaining = Math.max(0, deadline - Date.now());
      s.querySelector("#timer").textContent = `Auto-lock in ${Math.ceil(remaining / 1000)}s`;
      if (!remaining) lockIn();
      if (isClient || !lockedIn) return;
      const everyoneReady = net.guests.every((conn, i) => !conn.open || (picks.has(i + 1) && picks.get(i + 1).locked));
      if (everyoneReady || Date.now() > deadline + SELECT_GRACE_MS) launch();
    };
    cardElements.forEach(card => {
      card.onclick = () => {
        if (lockedIn) return;
        choice = card.dataset.id; highlight(); sendPick(); beep(520, .08, "triangle", .1);
      };
    });
    lockButton.onclick = () => { lockIn(); tick(); };
    if (isClient) {
      net.onData = null;
      net.onClose = () => {
        clearInterval(selectTimer);
        const overlay = screen(`<h1>HOST DISCONNECTED</h1><button>Return to menu</button>`);
        overlay.querySelector("button").onclick = () => location.reload();
      };
    } else {
      net.onData = (data, conn) => {
        const seat = net.guests.indexOf(conn) + 1;
        if (seat > 0 && data && data.type === "pick" && CHAMPION_IDS.includes(data.champion)) {
          picks.set(seat, { champion: data.champion, locked: !!data.locked }); tick();
        }
      };
      net.onClose = () => tick();
    }
    highlight(); sendPick();
    clearInterval(selectTimer); selectTimer = setInterval(tick, 200); tick();
  }

  function lobby() {
    const s = screen(`<h2>PLAY</h2><div class=row><button id=create>Create Lobby</button><input type=text id=code maxlength=6 placeholder=CODE><button id=join style="min-width:80px">Join</button></div>
      <label><input type=checkbox id=bots ${lobbyBots ? "checked" : ""}> Start Practice / Fill empty slots with bots</label><div id=info>Solo practice ready.</div><button id=go>START MATCH</button><button id=b>Back</button>`);
    const info = s.querySelector("#info");
    s.querySelector("#bots").onchange = e => { lobbyBots = e.target.checked; };
    s.querySelector("#b").onclick = () => { resetNetwork(); menu(); };
    s.querySelector("#go").onclick = () => {
      if (net.role === "client") { info.textContent = "Waiting for the host to start..."; return; }
      net.guests = net.guests.filter(conn => conn.open);
      net.role = net.guests.length ? "host" : "solo";
      net.started = true;
      const roster = buildRoster(net.guests.length + 1, lobbyBots);
      net.guests.forEach((conn, i) => conn.send({ type: "select", roster, you: i + 1 }));
      championSelect({ roster, you: 0 });
    };
    s.querySelector("#create").onclick = () => {
      if (!window.Peer) { info.textContent = "PeerJS unavailable; use practice mode."; return; }
      resetNetwork(); net.role = "host";
      const code = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.random() * 32 | 0]).join("");
      const showCount = () => { info.textContent = `Room code: ${code} (players: ${net.guests.length + 1})`; };
      net.peer = new Peer("aether-" + code);
      net.peer.on("open", showCount);
      net.peer.on("connection", conn => {
        conn.on("open", () => {
          if (net.started || net.guests.length >= MAX_GUESTS) { conn.close(); return; }
          net.guests.push(conn); showCount();
        });
        conn.on("data", data => { if (net.onData) net.onData(data, conn); });
        conn.on("close", () => {
          if (net.started) { if (net.onClose) net.onClose(conn); }
          else { net.guests = net.guests.filter(other => other !== conn); showCount(); }
        });
      });
      net.peer.on("error", () => { if (!net.started) info.textContent = "Lobby error, try again."; });
    };
    s.querySelector("#join").onclick = () => {
      const code = s.querySelector("#code").value.trim().toUpperCase();
      if (!window.Peer || code.length !== 6) { info.textContent = "Enter a 6-character code."; return; }
      resetNetwork(); net.role = "client";
      net.peer = new Peer(); info.textContent = "Connecting...";
      net.peer.on("open", () => {
        const conn = net.peer.connect("aether-" + code, { reliable: true });
        net.hostConn = conn;
        conn.on("open", () => { info.textContent = "Connected. Waiting for host..."; });
        conn.on("data", data => {
          if (data && data.type === "select") {
            if (!net.started) { net.started = true; championSelect(data); }
          } else if (data && data.type === "start") {
            if (!net.inGame) { adoptItems(data.items); net.started = true; runGame(data); }
          } else if (net.onData) net.onData(data, conn);
        });
        conn.on("close", () => {
          if (net.started) { if (net.onClose) net.onClose(conn); }
          else info.textContent = "Lobby closed or full.";
        });
      });
      net.peer.on("error", () => { if (!net.started) info.textContent = "Could not reach that lobby."; });
    };
  }

  function runGame({ roster, you }) {
    clearInterval(selectTimer); net.inGame = true;
    const isClient = net.role === "client", isHost = net.role === "host";
    const W = 180, CORE_X = 165, GUARD_X = 142, FOUNTAIN_X = 162, FOUNTAIN_RADIUS = 12, MINION_START = 150;
    const laneZ = x => 18 + 54 * (1 - (x / 180) ** 2);
    const edgeZ = x => 14 + 84 * Math.max(0, 1 - (x / 185) ** 2);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const colorOf = team => (team === 0 ? 0x22d3ee : team === 1 ? 0xef4444 : 0xa3e635);
    const hex = color => "#" + color.toString(16).padStart(6, "0");
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const sideOf = team => (team === 0 ? -1 : 1);
    const teamName = team => (team === 0 ? "BLUE" : "RED");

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
        ribbon(lanePoints, 9, .08, stone, 9);
        for (const side of [-1, 1]) {
          const approach = Array.from({ length: 9 }, (_, i) => ({ x: side * (CORE_X - 15 * i / 8), z: lane * laneZ(side * MINION_START) * i / 8 }));
          ribbon(approach, 7, .05, stone, 9);
        }
      }

      const runes = new THREE.MeshBasicMaterial({ map: runeTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      for (const side of [-1, 1]) {
        const border = [], cap = [];
        for (let x = -184; x <= 184; x += 4) border.push({ x, z: side * (edgeZ(x) - 1.4) });
        for (let z = -13; z <= 13; z += 2) cap.push({ x: side * 184, z });
        ribbon(border, 2.4, .12, runes, 9); ribbon(cap, 2.4, .13, runes, 9);
      }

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

      const brushSpots = [[0, 18], [24, 0], [0, 56], [28, 60], [58, 46], [96, 36]];
      const blades = [], placed = new Set();
      for (const [bx, bz] of brushSpots) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = bx * sx, z = bz * sz, key = `${x},${z}`;
        if (placed.has(key)) continue;
        placed.add(key);
        for (let k = 0; k < 34; k++) {
          const angle = Math.random() * 6.29, radius = Math.sqrt(Math.random()) * 4.2, height = .8 + Math.random() * .8;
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
    let nextId = 1, shake = 0, player = null, eventQueue = [], bannerTimer = 0, snapshotCount = 0;
    let bannerQueue = [], bannerBusy = false, bannerShownAt = 0;
    const unitById = new Map(), camps = [], heroes = [], cores = [];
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
      damage: (targetId, sourceId, amount, crit, x, z, color) => {
        const target = unitById.get(targetId); if (target) target.flash = .08;
        if (sourceId === player.id || targetId === player.id) floatText(x, z, Math.round(amount) + (crit ? "!" : ""), crit ? "#fbbf24" : targetId === player.id ? "#f87171" : "#fff");
        burst(x, 1.6, z, color, 3, 4);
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
      momentum: (heroId, x, z, stacks) => { if (heroId === player.id) floatText(x, z, `Astral Momentum x${stacks}`, "#c4b5fd", 4.5); }
    };
    const emit = (name, ...args) => {
      if (!document.hidden) effects[name](...args);
      if (isHost) eventQueue.push([name, ...args]);
    };

    function createModel(kind, team, ranged, champion) {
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
      } else {
        const hide = paint(0x4d7c0f, .15), horn = paint(0xe7e5c4, .1);
        rig.hips = pivot(model, 0, 1.5, 0);
        part(rig.hips, geo("Dodecahedron", 1.25, 0), hide).scale.set(1.05, .85, 1.3);
        for (let k = 0; k < 4; k++) part(rig.hips, geo("Cone", .24, .8, 4), accent, 0, 1.12 - Math.abs(k - 1.5) * .14, .75 - k * .5);
        rig.head = pivot(rig.hips, 0, .35, 1.55);
        part(rig.head, geo("Dodecahedron", .72, 0), hide);
        part(rig.head, geo("Box", .7, .3, .55), dark, 0, -.35, .4);
        for (const side of [-1, 1]) {
          const hornMesh = part(rig.head, geo("Cone", .2, 1.25, 5), horn, side * .65, .65, .1);
          hornMesh.rotation.set(.35, 0, -side * .75);
          part(rig.head, geo("Box", .16, .1, .1), sharedBasic(0xfde047), side * .27, .12, .66, false);
        }
        rig.legs = [[-.8, .75], [.8, .75], [-.8, -.8], [.8, -.8]].map(([x, z]) => {
          const leg = pivot(rig.hips, x, -.35, z);
          part(leg, geo("Box", .46, 1.1, .5), hide, 0, -.55, 0);
          part(leg, geo("Box", .52, .2, .66), dark, 0, -1.06, .1);
          return leg;
        });
        height = 4;
      }
      return { model, materials, rig, h: height };
    }

    function spawn(kind, team, x, z, props = {}, id = null) {
      const root = new THREE.Group(), visual = createModel(kind, team, props.ranged, props.champion);
      root.add(visual.model); root.position.set(x, 0, z); scene.add(root);
      const facing = team === 0 ? Math.PI / 2 : -Math.PI / 2;
      visual.model.rotation.y = facing;
      const unit = {
        id: id === null ? nextId++ : id, kind, team, x, z, prevX: x, prevZ: z, netX: x, netZ: z, facing, vel: 0, stride: Math.random() * 6,
        r: 1, maxHp: props.hp || 1, hp: props.hp || 1, dmg: 0, range: 0, cd: 0, rate: 1, speed: 0, slow: 0, knifeSlow: 0, stun: 0,
        marks: {}, markTime: 0, markMesh: null, stunMesh: null, shieldMesh: null, cleave: 0, spin: 0, dashFx: 0,
        kick: 0, aim: 0, flash: 0, flashing: false, aimId: 0, burn: null, lateral: 0, root, ...visual, ...props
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
    const nearest = (from, range, predicate = () => true) => {
      let best = null, bestDistance = range;
      for (const other of units) {
        if (!hostile(from, other) || !predicate(other)) continue;
        const d = dist(from, other) - other.r;
        if (d < bestDistance) { bestDistance = d; best = other; }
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
    const keepInArena = unit => {
      unit.x = clamp(unit.x, -W, W);
      const limit = edgeZ(unit.x) - 1.5; unit.z = clamp(unit.z, -limit, limit);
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
    }

    function hurt(target, amount, source, crit = false, ability = false) {
      if (target.dead || over || !open(target)) return 0;
      const dealt = Math.min(amount, hpOf(target));
      if (target.st) target.st.hit(amount); else target.hp -= amount;
      if (target.kind === "hero") target.recall = 0;
      if (target.kind === "camp" && source && source.kind === "hero") target.aggro = source;
      if (source && source.b && source.b.ult > 0) source.st.heal(amount * .5);
      if (source && !source.dead && target.marks[source.id] > 0) source.st.heal(dealt * MARK_HEAL);
      emit("damage", target.id, source ? source.id : 0, amount, crit, target.x, target.z, colorOf(target.team));
      if (source && source.kind === "hero" && !source.dead) heroHitEffects(source, target, ability);
      if (hpOf(target) <= 0) kill(target, source);
      return dealt;
    }

    function applyStun(target, duration) {
      if (target.dead || isStructure(target) || !open(target)) return;
      target.stun = Math.max(target.stun, duration);
      if (target.kind === "hero") { target.recall = 0; target.dash = null; endDashCharge(target); }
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
      const color = colorOf(target.team);
      if (target.kind === "tower" || target.kind === "core") {
        emit("shake", 1.4); emit("ring", target.x, target.z, 14, color, .9);
        emit("burst", target.x, 4, target.z, color, 40, 14); emit("sound", 90, .6, "sawtooth", .3, -50);
        if (target.kind === "tower") emit("announce", `${teamName(target.team)} ${target.label} DESTROYED!`, color);
      } else emit("burst", target.x, 1, target.z, color, 12, 7);
      if (target.kind === "hero") {
        emit("shake", .5); target.deaths++; target.respawn = 5 + target.st.level * 1.5;
        announceHeroKill(target, source);
        target.root.visible = false; target.target = null; target.moveTo = null; target.recall = 0;
        target.dash = null; target.b.edge = 0; endDashCharge(target);
        if (target.b.echo > 0) { target.b.echo = 0; target.st.setCd(2, target.echoCooldown); }
        target.b.blink = 0; target.b.surge = 0; target.b.rush = 0; target.stun = 0; target.burn = null;
        target.marks = {}; target.markTime = 0; target.slow = 0; target.knifeSlow = 0;
        emit("sound", 200, .4, "sawtooth", .2, -150);
      }
      const gold = { minion: 22, camp: 75, hero: 300, tower: 150, core: 0 }[target.kind] || 0;
      const xp = { minion: 42, camp: 90, hero: 200, tower: 100 }[target.kind] || 0;
      if (source && source.kind === "hero") {
        source.st.gain(gold); emit("reward", target.x, target.z, gold);
        if (target.kind === "minion" || target.kind === "camp") source.cs++;
        if (target.kind === "hero") source.kills++;
        if (target.kind === "camp") { source.b.ad = 30; source.st.heal(source.st.maxHp * .15); emit("ring", source.x, source.z, 4, 0xa3e635, .6); }
      }
      const nearby = heroes.filter(hero => hero.team !== target.team && !hero.dead && dist(hero, target) < 30);
      nearby.forEach(hero => {
        if (hero.st.addXp(xp / nearby.length)) { emit("ring", hero.x, hero.z, 6, 0xfacc15, .8); emit("sound", 660, .3, "triangle", .2, 400); }
      });
      if (target.kind === "camp") { const camp = camps.find(c => c.unit === target); if (camp) camp.timer = 60; }
      if (target.kind === "core") finish(target.team === 0 ? 1 : 0);
      if (target.kind !== "hero") removeUnit(target);
    }

    function attack(unit, target) {
      unit.cd = 1 / unit.rate; faceToward(unit, target.x, target.z); emit("swing", unit.id);
      if (unit.melee) {
        emit("slash", unit.x, unit.z, target.x, target.z, unit.kind === "minion" ? colorOf(unit.team) : 0xffffff);
        emit("burst", target.x, 1.4, target.z, 0xffffff, 3, 4);
        hurt(target, unit.dmg, unit);
      } else shoot(unit, target, unit.dmg, unit.kind === "tower" ? colorOf(unit.team) : 0xfde68a, false, unit.kind === "tower" ? 34 : 24);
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
    for (const [campX, campZ] of [[-42, 0], [42, 0], [0, 38], [0, -38], [-75, 22], [-75, -22], [75, 22], [75, -22]]) {
      const camp = { timer: 0, unit: null };
      camp.make = () => { camp.unit = spawn("camp", 2, campX, campZ, { hp: 550, r: 1.6, dmg: 28, range: 3, rate: 1, melee: true, speed: 5, home: { x: campX, z: campZ } }); };
      camp.make(); camps.push(camp);
    }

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

    // Soft push away from nearby allied minions, mostly sideways, so a wave spreads across the lane instead of stacking.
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
      let foe = unit.focus && !unit.focus.dead && open(unit.focus) && dist(unit, unit.focus) - unit.focus.r < MINION_AGGRO + 2 ? unit.focus : null;
      unit.scan -= dt;
      if (unit.scan <= 0 || (unit.focus && !foe)) {
        unit.scan = .3;
        if (!foe || foe.kind !== "minion") foe = nearest(unit, MINION_AGGRO, e => e.kind === "minion") || nearest(unit, MINION_AGGRO, open);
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
      const orbit = pivot(hero.root, 0, 1.9, 0);
      for (let k = 0; k < 3; k++) {
        const band = part(orbit, geo("Torus", 1.55, .07, 6, 32), sharedBasic(0xa855f7, .85, true), 0, 0, 0, false);
        band.rotation.set(Math.PI / 2 + (k - 1) * .65, k * 1.05, 0);
      }
      const aura = pivot(hero.root, 0, 0, 0);
      const flame = part(aura, geo("Cylinder", 1.15, 1.7, 3.8, 16, 1, true), sharedBasic(0xdc2626, .2, true), 0, 1.9, 0, false);
      flatRing(aura, 1.8, 2.3, sharedBasic(0x9333ea, .75, true), .25);
      const orbs = Array.from({ length: 6 }, (_, i) => part(aura, geo("Sphere", .17, 8, 8), sharedBasic(i % 2 ? 0xf43f5e : 0xa855f7, .95, true), 0, 1, 0, false));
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
      hero.visuals = { orbit, aura, flame, orbs, recall, segments, beam, edge, ghostTimer: 0, trailTimer: 0, sparkTimer: 0, momentumTimer: 0, clone: null };
    }

    roster.forEach(entry => {
      const side = sideOf(entry.team), offsetZ = [0, 4, -4][entry.seat % 3];
      const champion = CHAMPION_IDS.includes(entry.champion) ? entry.champion : "vexar", kit = CHAMPIONS[champion];
      const hero = spawn("hero", entry.team, side * FOUNTAIN_X, offsetZ, {
        r: 1, champion, range: kit.range, st: new Stats(champion), isBot: !entry.human, lane: entry.lane, kills: 0, deaths: 0, cs: 0, respawn: 0,
        melee: kit.melee, recall: 0, rate: 1, dmg: 0, target: null, targetId: 0, moveTo: null, retreat: false, input: { x: 0, z: 0 },
        dash: null, chargeCooldown: 0, echoCooldown: 0, wantedItem: null, surgeCd: 0, phaseCount: 0, streak: { count: 0, last: -999 }
      });
      hero.b = {
        as: 0, asM: 0, ms: 0, msM: 0, ult: 0, ultAs: 0, ultMs: 0, ad: 0, edge: 0, edgeRank: 0, charge: 0,
        momentum: 0, echo: 0, echoX: 0, echoZ: 0, blink: 0, surge: 0, rush: 0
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
      return (hero.st.ms * multiplier + (hero.b.rush > 0 ? RUSH_SPEED : 0)) * slowFactor(hero);
    };
    const apOf = hero => hero.st.ap + hero.b.momentum * MOMENTUM_AP;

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
        hero.b.ult = 7; hero.b.ultAs = [0, .5, .8, 1.2][rank]; hero.b.ultMs = [0, .4, .5, .6][rank];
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
        hero.dash = { dx: aim.x, dz: aim.z, left: DASH_DISTANCE, hits: new Set(), damage: 45 + 22 * rank + hero.st.ad * .55, canReset: !recast, cooldown };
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
          hero.b.echo = 0; hero.b.blink = ECHO_SPEED_TIME;
          emit("burst", hero.x, 1.5, hero.z, 0x7c3aed, 30, 12); emit("ring", hero.x, hero.z, 5, 0xa78bfa, .5);
          emit("shake", .3); emit("sound", 480, .3, "triangle", .16, 500);
          return;
        }
        hero.b.echo = ECHO_TIME; hero.b.echoX = hero.x; hero.b.echoZ = hero.z; hero.echoCooldown = cooldown; hero.st.setCd(2, 0);
        emit("ring", hero.x, hero.z, 3, 0x7c3aed, .5); emit("burst", hero.x, 1.5, hero.z, 0x7c3aed, 16, 8); emit("sound", 300, .3, "sine", .15, -120);
      },
      (hero, rank) => {
        const damage = 100 + 90 * rank + apOf(hero);
        for (const enemy of units) {
          if (!hostile(hero, enemy) || !open(enemy) || dist(hero, enemy) - enemy.r > NOVA_RADIUS) continue;
          hurt(enemy, damage, hero, false, true);
          if (!enemy.dead && !isStructure(enemy)) enemy.slow = 2;
        }
        emit("nova", hero.x, hero.z, NOVA_RADIUS); emit("shake", .8); emit("sound", 150, .7, "sawtooth", .22, 450);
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
      castTable[hero.champion][slot](hero, rank, tx, tz, { cooldown, recast });
    }

    function dashStep(hero, dt) {
      const dash = hero.dash, travel = Math.min(dash.left, DASH_SPEED * dt), fromX = hero.x, fromZ = hero.z;
      hero.x += dash.dx * travel; hero.z += dash.dz * travel; keepInArena(hero); dash.left -= travel;
      for (const enemy of units) {
        if (!hostile(hero, enemy) || !open(enemy) || dash.hits.has(enemy)) continue;
        if (segmentDistance(enemy, fromX, fromZ, hero.x, hero.z) > enemy.r + DASH_WIDTH) continue;
        dash.hits.add(enemy);
        emit("slash", fromX, fromZ, enemy.x, enemy.z, 0xff1744);
        hurt(enemy, dash.damage, hero, false, true);
        if (dash.canReset && !isStructure(enemy)) {
          dash.canReset = false; hero.b.charge = DASH_CHARGE_TIME; hero.chargeCooldown = dash.cooldown; hero.st.setCd(2, 0);
        }
      }
      if (dash.left <= .001) hero.dash = null;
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
      let damage = stats.ad * (hero.b.ad > 0 ? 1.15 : 1);
      if (empowered) {
        const rank = hero.b.edgeRank;
        damage = damage * (1.85 + .12 * (rank - 1)) + 15 + 12 * rank; hero.b.edge = 0;
      } else if (crit) damage *= hasPassive(hero, "Overlord") ? OVERLORD_CRIT : CRIT_MULTIPLIER;
      if (hasPassive(hero, "Heavy Impact")) damage += HEAVY_IMPACT_DAMAGE;
      hero.cd = 1 / attackSpeedOf(hero); faceToward(hero, target.x, target.z); emit("swing", hero.id);
      const phaseBolt = () => {
        if (!hasPassive(hero, "Phase Bolt") || ++hero.phaseCount % 3) return;
        shoot(hero, target, stats.ad * PHASE_BOLT_RATIO, 0x22d3ee, false, 46);
        emit("sound", 900, .06, "triangle", .08, -300);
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
        phaseBolt();
        return;
      }
      const shotColor = hero.champion === "lyra" ? 0x67e8f9 : hero.b.as > 0 ? 0xe879f9 : 0xa78bfa;
      const main = shoot(hero, target, damage, shotColor, crit);
      main.refund = AUTO_MANA; main.basic = true;
      if (hero.b.as > 0) shoot(hero, target, damage * .3, 0xf0abfc, false, 40).basic = true;
      emit("sound", crit ? 700 : 520, .06, "square", .08, -200);
      phaseBolt();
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
        if (hero.b.echo > 0 && stats.hp < stats.maxHp * .4) cast(hero, 2);
        else if (hero.b.echo <= 0 && isHero && stats.hp < stats.maxHp * .75 && gap < 9) cast(hero, 2);
        if ((isHero || stats.mana > stats.maxMana * .6) && gap < SKILLSHOT_RANGE - 3) cast(hero, 0, foe.x, foe.z);
        if (gap < SNARE_RADIUS - 1 && (isHero || stats.mana > stats.maxMana * .7)) cast(hero, 1);
        if (isHero && gap < NOVA_RADIUS - 2) cast(hero, 3);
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
      if (stats.buy(hero.wantedItem)) hero.wantedItem = null;
      if (stats.hp < stats.maxHp * .35) hero.retreat = true;
      if (hero.retreat) {
        if (hero.champion === "lyra" && hero.b.echo > 0) cast(hero, 2);
        if (dist(hero, home) > 5) moveToward(hero, home.x, home.z, moveSpeedOf(hero), dt);
        if (stats.hp >= stats.maxHp * .9) hero.retreat = false;
        return;
      }
      const foe = nearest(hero, 13, e => e.kind === "hero") || nearest(hero, 13, e => (e.kind === "minion" || e.kind === "tower" || e.kind === "core") && open(e));
      if (foe) {
        const d = dist(hero, foe);
        if (d - foe.r > hero.range - (hero.melee ? .4 : 1)) moveToward(hero, foe.x, foe.z, moveSpeedOf(hero), dt);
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
        if (dist(hero, hero.target) - hero.target.r > hero.range) moveToward(hero, hero.target.x, hero.target.z, moveSpeedOf(hero), dt);
        else {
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
      for (const key of ["as", "ms", "ult", "ad", "edge", "blink", "surge", "rush"]) hero.b[key] = Math.max(0, hero.b[key] - dt);
      hero.surgeCd = Math.max(0, hero.surgeCd - dt);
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
      if (hero.dead || over) return;
      if (command.name === "move" && pointValid) {
        hero.moveTo = { x: clamp(command.x, -W, W), z: clamp(command.z, -98, 98) };
        hero.target = null; hero.recall = 0;
      }
      if (command.name === "target") {
        const target = unitById.get(command.id);
        if (target && hostile(hero, target) && open(target)) { hero.target = target; hero.moveTo = null; hero.recall = 0; }
      }
      if (command.name === "recall" && !onPad(hero) && hero.recall <= 0 && !hero.dash && hero.stun <= 0) {
        hero.recall = RECALL_TIME; hero.target = null; hero.moveTo = null;
        emit("sound", 240, .5, "sine", .12, 300);
      }
    }
    const issue = command => {
      if (!isClient) handleCommand(player, command);
      else if (net.hostConn && net.hostConn.open) net.hostConn.send({ type: "command", ...command });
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
        if (!hostile(player, unit)) continue;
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
      if (key === " ") spaceTargetId = 0;
      if (aiming && aiming.key === key) { const { slot } = aiming; aiming = null; castAtCursor(slot); }
    });
    addEventListener("blur", () => { Object.keys(keys).forEach(key => { keys[key] = false; }); aiming = null; spaceTargetId = 0; });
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
      <div id=a-tip class=p></div>`;
    const barCanvas = document.createElement("canvas");
    barCanvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    hud.insertBefore(barCanvas, hud.firstChild);
    const barCtx = barCanvas.getContext("2d"), barVector = new THREE.Vector3();
    const $h = selector => hud.querySelector(selector);
    const shopEl = $h("#a-shop"), shopBody = $h("#a-shopbody"), minimap = $h("#a-mm"), miniCtx = minimap.getContext("2d"), tooltip = $h("#a-tip"), bannerEl = $h("#a-announce");
    const abilitySlots = [...hud.querySelectorAll(".a-slot")], itemSlots = [...hud.querySelectorAll(".a-item")];
    let shopButtons = [];
    const openShop = () => { if (!player.dead && onPad(player)) shopEl.style.display = "block"; };
    const closeShop = () => { shopEl.style.display = "none"; };
    $h("#a-shopx").onclick = e => { e.currentTarget.blur(); closeShop(); };
    $h("#a-shopbtn").onclick = e => {
      e.currentTarget.blur();
      if (player.dead || over) return;
      if (onPad(player)) { if (shopEl.style.display === "block") closeShop(); else openShop(); }
      else floatText(player.x, player.z, "Shop only at the fountain", "#fbbf24", 4, true);
    };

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

    const shopButtonMarkup = id => {
      const item = ITEMS[id];
      const passive = item.passive ? `<span class=a-passive>${item.passive}: ${item.passiveText}</span>` : "";
      const recipe = item.buildsFrom.length ? `<span class=a-recipe>${recipeText(item)}</span>` : "";
      return `<button data-b="${id}"><img src="${itemIconUri(id)}" alt="" draggable="false"><span><b style="color:${item.color}">${item.name}</b><em>${item.price}g</em>${describeStats(item).join("<br>")}${passive}${recipe}</span></button>`;
    };
    // Tier 1 components first, then the Tier 2 legendaries that are crafted from them.
    function rebuildShop() {
      shopBody.innerHTML = [[1, "TIER 1 · COMPONENTS"], [2, "TIER 2 · LEGENDARY ITEMS"]].map(([tier, title]) => {
        const ids = ITEM_IDS.filter(id => ITEMS[id].tier === tier);
        return ids.length ? `<div class=a-tier>${title}</div><div class=a-shopgrid>${ids.map(shopButtonMarkup).join("")}</div>` : "";
      }).join("");
      shopButtons = [...shopEl.querySelectorAll("button[data-b]")];
      shopButtons.forEach(button => {
        button.onclick = () => {
          button.blur();
          const id = button.dataset.b, stats = player.st, plan = craftPlan(stats.items, id);
          if (stats.gold >= plan.cost && stats.items.length - plan.used.length < MAX_ITEMS && onPad(player) && !player.dead) beep(700, .1, "triangle");
          issue({ name: "buy", item: id });
        };
      });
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
        barVector.set(unit.x, unit.h + .8, unit.z).project(camera);
        if (barVector.z >= 1 || barVector.z < -1 || Math.abs(barVector.x) > 1.15 || Math.abs(barVector.y) > 1.15) continue;
        const barWidth = (widths[unit.kind] || 44) * scale, barHeight = (unit.kind === "hero" ? 9 : 6) * scale;
        const x = (barVector.x * .5 + .5) * w - barWidth / 2, y = (-barVector.y * .5 + .5) * h;
        const fill = unit === player ? "#22d3ee" : unit.team === player.team ? "#22c55e" : unit.team === 2 ? "#facc15" : "#dc143c";
        barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, y - 1.5, barWidth + 3, barHeight + 3);
        barCtx.fillStyle = "#1c1d27"; barCtx.fillRect(x, y, barWidth, barHeight);
        barCtx.fillStyle = fill; barCtx.fillRect(x, y, barWidth * hp / max, barHeight);
        barCtx.fillStyle = "rgba(255,255,255,.2)"; barCtx.fillRect(x, y, barWidth * hp / max, barHeight * .35);
        if (barWidth / (max / SEGMENT_HP) >= 3) {
          barCtx.fillStyle = "rgba(0,0,0,.8)";
          for (let v = SEGMENT_HP; v < max; v += SEGMENT_HP) barCtx.fillRect(x + barWidth * v / max - .5, y, 1, barHeight);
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

    function drawMinimap() {
      minimap.style.transform = `scale(${cfg.mini})`;
      const mapX = x => (x + 185) / 370 * 200, mapZ = z => (z + 98) / 196 * 120;
      miniCtx.clearRect(0, 0, 200, 120); miniCtx.beginPath();
      outline.forEach((p, i) => (i ? miniCtx.lineTo(mapX(p[0]), mapZ(p[1])) : miniCtx.moveTo(mapX(p[0]), mapZ(p[1]))));
      miniCtx.closePath(); miniCtx.strokeStyle = "#8b5cf6"; miniCtx.lineWidth = 1; miniCtx.stroke();
      miniCtx.strokeStyle = "#3b3d55"; miniCtx.lineWidth = 2;
      for (const lane of [-1, 1]) {
        miniCtx.beginPath();
        for (let x = -CORE_X; x <= CORE_X; x += 15) miniCtx[x === -CORE_X ? "moveTo" : "lineTo"](mapX(x), mapZ(lane * laneZ(x)));
        miniCtx.stroke();
      }
      for (const unit of units) {
        if (unit.dead) continue;
        miniCtx.fillStyle = hex(colorOf(unit.team));
        const size = unit.kind === "core" ? 7 : unit.kind === "tower" ? 5 : unit.kind === "hero" ? 6 : unit.kind === "camp" ? 4 : 2.5;
        miniCtx.fillRect(mapX(unit.x) - size / 2, mapZ(unit.z) - size / 2, size, size);
      }
      miniCtx.strokeStyle = "#fff"; miniCtx.lineWidth = 1; miniCtx.strokeRect(mapX(player.x) - 4, mapZ(player.z) - 4, 8, 8);
    }

    function updateHud() {
      const stats = player.st, hpNow = clamp(stats.hp, 0, stats.maxHp), manaNow = clamp(stats.mana, 0, stats.maxMana);
      $h("#lv").textContent = stats.level;
      $h("#hpb").style.width = clamp(hpNow / stats.maxHp * 100, 0, 100) + "%"; $h("#hpt").textContent = `${Math.ceil(hpNow)} / ${Math.round(stats.maxHp)}`;
      $h("#mpb").style.width = clamp(manaNow / stats.maxMana * 100, 0, 100) + "%"; $h("#mpt").textContent = `${Math.ceil(manaNow)} / ${Math.round(stats.maxMana)}`;
      $h("#xpb").style.width = (stats.level >= 20 ? 100 : stats.xp / stats.need * 100) + "%";
      $h("#kda").textContent = `K ${player.kills}  D ${player.deaths}  CS ${player.cs}`;
      $h("#gold").textContent = `Gold ${Math.floor(stats.gold)}`;
      const minutes = String(Math.floor(time / 60)).padStart(2, "0"), seconds = String(Math.floor(time % 60)).padStart(2, "0");
      $h("#a-top").textContent = `${minutes}:${seconds}` + (locked ? "   TAMPER LOCK" : "") + (player.dead ? `   Respawn ${Math.ceil(Math.max(0, player.respawn))}s` : "");

      abilitySlots.forEach((slotEl, i) => {
        const box = slotEl.querySelector(".a-ab"), rank = stats.rank(i), maxRank = i === 3 ? 3 : 6, cooldown = stats.cd(i);
        box.querySelector(".k").textContent = [binds.s1, binds.s2, binds.s3, binds.s4][i].toUpperCase();
        box.querySelector(".pips").textContent = "●".repeat(rank) + "○".repeat(maxRank - rank);
        const overlay = box.querySelector(".cd"); overlay.style.display = cooldown > 0 ? "block" : "none"; overlay.textContent = Math.ceil(cooldown);
        box.style.opacity = rank ? 1 : .45;
        slotEl.querySelector(".plus").style.display = (i < 3 ? stats.sp > 0 && rank < 6 : stats.up > 0 && rank < 3) ? "block" : "none";
        const badge = box.querySelector(".badge");
        const recast = i === 2 ? recastTime(player) : 0;
        const armed = (i === 1 && player.champion === "kaelen" && player.b.edge > 0) || recast > 0;
        box.classList.toggle("armed", armed);
        if (recast > 0) {
          badge.style.display = "block";
          badge.textContent = player.champion === "kaelen" ? `2x ${recast.toFixed(1)}s` : `${recast.toFixed(1)}s`;
        } else if (i === 0 && player.champion === "lyra" && player.b.momentum > 0) {
          badge.style.display = "block"; badge.textContent = `x${player.b.momentum}`;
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
      shopButtons.forEach(button => {
        const id = button.dataset.b;
        if (!ITEMS[id]) return;
        const plan = craftPlan(equipped, id), slotFree = equipped.length - plan.used.length < MAX_ITEMS;
        button.classList.toggle("off", !(atPad && slotFree && stats.gold >= plan.cost));
        const priceEl = button.querySelector("em"), label = plan.used.length ? `${plan.cost}g (${plan.used.length} owned)` : `${ITEMS[id].price}g`;
        if (priceEl.dataset.v !== label) { priceEl.dataset.v = label; priceEl.textContent = label; }
      });
      if (!atPad) closeShop();
    }

    function showOverlay(title) {
      const overlay = document.createElement("div"); overlay.className = "a-screen"; overlay.style.zIndex = 20;
      overlay.innerHTML = `<h1>${title}</h1><button>Return to menu</button>`;
      overlay.querySelector("button").onclick = () => location.reload(); ui.appendChild(overlay);
    }

    function finish(winner) {
      if (over) return;
      over = true; winnerTeam = winner;
      setTimeout(() => showOverlay(winner === player.team ? "VICTORY" : "DEFEAT"), 1500);
    }

    function step(dt) {
      time += dt; waveTimer -= dt;
      if (waveTimer <= 0) { waveTimer += WAVE_GAP; spawnWave(); }
      camps.forEach(camp => { if (camp.unit.dead) { camp.timer -= dt; if (camp.timer <= 0) camp.make(); } });
      if (!locked && !heroes.every(hero => hero.st.valid())) { locked = true; emit("tamper"); }
      if (!player.isBot) player.input = readMovement();
      if (keys[" "] && spaceTargetId) lockHovered();

      for (const unit of units) {
        if (over) break;
        if (unit.dead && unit.kind !== "hero") continue;
        unit.cd -= dt; unit.slow = Math.max(0, unit.slow - dt); unit.knifeSlow = Math.max(0, unit.knifeSlow - dt); unit.stun = Math.max(0, unit.stun - dt);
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
          const target = unit.aggro && !unit.aggro.dead && dist(unit.home, unit.aggro) < 18 ? unit.aggro : null;
          if (target) {
            if (dist(unit, target) > unit.range) moveToward(unit, target.x, target.z, unit.speed, dt);
            else if (unit.cd <= 0) attack(unit, target);
          } else {
            unit.aggro = null; moveToward(unit, unit.home.x, unit.home.z, unit.speed, dt);
            unit.hp = Math.min(unit.maxHp, unit.hp + 40 * dt);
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
              hurt(e, 8 + 7 * zone.rank + zone.src.st.ad * .12, zone.src, false, true); e.slow = .4;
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

    const round = value => Math.round(value * 100) / 100;
    const shotShape = p => (p.knife ? 1 : p.bolt ? 2 : p.lance ? 3 : 0);
    function broadcast() {
      const snapshot = {
        type: "snapshot", time: round(time), locked, winner: winnerTeam,
        units: units.map(u => [u.id, u.kind, u.team, round(u.x), round(u.z), round(u.facing), Math.round(hpOf(u) * 10) / 10, maxOf(u), u.ranged ? 1 : 0, u.aimId, round(u.stun), round(u.markTime), open(u) ? 1 : 0]),
        heroes: heroes.map(h => ({
          stats: h.st.snapshot(), dead: !!h.dead, respawn: round(h.respawn), kills: h.kills, deaths: h.deaths, cs: h.cs,
          recall: round(h.recall), targetId: h.targetId, buffs: { ...h.b }
        })),
        shots: projectiles.map(p => [p.id, round(p.x), round(p.y), round(p.z), p.color, p.size, shotShape(p), round(p.angle || 0)]),
        zones: zones.map(z => [z.id, z.kind || 0, round(z.x), round(z.z), z.r]),
        events: eventQueue
      };
      if (snapshotCount++ % 40 === 0) snapshot.items = ITEMS;
      eventQueue = [];
      net.guests.forEach(conn => { if (conn.open) conn.send(snapshot); });
    }

    function applySnapshot(data) {
      if (data.items && adoptItems(data.items)) rebuildShop();
      time = data.time; locked = data.locked;
      const seen = new Set();
      for (const [id, kind, team, x, z, facing, hp, maxHp, ranged, aimId, stun, markTime, isOpen] of data.units) {
        seen.add(id);
        const unit = unitById.get(id) || spawn(kind, team, x, z, { ranged: !!ranged, r: kind === "camp" ? 1.6 : .8 }, id);
        unit.netX = x; unit.netZ = z; unit.facing = facing; unit.aimId = aimId;
        unit.stun = stun || 0; unit.markTime = markTime || 0; unit.netOpen = isOpen !== 0;
        if (!unit.st) { unit.hp = hp; unit.maxHp = maxHp; }
      }
      units = units.filter(unit => {
        if (seen.has(unit.id)) return true;
        unit.dead = true; removeUnit(unit); return false;
      });
      data.heroes.forEach((info, i) => {
        const hero = heroes[i];
        hero.st.update(info.stats);
        Object.assign(hero, { dead: info.dead, respawn: info.respawn, kills: info.kills, deaths: info.deaths, cs: info.cs, recall: info.recall, targetId: info.targetId });
        Object.assign(hero.b, info.buffs);
        hero.root.visible = !info.dead;
      });
      for (const unit of units) {
        if (Math.hypot(unit.netX - unit.x, unit.netZ - unit.z) > 12) { unit.x = unit.prevX = unit.netX; unit.z = unit.prevZ = unit.netZ; }
      }
      const sync = (list, rows, create) => {
        const ids = new Set(rows.map(row => row[0]));
        for (let i = list.length - 1; i >= 0; i--) if (!ids.has(list[i].id)) { scene.remove(list[i].mesh); list.splice(i, 1); }
        rows.forEach(row => { if (!list.some(item => item.id === row[0])) list.push(create(row)); });
      };
      sync(projectiles, data.shots, ([id, x, y, z, color, size, shape, angle]) => {
        const mesh = createShotMesh(color, size, shape, angle); mesh.position.set(x, y, z);
        return { id, x, y, z, netX: x, netZ: z, color, size, shape, angle, mesh };
      });
      const shotRows = new Map(data.shots.map(row => [row[0], row]));
      projectiles.forEach(p => { const row = shotRows.get(p.id); p.netX = row[1]; p.netZ = row[3]; });
      sync(zones, data.zones, ([id, kind, x, z, r]) => ({
        id, kind, x, z, r, ...(kind === 1 ? createSnareMesh(x, z, r) : createZoneMesh(x, z, r))
      }));
      data.events.forEach(([name, ...args]) => { if (!document.hidden && Object.prototype.hasOwnProperty.call(effects, name)) effects[name](...args); });
      if (data.winner !== null) finish(data.winner);
    }

    function interpolate(dt) {
      const blend = Math.min(1, dt * 18);
      for (const item of [...units, ...projectiles]) {
        item.x += (item.netX - item.x) * blend; item.z += (item.netZ - item.z) * blend;
      }
    }

    if (isHost) {
      const seats = new Map(net.guests.map((conn, i) => [conn, heroes[i + 1]]));
      net.onData = (data, conn) => {
        const hero = seats.get(conn);
        if (!hero || hero.isBot || !data) return;
        if (data.type === "input") hero.input = { x: clamp(Number(data.x) || 0, -1, 1), z: clamp(Number(data.z) || 0, -1, 1) };
        if (data.type === "command") handleCommand(hero, data);
      };
      net.onClose = conn => {
        const hero = seats.get(conn);
        if (!hero) return;
        hero.isBot = true; hero.input = { x: 0, z: 0 }; hero.target = null; hero.moveTo = null; hero.recall = 0; hero.targetId = 0;
        if (!hero.lane) hero.lane = 1;
        net.guests = net.guests.filter(other => other !== conn);
      };
      seats.forEach((hero, conn) => { if (!conn.open) net.onClose(conn); });
    } else if (isClient) {
      net.onData = data => { if (data && data.type === "snapshot") applySnapshot(data); };
      net.onClose = () => { if (!over) { over = true; showOverlay("HOST DISCONNECTED"); } };
    }

    let clock = 0;
    function animateUnit(unit, dt) {
      unit.root.position.set(unit.x, 0, unit.z);
      const moved = Math.hypot(unit.x - unit.prevX, unit.z - unit.prevZ) / Math.max(dt, .001);
      unit.prevX = unit.x; unit.prevZ = unit.z;
      unit.vel += ((moved > 60 ? 0 : moved) - unit.vel) * Math.min(1, dt * 12);
      unit.kick = Math.max(0, unit.kick - dt * 2); unit.aim = Math.max(0, unit.aim - dt);
      unit.cleave = Math.max(0, unit.cleave - dt); unit.spin = Math.max(0, unit.spin - dt); unit.dashFx = Math.max(0, unit.dashFx - dt);
      unit.flash = Math.max(0, unit.flash - dt);

      const flashing = unit.flash > 0;
      if (flashing !== unit.flashing) {
        unit.flashing = flashing;
        unit.materials.forEach(material => {
          material.emissive.setHex(flashing ? 0xffffff : material.userData.color);
          material.emissiveIntensity = flashing ? 1 : material.userData.glow;
        });
      }

      if (unit.stun > 0) {
        if (!unit.stunMesh) {
          unit.stunMesh = pivot(unit.root, 0, unit.h + .4, 0);
          flatRing(unit.stunMesh, .75, .95, sharedBasic(0xfde047, .9, true), 0, 24);
          for (let k = 0; k < 3; k++) {
            const angle = k * Math.PI * 2 / 3;
            part(unit.stunMesh, geo("Octahedron", .18), sharedBasic(0xfef08a), Math.cos(angle) * .9, .15, Math.sin(angle) * .9, false);
          }
        }
        unit.stunMesh.visible = true; unit.stunMesh.rotation.y = clock * 5;
      } else if (unit.stunMesh) unit.stunMesh.visible = false;

      if (unit.markTime > 0) {
        if (!unit.markMesh) {
          unit.markMesh = pivot(unit.root, 0, unit.h + 1.2, 0);
          const gem = part(unit.markMesh, geo("Octahedron", .42), sharedBasic(0xf43f5e, .95, true), 0, 0, 0, false); gem.scale.y = 1.6;
          flatRing(unit.markMesh, .55, .7, sharedBasic(0xff1744, .85, true), -.4, 24);
        }
        unit.markMesh.visible = true; unit.markMesh.rotation.y = -clock * 3.5;
        unit.markMesh.position.y = unit.h + 1.2 + Math.sin(clock * 6) * .16;
      } else if (unit.markMesh) unit.markMesh.visible = false;

      if (isStructure(unit)) {
        const shielded = isClient ? unit.netOpen === false : !open(unit);
        if (shielded) {
          if (!unit.shieldMesh) {
            const radius = unit.r + 1.4;
            unit.shieldMesh = pivot(unit.root, 0, 0, 0);
            part(unit.shieldMesh, geo("Cylinder", radius, radius, unit.h + 1, 20, 1, true), sharedBasic(0x93c5fd, .16, true), 0, (unit.h + 1) / 2, 0, false);
            flatRing(unit.shieldMesh, radius - .2, radius + .2, sharedBasic(0x93c5fd, .6, true), .22, 32);
          }
          unit.shieldMesh.visible = true; unit.shieldMesh.rotation.y = clock * .7;
        } else if (unit.shieldMesh) unit.shieldMesh.visible = false;
      }

      const rig = unit.rig;
      if (unit.kind !== "tower" && unit.kind !== "core") {
        const turn = Math.atan2(Math.sin(unit.facing - unit.model.rotation.y), Math.cos(unit.facing - unit.model.rotation.y));
        unit.model.rotation.y += turn * Math.min(1, dt * 16);
      }
      const amount = Math.min(1, unit.vel / 6);
      unit.stride += unit.vel * dt * 1.15;
      const swing = Math.sin(unit.stride) * amount, bob = Math.abs(Math.cos(unit.stride)) * amount;
      if (unit.kind === "hero") {
        const lunging = unit.dash || unit.dashFx > 0;
        const spinning = unit.spin > 0 ? unit.spin / .8 : 0;
        unit.model.rotation.y += spinning * Math.PI * 6 * dt;
        rig.hips.position.y = (unit.champion === "lyra" ? 1.75 + Math.sin(clock * 2.6) * .14 : 1.35 + bob * .2 + Math.sin(clock * 2.4) * .03) - (lunging ? .25 : 0);
        rig.legs[0].rotation.x = lunging ? .6 : swing * .85; rig.legs[1].rotation.x = lunging ? -.9 : -swing * .85;
        rig.arms[0].rotation.x = -swing * .75; rig.arms[1].rotation.x = swing * .75;
        if (unit.champion === "kaelen") {
          rig.weapon.rotation.set(0, 0, 0);
          if (spinning > 0) {
            rig.arms[1].rotation.x = -Math.PI / 2; rig.arms[0].rotation.x = -Math.PI / 2;
            rig.weapon.rotation.y = Math.PI / 2;
          } else if (unit.cleave > 0) {
            const p = 1 - unit.cleave / .5;
            rig.arms[1].rotation.x = p < .36 ? -Math.PI * 1.35 * (p / .36) : -Math.PI * 1.35 + Math.PI * 1.65 * ((p - .36) / .64);
            rig.arms[0].rotation.x = rig.arms[1].rotation.x * .6;
          } else if (unit.aim > 0) {
            const p = clamp(1 - unit.aim / .45, 0, 1);
            rig.arms[1].rotation.x = -Math.PI * .75 + p * Math.PI * 1.15;
            rig.weapon.rotation.y = (p - .5) * 1.1;
          }
        } else if (unit.champion === "lyra") {
          rig.orb.rotation.y = clock * 2.2;
          rig.orbRings.forEach((band, i) => band.rotation.set(Math.PI / 2 + Math.sin(clock * 1.8 + i) * .5, clock * (i ? -2 : 2.5), 0));
          rig.halo.rotation.z = clock * .8;
          rig.motes.rotation.y = -clock * 1.2;
          rig.motes.position.y = 2.6 + Math.sin(clock * 2.6) * .18;
          if (unit.aim > 0) { rig.arms[1].rotation.x = -Math.PI / 2 - unit.kick * 1.1; rig.arms[0].rotation.x = -.6; }
        } else {
          if (unit.aim > 0) { rig.arms[1].rotation.x = -Math.PI / 2 - unit.kick * 1.4; rig.arms[0].rotation.x = -.8 - unit.kick; }
          rig.muzzle.visible = unit.kick > .14;
          rig.muzzle.scale.setScalar(.6 + unit.kick * 3); rig.muzzle.rotation.y = clock * 20;
        }
        rig.torso.rotation.x = (lunging ? .48 : amount * .18) - unit.kick * .55;
        rig.torso.position.z = lunging ? .45 : -unit.kick * .8;
        rig.pauldrons.forEach((pauldron, i) => { pauldron.position.y = (unit.champion === "lyra" ? .9 : 1.14) + Math.sin(clock * 3 + i * 2) * .08; });
        rig.cape.rotation.x = .14 + (lunging ? .9 : amount * .65) + Math.sin(clock * 7) * (.04 + amount * .08);
        rig.capeTail.rotation.x = amount * .3 + Math.sin(clock * 7 - 1.2) * (.07 + amount * .14);
      } else if (unit.kind === "minion") {
        rig.hips.position.y = (unit.ranged ? 0 : .78) + bob * .12;
        if (rig.legs) { rig.legs[0].rotation.x = swing * .7; rig.legs[1].rotation.x = -swing * .7; }
        else rig.hips.rotation.z = swing * .09;
        rig.weapon.rotation.x = unit.kick > 0 ? (unit.ranged ? 1 : -1.4) * unit.kick * 3 : swing * .35;
      } else if (unit.kind === "camp") {
        rig.hips.position.y = 1.5 + Math.sin(clock * 2 + unit.id) * .07 + bob * .15;
        rig.legs.forEach((leg, i) => { leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * swing * .65; });
        rig.head.position.z = 1.55 + unit.kick * 2; rig.head.rotation.x = unit.kick * 1.4;
      } else if (unit.kind === "tower") {
        rig.crystal.rotation.y = clock * 1.4; rig.crystal.position.y = 7.7 + Math.sin(clock * 2 + unit.id) * .2;
        rig.crystal.scale.setScalar(1 + unit.kick * .8);
        rig.halo.rotation.set(Math.PI / 2 + Math.sin(clock) * .25, 0, clock);
        const foe = unit.aimId ? unitById.get(unit.aimId) : null;
        unit.line.visible = !!foe && !foe.dead;
        if (unit.line.visible) {
          const positions = unit.line.geometry.attributes.position;
          positions.setXYZ(0, unit.x, 7.7, unit.z); positions.setXYZ(1, foe.x, 1.5, foe.z); positions.needsUpdate = true;
        }
      } else {
        rig.crystal.rotation.y = clock * .8; rig.crystal.position.y = 6.6 + Math.sin(clock * 1.6) * .3;
        rig.shards.rotation.y = -clock * .6;
        rig.rings.forEach((band, i) => band.rotation.set(Math.PI / 2 + Math.sin(clock * .7 + i) * .45, 0, clock * (i ? -.9 : .6)));
      }
    }

    function spawnGhost(hero) {
      const material = glowMaterial(hero.champion === "kaelen" ? 0xf43f5e : hero.champion === "lyra" ? 0xa78bfa : 0x38bdf8, .4, true);
      const model = hero.model.clone(true);
      model.position.set(hero.x, 0, hero.z);
      model.traverse(node => { if (node.isMesh) { node.material = material; node.castShadow = false; } });
      scene.add(model); ghosts.push({ model, material, life: .35 });
    }

    function animateHeroEffects(hero, dt) {
      const visuals = hero.visuals;
      visuals.orbit.visible = hero.b.as > 0; visuals.aura.visible = hero.b.ult > 0;
      visuals.recall.visible = hero.recall > 0; visuals.edge.visible = hero.b.edge > 0;
      if (visuals.edge.visible) {
        visuals.edge.rotation.z = clock * 4;
        visuals.edge.scale.setScalar(1 + Math.sin(clock * 10) * .08);
      }
      if (visuals.orbit.visible) {
        visuals.orbit.rotation.set(Math.sin(clock * 2) * .3, clock * 5, Math.cos(clock * 2) * .3);
        if (Math.random() < dt * 18) burst(hero.x + .7, 1.4, hero.z, 0xa78bfa, 1, 2);
      }
      if (visuals.aura.visible) {
        const pulse = 1 + Math.sin(clock * 12) * .09;
        visuals.flame.scale.set(pulse, 1 + Math.sin(clock * 9) * .12, pulse); visuals.flame.rotation.y = clock * 3;
        visuals.orbs.forEach((orb, i) => {
          const angle = clock * 2.8 + i / visuals.orbs.length * Math.PI * 2;
          orb.position.set(Math.cos(angle) * 2, .6 + ((clock * 1.5 + i * .55) % 3.2), Math.sin(angle) * 2);
        });
      }
      if (visuals.recall.visible) {
        const progress = 1 - hero.recall / RECALL_TIME;
        visuals.segments.forEach((segment, i) => { segment.visible = i < Math.ceil(progress * visuals.segments.length); });
        visuals.beam.rotation.y = clock * 4; visuals.beam.scale.set(1 - progress * .35, 1, 1 - progress * .35);
        if (Math.random() < dt * 24) sparkle(hero.x, hero.z, 0xc084fc);
      }
      if (hero.b.echo > 0 && !hero.dead) {
        if (!visuals.clone) {
          const clone = pivot(scene, hero.b.echoX, 0, hero.b.echoZ);
          const cloneMaterial = glowMaterial(0x8b5cf6, .45, true);
          const model = hero.model.clone(true);
          model.traverse(node => { if (node.isMesh) { node.material = cloneMaterial; node.castShadow = false; } });
          clone.add(model);
          flatRing(clone, 1.5, 1.85, sharedBasic(0xa78bfa, .85, true), .22, 32);
          part(clone, geo("Cylinder", .95, 1.25, 3.6, 16, 1, true), sharedBasic(0x7c3aed, .18, true), 0, 1.8, 0, false);
          visuals.clone = { group: clone, material: cloneMaterial, model };
        }
        visuals.clone.group.visible = true;
        visuals.clone.group.position.set(hero.b.echoX, 0, hero.b.echoZ);
        visuals.clone.model.position.y = Math.sin(clock * 4) * .25;
        visuals.clone.model.rotation.y = clock * 1.6;
        if (Math.random() < dt * 16) sparkle(hero.b.echoX, hero.b.echoZ, 0xa78bfa);
      } else if (visuals.clone) visuals.clone.group.visible = false;

      if ((hero.b.ms > 0 || hero.b.blink > 0 || hero.dash) && hero.vel > 1) {
        visuals.ghostTimer -= dt;
        if (visuals.ghostTimer <= 0) { visuals.ghostTimer = .07; spawnGhost(hero); }
      }
      if (hero.b.ms > 0 || hero.b.ult > 0 || hero.b.blink > 0) {
        visuals.trailTimer -= dt;
        if (visuals.trailTimer <= 0) { visuals.trailTimer = .09; burst(hero.x, 1, hero.z, hero.b.ult > 0 ? 0xdc2626 : hero.b.blink > 0 ? 0xa78bfa : 0x38bdf8, 1, 1); }
      }
      if (hero.b.momentum > 0 && hero.vel > 1) {
        visuals.momentumTimer -= dt;
        if (visuals.momentumTimer <= 0) { visuals.momentumTimer = Math.max(.05, .24 - hero.b.momentum * .02); sparkle(hero.x, hero.z, 0x67e8f9); }
      }
      if (onPad(hero) && (hero.st.hp < hero.st.maxHp - .5 || hero.st.mana < hero.st.maxMana - .5)) {
        visuals.sparkTimer -= dt;
        if (visuals.sparkTimer <= 0) { visuals.sparkTimer = .06; sparkle(hero.x, hero.z, 0x4ade80); sparkle(hero.x, hero.z, 0x60a5fa); }
      }
    }

    const targetMarker = pivot(scene);
    flatRing(targetMarker, 1.15, 1.45, sharedBasic(0xff2d2d, .95, true), .3);
    flatRing(targetMarker, 1.45, 1.95, sharedBasic(0xff2d2d, .25, true), .29);
    for (let k = 0; k < 4; k++) {
      const angle = k * Math.PI / 2;
      part(targetMarker, geo("Box", .24, .1, .7), sharedBasic(0xff6b6b), Math.sin(angle) * 1.8, .32, Math.cos(angle) * 1.8, false).rotation.y = angle;
    }

    const rangeMarker = pivot(scene);
    flatRing(rangeMarker, player.range - .25, player.range, sharedBasic(0x22d3ee, .9, true), .28, 72);
    flatRing(rangeMarker, player.range - 1.1, player.range - .25, sharedBasic(0x8b5cf6, .16, true), .27, 72);
    rangeMarker.visible = false;

    const preview = pivot(scene);
    const maxRangeRing = flatRing(preview, RIFT_RANGE - .35, RIFT_RANGE, sharedBasic(0xa855f7, .45, true), .24, 72);
    const areaReticle = pivot(preview, 0, 0, 0);
    const areaDisc = part(areaReticle, geo("Circle", RIFT_RADIUS, 48), sharedBasic(0xc026d3, .22, true), 0, .26, 0, false); areaDisc.rotation.x = -Math.PI / 2;
    flatRing(areaReticle, RIFT_RADIUS - .3, RIFT_RADIUS, sharedBasic(0xf0abfc, .95, true), .28, 48);
    flatRing(areaReticle, RIFT_RADIUS * .42, RIFT_RADIUS * .42 + .18, sharedBasic(0xa855f7, .8, true), .28, 36);
    const coneGuide = pivot(preview, 0, 0, 0);
    flatSector(coneGuide, VOLLEY_RANGE, .82, 24, sharedBasic(0xf43f5e, .16, true), .25);
    for (const offset of KNIFE_SPREAD) {
      const ray = part(coneGuide, geo("Box", .12, .05, VOLLEY_RANGE), sharedBasic(0xfda4af, .55, true), Math.sin(offset) * VOLLEY_RANGE / 2, .27, Math.cos(offset) * VOLLEY_RANGE / 2, false);
      ray.rotation.y = offset;
    }
    const dashGuide = pivot(preview, 0, 0, 0);
    const dashShaft = part(dashGuide, geo("Plane", DASH_WIDTH * 1.4, DASH_DISTANCE - 1.8), sharedBasic(0xf43f5e, .2, true), 0, .25, (DASH_DISTANCE - 1.8) / 2, false);
    dashShaft.rotation.x = -Math.PI / 2;
    flatSector(dashGuide, 2.2, 1.2, 3, sharedBasic(0xfda4af, .8, true), .27, DASH_DISTANCE);
    const lineGuide = pivot(preview, 0, 0, 0);
    const lineShaft = part(lineGuide, geo("Plane", 1.1, SKILLSHOT_RANGE - 1.4), sharedBasic(0xc084fc, .22, true), 0, .25, (SKILLSHOT_RANGE - 1.4) / 2, false);
    lineShaft.rotation.x = -Math.PI / 2;
    flatSector(lineGuide, 1.8, 1.1, 3, sharedBasic(0xe9d5ff, .85, true), .27, SKILLSHOT_RANGE);
    preview.visible = false;

    function updatePreview() {
      preview.visible = !!aiming && !player.dead && !over && player.stun <= 0;
      if (!preview.visible) return;
      const mode = playerKit.abilities[aiming.slot].aim, cursor = groundAt();
      const dx = cursor.x - player.x, dz = cursor.z - player.z, d = Math.hypot(dx, dz), heading = d > .01 ? Math.atan2(dx, dz) : player.facing;
      maxRangeRing.visible = areaReticle.visible = mode === "area";
      coneGuide.visible = mode === "cone"; dashGuide.visible = mode === "dash"; lineGuide.visible = mode === "line";
      if (mode === "area") {
        maxRangeRing.position.set(player.x, .24, player.z);
        const reach = Math.min(d, RIFT_RANGE);
        areaReticle.position.set(player.x + (d > .01 ? dx / d * reach : 0), 0, player.z + (d > .01 ? dz / d * reach : 0));
      } else {
        const guide = mode === "cone" ? coneGuide : mode === "dash" ? dashGuide : lineGuide;
        guide.position.set(player.x, 0, player.z); guide.rotation.y = heading;
      }
    }

    function updateLights(focusX, focusZ) {
      const sources = [];
      const add = (x, y, z, color, intensity, bias) => sources.push({ x, y, z, color, intensity, score: Math.hypot(x - focusX, z - focusZ) - bias });
      for (const unit of units) {
        if (unit.kind === "tower") add(unit.x, 7.5, unit.z, colorOf(unit.team), 1.2, 6);
        if (unit.kind === "core") add(unit.x, 7, unit.z, colorOf(unit.team), 2, 10);
      }
      projectiles.forEach(p => add(p.x, p.y, p.z, p.color, p.size > .5 ? 2 : 1.1, 12));
      sources.sort((a, b) => a.score - b.score);
      lightPool.forEach((light, i) => {
        const source = sources[i];
        if (!source) { light.intensity = 0; return; }
        light.position.set(source.x, source.y, source.z); light.color.setHex(source.color); light.intensity = source.intensity;
      });
    }

    const floatVector = new THREE.Vector3();
    function render(dt) {
      clock += dt;
      for (const unit of units) {
        if (unit.dead) { unit.prevX = unit.x; unit.prevZ = unit.z; continue; }
        animateUnit(unit, dt);
        if (unit.kind === "hero") animateHeroEffects(unit, dt);
      }
      projectiles.forEach(p => p.mesh.position.set(p.x, p.y, p.z));
      zones.forEach(zone => {
        zone.disc.rotation.z += dt * 3;
        zone.layers.forEach((layer, i) => { layer.rotation.y -= dt * (4 + i * 3); layer.position.y = Math.sin(clock * 6 + i * 2) * .25; });
        if (zone.spin) zone.spin.rotation.y += dt * 5;
      });

      const targetId = isClient ? player.targetId : (player.target && !player.target.dead ? player.target.id : 0);
      const target = targetId ? unitById.get(targetId) : null;
      targetMarker.visible = !!target && !target.dead && !player.dead;
      if (targetMarker.visible) {
        targetMarker.position.set(target.x, 0, target.z); targetMarker.rotation.y = clock * 2;
        const size = Math.max(1, target.r * .95) * (1 + Math.sin(clock * 7) * .07);
        targetMarker.scale.set(size, 1, size);
      }

      rangeMarker.visible = !!keys[" "] && !player.dead && !over;
      if (rangeMarker.visible) { rangeMarker.position.set(player.x, 0, player.z); rangeMarker.rotation.y = clock * .8; }
      updatePreview();

      for (let i = ghosts.length - 1; i >= 0; i--) {
        const ghost = ghosts[i]; ghost.life -= dt; ghost.material.opacity = Math.max(0, ghost.life / .35 * .4);
        if (ghost.life <= 0) { scene.remove(ghost.model); ghost.material.dispose(); ghosts.splice(i, 1); }
      }
      for (let i = fx.length - 1; i >= 0; i--) {
        const effect = fx[i]; effect.t += dt;
        if (effect.t < 0) continue;
        effect.mesh.visible = true; const k = effect.t / effect.duration;
        effect.mesh.scale.setScalar(effect.from + (effect.to - effect.from) * k);
        if (effect.spin) effect.mesh.rotation.z += effect.spin * dt;
        effect.mesh.material.opacity = Math.max(0, 1 - k);
        if (k >= 1) { scene.remove(effect.mesh); effect.mesh.material.dispose(); fx.splice(i, 1); }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life -= dt; if (!p.rise) p.vy -= 18 * dt;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(.1, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(Math.max(.01, p.life * 2));
        if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
      }

      if (Math.hypot(player.x - trackedX, player.z - trackedZ) > 20 || (trackedDead && !player.dead)) { camX = player.x; camZ = player.z; }
      trackedX = player.x; trackedZ = player.z; trackedDead = !!player.dead;

      shake = Math.max(0, shake - dt * 2.5);
      if (cfg.lock) {
        const k = 1 - Math.exp(-dt / Math.max(.01, cfg.cam));
        camX += (player.x - camX) * k; camZ += (player.z - camZ) * k;
      } else {
        const pan = zoom * .9 * dt;
        if (mouse.x < 20) camX -= pan; if (mouse.x > innerWidth - 20) camX += pan;
        if (mouse.y < 20) camZ -= pan; if (mouse.y > innerHeight - 20) camZ += pan;
        camX = clamp(camX, -185, 185); camZ = clamp(camZ, -98, 98);
      }
      zoom += (zoomTarget - zoom) * Math.min(1, dt * 10);
      const pitch = 55 * Math.PI / 180;
      camera.position.set(camX + (Math.random() - .5) * shake, Math.sin(pitch) * zoom + (Math.random() - .5) * shake, camZ + Math.cos(pitch) * zoom);
      camera.lookAt(camX, 0, camZ); camera.updateMatrixWorld();
      sun.position.set(camX + 35, 80, camZ + 28); sun.target.position.set(camX, 0, camZ);
      updateLights(camX, camZ);

      const rect = renderer.domElement.getBoundingClientRect();
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]; f.t += dt; floatVector.set(f.x, f.y + f.t * 2, f.z).project(camera);
        f.el.style.left = rect.left + (floatVector.x * .5 + .5) * rect.width + "px";
        f.el.style.top = rect.top + (-floatVector.y * .5 + .5) * rect.height + "px";
        f.el.style.opacity = Math.max(0, 1 - f.t);
        if (f.t >= 1) { f.el.remove(); floats.splice(i, 1); }
      }
      drawBars(); updateHud(); drawMinimap(); renderer.render(scene, camera);
    }

    let last = performance.now(), lastSend = 0;
    function syncNetwork(now) {
      if (net.role === "solo" || now - lastSend < NET_INTERVAL - 2) return;
      lastSend = now;
      if (isHost) broadcast();
      else if (net.hostConn && net.hostConn.open) net.hostConn.send({ type: "input", ...readMovement() });
    }

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000, 0, .05); last = Math.max(last, now);
      if (isClient) interpolate(dt);
      else if (!over) step(dt);
      syncNetwork(now);
      render(dt);
    }

    // Keeps a hosted match running while the host's tab is in the background.
    if (isHost) {
      try {
        const source = URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 50)"], { type: "text/javascript" }));
        new Worker(source).onmessage = () => {
          if (!document.hidden) return;
          const now = performance.now();
          let elapsed = Math.min(1, (now - last) / 1000); last = now;
          while (elapsed > .001 && !over) { const dt = Math.min(.05, elapsed); step(dt); elapsed -= dt; }
          syncNetwork(now);
        };
      } catch (error) { /* worker unavailable */ }
    }
    requestAnimationFrame(frame);
  }

  menu();
};

Promise.all([
  loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"),
  loadScript("https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js").catch(() => null),
  loadItems()
]).then(([, , items]) => start(items)).catch(() => {
  document.body.insertAdjacentHTML("beforeend", "<p style='color:#fff;position:fixed;top:10px;left:10px'>Failed to load Three.js.</p>");
});
})();
