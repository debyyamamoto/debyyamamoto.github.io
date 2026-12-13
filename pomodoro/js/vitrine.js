/* Vitrine do café: cada ciclo de foco concluído adiciona um item do dia.
   Recompensas editáveis ao chegar em 1, 2 e 4 itens. */

import { $, burstAt } from "./efeitos.js";
import { ler, gravar, lerJSON, gravarJSON, dataLocal } from "./storage.js";

const td = new Date(), HOJE = dataLocal(td);
let leaves = parseInt(ler("vitrine:" + HOJE), 10) || 0;
export let metas = parseInt(ler("metas:" + HOJE), 10) || 0;

const TIERS = [1, 2, 4];
const rxSalvas = lerJSON("recompensas", null);
export const recompensas = (rxSalvas && rxSalvas.length === 3) ? rxSalvas
  : ["Um chá ou lanche gostoso", "10 min de celular sem culpa", "Um episódio da minha série"];

const K = ' stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"';
function st(x, y, z, c) { return '<path d="M' + x + " " + (y - z) + "Q" + x + " " + y + " " + (x + z) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + z) + "Q" + x + " " + y + " " + (x - z) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - z) + 'Z" fill="var(--' + (c || "gold") + ')"/>'; }
export const ITEMS = [
  { n: "Matcha", m: "Um gole de calma. Você está indo bem.", g: '<ellipse cx="20" cy="31" rx="13" ry="3" fill="var(--cup-shadow)"/><path d="M7 17h26c0 9-5 13-13 13S7 26 7 17z" fill="var(--cup)"' + K + '/><ellipse cx="20" cy="17" rx="13" ry="3.5" fill="var(--matcha)"' + K + '/><path d="M17 16.5c1.5-1.5 4.5-1.5 6 0" stroke="var(--foam)" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M16 11c0-2 2-2 2-4M22 11c0-2 2-2 2-4" stroke="var(--muted)" stroke-width="1.3" fill="none" stroke-linecap="round"/>' },
  { n: "Bubble tea", m: "Cada bolinha é um pedacinho de esforço que já valeu.", g: '<path d="M22 12l4-9" stroke="var(--rose)" stroke-width="2.6" stroke-linecap="round"/><path d="M12 15h16l-2 20a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z" fill="var(--tea)"' + K + '/><path d="M11 15a9 6 0 0 1 18 0z" fill="var(--cup)"' + K + '/><circle cx="16.5" cy="32" r="1.9" fill="var(--pearl)"/><circle cx="20.5" cy="33" r="1.9" fill="var(--pearl)"/><circle cx="24" cy="31" r="1.9" fill="var(--pearl)"/><circle cx="18.5" cy="28.5" r="1.9" fill="var(--pearl)"/><circle cx="22.5" cy="28" r="1.9" fill="var(--pearl)"/>' },
  { n: "Cinnamon roll", m: "Descansar também faz parte do processo.", g: '<circle cx="20" cy="21" r="13" fill="var(--cinn)"' + K + '/><path d="M20 21c0-2 3-2 3 0 0 4-6 4-6 0 0-6 9-6 9 0 0 8-12 8-12 0 0-10 15-10 15 0" fill="none" stroke="var(--wood)" stroke-width="1.7" stroke-linecap="round"/><path d="M10 14c3 2 5-1 8 1s5-1 8 0 4 2 4 2" stroke="var(--cup)" stroke-width="2.2" fill="none" stroke-linecap="round"/>' },
  { n: "Fada", m: "A fada diz: você fez o suficiente por hoje.", g: '<ellipse cx="13" cy="19" rx="5.5" ry="9" transform="rotate(-28 13 19)" fill="var(--lilac-soft)" stroke="var(--lilac)" stroke-width="1.4"/><ellipse cx="27" cy="19" rx="5.5" ry="9" transform="rotate(28 27 19)" fill="var(--lilac-soft)" stroke="var(--lilac)" stroke-width="1.4"/><path d="M20 17l-7 17h14z" fill="var(--rose)"' + K + '/><circle cx="20" cy="12.5" r="4.5" fill="var(--cup)"' + K + '/><path d="M15.5 12a4.5 4.5 0 0 1 9 0c-2-1.5-6-1.5-9 0z" fill="var(--wood)"/><path d="M26 23l6-9" stroke="var(--ink)" stroke-width="1.4" stroke-linecap="round"/>' + st(32, 12, 4) },
  { n: "Livro de feitiços", m: "Todo feitiço começa com uma página. Uma de cada vez.", g: '<rect x="9" y="6" width="22" height="28" rx="2" fill="var(--lilac)"' + K + '/><path d="M10 30h20v4H10z" fill="var(--cup)"' + K + '/><path d="M14 6v24" stroke="var(--ink)" stroke-width="1.3"/>' + st(22.5, 18, 6) + st(27, 10, 2, "cup") },
  { n: "Bule de chá", m: "Ainda tem chá no bule, e tempo para aprender.", g: '<path d="M10 23c-4-1-6-6-7-8 3 1 6 3 8 5" fill="var(--matcha)"' + K + '/><path d="M29 19c6 0 6 10 0 10" fill="none" stroke="var(--ink)" stroke-width="2.2"/><ellipse cx="20" cy="25" rx="11" ry="9" fill="var(--matcha)"' + K + '/><path d="M13 17a7 3.5 0 0 1 14 0z" fill="var(--cup)"' + K + '/><circle cx="20" cy="12.5" r="2.2" fill="var(--gold)"' + K + '/><path d="M14 25h12" stroke="var(--foam)" stroke-width="1.6" stroke-linecap="round"/>' },
  { n: "Vela mágica", m: "Mesmo uma luz pequena ilumina o caminho.", g: '<ellipse cx="20" cy="35" rx="10" ry="2.6" fill="var(--gold)"' + K + '/><rect x="15" y="17" width="10" height="18" rx="1.5" fill="var(--cup)"' + K + '/><path d="M15.5 21c2 2 3 0 4 2s3 0 5-1" stroke="var(--lilac)" stroke-width="1.3" fill="none"/><path d="M20 4c3 4 4 7 0 11-4-4-3-7 0-11z" fill="var(--gold)"' + K + "/>" + st(30, 10, 3, "lilac") },
  { n: "Biscoito de lua", m: "A lua lembra: dormir bem também é estudar.", g: '<path d="M26 5a15 15 0 1 0 9 23A11.5 11.5 0 0 1 26 5z" fill="var(--cinn)"' + K + '/><circle cx="12" cy="18" r="1.8" fill="var(--wood)"/><circle cx="16" cy="28" r="1.8" fill="var(--wood)"/><circle cx="11" cy="25" r="1.4" fill="var(--wood)"/><circle cx="19" cy="21" r="1.4" fill="var(--wood)"/>' + st(32, 10, 3.5) }
];
export const FADA = ITEMS[3].g;

