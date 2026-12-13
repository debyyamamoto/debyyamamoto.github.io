/* Janelinha flutuante (Document Picture-in-Picture): só existe no Chrome/Edge do
   computador. Sem suporte, o botão fica escondido. */

import { $, setStatus } from "./efeitos.js";
import { unlock } from "./sons.js";

const pipBtn = $("pip"), mini = $("mini");
const casa = mini.parentNode, depois = mini.nextSibling; // onde o copo volta a ficar
let pipWin = null;
if (!("documentPictureInPicture" in window)) pipBtn.hidden = true;

pipBtn.addEventListener("click", function () {
  if (pipWin) { pipWin.close(); return; }
  unlock();
  window.documentPictureInPicture.requestWindow({ width: 250, height: 390 }).then(function (w) {
    pipWin = w;
    document.querySelectorAll("style,link[rel=stylesheet]").forEach(function (n) {
      if (n.tagName === "LINK") {
        // href absoluto: a janelinha não tem o mesmo endereço base da página
        const l = w.document.createElement("link"); l.rel = "stylesheet"; l.href = n.href; w.document.head.appendChild(l);
      } else w.document.head.appendChild(n.cloneNode(true));
    });
    const th = document.documentElement.getAttribute("data-theme");
    if (th) w.document.documentElement.setAttribute("data-theme", th);
    w.document.title = "Matcha";
    w.document.body.className = "pip";
    document.dispatchEvent(new CustomEvent("matcha:pip", { detail: w })); // copo volta para o 2D; o timer passa a contar nela
    w.document.body.appendChild(mini);
    pipBtn.textContent = "Fechar janelinha";
    w.addEventListener("pagehide", function () {
      casa.insertBefore(mini, depois); pipWin = null; pipBtn.textContent = "Abrir janelinha flutuante";
      document.dispatchEvent(new CustomEvent("matcha:pip", { detail: false }));
    });
  }).catch(function () {
    setStatus("Aqui dentro a janelinha não abre. Baixe o arquivo e abra no Chrome ou Edge.");
  });
});
