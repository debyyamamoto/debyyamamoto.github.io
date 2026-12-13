/* Tela cheia (computador): o café ocupa o monitor inteiro, sem as barras do navegador.
   Botão no canto de baixo à direita e tecla F (atalhos.js); Esc também sai.
   No iPhone o Safari não deixa uma página entrar em tela cheia (e o app instalado já
   ocupa a tela toda): sem suporte, o botão fica escondido. */

import { $ } from "./efeitos.js";

const btn = $("telacheia"), raiz = document.documentElement;
const entrarFS = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
const sairFS = document.exitFullscreen || document.webkitExitFullscreen;
const pode = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!entrarFS;
btn.hidden = !pode;

function ativa() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

/** Entra ou sai da tela cheia (botão e tecla F). */
export function alternarTelaCheia() {
  if (!pode) return;
  const r = ativa() ? sairFS.call(document) : entrarFS.call(raiz, { navigationUI: "hide" });
  if (r && r.catch) r.catch(function () {}); // recusado (ex.: sem toque/tecla): fica como está
}

function mostrar() {
  const on = ativa();
  btn.classList.toggle("on", on);
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  btn.title = on ? "Sair da tela cheia (F ou Esc)" : "Tela cheia (F)";
}
btn.addEventListener("click", alternarTelaCheia);
document.addEventListener("fullscreenchange", mostrar);
document.addEventListener("webkitfullscreenchange", mostrar);
mostrar();
