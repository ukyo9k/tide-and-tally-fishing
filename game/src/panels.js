// panels.js — everything the player reads: the top tally bar, power and
// tension meters, the catch card, the day ledger + tackle shop, help,
// title and end-of-day summary. Drawn on the same canvas as the bay.

import { TAU, clamp, formatCoins } from "./rng.js";
import { QUARTER_NAMES, RARITY_COLORS, RARITY_NAMES, UPGRADES, dayQuarter } from "./species.js";
import { W, H } from "./scene.js";
import { drawFish } from "./fish-art.js";

export const INK = "#14313f";
export const PAPER = "#fdf6e3";

export function roundPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color, align = "left", weight = 700, font = "Georgia, serif") {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r = 10) {
  ctx.fillStyle = "#f7c948";
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, TAU); ctx.stroke();
  text(ctx, "¢", x, y + r * 0.42, r * 1.15, "#8a6108", "center", 900);
}

function fishIcon(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y);
  ctx.quadraticCurveTo(x - 2 * s, y - 10 * s, x + 14 * s, y);
  ctx.quadraticCurveTo(x - 2 * s, y + 10 * s, x - 16 * s, y);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y);
  ctx.lineTo(x - 24 * s, y - 9 * s);
  ctx.lineTo(x - 24 * s, y + 9 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#14313f";
  ctx.beginPath(); ctx.arc(x + 8 * s, y - 2 * s, 2 * s, 0, TAU); ctx.fill();
}

export function clockLabel(dayT) {
  const mins = 330 + dayT * 840; // 05:30 dawn to 19:30 dusk
  const hh = Math.floor(mins / 60);
  const mm = Math.floor(mins % 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function drawHud(ctx, g) {
  roundPanel(ctx, 14, 12, W - 28, 58, 16, "rgba(13,38,52,0.82)", "rgba(255,233,163,0.35)");
  text(ctx, "TIDE & TALLY", 34, 50, 27, "#ffe9a3", "left", 900);
  // Day arc with the sun's progress.
  const arcX = 292, arcY = 52, arcR = 30;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(arcX, arcY, arcR, Math.PI, TAU); ctx.stroke();
  const a = Math.PI + g.dayT * Math.PI;
  ctx.fillStyle = "#ffdf8a";
  ctx.beginPath();
  ctx.arc(arcX + Math.cos(a) * arcR, arcY + Math.sin(a) * arcR, 7, 0, TAU);
  ctx.fill();
  text(ctx, `${QUARTER_NAMES[dayQuarter(g.dayT)]} ${clockLabel(g.dayT)}`, 336, 50, 21, "#ffffff");
  // Weather chip.
  text(ctx, g.weather.name, 516, 50, 20, "#bfe3f5");
  // Spot.
  text(ctx, g.spot.name, 652, 50, 20, "#ffffff");
  // Catch count — the tally the whole day is about.
  fishIcon(ctx, 852, 41, 1.05, "#8fd694");
  text(ctx, `× ${g.catchCount}`, 880, 50, 24, "#ffffff");
  // Basket value + coins.
  text(ctx, `basket ${formatCoins(g.basketValue)}¢`, 1050, 50, 19, "#ffd9a0", "right");
  coinIcon(ctx, 1072, 41, 11);
  text(ctx, formatCoins(g.coins), 1092, 50, 24, "#ffe9a3");
  // Key hints, small, bottom-left over the pier.
  if (!g.overlay && !["title", "aim", "charging", "reeling"].includes(g.phase)) {
    roundPanel(ctx, 14, H - 44, 560, 32, 10, "rgba(13,38,52,0.62)");
    text(ctx, "Hold Space / mouse: cast & reel   1-3 spots   B shop   L log   H help   P pause   M sound",
      28, H - 23, 15.5, "#dcebf2", "left", 600);
  }
}

export function drawPowerMeter(ctx, g) {
  const x = 330, y = 596, w = 330, h = 30;
  roundPanel(ctx, x - 14, y - 40, w + 28, 92, 14, "rgba(13,38,52,0.85)", "rgba(255,233,163,0.4)");
  text(ctx, g.phase === "charging" ? "CAST POWER — release to throw!" : "Aim, then hold Space to charge",
    x, y - 14, 18, "#ffe9a3");
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#8fd694");
  grad.addColorStop(0.55, "#f7c948");
  grad.addColorStop(1, "#e4572e");
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, (w * g.power) / 100), h, 8); ctx.fill();
  // Sweet-spot marker for the chosen spot.
  const sweetX = x + (w * g.spotPower) / 100;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sweetX, y - 5); ctx.lineTo(sweetX, y + h + 5); ctx.stroke();
  text(ctx, `${Math.round(g.power)}%`, x + w + 6, y + 23, 20, "#ffffff");
  text(ctx, "white tick = this spot's sweet spot", x, y + h + 22, 14.5, "#b9d6e2", "left", 600);
}

