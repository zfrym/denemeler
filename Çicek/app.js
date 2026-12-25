const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");
const openBtn = document.querySelector("#open");
const audioBtn = document.querySelector("#audioBtn");
const bgm = document.querySelector("#bgm");
const forgiveBtn = document.querySelector("#forgiveBtn");
const dodgeBtn = document.querySelector("#dodgeBtn");
const forgivenScreen = document.querySelector("#forgivenScreen");
const backBtn = document.querySelector("#backBtn");
const card = document.querySelector("#card");

const fxCanvas = document.createElement("canvas");
fxCanvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9;";
document.body.appendChild(fxCanvas);
const fxCtx = fxCanvas.getContext("2d");

const params = new URLSearchParams(location.search);
if (params.get("name")) document.querySelector("#title").textContent = params.get("name");
if (params.get("message")) document.querySelector("#message").textContent = params.get("message");
if (params.get("from")) document.querySelector("#signature").textContent = params.get("from");

const clockEl = document.querySelector("#clock");
if (clockEl) {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

const WORDS = {
  petal: "dayseyedaisybloom",
  pollen: "sunlight",
  ribbon: "satinribbon",
  spark: "*+·"
};

const FLOWERS = [
  [352, 548, 82, 0.62], [392, 648, 84, 0.66], [200, 606, 82, 0.80],
  [532, 616, 88, 0.80], [468, 450, 102, 0.90], [547, 734, 96, 0.92],
  [276, 492, 102, 1.00], [440, 536, 104, 0.92], [222, 812, 84, 0.95],
  [291, 622, 102, 1.00], [280, 732, 82, 0.98], [418, 732, 112, 1.00]
];

const KNOT = [363, 968];
const CELL_W = 8;
const CELL_H = 11;

let w = 0, h = 0, dpr = 1, started = false;
let dodgeCount = 0;
let dodgeGone = false;
let dodgeOffset = { x: 0, y: 0 };
const fireworks = [];

let bloomCanvas, bloomCtx;

const drifters = Array.from({ length: 24 }, () => ({
  x: Math.random(),
  y: Math.random(),
  vy: 0.035 + Math.random() * 0.055,
  phase: Math.random() * Math.PI * 2
}));

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = window.innerWidth;
  h = window.innerHeight;

  for (const [c, context] of [[canvas, ctx], [fxCanvas, fxCtx]]) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  bloomCanvas = document.createElement("canvas");
  bloomCanvas.width = Math.max(1, Math.floor(w / 4));
  bloomCanvas.height = Math.max(1, Math.floor(h / 4));
  bloomCtx = bloomCanvas.getContext("2d");
}

function mapPoint(px, py, sway) {
  const cardReserve = Math.min(250, h * 0.34);
  const usableH = Math.max(320, h - cardReserve);
  const scale = Math.min(w / 620, usableH / 760);
  const ox = w * 0.5 - 374 * scale + sway;
  const oy = usableH * 0.54 - 660 * scale;
  return [ox + px * scale, oy + py * scale, scale];
}

