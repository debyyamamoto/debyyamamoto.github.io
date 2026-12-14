/* As lojas da rua: um app por loja. Para pôr um app novo na rua, acrescente um objeto aqui.
   - cores: toldo (duas listras), parede, porta, moldura e ícone da vitrine
   - icone: SVG desenhado na vitrine (traço em currentColor); caixa = viewBox dele (padrão 0 0 24 24)
   - resumo(): linhas curtas para a vitrine, lidas deste aparelho (ou [] se o app nunca foi usado aqui) */
import { dataLocal, lerJSON, lerTabelas, minutos, plural, segundaDaSemana } from "./dados.js";

export const LOJAS = [
  {
    id: "pomodoro",
    nome: "Matcha",
    destaque: "Pomodoro",
    placa: "matcha · pães · flores",
    href: "../pomodoro/",
    descricao: "Foco em ciclos, com um copo de matcha que enche enquanto você trabalha.",
    cores: { toldo1: "#2f5d1e", toldo2: "#f3efd8", parede: "#f3efd8", porta: "#2f5d1e", moldura: "#1f3d1c", icone: "#2f5d1e", placa: "#1f3d1c" },
    caixa: "0 0 32 32",
    icone: '<path d="M8 7h16l-2 20q-.2 1.5-1.7 1.5h-8.6q-1.5 0-1.7-1.5z"/><path d="M9.2 17h13.6"/><path d="M17.5 7 20 1.5"/><rect x="11" y="10" width="4.5" height="4.5" rx="1.2"/><rect x="16.5" y="11" width="4" height="4" rx="1.2"/>',
    resumo() {
      // o pomodoro migrou "historico" para "matcha:historico"; lê a antiga se a nova não existir
      const hist = lerJSON("matcha:historico", "historico");
      if (!hist || typeof hist !== "object") return [];
      const ciclos = (iso) => Number(hist[iso]?.c) || 0;
      const hoje = hist[dataLocal()];
      const linhas = [hoje && hoje.c > 0 ? `hoje: ${plural(hoje.c, "ciclo", "ciclos")} · ${minutos(Number(hoje.m) || 0)}` : "hoje: nenhum ciclo ainda"];
      // dias seguidos: conta para trás a partir de hoje (ou de ontem, se hoje ainda não teve ciclo)
      const d = new Date();
      if (!ciclos(dataLocal(d))) d.setDate(d.getDate() - 1);
      let seguidos = 0;
      while (ciclos(dataLocal(d)) > 0) { seguidos++; d.setDate(d.getDate() - 1); }
      if (seguidos > 1) linhas.push(`${seguidos} dias seguidos`);
      return linhas;
    },
  },
  {
    id: "livraria",
    nome: "Matcha",
    destaque: "Livraria",
    placa: "livraria",
    href: "../livraria/",
    descricao: "Livros, filmes e séries: o que estou lendo, a meta do ano e as memórias.",
    cores: { toldo1: "#2f5f63", toldo2: "#f3efd8", parede: "#2f5f63", porta: "#9a6a42", moldura: "#f3efd8", icone: "#1f4447", placa: "#1f4447" },
    icone: '<path d="M4.5 4.5h3.5v15H4.5zM9.5 7h3.5v12.5H9.5zM14.4 6.2l3.2-.9 3.4 13.3-3.2.9zM3 19.5h18"/>',
    resumo() {
      const db = lerJSON("livraria.v1");
      if (!db || !Array.isArray(db.livros)) return [];
      const ano = String(new Date().getFullYear());
      const lendo = db.livros.filter((l) => l.status === "lendo");
      const lidos = db.livros.filter((l) => l.status === "lido" && String(l.data || "").startsWith(ano));
      const linhas = [];
      if (lendo.length) linhas.push(`lendo: ${lendo[0].titulo}${lendo.length > 1 ? ` e mais ${lendo.length - 1}` : ""}`);
      linhas.push(`${plural(lidos.length, "livro lido", "livros lidos")} em ${ano}`);
      return linhas;
    },
  },
  {
    id: "diario",
    nome: "Diário",
    destaque: "do estágio",
    placa: "papelaria",
    href: "../diario/",
    descricao: "A Sexta do Registro: a semana do estágio vira um portfólio de conquistas.",
    cores: { toldo1: "#8f6fc0", toldo2: "#f3efd8", parede: "#ece3f7", porta: "#5c3f8f", moldura: "#5c3f8f", icone: "#5c3f8f", placa: "#5c3f8f" },
    icone: '<path d="M7 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H7z"/><path d="M7 3.5v17M4.5 7.5H7M4.5 12H7M4.5 16.5H7"/><path d="M13.2 8.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
    async resumo() {
      const dados = await lerTabelas("diario", ["weeklyEntries"]);
      if (!dados) return [];
      const semanas = dados.weeklyEntries;
      const estaSemana = semanas.some((s) => s.weekStart === segundaDaSemana());
      const conquistas = semanas
        .flatMap((s) => Object.values(s.answers || {}))
        .filter(Array.isArray)
        .flat()
        .filter((item) => item && item.isAchievement).length;
      const dia = new Date().getDay();
      const linhas = [
        estaSemana ? "semana registrada ✓" : dia === 5 ? "hoje é a Sexta do Registro!" : "semana ainda sem registro",
      ];
      if (semanas.length) linhas.push(`${plural(semanas.length, "semana", "semanas")} · ${plural(conquistas, "conquista", "conquistas")}`);
      return linhas;
    },
  },
];

/** O nome salvo no Diário (para a saudação), ou "". */
export async function nomeDaDona() {
  const dados = await lerTabelas("diario", ["settings"]);
  const nome = dados?.settings.find((s) => s.key === "name")?.value;
  return typeof nome === "string" ? nome.trim().split(/\s+/)[0] || "" : "";
}
