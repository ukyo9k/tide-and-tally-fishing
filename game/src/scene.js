// scene.js — Lantern Bay itself: dawn-to-dusk sky, hills and lighthouse,
// the pier and angler with a bending rod, and the cut-away water where the
// fish actually swim. Pure drawing; game state lives in main.js.

import { TAU, clamp, colorRamp, lerp, mixColor } from "./rng.js";
import { SPOTS } from "./species.js";

export const W = 1280;
export const H = 720;
export const WATER_Y = 398;
export const PIER_END_X = 312;
export const DECK_Y = 388;
export const ANGLER = { x: 226, feetY: DECK_Y };
export const HAND = { x: 252, y: 300 };
export const ROD_LEN = 205;

const SKY = [[0, "#f7b267"], [0.14, "#a8d8ea"], [0.45, "#7ec8e3"], [0.78, "#f2c48d"], [1, "#5b4a7a"]];
const SKY_TOP = [[0, "#7a6aa8"], [0.14, "#4a90c4"], [0.45, "#3d8bc2"], [0.78, "#7a6aa8"], [1, "#2e2a52"]];
const SEA_TOP = [[0, "#e8936b"], [0.14, "#3f9db8"], [0.45, "#2e8fb0"], [0.78, "#d98a5f"], [1, "#3a4a7a"]];
const SEA_DEEP = [[0, "#2a5d7a"], [0.2, "#14506e"], [0.5, "#0f4a68"], [0.8, "#1d4066"], [1, "#101f42"]];

export function rodTipFor(angle, bend) {
  // Quadratic bezier control/end for the rod; bend pulls the tip down/forward.
  const cx = HAND.x + Math.cos(angle) * ROD_LEN * 0.55;
  const cy = HAND.y + Math.sin(angle) * ROD_LEN * 0.55;
  const ex = HAND.x + Math.cos(angle) * ROD_LEN - bend * 26;
  const ey = HAND.y + Math.sin(angle) * ROD_LEN + bend * 58;
  return { cx, cy, x: ex, y: ey };
}

