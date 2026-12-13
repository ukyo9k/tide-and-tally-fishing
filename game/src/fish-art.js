// fish-art.js — every species drawn from its shape, palette and pattern:
// forked and fan tails, eel ribbons, sturgeon scutes, catfish whiskers,
// a marlin's bill and a koi's ember patches. No image assets anywhere.

import { TAU } from "./rng.js";

function bodyPath(ctx, len, tall, wiggle) {
  const h = len * tall;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0); // nose
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.18, -h * 0.58 + wiggle, -len * 0.42, -h * 0.14 + wiggle);
  ctx.lineTo(-len * 0.42, h * 0.14 + wiggle);
  ctx.bezierCurveTo(-len * 0.18, h * 0.58 + wiggle, len * 0.28, h * 0.62, len * 0.5, 0);
  ctx.closePath();
}

function drawTail(ctx, sp, len, tall, wiggle, color) {
  const h = len * tall;
  const tx = -len * 0.42;
  const ty = wiggle;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (sp.shape.tail === "fork" || sp.shape.tail === "shark") {
    const top = sp.shape.tail === "shark" ? 1.25 : 1.0;
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - len * 0.2, ty - h * 0.75 * top, tx - len * 0.26, ty - h * 0.95 * top);
    ctx.quadraticCurveTo(tx - len * 0.14, ty - h * 0.1, tx - len * 0.12, ty);
    ctx.quadraticCurveTo(tx - len * 0.14, ty + h * 0.1, tx - len * 0.24, ty + h * 0.8);
    ctx.quadraticCurveTo(tx - len * 0.18, ty + h * 0.3, tx, ty + h * 0.12);
  } else if (sp.shape.tail === "ribbon") {
    ctx.moveTo(tx, ty - h * 0.3);
    ctx.quadraticCurveTo(tx - len * 0.3, ty - h * 0.5 + wiggle * 2, tx - len * 0.38, ty + wiggle * 2);
    ctx.quadraticCurveTo(tx - len * 0.3, ty + h * 0.5 + wiggle * 2, tx, ty + h * 0.3);
  } else { // fan
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - len * 0.28, ty - h * 0.85, tx - len * 0.3, ty - h * 0.35);
    ctx.quadraticCurveTo(tx - len * 0.36, ty, tx - len * 0.3, ty + h * 0.35);
    ctx.quadraticCurveTo(tx - len * 0.28, ty + h * 0.85, tx, ty);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPattern(ctx, sp, len, tall, wiggle) {
  const h = len * tall;
  ctx.save();
  bodyPath(ctx, len, tall, wiggle);
  ctx.clip();
  ctx.fillStyle = sp.belly;
  ctx.fillRect(-len * 0.5, h * 0.12, len, h * 0.55); // pale belly band
  ctx.fillStyle = sp.mark;
  ctx.strokeStyle = sp.mark;
  if (sp.pattern === "stripe") {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-len * 0.45, -h * 0.09 + wiggle * 0.4, len * 0.92, h * 0.18);
  } else if (sp.pattern === "bars") {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, wiggle * 0.4, len * 0.045, h * 0.52, 0.15, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === "spots" || sp.pattern === "blotch") {
    ctx.globalAlpha = sp.pattern === "spots" ? 0.65 : 0.45;
    const n = sp.pattern === "spots" ? 16 : 9;
    for (let i = 0; i < n; i++) {
      // Deterministic pseudo-scatter so a fish keeps its spots frame to frame.
      const fx = ((i * 37 + 11) % 89) / 89;
      const fy = ((i * 53 + 7) % 71) / 71;
      const r = len * (sp.pattern === "spots" ? 0.022 : 0.05) * (0.7 + (i % 3) * 0.3);
      ctx.beginPath();
      ctx.ellipse(-len * 0.4 + fx * len * 0.82, -h * 0.42 + fy * h * 0.7 + wiggle * 0.4, r, r * 0.8, 0, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === "patches") {
    ctx.globalAlpha = 0.9;
    const blobs = [[0.24, -0.18, 0.16], [-0.02, 0.08, 0.2], [-0.3, -0.12, 0.14], [0.05, -0.3, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by + wiggle * 0.4, len * br, h * br * 1.5, 0.4, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === "band") {
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(2, len * 0.03);
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, -h * 0.34 + wiggle);
    ctx.quadraticCurveTo(0, -h * 0.5, len * 0.42, -h * 0.2);
    ctx.stroke();
  } else if (sp.pattern === "scutes") {
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 6; i++) {
      const x = len * (0.3 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.34 + wiggle * 0.3);
      ctx.lineTo(x + len * 0.045, -h * 0.12 + wiggle * 0.3);
      ctx.lineTo(x - len * 0.045, -h * 0.12 + wiggle * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.pattern === "scales") {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 7; i++) {
        const x = -len * 0.38 + i * len * 0.12 + (row % 2) * len * 0.06;
        const y = -h * 0.36 + row * h * 0.2 + wiggle * 0.4;
        ctx.beginPath();
        ctx.arc(x, y, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x, y). dir = 1 faces right, -1 faces left.
// phase drives the tail wiggle; flop adds a caught-fish thrash.
export function drawFish(ctx, sp, x, y, scale, dir, phase, opts = {}) {
  const len = sp.shape.len * scale;
  const tall = sp.shape.tall;
  const h = len * tall;
  const wiggle = Math.sin(phase) * h * (opts.flop ? 0.34 : 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.angle) ctx.rotate(opts.angle * dir);
  if (opts.shadow) {
    ctx.globalAlpha = opts.alpha ?? 0.35;
    ctx.fillStyle = "#0d3346";
    drawTail(ctx, sp, len, tall, wiggle, "#0d3346");
    bodyPath(ctx, len, tall, wiggle);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Dorsal fin behind the body.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.02, -h * (sp.id === "marlin" ? 1.05 : 0.78), -len * 0.24, -h * 0.4 + wiggle);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.3, len * 0.16, -h * 0.42);
  ctx.fill();
  drawTail(ctx, sp, len, tall, wiggle, sp.fin);
  // Body + pattern.
  bodyPath(ctx, len, tall, wiggle);
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.fill();
  drawPattern(ctx, sp, len, tall, wiggle);
  // Pectoral fin.
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.08);
  ctx.quadraticCurveTo(len * 0.02, h * 0.42, -len * 0.06, h * 0.46);
  ctx.quadraticCurveTo(len * 0.04, h * 0.16, len * 0.18, h * 0.08);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Gill curve.
  ctx.strokeStyle = "rgba(20,40,50,0.35)";
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  // Species extras.
  if (sp.id === "marlin") {
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.46, -h * 0.06);
    ctx.lineTo(len * 0.86, -h * 0.02);
    ctx.lineTo(len * 0.46, h * 0.08);
    ctx.closePath();
    ctx.fill();
  }
  if (sp.id === "catfish" || sp.id === "king") {
    ctx.strokeStyle = sp.id === "catfish" ? "#f7c948" : sp.fin;
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, h * 0.12);
      ctx.quadraticCurveTo(len * 0.62, h * (0.12 + 0.22 * s), len * 0.72, h * (0.3 * s) + Math.sin(phase * 1.4) * 3);
      ctx.stroke();
    }
  }
  if (sp.id === "pike") {
    ctx.fillStyle = sp.body;
    ctx.beginPath(); // long duckbill snout
    ctx.moveTo(len * 0.34, -h * 0.2);
    ctx.lineTo(len * 0.68, -h * 0.05);
    ctx.lineTo(len * 0.66, h * 0.1);
    ctx.lineTo(len * 0.34, h * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  // Eye + mouth.
  const eyeX = sp.id === "pike" ? len * 0.36 : len * 0.36;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(eyeX, -h * 0.14, Math.max(2.4, len * 0.032), 0, TAU); ctx.fill();
  ctx.fillStyle = "#12262e";
  ctx.beginPath(); ctx.arc(eyeX + len * 0.008, -h * 0.14, Math.max(1.3, len * 0.018), 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(18,38,46,0.55)";
  ctx.lineWidth = Math.max(1.2, len * 0.011);
  ctx.beginPath();
  ctx.arc(len * (sp.id === "pike" ? 0.6 : 0.46), h * 0.08, len * 0.045, 0.3, 2.2);
  ctx.stroke();
  ctx.restore();
}

// Where the hook sits on a drawn fish (its mouth), in world coordinates.
export function fishMouth(sp, x, y, scale, dir) {
  const reach = sp.id === "pike" ? 0.64 : sp.id === "marlin" ? 0.5 : 0.48;
  return { x: x + dir * sp.shape.len * scale * reach, y: y + sp.shape.len * scale * sp.shape.tall * 0.06 };
}
