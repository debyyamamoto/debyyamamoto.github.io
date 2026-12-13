/* Janela do café (2D, canvas): céu conforme a hora do dia (ceu.js) — sol de dia,
   lua e estrelas piscando à noite — e chuva. Com o café 3D ligado ela fica escondida. */

import { $, RM, cols, starPath } from "./efeitos.js";
import { CEUS, periodo } from "./ceu.js";

const win = $("win"), wc = win.getContext("2d");
let rainOn = false;

function sizeWin() {
  const d = window.devicePixelRatio || 1;
  win.width = win.clientWidth * d; win.height = win.clientHeight * d; wc.setTransform(d, 0, 0, d, 0, 0);
}
sizeWin(); addEventListener("resize", sizeWin);

const drops = [], skyStars = [];
for (let i = 0; i < 110; i++) drops.push({ x: Math.random(), y: Math.random(), l: 7 + Math.random() * 12, v: 0.008 + Math.random() * 0.01 });
for (let j = 0; j < 34; j++) skyStars.push({ x: Math.random(), y: Math.random() * 0.8, p: Math.random() * 6, z: 1 + Math.random() * 2.2 });

function drawWin(t) {
  const w = win.clientWidth, h = win.clientHeight; if (!w) return;
  const ceu = CEUS[periodo()];
  const g = wc.createLinearGradient(0, 0, 0, h); g.addColorStop(0, ceu.topo); g.addColorStop(1, ceu.base);
  wc.fillStyle = g; wc.fillRect(0, 0, w, h);
  wc.globalAlpha = rainOn ? 0.35 : 0.95;
  if (ceu.astro === "lua") {
    wc.fillStyle = cols.cup; wc.beginPath(); wc.arc(w * 0.78, h * 0.3, 15, 0, Math.PI * 2); wc.fill();
    wc.fillStyle = ceu.topo; wc.beginPath(); wc.arc(w * 0.78 + 7, h * 0.3 - 4, 13, 0, Math.PI * 2); wc.fill();
  } else {
    wc.fillStyle = ceu.sol; wc.beginPath(); wc.arc(w * 0.78, h * ceu.solY, 16, 0, Math.PI * 2); wc.fill();
  }
  wc.globalAlpha = 1;
  if (rainOn) {
    wc.strokeStyle = cols.rain; wc.lineWidth = 1.3; wc.globalAlpha = 0.7; wc.beginPath();
    drops.forEach(function (d) {
      if (!RM) { d.y += d.v; if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); } }
      const x = d.x * w, y = d.y * h; wc.moveTo(x, y); wc.lineTo(x - 2, y + d.l);
    });
    wc.stroke(); wc.globalAlpha = 1;
  } else if (ceu.estrelas) {
    wc.fillStyle = cols.gold;
    skyStars.forEach(function (s) {
      wc.globalAlpha = RM ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + s.p));
      starPath(wc, s.x * w, s.y * h, s.z * 1.6);
    });
    wc.globalAlpha = 1;
  }
}

/** Liga/desliga a chuva na janela (chamado pelo botão "Chuva" dos sons). */
export function setChuva(on) {
  rainOn = on; drawWin(0);
  document.dispatchEvent(new CustomEvent("matcha:chuva", { detail: on })); // janela do café 3D
}

if (RM) { drawWin(0); setInterval(function () { drawWin(0); }, 1000); }
else (function loop(t) { if (!document.hidden) drawWin(t || 0); requestAnimationFrame(loop); })();