export function drawTensionMeter(ctx, g) {
  const x = 360, y = 606, w = 560, h = 34;
  const [lo, hi] = g.greenZone;
  roundPanel(ctx, x - 18, y - 64, w + 36, 150, 16, "rgba(13,38,52,0.88)", "rgba(255,233,163,0.45)");
  const title = g.surge > 0 ? "IT SURGES — ease off!" : "LINE TENSION — stay in the green";
  text(ctx, title, x, y - 34, 21, g.surge > 0 ? "#ffb3a0" : "#ffe9a3");
  text(ctx, g.hooked ? `${g.hooked.name} · ${g.hookedKg.toFixed(1)} kg` : "", x + w, y - 34, 19, "#ffffff", "right");
  // Zones: slack / green / danger.
  const zone = (a, b, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + (w * a) / 100, y, (w * (b - a)) / 100, h);
  };
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.clip();
  zone(0, lo, "#5a7d8c");
  zone(lo, hi, "#57b368");
  zone(hi, 88, "#f2b544");
  zone(88, 100, "#d64533");
  ctx.restore();
  text(ctx, "SLACK", x + (w * lo) / 200, y + 23, 14, "#eaf4f8", "center", 900);
  text(ctx, "GREEN", x + (w * (lo + hi)) / 200, y + 23, 15, "#0e2f1a", "center", 900);
  text(ctx, "SNAP!", x + w * 0.94, y + 23, 14, "#ffffff", "center", 900);
  // Needle.
  const nx = x + (w * clamp(g.tension, 0, 100)) / 100;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#14313f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 24); ctx.lineTo(nx + 9, y - 24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2, y, 4, h);
  // Distance + stamina bars.
  const bar = (yy, frac, color, label) => {
    text(ctx, label, x, yy + 15, 15, "#dcebf2");
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(x + 118, yy, w - 118, 16, 7); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 118, yy, Math.max(6, (w - 118) * clamp(frac, 0, 1)), 16, 7); ctx.fill();
  };
  bar(y + h + 8, 1 - g.fishDist / g.fishDistMax, "#6fc3df", "Reeled in");
  bar(y + h + 30, g.fishStamina, "#f2a541", "Fish stamina");
}

export function drawPrompt(ctx, g) {
  if (!g.prompt) return;
  const pulse = 1 + Math.sin(g.t * 10) * 0.05;
  ctx.save();
  ctx.translate(W / 2, 150);
  ctx.scale(pulse, pulse);
  ctx.font = "900 44px Georgia, serif";
  const w = ctx.measureText(g.prompt).width + 56;
  roundPanel(ctx, -w / 2, -40, w, 62, 18, g.promptHot ? "rgba(214,69,51,0.94)" : "rgba(13,38,52,0.88)",
    "rgba(255,233,163,0.7)");
  text(ctx, g.prompt, 0, 4, 40, "#ffffff", "center", 900);
  ctx.restore();
}