function cloud(ctx, x, y, s, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26], [-14, -10, 22]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.55 * s, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function hills(ctx, dayT) {
  const far = colorRamp([[0, "#8a7aa8"], [0.3, "#6a9a8a"], [0.8, "#7a6a8a"], [1, "#3a3462"]], dayT);
  const near = colorRamp([[0, "#5d7a6a"], [0.3, "#3f7d5c"], [0.8, "#4a6a5c"], [1, "#26355a"]], dayT);
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.bezierCurveTo(180, 300, 320, 268, 520, 322);
  ctx.bezierCurveTo(700, 368, 820, 286, 1010, 318);
  ctx.bezierCurveTo(1140, 340, 1220, 312, W, 330);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.bezierCurveTo(120, 338, 260, 330, 420, 366);
  ctx.bezierCurveTo(620, 404, 760, 344, 980, 372);
  ctx.bezierCurveTo(1120, 388, 1210, 366, W, 378);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes on the near ridge.
  ctx.fillStyle = mixColor("#1d3d2e", "#141c3a", clamp((dayT - 0.75) * 3, 0, 1));
  for (let i = 0; i < 26; i++) {
    const x = 350 + i * 36 + ((i * 53) % 17);
    const baseY = 368 - Math.sin(i * 0.7) * 14 - (i % 4) * 3;
    const s = 0.7 + ((i * 29) % 10) / 16;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 34 * s);
    ctx.lineTo(x - 9 * s, baseY);
    ctx.lineTo(x + 9 * s, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function lighthouse(ctx, t, dayT) {
  const x = 1178;
  const baseY = WATER_Y + 4;
  // Rocks.
  ctx.fillStyle = "#4a4a58";
  ctx.beginPath();
  ctx.ellipse(x, baseY + 6, 74, 20, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillStyle = "#5c5c6e";
  ctx.beginPath();
  ctx.ellipse(x - 26, baseY + 2, 42, 14, 0, Math.PI, TAU);
  ctx.fill();
  // Tower with stripes.
  const topY = 218;
  for (let i = 0; i < 5; i++) {
    const y0 = lerp(baseY - 6, topY + 26, i / 5);
    const y1 = lerp(baseY - 6, topY + 26, (i + 1) / 5);
    const w0 = lerp(30, 20, i / 5);
    const w1 = lerp(30, 20, (i + 1) / 5);
    ctx.fillStyle = i % 2 ? "#e8e2d4" : "#c94f42";
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0);
    ctx.lineTo(x + w1, y1); ctx.lineTo(x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#2e2a3a";
  ctx.fillRect(x - 17, topY + 8, 34, 20);
  ctx.beginPath();
  ctx.moveTo(x - 22, topY + 10); ctx.lineTo(x, topY - 16); ctx.lineTo(x + 22, topY + 10);
  ctx.closePath(); ctx.fill();
  // Lamp + rotating beam, stronger toward dusk.
  const glow = 0.25 + clamp((dayT - 0.62) * 2.4, 0, 0.75);
  ctx.fillStyle = "#ffe9a3";
  ctx.beginPath(); ctx.arc(x, topY + 18, 7, 0, TAU); ctx.fill();
  const beamA = Math.sin(t * 0.35) * 0.5 + 2.75;
  const grad = ctx.createRadialGradient(x, topY + 18, 4, x, topY + 18, 330);
  grad.addColorStop(0, `rgba(255,233,163,${0.4 * glow})`);
  grad.addColorStop(1, "rgba(255,233,163,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, topY + 18);
  ctx.arc(x, topY + 18, 330, beamA - 0.09, beamA + 0.09);
  ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, t, dayT, weather) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, colorRamp(SKY_TOP, dayT));
  grad.addColorStop(1, colorRamp(SKY, dayT));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Sun arcs from left horizon to right; moon fades in at dusk.
  const sunX = lerp(150, 1120, dayT);
  const sunY = WATER_Y - 40 - Math.sin(dayT * Math.PI) * 250;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 150);
  sunGlow.addColorStop(0, "rgba(255,236,170,0.85)");
  sunGlow.addColorStop(0.25, "rgba(255,205,120,0.35)");
  sunGlow.addColorStop(1, "rgba(255,205,120,0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = dayT > 0.85 ? "#f28c5a" : "#ffdf8a";
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,248,220,0.9)";
  ctx.beginPath(); ctx.arc(sunX, sunY, 23, 0, TAU); ctx.fill();
  if (dayT > 0.8) {
    ctx.globalAlpha = (dayT - 0.8) * 4;
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(160, 84, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = colorRamp(SKY_TOP, dayT);
    ctx.beginPath(); ctx.arc(170, 78, 17, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 40; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 220;
      ctx.globalAlpha = (dayT - 0.8) * 4 * (0.4 + ((i * 31) % 10) / 16);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  const cloudColor = weather.id === "rain" || weather.id === "overcast" ? "#8fa3b0" : "#ffffff";
  const cloudAlpha = weather.id === "clear" ? 0.75 : 0.92;
  for (let i = 0; i < 6; i++) {
    const speed = weather.id === "breeze" || weather.id === "rain" ? 14 : 5;
    const x = ((i * 263 + t * speed) % (W + 260)) - 130;
    cloud(ctx, x, 58 + (i % 3) * 44, 0.8 + (i % 3) * 0.28, cloudColor, cloudAlpha);
  }
  // Gulls.
  ctx.strokeStyle = "rgba(30,50,66,0.75)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 311 + t * (16 + i * 3)) % (W + 120)) - 60;
    const gy = 92 + i * 26 + Math.sin(t * 1.3 + i * 2) * 7;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
  hills(ctx, dayT);
  lighthouse(ctx, t, dayT);
}

export function drawWaterBase(ctx, t, dayT) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, colorRamp(SEA_TOP, dayT));
  grad.addColorStop(0.16, colorRamp([[0, "#3a7d9c"], [0.3, "#1f7a9c"], [1, "#1d3a66"]], dayT));
  grad.addColorStop(1, colorRamp(SEA_DEEP, dayT));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path.
  const sunX = lerp(150, 1120, dayT);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 46; i++) {
    const yy = WATER_Y + 8 + i * 6.4;
    const spread = 26 + i * 3.4;
    const xx = sunX + Math.sin(t * 2.1 + i * 1.93) * spread * 0.6 + ((i * 67) % 41) - 20;
    const len = 12 + ((i * 37) % 30) * (1 - i / 60);
    ctx.fillStyle = i % 3 ? "rgba(255,230,160,0.5)" : "rgba(255,255,255,0.55)";
    ctx.fillRect(xx - len / 2, yy, len, 2.4);
  }
  ctx.restore();
  // God-ray shafts under the surface.
  ctx.save();
  ctx.globalAlpha = 0.07 + 0.05 * Math.sin(dayT * Math.PI);
  ctx.fillStyle = "#dff6ff";
  for (let i = 0; i < 5; i++) {
    const x = 380 + i * 190 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 150, H - 60);
    ctx.lineTo(x + 40, H - 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawLakebed(ctx, t) {
  // Sandy floor, rocks, reeds and swaying weed beds (spot dressing).
  ctx.fillStyle = "#c9b183";
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 676);
  ctx.bezierCurveTo(300, 648, 520, 684, 780, 660);
  ctx.bezierCurveTo(1000, 640, 1160, 668, W, 652);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(120,95,55,0.35)";
  for (let i = 0; i < 34; i++) {
    const x = (i * 149) % W;
    const y = 668 + ((i * 61) % 40);
    ctx.beginPath();
    ctx.ellipse(x, y, 9 + (i % 4) * 4, 3, 0, 0, TAU);
    ctx.fill();
  }
  const rock = (x, y, s) => {
    ctx.fillStyle = "#5a6a72";
    ctx.beginPath();
    ctx.ellipse(x, y, 44 * s, 24 * s, 0, Math.PI, TAU);
    ctx.fill();
    ctx.fillStyle = "#72848c";
    ctx.beginPath();
    ctx.ellipse(x - 12 * s, y - 8 * s, 26 * s, 13 * s, -0.2, Math.PI, TAU);
    ctx.fill();
  };
  rock(430, 682, 1); rock(880, 690, 1.25); rock(1120, 676, 0.9); rock(640, 694, 0.7);
  // Weed beds: denser in the Reed Bed, sparse elsewhere.
  const weed = (x, baseY, hgt, hue, phase) => {
    ctx.strokeStyle = hue;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let b = -2; b <= 2; b++) {
      const sway = Math.sin(t * 1.2 + phase + b) * 12;
      ctx.beginPath();
      ctx.moveTo(x + b * 7, baseY);
      ctx.quadraticCurveTo(x + b * 10 + sway * 0.4, baseY - hgt * 0.55, x + b * 13 + sway, baseY - hgt);
      ctx.stroke();
    }
  };
  weed(452, 686, 96, "#2e7d5b", 0.4);
  weed(700, 692, 150, "#2a7250", 1.7);
  weed(772, 688, 176, "#359468", 3.1);
  weed(842, 694, 132, "#2a7250", 4.6);
  weed(1030, 690, 88, "#256b52", 2.2);
  weed(1188, 684, 104, "#2e7d5b", 5.4);
  // Reeds breaking the surface at the Reed Bed.
  ctx.strokeStyle = "#3f8a52";
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const x = 690 + i * 19 + ((i * 37) % 9);
    const top = WATER_Y - 46 - ((i * 43) % 38);
    const sway = Math.sin(t * 1.4 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, (top + WATER_Y) / 2, x + sway, top);
    ctx.stroke();
    ctx.fillStyle = "#7a4a2b";
    ctx.beginPath();
    ctx.ellipse(x + sway, top + 8, 4.5, 13, sway * 0.02, 0, TAU);
    ctx.fill();
  }
}

export function drawSurface(ctx, t, weather) {
  // Animated wave crest line + foam flecks; rain stipples the surface.
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.021 + t * 2.3) * 3 + Math.sin(x * 0.007 - t * 1.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 38; i++) {
    const x = ((i * 211 + t * (weather.id === "breeze" ? 46 : 18)) % W);
    const y = WATER_Y + 10 + ((i * 83) % 120);
    ctx.fillRect(x, y, 14 + (i % 4) * 7, 2);
  }
  if (weather.id === "rain") {
    ctx.strokeStyle = "rgba(220,238,248,0.5)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + t * 260) % (W + 80)) - 40;
      const y = ((i * 211 + t * 620) % (H - 60));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    for (let i = 0; i < 22; i++) {
      const x = (i * 173 + ((t * 60 + i * 47) % 90)) % W;
      const r = 3 + ((t * 26 + i * 13) % 11);
      ctx.beginPath();
      ctx.ellipse(x, WATER_Y + 6 + (i % 5) * 9, r, r * 0.32, 0, 0, TAU);
      ctx.stroke();
    }
  }
}

