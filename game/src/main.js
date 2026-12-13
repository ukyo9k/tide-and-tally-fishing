// main.js — Tide & Tally: one day of fishing on Lantern Bay.
// Aim and charge a cast, read the bobber, hook on the plunge, then reel
// against a living tension meter. Sell the basket, upgrade your tackle,
// and chase the rare fish that only stir at dawn, dusk and in the rain.

import { clamp, formatCoins, lerp, makeRng, pickWeighted, range, TAU } from "./rng.js";
import { SPECIES, SPOTS, UPGRADES, WEATHERS, speciesWeight } from "./species.js";
import { SoundBank } from "./audio.js";
import { drawFish, fishMouth } from "./fish-art.js";
import {
  DECK_Y, HAND, H, PIER_END_X, W, WATER_Y,
  drawBuoys, drawLakebed, drawPierAndAngler, drawSky, drawSurface, drawWaterBase, rodTipFor,
} from "./scene.js";
import {
  drawCatchCard, drawDayEnd, drawHelp, drawHud, drawLedger, drawMessageCard,
  drawPaused, drawPowerMeter, drawPrompt, drawTensionMeter, drawTitle, drawToast,
  ledgerLayout, titleLayout,
} from "./panels.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213);
const rng = makeRng(seed);
const sound = new SoundBank();

const DAY_SECONDS = 360; // six real minutes, dawn to dusk
const SPOT_POWER = { shallows: 22, reeds: 55, deep: 90 };

const g = {
  t: 0,
  phase: "title", // title aim charging flying waiting bite reeling caught message dayEnd
  overlay: null, // ledger | help
  paused: false,
  demo: false,
  dayT: 0.02,
  weather: WEATHERS[0],
  weatherTimer: 55,
  spot: SPOTS[0],
  spotPower: SPOT_POWER.shallows,
  aimAngle: -0.72,
  power: 0,
  powerDir: 1,
  coins: 40,
  basketValue: 0,
  earnedToday: 0,
  catchCount: 0,
  log: [],
  bestCatch: null,
  lastCatch: null,
  gear: { rod: 0, bait: 0, lure: 0, line: 0 },
  heroSpecies: SPECIES.find((s) => s.id === "koi"),
  // Cast / bobber / hooked fish
  castFrom: { x: 0, y: 0 },
  landing: { x: 470, y: WATER_Y },
  castT: 0,
  bobber: { x: 470, y: WATER_Y },
  bobberDip: 0,
  actualSpot: SPOTS[0],
  castAccuracy: 1,
  waitTimer: 0,
  nibbleTimer: 0,
  biteWindow: 0,
  incoming: null, // {species, x, y, dir, scale}
  hooked: null,
  hookedKg: 0,
  tension: 0,
  greenZone: [34, 68],
  fishDist: 0,
  fishDistMax: 30,
  fishStamina: 1,
  surge: 0,
  surgeTimer: 4,
  snapTimer: 0,
  slackTimer: 0,
  holding: false,
  phaseTimer: 0,
  prompt: "",
  promptHot: false,
  toast: "",
  toastUntil: 0,
  message: null,
  ambient: [],
  particles: [],
  ripples: [],
  keys: new Set(),
};

function toast(msg, seconds = 2.6) {
  g.toast = msg;
  g.toastUntil = g.t + seconds;
}

function greenZone() {
  return [34 - g.gear.rod * 3, 68 + g.gear.rod * 4];
}

function landingXForPower(power) {
  return 340 + Math.pow(power / 100, 1.08) * (790 + g.gear.rod * 36);
}

function nearestSpot(x) {
  let best = SPOTS[0];
  for (const s of SPOTS) if (Math.abs(s.x - x) < Math.abs(best.x - x)) best = s;
  return best;
}

function spawnAmbient() {
  g.ambient = [];
  for (let i = 0; i < 11; i++) {
    const sp = SPECIES[Math.floor(rng() * 7)]; // everyday fish, no legends loitering
    const dir = rng() < 0.5 ? 1 : -1;
    g.ambient.push({
      species: sp,
      x: range(rng, 360, 1220),
      y: WATER_Y + 46 + sp.depth * 190 + range(rng, -16, 16),
      dir,
      speed: range(rng, 14, 34) * (1.15 - sp.shape.len / 260),
      phase: rng() * TAU,
      scale: range(rng, 0.55, 0.85),
    });
  }
}