export function drawToast(ctx, g) {
  if (!g.toast || g.t > g.toastUntil) return;
  ctx.font = "700 22px Georgia, serif";
  const w = ctx.measureText(g.toast).width + 44;
  roundPanel(ctx, W / 2 - w / 2, 92, w, 42, 14, "rgba(13,38,52,0.88)", "rgba(255,233,163,0.4)");
  text(ctx, g.toast, W / 2, 121, 22, "#ffe9a3", "center");
}

export function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const x = 742, y = 120, w = 500, h = 252;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 26;
  roundPanel(ctx, x, y, w, h, 20, PAPER, RARITY_COLORS[c.species.rarity]);
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = RARITY_COLORS[c.species.rarity];
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.stroke();
  text(ctx, "CAUGHT!", x + 28, y + 48, 34, "#b85f1d", "left", 900);
  text(ctx, RARITY_NAMES[c.species.rarity].toUpperCase(), x + w - 28, y + 46, 20,
    RARITY_COLORS[c.species.rarity] === "#b9d6e2" ? "#5a7d8c" : RARITY_COLORS[c.species.rarity], "right", 900);
  // The fish itself, flopping on the card.
  drawFish(ctx, c.species, x + w / 2, y + 118, 1.55, 1, g.t * 9, { flop: true });
  text(ctx, c.species.name, x + w / 2, y + 182, 32, INK, "center", 900);
  text(ctx, `${c.kg.toFixed(2)} kg   ·   worth ${formatCoins(c.value)}¢`, x + w / 2, y + 214, 22, "#5a4632", "center");
  text(ctx, `Catch #${g.catchCount} today · basket now ${formatCoins(g.basketValue)}¢`,
    x + w / 2, y + 242, 18, "#3f7d5c", "center");
}

export function drawMessageCard(ctx, g) {
  if (!g.message) return;
  const w = 560, h = 150, x = W / 2 - w / 2, y = 210;
  roundPanel(ctx, x, y, w, h, 20, "rgba(13,38,52,0.92)", "rgba(255,233,163,0.5)");
  text(ctx, g.message.title, W / 2, y + 58, 34, "#ffe9a3", "center", 900);
  text(ctx, g.message.body, W / 2, y + 98, 20, "#dcebf2", "center", 600);
  text(ctx, "Press Space to cast again", W / 2, y + 128, 17, "#8fd694", "center");
}

// Layout shared by drawing and mouse clicks.
export function ledgerLayout() {
  const x = 120, y = 92, w = 1040, h = 548;
  const rows = UPGRADES.map((u, i) => ({
    id: u.id,
    buy: { x: x + 812, y: y + 150 + i * 86, w: 196, h: 52 },
  }));
  return {
    panel: { x, y, w, h },
    sell: { x: x + 36, y: y + h - 66, w: 420, h: 54 },
    close: { x: x + w - 58, y: y + 16, w: 42, h: 42 },
    rows,
  };
}

