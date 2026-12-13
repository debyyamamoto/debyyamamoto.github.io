/* Entrada e ligação da cena 3D com o arquivo (app.js).

   Como no Matcha Pomodoro: toda vez que a página carrega aparece a livraria vista da rua,
   com o título grande no céu. Rolar, arrastar para cima, as setas ou "Entrar" levam a câmera
   para dentro; no fim, o resto aparece. Com #arquivo/... na URL, entra direto.

   A cena (livraria3d.js) carrega com import() dinâmico: se o Three.js não carregar (sem
   internet na 1ª vez, navegador sem WebGL), fica a entrada em CSS e o arquivo funciona igual. */

import { periodo, aoMudarPeriodo } from "./ceu.js";

const $ = (id) => document.getElementById(id);
const tela = $("entrada"), canvas = $("cena");
const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const app = [document.querySelector(".topo"), $("palco"), document.querySelector(".dock")];
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const L = window.Livraria;

let p = 0, alvo = 0, cena = null, carregou = false, acabou = false, raf = 0, tAnt = 0, ocioso = 0, arrasto = null;

document.documentElement.dataset.periodo = periodo();
aoMudarPeriodo(function (q) { document.documentElement.dataset.periodo = q; });
app.forEach(function (el) { if (el) el.inert = true; });

function temWebGL() {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
  catch (e) { return false; }
}

const pronto = temWebGL()
  ? import("./livraria3d.js").then(function (m) {
      return m.criar(canvas, {
        dados: { paises: L.paisesLidos, ponto: L.pontoDoPais },
        aoClicar: function (acao) { if (acao === "chuva") L.alternarChuva(); else L.abrir(acao); },
        aoFalhar: function () { semCena(); },
      });
    }).catch(function (e) { console.warn("livraria 3D indisponível", e); return null; })
  : Promise.resolve(null);

function semCena() {
  cena = null;
  canvas.hidden = true;
  document.body.classList.remove("com3d"); document.body.classList.add("sem3d");
  tela.classList.remove("com3d"); tela.classList.add("sem3d");
}

pronto.then(function (c) {
  carregou = true;
  if (!c) { semCena(); if (alvo > 0) ir(1); return; }
  cena = c;
  document.body.classList.add("com3d"); tela.classList.add("com3d");
  cena.setChuva(L.chovendo());
  if (acabou) { cena.setEntrada(null); cena.focar(L.abaAberta()); }
  else { cena.setEntrada(p); if (alvo > p) andar(); } // pediu para entrar enquanto carregava
});

/* O arquivo avisa: abriu/fechou uma parte, os dados mudaram, a chuva ligou. */
document.addEventListener("livraria:foco", function (e) { if (cena) cena.focar(e.detail); });
document.addEventListener("livraria:dados", function () { if (cena) cena.atualizarDados(); });
document.addEventListener("livraria:chuva", function (e) { if (cena) cena.setChuva(e.detail); });

/* ---------- Entrada ---------- */
function aplicar() {
  tela.style.setProperty("--p", p.toFixed(4));
  document.body.style.setProperty("--ui", limitar((p - 0.8) / 0.2, 0, 1).toFixed(3));
  if (cena) cena.setEntrada(p);
}
function passo(t) {
  raf = 0;
  const dt = tAnt ? Math.min(0.05, (t - tAnt) / 1000) : 1 / 60; tAnt = t;
  const k = RM || !cena ? 1 : 1 - Math.pow(0.05, dt); // ~1,2 s para entrar; sem 3D, direto
  p += (alvo - p) * k;
  if (Math.abs(alvo - p) < (alvo === 1 ? 0.012 : 0.002)) p = alvo;
  aplicar();
  if (p >= 1) { entrar(); return; }
  if (p !== alvo) raf = requestAnimationFrame(passo); else tAnt = 0;
}
function andar() { if (!raf && !acabou) raf = requestAnimationFrame(passo); }
/* Leva o progresso até `a`. Se parar no meio do caminho, assenta: passou de 30%, entra; senão, volta. */
function ir(a) {
  if (acabou) return;
  if (!cena && a > alvo) { alvo = 1; if (!carregou && !RM) return; a = 1; } // sem cena: entra direto (espera ela carregar)
  alvo = limitar(a, 0, 1);
  clearTimeout(ocioso);
  if (alvo < 1) ocioso = setTimeout(function () { if (!arrasto) { alvo = alvo > 0.3 ? 1 : 0; andar(); } }, 380);
  andar();
}
function entrar() {
  if (acabou) return;
  acabou = true; clearTimeout(ocioso); cancelAnimationFrame(raf); raf = 0;
  if (cena) cena.setEntrada(null);
  const focoDentro = tela.contains(document.activeElement);
  app.forEach(function (el) { if (el) el.inert = false; });
  document.body.classList.remove("entrada");
  document.body.style.removeProperty("--ui");
  tela.classList.add("saiu");
  setTimeout(function () { tela.hidden = true; }, 600);
  if (focoDentro) { const b = document.querySelector(".dk"); if (b) b.focus({ preventScroll: true }); }
}

$("entrar").addEventListener("click", function () { ir(1); });
tela.addEventListener("wheel", function (e) {
  e.preventDefault();
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  ir(alvo + dy / (innerHeight * 0.9));
}, { passive: false });
tela.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button,a")) return;
  arrasto = { y: e.clientY, a: alvo, escala: innerHeight * (e.pointerType === "mouse" ? 0.9 : 0.55) };
});
addEventListener("pointermove", function (e) { if (arrasto) ir(arrasto.a + (arrasto.y - e.clientY) / arrasto.escala); });
function soltar() { if (!arrasto) return; arrasto = null; if (alvo < 1) ir(alvo > 0.3 ? 1 : 0); }
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);
document.addEventListener("keydown", function (e) {
  if (acabou || e.ctrlKey || e.metaKey || e.altKey) return;
  if (["ArrowDown", "PageDown", "End", "Enter", " "].indexOf(e.key) >= 0) {
    if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("button,a")) return;
    e.preventDefault(); ir(1);
  } else if (["ArrowUp", "PageUp", "Home"].indexOf(e.key) >= 0) { e.preventDefault(); ir(0); }
});

/* Link direto para uma parte do arquivo (#arquivo/livros) ou ?sala: pula a entrada. */
if (L.abaAberta() || new URLSearchParams(location.search).has("sala")) { p = alvo = 1; aplicar(); entrar(); }