export function drawBuoys(ctx, t, activeSpotId, showLabels) {
  for (const spot of SPOTS) {
    const bobY = WATER_Y + Math.sin(t * 2 + spot.x) * 3;
    const active = spot.id === activeSpotId;
    ctx.save();
    ctx.translate(spot.x, bobY);
    ctx.fillStyle = active ? "#e4572e" : "#c94f42";
    ctx.beginPath();
    ctx.moveTo(-13, 2); ctx.lineTo(13, 2); ctx.lineTo(7, -18); ctx.lineTo(-7, -18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4ede1";
    ctx.fillRect(-10, -8, 20, 5);
    ctx.strokeStyle = "#5a4632";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = active ? "#f7c948" : "#d8e4ec";
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(20, -28); ctx.lineTo(0, -22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (showLabels) {
      ctx.font = `700 15px Georgia, serif`;
      ctx.textAlign = "center";
      const label = `${spot.key} · ${spot.name}`;
      const w = ctx.measureText(label).width + 18;
      ctx.fillStyle = active ? "rgba(18,44,58,0.88)" : "rgba(18,44,58,0.55)";
      ctx.beginPath();
      ctx.roundRect(spot.x - w / 2, bobY - 66, w, 24, 12);
      ctx.fill();
      ctx.fillStyle = active ? "#ffe9a3" : "#dcebf2";
      ctx.fillText(label, spot.x, bobY - 49);
    }
  }
}

export function drawPierAndAngler(ctx, t, rodAngle, bend, mood) {
  // Pier deck + posts + a bucket and tackle box.
  ctx.fillStyle = "#6b4a2f";
  for (const px of [36, 128, 220, 296]) ctx.fillRect(px, DECK_Y, 14, 150);
  ctx.fillStyle = "#8a6238";
  ctx.fillRect(0, DECK_Y - 12, PIER_END_X + 18, 14);
  ctx.fillStyle = "#75522e";
  for (let x = 4; x < PIER_END_X + 10; x += 42) ctx.fillRect(x, DECK_Y - 12, 3, 14);
  ctx.fillStyle = "#a97a46";
  ctx.fillRect(0, DECK_Y - 15, PIER_END_X + 18, 4);
  // Bucket with a fish tail sticking out.
  ctx.fillStyle = "#3f7d8c";
  ctx.beginPath();
  ctx.moveTo(150, DECK_Y - 14); ctx.lineTo(186, DECK_Y - 14);
  ctx.lineTo(180, DECK_Y - 46); ctx.lineTo(156, DECK_Y - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2a541";
  ctx.save();
  ctx.translate(168, DECK_Y - 48);
  ctx.rotate(Math.sin(t * 6) * 0.25 - 0.4);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-6, -20); ctx.lineTo(8, -14); ctx.lineTo(4, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Tackle box.
  ctx.fillStyle = "#b84a39";
  ctx.beginPath(); ctx.roundRect(84, DECK_Y - 40, 52, 26, 5); ctx.fill();
  ctx.fillStyle = "#93392b";
  ctx.fillRect(84, DECK_Y - 40, 52, 8);
  ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(110, DECK_Y - 40, 13, Math.PI, TAU); ctx.stroke();

  // Angler: boots, waders, jacket, scarf, hat; arm follows the rod.
  const x = ANGLER.x;
  const feet = DECK_Y - 14;
  const lean = bend * 7 + (mood === "reel" ? Math.sin(t * 9) * 2 : 0);
  ctx.lineCap = "round";
  // Legs.
  ctx.strokeStyle = "#33526b";
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 4, feet - 58); ctx.lineTo(x - 14, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, feet - 58); ctx.lineTo(x + 20, feet - 4); ctx.stroke();
  ctx.fillStyle = "#2b2b33";
  ctx.fillRect(x - 26, feet - 8, 24, 8);
  ctx.fillRect(x + 10, feet - 8, 26, 8);
  // Torso (jacket).
  ctx.fillStyle = "#d97c2b";
  ctx.beginPath();
  ctx.moveTo(x - 19, feet - 52);
  ctx.quadraticCurveTo(x - 24 + lean, feet - 104, x - 8 + lean, feet - 118);
  ctx.lineTo(x + 20 + lean, feet - 116);
  ctx.quadraticCurveTo(x + 26 + lean, feet - 84, x + 19, feet - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b85f1d";
  ctx.fillRect(x - 19, feet - 62, 40, 9);
  // Scarf fluttering.
  ctx.strokeStyle = "#c94f42";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 2 + lean, feet - 114);
  ctx.quadraticCurveTo(x - 24, feet - 106 + Math.sin(t * 5) * 4, x - 40, feet - 92 + Math.sin(t * 5 + 1) * 6);
  ctx.stroke();
  // Head + hat.
  const hx = x + 7 + lean;
  const hy = feet - 136;
  ctx.fillStyle = "#eebd93";
  ctx.beginPath(); ctx.arc(hx, hy, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = "#2e2a3a";
  ctx.beginPath(); ctx.arc(hx + 8, hy - 2, 2.6, 0, TAU); ctx.fill(); // eye
  ctx.strokeStyle = "#8a5a3a";
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(hx + 7, hy + 6, 6, 0.2, 1.7); ctx.stroke(); // smile
  ctx.fillStyle = "#3f7d5c";
  ctx.beginPath(); ctx.ellipse(hx, hy - 13, 27, 7, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy - 13);
  ctx.quadraticCurveTo(hx, hy - 38, hx + 16, hy - 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f7c948";
  ctx.fillRect(hx - 16, hy - 17, 32, 5);
  // Arms to the rod grip.
  ctx.strokeStyle = "#d97c2b";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x + 14 + lean, feet - 108);
  ctx.quadraticCurveTo(HAND.x - 22, HAND.y + 16, HAND.x, HAND.y);
  ctx.stroke();
  ctx.strokeStyle = "#c26a24";
  ctx.beginPath();
  ctx.moveTo(x + 10 + lean, feet - 96);
  ctx.quadraticCurveTo(HAND.x - 34, HAND.y + 34, HAND.x - 16, HAND.y + 22);
  ctx.stroke();
  ctx.fillStyle = "#eebd93";
  ctx.beginPath(); ctx.arc(HAND.x, HAND.y, 7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(HAND.x - 16, HAND.y + 22, 6.5, 0, TAU); ctx.fill();

  // Rod: cork grip, reel, blank bending under load, guide rings.
  const tip = rodTipFor(rodAngle, bend);
  ctx.strokeStyle = "#5a3d22";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(HAND.x - Math.cos(rodAngle) * 34, HAND.y - Math.sin(rodAngle) * 34 + 8);
  ctx.lineTo(HAND.x + Math.cos(rodAngle) * 26, HAND.y + Math.sin(rodAngle) * 26);
  ctx.stroke();
  ctx.fillStyle = "#2e4a5a";
  ctx.beginPath(); ctx.arc(HAND.x - 4, HAND.y + 15, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = "#c8d6de";
  ctx.beginPath(); ctx.arc(HAND.x - 4, HAND.y + 15, 4.5, 0, TAU); ctx.fill();
  const grad = ctx.createLinearGradient(HAND.x, HAND.y, tip.x, tip.y);
  grad.addColorStop(0, "#7a4a26");
  grad.addColorStop(1, "#c9962e");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(HAND.x, HAND.y);
  ctx.quadraticCurveTo(tip.cx, tip.cy, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,246,250,0.85)";
  ctx.lineWidth = 1.6;
  for (const f of [0.35, 0.55, 0.75, 0.92]) {
    const gx = (1 - f) * (1 - f) * HAND.x + 2 * (1 - f) * f * tip.cx + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * HAND.y + 2 * (1 - f) * f * tip.cy + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4, 0, TAU); ctx.stroke();
  }
  return tip;
}