export function drawLedger(ctx, g) {
  const L = ledgerLayout();
  const { x, y, w, h } = L.panel;
  ctx.fillStyle = "rgba(6,24,36,0.55)";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 30;
  roundPanel(ctx, x, y, w, h, 22, PAPER, "#b8860b");
  ctx.restore();
  text(ctx, "Day Ledger & Tackle Shop", x + 36, y + 56, 36, INK, "left", 900);
  text(ctx, `${QUARTER_NAMES[dayQuarter(g.dayT)]} · ${clockLabel(g.dayT)} · ${g.weather.name}`,
    x + 36, y + 88, 19, "#5a4632", "left", 600);
  coinIcon(ctx, x + w - 196, y + 46, 13);
  text(ctx, formatCoins(g.coins), x + w - 174, y + 56, 30, "#8a6108");
  // Close button.
  roundPanel(ctx, L.close.x, L.close.y, L.close.w, L.close.h, 12, "#e8dcc0", "#b8a888");
  text(ctx, "×", L.close.x + 21, L.close.y + 32, 30, INK, "center", 900);

  // Left: the catch log — what the day was worth so far.
  const lx = x + 36, lw = 452;
  text(ctx, `Catch log — ${g.catchCount} fish`, lx, y + 132, 23, INK, "left", 900);
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx, y + 146); ctx.lineTo(lx + lw, y + 146); ctx.stroke();
  const entries = g.log.slice(-6).reverse();
  if (entries.length === 0) {
    text(ctx, "Nothing yet. The bay is waiting.", lx, y + 186, 19, "#7a6a4a", "left", 600);
  }
  entries.forEach((e, i) => {
    const ry = y + 178 + i * 37;
    ctx.fillStyle = RARITY_COLORS[e.species.rarity];
    ctx.beginPath(); ctx.arc(lx + 9, ry - 7, 7, 0, TAU); ctx.fill();
    text(ctx, e.species.name, lx + 28, ry, 20, INK);
    text(ctx, `${e.kg.toFixed(2)} kg`, lx + 292, ry, 18, "#5a4632", "right", 600);
    text(ctx, `${formatCoins(e.value)}¢${e.sold ? " ✓" : ""}`, lx + lw, ry, 20,
      e.sold ? "#3f7d5c" : "#8a6108", "right", 900);
  });
  const logY = y + 178 + Math.max(1, entries.length) * 37 + 14;
  text(ctx, `Basket (unsold): ${formatCoins(g.basketValue)}¢`, lx, logY, 21, INK, "left", 900);
  text(ctx, `Earned today: ${formatCoins(g.earnedToday)}¢`, lx, logY + 32, 19, "#3f7d5c");
  if (g.bestCatch) {
    text(ctx, `Best: ${g.bestCatch.species.name} ${g.bestCatch.kg.toFixed(2)} kg (${formatCoins(g.bestCatch.value)}¢)`,
      lx, logY + 62, 18, "#5a4632", "left", 600);
  }
  // Sell button.
  const canSell = g.basketValue > 0;
  roundPanel(ctx, L.sell.x, L.sell.y, L.sell.w, L.sell.h, 14,
    canSell ? "#57b368" : "#c9c2ae", canSell ? "#2e7d4f" : "#a89f88");
  text(ctx, canSell ? `Sell basket for ${formatCoins(g.basketValue)}¢  (S)` : "Basket is empty",
    L.sell.x + L.sell.w / 2, L.sell.y + 36, 22, "#ffffff", "center", 900);

  // Divider.
  ctx.strokeStyle = "#d8c9a3";
  ctx.beginPath(); ctx.moveTo(x + 524, y + 116); ctx.lineTo(x + 524, y + h - 30); ctx.stroke();

  // Right: upgrades.
  const rx = x + 552;
  text(ctx, "Tackle upgrades", rx, y + 132, 23, INK, "left", 900);
  UPGRADES.forEach((u, i) => {
    const ry = y + 150 + i * 86;
    const lvl = g.gear[u.id];
    const maxed = lvl >= 3;
    const price = maxed ? null : u.prices[lvl + 1];
    roundPanel(ctx, rx, ry, 456, 74, 14, "#f7edd2", "#d8c9a3");
    text(ctx, `${u.name}: ${u.levels[lvl]}`, rx + 18, ry + 30, 20, INK, "left", 900);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < lvl ? "#f7c948" : "#ddd2b4";
      ctx.beginPath(); ctx.arc(rx + 24 + p * 22, ry + 54, 7, 0, TAU); ctx.fill();
    }
    text(ctx, maxed ? "Top of the line." : `Next: ${u.levels[lvl + 1]}`, rx + 92, ry + 60, 15, "#5a4632", "left", 600);
    const b = L.rows[i].buy;
    const afford = !maxed && g.coins >= price;
    roundPanel(ctx, b.x, b.y, b.w, b.h, 12,
      maxed ? "#c9c2ae" : afford ? "#f2a541" : "#e0d4b4",
      maxed ? "#a89f88" : "#b85f1d");
    text(ctx, maxed ? "MAX" : `Buy ${formatCoins(price)}¢`, b.x + b.w / 2, b.y + 34, 21,
      maxed ? "#6a6250" : afford ? "#ffffff" : "#8a7a55", "center", 900);
  });
  text(ctx, "Rod: wider green · Bait: sooner bites", rx, y + h - 42, 15.5, "#7a6a4a", "left", 600);
  text(ctx, "Lure: rarer fish · Line: survives surges · B/L/Esc closes", rx, y + h - 18, 15.5, "#7a6a4a", "left", 600);
}

