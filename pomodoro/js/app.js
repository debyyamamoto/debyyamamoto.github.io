/* Ponto de entrada: carrega os módulos (a ordem dos imports é a ordem em que rodam)
   e registra o service worker com o aviso de nova versão. */

import { $ } from "./efeitos.js";
import "./storage.js";
import "./janela.js";
import "./sons.js";
import "./copo.js";
import "./vitrine.js";
import "./historico.js";
import "./ios.js";
import "./timer.js";
import "./tarefas.js";
import "./telacheia.js";
import "./atalhos.js";
import "./pip.js";
import "./distracoes.js";
import "./telas.js";
import "./entrada.js";

/* ---------- Service worker + "Nova versão disponível" ---------- */
if ("serviceWorker" in navigator) {
  addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      const aviso = $("update");
      const mostrar = function (w) {
        aviso.hidden = false;
        aviso.onclick = function () { w.postMessage("atualizar"); };
      };
      // Já havia uma versão nova esperando
      if (reg.waiting && navigator.serviceWorker.controller) mostrar(reg.waiting);
      reg.addEventListener("updatefound", function () {
        const w = reg.installing; if (!w) return;
        w.addEventListener("statechange", function () {
          if (w.state === "installed" && navigator.serviceWorker.controller) mostrar(w);
        });
      });
      // Ao voltar para o app, procura versão nova
      document.addEventListener("visibilitychange", function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function () {});
    let recarregou = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (recarregou || $("update").hidden) return; // só recarrega quando ela tocou no aviso
      recarregou = true; location.reload();
    });
  });
}