function drawPetalShape(target, len, wid, light, alpha) {
  const g = target.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(${Math.round(218 * light)}, ${Math.round(202 * light)}, ${Math.round(138 * light)}, ${alpha})`);
  g.addColorStop(0.28, `rgba(${Math.round(240 * light)}, ${Math.round(232 * light)}, ${Math.round(212 * light)}, ${alpha})`);
  g.addColorStop(1, `rgba(${Math.round(252 * light)}, ${Math.round(248 * light)}, ${Math.round(240 * light)}, ${alpha})`);

  target.beginPath();
  target.moveTo(0, 0);
  target.bezierCurveTo(len * 0.34, -wid, len * 0.86, -wid * 0.72, len, 0);
  target.bezierCurveTo(len * 0.86, wid * 0.72, len * 0.34, wid, 0, 0);
  target.fillStyle = g;
  target.fill();

  target.strokeStyle = "rgba(182, 158, 114, 0.22)";
  target.lineWidth = 0.75;
  target.beginPath();
  target.moveTo(len * 0.08, 0);
  target.lineTo(len * 0.86, 0);
  target.stroke();
}

function drawBouquetLayer(target, time, isGlow) {
  const sway = Math.sin(time * 0.001) * 8;
  const jitter = Math.sin(time * 0.037) > 0.985 ? (Math.random() - 0.5) * 2.2 : 0;
  const [kx, ky, scale] = mapPoint(KNOT[0], KNOT[1], sway + jitter);
  const stemBaseY = Math.min(h - 190, ky + 150 * scale);

  target.lineCap = "round";
  FLOWERS.forEach(([fx, fy], idx) => {
    const breathe = Math.sin(time * 0.0012 + idx * 0.7) * 3.5;
    const [tx, ty] = mapPoint(fx + breathe, fy + 16, sway + jitter);
    const [bx] = mapPoint(fx * 0.65 + 130, 1270, sway * 0.25);
    target.strokeStyle = isGlow ? "rgba(108, 148, 56, 0.14)" : "rgba(96, 136, 48, 0.82)";
    target.lineWidth = Math.max(2, 4 * scale);
    target.beginPath();
    target.moveTo(bx, stemBaseY);
    target.quadraticCurveTo(kx, ky, tx, ty);
    target.stroke();
  });

  target.strokeStyle = isGlow ? "rgba(228, 182, 135, 0.18)" : "rgba(226, 166, 116, 0.9)";
  target.lineWidth = Math.max(3, 10 * scale);
  target.beginPath();
  target.ellipse(kx - 40 * scale, ky - 14 * scale, 42 * scale, 16 * scale, -0.3, 0, Math.PI * 2);
  target.stroke();
  target.beginPath();
  target.ellipse(kx + 40 * scale, ky - 14 * scale, 42 * scale, 16 * scale, 0.3, 0, Math.PI * 2);
  target.stroke();

  const ordered = FLOWERS.map((f, idx) => ({ f, idx })).sort((a, b) => a.f[3] - b.f[3]);
  for (const { f: [fx, fy, r, light], idx } of ordered) {
    const phase = idx * 0.72;
    const [cx, cy] = mapPoint(
      fx + Math.sin(time * 0.0011 + phase) * 3.8,
      fy + Math.cos(time * 0.0009 + phase) * 2.2,
      sway + jitter
    );
    const rad = r * scale * (0.985 + 0.02 * Math.sin(time * 0.0017 + phase));

    if (isGlow) {
      target.fillStyle = `rgba(255, 224, 174, ${0.14 * light})`;
      target.beginPath();
      target.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
      target.fill();
      continue;
    }

    const layers = [
      [20, 0.18, 0.92, 0.21, 0.82],
      [17, 0.14, 0.78, 0.17, 0.91],
      [12, 0.10, 0.62, 0.14, 0.97]
    ];

    for (const [count, reach, lenMul, widMul, alpha] of layers) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + idx * 0.4 + Math.sin(time * 0.0006 + fy) * 0.035;
        target.save();
        target.translate(cx + Math.cos(a) * rad * reach, cy + Math.sin(a) * rad * reach);
        target.rotate(a);
        drawPetalShape(target, rad * lenMul, rad * widMul, light, alpha);
        target.restore();
      }
    }

    const discR = rad * 0.34;
    const g = target.createRadialGradient(cx - discR * 0.2, cy - discR * 0.2, 1, cx, cy, discR);
    g.addColorStop(0, "#f5be30");
    g.addColorStop(0.58, "#c96c0c");
    g.addColorStop(1, "#4a2205");
    target.fillStyle = g;
    target.beginPath();
    target.arc(cx, cy, discR, 0, Math.PI * 2);
    target.fill();

    const spin = time * 0.00022 * (idx % 2 === 0 ? 1 : -1);
    for (let p = 0; p < 28; p++) {
      const rr = discR * 0.86 * Math.sqrt((p + 0.5) / 28);
      const aa = p * 2.39996 + spin;
      target.fillStyle = p % 3 === 0 ? "rgba(255, 236, 150, 0.68)" : "rgba(74, 34, 5, 0.55)";
      target.beginPath();
      target.arc(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, Math.max(0.8, 1.4 * scale), 0, Math.PI * 2);
      target.fill();
    }
  }
}

function drawBouquet(time) {
  bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
  bloomCtx.save();
  bloomCtx.scale(bloomCanvas.width / w, bloomCanvas.height / h);
  drawBouquetLayer(bloomCtx, time, true);
  bloomCtx.restore();

  ctx.save();
  ctx.filter = "blur(14px)";
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(bloomCanvas, 0, 0, w, h);
  ctx.restore();

  drawBouquetLayer(ctx, time, false);

  const sway = Math.sin(time * 0.001) * 8;
  const [, , scale] = mapPoint(KNOT[0], KNOT[1], sway);
  ctx.font = `bold ${CELL_H}px "JetBrains Mono", monospace`;
  ctx.textBaseline = "top";

  FLOWERS.forEach(([fx, fy, r, light], idx) => {
    const phase = idx * 0.72;
    const [cx, cy] = mapPoint(
      fx + Math.sin(time * 0.0011 + phase) * 3.8,
      fy + Math.cos(time * 0.0009 + phase) * 2.2,
      sway
    );
    const rad = r * scale;
    const step = Math.max(1, Math.floor((rad * 1.65) / CELL_W));
    for (let i = -step; i <= step; i += 2) {
      for (let j = -step; j <= step; j += 2) {
        const x = cx + i * CELL_W;
        const y = cy + j * CELL_H;
        const dist = Math.hypot(x - cx, y - cy) / rad;
        if (dist > 0.38 && dist < 0.98 && ((i + j + idx) % 2 === 0)) {
          const ch = WORDS.petal[Math.abs(i * 3 + j * 5 + idx) % WORDS.petal.length];
          ctx.fillStyle = `rgba(250, 242, 226, ${0.22 * light})`;
          ctx.fillText(ch, x, y);
        } else if (dist <= 0.34 && ((i + j) % 2 === 0)) {
          const ch = WORDS.pollen[Math.abs(i + j * 7) % WORDS.pollen.length];
          ctx.fillStyle = `rgba(255, 212, 112, ${0.38 * light})`;
          ctx.fillText(ch, x, y);
        }
      }
    }
  });

  for (const d of drifters) {
    d.y += d.vy * 0.016;
    if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); }
    const x = d.x * w + Math.sin(time * 0.001 + d.phase) * 16;
    const y = d.y * h;
    ctx.fillStyle = "rgba(246, 232, 206, 0.65)";
    ctx.fillText(WORDS.spark[Math.floor(d.phase) % WORDS.spark.length], x, y);
  }
}

function spawnFirework(x, y) {
  const palette = ["#ffd166", "#f4a261", "#e76f51", "#fff1d0", "#cdb4db"];
  for (let i = 0; i < 42; i++) {
    const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.18;
    const speed = 1.6 + Math.random() * 4.4;
    fireworks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      life: 1,
      decay: 0.018 + Math.random() * 0.016,
      size: 1.8 + Math.random() * 2.4,
      color: palette[i % palette.length]
    });
  }
}

function drawFireworks() {
  fxCtx.clearRect(0, 0, w, h);
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const p = fireworks[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.vx *= 0.985; p.life -= p.decay;
    if (p.life <= 0) { fireworks.splice(i, 1); continue; }
    fxCtx.globalAlpha = Math.max(0, p.life);
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    fxCtx.fill();
  }
  fxCtx.globalAlpha = 1;
}

function loop(time = 0) {
  ctx.fillStyle = "#050406";
  ctx.fillRect(0, 0, w, h);
  if (started) drawBouquet(time);
  drawFireworks();
  requestAnimationFrame(loop);
}

function setAudioState(playing) {
  audioBtn.textContent = playing ? "♪ 18%" : "♪ off";
}

async function startMusic() {
  bgm.volume = 0.18;
  try { await bgm.play(); setAudioState(true); }
  catch { setAudioState(false); }
}

function clampDodge(dx, dy) {
  const rect = dodgeBtn.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const pad = 10;
  const minDx = cardRect.left - rect.left + pad;
  const maxDx = cardRect.right - rect.right - pad;
  const minDy = Math.max(-72, cardRect.top - rect.top + pad);
  const maxDy = Math.max(0, cardRect.bottom - rect.bottom - pad);
  return {
    x: Math.max(minDx, Math.min(maxDx, dx)),
    y: Math.max(minDy, Math.min(maxDy, dy))
  };
}

function handleDodgePress(event) {
  if (dodgeGone) return;
  event.preventDefault();
  event.stopPropagation();

  const rect = dodgeBtn.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  dodgeCount += 1;

  if (dodgeCount < 3) {
    const dirX = dodgeCount % 2 === 0 ? -1 : 1;
    const clamped = clampDodge(
      dodgeOffset.x + dirX * (56 + Math.random() * 34),
      dodgeOffset.y - (16 + Math.random() * 24)
    );
    dodgeOffset = clamped;
    dodgeBtn.style.transform = `translate(${clamped.x}px, ${clamped.y}px)`;
    dodgeBtn.textContent = dodgeCount === 1 ? "kaçtım" : "son şans";
    spawnFirework(centerX, centerY);
    return;
  }

  dodgeGone = true;
  spawnFirework(centerX, centerY);
  setTimeout(() => spawnFirework(centerX + 18, centerY - 12), 110);
  dodgeBtn.style.pointerEvents = "none";
  dodgeBtn.style.opacity = "0";
  dodgeBtn.style.transform = `translate(${dodgeOffset.x}px, ${dodgeOffset.y}px) scale(0.3)`;
  setTimeout(() => dodgeBtn.remove(), 260);
}

openBtn.addEventListener("click", () => {
  document.body.classList.add("open");
  started = true;
  startMusic();
});

audioBtn.addEventListener("click", async () => {
  if (bgm.paused) await startMusic();
  else { bgm.pause(); setAudioState(false); }
});

dodgeBtn.addEventListener("pointerdown", handleDodgePress, { passive: false });
dodgeBtn.addEventListener("click", (e) => e.preventDefault());

forgiveBtn.addEventListener("click", () => {
  forgivenScreen.hidden = false;
  spawnFirework(w * 0.5, h * 0.35);
});
backBtn.addEventListener("click", () => { forgivenScreen.hidden = true; });

window.addEventListener("resize", resize);
resize();
requestAnimationFrame(loop);