/* Minha rua: monta as lojas (lojas.js), pinta o céu conforme a hora e preenche as vitrines. */
import { LOJAS, nomeDaDona } from "./lojas.js";

/* mesmos horários do ceu.js do pomodoro: manhã 5h–10h, tarde até 16h30, fim de tarde até 19h30 */
function periodo(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 10) return "manha";
  if (h >= 10 && h < 16.5) return "tarde";
  if (h >= 16.5 && h < 19.5) return "entardecer";
  return "noite";
}
const SAUDACAO = { manha: "bom dia", tarde: "boa tarde", entardecer: "boa tarde", noite: "boa noite" };

const $ = (s) => document.querySelector(s);
let nome = "";

function pintarCeu() {
  const p = periodo();
  document.documentElement.dataset.periodo = p;
  $("#saudacao").textContent = nome ? `${SAUDACAO[p]}, ${nome}` : SAUDACAO[p];
}

function montarLojas() {
  const lista = $("#lojas");
  const modelo = $("#modelo-loja");
  for (const loja of LOJAS) {
    const li = modelo.content.firstElementChild.cloneNode(true);
    li.dataset.loja = loja.id;
    for (const [k, v] of Object.entries(loja.cores)) li.style.setProperty(`--${k}`, v);
    const a = li.querySelector("a");
    a.href = loja.href;
    a.setAttribute("aria-labelledby", `nome-${loja.id}`);
    a.setAttribute("aria-describedby", `desc-${loja.id} res-${loja.id}`);
    li.querySelector(".placa").textContent = loja.placa;
    const icone = li.querySelector(".vitrine svg");
    icone.setAttribute("viewBox", loja.caixa || "0 0 24 24");
    icone.innerHTML = loja.icone;
    const h2 = li.querySelector("h2");
    h2.id = `nome-${loja.id}`;
    h2.firstChild.textContent = `${loja.nome} `;
    h2.querySelector("em").textContent = loja.destaque;
    const desc = li.querySelector(".desc");
    desc.id = `desc-${loja.id}`;
    desc.textContent = loja.descricao;
    li.querySelector(".resumo").id = `res-${loja.id}`;
    lista.append(li);
  }
}

async function preencherVitrines() {
  await Promise.all(LOJAS.map(async (loja) => {
    const ul = document.getElementById(`res-${loja.id}`);
    let linhas = [];
    try { linhas = await loja.resumo(); } catch { linhas = []; }
    ul.replaceChildren(...linhas.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
    ul.hidden = linhas.length === 0;
  }));
}

async function atualizar() {
  try { nome = await nomeDaDona(); } catch { nome = ""; }
  pintarCeu();
  await preencherVitrines();
}

/* no celular as lojas ficam lado a lado com rolagem: a dica some depois da primeira rolagem */
function dicaDeRolagem() {
  const lista = $("#lojas");
  const dica = $("#dica");
  const conferir = () => { dica.hidden = lista.scrollWidth <= lista.clientWidth + 4 || lista.scrollLeft > 24; };
  lista.addEventListener("scroll", conferir, { passive: true });
  addEventListener("resize", conferir);
  conferir();
}

montarLojas();
pintarCeu();
dicaDeRolagem();
atualizar();
setInterval(pintarCeu, 60_000);
// ao voltar de um app (botão voltar ou troca de aba), os resumos podem ter mudado
addEventListener("pageshow", (e) => { if (e.persisted) atualizar(); });

// app instalável (Tela de Início do iPhone) e offline: sw.js
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizar(); });
