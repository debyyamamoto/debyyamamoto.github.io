/* iPhone: o app web não roda com a tela bloqueada. Para o aviso de fim de ciclo,
   o app abre o app Atalhos, que inicia o temporizador nativo do iPhone
   (aparece na tela de bloqueio e toca mesmo com a tela apagada). */

import { $ } from "./efeitos.js";
import { ler, gravar } from "./storage.js";

export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (isIOS) $("ios").hidden = false;

$("ios-on").checked = ler("ios-on") === "1";
$("ios-name").value = ler("ios-name") || "Matcha Foco";
$("ios-on").addEventListener("change", function () { gravar("ios-on", this.checked ? "1" : "0"); });
$("ios-name").addEventListener("input", function () { gravar("ios-name", this.value); });

/** Inicia o temporizador do iPhone com `min` minutos (se ativado nos ajustes). */
export function iosTimer(min) {
  if (!isIOS || !$("ios-on").checked) return;
  const n = $("ios-name").value.trim() || "Matcha Foco";
  location.href = "shortcuts://run-shortcut?name=" + encodeURIComponent(n) + "&input=text&text=" + min;
}
