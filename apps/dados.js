/* Leitura dos dados dos apps (somente leitura!). Os apps moram no mesmo endereço
   (debyyamamoto.github.io), então esta página enxerga o localStorage e o IndexedDB deles.
   Nada aqui grava, apaga ou envia dados: só lê para montar os resumos das vitrines. */

const pad = (n) => String(n).padStart(2, "0");

/** "AAAA-MM-DD" na data local (igual ao dataLocal() do pomodoro). */
export const dataLocal = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Segunda-feira da semana de d, em "AAAA-MM-DD" (a semana do Diário começa na segunda). */
export function segundaDaSemana(d = new Date()) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return dataLocal(s);
}

/** Primeira chave do localStorage que existir, já convertida de JSON (ou null). */
export function lerJSON(...chaves) {
  for (const chave of chaves) {
    try {
      const txt = localStorage.getItem(chave);
      if (txt !== null) return JSON.parse(txt);
    } catch { /* chave ilegível: tenta a próxima */ }
  }
  return null;
}

/**
 * Abre um banco IndexedDB só se ele já existir. Sem versão, o open() criaria um banco
 * vazio quando ele não existe, e isso atrapalharia o app dono do banco depois. Abortar o
 * upgrade desfaz a criação.
 */
export function abrirSeExistir(nome) {
  return new Promise((resolve) => {
    if (!("indexedDB" in window)) return resolve(null);
    let req;
    try { req = indexedDB.open(nome); } catch { return resolve(null); }
    req.onupgradeneeded = () => req.transaction.abort();
    req.onsuccess = () => {
      const db = req.result;
      // se o app dono precisar atualizar o banco, solta na hora
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = (e) => { e.preventDefault(); resolve(null); };
    req.onblocked = () => resolve(null);
  });
}

/** Lê tudo de algumas tabelas de um banco que já existe. Devolve null se não der. */
export async function lerTabelas(nome, tabelas) {
  const db = await abrirSeExistir(nome);
  if (!db) return null;
  try {
    if (!tabelas.every((t) => db.objectStoreNames.contains(t))) return null;
    const tx = db.transaction(tabelas, "readonly");
    const pedidos = tabelas.map((t) => new Promise((ok, erro) => {
      const r = tx.objectStore(t).getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    }));
    const resultados = await Promise.all(pedidos);
    return Object.fromEntries(tabelas.map((t, i) => [t, resultados[i]]));
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function minutos(m) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h${pad(r)}` : `${h}h`;
}
