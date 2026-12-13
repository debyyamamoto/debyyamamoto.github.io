/* Telas: a principal (copo + tempo, centrada) e as folhas que abrem pelo dock.
   Uma <dialog> só, com uma seção por assunto (data-aba). No celular a folha sobe de
   baixo; no computador entra pelo lado. Esc, o × ou um toque fora fecham. */

import { $, RM } from "./efeitos.js";

const folha = $("folha"), titulo = $("folha-titulo"), corpo = $("folha-corpo");
const abas = [].slice.call(document.querySelectorAll(".aba"));
const botoes = [].slice.call(document.querySelectorAll(".dk"));
let fechando = 0;

/** Abre a folha numa aba: "tarefas", "vitrine", "caderno", "anotar", "sons", "alongar", "ajustes". */
export function abrir(nome) {
  clearTimeout(fechando); folha.classList.remove("saindo");
  abas.forEach(function (a) {
    const on = a.dataset.aba === nome;
    a.hidden = !on;
    if (on) titulo.textContent = a.dataset.titulo;
  });
  botoes.forEach(function (b) { b.setAttribute("aria-expanded", b.dataset.aba === nome ? "true" : "false"); });
  if (!folha.open) {
    if (folha.showModal) folha.showModal(); else folha.setAttribute("open", "");
  }
  corpo.scrollTop = 0;
  dispatchEvent(new Event("resize")); // a janela 2D (aba Sons) mede o canvas agora que aparece
}

export function fechar() {
  if (!folha.open) return;
  const fim = function () {
    folha.classList.remove("saindo");
    if (folha.close) folha.close(); else folha.removeAttribute("open");
    botoes.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  };
  if (RM) { fim(); return; }
  folha.classList.add("saindo");
  fechando = setTimeout(fim, 210);
}

botoes.concat([$("ver-alongar")]).forEach(function (b) {
  b.addEventListener("click", function () { abrir(b.dataset.aba); });
});
$("folha-fechar").addEventListener("click", fechar);
folha.addEventListener("cancel", function (e) { e.preventDefault(); fechar(); }); // Esc, com a animação de saída
folha.addEventListener("click", function (e) { if (e.target === folha) fechar(); }); // toque no fundo escuro

/* Fim de um foco: o botão "Alongar na pausa" pulsa por alguns segundos. */
document.addEventListener("matcha:foco-concluido", function () {
  const c = $("ver-alongar");
  c.classList.remove("brilha"); void c.offsetWidth; c.classList.add("brilha");
  setTimeout(function () { c.classList.remove("brilha"); }, 6000);
});
