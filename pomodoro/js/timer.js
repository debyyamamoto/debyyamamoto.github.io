/* Timer: modos Foco / Pausa / Pausa longa, 4 ciclos até a pausa longa.
   O tempo é sempre calculado a partir de endAt (horário de término) — nunca somando
   ticks — e é recalculado ao voltar para o app (visibilitychange). */

import { $, setStatus } from "./efeitos.js";
import { ler, gravar, lerJSON, gravarJSON } from "./storage.js";
import { setNivel } from "./copo.js";
import { unlock, chime, hush } from "./sons.js";
import { record, area } from "./historico.js";
import { earn } from "./vitrine.js";
import { iosTimer } from "./ios.js";

let MIN = { foco: 50, pausa: 10, longa: 20 };
const sv = lerJSON("tempos", null); if (sv && sv.foco) MIN = sv;
const DUR = {};
function syncDur() { DUR.foco = MIN.foco * 60; DUR.pausa = MIN.pausa * 60; DUR.longa = MIN.longa * 60; }
syncDur();

let mode = "foco", left = DUR.foco, running = false, tick = null, endAt = 0, cycles = 0;
const elTime = $("time"), elStart = $("start"), elModos = [].slice.call(document.querySelectorAll(".mode"));

/* Quem conta é a janela que está à vista: com a janelinha flutuante aberta, é ela. A página
   atrás costuma ficar escondida e o Chrome desacelera os timers de página escondida
   (depois de 5 min, até 1 vez por minuto). O tempo continua vindo de endAt. */
let relogio = window, tickWin = window;
function pararTick() { if (tick) { try { tickWin.clearInterval(tick); } catch (e) {} tick = null; } }
function agendarTick() { pararTick(); tickWin = relogio; tick = relogio.setInterval(recalc, 250); }
document.addEventListener("matcha:pip", function (e) {
  relogio = e.detail && e.detail.setInterval ? e.detail : window;
  if (running) { recalc(); if (running) agendarTick(); }
});

export function rodando() { return running; }

/* "Começar o próximo ciclo sozinho" (Ajustar tempos) */
const elAuto = $("auto");
elAuto.checked = ler("auto") === "1";
elAuto.addEventListener("change", function () { gravar("auto", this.checked ? "1" : "0"); });

function fmt(s) { const m = Math.floor(s / 60), x = s % 60; return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x; }
function draw() {
  elTime.textContent = fmt(left);
  const p = left / DUR[mode];
  setNivel(mode === "foco" ? 1 - p : p);
  document.title = running ? fmt(left) + " · " + (area === "trab" ? "Trabalho" : "Estudo") + " · Matcha" : "Matcha Pomodoro";
}
function setMode(m) {
  mode = m; stop(); left = DUR[m];
  elModos.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === m ? "true" : "false"); });
  setStatus(m === "foco" ? "Pronta quando você estiver." : "Hora de pausar. Que tal alongar um pouco?");
  elStart.textContent = "Começar"; draw();
}
function stop() { running = false; pararTick(); estado(); }
/* A tela segue o timer: body.rodando esconde os controles e aumenta o copo;
   body[data-modo] mostra o botão "Alongar na pausa" fora do foco. */
function estado() { document.body.classList.toggle("rodando", running); document.body.dataset.modo = mode; }

function updateDots() {
  for (let i = 0; i < 4; i++) $("d" + i).classList.toggle("on", i < cycles);
  $("ctext").textContent = cycles + " de 4 até a pausa longa";
}
function finish() {
  stop(); chime();
  if (mode === "foco") {
    record(Math.round(DUR.foco / 60));
    document.dispatchEvent(new CustomEvent("matcha:foco-concluido"));
    cycles = Math.min(cycles + 1, 4); updateDots();
    setMode(cycles >= 4 ? "longa" : "pausa");
    setStatus(earn());
  } else {
    if (mode === "longa") { cycles = 0; updateDots(); }
    setMode("foco");
    setStatus(elAuto.checked ? "Copo vazio de novo. O próximo foco já começou." : "Copo vazio de novo. Pronta para encher mais um?");
  }
  if (elAuto.checked) start(true);
}
function recalc() {
  left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); draw();
  if (left <= 0) finish();
}

/* auto = começou sozinho depois do fim de um ciclo: mantém a mensagem da vitrine
   e não corta a música do aviso. Começa a contar de agora (não do fim do ciclo
   anterior), para não inventar ciclos enquanto o app estava fechado no iPhone. */
function start(auto) {
  if (!auto) { unlock(); hush(); }
  running = true; endAt = Date.now() + left * 1000; elStart.textContent = "Pausar"; estado();
  iosTimer(Math.max(1, Math.round(left / 60)));
  if (!auto) setStatus(mode === "foco" ? "Focando. Um gole de cada vez." : "Pausa. Levanta, alonga, respira.");
  draw();
  agendarTick();
}

/** Começar / Pausar / Continuar (botão e tecla Espaço). */
export function alternar() {
  if (running) { stop(); elStart.textContent = "Continuar"; setStatus("Pausado."); draw(); return; }
  start(false);
}
/** Reiniciar o ciclo atual (botão e tecla R). */
export function reiniciar() { setMode(mode); }

elStart.addEventListener("click", alternar);
$("reset").addEventListener("click", reiniciar);
elModos.forEach(function (b) { b.addEventListener("click", function () { setMode(b.dataset.mode); }); });
document.addEventListener("visibilitychange", function () { if (!document.hidden && running) recalc(); });

/* ---------- Ajustar tempos ---------- */
function labels() {
  $("m-foco").textContent = "Foco " + MIN.foco;
  $("m-pausa").textContent = "Pausa " + MIN.pausa;
  $("m-longa").textContent = "Pausa longa " + MIN.longa;
  $("in-foco").value = MIN.foco; $("in-pausa").value = MIN.pausa; $("in-longa").value = MIN.longa;
  document.querySelectorAll(".preset").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.min === MIN.foco ? "true" : "false"); });
}
function applyTimes() {
  syncDur(); labels();
  gravarJSON("tempos", MIN);
  if (!running) setMode(mode);
}
document.querySelectorAll(".preset").forEach(function (b) {
  b.addEventListener("click", function () { MIN.foco = +b.dataset.min; applyTimes(); if (!running) setMode("foco"); });
});
[["in-foco", "foco", 180], ["in-pausa", "pausa", 60], ["in-longa", "longa", 90]].forEach(function (f) {
  $(f[0]).addEventListener("change", function () {
    let v = Math.round(+this.value); if (!(v >= 1)) v = 1; if (v > f[2]) v = f[2];
    MIN[f[1]] = v; applyTimes();
  });
});
labels();
draw(); updateDots();
