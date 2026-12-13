/* Café 3D: o copo (Three.js, por CDN com versão fixa no importmap do index.html) sobre a
   mesa do café (cafe3d.js). Mesma interface do copo 2D — setBebida, setNivel, pular —
   + ativo(bool), arrastou(), tocar(x, y), noCopo(x, y), ondeCopo() e setEntrada(p).

   A cena ocupa a tela inteira. A câmera enquadra o copo no espaço livre do meio da
   tela (opção `zona`, um elemento do HTML): mede a zona e calcula a distância e o
   deslocamento (setViewOffset) para o copo caber ali. Três enquadramentos, com
   transição suave: parado, rodando (mais perto) e pausa (mais longe, mostra o café).
   Entrada (entrada.js): setEntrada(p) com p de 0 (na rua, vendo a banca inteira, banca3d.js)
   a 1 (o enquadramento normal); setEntrada(null) quando acaba.

   Bebidas (copo de plástico para viagem com tampa em domo): Matcha gelado (leite + matcha
   marmorizados, gelo), Matcha com morango (purê de morango no fundo, morango na tampa),
   Bubble tea (chá com leite e listras de açúcar mascavo, pérolas que sobem, canudo grosso).

   Bateria do iPhone: NÃO existe loop contínuo. Um quadro só é desenhado quando algo muda
   (nível, pulo, giro, hora do dia, tema). A chuva na janela é a exceção: enquanto ela
   está ligada, a cena anda a ~20 quadros por segundo.
   Gestos: arrastar na horizontal gira o copo (ângulo limitado); na vertical rola a página
   no celular (touch-action: pan-y) e inclina a câmera no computador. */

import * as THREE from "three";
import { cols } from "./efeitos.js";
import { criarCafe } from "./cafe3d.js";
import { criarBanca, CHAO } from "./banca3d.js";

/* Copo de plástico para viagem (como nas referências): boca larga com aba, degraus no pé
   e perto da boca, tampa em domo e gotinhas de condensação. O líquido
   tem textura marmorizada pixelada com as camadas FIXAS na altura do copo: ao encher,
   aparece primeiro o leite e depois o matcha "despejado" por cima. */
const H = 2.7;          // altura do copo (sem a tampa)
const RB = 0.72;        // raio no fundo
const RT = 1.0;         // raio na boca
const BASE = 0.12;      // fundo de plástico
const TOPO = 2.5;       // altura máxima do líquido
const DOMO = 0.46;      // altura da tampa em domo
const reta = (y) => RB + (RT - RB) * (y / H);   // raio de fora na altura y
const raio = (y) => reta(y) - 0.03;              // raio do líquido na altura y
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;