function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y,
      vx: range(rng, -70, 70) * power,
      vy: range(rng, -190, -40) * power,
      life: range(rng, 0.35, 0.8),
      maxLife: 0.8,
      r: range(rng, 1.6, 4.2),
      color: "rgba(235,248,255,0.9)",
      gravity: 520,
    });
  }
  g.ripples.push({ x, y: WATER_Y + 4, r: 6, life: 1 });
}

function sparkle(x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU;
    g.particles.push({
      x, y,
      vx: Math.cos(a) * range(rng, 30, 150),
      vy: Math.sin(a) * range(rng, 30, 150) - 60,
      life: range(rng, 0.5, 1.1),
      maxLife: 1.1,
      r: range(rng, 1.8, 3.6),
      color: i % 3 ? "rgba(247,201,72,0.95)" : "rgba(255,255,255,0.95)",
      gravity: 130,
    });
  }
}

function pickSpecies() {
  const gear = { ...g.gear };
  if (g.castAccuracy > 0.8) gear.lure += 0.7; // landing on the buoy pays
  return pickWeighted(rng, SPECIES, (sp) =>
    speciesWeight(sp, g.actualSpot.id, g.dayT, g.weather, gear));
}

function scheduleBite() {
  const sp = pickSpecies();
  const depthY = WATER_Y + 60 + sp.depth * 185;
  g.incoming = {
    species: sp,
    x: clamp(g.bobber.x + (rng() < 0.5 ? -260 : 260), 360, 1240),
    y: depthY,
    dir: 1,
    scale: clamp(0.62 + sp.shape.len / 300, 0.7, 1.15),
  };
  const speed = g.weather.bite * (1 + g.gear.bait * 0.38) * (0.75 + g.castAccuracy * 0.5);
  g.waitTimer = range(rng, 5.5, 11) / speed;
  g.nibbleTimer = range(rng, 1.6, 3.2);
}

function startDay() {
  g.dayT = 0.02;
  g.weather = WEATHERS[0];
  g.weatherTimer = 55;
  g.coins = 40;
  g.basketValue = 0;
  g.earnedToday = 0;
  g.catchCount = 0;
  g.log = [];
  g.bestCatch = null;
  g.lastCatch = null;
  g.gear = { rod: 0, bait: 0, lure: 0, line: 0 };
  g.spot = SPOTS[0];
  g.spotPower = SPOT_POWER.shallows;
  g.overlay = null;
  g.paused = false;
  g.phase = "aim";
  g.power = 0;
  spawnAmbient();
  toast("Dawn on Lantern Bay. The rare ones stir early…", 3.4);
}

function beginCharge() {
  g.phase = "charging";
  g.power = 0;
  g.powerDir = 1;
}

function releaseCast() {
  const tip = rodTipFor(renderRodAngle(), rodBend());
  g.castFrom = { x: tip.x, y: tip.y };
  const lx = clamp(landingXForPower(g.power), 360, 1230);
  g.landing = { x: lx, y: WATER_Y + 2 };
  g.actualSpot = nearestSpot(lx);
  g.castAccuracy = clamp(1 - Math.abs(lx - g.actualSpot.x) / 260, 0.15, 1);
  g.castT = 0;
  g.phase = "flying";
  sound.cast();
}

function landBobber() {
  g.bobber = { ...g.landing };
  g.phase = "waiting";
  splash(g.bobber.x, WATER_Y, 18, 0.9);
  sound.splash(false);
  if (g.actualSpot.id !== g.spot.id) {
    toast(`Landed in the ${g.actualSpot.name} instead.`, 2.4);
  } else if (g.castAccuracy > 0.85) {
    toast("Right on the buoy. Lovely cast.", 2.2);
  }
  scheduleBite();
}

function hookFish() {
  const sp = g.incoming.species;
  g.hooked = sp;
  const roll = Math.pow(rng(), 1.55 - g.gear.lure * 0.12);
  g.hookedKg = lerp(sp.kg[0], sp.kg[1], clamp(roll, 0, 1));
  g.fishDistMax = clamp((g.bobber.x - 320) / 24, 14, 40);
  g.fishDist = g.fishDistMax;
  g.fishStamina = 1;
  g.tension = 46;
  g.greenZone = greenZone();
  g.surge = 0;
  g.surgeTimer = range(rng, 3.2, 5.2);
  g.snapTimer = 0;
  g.slackTimer = 0;
  g.phase = "reeling";
  g.prompt = "";
  splash(g.bobber.x, WATER_Y, 26, 1.25);
  sound.hook();
  toast(`Hooked — something ${sp.rarity >= 2 ? "serious" : "lively"}!`, 2);
}

