(() => {
"use strict";

const loadScript = src => new Promise((resolve, reject) => {
  const script = document.createElement("script");
  script.src = src; script.onload = resolve; script.onerror = reject;
  document.body.appendChild(script);
});

const cfg = { vol: .6, sfx: .8, cam: .12, dmg: true, mini: 1, lock: true };
const binds = { s1: "1", s2: "2", s3: "3", s4: "4", recall: "b" };
const COST = [45, 40, 55, 100], BASE_CD = [14, 13, 9, 70];
const AUTO_MANA = 4, FOUNTAIN_RATE = .35, FIRST_WAVE = 3, WAVE_GAP = 30, SEGMENT_HP = 250;
const RECALL_TIME = 3.5, MINION_AGGRO = 14, NET_INTERVAL = 50, MAX_GUESTS = 5;
const SHOP_PRICES = { ad: 250, as: 250, hp: 250, ms: 200 };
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
  #hp = 620; #maxHp = 620; #mana = 400; #maxMana = 400; #manaRegen = 14; #gold = 300; #xp = 0; #level = 1;
  #attackDamage = 55; #attackSpeed = 1; #moveSpeed = 9; #skillPoints = 1; #ultPoints = 0;
  #cooldowns = [0, 0, 0, 0]; #ranks = [0, 0, 0, 0]; #bought = 0;
  get hp() { return this.#hp; } get maxHp() { return this.#maxHp; }
  get mana() { return this.#mana; } get maxMana() { return this.#maxMana; } get regen() { return this.#manaRegen; }
  get gold() { return this.#gold; } get xp() { return this.#xp; } get level() { return this.#level; }
  get ad() { return this.#attackDamage; } get as() { return this.#attackSpeed; } get ms() { return this.#moveSpeed; }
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
    this.#mana = Math.min(this.#maxMana, this.#mana + this.#manaRegen * dt); this.heal(4 * dt);
    for (let i = 0; i < 4; i++) this.#cooldowns[i] = Math.max(0, this.#cooldowns[i] - dt);
  }
  gain(g) { this.#gold += g; }
  addXp(n) {
    if (this.#level >= 20) return false;
    this.#xp += n; let up = false;
    while (this.#level < 20 && this.#xp >= this.need) {
      this.#xp -= this.need; this.#level++; this.#maxHp += 75; this.#hp += 75; this.#maxMana += 45; this.#mana += 45; this.#manaRegen += 1.5;
      this.#attackDamage += 3.5; this.#skillPoints++; up = true;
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
  buy(kind) {
    const price = kind === "ms" ? 200 : 250;
    if (this.#gold < price || this.#bought >= 12) return false;
    this.#gold -= price; this.#bought++;
    if (kind === "ad") this.#attackDamage += 6;
    else if (kind === "as") this.#attackSpeed += .12;
    else if (kind === "hp") { this.#maxHp += 120; this.#hp += 120; }
    else this.#moveSpeed += .6;
    return true;
  }
  valid() {
    const n = this.#bought, lv = this.#level;
    const spent = this.#ranks[0] + this.#ranks[1] + this.#ranks[2];
    return this.#hp <= this.#maxHp + .01 && lv <= 20 && spent <= lv && this.#ranks[3] <= Math.floor(lv / 6)
      && this.#maxHp <= 620 + 75 * (lv - 1) + 120 * n + .01 && this.#attackDamage <= 55 + 3.5 * (lv - 1) + 6 * n + .01
      && this.#attackSpeed <= 1 + .12 * n + .001 && this.#moveSpeed <= 9 + .6 * n + .001
      && this.#mana <= this.#maxMana + .01 && this.#maxMana <= 400 + 45 * (lv - 1) + .01 && this.#manaRegen <= 14 + 1.5 * (lv - 1) + .001;
  }
  snapshot() {
    return {
      hp: this.#hp, maxHp: this.#maxHp, mana: this.#mana, maxMana: this.#maxMana, gold: this.#gold, xp: this.#xp,
      need: this.need, level: this.#level, ms: this.#moveSpeed, sp: this.#skillPoints, up: this.#ultPoints,
      ranks: [...this.#ranks], cooldowns: [...this.#cooldowns]
    };
  }
}
Object.freeze(Stats.prototype);

// Read-only mirror used by guests; the real Stats only live on the host.
function createStatsView(initial) {
  let data = initial;
  const view = { update: next => { data = next; }, rank: i => data.ranks[i], cd: i => data.cooldowns[i] };
  ["hp", "maxHp", "mana", "maxMana", "gold", "xp", "need", "level", "ms", "sp", "up"].forEach(key => {
    Object.defineProperty(view, key, { get: () => data[key] });
  });
  return Object.freeze(view);
}

const start = () => {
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
  #a-hud{position:absolute;inset:0;pointer-events:none}
  #a-hud .p{background:#0f0f17cc;border:1px solid #8b5cf6;padding:6px 10px}
  #a-top{position:absolute;top:8px;left:50%;transform:translateX(-50%);white-space:pre}
  #a-bot{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
  .a-bar{width:240px;height:16px;background:#222;position:relative;margin:2px 0} .a-bar i{position:absolute;left:0;top:0;bottom:0;transition:width .12s linear}
  .a-bar span{position:absolute;inset:0;text-align:center;font-size:11px;line-height:16px;text-shadow:0 0 2px #000}
  .a-ab{width:64px;height:64px;background:#1a1a28;border:2px solid #8b5cf6;position:relative;text-align:center}
  .a-ab .k{font-size:22px;line-height:40px;display:block} .a-ab .cd{position:absolute;inset:0;background:#000b;color:#fff;font-size:20px;line-height:64px;display:none}
  .a-ab .pips{position:absolute;bottom:1px;left:0;right:0;font-size:8px;color:#8b5cf6} .a-ab .cost{position:absolute;top:1px;right:3px;font-size:10px;color:#38bdf8}
  #a-ui .a-ab .plus{position:absolute;top:-22px;left:20px;width:24px;height:20px;min-width:0;padding:0;display:none;background:#8b5cf6;color:#fff;border:0;cursor:pointer}
  #a-mm{position:absolute;right:10px;bottom:10px;border:2px solid #8b5cf6;border-radius:50%/50%;background:#0f0f17cc;transform-origin:bottom right}
  #a-shop{position:absolute;left:10px;bottom:10px;display:none;pointer-events:auto} #a-ui #a-shop button{display:block;margin:3px 0;min-width:170px;padding:5px}
  .a-f{position:absolute;font-weight:bold;text-shadow:0 0 3px #000;transform:translate(-50%,-50%)}`;
  document.head.appendChild(css);
  const ui = document.createElement("div"); ui.id = "a-ui"; document.body.appendChild(ui);
  const screen = html => { ui.innerHTML = `<div class="a-screen">${html}</div>`; return ui.firstChild; };
  const net = { peer: null, role: "solo", guests: [], hostConn: null, started: false, onData: null, onClose: null };
  let lobbyBots = true;

  function resetNetwork() {
    if (net.peer) net.peer.destroy();
    Object.assign(net, { peer: null, role: "solo", guests: [], hostConn: null, started: false, onData: null, onClose: null });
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
      net.guests.forEach((conn, i) => conn.send({ type: "start", roster, you: i + 1 }));
      runGame({ roster, you: 0 });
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
          if (data && data.type === "start") {
            if (!net.started) { net.started = true; runGame(data); }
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
    const isClient = net.role === "client", isHost = net.role === "host";
    const W = 180, CORE_X = 165, GUARD_X = 142, FOUNTAIN_X = 162, FOUNTAIN_RADIUS = 12, MINION_START = 150;
    const laneZ = x => 18 + 54 * (1 - (x / 180) ** 2);
    const edgeZ = x => 14 + 84 * Math.max(0, 1 - (x / 185) ** 2);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const colorOf = team => (team === 0 ? 0x22d3ee : team === 1 ? 0xef4444 : 0xa3e635);
    const hex = color => "#" + color.toString(16).padStart(6, "0");
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const sideOf = team => (team === 0 ? -1 : 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:fixed;inset:0;z-index:5";
    document.body.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07070f); scene.fog = new THREE.Fog(0x07070f, 130, 260);
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 600);
    scene.add(new THREE.HemisphereLight(0xa5b4fc, 0x1a2e1a, .75));
    const sun = new THREE.DirectionalLight(0xfff1dc, .85);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006;
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 240 });
    scene.add(sun, sun.target);
    // A fixed light pool avoids shader recompiles when projectiles appear or vanish.
    const lightPool = Array.from({ length: 10 }, () => { const light = new THREE.PointLight(0xffffff, 0, 24, 2); scene.add(light); return light; });
    addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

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
    let nextId = 1, shake = 0, player = null, eventQueue = [];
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
    const ring = (x, z, radius, color, duration = .5) => {
      const mesh = flatRing(scene, .85, 1, glowMaterial(color, .99), .22, 32);
      mesh.position.x = x; mesh.position.z = z; fx.push({ mesh, r: radius, duration, t: 0 });
    };
    const slash = (sx, sz, tx, tz, color) => {
      const mesh = part(scene, geo("Plane", 1.8, .22), glowMaterial(color, .99), tx, 1.4, tz, false);
      mesh.rotation.set(0, Math.atan2(tx - sx, tz - sz), .7); fx.push({ mesh, r: .8, duration: .18, t: 0 });
    };
    const floatText = (x, z, text, color = "#fff", y = 3) => {
      if (!cfg.dmg) return;
      const el = document.createElement("div"); el.className = "a-f"; el.textContent = text; el.style.color = color; hud.appendChild(el);
      floats.push({ el, x, y, z, t: 0 });
    };

    const effects = {
      ring, burst, slash,
      sound: beep,
      shake: amount => { shake = Math.max(shake, amount); },
      swing: id => { const unit = unitById.get(id); if (unit) { unit.kick = .3; unit.aim = .45; } },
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
      recalled: heroId => { if (heroId === player.id) shopEl.style.display = "block"; },
      tamper: () => floatText(player.x, player.z, "Integrity violation", "#f87171", 5)
    };
    const emit = (name, ...args) => {
      if (!document.hidden) effects[name](...args);
      if (isHost) eventQueue.push([name, ...args]);
    };

    function createModel(kind, team, ranged) {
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

      if (kind === "hero") {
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
      const root = new THREE.Group(), visual = createModel(kind, team, props.ranged);
      root.add(visual.model); root.position.set(x, 0, z); scene.add(root);
      const facing = team === 0 ? Math.PI / 2 : -Math.PI / 2;
      visual.model.rotation.y = facing;
      const unit = {
        id: id === null ? nextId++ : id, kind, team, x, z, prevX: x, prevZ: z, netX: x, netZ: z, facing, vel: 0, stride: Math.random() * 6,
        r: 1, maxHp: props.hp || 1, hp: props.hp || 1, dmg: 0, range: 0, cd: 0, rate: 1, speed: 0, slow: 0,
        kick: 0, aim: 0, flash: 0, flashing: false, aimId: 0, root, ...visual, ...props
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
    const open = unit => !(unit.prot && !unit.prot.dead);
    const nearest = (from, range, predicate = () => true) => {
      let best = null, bestDistance = range;
      for (const other of units) {
        if (!hostile(from, other) || !predicate(other)) continue;
        const d = dist(from, other) - other.r;
        if (d < bestDistance) { bestDistance = d; best = other; }
      }
      return best;
    };
    const hpOf = unit => (unit.st ? unit.st.hp : unit.hp);
    const maxOf = unit => (unit.st ? unit.st.maxHp : unit.maxHp);
    const faceToward = (unit, tx, tz) => { unit.facing = Math.atan2(tx - unit.x, tz - unit.z); };
    const moveToward = (unit, tx, tz, speed, dt) => {
      const dx = tx - unit.x, dz = tz - unit.z, d = Math.hypot(dx, dz);
      if (d < .05) return;
      faceToward(unit, tx, tz);
      const step = Math.min(d, speed * dt); unit.x += dx / d * step; unit.z += dz / d * step;
      unit.x = clamp(unit.x, -W, W);
      const limit = edgeZ(unit.x) - 1.5; unit.z = clamp(unit.z, -limit, limit);
    };

    function createShotMesh(color, size) {
      const mesh = part(scene, geo("Sphere", size, 8, 8), sharedBasic(color), 0, 1.8, 0, false);
      part(mesh, geo("Sphere", size * 1.9, 8, 8), sharedBasic(color, .28, true), 0, 0, 0, false);
      return mesh;
    }
    function shoot(source, target, damage, color, crit = false, speed = 32) {
      const projectile = { id: nextId++, x: source.x, y: 1.9, z: source.z, t: target, dmg: damage, src: source, color, size: .3, speed, crit, mesh: createShotMesh(color, .3) };
      projectile.mesh.position.set(source.x, 1.9, source.z);
      projectiles.push(projectile); return projectile;
    }

    function hurt(target, amount, source, crit = false) {
      if (target.dead || over || !open(target)) return;
      if (target.st) target.st.hit(amount); else target.hp -= amount;
      if (target.kind === "hero") target.recall = 0;
      if (target.kind === "camp" && source && source.kind === "hero") target.aggro = source;
      if (source && source.b && source.b.ult > 0) source.st.heal(amount * .5);
      emit("damage", target.id, source ? source.id : 0, amount, crit, target.x, target.z, colorOf(target.team));
      if (hpOf(target) <= 0) kill(target, source);
    }

    function kill(target, source) {
      target.dead = true;
      const color = colorOf(target.team);
      if (target.kind === "tower" || target.kind === "core") {
        emit("shake", 1.4); emit("ring", target.x, target.z, 14, color, .9);
        emit("burst", target.x, 4, target.z, color, 40, 14); emit("sound", 90, .6, "sawtooth", .3, -50);
      } else emit("burst", target.x, 1, target.z, color, 12, 7);
      if (target.kind === "hero") {
        emit("shake", .5); target.deaths++; target.respawn = 5 + target.st.level * 1.5;
        target.root.visible = false; target.target = null; target.moveTo = null; target.recall = 0;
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
      const side = sideOf(team);
      const core = spawn("core", team, side * CORE_X, 0, { hp: 4000, r: 3.5 }); cores.push(core);
      core.prot = spawn("tower", team, side * GUARD_X, 0, { hp: 2600, r: 1.8, range: 19, dmg: 110, rate: .8 });
      for (const lane of [-1, 1]) {
        const outer = spawn("tower", team, side * 70, lane * laneZ(side * 70), { hp: 2200, r: 1.8, range: 17, dmg: 90, rate: .8 });
        spawn("tower", team, side * 112, lane * laneZ(side * 112), { hp: 2400, r: 1.8, range: 17, dmg: 95, rate: .8, prot: outer });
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
            rate: .9, speed: 6, r: .8, path: routes[lane][team], wp: 0, scan: 0, focus: null
          });
        });
      }
    }

    function minionStep(unit, dt) {
      const speed = unit.speed * (unit.slow > 0 ? .6 : 1);
      let foe = unit.focus && !unit.focus.dead && open(unit.focus) && dist(unit, unit.focus) - unit.focus.r < MINION_AGGRO + 2 ? unit.focus : null;
      unit.scan -= dt;
      if (unit.scan <= 0 || (unit.focus && !foe)) {
        unit.scan = .3;
        if (!foe || foe.kind !== "minion") foe = nearest(unit, MINION_AGGRO, e => e.kind === "minion") || nearest(unit, MINION_AGGRO, open);
      }
      unit.focus = foe;
      if (foe) {
        if (dist(unit, foe) - foe.r > unit.range) moveToward(unit, foe.x, foe.z, speed, dt);
        else if (unit.cd <= 0) attack(unit, foe);
        return;
      }
      const direction = unit.team === 0 ? 1 : -1, last = unit.path.length - 1;
      while (unit.wp < last && (unit.path[unit.wp].x - unit.x) * direction <= 1.5) unit.wp++;
      let goal = unit.path[unit.wp];
      if (unit.wp === last) {
        const enemyCore = cores[1 - unit.team];
        if (!open(enemyCore)) goal = enemyCore.prot;
      }
      moveToward(unit, goal.x, goal.z, speed, dt);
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
      orbit.visible = aura.visible = recall.visible = false;
      hero.visuals = { orbit, aura, flame, orbs, recall, segments, beam, ghostTimer: 0, trailTimer: 0, sparkTimer: 0 };
    }

    roster.forEach(entry => {
      const side = sideOf(entry.team), offsetZ = [0, 4, -4][entry.seat % 3];
      const hero = spawn("hero", entry.team, side * FOUNTAIN_X, offsetZ, {
        r: 1, range: 11, st: new Stats(), isBot: !entry.human, lane: entry.lane, kills: 0, deaths: 0, cs: 0, respawn: 0,
        melee: false, recall: 0, rate: 1, dmg: 0, target: null, targetId: 0, moveTo: null, retreat: false, input: { x: 0, z: 0 }
      });
      hero.b = { as: 0, asM: 0, ms: 0, msM: 0, ult: 0, ultAs: 0, ultMs: 0, ad: 0 };
      hero.pad = { t: 0, hp: 0, mp: 0 };
      hero.st.upgrade(entry.human ? 2 : 0);
      if (isClient) hero.st = createStatsView(hero.st.snapshot());
      createHeroVisuals(hero); heroes.push(hero);
    });
    player = heroes[you];

    const attackSpeedOf = hero => hero.st.as * (1 + (hero.b.as > 0 ? hero.b.asM : 0) + (hero.b.ult > 0 ? hero.b.ultAs : 0));
    const moveSpeedOf = hero => hero.st.ms * (1 + (hero.b.ms > 0 ? hero.b.msM * hero.b.ms / 3 : 0) + (hero.b.ult > 0 ? hero.b.ultMs : 0)) * (hero.slow > 0 ? .6 : 1);

    function cast(hero, slot, tx, tz) {
      if (over || hero.dead || (!hero.isBot && locked)) return;
      const stats = hero.st, rank = stats.rank(slot);
      if (!rank || stats.cd(slot) > 0 || !stats.useMana(COST[slot])) return;
      stats.setCd(slot, BASE_CD[slot] - (slot < 3 ? rank : rank * 8));
      if (slot === 0) { hero.b.as = 5; hero.b.asM = .4 + .15 * (rank - 1); emit("ring", hero.x, hero.z, 3.5, 0xa78bfa, .5); emit("sound", 300, .3, "sawtooth", .15, 500); }
      if (slot === 1) { hero.b.ms = 3; hero.b.msM = .35 + .06 * (rank - 1); emit("ring", hero.x, hero.z, 3, 0x38bdf8, .4); emit("sound", 500, .25, "triangle", .15, 600); }
      if (slot === 2) {
        const dx = tx - hero.x, dz = tz - hero.z, d = Math.hypot(dx, dz) || 1;
        const orb = { id: nextId++, orb: true, x: hero.x, y: 1.7, z: hero.z, dx: dx / d, dz: dz / d, left: 24, src: hero, color: 0xe879f9, size: .7, speed: 30, rank };
        orb.mesh = createShotMesh(orb.color, orb.size); orb.mesh.position.set(orb.x, orb.y, orb.z); projectiles.push(orb);
        faceToward(hero, tx, tz); emit("swing", hero.id); emit("sound", 180, .3, "square", .15, 300);
      }
      if (slot === 3) {
        hero.b.ult = 7; hero.b.ultAs = [0, .5, .8, 1.2][rank]; hero.b.ultMs = [0, .4, .5, .6][rank];
        emit("ring", hero.x, hero.z, 7, 0xdc2626, .8); emit("shake", .6); emit("sound", 110, .8, "sawtooth", .25, 300);
      }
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

    function detonate(orb) {
      zones.push({ id: nextId++, x: orb.x, z: orb.z, r: 5, t: 2, tick: 0, src: orb.src, rank: orb.rank, ...createZoneMesh(orb.x, orb.z, 5) });
      emit("ring", orb.x, orb.z, 5, 0xe879f9, .4); emit("burst", orb.x, 1, orb.z, 0xe879f9, 18, 9); emit("sound", 120, .4, "sawtooth", .2, -60);
    }

    function fireHero(hero, target) {
      let damage = hero.st.ad * (hero.b.ad > 0 ? 1.15 : 1);
      const crit = Math.random() < .12; if (crit) damage *= 1.75;
      hero.cd = 1 / attackSpeedOf(hero); faceToward(hero, target.x, target.z); emit("swing", hero.id);
      shoot(hero, target, damage, hero.b.as > 0 ? 0xe879f9 : 0xa78bfa, crit).refund = AUTO_MANA;
      if (hero.b.as > 0) shoot(hero, target, damage * .3, 0xf0abfc, false, 40);
      emit("sound", crit ? 700 : 520, .06, "square", .08, -200);
    }

    function botThink(hero, dt) {
      const stats = hero.st, side = sideOf(hero.team), home = pads[hero.team];
      for (let i = 0; i < 4; i++) if (stats.rank(i) < (i < 3 ? 6 : 3)) stats.upgrade(i);
      if (stats.gold > 300) stats.buy(["ad", "as", "hp", "ms"][Math.random() * 4 | 0]);
      if (stats.hp < stats.maxHp * .35) hero.retreat = true;
      if (hero.retreat) {
        if (dist(hero, home) > 5) moveToward(hero, home.x, home.z, moveSpeedOf(hero), dt);
        if (stats.hp >= stats.maxHp * .9) hero.retreat = false;
        return;
      }
      const foe = nearest(hero, 13, e => e.kind === "hero") || nearest(hero, 13, e => (e.kind === "minion" || e.kind === "tower" || e.kind === "core") && open(e));
      if (foe) {
        const d = dist(hero, foe);
        if (d - foe.r > hero.range - 1) moveToward(hero, foe.x, foe.z, moveSpeedOf(hero), dt);
        else {
          faceToward(hero, foe.x, foe.z);
          if (hero.cd <= 0) fireHero(hero, foe);
        }
        if (foe.kind === "hero") { cast(hero, 2, foe.x, foe.z); if (stats.hp < stats.maxHp * .7) cast(hero, 3); }
        cast(hero, 0); if (d > 8) cast(hero, 1);
        return;
      }
      const direction = -side;
      if (hero.x * direction >= MINION_START - 2) {
        const enemyCore = cores[1 - hero.team], goal = open(enemyCore) ? enemyCore : enemyCore.prot;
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
      for (const key of ["as", "ms", "ult", "ad"]) hero.b[key] = Math.max(0, hero.b[key] - dt);
      if (onPad(hero)) fountain(hero, dt);
      if (hero.isBot) { botThink(hero, dt); return; }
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

    function handleCommand(hero, command) {
      const slotValid = Number.isInteger(command.slot) && command.slot >= 0 && command.slot < 4;
      const pointValid = Number.isFinite(command.x) && Number.isFinite(command.z);
      if (command.name === "cast" && slotValid && pointValid) cast(hero, command.slot, command.x, command.z);
      if (command.name === "upgrade" && slotValid) hero.st.upgrade(command.slot);
      if (command.name === "buy" && Object.prototype.hasOwnProperty.call(SHOP_PRICES, command.item) && !hero.dead && onPad(hero)) hero.st.buy(command.item);
      if (hero.dead || over) return;
      if (command.name === "move" && pointValid) {
        hero.moveTo = { x: clamp(command.x, -W, W), z: clamp(command.z, -98, 98) };
        hero.target = null; hero.recall = 0;
      }
      if (command.name === "target") {
        const target = unitById.get(command.id);
        if (target && hostile(hero, target)) { hero.target = target; hero.moveTo = null; hero.recall = 0; }
      }
      if (command.name === "recall" && !onPad(hero) && hero.recall <= 0) {
        hero.recall = RECALL_TIME; hero.target = null; hero.moveTo = null;
        emit("sound", 240, .5, "sine", .12, 300);
      }
    }
    const issue = command => {
      if (!isClient) handleCommand(player, command);
      else if (net.hostConn && net.hostConn.open) net.hostConn.send({ type: "command", ...command });
    };

    const keys = {}, mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), raycaster = new THREE.Raycaster(), groundPoint = new THREE.Vector3();
    const groundAt = () => {
      raycaster.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera);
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

    addEventListener("keydown", e => {
      const key = e.key.toLowerCase(); keys[key] = true;
      const slot = [binds.s1, binds.s2, binds.s3, binds.s4].indexOf(key);
      if (slot >= 0) {
        if (e.ctrlKey) { e.preventDefault(); upgradeSkill(slot); }
        else { const point = groundAt(); issue({ name: "cast", slot, x: point.x, z: point.z }); }
      }
      if (key === " ") { e.preventDefault(); const target = pick(); if (target) issue({ name: "target", id: target.id }); }
      if (key === binds.recall && !e.repeat && !player.dead && !over) {
        if (onPad(player)) shopEl.style.display = shopEl.style.display === "block" ? "none" : "block";
        else { shopEl.style.display = "none"; issue({ name: "recall" }); }
      }
      if (key === "y") cfg.lock = !cfg.lock;
    });
    addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
    addEventListener("blur", () => { Object.keys(keys).forEach(key => { keys[key] = false; }); });
    addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });

    const blockContextMenu = e => { e.preventDefault(); e.stopPropagation(); };
    [window, document, renderer.domElement].forEach(node => node.addEventListener("contextmenu", blockContextMenu, { capture: true, passive: false }));
    renderer.domElement.addEventListener("mousedown", e => {
      if (e.button !== 2) return;
      e.preventDefault(); mouse.x = e.clientX; mouse.y = e.clientY;
      const target = pick(), point = groundAt();
      issue(target ? { name: "target", id: target.id } : { name: "move", x: point.x, z: point.z });
      ring(point.x, point.z, 1.2, target ? 0xef4444 : 0xffffff, .3);
    });

    let zoom = 58, zoomTarget = 58;
    renderer.domElement.addEventListener("wheel", e => {
      e.preventDefault(); zoomTarget = clamp(zoomTarget + Math.sign(e.deltaY) * 4, 35, 85);
    }, { passive: false });

    ui.innerHTML = ""; ui.classList.add("in-game");
    const hud = document.createElement("div"); hud.id = "a-hud"; ui.appendChild(hud);
    hud.innerHTML = `<div id=a-top class=p></div>
      <div id=a-bot><div class=p><div style="font-size:18px;color:#c4b5fd">LV <b id=lv>1</b></div><div class=a-bar><i id=hpb style="background:#22c55e"></i><span id=hpt></span></div><div class=a-bar><i id=mpb style="background:#3b82f6"></i><span id=mpt></span></div><div class=a-bar style="height:8px"><i id=xpb style="background:#a855f7"></i></div><div id=kda></div><div id=gold style="color:#facc15"></div></div>
      ${["Overclocked Barrage", "Phase Surge", "Rift Canister", "BERSERK"].map((name, i) => `<div class=a-ab data-i=${i} title="${name}"><button class=plus>+</button><span class=cost>${COST[i]}</span><span class=k></span><span class=pips></span><div class=cd></div></div>`).join("")}</div>
      <canvas id=a-mm width=200 height=120></canvas>
      <div id=a-shop class=p><b>SHOP (fountain only, B toggles)</b><button data-b=ad>+6 Attack Damage 250g</button><button data-b=as>+12% Attack Speed 250g</button><button data-b=hp>+120 Max HP 250g</button><button data-b=ms>+0.6 Move Speed 200g</button></div>`;
    const barCanvas = document.createElement("canvas");
    barCanvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";
    hud.insertBefore(barCanvas, hud.firstChild);
    const barCtx = barCanvas.getContext("2d"), barVector = new THREE.Vector3();
    const $h = selector => hud.querySelector(selector);
    const shopEl = $h("#a-shop"), minimap = $h("#a-mm"), miniCtx = minimap.getContext("2d");
    const abilitySlots = [...hud.querySelectorAll(".a-ab")];
    abilitySlots.forEach((slotEl, i) => { slotEl.querySelector(".plus").onclick = e => { e.currentTarget.blur(); upgradeSkill(i); }; });
    shopEl.querySelectorAll("button").forEach(button => {
      button.onclick = () => {
        button.blur();
        const item = button.dataset.b;
        if (player.st.gold >= SHOP_PRICES[item] && onPad(player) && !player.dead) beep(700, .1, "triangle");
        issue({ name: "buy", item });
      };
    });

    function drawBars() {
      const w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(w * dpr), pixelHeight = Math.round(h * dpr);
      if (barCanvas.width !== pixelWidth || barCanvas.height !== pixelHeight) { barCanvas.width = pixelWidth; barCanvas.height = pixelHeight; }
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
          const recallY = y - 16 * scale, progress = clamp(1 - unit.recall / RECALL_TIME, 0, 1);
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
        const rank = stats.rank(i), maxRank = i === 3 ? 3 : 6, cooldown = stats.cd(i);
        slotEl.querySelector(".k").textContent = [binds.s1, binds.s2, binds.s3, binds.s4][i].toUpperCase();
        slotEl.querySelector(".pips").textContent = "●".repeat(rank) + "○".repeat(maxRank - rank);
        const overlay = slotEl.querySelector(".cd"); overlay.style.display = cooldown > 0 ? "block" : "none"; overlay.textContent = Math.ceil(cooldown);
        slotEl.style.opacity = rank ? 1 : .45;
        slotEl.querySelector(".plus").style.display = (i < 3 ? stats.sp > 0 && rank < 6 : stats.up > 0 && rank < 3) ? "block" : "none";
      });
      if (player.dead || !onPad(player)) shopEl.style.display = "none";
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

      for (const unit of units) {
        if (over) break;
        if (unit.dead && unit.kind !== "hero") continue;
        unit.cd -= dt; unit.slow -= dt;
        if (unit.kind === "minion") minionStep(unit, dt);
        else if (unit.kind === "tower") {
          const foe = nearest(unit, unit.range, e => e.kind === "minion") || nearest(unit, unit.range);
          unit.aimId = foe ? foe.id : 0;
          if (foe && unit.cd <= 0) attack(unit, foe);
        } else if (unit.kind === "camp") {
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
          const hit = units.some(e => hostile(p.src, e) && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1);
          if (hit || p.left <= 0) { detonate(p); done = true; }
        } else if (p.t.dead) done = true;
        else {
          const dx = p.t.x - p.x, dz = p.t.z - p.z, d = Math.hypot(dx, dz), travel = p.speed * dt;
          if (d < Math.max(travel, .8 + p.t.r * .3)) {
            hurt(p.t, p.dmg, p.src, p.crit);
            if (p.refund && p.src.st) p.src.st.gainMana(p.refund);
            done = true;
          } else { p.x += dx / d * travel; p.z += dz / d * travel; }
        }
        if (done) { scene.remove(p.mesh); projectiles.splice(i, 1); }
      }

      for (let i = zones.length - 1; i >= 0; i--) {
        const zone = zones[i]; zone.t -= dt; zone.tick -= dt;
        if (zone.tick <= 0) {
          zone.tick = .25;
          for (const e of units) {
            if (hostile(zone.src, e) && Math.hypot(e.x - zone.x, e.z - zone.z) < zone.r + e.r * .5) {
              hurt(e, 8 + 7 * zone.rank + zone.src.st.ad * .12, zone.src); e.slow = .4;
            }
          }
        }
        if (zone.t <= 0) { scene.remove(zone.mesh); zones.splice(i, 1); }
      }
      units = units.filter(unit => !unit.dead || unit.kind === "hero");
    }

    const round = value => Math.round(value * 100) / 100;
    function broadcast() {
      const snapshot = {
        type: "snapshot", time: round(time), locked, winner: winnerTeam,
        units: units.map(u => [u.id, u.kind, u.team, round(u.x), round(u.z), round(u.facing), Math.round(hpOf(u) * 10) / 10, maxOf(u), u.ranged ? 1 : 0, u.aimId]),
        heroes: heroes.map(h => ({
          stats: h.st.snapshot(), dead: !!h.dead, respawn: round(h.respawn), kills: h.kills, deaths: h.deaths, cs: h.cs,
          recall: round(h.recall), targetId: h.targetId, buffs: { ...h.b }
        })),
        shots: projectiles.map(p => [p.id, round(p.x), round(p.y), round(p.z), p.color, p.size]),
        zones: zones.map(z => [z.id, round(z.x), round(z.z), z.r]),
        events: eventQueue
      };
      eventQueue = [];
      net.guests.forEach(conn => { if (conn.open) conn.send(snapshot); });
    }

    function applySnapshot(data) {
      time = data.time; locked = data.locked;
      const seen = new Set();
      for (const [id, kind, team, x, z, facing, hp, maxHp, ranged, aimId] of data.units) {
        seen.add(id);
        const unit = unitById.get(id) || spawn(kind, team, x, z, { ranged: !!ranged, r: kind === "camp" ? 1.6 : .8 }, id);
        unit.netX = x; unit.netZ = z; unit.facing = facing; unit.aimId = aimId;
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
      sync(projectiles, data.shots, ([id, x, y, z, color, size]) => {
        const mesh = createShotMesh(color, size); mesh.position.set(x, y, z);
        return { id, x, y, z, netX: x, netZ: z, color, size, mesh };
      });
      const shotRows = new Map(data.shots.map(row => [row[0], row]));
      projectiles.forEach(p => { const row = shotRows.get(p.id); p.netX = row[1]; p.netZ = row[3]; });
      sync(zones, data.zones, ([id, x, z, r]) => ({ id, x, z, r, ...createZoneMesh(x, z, r) }));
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
      unit.kick = Math.max(0, unit.kick - dt * 2); unit.aim = Math.max(0, unit.aim - dt); unit.flash = Math.max(0, unit.flash - dt);
      const flashing = unit.flash > 0;
      if (flashing !== unit.flashing) {
        unit.flashing = flashing;
        unit.materials.forEach(material => {
          material.emissive.setHex(flashing ? 0xffffff : material.userData.color);
          material.emissiveIntensity = flashing ? 1 : material.userData.glow;
        });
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
        rig.hips.position.y = 1.35 + bob * .2 + Math.sin(clock * 2.4) * .03;
        rig.legs[0].rotation.x = swing * .85; rig.legs[1].rotation.x = -swing * .85;
        rig.arms[0].rotation.x = -swing * .75; rig.arms[1].rotation.x = swing * .75;
        if (unit.aim > 0) { rig.arms[1].rotation.x = -Math.PI / 2 - unit.kick * 1.4; rig.arms[0].rotation.x = -.8 - unit.kick; }
        rig.torso.rotation.x = amount * .18 - unit.kick * .55;
        rig.torso.position.z = -unit.kick * .8;
        rig.pauldrons.forEach((pauldron, i) => { pauldron.position.y = 1.14 + Math.sin(clock * 3 + i * 2) * .08; });
        rig.cape.rotation.x = .14 + amount * .65 + Math.sin(clock * 7) * (.04 + amount * .08);
        rig.capeTail.rotation.x = amount * .3 + Math.sin(clock * 7 - 1.2) * (.07 + amount * .14);
        rig.muzzle.visible = unit.kick > .14;
        rig.muzzle.scale.setScalar(.6 + unit.kick * 3); rig.muzzle.rotation.y = clock * 20;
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
      const material = glowMaterial(0x38bdf8, .4, true);
      const model = hero.model.clone(true);
      model.position.set(hero.x, 0, hero.z);
      model.traverse(node => { if (node.isMesh) { node.material = material; node.castShadow = false; } });
      scene.add(model); ghosts.push({ model, material, life: .35 });
    }

    function animateHeroEffects(hero, dt) {
      const visuals = hero.visuals;
      visuals.orbit.visible = hero.b.as > 0; visuals.aura.visible = hero.b.ult > 0; visuals.recall.visible = hero.recall > 0;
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
      if (hero.b.ms > 0 && hero.vel > 1) {
        visuals.ghostTimer -= dt;
        if (visuals.ghostTimer <= 0) { visuals.ghostTimer = .07; spawnGhost(hero); }
      }
      if (hero.b.ms > 0 || hero.b.ult > 0) {
        visuals.trailTimer -= dt;
        if (visuals.trailTimer <= 0) { visuals.trailTimer = .09; burst(hero.x, 1, hero.z, hero.b.ult > 0 ? 0xdc2626 : 0x38bdf8, 1, 1); }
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

    let camX = player.x, camZ = player.z;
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
      });

      const targetId = isClient ? player.targetId : (player.target && !player.target.dead ? player.target.id : 0);
      const target = targetId ? unitById.get(targetId) : null;
      targetMarker.visible = !!target && !target.dead && !player.dead;
      if (targetMarker.visible) {
        targetMarker.position.set(target.x, 0, target.z); targetMarker.rotation.y = clock * 2;
        const size = Math.max(1, target.r * .95) * (1 + Math.sin(clock * 7) * .07);
        targetMarker.scale.set(size, 1, size);
      }

      for (let i = ghosts.length - 1; i >= 0; i--) {
        const ghost = ghosts[i]; ghost.life -= dt; ghost.material.opacity = Math.max(0, ghost.life / .35 * .4);
        if (ghost.life <= 0) { scene.remove(ghost.model); ghost.material.dispose(); ghosts.splice(i, 1); }
      }
      for (let i = fx.length - 1; i >= 0; i--) {
        const effect = fx[i]; effect.t += dt; const k = effect.t / effect.duration;
        effect.mesh.scale.setScalar(.5 + effect.r * k); effect.mesh.material.opacity = Math.max(0, 1 - k);
        if (k >= 1) { scene.remove(effect.mesh); effect.mesh.material.dispose(); fx.splice(i, 1); }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life -= dt; if (!p.rise) p.vy -= 18 * dt;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(.1, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(Math.max(.01, p.life * 2));
        if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
      }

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

      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]; f.t += dt; floatVector.set(f.x, f.y + f.t * 2, f.z).project(camera);
        f.el.style.left = (floatVector.x * .5 + .5) * innerWidth + "px"; f.el.style.top = (-floatVector.y * .5 + .5) * innerHeight + "px";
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
  loadScript("https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js").catch(() => null)
]).then(start).catch(() => {
  document.body.insertAdjacentHTML("beforeend", "<p style='color:#fff;position:fixed;top:10px;left:10px'>Failed to load Three.js.</p>");
});
})();
