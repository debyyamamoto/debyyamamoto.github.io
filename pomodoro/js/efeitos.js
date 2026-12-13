/* Cores do tema, preferência de menos movimento e efeitos mágicos
   (brilhos que explodem e a fada que atravessa a tela). */

/* Busca por id. Com a janelinha flutuante aberta (pip.js), o timer, a meta e o copo moram
   no documento dela: procura lá também, senão quem busca na hora recebe null e quebra. */
export const $ = (id) => document.getElementById(id) || pipDoc(id);
function pipDoc(id) {
  const w = window.documentPictureInPicture && window.documentPictureInPicture.window;
  return w ? w.document.getElementById(id) : null;
}

/** Mensagem curta embaixo do timer. */
export function setStatus(t) { $("status").textContent = t; }

export const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

/* Cores atuais do tema (claro/escuro), lidas das variáveis CSS. */
export const cols = {};
function readCols() {
  const cs = getComputedStyle(document.documentElement);
  ["sky1", "sky2", "rain", "gold", "lilac", "rose", "cup", "foam", "matcha", "matcha-deep", "glass", "cup-shadow", "ink", "jam", "jam2", "leaf", "tea", "cinn", "pearl", "wood", "line", "bg", "surface", "muted", "gold-deep", "butter", "petrol"].forEach(function (k) {
    cols[k] = cs.getPropertyValue("--" + k).trim();
  });
  document.dispatchEvent(new Event("matcha:tema")); // o copo 3D recolore
}
readCols();
try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readCols); } catch (e) {}
new MutationObserver(readCols).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

export function starPath(c, x, y, z) {
  c.beginPath(); c.moveTo(x, y - z);
  c.quadraticCurveTo(x, y, x + z, y); c.quadraticCurveTo(x, y, x, y + z);
  c.quadraticCurveTo(x, y, x - z, y); c.quadraticCurveTo(x, y, x, y - z);
  c.fill();
}

const fx = document.createElement("canvas");
fx.className = "fx"; fx.setAttribute("aria-hidden", "true");
document.body.appendChild(fx);
const fc = fx.getContext("2d");
let parts = [], fxOn = false;
function sizeFx() {
  const d = window.devicePixelRatio || 1;
  fx.width = innerWidth * d; fx.height = innerHeight * d; fc.setTransform(d, 0, 0, d, 0, 0);
}
sizeFx(); addEventListener("resize", sizeFx);
function runFx() { if (!fxOn) { fxOn = true; requestAnimationFrame(stepFx); } }

/** Explosão de estrelinhas no ponto (x, y) da tela. */
export function burst(x, y, n) {
  if (RM) return;
  const pal = [cols.gold, cols.lilac, cols.rose, cols.foam];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 4;
    parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 1, z: 2 + Math.random() * 4, c: pal[i % pal.length] });
  }
  runFx();
}

/** Brilhos a partir do centro de um elemento. */
export function burstAt(el, n, noTopo) {
  const rc = el.getBoundingClientRect();
  if (!rc.width) return;
  burst(rc.left + rc.width / 2, noTopo ? rc.top : rc.top + rc.height / 2, n);
}

function stepFx() {
  fc.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(function (p) { return p.life > 0; });
  parts.forEach(function (p) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.98; p.life -= 0.018;
    fc.globalAlpha = Math.max(0, p.life); fc.fillStyle = p.c; starPath(fc, p.x, p.y, p.z);
  });
  fc.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(stepFx);
  else { fxOn = false; fc.clearRect(0, 0, innerWidth, innerHeight); }
}

/** A fada atravessa a tela deixando brilhos. svg = desenho da fada (conteúdo de um viewBox 0 0 40 40). */
export function fairyFly(svg) {
  if (RM) return;
  const f = document.createElement("div");
  f.className = "fly"; f.setAttribute("aria-hidden", "true");
  f.innerHTML = '<svg viewBox="0 0 40 40" width="70" height="70">' + svg + "</svg>";
  document.body.appendChild(f);
  const t0 = performance.now(), D = 2800, W = innerWidth, H = innerHeight;
  (function fl(t) {
    const k = (t - t0) / D;
    if (k > 1) { f.remove(); return; }
    const x = -80 + (W + 160) * k, y = H * (0.62 - 0.4 * k) + Math.sin(k * Math.PI * 4) * 40;
    f.style.transform = "translate(" + x + "px," + y + "px) rotate(" + (Math.sin(k * Math.PI * 8) * 10) + "deg)";
    if (Math.random() < 0.6) parts.push({ x: x + 20, y: y + 45, vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * 1.2, life: 1, z: 2 + Math.random() * 3, c: [cols.gold, cols.lilac, cols.rose][Math.floor(Math.random() * 3)] });
    runFx();
    requestAnimationFrame(fl);
  })(t0);
}