function loseFish(kind) {
  g.phase = "message";
  g.phaseTimer = 0;
  g.prompt = "";
  if (kind === "snap") {
    g.message = {
      title: "The line snapped!",
      body: `The ${g.hooked.name} takes your lure and the story with it.`,
    };
    sound.snap();
  } else {
    g.message = {
      title: "It shook free…",
      body: `Too much slack — the ${g.hooked.name} slips the hook.`,
    };
    sound.escape();
  }
  splash(hookedFishPos().x, WATER_Y, 20, 1);
  g.hooked = null;
  g.incoming = null;
}

function landCatch() {
  const sp = g.hooked;
  const value = Math.max(2, Math.round(g.hookedKg * sp.perKg));
  const entry = { species: sp, kg: g.hookedKg, value, sold: false, at: g.dayT };
  g.log.push(entry);
  g.catchCount += 1;
  g.basketValue += value;
  g.lastCatch = entry;
  if (!g.bestCatch || value > g.bestCatch.value) g.bestCatch = entry;
  g.phase = "caught";
  g.phaseTimer = 0;
  g.prompt = "";
  splash(372, WATER_Y, 34, 1.5);
  sparkle(392, WATER_Y - 66, 26);
  sound.caught(sp.rarity);
  g.hooked = null;
  g.incoming = null;
}

function sellBasket() {
  if (g.basketValue <= 0) {
    sound.denied();
    return;
  }
  const amount = g.basketValue;
  for (const e of g.log) e.sold = true;
  g.coins += amount;
  g.earnedToday += amount;
  g.basketValue = 0;
  sound.coins();
  toast(`Sold the basket for ${formatCoins(amount)}¢.`, 2.6);
}

function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const lvl = g.gear[id];
  if (lvl >= 3) return;
  const price = u.prices[lvl + 1];
  if (g.coins < price) {
    sound.denied();
    toast(`Need ${formatCoins(price)}¢ for the ${u.levels[lvl + 1]}.`, 2.4);
    return;
  }
  g.coins -= price;
  g.gear[id] += 1;
  g.greenZone = greenZone();
  sound.buy();
  toast(`${u.name} upgraded: ${u.levels[lvl + 1]}.`, 2.8);
}

function changeWeather() {
  const roll = rng();
  const next = roll < 0.42 ? WEATHERS[0] : roll < 0.66 ? WEATHERS[1] : roll < 0.86 ? WEATHERS[2] : WEATHERS[3];
  if (next.id !== g.weather.id) {
    g.weather = next;
    toast(
      next.id === "rain" ? "Soft rain. Fish rise — and something big moves deep."
        : next.id === "overcast" ? "Cloud cover. Shy fish grow bold."
        : next.id === "breeze" ? "A breeze ruffles the bay."
        : "The sky clears over Lantern Bay.",
      3,
    );
  }
  g.weatherTimer = range(rng, 42, 68);
}

// ---------- update ----------

function updateAmbient(dt) {
  for (const f of g.ambient) {
    f.phase += dt * (4 + f.speed * 0.12);
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) { f.x = 1260; f.dir = -1; }
    if (f.x < 340) { f.x = 340; f.dir = 1; }
  }
  for (const p of g.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.ripples) { r.r += dt * 46; r.life -= dt * 0.9; }
  g.ripples = g.ripples.filter((r) => r.life > 0);
  if (rng() < dt * 0.7) {
    g.ripples.push({ x: range(rng, 380, 1220), y: WATER_Y + range(rng, 6, 60), r: 4, life: 0.8 });
  }
}

