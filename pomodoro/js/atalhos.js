/* Atalhos de teclado (computador): Espaço começa/pausa, R reinicia, F tela cheia.
   Não atrapalham quem está digitando nem botões focados (lá o Espaço já clica). */

import { alternar, reiniciar } from "./timer.js";
import { alternarTelaCheia } from "./telacheia.js";

function digitando(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}
function clicavel(el) {
  return !!el && (/^(BUTTON|SUMMARY|A)$/.test(el.tagName) || el.getAttribute("role") === "button");
}

document.addEventListener("keydown", function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || digitando(e.target)) return;
  if (document.querySelector("dialog[open]")) return; // com uma folha aberta, as teclas são dela
  if (document.body.classList.contains("entrada")) return; // na entrada, as teclas entram (entrada.js)
  if (e.code === "Space" && !clicavel(e.target)) { e.preventDefault(); alternar(); }
  else if (e.key === "r" || e.key === "R") { e.preventDefault(); reiniciar(); }
  else if (e.key === "f" || e.key === "F") { e.preventDefault(); alternarTelaCheia(); }
});