export function titleLayout() {
  return { start: { x: W / 2 - 150, y: 548, w: 300, h: 62 } };
}

export function drawTitle(ctx, g) {
  const x = 290, y = 96, w = 700, h = 540;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 30;
  roundPanel(ctx, x, y, w, h, 24, "rgba(253,246,227,0.96)", "#b8860b");
  ctx.restore();
  text(ctx, "TIDE & TALLY", W / 2, y + 84, 64, INK, "center", 900);
  text(ctx, "One day on Lantern Bay. Dawn to dusk — how much is your day worth?",
    W / 2, y + 124, 20, "#5a4632", "center", 600);
  // A hero fish.
  drawFish(ctx, g.heroSpecies, W / 2, y + 196, 1.9, 1, g.t * 5, {});
  const lines = [
    ["Aim", "Mouse or ← → ↑ ↓ — pick a spot with 1 · 2 · 3"],
    ["Cast", "Hold Space / mouse to charge, release to throw"],
    ["Hook", "Tap Space the instant the bobber plunges"],
    ["Reel", "Hold to reel, release to ease — keep tension GREEN"],
    ["Sell & upgrade", "B shop · L log · better gear, rarer fish"],
  ];
  lines.forEach(([k, v], i) => {
    const ly = y + 282 + i * 38;
    text(ctx, k, x + 92, ly, 21, "#b85f1d", "left", 900);
    text(ctx, v, x + 252, ly, 20, INK, "left", 600);
  });
  const b = titleLayout().start;
  roundPanel(ctx, b.x, b.y, b.w, b.h, 16, "#57b368", "#2e7d4f");
  text(ctx, "Start fishing  (Enter)", W / 2, b.y + 41, 25, "#ffffff", "center", 900);
}

export function drawHelp(ctx, g) {
  const x = 240, y = 84, w = 800, h = 556;
  ctx.fillStyle = "rgba(6,24,36,0.55)";
  ctx.fillRect(0, 0, W, H);
  roundPanel(ctx, x, y, w, h, 22, PAPER, "#b8860b");
  text(ctx, "How to fish Lantern Bay", x + 40, y + 58, 34, INK, "left", 900);
  const rows = [
    "Aim with the mouse or arrow keys. Spots: 1 Sunny Shallows (small & quick),",
    "2 Reed Bed (pike & koi in the weeds), 3 Deep Channel (slow, heavy, rare).",
    "",
    "Hold Space or the mouse to charge the cast; the white tick is the spot's",
    "sweet spot. Release to throw. Watch the bobber: little dips are nibbles —",
    "when it plunges and the bell rings, tap Space at once to hook.",
    "",
    "Reeling is reading, not mashing: hold to gain line, release to shed tension.",
    "In the green you gain fastest. Too slack and it shakes free; in the red the",
    "line is about to snap. When it surges, ease off until the run ends.",
    "",
    "Time and weather matter: dawn and dusk wake the rare ones, rain brings the",
    "Storm Marlin, and the Old King Carp only stirs at the day's edges.",
    "Sell your basket in the shop (B) and upgrade rod, bait, lure and line.",
    "",
    "Keys: Space cast/hook/reel · 1-3 spots · B shop · L log · S sell ·",
    "H help · P pause · M mute · R new day (at dusk).",
  ];
  rows.forEach((r, i) => text(ctx, r, x + 40, y + 104 + i * 27, 19.5, INK, "left", 600));
  text(ctx, "H / Esc to close", x + w - 40, y + h - 28, 17, "#7a6a4a", "right", 600);
}