function update(dt) {
  g.t += dt;
  updateAmbient(dt);
  if (g.paused || g.phase === "title" || g.phase === "dayEnd" || g.demo) return;
  if (g.overlay === "help") return;

  // The day turns even while you shop; that is the pressure of the game.
  g.dayT += dt / DAY_SECONDS;
  g.weatherTimer -= dt;
  if (g.weatherTimer <= 0) changeWeather();
  if (g.dayT >= 1) {
    g.dayT = 1;
    g.phase = "dayEnd";
    g.overlay = null;
    g.prompt = "";
    sound.dayEnd();
    return;
  }
  if (g.overlay === "ledger") return;

  // Arrow-key aiming.
  const aimSpeed = 0.85 * dt;
  if (g.keys.has("ArrowLeft") || g.keys.has("a")) g.aimAngle = clamp(g.aimAngle - aimSpeed, -1.28, -0.12);
  if (g.keys.has("ArrowRight") || g.keys.has("d")) g.aimAngle = clamp(g.aimAngle + aimSpeed, -1.28, -0.12);
  if (g.keys.has("ArrowUp") || g.keys.has("w")) g.aimAngle = clamp(g.aimAngle - aimSpeed, -1.28, -0.12);
  if (g.keys.has("ArrowDown") || g.keys.has("s")) g.aimAngle = clamp(g.aimAngle + aimSpeed, -1.28, -0.12);

  g.phaseTimer += dt;
  g.bobberDip = Math.max(0, g.bobberDip - dt * 26);

  if (g.phase === "charging") {
    g.power += g.powerDir * 72 * dt;
    if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.phase === "flying") {
    g.castT += dt / 0.95;
    if (g.castT >= 1) landBobber();
  } else if (g.phase === "waiting") {
    g.waitTimer -= dt;
    g.nibbleTimer -= dt;
    if (g.incoming) {
      // The interested fish closes in as the bite approaches.
      const closeness = clamp(1 - g.waitTimer / 6, 0, 1);
      const targetX = g.bobber.x + (g.incoming.x < g.bobber.x ? -34 : 34) * (1 - closeness);
      g.incoming.x = lerp(g.incoming.x, targetX, dt * 0.55);
      g.incoming.dir = g.bobber.x >= g.incoming.x ? 1 : -1;
      g.incoming.y = lerp(g.incoming.y, WATER_Y + 58 + g.incoming.species.depth * 150, dt * 0.4);
    }
    if (g.nibbleTimer <= 0 && g.waitTimer > 0.7) {
      g.nibbleTimer = range(rng, 1.4, 3);
      g.bobberDip = 7;
      g.ripples.push({ x: g.bobber.x, y: WATER_Y + 4, r: 5, life: 0.9 });
      sound.nibble();
    }
    if (g.waitTimer <= 0) {
      g.phase = "bite";
      g.biteWindow = 0.95;
      g.bobberDip = 20;
      g.prompt = "BITE!  Tap Space!";
      g.promptHot = true;
      splash(g.bobber.x, WATER_Y, 14, 0.8);
      sound.bite();
    }
  } else if (g.phase === "bite") {
    g.biteWindow -= dt;
    g.bobberDip = 18 + Math.sin(g.t * 26) * 5;
    if (g.biteWindow <= 0) {
      g.phase = "waiting";
      g.prompt = "";
      toast("Missed it — the fish spits the hook and circles back.", 2.6);
      sound.escape();
      scheduleBite();
    }
  } else if (g.phase === "reeling") {
    updateReel(dt);
  } else if (g.phase === "caught") {
    if (g.phaseTimer > 3.4) toAim();
  } else if (g.phase === "message") {
    if (g.phaseTimer > 3.6) toAim();
  }
}

function updateReel(dt) {
  const sp = g.hooked;
  const [lo, hi] = g.greenZone;
  const tired = 1 - g.fishStamina * 0.55; // a tired fish pulls less
  g.surgeTimer -= dt;
  if (g.surgeTimer <= 0 && g.surge <= 0) {
    g.surge = 1.25;
    g.surgeTimer = range(rng, 3.4, 5.8);
    sound.surge();
    splash(hookedFishPos().x, WATER_Y, 12, 0.9);
  }
  if (g.surge > 0) g.surge -= dt;
  const surging = g.surge > 0.55; // first half is the telegraph

  if (g.holding) {
    g.tension += (24 + sp.fight * 17 * tired - g.gear.rod * 2.2) * dt;
    const zoneRate = g.tension < lo ? 0.35 : g.tension <= hi ? 1 : g.tension < 90 ? 0.5 : 0.22;
    const reelRate = (3.1 + g.gear.rod * 0.35) * zoneRate * (surging ? 0.35 : 1);
    g.fishDist -= reelRate * dt;
    if (g.tension >= lo && g.tension <= hi) {
      g.fishStamina -= dt / (7.5 * sp.stamina);
    }
    if (rng() < dt * 14) sound.reelClick();
  } else {
    g.tension -= (36 + g.gear.line * 9) * dt;
    g.fishDist += sp.fight * (surging ? 3.4 : 1.15) * tired * dt;
  }
  if (surging) g.tension += sp.fight * 30 * (1 - g.gear.line * 0.16) * dt;
  g.tension = clamp(g.tension, 0, 104);
  g.fishStamina = clamp(g.fishStamina, 0, 1);
  g.fishDist = clamp(g.fishDist, 0, g.fishDistMax * 1.12);

  if (g.tension >= 100) {
    g.snapTimer += dt;
    if (g.snapTimer > 0.38) return loseFish("snap");
  } else g.snapTimer = Math.max(0, g.snapTimer - dt * 2);

  if (g.tension < 9) {
    g.slackTimer += dt;
    if (g.slackTimer > 2.1) return loseFish("slack");
  } else g.slackTimer = Math.max(0, g.slackTimer - dt * 2);

  if (rng() < dt * 2.2) {
    const pos = hookedFishPos();
    splash(pos.x, WATER_Y, 5, 0.6);
  }
  if (g.fishDist <= 0.05) landCatch();
}

