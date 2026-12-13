/* Céu conforme a hora do dia (hora local do aparelho). Os mesmos períodos e cores do
   Matcha Pomodoro, para as duas casas da rua terem o mesmo céu.
   ?periodo=manha|tarde|entardecer|noite na URL força um período (para testar). */

export const CEUS = {
  manha:      { nome: "manhã",        topo: "#9fc3e8", base: "#f7dcc0", astro: "sol", solY: 0.62, sol: "#ffe08a" },
  tarde:      { nome: "tarde",        topo: "#79aee0", base: "#d3e6f2", astro: "sol", solY: 0.28, sol: "#fff1b0" },
  entardecer: { nome: "fim de tarde", topo: "#6d6aa8", base: "#f2a37a", astro: "sol", solY: 0.72, sol: "#f7b267" },
  noite:      { nome: "noite",        topo: "#1a1533", base: "#3a2d55", astro: "lua", estrelas: true },
};

const forcado = new URLSearchParams(location.search).get("periodo");

/** "manha" (5h–10h), "tarde" (10h–16h30), "entardecer" (16h30–19h30) ou "noite". */
export function periodo(d = new Date()) {
  if (forcado && CEUS[forcado]) return forcado;
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 10) return "manha";
  if (h >= 10 && h < 16.5) return "tarde";
  if (h >= 16.5 && h < 19.5) return "entardecer";
  return "noite";
}

/** Chama fn(novoPeriodo) quando o período muda (confere uma vez por minuto). */
export function aoMudarPeriodo(fn) {
  let atual = periodo();
  setInterval(function () { const p = periodo(); if (p !== atual) { atual = p; fn(p); } }, 60000);
  return atual;
}
