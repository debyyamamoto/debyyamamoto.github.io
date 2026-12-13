/* O copo. Interface pública (usada pelo timer):
     setBebida(tipo)  "matcha" | "morango" | "boba"
     setNivel(n)      0 = vazio … 1 = cheio
     pular()          o conteúdo pula (toque no copo)
   Desenho 2D (SVG) sempre pronto, no espaço livre do meio da tela (#zona); o café 3D
   (copo3d.js + cafe3d.js) entra no lugar quando dá: WebGL disponível, sem "reduzir
   movimento", opção ligada em Ajustes e janelinha flutuante fechada. O 3D é um canvas
   em tela cheia atrás de tudo (.cena3d); a câmera enquadra o copo na #zona. Com o 3D,
   a janela 2D do café fica escondida (body.cafe3d), porque a janela já está na cena. */

import { $, RM, burst, burstAt } from "./efeitos.js";
import { ler, gravar } from "./storage.js";

const liq = $("liq"), foam = $("foam"), cupSvg = document.querySelector(".cup");
const pearlEls = [].slice.call(document.querySelectorAll(".pearl"));
const iceEls = [].slice.call(document.querySelectorAll(".ice"));
const BEBIDAS = ["dr-matcha", "dr-morango", "dr-boba"];

export let bebida = ler("bebida") || "matcha";
let nivelAtual = 0;

/* ---------- 3D ---------- */
const cv = document.createElement("canvas");
cv.className = "cena3d"; cv.hidden = true;
cv.setAttribute("role", "button"); cv.setAttribute("tabindex", "0");
cv.setAttribute("aria-label", "Café com a bebida. Toque no copo para mexer; setas giram o copo.");
document.body.prepend(cv); // atrás de todo o resto (z-index 0)

const op3d = $("copo3d");
const suporta3D = (function () {
  if (RM) return false;
  try { const t = document.createElement("canvas"); return !!(t.getContext("webgl2") || t.getContext("webgl")); } catch (e) { return false; }
})();
op3d.closest("label").hidden = !suporta3D;
op3d.checked = ler("copo3d") !== "0";
let c3 = null, carregando = false, pipAberto = false;

function quer3D() { return suporta3D && op3d.checked && !pipAberto; }
function trocarVisao() {
  const usa = !!c3 && quer3D();
  cv.hidden = !usa; cupSvg.style.display = usa ? "none" : "";
  document.body.classList.toggle("cafe3d", usa);
  if (c3) c3.ativo(usa);
}
/* Quem precisa do café 3D (a entrada) pede com quando3D(f): f(c3) quando ele estiver pronto,
   ou f(null) se não houver 3D (sem WebGL, menos movimento, desligado ou o Three.js não carregou). */
const esperando = [];
function avisar() {
  if (carregando) return;
  const v = c3 && !cv.hidden ? c3 : null;
  esperando.splice(0).forEach(function (f) { f(v); });
}
export function quando3D(f) { esperando.push(f); avisar(); }

function ligar3D() {
  if (c3 || carregando || !quer3D()) { trocarVisao(); avisar(); return; }
  carregando = true;
  import("./copo3d.js").then(function (m) {
    c3 = m.criar(cv, { bebida: bebida, zona: $("zona"), aoFalhar: function () { c3 = null; trocarVisao(); } });
    c3.setNivel(nivelAtual);
  }).catch(function () { c3 = null; /* sem internet na 1ª vez ou navegador antigo: fica o 2D */ })
    .then(function () { carregando = false; trocarVisao(); avisar(); });
}
op3d.addEventListener("change", function () { gravar("copo3d", op3d.checked ? "1" : "0"); ligar3D(); });
document.addEventListener("matcha:pip", function (e) { pipAberto = !!e.detail; ligar3D(); });

export function setBebida(d) {
  bebida = d; gravar("bebida", d);
  $("wave").setAttribute("fill", d === "boba" ? "url(#liqB)" : "url(#liqM)");
  $("pearls").style.display = d === "boba" ? "" : "none";
  $("straw").style.display = d === "boba" ? "" : "none";
  $("ice").style.display = d === "boba" ? "none" : "";
  $("jam").style.display = d === "morango" ? "" : "none";
  $("berry").style.display = d === "morango" ? "" : "none";
  BEBIDAS.forEach(function (id) { $(id).setAttribute("aria-pressed", $(id).dataset.drink === d ? "true" : "false"); });
  if (c3) c3.setBebida(d);
  ligar3D();
}

export function setNivel(lv) {
  nivelAtual = lv;
  if (c3) c3.setNivel(lv);
  const top = 292 - lv * 228;
  liq.setAttribute("transform", "translate(0," + top.toFixed(1) + ")");
  pearlEls.forEach(function (g) {
    const b = +g.dataset.y, rise = +g.dataset.r, y = Math.min(b, Math.max(b - lv * rise, top + 12));
    g.setAttribute("transform", "translate(" + g.getAttribute("transform").match(/translate\(([\d.]+)/)[1] + "," + y.toFixed(1) + ")");
  });
  iceEls.forEach(function (g) {
    const y = Math.min(bebida === "morango" ? 250 : 268, top - 4 + (+g.dataset.o));
    g.setAttribute("transform", "translate(" + g.dataset.x + "," + y.toFixed(1) + ")");
  });
}

export function pular() {
  if (c3 && !cv.hidden) { c3.pular(); const p = c3.ondeCopo(); burst(p.x, p.y, 18); return; }
  foam.classList.remove("stir"); void foam.getBoundingClientRect(); foam.classList.add("stir");
  burstAt(cupSvg, 18);
}

/* Tocar no copo faz o conteúdo pular. */
cupSvg.removeAttribute("aria-hidden");
cupSvg.setAttribute("role", "button"); cupSvg.setAttribute("tabindex", "0"); cupSvg.setAttribute("aria-label", "Mexer a bebida");
cupSvg.addEventListener("click", pular);
cupSvg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pular(); } });

cv.addEventListener("click", function (e) {
  if (!c3 || c3.arrastou() || c3.tocar(e.clientX, e.clientY)) return; // arrastou ou tocou na vela
  if (c3.noCopo(e.clientX, e.clientY)) pular(); // tocar na parede ou na mesa não faz nada
});
cv.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pular(); } });

document.querySelectorAll(".drinks button").forEach(function (b) {
  b.addEventListener("click", function () { setBebida(b.dataset.drink); });
});
setBebida(bebida);