function toAim() {
  g.phase = "aim";
  g.power = 0;
  g.message = null;
  g.lastCatch = null;
  g.prompt = "";
}

// ---------- positions for drawing ----------

function renderRodAngle() {
  if (g.phase === "charging") return g.aimAngle - (g.power / 100) * 0.34;
  if (g.phase === "reeling") return -0.98 + (g.tension / 100) * 0.22;
  if (g.phase === "flying") return g.aimAngle + 0.38;
  if (g.phase === "waiting" || g.phase === "bite") return -0.62;
  return g.aimAngle;
}

function rodBend() {
  switch (g.phase) {
    case "charging": return 0.12 + (g.power / 100) * 0.5;
    case "flying": return 0.3;
    case "waiting": return 0.16;
    case "bite": return 0.52;
    case "reeling": return 0.25 + (g.tension / 100) * 0.75;
    case "caught": return 0.42;
    default: return 0.08;
  }
}

function bobberPos() {
  if (g.phase === "flying") {
    const t = clamp(g.castT, 0, 1);
    const x = lerp(g.castFrom.x, g.landing.x, t);
    const arc = Math.sin(t * Math.PI) * (150 + g.power * 1.1);
    const y = lerp(g.castFrom.y, g.landing.y, t) - arc;
    return { x, y };
  }
  return {
    x: g.bobber.x + Math.sin(g.t * 1.6) * 2.5,
    y: WATER_Y + Math.sin(g.t * 2.3 + g.bobber.x * 0.02) * 3 + g.bobberDip,
  };
}

function hookedFishPos() {
  const frac = clamp(g.fishDist / Math.max(1, g.fishDistMax), 0, 1);
  const x = lerp(386, Math.max(430, g.bobber.x), Math.pow(frac, 0.92));
  const depth = g.hooked ? g.hooked.depth : 0.5;
  const y = WATER_Y + 52 + depth * 150 * frac + Math.sin(g.t * 7) * 9;
  return { x, y, dir: -1, scale: g.incoming ? g.incoming.scale : 0.95 };
}

// ---------- drawing ----------

function drawLine(tip) {
  const phases = ["flying", "waiting", "bite", "reeling"];
  if (!phases.includes(g.phase)) return;
  ctx.strokeStyle = "rgba(248,252,255,0.92)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (g.phase === "reeling" && g.hooked) {
    const pos = hookedFishPos();
    const mouth = fishMouth(g.hooked, pos.x, pos.y, pos.scale, pos.dir);
    const sag = clamp(46 - g.tension * 0.42, 2, 46);
    ctx.quadraticCurveTo((tip.x + mouth.x) / 2, (tip.y + mouth.y) / 2 + sag, mouth.x, mouth.y);
    ctx.stroke();
    // The bobber dances on the surface above the fight.
    drawBobber(pos.x + 26, WATER_Y + Math.sin(g.t * 9) * 4);
    return;
  }
  const b = bobberPos();
  const sag = g.phase === "flying" ? 26 : 54;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag * 0.4, b.x, b.y);
  ctx.stroke();
  if (g.phase === "waiting" || g.phase === "bite") {
    // Leader down to the baited hook.
    const hookY = WATER_Y + 56 + (g.incoming ? g.incoming.species.depth * 130 : 70);
    ctx.strokeStyle = "rgba(248,252,255,0.55)";
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + 6);
    ctx.quadraticCurveTo(b.x + Math.sin(g.t * 2) * 7, (b.y + hookY) / 2, b.x + Math.sin(g.t * 2.4) * 9, hookY);
    ctx.stroke();
    ctx.fillStyle = "#f2a541";
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(g.t * 2.4) * 9, hookY + 4, 5, 0, TAU);
    ctx.fill();
  }
  drawBobber(b.x, b.y);
}

