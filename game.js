(() => {
"use strict";

const load = src => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.body.appendChild(s); });
const cfg = { vol: .6, sfx: .8, cam: .12, dmg: true, mini: 1, lock: true };
const binds = { s1: "1", s2: "2", s3: "3", s4: "4", recall: "b" };
const COST = [45, 40, 55, 100], BASE_CD = [14, 13, 9, 70];
const AUTO_MANA = 4, FOUNTAIN_RATE = .35, FIRST_WAVE = 3, WAVE_GAP = 30, SEGMENT_HP = 250;
let audio;

function beep(freq, dur = .1, type = "square", vol = .12, slide = 0) {
  try {
    audio = audio || new AudioContext();
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol * cfg.vol * cfg.sfx, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(t + dur);
  } catch (e) { /* audio unavailable */ }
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
}
Object.freeze(Stats.prototype);

const start = () => {
  const css = document.createElement("style");
  css.textContent = `
  #a-ui{position:fixed;inset:0;font:14px system-ui,sans-serif;color:#e5e7eb;user-select:none;z-index:10}
  #a-ui .a-screen{position:absolute;inset:0;background:#0f0f17;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
  #a-ui h1{color:#8b5cf6;letter-spacing:6px;margin:0 0 12px} #a-ui h2{margin:0;color:#c4b5fd}
  #a-ui button{background:#1a1a28;color:#e5e7eb;border:1px solid #8b5cf6;padding:9px 22px;cursor:pointer;min-width:200px}
  #a-ui button:hover{background:#8b5cf6} #a-ui input[type=text]{background:#1a1a28;color:#fff;border:1px solid #444;padding:8px;text-transform:uppercase;width:90px}
  #a-ui .row{display:flex;gap:10px;align-items:center} #a-ui .grid{display:grid;grid-template-columns:repeat(4,110px);gap:10px}
  #a-ui .slot{height:90px;border:1px dashed #444;display:flex;align-items:center;justify-content:center;color:#777;text-align:center;font-size:12px}
  #a-ui .slot.on{border:1px solid #8b5cf6;color:#c4b5fd}
  #a-hud{position:absolute;inset:0;pointer-events:none}
  #a-hud .p{background:#0f0f17cc;border:1px solid #8b5cf6;padding:6px 10px}
  #a-top{position:absolute;top:8px;left:50%;transform:translateX(-50%)}
  #a-bot{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
  .a-bar{width:240px;height:16px;background:#222;position:relative;margin:2px 0} .a-bar i{position:absolute;left:0;top:0;bottom:0;transition:width .12s linear}
  .a-bar span{position:absolute;inset:0;text-align:center;font-size:11px;line-height:16px;text-shadow:0 0 2px #000}
  .a-ab{width:64px;height:64px;background:#1a1a28;border:2px solid #8b5cf6;position:relative;text-align:center}
  .a-ab .k{font-size:22px;line-height:40px;display:block} .a-ab .cd{position:absolute;inset:0;background:#000b;color:#fff;font-size:20px;line-height:64px;display:none}
  .a-ab .pips{position:absolute;bottom:1px;left:0;right:0;font-size:8px;color:#8b5cf6} .a-ab .cost{position:absolute;top:1px;right:3px;font-size:10px;color:#38bdf8}
  .a-ab .plus{position:absolute;top:-22px;left:20px;width:24px;height:20px;min-width:0;padding:0;display:none;background:#8b5cf6;color:#fff;border:0;cursor:pointer}
  #a-mm{position:absolute;right:10px;bottom:10px;border:2px solid #8b5cf6;border-radius:50%/50%;background:#0f0f17cc;transform-origin:bottom right}
  #a-shop{position:absolute;left:10px;bottom:10px;display:none;pointer-events:auto} #a-shop button{display:block;margin:3px 0;min-width:170px;padding:5px}
  .a-f{position:absolute;font-weight:bold;text-shadow:0 0 3px #000;transform:translate(-50%,-50%)}`;
  document.head.appendChild(css);
  const ui = document.createElement("div"); ui.id = "a-ui"; document.body.appendChild(ui);
  const screen = html => { ui.innerHTML = `<div class="a-screen">${html}</div>`; return ui.firstChild; };
  let peer, conns = [], lobbyBots = true;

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
    ["vol", "sfx", "cam", "mini"].forEach(k => s.querySelector("#" + k).oninput = e => { cfg[k] = +e.target.value; });
    s.querySelector("#dmg").onchange = e => { cfg.dmg = e.target.checked; };
    s.querySelector("#lock").onchange = e => { cfg.lock = e.target.checked; };
    const kb = s.querySelector("#kb");
    Object.keys(binds).forEach(k => {
      const b = document.createElement("button"); b.style.minWidth = "80px"; b.textContent = `${k}: ${binds[k]}`;
      b.onclick = () => { b.textContent = "press key"; const h = e => { e.preventDefault(); binds[k] = e.key.toLowerCase(); b.textContent = `${k}: ${binds[k]}`; removeEventListener("keydown", h, true); }; addEventListener("keydown", h, true); };
      kb.appendChild(b);
    });
    s.querySelector("#b").onclick = menu;
  }

  function lobby() {
    const s = screen(`<h2>PLAY</h2><div class=row><button id=create>Create Lobby</button><input type=text id=code maxlength=6 placeholder=CODE><button id=join style="min-width:80px">Join</button></div>
      <label><input type=checkbox id=bots checked> Start Practice / Fill empty slots with bots</label><div id=info>Solo practice ready.</div><button id=go>START MATCH</button><button id=b>Back</button>`);
    const info = s.querySelector("#info");
    s.querySelector("#bots").onchange = e => { lobbyBots = e.target.checked; };
    s.querySelector("#b").onclick = () => { if (peer) peer.destroy(); peer = null; conns = []; menu(); };
    s.querySelector("#go").onclick = () => { conns.forEach(c => c.send({ start: true, bots: lobbyBots })); runGame(lobbyBots); };
    s.querySelector("#create").onclick = () => {
      if (!window.Peer) return (info.textContent = "PeerJS unavailable; use practice mode.");
      const code = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.random() * 32 | 0]).join("");
      peer = new Peer("aether-" + code);
      peer.on("open", () => { info.textContent = `Room code: ${code} (players: 1)`; });
      peer.on("connection", c => { conns.push(c); info.textContent = `Room code: ${code} (players: ${conns.length + 1})`; });
      peer.on("error", () => { info.textContent = "Lobby error, try again."; });
    };
    s.querySelector("#join").onclick = () => {
      const code = s.querySelector("#code").value.trim().toUpperCase();
      if (!window.Peer || code.length !== 6) return (info.textContent = "Enter a 6-character code.");
      peer = new Peer(); info.textContent = "Connecting...";
      peer.on("open", () => {
        const c = peer.connect("aether-" + code);
        c.on("open", () => { info.textContent = "Connected. Waiting for host..."; });
        c.on("data", d => { if (d && d.start) runGame(d.bots); });
      });
      peer.on("error", () => { info.textContent = "Could not reach that lobby."; });
    };
  }

  function runGame(withBots) {
    const rad = Math.PI / 180, W = 62;
    const laneZ = x => 7 + 19 * (1 - (x / W) ** 2), edgeZ = x => 4 + 30 * Math.max(0, 1 - (x / 64) ** 2);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const colorOf = t => (t === 0 ? 0x22d3ee : t === 1 ? 0xef4444 : 0xa3e635);
    const hex = c => "#" + c.toString(16).padStart(6, "0");
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(innerWidth, innerHeight); renderer.domElement.style.cssText = "position:fixed;inset:0;z-index:5";
    document.body.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0a12);
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 300);
    scene.add(new THREE.AmbientLight(0x8888aa, .8));
    const sun = new THREE.DirectionalLight(0xffffff, .8); sun.position.set(20, 40, 20); scene.add(sun);
    addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

    const mk = (geo, col, em = .45) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: em, flatShading: true, roughness: .7 }));
    const flat = (mesh, y = .05) => { mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; scene.add(mesh); return mesh; };

    // Map
    const outline = [];
    for (let x = -64; x <= 64; x += 2) outline.push([x, edgeZ(x)]);
    for (let x = 64; x >= -64; x -= 2) outline.push([x, -edgeZ(x)]);
    const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1])));
    flat(new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: 0x12131c })), 0);
    const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(outline.map(p => new THREE.Vector3(p[0], .3, p[1]))), new THREE.LineBasicMaterial({ color: 0x8b5cf6 }));
    scene.add(edge);
    for (const s of [-1, 1]) for (let x = -60; x < 60; x += 3) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(3.2, .06, 5), new THREE.MeshStandardMaterial({ color: 0x1d1f2e }));
      seg.position.set(x + 1.5, .03, s * laneZ(x + 1.5)); scene.add(seg);
    }
    for (const [bx, bz] of [[-20, 17], [20, 17], [-20, -17], [20, -17], [0, 6], [0, -6]]) {
      const b = mk(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 7), 0x16a34a, .2); b.material.transparent = true; b.material.opacity = .55; b.position.set(bx, .7, bz); scene.add(b);
    }

    // Spawn fountain platforms (index = team)
    const pads = [-1, 1].map(sx => ({ x: sx * 55.5, z: 0, r: 6 }));
    pads.forEach((pad, team) => {
      const disc = flat(new THREE.Mesh(new THREE.CircleGeometry(pad.r, 40), new THREE.MeshBasicMaterial({ color: colorOf(team), transparent: true, opacity: .16 })), .04);
      const rim = flat(new THREE.Mesh(new THREE.RingGeometry(pad.r - .25, pad.r, 48), new THREE.MeshBasicMaterial({ color: colorOf(team), transparent: true, opacity: .6, side: THREE.DoubleSide })), .06);
      disc.position.x = rim.position.x = pad.x; disc.position.z = rim.position.z = pad.z;
    });

    // Effects
    const fx = [], floats = [], particles = [];
    const pGeo = new THREE.BoxGeometry(.28, .28, .28), pMats = {};
    const slashGeo = new THREE.PlaneGeometry(1.8, .22);
    const burst = (x, y, z, col, n = 8, spd = 6) => {
      pMats[col] = pMats[col] || new THREE.MeshBasicMaterial({ color: col });
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(pGeo, pMats[col]); m.position.set(x, y, z); scene.add(m);
        particles.push({ m, vx: (Math.random() - .5) * spd, vy: Math.random() * spd * .8, vz: (Math.random() - .5) * spd, life: .5 });
      }
    };
    const sparkle = (x, z, col) => {
      pMats[col] = pMats[col] || new THREE.MeshBasicMaterial({ color: col });
      const m = new THREE.Mesh(pGeo, pMats[col]); m.position.set(x + (Math.random() - .5) * 2.4, .3, z + (Math.random() - .5) * 2.4); scene.add(m);
      particles.push({ m, vx: 0, vy: 3 + Math.random() * 2, vz: 0, life: .8, rise: true });
    };
    const ring = (x, z, r, col, dur = .5) => {
      const m = flat(new THREE.Mesh(new THREE.RingGeometry(.85, 1, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide })), .1);
      m.position.x = x; m.position.z = z; fx.push({ m, r, dur, t: 0 });
    };
    const slash = (src, t, col = 0xffffff) => {
      const m = new THREE.Mesh(slashGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide }));
      m.position.set(t.x, 1.4, t.z); m.rotation.set(0, Math.atan2(t.x - src.x, t.z - src.z), .7); scene.add(m);
      fx.push({ m, r: .8, dur: .18, t: 0 });
    };
    const float = (x, z, text, col = "#fff", y = 3) => {
      if (!cfg.dmg) return;
      const el = document.createElement("div"); el.className = "a-f"; el.textContent = text; el.style.color = col; hud.appendChild(el);
      floats.push({ el, x, y, z, t: 0 });
    };
    let shake = 0;

    // Units
    let units = [], projectiles = [], zones = [], over = false, time = 0, waveTimer = FIRST_WAVE, wave = 0, locked = false;
    const queue = [], camps = [];

    function spawn(kind, team, x, z, p = {}) {
      const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
      const col = colorOf(team); let hgt = 2.4;
      if (kind === "minion") { body.add(p.ranged ? Object.assign(mk(new THREE.ConeGeometry(.6, 1.5, 5), col), { position: new THREE.Vector3(0, .75, 0) }) : Object.assign(mk(new THREE.BoxGeometry(1, 1.2, 1), col), { position: new THREE.Vector3(0, .6, 0) })); hgt = 2; }
      if (kind === "tower") { const a = mk(new THREE.CylinderGeometry(1, 1.5, 5, 6), 0x33364d, .1); a.position.y = 2.5; const b = mk(new THREE.OctahedronGeometry(1.1), col, .9); b.position.y = 5.8; body.add(a, b); hgt = 8; }
      if (kind === "core") { const a = mk(new THREE.OctahedronGeometry(3), col, .8); a.scale.y = 2; a.position.y = 6; const r = mk(new THREE.TorusGeometry(4.5, .2, 6, 24), col, 1); r.rotation.x = Math.PI / 2; r.position.y = 5; body.add(a, r); hgt = 12; }
      if (kind === "camp") { const a = mk(new THREE.IcosahedronGeometry(1.5), 0xa3e635, .5); a.position.y = 1.5; body.add(a); hgt = 4; }
      if (kind === "hero") {
        const a = mk(new THREE.CylinderGeometry(.7, .9, 1.8, 6), col, .4); a.position.y = .9;
        const h = mk(new THREE.IcosahedronGeometry(.6), 0xe9d5ff, .5); h.position.y = 2.2;
        const g = mk(new THREE.BoxGeometry(.3, .3, 1.4), 0x8b5cf6, 1); g.position.set(.7, 1.4, .7);
        body.add(a, h, g); hgt = 3.6;
      }
      root.position.set(x, 0, z); scene.add(root);
      const u = { kind, team, x, z, r: p.r || 1, maxHp: p.hp || 1, hp: p.hp || 1, dmg: 0, range: 0, cd: 0, rate: 1, speed: 0, root, body, h: hgt, slow: 0, ...p };
      units.push(u); return u;
    }

    const hostile = (a, b) => !b.dead && a.team !== b.team && ((a.team !== 2 && b.team !== 2) || a.kind === "hero" || b.kind === "hero");
    const open = e => !(e.prot && !e.prot.dead);
    const nearest = (u, rng, pred = () => true) => {
      let best = null, bd = rng;
      for (const e of units) { if (!hostile(u, e) || !pred(e)) continue; const d = dist(u, e) - e.r; if (d < bd) { bd = d; best = e; } }
      return best;
    };
    const hpOf = u => (u.st ? u.st.hp : u.hp);
    const maxOf = u => (u.st ? u.st.maxHp : u.maxHp);
    const moveToward = (u, tx, tz, speed, dt) => {
      const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
      if (d < .05) return;
      const step = Math.min(d, speed * dt); u.x += dx / d * step; u.z += dz / d * step;
      u.x = Math.max(-W, Math.min(W, u.x)); const ez = edgeZ(u.x) - 1; u.z = Math.max(-ez, Math.min(ez, u.z));
      u.body.rotation.y = Math.atan2(dx, dz);
    };

    function shoot(src, t, dmg, col, crit = false, speed = 32) {
      const m = mk(new THREE.SphereGeometry(.3, 6, 6), col, 1); m.position.set(src.x, 1.8, src.z); scene.add(m);
      const proj = { x: src.x, y: 1.8, z: src.z, t, dmg, src, m, speed, crit };
      projectiles.push(proj); return proj;
    }

    function hurt(t, amt, src, crit = false) {
      if (t.dead || over) return;
      if (t.prot && !t.prot.dead) return;
      if (t.st) t.st.hit(amt); else t.hp -= amt;
      if (t.kind === "camp" && src && src.kind === "hero") t.aggro = src;
      if (src && src.b && src.b.ult > 0) src.st.heal(amt * .5);
      if (src === player || t === player) float(t.x, t.z, Math.round(amt) + (crit ? "!" : ""), crit ? "#fbbf24" : t === player ? "#f87171" : "#fff");
      burst(t.x, 1.6, t.z, colorOf(t.team), 3, 4);
      if (hpOf(t) <= 0) kill(t, src);
    }

    function kill(t, src) {
      t.dead = true;
      const big = t.kind === "tower" || t.kind === "core";
      if (big) { shake = 1.4; ring(t.x, t.z, 14, colorOf(t.team), .9); burst(t.x, 4, t.z, colorOf(t.team), 40, 14); beep(90, .6, "sawtooth", .3, -50); }
      else burst(t.x, 1, t.z, colorOf(t.team), 12, 7);
      if (t.kind === "hero") { shake = Math.max(shake, .5); t.deaths++; t.respawn = 5 + t.st.level * 1.5; t.root.visible = false; t.target = null; beep(200, .4, "sawtooth", .2, -150); }
      const gold = { minion: 22, camp: 75, hero: 300, tower: 150, core: 0 }[t.kind] || 0;
      const xp = { minion: 42, camp: 90, hero: 200, tower: 100 }[t.kind] || 0;
      if (src && src.kind === "hero") {
        src.st.gain(gold); float(t.x, t.z, "+" + gold, "#facc15", 4);
        if (t.kind === "minion" || t.kind === "camp") src.cs++;
        if (t.kind === "hero") src.kills++;
        if (t.kind === "camp") { src.b.ad = 30; src.st.heal(src.st.maxHp * .15); ring(src.x, src.z, 4, 0xa3e635, .6); }
      }
      const near = heroes.filter(h => h.team !== t.team && !h.dead && dist(h, t) < 30);
      near.forEach(h => { if (h.st.addXp(xp / near.length)) { ring(h.x, h.z, 6, 0xfacc15, .8); beep(660, .3, "triangle", .2, 400); } });
      if (t.kind === "camp") camps.find(c => c.unit === t).timer = 60;
      if (t.kind === "core") finish(t.team === 0 ? 1 : 0);
      if (t.kind !== "hero") scene.remove(t.root);
    }

    function attack(u, t) {
      u.cd = 1 / u.rate; u.body.rotation.y = Math.atan2(t.x - u.x, t.z - u.z);
      if (u.melee) { slash(u, t, u.kind === "minion" ? colorOf(u.team) : 0xffffff); hurt(t, u.dmg, u); burst(t.x, 1.4, t.z, 0xffffff, 3, 4); }
      else shoot(u, t, u.dmg, u.kind === "tower" ? colorOf(u.team) : 0xfde68a, false, u.kind === "tower" ? 26 : 22);
    }

    // Base setup
    const heroes = [];
    const cores = [];
    for (const team of [0, 1]) {
      const sx = team === 0 ? -1 : 1;
      const core = spawn("core", team, sx * 57, 0, { hp: 4000, r: 3 }); cores.push(core);
      const guard = spawn("tower", team, sx * 48, 0, { hp: 2600, r: 1.5, range: 14, dmg: 110, rate: .8 }); core.prot = guard;
      for (const s of [-1, 1]) {
        const outer = spawn("tower", team, sx * 24, s * laneZ(sx * 24), { hp: 2200, r: 1.5, range: 13, dmg: 90, rate: .8 });
        spawn("tower", team, sx * 38, s * laneZ(sx * 38), { hp: 2400, r: 1.5, range: 13, dmg: 95, rate: .8, prot: outer });
      }
    }
    units.filter(u => u.kind === "tower").forEach(t => {
      t.ringMesh = flat(new THREE.Mesh(new THREE.RingGeometry(t.range - .2, t.range, 48), new THREE.MeshBasicMaterial({ color: colorOf(t.team), transparent: true, opacity: .22, side: THREE.DoubleSide })), .08);
      t.ringMesh.position.x = t.x; t.ringMesh.position.z = t.z;
      t.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: colorOf(t.team) }));
      t.line.visible = false; scene.add(t.line);
    });
    for (const [cx, cz] of [[-13, 0], [13, 0], [0, 14], [0, -14]]) {
      const c = { cx, cz, timer: 0, unit: null };
      const make = () => { c.unit = spawn("camp", 2, cx, cz, { hp: 550, r: 1.6, dmg: 28, range: 3, rate: 1, melee: true, speed: 5, home: { x: cx, z: cz } }); };
      c.make = make; make(); camps.push(c);
    }

    // Lane waypoints: routes[lane][team], top lane = -1 (-z), bottom lane = 1 (+z); Blue core to Red core, reversed for Red
    const laneStops = [-53, -46, -39, -32, -25, -18, -11, -5, 0, 5, 11, 18, 25, 32, 39, 46, 53];
    const makeRoute = lane => {
      const blueToRed = [new THREE.Vector3(cores[0].x, 0, cores[0].z), ...laneStops.map(x => new THREE.Vector3(x, 0, lane * laneZ(x))), new THREE.Vector3(cores[1].x, 0, cores[1].z)];
      return [blueToRed, blueToRed.slice().reverse()];
    };
    const routes = { [-1]: makeRoute(-1), [1]: makeRoute(1) };

    function makeHero(team, isPlayer, lane) {
      const sx = team === 0 ? -1 : 1;
      const u = spawn("hero", team, sx * 54, isPlayer ? 0 : lane * 4, { r: 1, range: 11, st: new Stats(), isPlayer, lane, kills: 0, deaths: 0, cs: 0, respawn: 0, atk: 0, melee: false, recall: 0, rate: 1, dmg: 0 });
      u.b = { as: 0, asM: 0, ms: 0, msM: 0, ult: 0, ultAs: 0, ultMs: 0, ad: 0 }; u.ghost = 0; u.kick = 0;
      u.pad = { t: 0, spark: 0, hp: 0, mp: 0 };
      u.st.upgrade(isPlayer ? 2 : 0); heroes.push(u); return u;
    }
    const player = makeHero(0, true, 0);
    if (withBots) { makeHero(0, false, 1); makeHero(1, false, 1); makeHero(1, false, -1); }

    // Abilities
    const aspd = u => u.st.as * (1 + (u.b.as > 0 ? u.b.asM : 0) + (u.b.ult > 0 ? u.b.ultAs : 0));
    function cast(u, i, tx, tz) {
      if (u.dead || (u === player && locked)) return;
      const s = u.st, r = s.rank(i);
      if (!r || s.cd(i) > 0 || !s.useMana(COST[i])) return;
      s.setCd(i, BASE_CD[i] - (i < 3 ? r : r * 8));
      if (i === 0) { u.b.as = 5; u.b.asM = .4 + .15 * (r - 1); ring(u.x, u.z, 3.5, 0xa78bfa, .5); beep(300, .3, "sawtooth", .15, 500); }
      if (i === 1) { u.b.ms = 3; u.b.msM = .35 + .06 * (r - 1); ring(u.x, u.z, 3, 0x38bdf8, .4); beep(500, .25, "triangle", .15, 600); }
      if (i === 2) {
        const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz) || 1;
        const m = mk(new THREE.SphereGeometry(.7, 8, 8), 0xe879f9, 1.2); m.position.set(u.x, 1.6, u.z); scene.add(m);
        projectiles.push({ orb: true, x: u.x, y: 1.6, z: u.z, dx: dx / d, dz: dz / d, left: 24, src: u, m, speed: 30, rank: r });
        beep(180, .3, "square", .15, 300);
      }
      if (i === 3) { u.b.ult = 7; u.b.ultAs = [0, .5, .8, 1.2][r]; u.b.ultMs = [0, .4, .5, .6][r]; ring(u.x, u.z, 7, 0xdc2626, .8); shake = .6; beep(110, .8, "sawtooth", .25, 300); }
    }

    function detonate(o) {
      const m = flat(new THREE.Mesh(new THREE.CircleGeometry(5, 6), new THREE.MeshBasicMaterial({ color: 0xc026d3, transparent: true, opacity: .4 })), .12);
      m.position.x = o.x; m.position.z = o.z;
      zones.push({ x: o.x, z: o.z, r: 5, t: 2, tick: 0, src: o.src, rank: o.rank, m, team: o.src.team });
      ring(o.x, o.z, 5, 0xe879f9, .4); burst(o.x, 1, o.z, 0xe879f9, 18, 9); beep(120, .4, "sawtooth", .2, -60);
    }

    // Input
    const keys = {}, mouse = { x: 0, y: 0 }, plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ray = new THREE.Raycaster(), mp = new THREE.Vector3();
    const groundAt = () => { ray.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera); ray.ray.intersectPlane(plane, mp); return mp; };
    const pick = () => { const p = groundAt(); let best = null, bd = 1e9; for (const e of units) { if (!hostile(player, e)) continue; const d = Math.hypot(e.x - p.x, e.z - p.z) - e.r; if (d < 2 && d < bd) { bd = d; best = e; } } return best; };
    const upgradeSkill = i => { if (player.st.upgrade(i)) beep(880, .15, "triangle", .12); };
    const onKey = e => {
      const k = e.key.toLowerCase(); keys[k] = true;
      const slot = [binds.s1, binds.s2, binds.s3, binds.s4].indexOf(k);
      if (slot >= 0) { if (e.ctrlKey) { e.preventDefault(); upgradeSkill(slot); } else { const p = groundAt(); cast(player, slot, p.x, p.z); } }
      if (k === " ") { e.preventDefault(); const t = pick(); if (t) player.target = t; }
      if (k === binds.recall && !player.dead) { player.recall = 4; shopEl.style.display = shopEl.style.display === "block" ? "none" : "block"; }
      if (k === "y") cfg.lock = !cfg.lock;
    };
    addEventListener("keydown", onKey); addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
    addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });
    renderer.domElement.addEventListener("contextmenu", e => e.preventDefault());
    renderer.domElement.addEventListener("mousedown", e => { if (e.button === 2) { const t = pick(); if (t) { player.target = t; } else { const p = groundAt(); player.moveTo = { x: p.x, z: p.z }; player.target = null; } ring(mp.x, mp.z, 1.2, 0xffffff, .3); } });

    // HUD
    ui.innerHTML = "";
    const hud = document.createElement("div"); hud.id = "a-hud"; ui.appendChild(hud);
    hud.innerHTML = `<div id=a-top class=p></div>
      <div id=a-bot><div class=p><div style="font-size:18px;color:#c4b5fd">LV <b id=lv>1</b></div><div class=a-bar><i id=hpb style="background:#22c55e"></i><span id=hpt></span></div><div class=a-bar><i id=mpb style="background:#3b82f6"></i><span id=mpt></span></div><div class=a-bar style="height:8px"><i id=xpb style="background:#a855f7"></i></div><div id=kda></div><div id=gold style="color:#facc15"></div></div>
      ${["Overclocked Barrage", "Phase Surge", "Rift Canister", "BERSERK"].map((n, i) => `<div class=a-ab data-i=${i} title="${n}"><button class=plus>+</button><span class=cost>${COST[i]}</span><span class=k></span><span class=pips></span><div class=cd></div></div>`).join("")}</div>
      <canvas id=a-mm width=200 height=120></canvas>
      <div id=a-shop class=p><b>SHOP (B recalls)</b><button data-b=ad>+6 Attack Damage 250g</button><button data-b=as>+12% Attack Speed 250g</button><button data-b=hp>+120 Max HP 250g</button><button data-b=ms>+0.6 Move Speed 200g</button></div>`;
    const barCanvas = document.createElement("canvas");
    barCanvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";
    hud.insertBefore(barCanvas, hud.firstChild);
    const barCtx = barCanvas.getContext("2d"), barVec = new THREE.Vector3();
    const shopEl = hud.querySelector("#a-shop"), mm = hud.querySelector("#a-mm"), mctx = mm.getContext("2d");
    const abs = [...hud.querySelectorAll(".a-ab")];
    abs.forEach((a, i) => { a.querySelector(".plus").onclick = () => upgradeSkill(i); });
    shopEl.querySelectorAll("button").forEach(b => { b.onclick = () => { if (player.st.buy(b.dataset.b)) beep(700, .1, "triangle"); }; });
    const $h = id => hud.querySelector(id);

    function drawBars() {
      const w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (barCanvas.width !== pw || barCanvas.height !== ph) { barCanvas.width = pw; barCanvas.height = ph; }
      barCtx.setTransform(dpr, 0, 0, dpr, 0, 0); barCtx.clearRect(0, 0, w, h);
      camera.updateMatrixWorld();
      const sc = clamp(h / 900, .75, 1.3), widths = { minion: 44, camp: 58, hero: 86, tower: 92, core: 130 };
      barCtx.textAlign = "center"; barCtx.textBaseline = "middle"; barCtx.font = `bold ${Math.round(11 * sc)}px system-ui,sans-serif`;
      for (const u of units) {
        if (u.dead || !u.root.visible) continue;
        const max = maxOf(u), hp = clamp(hpOf(u), 0, max);
        if (!(max > 0) || !(hp > 0)) continue;
        barVec.set(u.x, u.h + .8, u.z).project(camera);
        if (barVec.z >= 1 || barVec.z < -1 || Math.abs(barVec.x) > 1.15 || Math.abs(barVec.y) > 1.15) continue;
        const bw = (widths[u.kind] || 44) * sc, bh = (u.kind === "hero" ? 9 : 6) * sc;
        const x = (barVec.x * .5 + .5) * w - bw / 2, y = (-barVec.y * .5 + .5) * h;
        const fill = u === player ? "#22d3ee" : u.team === player.team ? "#22c55e" : u.team === 2 ? "#facc15" : "#dc143c";
        barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, y - 1.5, bw + 3, bh + 3);
        barCtx.fillStyle = "#1c1d27"; barCtx.fillRect(x, y, bw, bh);
        barCtx.fillStyle = fill; barCtx.fillRect(x, y, bw * hp / max, bh);
        barCtx.fillStyle = "rgba(255,255,255,.2)"; barCtx.fillRect(x, y, bw * hp / max, bh * .35);
        if (bw / (max / SEGMENT_HP) >= 3) { barCtx.fillStyle = "rgba(0,0,0,.8)"; for (let v = SEGMENT_HP; v < max; v += SEGMENT_HP) barCtx.fillRect(x + bw * v / max - .5, y, 1, bh); }
        let badgeH = bh;
        if (u.kind === "hero") {
          const mh = 4 * sc, my = y + bh + 3, mana = clamp(u.st.mana / u.st.maxMana, 0, 1);
          barCtx.fillStyle = "#05060a"; barCtx.fillRect(x - 1.5, my - 1.5, bw + 3, mh + 3);
          barCtx.fillStyle = "#1c1d27"; barCtx.fillRect(x, my, bw, mh);
          barCtx.fillStyle = "#3b82f6"; barCtx.fillRect(x, my, bw * mana, mh);
          badgeH = bh + 3 + mh;
          const rr = 9 * sc, cx = x - rr - 4 * sc, cy = y + badgeH / 2;
          barCtx.beginPath(); barCtx.arc(cx, cy, rr, 0, Math.PI * 2); barCtx.fillStyle = "#0f0f17"; barCtx.fill();
          barCtx.lineWidth = 2; barCtx.strokeStyle = fill; barCtx.stroke();
          barCtx.fillStyle = "#fff"; barCtx.fillText(String(u.st.level), cx, cy + .5);
        }
      }
    }

    function drawMinimap() {
      mm.style.transform = `scale(${cfg.mini})`;
      const X = x => (x + 64) / 128 * 200, Z = z => (z + 34) / 68 * 120;
      mctx.clearRect(0, 0, 200, 120); mctx.beginPath();
      outline.forEach((p, i) => (i ? mctx.lineTo(X(p[0]), Z(p[1])) : mctx.moveTo(X(p[0]), Z(p[1]))));
      mctx.closePath(); mctx.strokeStyle = "#8b5cf6"; mctx.stroke();
      for (const u of units) {
        if (u.dead && u.kind !== "hero") continue; if (u.dead) continue;
        mctx.fillStyle = hex(colorOf(u.team)); const s = u.kind === "core" ? 7 : u.kind === "tower" ? 5 : u.kind === "hero" ? 6 : 3;
        mctx.fillRect(X(u.x) - s / 2, Z(u.z) - s / 2, s, s);
      }
      mctx.strokeStyle = "#fff"; mctx.strokeRect(X(player.x) - 4, Z(player.z) - 4, 8, 8);
    }

    function updateHud() {
      const s = player.st, hpNow = clamp(s.hp, 0, s.maxHp), mpNow = clamp(s.mana, 0, s.maxMana);
      $h("#lv").textContent = s.level;
      $h("#hpb").style.width = clamp(hpNow / s.maxHp * 100, 0, 100) + "%"; $h("#hpt").textContent = `${Math.ceil(hpNow)} / ${Math.round(s.maxHp)}`;
      $h("#mpb").style.width = clamp(mpNow / s.maxMana * 100, 0, 100) + "%"; $h("#mpt").textContent = `${Math.ceil(mpNow)} / ${Math.round(s.maxMana)}`;
      $h("#xpb").style.width = (s.level >= 20 ? 100 : s.xp / s.need * 100) + "%";
      $h("#kda").textContent = `K ${player.kills}  D ${player.deaths}  CS ${player.cs}`;
      $h("#gold").textContent = `Gold ${Math.floor(s.gold)}`;
      const mins = Math.floor(time / 60), secs = String(Math.floor(time % 60)).padStart(2, "0");
      $h("#a-top").textContent = `${mins}:${secs}   Next wave ${Math.max(0, Math.ceil(waveTimer))}s` + (locked ? "   TAMPER LOCK" : "") + (player.dead ? `   Respawn ${Math.ceil(player.respawn)}s` : "");
      abs.forEach((a, i) => {
        const r = s.rank(i), max = i === 3 ? 3 : 6, cd = s.cd(i);
        a.querySelector(".k").textContent = [binds.s1, binds.s2, binds.s3, binds.s4][i].toUpperCase();
        a.querySelector(".pips").textContent = "●".repeat(r) + "○".repeat(max - r);
        const c = a.querySelector(".cd"); c.style.display = cd > 0 ? "block" : "none"; c.textContent = Math.ceil(cd);
        a.style.opacity = r ? 1 : .45;
        a.querySelector(".plus").style.display = (i < 3 ? s.sp > 0 && r < 6 : s.up > 0 && r < 3) ? "block" : "none";
      });
    }

    // Bots
    function botThink(u, dt) {
      const s = u.st, sx = u.team === 0 ? -1 : 1, home = { x: sx * 54, z: 0 };
      for (let i = 0; i < 4; i++) if (s.rank(i) < (i < 3 ? 6 : 3)) s.upgrade(i);
      if (s.gold > 300) s.buy(["ad", "as", "hp", "ms"][Math.random() * 4 | 0]);
      if (s.hp < s.maxHp * .35 || u.retreat) {
        u.retreat = s.hp < s.maxHp * .8 && dist(u, home) < 70 ? true : false;
        moveToward(u, home.x, home.z, s.ms, dt); if (dist(u, home) < 8) u.retreat = s.hp < s.maxHp * .9; return;
      }
      const foe = nearest(u, 13, e => e.kind === "hero") || nearest(u, 12, e => (e.kind === "minion" || e.kind === "tower" || e.kind === "core") && open(e));
      if (foe) {
        const d = dist(u, foe);
        if (d > u.range - 1) moveToward(u, foe.x, foe.z, aspdSpeed(u), dt);
        else if (u.cd <= 0) { fireHero(u, foe); }
        if (foe.kind === "hero") { cast(u, 2, foe.x, foe.z); if (s.hp < s.maxHp * .7) cast(u, 3); }
        cast(u, 0); if (d > 8) cast(u, 1);
      } else {
        const path = laneZ, tx = -sx * 50, x = u.x + -sx * 10;
        moveToward(u, Math.max(-W, Math.min(W, x)), u.lane * path(Math.max(-W, Math.min(W, x))), aspdSpeed(u), dt); void tx;
      }
    }
    const aspdSpeed = u => u.st.ms * (1 + (u.b.ms > 0 ? u.b.msM * u.b.ms / 3 : 0) + (u.b.ult > 0 ? u.b.ultMs : 0)) * (u.slow > 0 ? .6 : 1);
    function fireHero(u, t) {
      const s = u.st; let d = s.ad * (u.b.ad > 0 ? 1.15 : 1); const crit = Math.random() < .12; if (crit) d *= 1.75;
      u.cd = 1 / aspd(u); u.kick = .3; u.body.rotation.y = Math.atan2(t.x - u.x, t.z - u.z);
      shoot(u, t, d, u.b.as > 0 ? 0xe879f9 : 0xa78bfa, crit).refund = AUTO_MANA;
      if (u.b.as > 0) shoot(u, t, d * .3, 0xf0abfc, false, 40);
      beep(crit ? 700 : 520, .06, "square", .08, -200);
    }

    function finish(winner) {
      over = true;
      setTimeout(() => {
        const o = document.createElement("div"); o.className = "a-screen";
        o.style.zIndex = 20; o.innerHTML = `<h1>${winner === 0 ? "VICTORY" : "DEFEAT"}</h1><button>Return to menu</button>`;
        o.querySelector("button").onclick = () => location.reload(); ui.appendChild(o);
      }, 1500);
    }

    // Main loop
    let camX = player.x, camZ = player.z, last = performance.now(), ghostT = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!over) step(dt);
      render(dt);
    }

    function advanceWaypoint(u) {
      const route = u.path, end = route.length - 1;
      while (u.wp < end) {
        const cur = route[u.wp], next = route[u.wp + 1];
        const reached = Math.hypot(u.x - cur.x, u.z - cur.z) < 1.5;
        const passed = Math.hypot(u.x - next.x, u.z - next.z) < Math.hypot(cur.x - next.x, cur.z - next.z) * .6;
        if (reached || passed) u.wp++; else break;
      }
    }

    function minionStep(u, dt) {
      const speed = u.speed * (u.slow > 0 ? .6 : 1);
      let foe = u.focus && !u.focus.dead && dist(u, u.focus) - u.focus.r < 11 ? u.focus : null;
      u.scan -= dt;
      if (!foe || (foe.kind !== "minion" && u.scan <= 0)) {
        u.scan = .4;
        foe = nearest(u, 9, e => e.kind === "minion") || nearest(u, 9, open);
      }
      u.focus = foe;
      if (foe) {
        if (dist(u, foe) - foe.r > u.range) moveToward(u, foe.x, foe.z, speed, dt);
        else if (u.cd <= 0) attack(u, foe);
        return;
      }
      advanceWaypoint(u);
      const target = u.path[u.wp];
      moveToward(u, target.x, target.z, speed, dt);
    }

    function fountain(u, dt) {
      const s = u.st, hp0 = s.hp, mp0 = s.mana, pad = u.pad;
      s.refill(FOUNTAIN_RATE * dt);
      const gainedHp = s.hp - hp0, gainedMp = s.mana - mp0;
      if (gainedHp <= 0 && gainedMp <= 0) { pad.t = 0; pad.hp = 0; pad.mp = 0; return; }
      pad.hp += gainedHp; pad.mp += gainedMp; pad.t += dt; pad.spark -= dt;
      if (pad.spark <= 0) { pad.spark = .06; sparkle(u.x, u.z, 0x4ade80); sparkle(u.x, u.z, 0x60a5fa); }
      if (pad.t >= .5) {
        if (u === player) {
          if (pad.hp >= 1) float(u.x - 1.4, u.z, "+" + Math.round(pad.hp) + " HP", "#4ade80", 3.4);
          if (pad.mp >= 1) float(u.x + 1.4, u.z, "+" + Math.round(pad.mp) + " MP", "#60a5fa", 3);
        }
        pad.t = 0; pad.hp = 0; pad.mp = 0;
      }
    }

    function step(dt) {
      time += dt; waveTimer -= dt;
      if (waveTimer <= 0) {
        waveTimer += WAVE_GAP; wave++;
        for (const team of [0, 1]) for (const lane of [-1, 1]) for (let k = 0; k < 5; k++) queue.push({ at: time + k * .8, team, lane, ranged: k >= 3 });
      }
      for (let i = queue.length - 1; i >= 0; i--) {
        const q = queue[i]; if (q.at > time) continue; queue.splice(i, 1);
        const route = routes[q.lane][q.team], base = route[0], sx = q.team === 0 ? 1 : -1;
        spawn("minion", q.team, base.x + sx * 4, q.lane * 3, { hp: 280 + wave * 10, dmg: q.ranged ? 20 : 16, range: q.ranged ? 8 : 2.2, melee: !q.ranged, ranged: q.ranged, rate: .9, speed: 4.5, lane: q.lane, r: .8, path: route, wp: 1, scan: 0, focus: null });
      }
      camps.forEach(c => { if (c.unit.dead) { c.timer -= dt; if (c.timer <= 0) c.make(); } });

      // anti-tamper
      if (!locked && !heroes.every(h => h.st.valid())) { locked = true; float(player.x, player.z, "Integrity violation", "#f87171", 5); }

      for (const u of units) {
        if (u.dead && u.kind !== "hero") continue;
        u.cd -= dt; u.slow -= dt; u.kick = Math.max(0, (u.kick || 0) - dt * 2);
        if (u.kind === "minion") minionStep(u, dt);
        else if (u.kind === "tower") {
          const foe = nearest(u, u.range, e => e.kind === "minion") || nearest(u, u.range);
          u.line.visible = !!foe;
          if (foe) { u.line.geometry.setFromPoints([new THREE.Vector3(u.x, 6, u.z), new THREE.Vector3(foe.x, 1.5, foe.z)]); if (u.cd <= 0) attack(u, foe); }
        } else if (u.kind === "camp") {
          const tgt = u.aggro && !u.aggro.dead && dist(u, u.aggro) < 14 ? u.aggro : null;
          if (tgt) { if (dist(u, tgt) > u.range) moveToward(u, tgt.x, tgt.z, u.speed, dt); else if (u.cd <= 0) attack(u, tgt); }
          else { u.aggro = null; moveToward(u, u.home.x, u.home.z, u.speed, dt); u.hp = Math.min(u.maxHp, u.hp + 40 * dt); }
        } else if (u.kind === "hero") heroStep(u, dt);
        if (u.kind === "core" || u.kind === "tower") u.body.rotation.y += dt * (u.kind === "core" ? 1 : .6);
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        if (p.orb) {
          const d = p.speed * dt; p.x += p.dx * d; p.z += p.dz * d; p.left -= d; p.m.position.set(p.x, 1.6, p.z);
          const hit = units.some(e => hostile(p.src, e) && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1);
          if (hit || p.left <= 0) { detonate(p); scene.remove(p.m); projectiles.splice(i, 1); }
          continue;
        }
        if (p.t.dead) { scene.remove(p.m); projectiles.splice(i, 1); continue; }
        const dx = p.t.x - p.x, dz = p.t.z - p.z, d = Math.hypot(dx, dz);
        if (d < .8 + p.t.r * .3) {
          hurt(p.t, p.dmg, p.src, p.crit);
          if (p.refund && p.src.st) p.src.st.gainMana(p.refund);
          scene.remove(p.m); projectiles.splice(i, 1); continue;
        }
        p.x += dx / d * p.speed * dt; p.z += dz / d * p.speed * dt; p.m.position.set(p.x, 1.8, p.z);
      }

      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i]; z.t -= dt; z.tick -= dt; z.m.rotation.z += dt * 3;
        if (z.tick <= 0) {
          z.tick = .25;
          for (const e of units) if (hostile(z.src, e) && Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.r * .5) { hurt(e, 8 + 7 * z.rank + z.src.st.ad * .12, z.src); e.slow = .4; }
        }
        if (z.t <= 0) { scene.remove(z.m); zones.splice(i, 1); }
      }
      units = units.filter(u => !u.dead || u.kind === "hero");
    }

    function heroStep(u, dt) {
      const s = u.st;
      if (u.dead) { u.respawn -= dt; if (u.respawn <= 0) { u.dead = false; s.restore(); u.root.visible = true; const sx = u.team === 0 ? -1 : 1; u.x = sx * 54; u.z = 0; } return; }
      s.tick(dt);
      for (const k of ["as", "ms", "ult", "ad"]) u.b[k] = Math.max(0, u.b[k] - dt);
      const pad = pads[u.team];
      if (Math.hypot(u.x - pad.x, u.z - pad.z) < pad.r) fountain(u, dt);
      u.body.scale.set(1, 1, 1 - u.kick);
      if (u.b.ms > 0 || u.b.ult > 0) { u.ghost -= dt; if (u.ghost <= 0) { u.ghost = .08; burst(u.x, 1, u.z, u.b.ult > 0 ? 0xdc2626 : 0x38bdf8, 1, 1); } }
      if (u.b.as > 0 && Math.random() < .3) burst(u.x + .7, 1.4, u.z, 0xa78bfa, 1, 2);
      if (!u.isPlayer) return botThink(u, dt);
      let vx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), vz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
      if (vx || vz) {
        const l = Math.hypot(vx, vz); vx /= l; vz /= l; u.target = null; u.moveTo = null; u.recall = 0;
        moveToward(u, u.x + vx, u.z + vz, aspdSpeed(u), dt);
      } else if (u.target && !u.target.dead) {
        u.recall = 0;
        if (dist(u, u.target) - u.target.r > u.range) moveToward(u, u.target.x, u.target.z, aspdSpeed(u), dt);
        else if (u.cd <= 0 && !locked) fireHero(u, u.target);
      } else if (u.moveTo) { moveToward(u, u.moveTo.x, u.moveTo.z, aspdSpeed(u), dt); if (Math.hypot(u.moveTo.x - u.x, u.moveTo.z - u.z) < .3) u.moveTo = null; u.recall = 0; }
      if (u.recall > 0) { u.recall -= dt; if (u.recall <= 0) { u.x = -54; u.z = 0; ring(u.x, u.z, 6, 0x8b5cf6, .6); beep(400, .4, "triangle", .15, 400); } }
    }

    const v3 = new THREE.Vector3();
    function render(dt) {
      for (const u of units) {
        if (u.dead) continue;
        u.root.position.set(u.x, 0, u.z);
      }
      for (let i = fx.length - 1; i >= 0; i--) {
        const e = fx[i]; e.t += dt; const k = e.t / e.dur; e.m.scale.setScalar(.5 + e.r * k); e.m.material.opacity = 1 - k;
        if (k >= 1) { scene.remove(e.m); fx.splice(i, 1); }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life -= dt; if (!p.rise) p.vy -= 18 * dt;
        p.m.position.x += p.vx * dt; p.m.position.y = Math.max(.1, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt; p.m.scale.setScalar(Math.max(.01, p.life * 2));
        if (p.life <= 0) { scene.remove(p.m); particles.splice(i, 1); }
      }
      shake = Math.max(0, shake - dt * 2.5);
      if (cfg.lock) { const k = 1 - Math.exp(-dt / Math.max(.01, cfg.cam)); camX += (player.x - camX) * k; camZ += (player.z - camZ) * k; }
      else { const sp = 30 * dt; if (mouse.x < 20) camX -= sp; if (mouse.x > innerWidth - 20) camX += sp; if (mouse.y < 20) camZ -= sp; if (mouse.y > innerHeight - 20) camZ += sp; }
      const pitch = 55 * rad, D = 40;
      camera.position.set(camX + (Math.random() - .5) * shake, Math.sin(pitch) * D + (Math.random() - .5) * shake, camZ + Math.cos(pitch) * D);
      camera.lookAt(camX, 0, camZ); camera.updateMatrixWorld();
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]; f.t += dt; v3.set(f.x, f.y + f.t * 2, f.z).project(camera);
        f.el.style.left = (v3.x * .5 + .5) * innerWidth + "px"; f.el.style.top = (-v3.y * .5 + .5) * innerHeight + "px"; f.el.style.opacity = 1 - f.t;
        if (f.t >= 1) { f.el.remove(); floats.splice(i, 1); }
      }
      drawBars(); updateHud(); drawMinimap(); renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }

  menu();
}

Promise.all([
  load("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"),
  load("https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js").catch(() => null)
]).then(start).catch(() => { document.body.insertAdjacentHTML("beforeend", "<p style='color:#fff;position:fixed;top:10px;left:10px'>Failed to load Three.js.</p>"); });
})();
