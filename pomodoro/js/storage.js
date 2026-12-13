/* Armazenamento local do Matcha Pomodoro.
   - Todas as chaves novas têm o prefixo "matcha:" (o portfólio usa o mesmo endereço).
   - Uma única função de data local: dataLocal() → "AAAA-MM-DD".
   - migrar() copia as chaves antigas (sem prefixo) para as novas, confere a cópia
     e só então marca a migração como feita. As chaves antigas NÃO são apagadas.
   - Enquanto a migração não estiver completa, ler() cai para a chave antiga,
     então nenhum dado some mesmo se a cópia falhar no meio. */

const P = "matcha:";
const FLAG = P + "migracao-v1";

function pad(n) { return (n < 10 ? "0" : "") + n; }

/** Data local (não UTC) no formato AAAA-MM-DD. */
export function dataLocal(d = new Date()) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

/* Nome novo → nome antigo. Chaves com data usam "nome:AAAA-MM-DD". */
const SIMPLES = ["historico", "tempos", "recompensas", "intencao", "distracoes",
  "area", "bebida", "som", "ios-on", "ios-name"];
/* "musica" guarda o áudio inteiro como data URL. Copiar dobraria o espaço usado e
   poderia estourar o limite do localStorage; ela fica na chave antiga até ir
   para o IndexedDB (ver dívidas técnicas no CLAUDE.md). */

function antigaComData(nome, data) {
  const [a, m, d] = data.split("-").map(Number);
  if (nome === "vitrine") return "folhas-" + a + "-" + m + "-" + d;
  if (nome === "metas") return "metas-folhas-" + a + "-" + m + "-" + d;
  if (nome === "semana") return "wk-" + data;
  return null;
}

function chaveAntiga(chave) {
  const i = chave.indexOf(":");
  if (i < 0) return SIMPLES.includes(chave) ? chave : null;
  return antigaComData(chave.slice(0, i), chave.slice(i + 1));
}

function migrado() {
  try { return !!localStorage.getItem(FLAG); } catch (e) { return false; }
}

/** Lê um texto. Retorna null se não existir. */
export function ler(chave) {
  try {
    const v = localStorage.getItem(P + chave);
    if (v !== null || migrado()) return v;
    const antiga = chaveAntiga(chave);
    return antiga ? localStorage.getItem(antiga) : null;
  } catch (e) { return null; }
}

/** Grava um texto. Retorna false se não conseguiu (ex.: armazenamento cheio). */
export function gravar(chave, valor) {
  try { localStorage.setItem(P + chave, String(valor)); return true; } catch (e) { return false; }
}

export function lerJSON(chave, padrao) {
  const v = ler(chave);
  if (v === null) return padrao;
  try { const o = JSON.parse(v); return o === null ? padrao : o; } catch (e) { return padrao; }
}

export function gravarJSON(chave, valor) { return gravar(chave, JSON.stringify(valor)); }

/* Converte uma chave antiga no nome novo (sem prefixo), ou null se não for nossa. */
function chaveNova(antiga) {
  if (SIMPLES.includes(antiga)) return antiga;
  let m = /^metas-folhas-(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(antiga);
  if (m) return "metas:" + m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
  m = /^folhas-(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(antiga);
  if (m) return "vitrine:" + m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
  m = /^wk-(\d{4}-\d{2}-\d{2})$/.exec(antiga);
  if (m) return "semana:" + m[1];
  return null;
}

/** Copia as chaves antigas para as novas. Seguro para rodar várias vezes. */
export function migrar() {
  if (migrado()) return true;
  try {
    const antigas = [];
    for (let i = 0; i < localStorage.length; i++) antigas.push(localStorage.key(i));
    let ok = true;
    antigas.forEach(function (antiga) {
      const nova = chaveNova(antiga);
      if (!nova) return;
      const destino = P + nova;
      if (localStorage.getItem(destino) !== null) return; // já existe: nunca sobrescreve
      const valor = localStorage.getItem(antiga);
      try { localStorage.setItem(destino, valor); } catch (e) { ok = false; return; }
      if (localStorage.getItem(destino) !== valor) ok = false;
    });
    if (ok) localStorage.setItem(FLAG, new Date().toISOString());
    return ok;
  } catch (e) { return false; }
}

/* Música do fim do ciclo: continua na chave antiga "musica" (ver acima). */
export function lerMusica() {
  try { return localStorage.getItem("musica"); } catch (e) { return null; }
}
export function gravarMusica(dataUrl) {
  try { localStorage.setItem("musica", dataUrl); return true; } catch (e) { return false; }
}

/* Roda assim que este módulo é carregado: antes de qualquer outro módulo ler dados. */
migrar();
