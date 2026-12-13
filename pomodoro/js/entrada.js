/* Entrada: toda vez que a página carrega (inclusive ao recarregar), aparece a banca de pães e
   flores vista da rua, com o título grande "Matcha Pomodoro" no céu. Rolar (mouse), arrastar
   para cima (dedo), as setas ou o botão "Entrar" levam a câmera para dentro da banca, até o copo;
   no fim, o resto do app aparece. Voltar do segundo plano não mostra a entrada de novo.

   Com o café 3D, a cena é a do copo3d.js (setEntrada); sem 3D (sem WebGL, menos movimento,
   3D desligado), a entrada é estática: céu e toldo em CSS, e qualquer gesto entra direto. */

import { $, RM } from "./efeitos.js";
import { quando3D } from "./copo.js";
import { periodo, aoMudarPeriodo } from "./ceu.js";

const tela = $("entrada");
const app = [document.querySelector(".topo"), $("palco"), document.querySelector(".dock"), $("telacheia")];
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));

let p = 0, alvo = 0, c3 = null, acabou = false, raf = 0, tAnt = 0, ocioso = 0, arrasto = null;

document.documentElement.dataset.periodo = periodo(); // céu do CSS e cor do título
aoMudarPeriodo(function (q) { document.documentElement.dataset.periodo = q; });
app.forEach(function (el) { if (el) el.inert = true; }); // o app atrás não recebe foco nem toques

quando3D(function (v) {
  if (acabou) return;
  c3 = v;
  tela.classList.add(v ? "com3d" : "sem3d");
  if (v) v.setEntrada(p);
});

function aplicar() {
  tela.style.setProperty("--p", p.toFixed(4));
  document.body.style.setProperty("--ui", limitar((p - 0.8) / 0.2, 0, 1).toFixed(3));
  if (c3) c3.setEntrada(p);
}
function passo(t) {
  raf = 0;
  const dt = tAnt ? Math.min(0.05, (t - tAnt) / 1000) : 1 / 60; tAnt = t;
  const k = RM || !c3 ? 1 : 1 - Math.pow(0.04, dt); // ~1 s para entrar; sem 3D, direto
  p += (alvo - p) * k;
  if (Math.abs(alvo - p) < (alvo === 1 ? 0.012 : 0.002)) p = alvo; // o finzinho da curva é lento: termina antes
  aplicar();
  if (p >= 1) { entrar(); return; }
  if (p !== alvo) raf = requestAnimationFrame(passo); else tAnt = 0;
}
function andar() { if (!raf && !acabou) raf = requestAnimationFrame(passo); }
/* Leva o progresso até `a`. Se ela parar no meio do caminho, assenta: passou de 30%, entra; senão, volta. */
function ir(a) {
  if (acabou) return;
  if (!c3 && a > alvo) a = 1; // sem a cena 3D não há caminho para mostrar: entra direto
  alvo = limitar(a, 0, 1);
  clearTimeout(ocioso);
  if (alvo < 1) ocioso = setTimeout(function () { if (!arrasto) { alvo = alvo > 0.3 ? 1 : 0; andar(); } }, 380);
  andar();
}
function entrar() {
  if (acabou) return;
  acabou = true; clearTimeout(ocioso);
  if (c3) c3.setEntrada(null);
  const focoDentro = tela.contains(document.activeElement);
  app.forEach(function (el) { if (el) el.inert = false; });
  document.body.classList.remove("entrada");
  document.body.style.removeProperty("--ui");
  tela.classList.add("saiu");
  setTimeout(function () { tela.hidden = true; }, 600);
  if (focoDentro) $("start").focus({ preventScroll: true });
}

/* ---------- Gestos ---------- */
$("entrar").addEventListener("click", function () { ir(1); });
tela.addEventListener("wheel", function (e) {
  e.preventDefault();
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  ir(alvo + dy / (innerHeight * 0.9));
}, { passive: false });
tela.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button")) return;
  arrasto = { y: e.clientY, a: alvo, escala: innerHeight * (e.pointerType === "mouse" ? 0.9 : 0.55) };
});
addEventListener("pointermove", function (e) {
  if (arrasto) ir(arrasto.a + (arrasto.y - e.clientY) / arrasto.escala); // arrastar para cima = entrar
});
function soltar() {
  if (!arrasto) return;
  arrasto = null;
  if (alvo < 1) ir(alvo > 0.3 ? 1 : 0); // soltou no meio: assenta
}
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);
document.addEventListener("keydown", function (e) {
  if (acabou || e.ctrlKey || e.metaKey || e.altKey) return;
  if (["ArrowDown", "PageDown", "End", "Enter", " "].indexOf(e.key) >= 0) {
    if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("button")) return; // o botão já entra
    e.preventDefault(); ir(1);
  } else if (["ArrowUp", "PageUp", "Home"].indexOf(e.key) >= 0) { e.preventDefault(); ir(0); }
});