/* ---------- Cores em sRGB para desenhar nas texturas (canvas) ---------- */
function rgb(hex) {
  const h = String(hex || "#888888").trim().replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mistura(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
/* Textura pequena desenhada num canvas, pixelada (NearestFilter), redesenhável. */
function texCanvas(w, h, desenhar) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  tex.redesenhar = function () { desenhar(cv.getContext("2d"), w, h); tex.needsUpdate = true; };
  return tex;
}

/* ---------- Mármore das bebidas ----------
   u = volta no copo (0–1, emenda sem costura), v = altura (0 = fundo, 1 = cheio). */
function onda(u, v) { return 0.03 * Math.sin(TAU * 2 * u + 1.3) + 0.018 * Math.sin(TAU * 5 * u + v * 9) + 0.01 * Math.sin(TAU * 9 * u + v * 21); }
function fita(u, v) { return Math.sin(v * 46 + 5 * Math.sin(TAU * 3 * u) + 3 * Math.sin(TAU * u + v * 7)); }
/* lista = [[limite, cor], …] de baixo para cima; perto de cada limite as duas cores se entrelaçam em fitas. */
function camadas(u, v, lista, larg) {
  const vv = v + onda(u, v);
  for (let i = 0; i < lista.length - 1; i++) {
    const lim = lista[i][0];
    if (vv < lim - larg) return lista[i][1];
    if (vv < lim + larg) {
      const t = (vv - (lim - larg)) / (2 * larg);
      return (2 * t - 1) * 1.6 + fita(u, v) > 0 ? lista[i + 1][1] : lista[i][1];
    }
  }
  return lista[lista.length - 1][1];
}
function corBebida(bebida, u, v, x, y) {
  const leite = rgb(cols.cup), matcha = rgb(cols.matcha), fundoM = rgb(cols["matcha-deep"]);
  if (bebida === "boba") {
    const cha = mistura(rgb(cols.tea), leite, 0.25), mascavo = rgb(cols.cinn), escuro = mistura(rgb(cols.cinn), rgb(cols.pearl), 0.4);
    if (v < 0.08 + onda(u, v) * 0.6) return escuro;
    const tigre = Math.sin(TAU * 4 * u + v * 5 + 2 * Math.sin(v * 9 + TAU * u));
    if (v < 0.85 && tigre > 0.45 + v * 0.55) return v < 0.35 ? escuro : mascavo; // listras de açúcar mascavo
    return cha;
  }
  if (bebida === "morango") {
    const pure = mistura(rgb(cols.jam), rgb(cols.rose), 0.45);
    const c = camadas(u, v, [[0.2, pure], [0.5, leite], [2, matcha]], 0.07);
    if (c === pure && (x * 7 + y * 13) % 23 === 0) return rgb(cols.jam2); // sementinhas
    return c;
  }
  const c = camadas(u, v, [[0.44, leite], [2, matcha]], 0.12);
  if (c === matcha && v > 0.62 && fita(u * 2 + 0.3, v * 0.7) > 0.86) return mistura(matcha, fundoM, 0.22); // veios mais escuros
  return c;
}

export function criar(canvas, { aoFalhar, zona, bebida: bebidaInicial = "matcha" } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); // tela cheia: poupa bateria
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (aoFalhar) aoFalhar(); });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 200);
  let bebida = bebidaInicial;

  /* ---------- Texturas ---------- */
  const marmore = texCanvas(48, 128, function (c, w, h) {
    const img = c.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cor = corBebida(bebida, x / w, 1 - (y + 0.5) / h, x, y);
      const f = 1 + (((x * 73 + y * 151) % 7) / 7 - 0.5) * 0.07; // granulado de pixel
      const i = (y * w + x) * 4;
      d[i] = limitar(cor[0] * f, 0, 255); d[i + 1] = limitar(cor[1] * f, 0, 255); d[i + 2] = limitar(cor[2] * f, 0, 255); d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  });
  marmore.wrapS = THREE.RepeatWrapping;
  const gotas = texCanvas(64, 64, function (c, w, h) { // condensação: gotinhas brancas com sombra
    c.clearRect(0, 0, w, h);
    let s = 9; const r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 30; i++) {
      const x = Math.floor(r() * w), y = Math.floor(r() * h), g = r() < 0.25;
      c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(x, y, 1, g ? 3 : 2);
      c.fillStyle = "rgba(60,80,70,.28)"; c.fillRect(x + 1, y + 1, 1, g ? 3 : 2);
    }
  });
  gotas.wrapS = gotas.wrapT = THREE.RepeatWrapping; gotas.repeat.set(4, 3);

  /* ---------- Materiais (cores vêm do tema) ---------- */
  const plasticoMat = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.2, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false });
  const tampaMat = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.28, shininess: 160, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false });
  const gotasMat = new THREE.MeshBasicMaterial({ map: gotas, transparent: true, depthWrite: false });
  const contornoMat = new THREE.MeshBasicMaterial();
  const brilhoMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  const sombraMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
  const liquidoMat = new THREE.MeshLambertMaterial({ map: marmore });
  const superficieMat = new THREE.MeshLambertMaterial();
  const geloMat = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.72, shininess: 100, specular: 0xffffff });
  const geloBordaMat = new THREE.LineBasicMaterial();
  const morangoMat = new THREE.MeshLambertMaterial(), folhaMat = new THREE.MeshLambertMaterial(), pintaMat = new THREE.MeshBasicMaterial();
  const perolaMat = new THREE.MeshPhongMaterial({ shininess: 70 }), canudoMat = new THREE.MeshLambertMaterial();

  /* ---------- Copo (gira com o dedo) ---------- */
  const copo = new THREE.Group(); scene.add(copo);
  const perfil = [
    [0.001, 0.03], [RB - 0.1, 0.03], [RB - 0.06, 0], [RB - 0.01, 0],   // fundo com rebaixo
    [RB + 0.005, 0.16], [reta(0.2) + 0.03, 0.2],                        // degrau do pé
    [reta(1.95) + 0.03, 1.95], [reta(2.02) + 0.05, 2.02],                // degrau perto da boca
    [RT + 0.02, H - 0.02], [RT + 0.06, H], [RT + 0.06, H + 0.05], [RT + 0.01, H + 0.05],
  ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  const plastico = new THREE.Mesh(new THREE.LatheGeometry(perfil, 64), plasticoMat);
  plastico.renderOrder = 3; copo.add(plastico);
  const condensacao = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(reta(0.3) + 0.045, 0.3), new THREE.Vector2(reta(1.9) + 0.045, 1.9)], 64), gotasMat);
  condensacao.renderOrder = 4; copo.add(condensacao);

  const liquido = new THREE.Mesh(new THREE.BufferGeometry(), liquidoMat); copo.add(liquido);
  const superficie = new THREE.Mesh(new THREE.BufferGeometry(), superficieMat); copo.add(superficie);

  /* Tampa em domo, com a aba e o furinho */
  const tampa = new THREE.Group(); tampa.position.y = H + 0.05; copo.add(tampa);
  const domo = new THREE.Mesh(new THREE.SphereGeometry(RT + 0.06, 48, 14, 0, TAU, 0, Math.PI / 2), tampaMat);
  domo.scale.y = DOMO / (RT + 0.06); domo.renderOrder = 5; tampa.add(domo);
  const abaTampa = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.07, 0.035, 8, 64), tampaMat);
  abaTampa.rotation.x = Math.PI / 2; abaTampa.renderOrder = 5; tampa.add(abaTampa);
  const furo = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.07, 20), tampaMat);
  furo.position.y = DOMO - 0.01; furo.renderOrder = 5; tampa.add(furo);

  /* Gelo (matcha e morango), boiando na superfície */
  const geloGeo = new THREE.BoxGeometry(0.34, 0.31, 0.34), geloBordas = new THREE.EdgesGeometry(geloGeo);
  const GELOS = [{ x: -0.34, z: 0.1, o: 0, r: -0.21 }, { x: 0.03, z: -0.3, o: 0.05, r: 0.14 }, { x: 0.33, z: 0.14, o: 0.1, r: -0.09 }, { x: -0.04, z: 0.36, o: 0.03, r: 0.3 }];
  const gelos = GELOS.map(function (g) {
    const m = new THREE.Mesh(geloGeo, geloMat);
    m.add(new THREE.LineSegments(geloBordas, geloBordaMat));
    m.position.set(g.x, BASE + 0.18, g.z); m.rotation.set(g.r * 0.6, g.r * 4, g.r);
    m.renderOrder = 1; copo.add(m); return m;
  });

  /* Morango em cima da tampa (matcha com morango) */
  const morango = new THREE.Group(); copo.add(morango);
  const corpo = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.3), new THREE.Vector2(0.1, -0.24), new THREE.Vector2(0.19, -0.08),
    new THREE.Vector2(0.21, 0.06), new THREE.Vector2(0.15, 0.15), new THREE.Vector2(0.001, 0.17)], 16), morangoMat);
  morango.add(corpo);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), folhaMat);
    f.position.set(Math.cos(a) * 0.09, 0.17, Math.sin(a) * 0.09);
    f.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); morango.add(f);
  }
  [[0.5, -0.05], [1.6, 0.02], [2.6, -0.15], [3.6, -0.02], [4.6, -0.12], [5.6, 0.04]].forEach(function (p) {
    const r = p[1] > -0.1 ? 0.2 : 0.15;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 4, 3), pintaMat);
    m.position.set(Math.cos(p[0]) * r, p[1], Math.sin(p[0]) * r); morango.add(m);
  });
  const MORANGO_Y = H + 0.05 + DOMO * 0.78;
  morango.position.set(0.3, MORANGO_Y, 0.2); morango.rotation.set(0.3, 0, -0.55); morango.scale.setScalar(1.25);

  /* Pérolas do bubble tea (sobem com o nível) */
  const PEROLAS = [];
  [[8, 0.5, 0.11], [6, 0.33, 0.31], [3, 0.18, 0.5]].forEach(function (camada, k) {
    for (let i = 0; i < camada[0]; i++) {
      const a = i / camada[0] * TAU + k * 0.5;
      PEROLAS.push({ x: Math.cos(a) * camada[1], z: Math.sin(a) * camada[1], y: BASE + camada[2], sobe: 0.3 + ((i * 37 + k * 11) % 10) / 10 });
    }
  });
  const perolas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 10), perolaMat, PEROLAS.length);
  copo.add(perolas);
  const mtx = new THREE.Matrix4();

  /* Canudo grosso, atravessando o furinho da tampa */
  const canudo = (function () {
    const a = new THREE.Vector3(0.3, BASE + 0.05, 0.08), furoTopo = new THREE.Vector3(0, H + 0.05 + DOMO, 0);
    const d = new THREE.Vector3().subVectors(furoTopo, a);
    const b = a.clone().addScaledVector(d, (H + 1.2 - a.y) / d.y);
    const dd = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, dd.length(), 14), canudoMat);
    m.position.copy(a).addScaledVector(dd, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize());
    copo.add(m); return m;
  })();

  /* ---------- Contorno e brilho (fixos em relação à câmera, como no desenho 2D) ---------- */
  const frente = new THREE.Group(); scene.add(frente);
  function tubo(a, b, r, mat) {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    frente.add(m); return m;
  }
  tubo(new THREE.Vector3(-RB, 0.02, 0), new THREE.Vector3(-(RT + 0.02), H, 0), 0.022, contornoMat);
  tubo(new THREE.Vector3(RB, 0.02, 0), new THREE.Vector3(RT + 0.02, H, 0), 0.022, contornoMat);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.07, 0.024, 8, 72), contornoMat);
  aro.rotation.x = Math.PI / 2; aro.position.y = H + 0.05; frente.add(aro);
  const aroFundo = new THREE.Mesh(new THREE.TorusGeometry(RB, 0.022, 8, 72), contornoMat);
  aroFundo.rotation.x = Math.PI / 2; aroFundo.position.y = 0.02; frente.add(aroFundo);
  const arco = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.06, 0.022, 6, 48, Math.PI), contornoMat); // silhueta do domo
  arco.scale.y = DOMO / (RT + 0.06); arco.position.y = H + 0.05; frente.add(arco);
  const ang = -2.25; // brilho do lado esquerdo-frente
  tubo(new THREE.Vector3(Math.cos(ang) * (RB + 0.05), 0.4, -Math.sin(ang) * (RB + 0.05)),
       new THREE.Vector3(Math.cos(ang) * (RT - 0.02), 2.3, -Math.sin(ang) * (RT - 0.02)), 0.035, brilhoMat).renderOrder = 6;
  /* Alvo invisível um pouco maior que o copo: só um toque nele faz o conteúdo pular */
  const alvoCopo = new THREE.Mesh(new THREE.CylinderGeometry(RT + 0.2, RB + 0.2, H + DOMO + 0.4, 12), new THREE.MeshBasicMaterial());
  alvoCopo.position.y = (H + DOMO) / 2; alvoCopo.visible = false; scene.add(alvoCopo);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), sombraMat);
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.005; scene.add(sombra);

  /* ---------- Estado ---------- */
  let alvo = 0, nivel = 0;        // nível pedido pelo timer / nível desenhado (suaviza saltos grandes)
  let j = 0, v = 0;               // mola do pulo
  let az = 0.12, inc = 0, vaz = 0; // giro do copo, inclinação extra (mouse), inércia do giro
  let ligado = true, raf = 0, espera = 0, tAnt = 0, topoDesenhado = -1;
  const cafe = criarCafe(scene, function () { pedir(); }); // balcão, parede, janela, vela, luzes
  const banca = criarBanca(scene, function () { pedir(); }); // a banca por fora, a rua e o céu
  let entradaP = null; // progresso da entrada (null = já entrou)
  banca.entrada(null); // sem entrada (ex.: 3D ligado depois em Ajustes), a fachada fica escondida

  function cores() {
    plasticoMat.color.set(cols.cup); tampaMat.color.set(cols.cup);
    contornoMat.color.set(cols.glass); geloBordaMat.color.set(cols.glass);
    geloMat.color.set(cols.cup); sombraMat.color.set(cols["cup-shadow"]);
    morangoMat.color.set(cols.jam); folhaMat.color.set(cols.leaf); pintaMat.color.set(cols.cup);
    perolaMat.color.set(cols.pearl); canudoMat.color.set(cols.rose);
    marmore.redesenhar(); gotas.redesenhar();
    cafe.cores();
    topoDesenhado = -1;
  }

  function mostrarBebida() {
    const boba = bebida === "boba";
    gelos.forEach(function (m) { m.visible = !boba; });
    morango.visible = bebida === "morango";
    perolas.visible = canudo.visible = boba;
    // Chá com leite levemente transparente: as pérolas e o canudo aparecem por dentro
    [liquidoMat, superficieMat].forEach(function (m) { m.transparent = boba; m.opacity = boba ? 0.74 : 1; m.needsUpdate = true; });
    marmore.redesenhar();
    topoDesenhado = -1;
  }

  /* Cor da superfície (o que se vê de cima) conforme até onde o copo encheu. */
  function corSuperficie(frac) {
    if (bebida === "boba") return mistura(rgb(cols.tea), rgb(cols.cup), 0.35);
    const espuma = mistura(rgb(cols.foam), rgb(cols.matcha), 0.35);
    if (bebida === "morango") return frac < 0.2 ? mistura(rgb(cols.jam), rgb(cols.rose), 0.45) : frac < 0.52 ? rgb(cols.cup) : espuma;
    return frac < 0.46 ? rgb(cols.cup) : espuma;
  }

  /* Cilindro do líquido até a altura `topo`. A textura de mármore é fixa na altura do copo:
     o cilindro mostra só a parte de baixo dela (repeat.y = quanto já encheu). */
  function desenharLiquido(topo) {
    if (Math.abs(topo - topoDesenhado) < 0.0008) return;
    topoDesenhado = topo;
    const alt = topo - BASE;
    if (alt < 0.01) { liquido.visible = superficie.visible = false; return; }
    liquido.visible = superficie.visible = true;
    const frac = alt / (TOPO - BASE);
    liquido.geometry.dispose(); liquido.geometry = new THREE.CylinderGeometry(raio(topo), raio(BASE), alt, 48, 1, true);
    liquido.position.y = BASE + alt / 2;
    marmore.repeat.set(1, Math.min(1, frac));
    superficie.geometry.dispose(); superficie.geometry = new THREE.CircleGeometry(raio(topo), 40);
    superficie.rotation.x = -Math.PI / 2; superficie.position.y = topo;
    const c = corSuperficie(frac);
    superficieMat.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
  }

  function atualizar() {
    const cheio = nivel > 0.02 ? 1 : 0;
    const topo = limitar(BASE + nivel * (TOPO - BASE) + j * 0.22 * cheio, BASE, H - 0.06);
    desenharLiquido(topo);
    const pisoGelo = BASE + 0.17;
    gelos.forEach(function (m, i) {
      const g = GELOS[i];
      m.position.y = limitar(topo - 0.06 + g.o, pisoGelo, H - 0.1) + j * 0.3 * (1 + i * 0.25);
      m.rotation.z = g.r + j * 0.6 * (i % 2 ? 1 : -1);
    });
    if (perolas.visible) {
      PEROLAS.forEach(function (p, i) {
        const y = Math.max(p.y, Math.min(p.y + nivel * p.sobe, topo - 0.14)) + j * 0.12 * (i % 3 + 1) * cheio;
        mtx.makeTranslation(p.x, y, p.z); perolas.setMatrixAt(i, mtx);
      });
      perolas.instanceMatrix.needsUpdate = true;
    }
    morango.position.y = MORANGO_Y + Math.max(0, j) * 0.25; morango.rotation.x = 0.3 + j * 0.4;
    copo.rotation.y = az;
    if (entradaP !== null) { posicionarEntrada(); return; }
    if (!cam) return;
    const elv = cam.el + inc;
    camera.position.set(0, FOCO_Y + cam.d * Math.sin(elv), cam.d * Math.cos(elv));
    camera.lookAt(0, FOCO_Y, 0);
    camera.setViewOffset(larg, alt, cam.ox, cam.oy, larg, alt); // copo no centro da zona
  }

  /* Entrada: a câmera começa na calçada, de frente, vendo a banca inteira (com espaço para o
     título em cima) e anda em linha reta até o enquadramento normal do copo. */
  const ini = new THREE.Vector3(), fim = new THREE.Vector3(), olhoIni = new THREE.Vector3(), olhoFim = new THREE.Vector3();
  function suave(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function posicionarEntrada() {
    const asp = larg / alt;
    const visH = Math.max(24, 16 / asp); // altura do mundo na tela: no celular a banca ocupa a largura toda
    const d0 = visH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const cy = CHAO + 0.3 * visH; // a calçada fica no quinto de baixo da tela; o céu de cima é do título
    ini.set(0, cy, d0); olhoIni.set(0, cy, 0);
    const t = cam ? suave(limitar(entradaP, 0, 1)) : 0;
    let ox = 0, oy = 0;
    if (cam) {
      fim.set(0, FOCO_Y + cam.d * Math.sin(cam.el), cam.d * Math.cos(cam.el)); olhoFim.set(0, FOCO_Y, 0);
      ox = cam.ox * t; oy = cam.oy * t;
    }
    camera.position.copy(ini).lerp(fim, t);
    camera.lookAt(olhoIni.lerp(olhoFim, t));
    camera.setViewOffset(larg, alt, ox, oy, larg, alt);
  }

  /* ---------- Enquadramento ----------
     f = altura do mundo (em unidades da cena) que cabe na altura da zona: menor = copo maior.
     O copo com a tampa tem ~3,2 de altura; 3,75 deixa ele com ~85% da zona. el = ângulo da câmera
     (baixo = mais de frente: aparece mais parede e menos mesa). */
  const FOCO_Y = 1.5; // a câmera olha para o meio do copo (com a tampa)
  const ENQ = {
    parado:       { f: 3.75, el: 0.17 },
    rodando:      { f: 3.55, el: 0.12 },
    pausa:        { f: 5.0,  el: 0.24 },
    pausaRodando: { f: 4.5,  el: 0.2 },
  };
  let larg = 1, alt = 1, cam = null, alvoCam = null, medirAte = 0;
  function estadoTela() {
    const rod = document.body.classList.contains("rodando");
    const foco = (document.body.dataset.modo || "foco") === "foco";
    return foco ? (rod ? "rodando" : "parado") : (rod ? "pausaRodando" : "pausa");
  }
  function calcularAlvo() {
    if (!zona || !larg) return null;
    const z = zona.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    const zh = Math.max(140, z.height), e = ENQ[estadoTela()];
    const visivel = e.f * alt / zh; // altura do mundo que cabe na tela inteira, no copo
    return {
      d: visivel / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))),
      ox: larg / 2 - (z.left - c.left + z.width / 2),
      oy: alt / 2 - (z.top - c.top + zh * 0.5),
      el: e.el,
    };
  }
  /* Enquanto a página muda de layout (as transições levam ~0,6 s), mede a zona a cada quadro. */
  function remedir(ms) { medirAte = Math.max(medirAte, performance.now() + ms); pedir(); }
  /** Aproxima a câmera do alvo; true enquanto ainda está andando. */
  function andarCamera(dt) {
    if (performance.now() < medirAte || !alvoCam) alvoCam = calcularAlvo() || alvoCam;
    if (!alvoCam) return false;
    if (!cam) { cam = Object.assign({}, alvoCam); return false; }
    const k = 1 - Math.pow(0.0015, dt); // ~0,7 s para chegar
    let longe = false;
    ["d", "ox", "oy", "el"].forEach(function (p) {
      const dif = alvoCam[p] - cam[p], tol = p === "el" ? 0.0005 : p === "d" ? 0.005 : 0.3;
      if (Math.abs(dif) < tol) cam[p] = alvoCam[p]; else { cam[p] += dif * k; longe = true; }
    });
    return longe || performance.now() < medirAte;
  }

  function quadro(t) {
    raf = 0; espera = 0;
    const dt = tAnt ? Math.min(0.06, (t - tAnt) / 1000) : 1 / 60; tAnt = t;
    let mexendo = false;
    const dif = alvo - nivel;
    if (Math.abs(dif) < 0.004) nivel = alvo; else { nivel += dif * Math.min(1, dt * 6); mexendo = true; }
    if (Math.abs(j) > 0.0005 || Math.abs(v) > 0.005) { v += (-90 * j - 7 * v) * dt; j += v * dt; mexendo = true; } else { j = 0; v = 0; }
    if (!arrastando && Math.abs(vaz) > 0.01) { az = limitar(az + vaz * dt, -1.2, 1.2); vaz *= Math.pow(0.04, dt); mexendo = true; }
    const cena = Math.max(cafe.animar(dt), banca.animar(dt)); // 0 = parada, 1 = devagar (chuva, entrada), 2 = rápida
    if (andarCamera(dt)) mexendo = true;
    atualizar();
    renderer.render(scene, camera);
    if (mexendo || cena === 2) pedir();
    else if (cena === 1) { if (ligado && !espera) espera = setTimeout(pedir, 50); } // ~20 quadros/s só com chuva
    else tAnt = 0;
  }
  function pedir() { if (ligado && !raf) { if (espera) { clearTimeout(espera); espera = 0; } raf = requestAnimationFrame(quadro); } }

  /* ---------- Tamanho e tema ---------- */
  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    larg = w; alt = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    remedir(300);
  }
  new ResizeObserver(medir).observe(canvas);
  if (zona) new ResizeObserver(function () { remedir(300); }).observe(zona);
  // começou/pausou/trocou de modo: o layout muda e a câmera vai para o novo enquadramento
  new MutationObserver(function () { remedir(900); }).observe(document.body, { attributes: true, attributeFilter: ["class", "data-modo"] });
  document.addEventListener("matcha:tema", function () { cores(); pedir(); });
  cores(); mostrarBebida();

  /* ---------- Gestos ---------- */
  let arrastando = false, moveu = false, x0 = 0, y0 = 0, az0 = 0, inc0 = 0, xAnt = 0, tMov = 0;
  canvas.addEventListener("pointerdown", function (e) {
    arrastando = true; moveu = false; vaz = 0;
    x0 = xAnt = e.clientX; y0 = e.clientY; az0 = az; inc0 = inc; tMov = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!arrastando) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 6 || (e.pointerType === "mouse" && Math.abs(dy) > 6)) moveu = true;
    if (!moveu) return;
    az = limitar(az0 + dx * 0.012, -1.2, 1.2);
    if (e.pointerType === "mouse") inc = limitar(inc0 + dy * 0.006, -0.2, 0.35);
    const agora = performance.now(), dtm = Math.max(1, agora - tMov);
    vaz = (e.clientX - xAnt) * 0.012 / (dtm / 1000); xAnt = e.clientX; tMov = agora;
    pedir();
  });
  function soltar() {
    if (!arrastando) return;
    arrastando = false;
    if (performance.now() - tMov > 80) vaz = 0; // parou antes de soltar: sem inércia
    vaz = limitar(vaz, -6, 6); pedir();
  }
  canvas.addEventListener("pointerup", soltar);
  canvas.addEventListener("pointercancel", function () { soltar(); vaz = 0; });
  canvas.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); az = limitar(az + (e.key === "ArrowLeft" ? -0.25 : 0.25), -1.2, 1.2); pedir();
    }
  });
  const raycaster = new THREE.Raycaster(), ponteiro = new THREE.Vector2(), meio = new THREE.Vector3();
  function mirar(x, y) {
    const r = canvas.getBoundingClientRect(); if (!r.width) return false;
    ponteiro.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ponteiro, camera); return true;
  }

  atualizar(); medir();

  return {
    setBebida: function (d) { bebida = d; mostrarBebida(); pedir(); },
    setNivel: function (n) { alvo = limitar(n, 0, 1); if (topoDesenhado < 0) nivel = alvo; pedir(); },
    pular: function () { v += 5.5; pedir(); },
    /** true se o último toque foi um arraste (aí o toque não faz o copo pular). */
    arrastou: function () { return moveu; },
    /** Toque num objeto do café (ex.: a vela). true = já tratado, o copo não pula. */
    tocar: function (x, y) { return mirar(x, y) && cafe.tocar(raycaster); },
    /** true se o ponto (x, y) da tela cai em cima do copo. */
    noCopo: function (x, y) { return mirar(x, y) && raycaster.intersectObject(alvoCopo).length > 0; },
    /** Onde o meio do copo está na tela agora (para os brilhos). */
    ondeCopo: function () {
      const r = canvas.getBoundingClientRect();
      meio.set(0, FOCO_Y, 0).project(camera);
      return { x: r.left + (meio.x + 1) / 2 * r.width, y: r.top + (1 - meio.y) / 2 * r.height };
    },
    /** Entrada: p de 0 (na rua) a 1 (no copo); null = acabou, volta ao enquadramento normal. */
    setEntrada: function (p) { entradaP = p === null ? null : limitar(p, 0, 1); banca.entrada(entradaP); pedir(); },
    ativo: function (on) { ligado = on; if (on) { medir(); pedir(); } else if (espera) { clearTimeout(espera); espera = 0; } },
  };
}