function drawBobber(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(g.t * 3) * 0.14);
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = "#fdf6e3";
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "#8a3b1d";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = "#f7c948";
  ctx.beginPath(); ctx.arc(0, -24, 4, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawAimGuide(tip) {
  if (g.phase !== "aim" && g.phase !== "charging") return;
  const power = g.phase === "charging" ? g.power : g.spotPower;
  const lx = clamp(landingXForPower(power), 360, 1230);
  // Target ring on the water.
  ctx.strokeStyle = "rgba(255,233,163,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(lx, WATER_Y + 6, 34 + Math.sin(g.t * 4) * 4, 9, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(lx, WATER_Y + 6, 15, 4.5, 0, 0, TAU);
  ctx.stroke();
  // Dotted cast arc.
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const x = lerp(tip.x, lx, t);
    const y = lerp(tip.y, WATER_Y, t) - Math.sin(t * Math.PI) * (150 + power * 1.1);
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, TAU);
    ctx.fill();
  }
}

function drawUnderwaterFish() {
  for (const f of g.ambient) {
    const near = f.scale > 0.72;
    if (near) {
      ctx.save();
      ctx.globalAlpha = 0.88;
      drawFish(ctx, f.species, f.x, f.y + Math.sin(g.t * 1.7 + f.phase) * 5,
        f.scale, f.dir, f.phase, {});
      ctx.restore();
    } else {
      drawFish(ctx, f.species, f.x, f.y, f.scale, f.dir, f.phase,
        { shadow: true, alpha: 0.4 });
    }
  }
  if ((g.phase === "waiting" || g.phase === "bite") && g.incoming) {
    const inc = g.incoming;
    drawFish(ctx, inc.species, inc.x, inc.y + Math.sin(g.t * 3) * 4,
      inc.scale, inc.dir, g.t * 7, {});
  }
  if (g.phase === "reeling" && g.hooked) {
    const pos = hookedFishPos();
    const thrash = Math.sin(g.t * 11) * 0.16;
    drawFish(ctx, g.hooked, pos.x, pos.y, pos.scale * 1.12, pos.dir, g.t * 13,
      { flop: true, angle: thrash });
    // Strain bubbles.
    ctx.fillStyle = "rgba(235,248,255,0.75)";
    for (let i = 0; i < 7; i++) {
      const bx = pos.x - 30 + ((i * 37 + g.t * 60) % 70);
      const by = pos.y - 16 - ((g.t * 44 + i * 23) % 66);
      ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, TAU); ctx.fill();
    }
  }
  if (g.phase === "caught" && g.lastCatch) {
    // The catch arcs out of the water beside the pier.
    const hop = Math.abs(Math.sin(Math.min(1, g.phaseTimer) * Math.PI));
    drawFish(ctx, g.lastCatch.species, 398, WATER_Y - 26 - hop * 74, 1.05, -1,
      g.t * 12, { flop: true, angle: -0.5 + hop * 0.7 });
  }
}

function drawParticles() {
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * r.life})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, TAU);
    ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function draw() {
  drawSky(ctx, g.t, g.dayT, g.weather);
  drawWaterBase(ctx, g.t, g.dayT);
  drawLakebed(ctx, g.t);
  drawUnderwaterFish();
  drawSurface(ctx, g.t, g.weather);
  drawBuoys(ctx, g.t, g.spot.id, g.phase === "aim" || g.phase === "charging" || g.phase === "title");
  const tip = drawPierAndAngler(ctx, g.t, renderRodAngle(), rodBend(),
    g.phase === "reeling" ? "reel" : "idle");
  drawAimGuide(tip);
  drawLine(tip);
  drawParticles();
  drawHud(ctx, g);
  if (!g.overlay && (g.phase === "aim" || g.phase === "charging")) drawPowerMeter(ctx, g);
  if (!g.overlay && g.phase === "reeling") drawTensionMeter(ctx, g);
  drawPrompt(ctx, g);
  drawToast(ctx, g);
  if (g.phase === "caught") drawCatchCard(ctx, g);
  if (g.phase === "message") drawMessageCard(ctx, g);
  if (g.overlay === "ledger") drawLedger(ctx, g);
  if (g.overlay === "help") drawHelp(ctx, g);
  if (g.phase === "title") drawTitle(ctx, g);
  if (g.phase === "dayEnd") drawDayEnd(ctx, g);
  if (g.paused) drawPaused(ctx);
}