const doy = Math.floor((td - new Date(td.getFullYear(), 0, 0)) / 864e5);
function itemFor(i) { return ITEMS[(doy * 3 + i) % ITEMS.length]; }

export function renderLeaves(pop) {
  const n = Math.max(4, leaves + 1); let h = "";
  for (let i = 0; i < n; i++) {
    if (i < leaves) {
      const it = itemFor(i);
      h += '<button class="itb" type="button" data-k="' + ITEMS.indexOf(it) + '" aria-label="' + it.n + '"><svg class="it' + (pop && i === leaves - 1 ? " pop" : "") + '" viewBox="0 0 40 40" aria-hidden="true">' + it.g + "</svg></button>";
    } else h += '<span class="slot" aria-hidden="true"></span>';
  }
  $("leaves").innerHTML = h;
  $("count").textContent = leaves === 0 ? "A vitrine está esperando o primeiro ciclo de hoje."
    : leaves + (leaves === 1 ? " item conquistado hoje" : " itens conquistados hoje") + (metas ? " · " + metas + (metas === 1 ? " meta concluída" : " metas concluídas") : "");
  TIERS.forEach(function (t, i) { $("t" + i).classList.toggle("got", leaves >= t); });
}

TIERS.forEach(function (t, i) {
  const inp = $("rw" + i); inp.value = recompensas[i];
  inp.addEventListener("input", function () { recompensas[i] = inp.value; gravarJSON("recompensas", recompensas); });
});

/** Ciclo de foco concluído: novo item na vitrine. Retorna a mensagem para o status. */
export function earn() {
  leaves++; gravar("vitrine:" + HOJE, String(leaves));
  renderLeaves(true);
  const bs = document.querySelectorAll("#leaves .itb"), last = bs[bs.length - 1];
  if (last) burstAt(last, 40);
  const k = TIERS.indexOf(leaves), it = itemFor(leaves - 1);
  return "Novo na vitrine: " + it.n + "!" + (k >= 0 && recompensas[k] ? " Você ganhou: " + recompensas[k] + "." : " Bora alongar.");
}

/** Meta concluída: soma no contador do dia. */
export function somarMeta() {
  metas++; gravar("metas:" + HOJE, String(metas));
  renderLeaves();
}

/* Tocar num item mostra a mensagem dele. */
$("leaves").addEventListener("click", function (e) {
  const b = e.target.closest(".itb"); if (!b) return;
  $("shelfmsg").textContent = ITEMS[+b.dataset.k].m;
  burstAt(b, 14);
});

/* Enfeites do peitoril da janela. */
$("sill1").innerHTML = ITEMS[0].g; $("sill2").innerHTML = ITEMS[6].g;

renderLeaves();
