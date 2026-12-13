/* Caderno de foco: área do ciclo (Estudo/Trabalho), registro de ciclos e metas,
   estatísticas, gráfico dos últimos 7 dias e backup por copiar/colar.
   Formato de "historico": { "AAAA-MM-DD": { c, m, t:{c,m}, g:[{t, a}] } } */

import { $, setStatus } from "./efeitos.js";
import { ler, gravar, lerJSON, gravarJSON, dataLocal } from "./storage.js";
import { recompensas } from "./vitrine.js";

const hist = lerJSON("historico", {});
function fmtMin(m) { if (m < 60) return m + " min"; const h = Math.floor(m / 60), x = m % 60; return h + " h" + (x ? " " + x : ""); }
function saveHist() { gravarJSON("historico", hist); }

/* ---------- Área deste ciclo ---------- */
export let area = ler("area") || "est";
/* Muda a área. A cor de destaque do app segue a área (html[data-area]) e o café 3D
   troca os livros pelo notebook (evento matcha:area). */
export function setArea(x) {
  const mudou = x !== area;
  area = x; gravar("area", x);
  ["ar-est", "ar-trab"].forEach(function (id) { $(id).setAttribute("aria-pressed", $(id).dataset.area === x ? "true" : "false"); });
  document.documentElement.dataset.area = x;
  if (mudou) {
    const sel = document.querySelector(".area");
    sel.classList.remove("trocou"); void sel.offsetWidth; sel.classList.add("trocou");
    document.dispatchEvent(new CustomEvent("matcha:area", { detail: x }));
  }
}
document.querySelectorAll(".area .small").forEach(function (b) {
  b.addEventListener("click", function () {
    if (b.dataset.area === area) return;
    setArea(b.dataset.area);
    setStatus(area === "trab" ? "Modo Trabalho: o foco de agora e os próximos contam como trabalho." : "Modo Estudo: o foco de agora e os próximos contam como estudo.");
  });
});
setArea(area);

/* ---------- Registro ---------- */
function day() { const k = dataLocal(); return hist[k] || (hist[k] = { c: 0, m: 0 }); }
export function record(min) {
  const h = day(); h.c++; h.m += min;
  if (area === "trab") { h.t = h.t || { c: 0, m: 0 }; h.t.c++; h.t.m += min; }
  saveHist(); renderHist();
}
/** Meta concluída. a = área da meta (padrão: a área atual). */
export function addGoal(t, a) {
  const h = day(); h.g = h.g || []; h.g.push({ t: t || "Meta sem descrição", a: a || area });
  saveHist(); renderHist();
}

/* ---------- Tela ---------- */
function split(h) { const t = (h && h.t) || { c: 0, m: 0 }; return { tm: t.m, tc: t.c, em: (h ? h.m : 0) - t.m, ec: (h ? h.c : 0) - t.c }; }
function plural(n, a, b) { return n + " " + (n === 1 ? a : b); }
function renderHist() {
  const now = new Date(), h = hist[dataLocal(now)], sp = split(h);
  $("h-est").textContent = fmtMin(sp.em); $("h-est-c").textContent = plural(sp.ec, "ciclo", "ciclos");
  $("h-trab").textContent = fmtMin(sp.tm); $("h-trab-c").textContent = plural(sp.tc, "ciclo", "ciclos");
  let streak = 0; const d = new Date(now); if (!(h && h.c)) d.setDate(d.getDate() - 1);
  while (hist[dataLocal(d)] && hist[dataLocal(d)].c) { streak++; d.setDate(d.getDate() - 1); }
  $("h-streak").textContent = streak;
  let te = 0, tt = 0;
  Object.keys(hist).forEach(function (k) { const x = split(hist[k]); te += x.em; tt += x.tm; });
  const hh = function (m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " h"; };
  $("h-total").textContent = hh(te + tt); $("h-total-s").textContent = "estudo " + hh(te) + " · trabalho " + hh(tt);
  const days = [], ini = ["D", "S", "T", "Q", "Q", "S", "S"]; let mx = 50, we = 0, wt = 0;
  for (let i = 6; i >= 0; i--) {
    const x = new Date(now); x.setDate(x.getDate() - i);
    const q = split(hist[dataLocal(x)]); we += q.em; wt += q.tm;
    days.push({ l: ini[x.getDay()], e: q.em, t: q.tm, now: i === 0 });
    if (q.em + q.tm > mx) mx = q.em + q.tm;
  }
  $("h-bars").innerHTML = days.map(function (o) {
    const v = o.e + o.t;
    return '<div class="bar' + (o.now ? " now" : "") + '" title="Estudo ' + o.e + " min · Trabalho " + o.t + ' min"><span>' + (v ? v : "") + '</span><div class="stack" style="height:' + Math.round(v / mx * 88) + '%"><i class="t" style="flex:' + o.t + '"></i><i class="e" style="flex:' + o.e + '"></i></div><span>' + o.l + "</span></div>";
  }).join("");
  $("h-week").textContent = "Nos últimos 7 dias: estudo " + fmtMin(we) + " · trabalho " + fmtMin(wt) + ".";
  const ul = $("h-goals"); ul.innerHTML = "";
  const gs = (h && h.g) || [];
  if (!gs.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhuma ainda. Quando terminar uma meta, toque em Concluí a meta."; li.style.color = "var(--muted)"; ul.appendChild(li);
  }
  gs.forEach(function (g) {
    const li = document.createElement("li"), tg = document.createElement("span"), tx = document.createElement("span");
    tg.className = "tag " + g.a; tg.textContent = g.a === "trab" ? "Trabalho" : "Estudo"; tx.textContent = g.t;
    li.appendChild(tg); li.appendChild(tx); ul.appendChild(li);
  });
}

/* ---------- Backup ---------- */
$("bk-copy").addEventListener("click", function () {
  const txt = JSON.stringify({ historico: hist, recompensas: recompensas }); $("bk-text").value = txt;
  const ok = function () { $("bk-msg").textContent = "Backup copiado. Cole nas suas notas."; },
    fb = function () { $("bk-text").select(); $("bk-msg").textContent = "Selecionei o texto acima. Copie e guarde nas suas notas."; };
  try { navigator.clipboard.writeText(txt).then(ok, fb); } catch (e) { fb(); }
});
$("bk-load").addEventListener("click", function () {
  try {
    const o = JSON.parse($("bk-text").value); if (!o || typeof o.historico !== "object") throw 0;
    Object.keys(o.historico).forEach(function (k) {
      const b = o.historico[k];
      if (!hist[k] || (b.c || 0) + ((b.g || []).length) > (hist[k].c || 0) + ((hist[k].g || []).length)) hist[k] = b;
    });
    saveHist(); renderHist(); $("bk-msg").textContent = "Histórico restaurado.";
  } catch (e) { $("bk-msg").textContent = "Esse texto não parece um backup. Cole o texto completo que você copiou."; }
});

renderHist();