export function dayGrade(g) {
  const total = g.coins + g.basketValue;
  if (total >= 2600) return ["Legend of Lantern Bay", "The lighthouse keeper salutes you."];
  if (total >= 1700) return ["Master Angler", "A day the bay will talk about."];
  if (total >= 1050) return ["Seasoned Fisher", "Full basket, happy ledger."];
  if (total >= 600) return ["Steady Hand", "A respectable day's tally."];
  if (total >= 300) return ["Fair Weather Friend", "The fish mostly won today."];
  return ["Storyteller", "The one that got away was enormous. Probably."];
}

export function drawDayEnd(ctx, g) {
  const x = 340, y = 92, w = 600, h = 540;
  ctx.fillStyle = "rgba(10,16,40,0.45)";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 30;
  roundPanel(ctx, x, y, w, h, 24, PAPER, "#b8860b");
  ctx.restore();
  text(ctx, "Dusk falls on Lantern Bay", W / 2, y + 64, 36, INK, "center", 900);
  const [grade, quip] = dayGrade(g);
  text(ctx, grade, W / 2, y + 108, 27, "#b85f1d", "center", 900);
  text(ctx, quip, W / 2, y + 140, 19, "#5a4632", "center", 600);
  const rows = [
    ["Fish caught", `${g.catchCount}`],
    ["Basket sold for", `${formatCoins(g.earnedToday)}¢`],
    ["Unsold in basket", `${formatCoins(g.basketValue)}¢`],
    ["Coins in purse", `${formatCoins(g.coins)}¢`],
    ["Day's worth", `${formatCoins(g.coins + g.basketValue)}¢`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 196 + i * 44;
    if (i === rows.length - 1) {
      ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 60, ry - 30); ctx.lineTo(x + w - 60, ry - 30); ctx.stroke();
    }
    text(ctx, k, x + 70, ry, 22, INK, "left", i === 4 ? 900 : 600);
    text(ctx, v, x + w - 70, ry, 24, i === 4 ? "#8a6108" : INK, "right", 900);
  });
  if (g.bestCatch) {
    drawFish(ctx, g.bestCatch.species, W / 2, y + 452, 1.15, 1, g.t * 6, { flop: true });
    text(ctx, `Best catch: ${g.bestCatch.species.name}, ${g.bestCatch.kg.toFixed(2)} kg (${formatCoins(g.bestCatch.value)}¢)`,
      W / 2, y + 500, 19, "#3f7d5c", "center");
  }
  roundPanel(ctx, W / 2 - 160, y + h - 66, 320, 48, 14, "#57b368", "#2e7d4f");
  text(ctx, "Fish a new day  (R)", W / 2, y + h - 34, 22, "#ffffff", "center", 900);
}

export function drawPaused(ctx) {
  ctx.fillStyle = "rgba(6,24,36,0.45)";
  ctx.fillRect(0, 0, W, H);
  roundPanel(ctx, W / 2 - 190, H / 2 - 70, 380, 140, 20, "rgba(13,38,52,0.94)", "rgba(255,233,163,0.5)");
  text(ctx, "Paused", W / 2, H / 2 - 8, 42, "#ffe9a3", "center", 900);
  text(ctx, "P to resume · the fish wait with you", W / 2, H / 2 + 34, 18, "#dcebf2", "center", 600);
}
