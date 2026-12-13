/* Tarefas com estimativa de ciclos (🍵) e a meta do ciclo ("Neste ciclo eu vou...").

   - A tarefa escolhida ("agora") aparece no campo "Neste ciclo eu vou" e muda a área
     (Estudo/Trabalho) para a dela.
   - Cada foco concluído enche um 🍵 da tarefa escolhida.
   - "Concluí a meta" (ou marcar a tarefa) conclui a tarefa: fada, conta na vitrine e
     vai para "Metas concluídas hoje" no histórico. Depois a próxima tarefa é escolhida.
   - Escrever outra coisa no campo solta a tarefa: vira uma meta livre, como antes.

   matcha:tarefas        [{ id, t, est, feitos, ok, reg, a }]
                          est = ciclos estimados; feitos = focos concluídos nela;
                          ok = concluída; reg = já foi para o histórico; a = "est" | "trab"
   matcha:tarefa-agora   id da tarefa escolhida ("" = nenhuma)                        */

import { $, setStatus, burstAt, fairyFly } from "./efeitos.js";
import { ler, gravar, lerJSON, gravarJSON } from "./storage.js";
import { somarMeta, FADA } from "./vitrine.js";
import { addGoal, area, setArea } from "./historico.js";

const lista = lerJSON("tarefas", []);
let agora = ler("tarefa-agora") || "";
const intent = $("intent");

function salvar() { gravarJSON("tarefas", lista); gravar("tarefa-agora", agora); }
function achar(id) { return lista.find(function (x) { return x.id === id; }) || null; }
function ativa() { const x = achar(agora); return x && !x.ok ? x : null; }

/* ---------- Campo "Neste ciclo eu vou" ---------- */
function mostrarNoCampo() {
  const x = ativa();
  if (x) { intent.value = x.t; gravar("intencao", x.t); }
}
intent.value = ler("intencao") || "";
intent.addEventListener("input", function () {
  gravar("intencao", intent.value);
  const x = ativa();
  if (x && intent.value !== x.t) { agora = ""; salvar(); render(); }
});

function escolher(id) {
  const x = achar(id); if (!x || x.ok) return;
  agora = id; salvar();
  if (x.a && x.a !== area) setArea(x.a);
  mostrarNoCampo(); render();
}
function proxima() {
  const x = lista.find(function (y) { return !y.ok; });
  agora = x ? x.id : ""; salvar();
  if (x) { if (x.a && x.a !== area) setArea(x.a); mostrarNoCampo(); }
  else { intent.value = ""; gravar("intencao", ""); }
}

/* ---------- Concluir ---------- */
/** Comemora uma meta: vitrine, histórico, fada e brilhos. */
function comemorar(texto, el, a) {
  somarMeta();
  addGoal(texto, a);
  setStatus((texto ? "Meta concluída: " + texto + "." : "Meta concluída!") + " A fada passou para comemorar.");
  fairyFly(FADA);
  if (el) burstAt(el, 30, true);
}
function concluirTarefa(x, el) {
  x.ok = true;
  if (!x.reg) { x.reg = true; comemorar(x.t, el, x.a); }
  if (x.id === agora) proxima();
  salvar(); render();
}

$("goaldone").addEventListener("click", function () {
  const x = ativa();
  if (x) { concluirTarefa(x, this); return; }
  comemorar(intent.value.trim(), this);
  intent.value = ""; gravar("intencao", "");
});

/* Cada foco concluído enche um 🍵 da tarefa escolhida. */
document.addEventListener("matcha:foco-concluido", function () {
  const x = ativa(); if (!x) return;
  x.feitos++; salvar(); render();
});

/* ---------- Lista ---------- */
const ul = $("tasks"), resumo = $("tasks-sum");

/* Copinhos: cheio (verde) = foco feito; vazio = estimado; dourado = além da estimativa. */
const COPO = '<path d="M2.5 5.5h11l-1.3 7a2 2 0 0 1-2 1.6H5.8a2 2 0 0 1-2-1.6Z"/><path class="rim" d="M1.8 5.5h12.4"/>';
function xicaras(x) {
  const n = Math.max(x.est, x.feitos); let h = "";
  for (let i = 0; i < n; i++) {
    const cls = i < x.feitos ? (i < x.est ? "on" : "extra") : "";
    h += '<svg class="' + cls + '" viewBox="0 0 16 16">' + COPO + "</svg>";
  }
  return h;
}

function render() {
  ul.innerHTML = "";
  lista.forEach(function (x) {
    const li = document.createElement("li");
    li.className = "task" + (x.id === agora && !x.ok ? " now" : "") + (x.ok ? " ok" : "");

    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.className = "check"; cb.checked = !!x.ok;
    cb.setAttribute("aria-label", "Concluir " + x.t);
    cb.addEventListener("change", function () {
      if (cb.checked) concluirTarefa(x, cb);
      else { x.ok = false; salvar(); render(); } // reabre (não tira do histórico)
    });

    const nome = document.createElement("button");
    nome.type = "button"; nome.className = "task-name"; nome.disabled = !!x.ok;
    nome.innerHTML = '<span class="task-t"></span><span class="cups" aria-hidden="true">' + xicaras(x) + "</span>";
    nome.querySelector(".task-t").textContent = x.t;
    nome.setAttribute("aria-label", x.t + ", " + x.feitos + " de " + x.est + " ciclos" + (x.id === agora && !x.ok ? ", escolhida agora" : ". Tocar para escolher"));
    nome.addEventListener("click", function () { escolher(x.id); });

    const tag = document.createElement("span");
    tag.className = "tag " + (x.a === "trab" ? "trab" : "est");
    tag.textContent = x.a === "trab" ? "Trabalho" : "Estudo";

    const del = document.createElement("button");
    del.type = "button"; del.className = "task-del"; del.textContent = "×";
    del.setAttribute("aria-label", "Apagar " + x.t);
    del.addEventListener("click", function () {
      lista.splice(lista.indexOf(x), 1);
      if (x.id === agora) proxima();
      salvar(); render();
    });

    li.appendChild(cb); li.appendChild(nome); li.appendChild(tag); li.appendChild(del);
    ul.appendChild(li);
  });

  const abertas = lista.filter(function (x) { return !x.ok; });
  const faltam = abertas.reduce(function (s, x) { return s + Math.max(0, x.est - x.feitos); }, 0);
  resumo.textContent = !lista.length ? "Divida o dia em tarefas pequenas e estime quantos copos (ciclos) cada uma leva."
    : !abertas.length ? "Tudo concluído. Que dia!"
    : faltam ? "Faltam " + faltam + (faltam === 1 ? " copo" : " copos") + " nas tarefas abertas. Toque numa tarefa para focar nela."
    : "As estimativas acabaram, mas ainda há tarefas abertas.";
  $("tasks-clear").hidden = !lista.some(function (x) { return x.ok; });
}

$("taskform").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const t = $("task-in").value.trim(); if (!t) return;
  const x = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: t, est: +$("task-est").value || 1, feitos: 0, ok: false, reg: false, a: area };
  lista.push(x);
  $("task-in").value = "";
  if (!ativa() && !intent.value.trim()) escolher(x.id); // não apaga uma meta livre já escrita
  salvar(); render();
});

$("tasks-clear").addEventListener("click", function () {
  for (let i = lista.length - 1; i >= 0; i--) if (lista[i].ok) lista.splice(i, 1);
  salvar(); render();
});

render();