// ---------- input ----------

function pressAction() {
  sound.ensure();
  if (g.paused || g.overlay) return;
  if (g.phase === "title") return startDay();
  if (g.phase === "dayEnd") return startDay();
  if (g.phase === "aim") return beginCharge();
  if (g.phase === "waiting") {
    g.bobberDip = 12;
    splash(g.bobber.x, WATER_Y, 8, 0.6);
    sound.plip();
    toast("Too soon — you spooked it. Wait for the plunge.", 2.4);
    g.waitTimer += 2.4;
    return;
  }
  if (g.phase === "bite") return hookFish();
  if (g.phase === "caught" || g.phase === "message") {
    if (g.phaseTimer > 0.7) toAim();
  }
}

function releaseAction() {
  if (g.phase === "charging" && !g.overlay && !g.paused) releaseCast();
}

function setSpot(i) {
  g.spot = SPOTS[i];
  g.spotPower = SPOT_POWER[g.spot.id];
  toast(`${g.spot.name} — ${g.spot.blurb}`, 2.6);
  sound.uiClick();
}

window.addEventListener("keydown", (e) => {
  const key = e.key;
  if (key === " " || key.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  g.keys.add(key.length === 1 ? key.toLowerCase() : key);
  sound.ensure();
  if (key === " ") {
    g.holding = true;
    pressAction();
  } else if (key === "Enter") {
    if (g.phase === "title" || g.phase === "dayEnd") startDay();
  } else if (key === "1" || key === "2" || key === "3") {
    if (!g.overlay && g.phase !== "reeling") setSpot(Number(key) - 1);
  } else if (key.toLowerCase() === "b" || key.toLowerCase() === "l") {
    if (g.phase !== "title" && g.phase !== "dayEnd") {
      g.overlay = g.overlay === "ledger" ? null : "ledger";
      sound.uiClick();
    }
  } else if (key.toLowerCase() === "s") {
    if (g.overlay === "ledger") sellBasket();
  } else if (key.toLowerCase() === "h") {
    g.overlay = g.overlay === "help" ? null : "help";
  } else if (key.toLowerCase() === "p") {
    if (g.phase !== "title") g.paused = !g.paused;
  } else if (key.toLowerCase() === "m") {
    toast(sound.toggleMute() ? "Sound off." : "Sound on.", 1.6);
  } else if (key.toLowerCase() === "r") {
    if (g.phase === "dayEnd") startDay();
  } else if (key === "Escape") {
    g.overlay = null;
  }
});

window.addEventListener("keyup", (e) => {
  g.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (e.key === " ") {
    g.holding = false;
    releaseAction();
  }
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener("pointermove", (e) => {
  const p = canvasPoint(e);
  if (g.phase === "aim" || g.phase === "charging") {
    const a = Math.atan2(p.y - HAND.y, Math.max(30, p.x - HAND.x));
    g.aimAngle = clamp(a, -1.28, -0.12);
  }
});

canvas.addEventListener("pointerdown", (e) => {
  const p = canvasPoint(e);
  sound.ensure();
  if (g.overlay === "ledger") {
    const L = ledgerLayout();
    if (inRect(p, L.close)) { g.overlay = null; return; }
    if (inRect(p, L.sell)) { sellBasket(); return; }
    for (const row of L.rows) if (inRect(p, row.buy)) { buyUpgrade(row.id); return; }
    return;
  }
  if (g.overlay === "help") { g.overlay = null; return; }
  if (g.phase === "title" && inRect(p, titleLayout().start)) { startDay(); return; }
  if (g.phase === "dayEnd") { startDay(); return; }
  // Clicking a buoy picks that spot.
  if (g.phase === "aim") {
    for (let i = 0; i < SPOTS.length; i++) {
      if (Math.abs(p.x - SPOTS[i].x) < 56 && Math.abs(p.y - (WATER_Y - 30)) < 52) {
        setSpot(i);
        return;
      }
    }
  }
  g.holding = true;
  pressAction();
});

window.addEventListener("pointerup", () => {
  if (g.holding) {
    g.holding = false;
    releaseAction();
  }
});

// ---------- deterministic demo scenes for screenshots ----------

function demoEntry(id, kg, sold = false) {
  const sp = SPECIES.find((s) => s.id === id);
  return { species: sp, kg, value: Math.round(kg * sp.perKg), sold, at: 0.4 };
}

function setupDemo(shot) {
  g.demo = true;
  spawnAmbient();
  g.phase = "aim";
  if (shot === "cast") {
    g.dayT = 0.09;
    g.spot = SPOTS[1];
    g.spotPower = SPOT_POWER.reeds;
    g.actualSpot = SPOTS[1];
    g.coins = 145;
    g.catchCount = 3;
    g.basketValue = 86;
    g.log = [demoEntry("sunperch", 0.8), demoEntry("trout", 1.6), demoEntry("minnow", 0.4)];
    g.bestCatch = g.log[1];
    g.power = 58;
    const tip = rodTipFor(-0.34, 0.3);
    g.castFrom = { x: tip.x, y: tip.y };
    g.landing = { x: 762, y: WATER_Y + 2 };
    g.bobber = { x: 762, y: WATER_Y };
    g.castT = 0.74;
    g.aimAngle = -0.72;
    g.phase = "flying";
    g.incoming = { species: SPECIES.find((s) => s.id === "pike"), x: 700, y: WATER_Y + 118, dir: 1, scale: 0.95 };
    toast("Right on the Reed Bed buoy…", 99);
  } else if (shot === "reel") {
    g.dayT = 0.7;
    g.weather = WEATHERS[2];
    g.spot = SPOTS[2];
    g.spotPower = SPOT_POWER.deep;
    g.actualSpot = SPOTS[2];
    g.coins = 386;
    g.catchCount = 7;
    g.basketValue = 214;
    g.earnedToday = 240;
    g.gear = { rod: 1, bait: 1, lure: 0, line: 1 };
    g.log = [demoEntry("trout", 1.9, true), demoEntry("koi", 1.4), demoEntry("pike", 3.1)];
    g.bestCatch = g.log[2];
    g.hooked = SPECIES.find((s) => s.id === "sturgeon");
    g.hookedKg = 8.4;
    g.incoming = { species: g.hooked, x: 820, y: WATER_Y + 130, dir: -1, scale: 1.12 };
    g.bobber = { x: 1036, y: WATER_Y };
    g.fishDistMax = 30;
    g.fishDist = 10.5;
    g.fishStamina = 0.55;
    g.tension = 57;
    g.greenZone = greenZone();
    g.surge = 0;
    g.phase = "reeling";
    splash(760, WATER_Y, 22, 1.1);
  } else if (shot === "catch") {
    g.dayT = 0.82;
    g.spot = SPOTS[1];
    g.spotPower = SPOT_POWER.reeds;
    g.coins = 386;
    g.catchCount = 8;
    g.earnedToday = 240;
    g.gear = { rod: 1, bait: 1, lure: 1, line: 1 };
    const entry = demoEntry("koi", 2.35);
    g.log = [demoEntry("trout", 1.9, true), demoEntry("pike", 3.1), entry];
    g.basketValue = 414;
    g.bestCatch = entry;
    g.lastCatch = entry;
    g.phase = "caught";
    g.phaseTimer = 0.5;
    sparkle(398, WATER_Y - 90, 26);
    splash(398, WATER_Y, 26, 1.3);
  } else if (shot === "shop") {
    g.dayT = 0.55;
    g.weather = WEATHERS[1];
    g.spot = SPOTS[1];
    g.spotPower = SPOT_POWER.reeds;
    g.coins = 642;
    g.catchCount = 9;
    g.earnedToday = 486;
    g.gear = { rod: 1, bait: 1, lure: 0, line: 1 };
    g.log = [
      demoEntry("sunperch", 0.9, true),
      demoEntry("trout", 2.1, true),
      demoEntry("pike", 3.4, true),
      demoEntry("koi", 1.8),
      demoEntry("catfish", 4.6),
      demoEntry("trout", 1.5),
    ];
    g.basketValue = g.log.filter((e) => !e.sold).reduce((s, e) => s + e.value, 0);
    g.bestCatch = g.log[4];
    g.overlay = "ledger";
    g.phase = "aim";
  }
}

// ---------- boot + main loop ----------

spawnAmbient();
const shot = params.get("shot");
if (shot) {
  // Demo scenes render edge-to-edge so screenshots frame the game itself.
  document.body.classList.add("shot");
  setupDemo(shot);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
