(() => {
  'use strict';

  /* ---------------- utilidades ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hojeIso = () => isoDe(new Date());
  const somarDias = (iso, n) => { const d = deIso(iso); d.setDate(d.getDate() + n); return isoDe(d); };
  const isoValido = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(deIso(s));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MESES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const fmtLonga = (iso) => { const d = deIso(iso); return `${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const fmtCurta = (iso) => { const d = deIso(iso.slice(0, 10)); return `${d.getDate()} ${MESES_C[d.getMonth()]}`; };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const PALETA = ['#2f5f63', '#2f5d1e', '#c25a70', '#8f6fc0', '#cf8a3c', '#5f86b8', '#7a2f45'];
  const corDe = (s) => PALETA[hash(s) % PALETA.length];
  const giro = (s) => ((hash(s) % 7) - 3) * 0.5;
  const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const LOTUS = '<svg aria-hidden="true"><use href="#lotus"/></svg>';
  const PIN = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0a4 4 0 0 1 4 4c0 3-4 8-4 8S2 7 2 4a4 4 0 0 1 4-4z"/></svg>';

  /* ---------------- países (para o mapa e o formulário) ---------------- */
  const INFO = new Map(); // iso → { nome, cont, lx, ly }
  for (const f of window.PAISES?.features || []) {
    const p = f.properties;
    if (p.iso && !INFO.has(p.iso)) INFO.set(p.iso, { nome: p.nome, cont: p.cont, lx: p.lx, ly: p.ly });
  }
  for (const e of window.PAISES_EXTRAS || []) INFO.set(e.iso, { nome: e.nome, cont: e.cont, lx: e.lx, ly: e.ly });
  const ISO_POR_NOME = new Map([...INFO].map(([iso, i]) => [normalizar(i.nome), iso]));
  const APELIDOS = {
    inglaterra: 'GB', escocia: 'GB', 'pais de gales': 'GB', 'irlanda do norte': 'GB', 'gra-bretanha': 'GB',
    eua: 'US', usa: 'US', 'estados unidos da america': 'US', holanda: 'NL', 'republica tcheca': 'CZ',
    tchecoslovaquia: 'CZ', urss: 'RU', 'uniao sovietica': 'RU', coreia: 'KR', persia: 'IR', birmania: 'MM',
  };
  const isoDoNome = (texto) => ISO_POR_NOME.get(normalizar(texto)) || APELIDOS[normalizar(texto)] || null;
  const nomePais = (iso) => INFO.get(iso)?.nome || '';
  $('#lista-paises').innerHTML = [...INFO.values()].map((i) => i.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((n) => `<option value="${esc(n)}"></option>`).join('');

  /* ---------------- dados (localStorage) ---------------- */
  const CHAVE = 'livraria.v1';
  const params = new URLSearchParams(location.search);
  const DEMO = params.has('demo');
  const VAZIO = () => ({ inicio: null, dev: {}, livros: [], filmes: [], series: [] });
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /** "2027-03" → "meta de março · 2027"; "2027-extra" → "extra da meta · 2027" */
  const nomeMeta = (m) => {
    const [ano, mes] = String(m).split('-');
    return mes === 'extra' ? `extra da meta · ${ano}` : `meta de ${MESES[Number(mes) - 1] || mes} · ${ano}`;
  };
  const chaveLivro = (i) => normalizar(String(i.titulo || '').split(' (')[0]);

  /* Metas que ela trouxe de planilhas (js/metas.js): entram uma vez só, sem apagar nada e
     sem repetir um livro que já esteja no arquivo. */
  function importarMetas(d) {
    let mudou = false;
    if (!Array.isArray(d.importados)) d.importados = [];
    for (const pacote of window.METAS || []) {
      const lista = d[pacote.colecao];
      if (d.importados.includes(pacote.chave) || !Array.isArray(lista)) continue;
      const ja = new Set(lista.map(chaveLivro));
      const agora = Date.now();
      pacote.itens.forEach((o, n) => {
        if (ja.has(chaveLivro(o))) return;
        lista.push({ id: novoId(), criado: new Date(agora - n * 1000).toISOString(), status: pacote.status || 'quero ler', ...o });
      });
      d.importados.push(pacote.chave);
      mudou = true;
    }
    return mudou;
  }

  /* Filmes ganharam status ("assisti" / "quero ver") em dez/2026, com a lista da planilha.
     Os que já estavam no arquivo foram todos assistidos. */
  function migrarFilmes(d) {
    let mudou = false;
    for (const f of d.filmes) if (!f.status) { f.status = 'assisti'; mudou = true; }
    return mudou;
  }

  function carregar() {
    try { return Object.assign(VAZIO(), JSON.parse(localStorage.getItem(CHAVE)) || {}); }
    catch { return VAZIO(); }
  }
  function salvar() {
    if (DEMO) { document.dispatchEvent(new Event('livraria:dados')); return; } // a demonstração nunca grava por cima dos dados reais
    try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) {
      console.warn('não foi possível salvar', e);
      alert('O espaço do navegador para a livraria encheu e a última mudança não foi guardada. Tirar algumas fotos de capa libera espaço; baixe um backup em Memórias antes.');
    }
    document.dispatchEvent(new Event('livraria:dados')); // o globo da sala atualiza os pins
  }

  /* Plano da Bíblia: quando ele muda (o "Vem e Vamos" deu lugar ao cronograma 2027–2028),
     o começo volta para o primeiro dia do plano novo. As leituras marcadas e as anotações
     ficam guardadas pela data, nada se perde. */
  const PLANO_ATUAL = '2027';
  function ajustarPlano(d) {
    if (d.plano !== PLANO_ATUAL || !isoValido(d.inicio)) { d.plano = PLANO_ATUAL; d.inicio = PLANO.INICIO; return true; }
    return false;
  }

  let db = DEMO ? dadosDemo() : carregar();
  const antesDaMeta = new Set(db.livros.map((i) => i.id));
  const filmesMigrados = migrarFilmes(db);
  if (!DEMO && (filmesMigrados | ajustarPlano(db) | importarMetas(db))) salvar();
  // capas dos livros que acabaram de chegar da planilha (com calma, um por vez)
  const semCapa = db.livros.filter((i) => !antesDaMeta.has(i.id) && !i.capa).map((i) => i.id);

  /* ---------------- configuração das coleções ---------------- */
  const C_TITULO = { id: 'titulo', rotulo: 'título', obrig: true };
  const C_NOTA = { id: 'nota', rotulo: 'nota', tipo: 'estrelas' };
  const C_COMENT = { id: 'comentario', rotulo: 'o que ficou comigo', tipo: 'textarea' };
  const NUMEROS = ['nota', 'ano', 'temporada', 'episodio'];
  // filmes e séries: detalhes que vêm da planilha (ficam recolhidos no formulário)
  const C_DETALHES = [
    { id: 'tipo', rotulo: 'tipo (filme, anime, documentário…)', mais: true },
    { id: 'paises', rotulo: 'país', mais: true },
    { id: 'origem', rotulo: 'lista', mais: true },
    { id: 'sobre', rotulo: 'por que vale a pena', tipo: 'textarea', mais: true },
  ];
  const COLECOES = {
    livros: {
      titulo: 'livros',
      status: ['quero ler', 'lendo', 'lido'],
      feito: 'lido',
      campos: [C_TITULO, { id: 'autor', rotulo: 'autor(a)' }, { id: 'pais', rotulo: 'país do autor(a)', tipo: 'pais' }, { id: 'status', rotulo: 'status', tipo: 'status' }, { id: 'data', rotulo: 'terminei em', tipo: 'date' }, C_NOTA, C_COMENT,
        // "meta e detalhes" (fica recolhido no formulário)
        { id: 'meta', rotulo: 'meta de leitura', tipo: 'meta', mais: true },
        { id: 'origem', rotulo: 'de onde vem', mais: true },
        { id: 'idioma', rotulo: 'ler em', mais: true },
        { id: 'tamanho', rotulo: 'tamanho', mais: true },
        { id: 'sobre', rotulo: 'sobre o livro', tipo: 'textarea', mais: true }],
      meta: (i) => esc(i.autor || '') + (i.pais && INFO.has(i.pais) ? `${i.autor ? ' · ' : ''}<span class="pais-tag">${PIN}${esc(nomePais(i.pais))}</span>` : ''),
      detalhe: (i) => esc([i.origem, i.idioma && normalizar(i.idioma) !== 'portugues' && `em ${i.idioma}`, i.tamanho].filter(Boolean).join(' · ')),
      sub: (l) => `${l.filter((i) => i.status === 'lido').length} lidos · ${l.filter((i) => i.status === 'lendo').length} na cabeceira`,
      vazio: 'nenhum livro no arquivo ainda. comece pelo que está na sua cabeceira ✦',
    },
    filmes: {
      titulo: 'filmes',
      // "assisti" primeiro: uma ficha nova continua sendo um filme que ela acabou de ver
      status: ['assisti', 'quero ver'],
      feito: 'assisti',
      campos: [C_TITULO, { id: 'ano', rotulo: 'ano', tipo: 'number' }, { id: 'status', rotulo: 'status', tipo: 'status' }, { id: 'data', rotulo: 'assisti em', tipo: 'date' }, C_NOTA, C_COMENT, ...C_DETALHES],
      mais: 'detalhes',
      meta: (i) => esc([i.ano, i.tipo && i.tipo !== 'filme' && i.tipo, i.status === 'assisti' && i.data && `visto em ${fmtCurta(i.data)}`].filter(Boolean).join(' · ')),
      detalhe: (i) => esc([i.origem, i.paises].filter(Boolean).join(' · ')),
      sub: (l) => {
        const vistos = l.filter((i) => i.status === 'assisti').length;
        return `${vistos} ${vistos === 1 ? 'filme assistido' : 'filmes assistidos'} · ${l.filter((i) => i.status === 'quero ver').length} na lista`;
      },
      vazio: 'qual foi o último filme que você assistiu? ✦',
    },
    series: {
      titulo: 'séries',
      status: ['assistindo', 'pausada', 'terminada', 'quero ver'],
      feito: 'terminada',
      campos: [C_TITULO, { id: 'temporada', rotulo: 'temporada', tipo: 'number', padrao: 1 }, { id: 'episodio', rotulo: 'episódio', tipo: 'number', padrao: 1 }, { id: 'status', rotulo: 'status', tipo: 'status' }, { id: 'data', rotulo: 'terminei em', tipo: 'date' }, C_NOTA, C_COMENT,
        { id: 'ano', rotulo: 'ano', tipo: 'number', mais: true }, ...C_DETALHES],
      mais: 'detalhes',
      // na lista de "quero ver" ainda não há temporada/episódio: mostra o ano e o tipo
      meta: (i) => i.status === 'quero ver'
        ? esc([i.ano, i.tipo && i.tipo !== 'série' && i.tipo].filter(Boolean).join(' · '))
        : `temporada ${esc(i.temporada || 1)} · episódio ${esc(i.episodio || 1)}`,
      detalhe: (i) => esc([i.origem, i.paises].filter(Boolean).join(' · ')),
      sub: (l) => {
        const lista = l.filter((i) => i.status === 'quero ver').length;
        return `${l.filter((i) => i.status === 'assistindo').length} em andamento · ${l.filter((i) => i.status === 'terminada').length} terminadas${lista ? ` · ${lista} na lista` : ''}`;
      },
      vazio: 'nenhuma série por aqui ainda ✦',
    },
  };

  /* =========================================================
     A FOLHA (o arquivo) e a ponte com a livraria 3D (inicio.js)
     Uma <dialog> só, como no Matcha Pomodoro: sobe de baixo no celular e entra
     pelo lado no computador. Esc, o × ou um toque fora fecham.
     ========================================================= */
  const folha = $('#folha');
  const corpo = $('#folha-corpo');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  const ABAS = ['devocional', 'livros', 'filmes', 'series', 'mundo', 'retro'];
  const TITULOS = { devocional: 'Devocional', livros: 'Livros', filmes: 'Filmes', series: 'Séries', mundo: 'Mundo', retro: 'Memórias' };
  let abaAtual = 'devocional';
  let anoRetro = new Date().getFullYear(); // ano da caixa de memórias
  let fechandoT = 0;
  const avisar = (nome, detalhe) => document.dispatchEvent(new CustomEvent(nome, { detail: detalhe }));

  function atualizarData() {
    const d = new Date();
    $('#topo-data').textContent = `${SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  }
  atualizarData();
  setInterval(atualizarData, 60000);

  if (DEMO) {
    const aviso = document.createElement('p');
    aviso.className = 'demo-aviso';
    aviso.textContent = 'modo demonstração · nada é salvo';
    document.body.appendChild(aviso);
  }
  if (localStorage.getItem('livraria.dica-vista')) $('#dica').hidden = true;

  function abrir(aba = 'devocional') {
    if (!ABAS.includes(aba)) aba = 'devocional';
    clearTimeout(fechandoT);
    folha.classList.remove('saindo');
    if (!localStorage.getItem('livraria.dica-vista')) {
      $('#dica').hidden = true;
      if (!DEMO) localStorage.setItem('livraria.dica-vista', '1');
    }
    mostrarAba(aba);
    if (!folha.open) {
      if (folha.showModal) folha.showModal(); else folha.setAttribute('open', '');
      $('.secao[aria-selected="true"]').focus({ preventScroll: true });
    }
    avisar('livraria:foco', aba);
  }

  function fechar() {
    if (!folha.open) return;
    history.replaceState(null, '', location.pathname + location.search);
    pararGlobo();
    avisar('livraria:foco', null);
    const fim = () => {
      folha.classList.remove('saindo');
      if (folha.close) folha.close(); else folha.removeAttribute('open');
      $$('.dk').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    };
    if (reduzir.matches) { fim(); return; }
    folha.classList.add('saindo');
    fechandoT = setTimeout(fim, 210);
  }

  $$('.dk').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.aba)));
  $('#folha-fechar').addEventListener('click', fechar);
  folha.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); }); // Esc, com a animação de saída
  folha.addEventListener('click', (e) => { if (e.target === folha) fechar(); }); // toque no fundo

  // chuva na janela da livraria (o botão de nuvem ou a janela da sala) + som de chuva
  let chovendo = false;
  let audio = null;
  function alternarChuva() {
    chovendo = !chovendo;
    $('#btn-chuva').setAttribute('aria-pressed', String(chovendo));
    somChuva(chovendo);
    avisar('livraria:chuva', chovendo);
  }
  $('#btn-chuva').addEventListener('click', alternarChuva);
  function somChuva(on) {
    try {
      if (!audio) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const len = ctx.sampleRate * 4;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        let ultimo = 0;
        for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; ultimo = (ultimo + 0.02 * w) / 1.02; d[i] = ultimo * 3.2 + w * 0.05; }
        for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] *= k; d[len - 1 - i] *= k; } // emenda suave do loop
        const fonte = ctx.createBufferSource();
        fonte.buffer = buf;
        fonte.loop = true;
        const passaAlta = ctx.createBiquadFilter(); passaAlta.type = 'highpass'; passaAlta.frequency.value = 150;
        const passaBaixa = ctx.createBiquadFilter(); passaBaixa.type = 'lowpass'; passaBaixa.frequency.value = 1600;
        const volume = ctx.createGain(); volume.gain.value = 0;
        fonte.connect(passaAlta).connect(passaBaixa).connect(volume).connect(ctx.destination);
        fonte.start();
        audio = { ctx, volume };
      }
      const { ctx, volume } = audio;
      if (ctx.state === 'suspended') ctx.resume();
      volume.gain.cancelScheduledValues(ctx.currentTime);
      volume.gain.setTargetAtTime(on ? 0.45 : 0, ctx.currentTime, 0.6);
    } catch { /* sem áudio: fica só a chuva visual */ }
  }

  /* ---------------- partes do arquivo ---------------- */
  function mostrarAba(id) {
    if (!ABAS.includes(id)) id = 'devocional';
    abaAtual = id;
    $$('.secao').forEach((b) => {
      const on = b.dataset.alvo === id;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    $$('.dk').forEach((b) => b.setAttribute('aria-expanded', b.dataset.aba === id ? 'true' : 'false'));
    $$('.painel').forEach((p) => { p.hidden = p.id !== `painel-${id}`; });
    $('#folha-titulo').textContent = id === 'retro' ? `Memórias de ${anoRetro}` : TITULOS[id];
    folha.dataset.aba = id;
    corpo.scrollTop = 0;
    if (id !== 'mundo') pararGlobo();
    render(id);
    history.replaceState(null, '', `${location.pathname}${location.search}#arquivo/${id}`);
  }

  function render(id) {
    if (id === 'devocional') renderDev();
    else if (id === 'retro') renderRetro();
    else if (id === 'mundo') renderMundo();
    else renderColecao(id);
    atualizarContagens();
  }

  function atualizarContagens() {
    $$('[data-cont]').forEach((el) => { el.textContent = db[el.dataset.cont].length || ''; });
  }

  function trocarAba(id) {
    mostrarAba(id);
    avisar('livraria:foco', id);
  }
  $('.secoes').addEventListener('click', (e) => {
    const b = e.target.closest('.secao');
    if (b) trocarAba(b.dataset.alvo);
  });
  $('.secoes').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = ABAS.indexOf(abaAtual) + (e.key === 'ArrowRight' ? 1 : -1);
    trocarAba(ABAS[(i + ABAS.length) % ABAS.length]);
    $('.secao[aria-selected="true"]').focus();
  });

  /* =========================================================
     DEVOCIONAL
     ========================================================= */
  let diaSel = hojeIso();
  /* O plano segue em ordem a partir do dia em que ela começou (db.inicio; leitura 1 = Mateus 1–2):
     uma leitura por dia de segunda a sábado; domingo é livre, para colocar em dia, e nunca vira
     pendência. Começando em 01/01/2027, cada leitura cai na data do cronograma. Terminou, recomeça. */
  const diasEntre = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);
  const ehLivre = (iso) => deIso(iso).getDay() === PLANO.LIVRE;
  const primeiraLeitura = () => (ehLivre(db.inicio) ? somarDias(db.inicio, 1) : db.inicio);
  /** Quantas leituras o plano tem até aquele dia, contando com ele (0 antes de começar). */
  function diaDoPlano(iso) {
    const base = primeiraLeitura();
    if (iso < base) return 0;
    const n = diasEntre(base, iso);
    let c = Math.floor(n / 7) * 6; // toda semana cheia tem 6 leituras
    for (let i = n - (n % 7); i <= n; i++) if (!ehLivre(somarDias(base, i))) c++;
    return c;
  }
  /** Em que dia cai a leitura n. */
  function dataDaLeitura(n) {
    let iso = somarDias(primeiraLeitura(), Math.floor((n - 1) / 6) * 7);
    for (let r = (n - 1) % 6; r > 0;) { iso = somarDias(iso, 1); if (!ehLivre(iso)) r--; }
    return iso;
  }
  const leituraDe = (iso) => (ehLivre(iso) ? null : PLANO.doDia(diaDoPlano(iso)));
  const voltaDoPlano = (iso) => Math.floor((Math.max(1, diaDoPlano(iso)) - 1) / PLANO.total);
  const numeroNaVolta = (iso) => ((diaDoPlano(iso) - 1) % PLANO.total) + 1;

  function estatisticas(ano) {
    const hoje = hojeIso();
    let lidosAno = 0;
    for (const [k, v] of Object.entries(db.dev)) if (v.feito && k.startsWith(`${ano}-`)) lidosAno++;

    let atrasados = 0, maisAntigo = null, guarda = 0;
    // pendências só da volta atual do plano (quando ele recomeça, o que ficou para trás não conta)
    const volta = voltaDoPlano(hoje);
    const comeco = dataDaLeitura(volta * PLANO.total + 1), fimCiclo = dataDaLeitura((volta + 1) * PLANO.total);
    let feitosCiclo = 0;
    for (const [k, v] of Object.entries(db.dev)) if (v.feito && k >= comeco && k <= fimCiclo) feitosCiclo++;
    for (let iso = comeco; iso < hoje && guarda < 4000; iso = somarDias(iso, 1), guarda++) {
      if (!leituraDe(iso) || db.dev[iso]?.feito) continue;
      atrasados++;
      if (!maisAntigo) maisAntigo = iso;
    }

    // leituras seguidas: o domingo livre não quebra a sequência
    let sequencia = 0;
    const base = primeiraLeitura();
    let iso = db.dev[hoje]?.feito ? hoje : somarDias(hoje, -1);
    for (let g = 0; g < 4000; g++, iso = somarDias(iso, -1)) {
      if (db.dev[iso]?.feito) sequencia++;
      else if (!(iso >= base && ehLivre(iso))) break;
    }

    return { lidosAno, atrasados, maisAntigo, sequencia, feitosCiclo, pct: Math.min(100, Math.round((feitosCiclo / PLANO.total) * 100)) };
  }

  function renderDev() {
    const p = $('#painel-devocional');
    const hoje = hojeIso();
    const d = deIso(diaSel);
    const ano = d.getFullYear();
    const partes = leituraDe(diaSel);
    const fmt = partes && PLANO.formatar(partes);
    const reg = db.dev[diaSel] || {};
    const st = estatisticas(ano);
    const base = primeiraLeitura();
    const livre = diaSel >= base && ehLivre(diaSel);
    const etiqueta = diaSel === hoje ? 'leitura de hoje' : diaSel < hoje ? 'leitura do dia' : 'leitura que vem';
    const faltam = diasEntre(hoje, db.inicio);
    let cartao;
    if (fmt) {
      cartao = `<h2 class="hoje-ref">${esc(fmt.principal)}</h2>${fmt.extra ? `<p class="hoje-extra">+ ${esc(fmt.extra)}</p>` : ''}
        <button class="btn-lotus" data-acao="concluir" aria-pressed="${!!reg.feito}">${LOTUS}<span>${reg.feito ? 'leitura concluída' : 'concluí a leitura'}</span></button>`;
    } else if (livre) {
      cartao = `<h2 class="hoje-ref">domingo livre</h2><p class="hoje-extra">${diaSel <= hoje && st.atrasados ? `dia de colocar em dia: ${st.atrasados} ${st.atrasados === 1 ? 'leitura' : 'leituras'} esperando` : 'dia de descanso e de colocar em dia ✦'}</p><br>`;
    } else {
      cartao = `<h2 class="hoje-ref">antes do plano</h2><p class="hoje-extra">o plano começa em ${fmtLonga(db.inicio)} de ${db.inicio.slice(0, 4)}${faltam > 0 ? ` · ${faltam === 1 ? 'falta 1 dia' : `faltam ${faltam} dias`}` : ''}</p>
        <button class="link" data-acao="ir" data-dia="${primeiraLeitura()}">ver a primeira leitura →</button>`;
    }

    let grade = '';
    for (let m = 0; m < 12; m++) {
      grade += `<span class="mes">${MESES_C[m]}</span>`;
      const dias = new Date(ano, m + 1, 0).getDate();
      for (let dia = 1; dia <= 31; dia++) {
        if (dia > dias) { grade += '<span class="dia nada"></span>'; continue; }
        const iso = `${ano}-${pad(m + 1)}-${pad(dia)}`;
        const pts = leituraDe(iso);
        const feito = db.dev[iso]?.feito;
        const folga = !pts && iso >= base && ehLivre(iso);
        let cls = feito ? 'feito' : folga ? 'livre' : !pts ? 'antes' : iso > hoje ? 'futuro' : iso === hoje ? '' : 'atrasado';
        if (iso === hoje) cls += ' e-hoje';
        if (iso === diaSel) cls += ' sel';
        const dica = pts ? `leitura ${numeroNaVolta(iso)} · ${esc(pts.join('; '))}` : folga ? 'domingo livre · colocar em dia' : 'antes de começar o plano';
        grade += `<button class="dia ${cls}" data-acao="ir" data-dia="${iso}" tabindex="${iso === diaSel ? 0 : -1}" title="${dia} ${MESES_C[m]} · ${dica}">${feito ? LOTUS : ''}</button>`;
      }
    }

    p.innerHTML = `
      <div class="dev">
        <article class="hoje">
          <div class="hoje-topo">
            <button class="seta" data-acao="dia" data-n="-1" aria-label="dia anterior">‹</button>
            <span class="etiqueta">${etiqueta}</span>
            <button class="seta" data-acao="dia" data-n="1" aria-label="próximo dia">›</button>
          </div>
          <p class="hoje-data">${SEMANA[d.getDay()]}, ${fmtLonga(diaSel)} de ${ano}${partes ? ` · leitura ${numeroNaVolta(diaSel)} de ${PLANO.total}` : ''}</p>
          ${cartao}
          <label class="nota-dia"><span>anotação do dia</span>
            <textarea data-campo="nota" rows="3" placeholder="um versículo, uma oração, algo que ficou…">${esc(reg.nota || '')}</textarea>
          </label>
          ${diaSel !== hoje ? '<button class="link" data-acao="hoje">voltar para hoje</button>' : ''}
        </article>

        <div class="dev-lateral">
          <div class="numeros">
            <div class="numero"><strong>${st.sequencia}</strong><span>${st.sequencia === 1 ? 'leitura seguida' : 'leituras seguidas'}</span></div>
            <div class="numero"><strong>${st.lidosAno}</strong><span>leituras em ${ano}</span></div>
            <div class="numero ${st.atrasados ? 'alerta' : ''}"><strong>${st.atrasados}</strong><span>para pôr em dia</span></div>
          </div>
          <div class="barra"><span style="width:${st.pct}%"></span></div>
          <p class="barra-rotulo">${st.feitosCiclo} de ${PLANO.total} leituras · ${st.pct}% do plano</p>
          ${st.maisAntigo ? `<button class="link" data-acao="ir" data-dia="${st.maisAntigo}">ir para a leitura pendente mais antiga →</button>` : ''}
          <p class="inicio">2 capítulos por dia · domingo livre<br>começo do plano (${esc(PLANO.formatar(PLANO.doDia(1)).principal)}) <input type="date" data-campo="inicio" value="${db.inicio}" aria-label="começo do plano"></p>
        </div>

        <section class="lago" aria-label="lago de lótus de ${ano}">
          <header><h3>o lago de ${ano}</h3><p>cada leitura concluída faz um lótus florescer</p></header>
          <div class="lago-grade">${grade}</div>
          <div class="lago-legenda">
            <span>${LOTUS} lida</span>
            <span><i style="border:1.5px solid rgba(240,170,160,.8)"></i> para pôr em dia</span>
            <span><i style="background:rgba(247,244,213,.3);transform:scale(.5)"></i> ainda vem</span>
            <span><i style="border:1px dashed rgba(247,244,213,.75)"></i> domingo livre</span>
            <span><i style="box-shadow:0 0 0 1.5px #f7f4d5"></i> hoje</span>
          </div>
        </section>
      </div>`;
  }

  const painelDev = $('#painel-devocional');
  painelDev.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-acao]');
    if (!alvo) return;
    const acao = alvo.dataset.acao;
    if (acao === 'dia') diaSel = somarDias(diaSel, Number(alvo.dataset.n));
    else if (acao === 'hoje') diaSel = hojeIso();
    else if (acao === 'ir') diaSel = alvo.dataset.dia;
    else if (acao === 'concluir') {
      const reg = db.dev[diaSel] || {};
      reg.feito = !reg.feito;
      db.dev[diaSel] = reg;
      limparDia(diaSel);
      salvar();
      renderDev();
      if (reg.feito) {
        $('.btn-lotus', painelDev)?.classList.add('florescer');
        $(`.dia[data-dia="${diaSel}"]`, painelDev)?.classList.add('florescer');
      }
      return;
    }
    renderDev();
    if (acao === 'ir') $(`.dia[data-dia="${diaSel}"]`, painelDev)?.focus({ preventScroll: true });
  });
  painelDev.addEventListener('input', (e) => {
    if (e.target.dataset.campo !== 'nota') return;
    db.dev[diaSel] = { ...(db.dev[diaSel] || {}), nota: e.target.value };
    limparDia(diaSel);
    salvar();
  });
  painelDev.addEventListener('change', (e) => {
    if (e.target.dataset.campo !== 'inicio' || !isoValido(e.target.value)) return;
    db.inicio = e.target.value;
    salvar();
    renderDev();
  });
  function limparDia(iso) {
    const r = db.dev[iso];
    if (r && !r.feito && !r.nota) delete db.dev[iso];
  }

  /* =========================================================
     LIVROS · FILMES · SÉRIES
     ========================================================= */
  const filtros = { livros: 'todos', filmes: 'todos', series: 'todos' };
  const editando = { livros: null, filmes: null, series: null }; // null · 'novo' · id da ficha

  function formHTML(id, item) {
    const cfg = COLECOES[id];
    const v = (campo) => (item ? item[campo] ?? '' : '');
    const campoHTML = (c) => {
      if (c.tipo === 'meta') {
        const anoAgora = new Date().getFullYear();
        const anos = [...new Set([anoAgora, anoAgora + 1, ...db[id].map((i) => Number(String(i.meta || '').slice(0, 4))).filter(Boolean)])].sort();
        const opcoes = anos.map((a) => `<optgroup label="${a}">${MESES.map((nome, m) => `${a}-${pad(m + 1)}|${nome}`).concat(`${a}-extra|extra`)
          .map((s) => { const [val, txt] = s.split('|'); return `<option value="${val}" ${v('meta') === val ? 'selected' : ''}>${txt} · ${a}</option>`; }).join('')}</optgroup>`).join('');
        return `<label><span>${c.rotulo}</span><select name="meta"><option value="">sem meta</option>${opcoes}</select></label>`;
      }
      if (c.tipo === 'status') {
        return `<label><span>${c.rotulo}</span><select name="status">${cfg.status.map((s) => `<option ${v('status') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`;
      }
      if (c.tipo === 'estrelas') {
        const estrelas = [5, 4, 3, 2, 1].map((n) =>
          `<input type="radio" name="nota" id="${id}-n${n}" value="${n}" ${Number(v('nota')) === n ? 'checked' : ''}><label for="${id}-n${n}" title="${n} de 5">★</label>`).join('');
        return `<fieldset class="campo-estrelas"><legend>${c.rotulo}</legend><div class="estrelas-input">${estrelas}</div></fieldset>`;
      }
      if (c.tipo === 'textarea') {
        return `<label class="largo"><span>${c.rotulo}</span><textarea name="${c.id}" rows="2">${esc(v(c.id))}</textarea></label>`;
      }
      if (c.tipo === 'pais') {
        return `<label class="campo-pais"><span>${c.rotulo}</span><input name="pais" list="lista-paises" autocomplete="off" placeholder="comece a digitar…" value="${esc(nomePais(v('pais')))}"><small>vira um pin no mapa do mundo</small></label>`;
      }
      const valor = item ? v(c.id) : (c.padrao === 'hoje' ? hojeIso() : (c.padrao ?? ''));
      return `<label><span>${c.rotulo}</span><input name="${c.id}" type="${c.tipo || 'text'}" value="${esc(valor)}" ${c.obrig ? 'required' : ''} ${c.tipo === 'number' ? 'min="0" inputmode="numeric"' : ''}></label>`;
    };
    const capaAtual = item?.capa || '';
    const blocoCapa = `<div class="campo-capa largo">
        <div class="ficha-capa capa-previa ${capaAtual ? 'tem-capa' : ''}" style="--c:${corDe(item?.titulo || '')}">${capaAtual ? `<img src="${esc(capaAtual)}" alt="">` : `<span>${esc(item?.titulo || 'sua capa')}</span>`}</div>
        <div class="capa-acoes">
          <span class="capa-rotulo">${id === 'livros' ? 'capa' : 'pôster'}</span>
          <label class="btn">escolher foto<input type="file" accept="image/*" data-acao="capa-arquivo" class="so-leitor"></label>
          <button type="button" class="link" data-acao="capa-tirar" ${capaAtual ? '' : 'hidden'}>tirar ${id === 'livros' ? 'a capa' : 'o pôster'}</button>
          <small>uma foto do celular ou do computador${id === 'livros' ? '; sem foto, a livraria procura a capa sozinha' : ''}</small>
        </div>
        <input type="hidden" name="capa" value="${esc(capaAtual)}">
      </div>`;
    const campos = blocoCapa + cfg.campos.filter((c) => !c.mais).map(campoHTML).join('');
    const mais = cfg.campos.filter((c) => c.mais);
    const abertos = mais.some((c) => v(c.id) !== '');
    return `<form class="ficha-form" data-colecao="${id}">
      <p class="form-titulo">${item ? `editando “${esc(item.titulo)}”` : 'nova ficha'}</p>
      <div class="form-grade">${campos}</div>
      ${mais.length ? `<details class="form-mais" ${abertos ? 'open' : ''}><summary>${cfg.mais || 'meta e detalhes'}</summary><div class="form-grade">${mais.map(campoHTML).join('')}</div></details>` : ''}
      <div class="form-acoes">
        <button type="button" class="btn" data-acao="cancelar">cancelar</button>
        <button type="submit" class="btn btn-cheio">${item ? 'salvar alterações' : 'guardar no arquivo'}</button>
      </div>
    </form>`;
  }

  function fichaHTML(id, i) {
    const cfg = COLECOES[id];
    const meta = cfg.meta(i);
    const detalhe = cfg.detalhe ? cfg.detalhe(i) : '';
    const capa = i.capa ? `<img src="${esc(i.capa)}" alt="" loading="lazy">` : `<span>${esc(i.titulo)}</span>`;
    return `<article class="ficha" style="--r:${giro(i.id)}deg;--c:${corDe(i.titulo)}">
      <div class="ficha-capa ${i.capa ? 'tem-capa' : ''}">${capa}</div>
      <div class="ficha-corpo">
        ${i.meta ? `<p class="meta-tag">${esc(nomeMeta(i.meta))}</p>` : ''}
        <h3>${esc(i.titulo)}</h3>
        ${meta ? `<p class="meta">${meta}</p>` : ''}
        ${detalhe ? `<p class="meta detalhe">${detalhe}</p>` : ''}
        ${i.nota ? `<p class="estrelas-mini" aria-label="${i.nota} de 5">${'★'.repeat(i.nota)}<span>${'★'.repeat(5 - i.nota)}</span></p>` : ''}
        ${i.comentario ? `<p class="coment">“${esc(i.comentario)}”</p>` : i.sobre ? `<p class="sobre">${esc(i.sobre)}</p>` : ''}
        <div class="ficha-acoes">
          ${cfg.status ? `<button class="chip status" data-acao="status" data-id="${i.id}" title="clique para mudar o status">${esc(i.status)}</button>` : ''}
          ${id === 'series' && i.status === 'assistindo' ? `<button class="chip" data-acao="ep" data-id="${i.id}">+1 episódio</button>` : ''}
          <button class="editar" data-acao="editar" data-id="${i.id}">editar</button>
          <button class="excluir" data-acao="excluir" data-id="${i.id}" aria-label="excluir ${esc(i.titulo)}">×</button>
        </div>
      </div>
    </article>`;
  }

  function renderColecao(id) {
    const cfg = COLECOES[id];
    const p = $(`#painel-${id}`);
    const lista = [...db[id]].sort((a, b) => (b.data || b.criado || '').localeCompare(a.data || a.criado || ''));
    const f = filtros[id];
    // "meta 2027": os livros do desafio daquele ano, na ordem dos meses (extras no fim)
    const anosMeta = [...new Set(lista.map((i) => String(i.meta || '').slice(0, 4)).filter(Boolean))].sort();
    const daMeta = (ano) => lista.filter((i) => String(i.meta || '').startsWith(`${ano}-`)).sort((a, b) => a.meta.localeCompare(b.meta, 'en', { numeric: true }));
    const visiveis = f === 'todos' ? lista : f.startsWith('meta ') ? daMeta(f.slice(5)) : lista.filter((i) => i.status === f);
    const chips = cfg.status
      ? ['todos', ...cfg.status, ...anosMeta.map((a) => `meta ${a}`)].map((s) => {
          const n = s === 'todos' ? lista.length : s.startsWith('meta ') ? daMeta(s.slice(5)).length : lista.filter((i) => i.status === s).length;
          return `<button class="chip ${s === f ? 'on' : ''}" data-acao="filtro" data-v="${s}">${s}<small>${n}</small></button>`;
        }).join('')
      : '';
    const emEdicao = editando[id] && editando[id] !== 'novo' ? db[id].find((i) => i.id === editando[id]) : null;
    if (editando[id] && editando[id] !== 'novo' && !emEdicao) editando[id] = null;

    p.innerHTML = `
      <header class="cab-painel">
        <p class="sub">${cfg.sub(lista)}</p>
        <button class="btn" data-acao="nova">${editando[id] ? 'fechar' : '+ nova ficha'}</button>
      </header>
      ${editando[id] ? formHTML(id, emEdicao) : ''}
      ${chips ? `<div class="filtros">${chips}</div>` : ''}
      <div class="fichas">${visiveis.length ? visiveis.map((i) => fichaHTML(id, i)).join('') : `<p class="vazio">${cfg.vazio}</p>`}</div>`;

    if (editando[id]) $('input[name="titulo"]', p).focus({ preventScroll: !!emEdicao });
  }

  ['livros', 'filmes', 'series'].forEach((id) => {
    const p = $(`#painel-${id}`);
    const cfg = COLECOES[id];

    p.addEventListener('click', (e) => {
      const alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      const item = db[id].find((i) => i.id === alvo.dataset.id);
      switch (alvo.dataset.acao) {
        case 'nova': editando[id] = editando[id] ? null : 'novo'; break;
        case 'cancelar': editando[id] = null; break;
        case 'editar': editando[id] = item?.id || null; break;
        case 'filtro': filtros[id] = alvo.dataset.v; break;
        case 'capa-tirar': {
          const form = alvo.closest('form');
          form.dataset.capaTirada = '1';
          mostrarCapa(form, '');
          return; // sem redesenhar: o que ela já digitou no formulário fica
        }
        case 'capa-arquivo': return;
        case 'status': {
          if (!item) return;
          item.status = cfg.status[(cfg.status.indexOf(item.status) + 1) % cfg.status.length];
          if (item.status === cfg.feito && !item.data) item.data = hojeIso();
          salvar();
          break;
        }
        case 'ep': if (item) { item.episodio = (Number(item.episodio) || 0) + 1; salvar(); } break;
        case 'excluir': {
          if (!item || !confirm(`Tirar "${item.titulo}" do arquivo?`)) return;
          db[id] = db[id].filter((i) => i !== item);
          salvar();
          break;
        }
        default: return;
      }
      renderColecao(id);
      atualizarContagens();
      if (alvo.dataset.acao === 'editar') corpo.scrollTo({ top: 0, behavior: reduzir.matches ? 'auto' : 'smooth' });
    });

    p.addEventListener('input', (e) => { if (e.target.name === 'pais') e.target.setCustomValidity(''); });

    // foto da capa escolhida por ela: reduzida e guardada junto da ficha
    p.addEventListener('change', async (e) => {
      if (e.target.dataset.acao !== 'capa-arquivo' || !e.target.files[0]) return;
      const form = e.target.closest('form');
      const previa = $('.capa-previa', form);
      previa.classList.add('carregando');
      try {
        mostrarCapa(form, await reduzirImagem(e.target.files[0]));
        delete form.dataset.capaTirada;
      } catch {
        alert('Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG.');
      } finally {
        previa.classList.remove('carregando');
        e.target.value = '';
      }
    });

    p.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const campoPais = form.elements.pais;
      let pais = null;
      if (campoPais && campoPais.value.trim()) {
        pais = isoDoNome(campoPais.value);
        if (!pais) {
          campoPais.setCustomValidity('Não encontrei esse país. Escolha um da lista.');
          campoPais.reportValidity();
          return;
        }
      }
      const dados = {};
      for (const [k, v] of new FormData(form).entries()) {
        const t = String(v).trim();
        if (k === 'pais' || !t) continue;
        dados[k] = NUMEROS.includes(k) ? Number(t) : t;
      }
      if (pais) dados.pais = pais;
      if (!dados.titulo) return;
      if (cfg.feito && dados.status === cfg.feito && !dados.data) dados.data = hojeIso();

      const antigo = editando[id] !== 'novo' ? db[id].find((i) => i.id === editando[id]) : null;
      // capa: a foto dela fica sempre; a automática sai se o título mudou (aí busca de novo);
      // se ela tirou a capa, a livraria não procura outra sozinha
      const propria = String(dados.capa || '').startsWith('data:');
      if (dados.capa && !propria && antigo && antigo.titulo !== dados.titulo) delete dados.capa;
      if (form.dataset.capaTirada && !dados.capa) dados.semCapaAuto = true;
      else if (!propria && antigo?.semCapaAuto && !dados.capa) dados.semCapaAuto = true;
      let item;
      if (antigo) {
        const manter = { id: antigo.id, criado: antigo.criado };
        item = Object.assign(manter, dados);
        db[id][db[id].indexOf(antigo)] = item;
      } else {
        item = { id: novoId(), criado: new Date().toISOString(), ...dados };
        db[id].push(item);
      }
      salvar();
      editando[id] = null;
      renderColecao(id);
      atualizarContagens();
      if (id === 'livros' && !item.capa && !item.semCapaAuto) buscarCapa(item.id);
    });
  });

  function mostrarCapa(form, url) {
    form.elements.capa.value = url;
    const previa = $('.capa-previa', form);
    previa.classList.toggle('tem-capa', !!url);
    previa.innerHTML = url ? `<img src="${esc(url)}" alt="">` : `<span>${esc(form.elements.titulo.value || 'sua capa')}</span>`;
    $('[data-acao="capa-tirar"]', form).hidden = !url;
  }

  /** Reduz a foto para no máximo 360px (≈20–40 KB) antes de guardar no navegador. */
  async function reduzirImagem(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url; });
      const k = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; // PNG transparente não vira fundo preto no JPG
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.82);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // capa automática pela Open Library (gratuita, sem chave)
  async function buscarCapa(idItem) {
    const item = db.livros.find((i) => i.id === idItem);
    if (!item) return;
    try {
      const q = encodeURIComponent(`${item.titulo.split(' (')[0]} ${item.autor || ''}`.trim());
      const r = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1&fields=cover_i`);
      if (!r.ok) return;
      const capa = (await r.json()).docs?.[0]?.cover_i;
      if (!capa) return;
      item.capa = `https://covers.openlibrary.org/b/id/${capa}-M.jpg`;
      salvar();
      if (abaAtual === 'livros' && !editando.livros) renderColecao('livros');
    } catch { /* sem internet: fica a capa colorida */ }
  }

  /* =========================================================
     MUNDO · globo com um pin por país lido
     ========================================================= */
  let modoMapa = 'globo';
  let paisSel = null;
  let rot = [-10, -20];
  let animGlobo = null;
  let ultimoToque = 0;
  let ultimoQuadro = 0;
  let arraste = null;

  function paisesLidos() {
    const m = new Map();
    for (const l of db.livros) {
      if (!l.pais || !INFO.has(l.pais) || (l.status !== 'lido' && l.status !== 'lendo')) continue;
      if (!m.has(l.pais)) m.set(l.pais, { lidos: [], lendo: [] });
      m.get(l.pais)[l.status === 'lido' ? 'lidos' : 'lendo'].push(l.titulo);
    }
    return m;
  }

  function renderMundo() {
    const p = $('#painel-mundo');
    const dados = paisesLidos();
    const lista = [...dados].map(([iso, d]) => ({ iso, ...INFO.get(iso), ...d }))
      .sort((a, b) => b.lidos.length - a.lidos.length || a.nome.localeCompare(b.nome, 'pt-BR'));
    const visitados = lista.filter((x) => x.lidos.length);
    const continentes = new Set(visitados.map((x) => x.cont));
    const semPais = db.livros.filter((l) => l.status === 'lido' && !l.pais).length;
    if (paisSel && !dados.has(paisSel)) paisSel = null;

    p.innerHTML = `
      <header class="cab-painel">
        <p class="sub">${visitados.length} ${visitados.length === 1 ? 'país' : 'países'} · ${continentes.size} ${continentes.size === 1 ? 'continente' : 'continentes'} pelos livros</p>
        <div class="alternar" role="group" aria-label="visualização">
          <button class="chip ${modoMapa === 'globo' ? 'on' : ''}" data-acao="modo" data-v="globo" aria-pressed="${modoMapa === 'globo'}">globo</button>
          <button class="chip ${modoMapa === 'mapa' ? 'on' : ''}" data-acao="modo" data-v="mapa" aria-pressed="${modoMapa === 'mapa'}">mapa</button>
        </div>
      </header>
      <div class="mundo ${modoMapa === 'mapa' ? 'plano' : ''}">
        <div class="globo-caixa">
          <svg id="globo" role="img" aria-label="${modoMapa} com ${visitados.length} países marcados"></svg>
          <div class="globo-legenda" id="globo-legenda" aria-live="polite"></div>
          <p class="globo-dica">${modoMapa === 'globo' ? 'arraste para girar · toque num pin' : 'toque num pin'}</p>
        </div>
        <aside class="paises">
          <h3>países visitados</h3>
          ${lista.length
            ? `<ol>${lista.map((x) => `<li><button data-acao="pais" data-iso="${x.iso}" class="${paisSel === x.iso ? 'on' : ''}">
                <span><span class="pais-nome">${esc(x.nome)}</span><small>${esc([...x.lidos, ...x.lendo.map((t) => `${t} (lendo)`)].join(' · '))}</small></span>
                <span class="pais-n">${x.lidos.length ? `${x.lidos.length} ${x.lidos.length === 1 ? 'livro' : 'livros'}` : 'lendo'}</span></button></li>`).join('')}</ol>`
            : '<p class="vazio-mini">quando você registrar um livro lido com o país do autor, ele vira um pin aqui ✦</p>'}
          ${semPais ? `<p class="aviso">${semPais} ${semPais === 1 ? 'livro lido está' : 'livros lidos estão'} sem país · <button class="link" data-acao="ir-livros">completar nas fichas</button></p>` : ''}
        </aside>
      </div>`;
    desenharGlobo();
    legendaGlobo();
    iniciarGlobo();
  }

  function legendaGlobo() {
    const el = $('#globo-legenda');
    if (!el) return;
    const d = paisSel && paisesLidos().get(paisSel);
    el.innerHTML = d
      ? `<strong>${esc(nomePais(paisSel))}</strong><span>${esc([...d.lidos, ...d.lendo.map((t) => `${t} (lendo)`)].join(' · '))}</span>`
      : '';
  }

  function desenharGlobo() {
    const svg = $('#globo');
    if (!svg || !window.d3 || !window.PAISES) return;
    const dados = paisesLidos();
    const ehGlobo = modoMapa === 'globo';
    const [W, H] = ehGlobo ? [560, 560] : [960, 500];
    const proj = ehGlobo
      ? d3.geoOrthographic().scale(262).translate([280, 280]).clipAngle(90).rotate(rot)
      : d3.geoNaturalEarth1().fitExtent([[8, 8], [952, 492]], { type: 'Sphere' });
    const caminho = d3.geoPath(proj);
    const esfera = caminho({ type: 'Sphere' });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.classList.toggle('plano', !ehGlobo);

    let html = `<defs><radialGradient id="gLuzGlobo" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>`;
    html += `<path class="oceano" d="${esfera}"/><path class="graticula" d="${caminho(d3.geoGraticule10())}"/>`;
    for (const f of PAISES.features) {
      const d = caminho(f);
      if (!d) continue;
      const iso = f.properties.iso;
      const st = iso && dados.get(iso);
      const cls = st ? (st.lidos.length ? 'lido' : 'lendo') : '';
      html += `<path class="pais ${cls} ${iso && iso === paisSel ? 'sel' : ''}" d="${d}"${st ? ` data-acao="pais" data-iso="${iso}"` : ''}><title>${esc(f.properties.nome)}</title></path>`;
    }
    if (ehGlobo) html += `<path class="luz" d="${esfera}"/>`;
    const centro = [-rot[0], -rot[1]];
    for (const [iso, st] of dados) {
      const inf = INFO.get(iso);
      const pt = [inf.lx, inf.ly];
      if (ehGlobo && d3.geoDistance(pt, centro) > Math.PI / 2 - 0.06) continue;
      const xy = proj(pt);
      if (!xy) continue;
      const n = st.lidos.length;
      html += `<g class="pin ${n ? '' : 'so-lendo'} ${iso === paisSel ? 'sel' : ''}" transform="translate(${xy[0].toFixed(1)} ${xy[1].toFixed(1)})" data-acao="pais" data-iso="${iso}" tabindex="0" role="button" aria-label="${esc(inf.nome)}: ${n ? `${n} ${n === 1 ? 'livro lido' : 'livros lidos'}` : 'lendo agora'}">
        <line y2="-20"/><circle cy="-26" r="${n > 1 ? 10 : 8}"/>${n > 1 ? `<text y="-22">${n}</text>` : ''}</g>`;
    }
    svg.innerHTML = html;
  }

  function girarPara(iso) {
    const inf = INFO.get(iso);
    if (!inf || modoMapa !== 'globo') return;
    const de = [...rot], para = [-inf.lx, Math.max(-60, Math.min(60, -inf.ly))];
    let dl = para[0] - de[0];
    dl = ((dl + 540) % 360) - 180; // o caminho mais curto
    const t0 = performance.now(), dur = reduzir.matches ? 1 : 900;
    ultimoToque = t0 + dur;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      rot = [de[0] + dl * e, de[1] + (para[1] - de[1]) * e];
      desenharGlobo();
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  function iniciarGlobo() {
    pararGlobo();
    if (modoMapa !== 'globo' || reduzir.matches) return;
    const quadro = (t) => {
      animGlobo = requestAnimationFrame(quadro);
      if (arraste || t < ultimoToque + 2500 || t - ultimoQuadro < 33 || !folha.open) return;
      ultimoQuadro = t;
      rot = [rot[0] + 0.25, rot[1]];
      desenharGlobo();
    };
    animGlobo = requestAnimationFrame(quadro);
  }
  function pararGlobo() { if (animGlobo) cancelAnimationFrame(animGlobo); animGlobo = null; }

  const painelMundo = $('#painel-mundo');
  painelMundo.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest('#globo');
    if (!svg || modoMapa !== 'globo') return;
    arraste = { x: e.clientX, y: e.clientY, moveu: false, escala: 560 / svg.getBoundingClientRect().width };
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('arrastando');
  });
  painelMundo.addEventListener('pointermove', (e) => {
    if (!arraste) return;
    const dx = (e.clientX - arraste.x) * arraste.escala, dy = (e.clientY - arraste.y) * arraste.escala;
    if (Math.abs(dx) + Math.abs(dy) > 3) arraste.moveu = true;
    arraste.x = e.clientX; arraste.y = e.clientY;
    rot = [rot[0] + dx * 0.3, Math.max(-75, Math.min(75, rot[1] - dy * 0.3))];
    desenharGlobo();
  });
  const soltar = () => {
    if (!arraste) return;
    $('#globo')?.classList.remove('arrastando');
    ultimoToque = performance.now();
    setTimeout(() => { arraste = null; }, 0); // deixa o "click" saber se foi arraste
  };
  painelMundo.addEventListener('pointerup', soltar);
  painelMundo.addEventListener('pointercancel', soltar);

  function selecionarPais(iso) {
    paisSel = paisSel === iso ? null : iso;
    $$('.paises li button', painelMundo).forEach((b) => b.classList.toggle('on', b.dataset.iso === paisSel));
    legendaGlobo();
    desenharGlobo();
    if (paisSel) girarPara(paisSel);
  }
  painelMundo.addEventListener('click', (e) => {
    if (arraste?.moveu) return;
    const alvo = e.target.closest('[data-acao]');
    if (!alvo) return;
    const acao = alvo.dataset.acao;
    if (acao === 'pais') selecionarPais(alvo.dataset.iso);
    else if (acao === 'modo') { modoMapa = alvo.dataset.v; renderMundo(); }
    else if (acao === 'ir-livros') { filtros.livros = 'lido'; trocarAba('livros'); }
  });
  painelMundo.addEventListener('keydown', (e) => {
    const pin = e.target.closest('.pin');
    if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selecionarPais(pin.dataset.iso); }
  });

  /* =========================================================
     MEMÓRIAS (retrospectiva)
     ========================================================= */
  function anosComMemorias() {
    const anos = new Set([String(new Date().getFullYear())]);
    for (const [k, v] of Object.entries(db.dev)) if (v.feito) anos.add(k.slice(0, 4));
    for (const id of ['livros', 'filmes', 'series']) for (const i of db[id]) { const d = i.data || i.criado; if (d) anos.add(d.slice(0, 4)); }
    return [...anos].sort().reverse();
  }

  function renderRetro() {
    const p = $('#painel-retro');
    const ano = String(anoRetro);
    const anos = anosComMemorias();
    $('#folha-titulo').textContent = `Memórias de ${ano}`;
    const doAno = (i) => (i.data || i.criado || '').startsWith(ano);
    const livros = db.livros.filter((i) => i.status === 'lido' && doAno(i));
    const filmes = db.filmes.filter((i) => i.status !== 'quero ver' && doAno(i));
    const series = db.series.filter((i) => i.status !== 'quero ver' && (doAno(i) || (i.criado || '').startsWith(ano)));
    const lotus = Object.entries(db.dev).filter(([k, v]) => v.feito && k.startsWith(ano)).length;
    const paises = new Set(livros.map((l) => l.pais).filter((p) => p && INFO.has(p)));

    const FITAS = ['rgba(233,138,160,.6)', 'rgba(143,179,57,.55)', 'rgba(217,164,65,.6)'];
    const mural = [
      ...livros.map((i) => ({ ...i, tipo: 'livro' })),
      ...filmes.map((i) => ({ ...i, tipo: 'filme' })),
      ...series.map((i) => ({ ...i, tipo: 'série' })),
    ].sort((a, b) => (a.data || a.criado).localeCompare(b.data || b.criado))
      .map((i) => `
        <figure class="polaroid" style="--r:${giro(i.id) * 2}deg;--c:${corDe(i.titulo)};--fita:${FITAS[hash(i.id) % 3]}">
          <div class="foto ${i.capa ? 'tem-capa' : ''}">${i.capa ? `<img src="${esc(i.capa)}" alt="" loading="lazy">` : esc(i.titulo)}</div>
          <figcaption>${esc(i.titulo)}<small>${i.tipo} · ${fmtCurta(i.data || i.criado)}</small></figcaption>
        </figure>`).join('');

    p.innerHTML = `
      <header class="cab-painel"><p class="sub">a caixa do seu ano</p>
        ${anos.length > 1 ? `<div class="alternar" role="group" aria-label="ano">${anos.map((a) => `<button class="chip ${a === ano ? 'on' : ''}" data-acao="ano" data-v="${a}" aria-pressed="${a === ano}">${a}</button>`).join('')}</div>` : ''}
      </header>
      <div class="tiles">
        <div class="tile" style="--c:#e98aa0;--t:#3a1520"><strong>${lotus}</strong><span>lótus no lago</span>${LOTUS}</div>
        <div class="tile" style="--c:#8fb339;--t:#1f3d1c"><strong>${livros.length}</strong><span>${livros.length === 1 ? 'livro lido' : 'livros lidos'}</span></div>
        <div class="tile" style="--c:#cf8a3c;--t:#2a1606"><strong>${paises.size}</strong><span>${paises.size === 1 ? 'país pelos livros' : 'países pelos livros'}</span></div>
        <div class="tile" style="--c:#2f5f63"><strong>${filmes.length}</strong><span>${filmes.length === 1 ? 'filme' : 'filmes'}</span></div>
        <div class="tile" style="--c:#2f5d1e"><strong>${series.length}</strong><span>${series.length === 1 ? 'série' : 'séries'}</span></div>
      </div>
      <div class="mural">${mural || '<p class="vazio">a caixa vai se enchendo conforme você registra ✦</p>'}</div>
      <footer class="backup">
        <p>seus dados ficam guardados neste navegador. faça um backup de vez em quando ✦</p>
        <button class="btn" data-acao="exportar">baixar backup</button>
        <label class="btn">importar backup<input type="file" accept="application/json,.json" data-acao="importar" hidden></label>
      </footer>`;
  }

  const painelRetro = $('#painel-retro');
  painelRetro.addEventListener('click', (e) => {
    const botaoAno = e.target.closest('[data-acao="ano"]');
    if (botaoAno) { anoRetro = Number(botaoAno.dataset.v); renderRetro(); return; }
    if (!e.target.closest('[data-acao="exportar"]')) return;
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `livraria-backup-${hojeIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  painelRetro.addEventListener('change', async (e) => {
    if (e.target.dataset.acao !== 'importar' || !e.target.files[0]) return;
    try {
      const dados = JSON.parse(await e.target.files[0].text());
      if (typeof dados !== 'object' || !Array.isArray(dados.livros)) throw new Error('formato');
      if (!confirm('Substituir tudo o que está no arquivo por este backup?')) return;
      db = Object.assign(VAZIO(), dados);
      ajustarPlano(db);
      salvar();
      render(abaAtual);
    } catch {
      alert('Esse arquivo não parece um backup da livraria.');
    }
  });

  /* =========================================================
     DEMONSTRAÇÃO (?demo na URL)
     ========================================================= */
  function dadosDemo() {
    const d = VAZIO();
    const h = hojeIso();
    const dia = (n) => somarDias(h, n);
    const item = (o, n) => ({ id: novoId(), criado: `${dia(n)}T12:00:00`, ...o });
    d.inicio = dia(-45);
    for (let i = 45; i >= 1; i--) if (i % 11 !== 5) d.dev[dia(-i)] = { feito: true };
    d.dev[dia(-2)] = { feito: true, nota: 'Sl 94:19 · nas muitas preocupações, as tuas consolações me alegram.' };
    d.livros = [
      item({ titulo: 'Orgulho e Preconceito', autor: 'Jane Austen', pais: 'GB', status: 'lido', data: dia(-30), nota: 5, comentario: 'reli e amei de novo' }, -60),
      item({ titulo: 'Mulherzinhas', autor: 'Louisa May Alcott', pais: 'US', status: 'lendo' }, -10),
      item({ titulo: 'Cartas de um Diabo a seu Aprendiz', autor: 'C. S. Lewis', pais: 'GB', status: 'lido', data: dia(-70), nota: 4 }, -90),
      item({ titulo: 'Dom Casmurro', autor: 'Machado de Assis', pais: 'BR', status: 'lido', data: dia(-120), nota: 5, comentario: 'capitu!!' }, -150),
      item({ titulo: 'Cem Anos de Solidão', autor: 'Gabriel García Márquez', pais: 'CO', status: 'lido', data: dia(-200), nota: 5 }, -230),
      item({ titulo: 'Os Irmãos Karamázov', autor: 'Fiódor Dostoiévski', pais: 'RU', status: 'lido', data: dia(-160), nota: 4 }, -190),
      item({ titulo: 'Norwegian Wood', autor: 'Haruki Murakami', pais: 'JP', status: 'lido', data: dia(-40), nota: 4 }, -50),
      item({ titulo: 'Hibisco Roxo', autor: 'Chimamanda Ngozi Adichie', pais: 'NG', status: 'lido', data: dia(-100), nota: 5 }, -110),
      item({ titulo: 'A Redoma de Vidro', autor: 'Sylvia Plath', pais: 'US', status: 'quero ler' }, -5),
    ];
    d.filmes = [
      item({ titulo: 'Adoráveis Mulheres', ano: 2019, data: dia(-12), nota: 5, comentario: 'chorei' }, -12),
      item({ titulo: 'Orgulho e Preconceito', ano: 2005, data: dia(-28), nota: 5 }, -28),
      item({ titulo: 'A Vida Secreta de Walter Mitty', ano: 2013, data: dia(-50), nota: 4 }, -50),
    ];
    d.series = [
      item({ titulo: 'Anne with an E', temporada: 2, episodio: 4, status: 'assistindo', nota: 5 }, -20),
      item({ titulo: 'Gilmore Girls', temporada: 7, episodio: 22, status: 'terminada', data: dia(-80), nota: 4 }, -120),
    ];
    importarMetas(d); // a demonstração também mostra a meta de leitura
    return d;
  }

  /* ---------------- ponte com a cena 3D (inicio.js) ---------------- */
  window.Livraria = {
    abrir,
    fechar,
    alternarChuva,
    chovendo: () => chovendo,
    abaAberta: () => (folha.open ? abaAtual : null),
    paisesLidos,
    pontoDoPais: (iso) => { const i = INFO.get(iso); return i ? [i.lx, i.ly] : null; },
  };

  /* ---------------- início ---------------- */
  const m = location.hash.match(/^#arquivo\/?(\w+)?/);
  if (m) abrir(m[1] || 'devocional');
  semCapa.forEach((idLivro, n) => setTimeout(() => buscarCapa(idLivro), 1500 + n * 700));
})();
