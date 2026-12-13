/* A banca de pães e flores, por fora: rua, céu da hora do dia, toldo listrado com babado,
   placa, varal de luzinhas, pães no balcão, baldes de flores, lousa, cachorrinho, árvores e nuvens.
   É o cenário da entrada: a câmera começa na rua, vendo a banca inteira, e entra até o copo.

   Estilo diorama: as coisas são "cartões" de pixel art (planos com textura pixelada desenhada
   em canvas, com contorno), em pé dentro da cena 3D. Nenhum arquivo de imagem.
   O balcão e a parede do fundo da banca ficam no cafe3d.js (são a mesa e a parede do café). */

import * as THREE from "three";
import { texPixel, rnd } from "./cafe3d.js";
import { CEUS, periodo, aoMudarPeriodo } from "./ceu.js";

export const CHAO = -3.2;   // a calçada (o tampo do balcão fica em y = 0)
const PPU = 12;             // pixels de textura por unidade da cena nos cartões
const TAU = Math.PI * 2;

/* Cores fixas da banca (não mudam com o tema claro/escuro; a noite vem da luz). */
const C = {
  pao: "#d89a52", paoClaro: "#f0c47e", paoEsc: "#a8642a", creme: "#fbf3dc", acucar: "#fffdf3",
  cesto: "#c08a52", cestoEsc: "#8a5a34", madeira: "#9a6a42",
  verde: "#2f5d1e", verdeEsc: "#1f3d1c", folha: "#5c8f3a", folhaClara: "#8fb339",
  rosa: "#e98aa0", rosaEsc: "#c25a70", vermelho: "#d9435f", amarelo: "#f4cf4e", miolo: "#7a4a24",
  lilas: "#9b7fd0", lilasClaro: "#c3aef0", branco: "#fffdf3",
  balde: "#9fb7b6", baldeEsc: "#6f8a8a", baldeClaro: "#c9dbd8", terracota: "#c9744a", terracotaEsc: "#9a5234",
  lousa: "#2c3b2a", giz: "#eef0d0", contorno: "#3b2a1e",
  cao: "#f8e7c8", caoSombra: "#e4c59a", orelha: "#a8642a", nariz: "#2e211a", coleira: "#2f5f63", plaquinha: "#f0c46a",
  calcada: "#d8d0bb", calcadaJunta: "#bfb59c", grama: "#7fa650", gramaEsc: "#6a9142",
};

/* ---------- Pincel de pixel art ---------- */
function pincel(c) {
  const p = {
    ret: function (x, y, w, h, cor) { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    pt: function (x, y, cor) { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), 1, 1); },
    elipse: function (cx, cy, rx, ry, cor) {
      c.fillStyle = cor;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) c.fillRect(x, y, 1, 1);
      }
    },
    linha: function (x0, y0, x1, y1, esp, cor) {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
      for (let i = 0; i <= n; i++) { const t = i / n; p.elipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, esp / 2, esp / 2, cor); }
    },
  };
  return p;
}
/* Contorno de 1 pixel em volta de tudo o que foi desenhado (cara de pixel art). */
function contornar(c, w, h, cor) {
  const img = c.getImageData(0, 0, w, h), d = img.data, k = new THREE.Color(cor), marcar = [];
  const cheio = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!cheio(x, y) && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) marcar.push((y * w + x) * 4);
  }
  marcar.forEach(function (i) { d[i] = k.r * 255; d[i + 1] = k.g * 255; d[i + 2] = k.b * 255; d[i + 3] = 255; });
  c.putImageData(img, 0, 0);
}
/* Cartão em pé: w×h pixels, com a base no ponto de origem. `quadros` > 1 = vários quadros
   lado a lado no canvas (animação: troca o offset da textura). */
function cartao(w, h, desenhar, opc) {
  const o = Object.assign({ ppu: PPU, contorno: C.contorno, quadros: 1, luz: true }, opc);
  const tex = texPixel(w * o.quadros, h, function (c) {
    c.clearRect(0, 0, w * o.quadros, h);
    for (let q = 0; q < o.quadros; q++) { c.save(); c.translate(q * w, 0); desenhar(pincel(c), w, h, q); c.restore(); }
    if (o.contorno) contornar(c, w * o.quadros, h, o.contorno);
  });
  tex.repeat.x = 1 / o.quadros;
  tex.redesenhar();
  const geo = new THREE.PlaneGeometry(w / o.ppu, h / o.ppu); geo.translate(0, h / o.ppu / 2, 0);
  const Mat = o.luz ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
  const m = new THREE.Mesh(geo, new Mat({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.userData.tex = tex;
  return m;
}

/* Textura pixelada já desenhada. */
function tp(w, h, desenhar, repetir) { const t = texPixel(w, h, desenhar, repetir); t.redesenhar(); return t; }

/* ---------- Desenhos ---------- */
function baguete(p, x0, y0, x1, y1) {
  p.linha(x0, y0, x1, y1, 4, C.pao);
  [0.22, 0.42, 0.62, 0.82].forEach(function (t) { p.ret(x0 + (x1 - x0) * t - 1, y0 + (y1 - y0) * t, 2, 1, C.paoClaro); });
}
function cestoDeBaguetes(p) {
  baguete(p, 7, 16, 11, 2); baguete(p, 14, 17, 15, 1); baguete(p, 20, 16, 23, 3);
  for (let y = 13; y < 23; y++) {
    const ins = (y - 13) * 0.4;
    for (let x = Math.round(2 + ins); x < Math.round(28 - ins); x++) p.pt(x, y, (x + (y >> 1) * 2) % 4 === 0 || y % 3 === 0 ? C.cestoEsc : C.cesto);
  }
  p.ret(1, 12, 28, 2, C.cestoEsc);
}
function paesRedondos(p) {
  p.ret(0, 11, 28, 3, C.madeira);
  p.elipse(7.5, 8, 6.5, 4.5, C.paoEsc); p.elipse(7.5, 7.5, 6, 4, C.pao);
  p.linha(4, 6, 10, 5, 1, C.paoClaro); p.linha(5, 8.5, 11, 7.5, 1, C.paoClaro);
  p.elipse(19.5, 7, 7.5, 5.5, C.paoEsc); p.elipse(19.5, 6.5, 7, 5, C.pao);
  p.linha(16, 4, 23, 9, 1, C.paoClaro); p.linha(16, 9, 23, 4, 1, C.paoClaro);
  p.pt(17, 3, C.acucar); p.pt(6, 4, C.acucar);
}
function croissants(p) {
  p.elipse(13, 12, 12.5, 2, C.creme);
  [[5, 9, 2.4, 2], [8.5, 7.2, 3, 2.7], [13, 6.4, 3.4, 3.2], [17.5, 7.2, 3, 2.7], [21, 9, 2.4, 2]].forEach(function (b, i) {
    p.elipse(b[0], b[1], b[2], b[3], i % 2 ? C.paoEsc : C.pao);
    p.elipse(b[0], b[1] - 0.6, b[2] - 0.8, b[3] - 0.9, i % 2 ? C.pao : C.paoClaro);
  });
}
function rolinhosDeCanela(p) {
  p.ret(3, 16, 20, 1, C.creme); p.ret(10, 17, 6, 1, C.creme); p.ret(8, 18, 10, 1, C.creme);
  [[7, 11.5], [19, 11.5], [13, 6.5]].forEach(function (r) {
    p.elipse(r[0], r[1], 4.6, 4.6, C.pao); p.elipse(r[0], r[1], 3.4, 3.4, C.paoEsc);
    p.elipse(r[0] + 0.3, r[1], 2.4, 2.4, C.pao); p.elipse(r[0] + 0.5, r[1], 1.2, 1.2, C.paoEsc);
    p.ret(r[0] - 2, r[1] - 4, 3, 1, C.acucar); p.pt(r[0] + 2, r[1] - 3, C.acucar);
  });
}
function vasinho(p) {
  p.linha(6, 12, 3, 4, 1, C.folha); p.linha(6, 12, 6, 2, 1, C.folha); p.linha(6, 12, 9, 5, 1, C.folha);
  p.elipse(3, 4, 2, 2, C.rosa); p.pt(3, 4, C.amarelo);
  p.elipse(6, 2.5, 2, 2, C.amarelo); p.pt(6, 2, C.miolo);
  p.elipse(9, 5, 2, 2, C.branco); p.pt(9, 5, C.amarelo);
  p.elipse(6, 15, 3.5, 4, C.coleira); p.ret(4, 11, 4, 2, C.coleira); p.pt(4, 14, C.baldeClaro);
}
/* Balde de zinco com flores: tipo = "tulipa" | "margarida" | "girassol" | "lavanda". */
function balde(tipo) {
  return function (p) {
    const pontas = [[4, 7], [9, 3], [14, 6], [17, 10], [7, 11], [12, 9], [3, 13]];
    pontas.forEach(function (q) { p.linha(10, 19, q[0], q[1], 1, C.folha); });
    p.linha(10, 19, 5, 14, 2, C.folha); p.linha(10, 19, 16, 13, 2, C.folhaClara); // folhas
    pontas.forEach(function (q, i) {
      const [x, y] = q;
      if (tipo === "tulipa") { p.elipse(x, y, 2, 2.6, i % 3 ? C.rosa : C.vermelho); p.pt(x, y - 2, i % 3 ? C.rosaEsc : C.rosa); p.pt(x - 1, y - 1, C.branco); }
      else if (tipo === "margarida") { p.elipse(x, y, 2.6, 2.6, C.branco); p.ret(x - 1, y - 1, 2, 2, C.amarelo); }
      else if (tipo === "girassol") { if (i % 2 === 0) { p.elipse(x, y, 3.2, 3.2, C.amarelo); p.elipse(x, y, 1.5, 1.5, C.miolo); } else { p.elipse(x, y, 2.2, 2.2, C.amarelo); p.pt(x, y, C.miolo); } }
      else { for (let k = 0; k < 5; k++) p.ret(x - (k % 2), y - 2 + k, 2, 1, k % 2 ? C.lilasClaro : C.lilas); }
    });
    for (let y = 18; y < 28; y++) { const ins = (y - 18) * 0.25; p.ret(3 + ins, y, 14 - 2 * ins, 1, y === 21 || y === 25 ? C.baldeEsc : C.balde); }
    p.ret(2, 17, 16, 1, C.baldeClaro); p.ret(4, 19, 1, 8, C.baldeClaro);
  };
}
function lousa(p) {
  p.linha(4, 2, 1, 29, 2, C.madeira); p.linha(16, 2, 19, 29, 2, C.madeira);
  p.ret(3, 3, 14, 18, C.madeira); p.ret(4, 4, 12, 16, C.lousa);
  // um copinho de matcha desenhado a giz + coração + rabiscos de preço
  p.ret(7, 7, 5, 1, C.giz); p.ret(7, 8, 1, 4, C.giz); p.ret(11, 8, 1, 4, C.giz); p.ret(8, 12, 3, 1, C.giz);
  p.ret(8, 9, 3, 3, C.folhaClara); p.pt(10, 5, C.giz); p.pt(10, 6, C.giz);
  p.pt(13, 8, C.rosa); p.pt(14, 8, C.rosa); p.pt(13, 9, C.rosa); p.pt(14, 9, C.rosa); p.pt(15, 8, C.rosa); p.pt(14, 10, C.rosa);
  p.ret(6, 15, 7, 1, C.giz); p.ret(6, 17, 5, 1, C.giz); p.ret(12, 17, 2, 1, C.amarelo);
}
/* Cachorrinho sentado, de três-quartos. Quadro 0 e 1 = rabinho abanando. */
function cachorrinho(p, w, h, q) {
  if (q === 0) { p.linha(5, 15, 1.5, 9.5, 2, C.cao); p.pt(1, 9, C.orelha); }
  else { p.linha(5, 15, 3.5, 8.5, 2, C.cao); p.pt(3, 8, C.orelha); }
  p.elipse(9.5, 15, 6, 5.5, C.cao);                         // corpo
  p.elipse(8, 12.5, 3, 2.2, C.orelha);                      // manchinha nas costas
  p.elipse(8, 18.2, 4, 3.2, C.caoSombra); p.ret(4, 20, 6, 2, C.cao); // pata de trás
  p.elipse(14, 15, 3.6, 4.6, C.cao);                        // peito
  p.ret(12, 17, 2, 5, C.cao); p.ret(15, 17, 2, 5, C.cao);   // patinhas da frente
  p.pt(12, 21, C.caoSombra); p.pt(15, 21, C.caoSombra);
  p.elipse(15, 7, 5.4, 4.8, C.cao);                         // cabeça
  p.elipse(19, 9.2, 2.8, 2, C.acucar);                      // focinho
  p.ret(20, 8, 2, 1, C.nariz);                              // nariz
  p.ret(16, 6, 1, 2, C.nariz);                              // olho
  p.pt(18, 10, C.rosa);                                     // bochecha
  p.pt(19, 11, C.rosaEsc);                                  // linguinha
  p.elipse(11, 7.5, 2.2, 3.8, C.orelha);                    // orelha caída
  p.elipse(17, 2.6, 1.6, 1.4, C.orelha);                    // a outra orelha, atrás
  p.ret(10, 11, 9, 1, C.coleira); p.pt(14, 12, C.plaquinha); // coleira
}
function plantaNoVaso(p) {
  [[8, 3], [3, 7], [13, 6], [1, 13], [15, 12], [6, 2], [11, 2]].forEach(function (q, i) {
    p.linha(8, 18, q[0], q[1], 3, i % 2 ? C.folha : C.verde);
    p.pt((8 + q[0]) / 2, (18 + q[1]) / 2 - 1, C.folhaClara);
  });
  for (let y = 17; y < 26; y++) { const ins = (y - 17) * 0.3; p.ret(3 + ins, y, 10 - 2 * ins, 1, y === 18 ? C.terracotaEsc : C.terracota); }
  p.ret(2, 16, 12, 2, C.terracota);
}
function arbusto(p, w, h) {
  const r = rnd(21);
  for (let i = 0; i < 9; i++) p.elipse(4 + i * (w - 8) / 8, h - 6 - r() * 4, 5 + r() * 2, 5 + r() * 2, i % 2 ? C.folha : C.verde);
  for (let i = 0; i < 22; i++) p.pt(3 + r() * (w - 6), h - 12 + r() * 7, C.folhaClara);
  for (let i = 0; i < 5; i++) { const x = 5 + r() * (w - 10), y = h - 11 + r() * 5; p.pt(x, y, C.rosa); p.pt(x + 1, y, C.rosa); }
}
function arvore(p, w, h) {
  p.ret(w / 2 - 3, h - 30, 6, 30, C.miolo); p.ret(w / 2 - 3, h - 30, 2, 30, C.paoEsc);
  const r = rnd(5);
  [[0.5, 0.3, 0.42, 0.26], [0.25, 0.45, 0.24, 0.17], [0.75, 0.45, 0.24, 0.17], [0.5, 0.52, 0.3, 0.16]].forEach(function (b, i) {
    p.elipse(w * b[0], h * b[1], w * b[2], h * b[3], i % 2 ? C.folha : C.verde);
  });
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r() * 0.8; p.ret(w * (0.5 + Math.cos(a) * d * 0.36), h * (0.36 + Math.sin(a) * d * 0.22), 2, 1, C.folhaClara); }
}
function nuvem(p, w, h) {
  p.elipse(w * 0.32, h * 0.62, w * 0.22, h * 0.32, C.branco); p.elipse(w * 0.55, h * 0.45, w * 0.24, h * 0.42, C.branco);
  p.elipse(w * 0.76, h * 0.64, w * 0.2, h * 0.3, C.branco); p.ret(w * 0.12, h * 0.72, w * 0.78, h * 0.24, C.branco);
  p.ret(w * 0.14, h * 0.88, w * 0.74, h * 0.1, "#dfe8f2");
}
function plantaPendurada(p) {
  p.ret(7, 0, 1, 6, C.contorno);
  for (let y = 6; y < 12; y++) { const ins = (y - 6) * 0.4; p.ret(2 + ins, y, 11 - 2 * ins, 1, y === 7 ? C.terracotaEsc : C.terracota); }
  [[1, 20], [4, 23], [10, 22], [13, 18], [7, 25]].forEach(function (q, i) {
    p.linha(i % 2 ? 4 : 10, 9, q[0], q[1], 2, i % 2 ? C.folha : C.verde);
    p.pt(q[0], q[1], C.folhaClara);
  });
}

export function criarBanca(scene, pedir) {
  const grupo = new THREE.Group(); scene.add(grupo);
  const add = function (m, x, y, z) { m.position.set(x, y, z); grupo.add(m); return m; };
  /* Fachada: o que fica na frente do balcão ou acima dele (toldo, placa, luzinhas, baldes,
     cachorrinho...). Aparece só na entrada e some devagar quando a câmera chega no copo,
     para que lá dentro fiquem só o balcão, a parede e a janela. */
  const fachada = new THREE.Group(); scene.add(fachada);
  const addF = function (m, x, y, z) { m.position.set(x, y, z); fachada.add(m); return m; };
  let per = periodo(), chuva = false;

  /* ---------- Céu, sol/lua, estrelas, nuvens ---------- */
  const ceuTex = tp(4, 70, function (c, w, h) {
    const ceu = CEUS[per], topo = new THREE.Color(ceu.topo), base = new THREE.Color(ceu.base), k = new THREE.Color();
    for (let y = 0; y < h; y += 2) { // faixas de 2 pixels (retrô); y da cena: 100 (topo) … −40
      const alt = 100 - y * 2, t = THREE.MathUtils.clamp((alt + 3) / 48, 0, 1);
      k.copy(base).lerp(topo, Math.round(t * 11) / 11);
      if (chuva) k.lerp(new THREE.Color("#8a8f9e"), 0.35);
      c.fillStyle = "#" + k.getHexString(); c.fillRect(0, y, w, 2);
    }
  });
  ceuTex.magFilter = THREE.NearestFilter;
  add(new THREE.Mesh(new THREE.PlaneGeometry(320, 140), new THREE.MeshBasicMaterial({ map: ceuTex, depthWrite: false })), 0, 30, -75);

  const astroTex = tp(16, 16, function (c) {
    const ceu = CEUS[per], p = pincel(c); c.clearRect(0, 0, 16, 16);
    if (ceu.astro === "lua") { p.elipse(8, 8, 6.5, 6.5, "#fffbe6"); p.elipse(10.5, 6.5, 5.5, 5.5, ceu.topo); }
    else { p.elipse(8, 8, 7, 7, ceu.sol); p.elipse(7, 7, 4, 4, "#fff6d6"); }
  });
  const astro = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: astroTex, transparent: true, alphaTest: 0.5, depthWrite: false }));
  grupo.add(astro);

  const estrelasGeo = new THREE.BufferGeometry(), pos = [], rE = rnd(4);
  for (let i = 0; i < 110; i++) pos.push((rE() - 0.5) * 150, 6 + rE() * 60, -74);
  estrelasGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const estrelas = new THREE.Points(estrelasGeo, new THREE.PointsMaterial({ color: 0xf0d58a, size: 3, sizeAttenuation: false }));
  grupo.add(estrelas);

  const NUVENS = [[-30, 24, 1], [6, 31, 0.8], [34, 20, 1.15], [-58, 33, 0.9], [62, 29, 0.85]];
  const nuvens = NUVENS.map(function (n) {
    const m = cartao(36, 14, nuvem, { ppu: 2.6 / n[2], contorno: null, luz: false });
    m.material.depthWrite = false; return add(m, n[0], n[1], -62);
  });

  /* ---------- Chão: grama ao fundo, calçada na frente da banca ---------- */
  const grama = tp(16, 16, function (c, w, h) {
    c.fillStyle = C.grama; c.fillRect(0, 0, w, h); const r = rnd(8); c.fillStyle = C.gramaEsc;
    for (let i = 0; i < 18; i++) c.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 2);
  }, [100, 40]);
  const gramado = new THREE.Mesh(new THREE.PlaneGeometry(320, 120), new THREE.MeshLambertMaterial({ map: grama }));
  gramado.rotation.x = -Math.PI / 2; add(gramado, 0, CHAO - 0.02, -60);
  const lajotas = tp(16, 16, function (c, w, h) {
    c.fillStyle = C.calcada; c.fillRect(0, 0, w, h); c.fillStyle = C.calcadaJunta;
    c.fillRect(0, 0, w, 1); c.fillRect(0, 8, w, 1); c.fillRect(0, 0, 1, 8); c.fillRect(8, 8, 1, 8); // tijolinhos
    c.fillStyle = "#e6dfcc"; c.fillRect(3, 3, 2, 1); c.fillRect(11, 11, 2, 1);
  }, [130, 34]);
  const calcada = new THREE.Mesh(new THREE.PlaneGeometry(260, 68), new THREE.MeshLambertMaterial({ map: lajotas }));
  calcada.rotation.x = -Math.PI / 2; add(calcada, 0, CHAO, 28);
  /* Sebe ao longe, escondendo a linha do horizonte */
  const sebe = cartao(16, 10, function (p, w, h) {
    for (let x = 0; x < w; x++) { const top = Math.round(3 + 1.6 * Math.sin(x / w * TAU * 2) + Math.sin(x / w * TAU * 5)); p.ret(x, top, 1, h - top, x % 5 ? C.verde : C.folha); }
    p.pt(3, 5, C.folhaClara); p.pt(11, 4, C.folhaClara);
  }, { ppu: 2, contorno: null });
  sebe.material.map.wrapS = THREE.RepeatWrapping; sebe.material.map.repeat.x = 40;
  sebe.geometry = new THREE.PlaneGeometry(320, 5); sebe.geometry.translate(0, 2.5, 0);
  add(sebe, 0, CHAO, -32);
  add(cartao(60, 84, arvore, { ppu: 6 }), -14, CHAO, -7);
  add(cartao(60, 84, arvore, { ppu: 5.4 }), 15.5, CHAO, -10);
  add(cartao(60, 84, arvore, { ppu: 7 }), -24, CHAO, -18);
  add(cartao(40, 20, arbusto, { ppu: 9 }), -11.2, CHAO, 3.2);
  add(cartao(40, 20, arbusto, { ppu: 9 }), 11.4, CHAO, 3.6);
  add(cartao(40, 20, arbusto, { ppu: 8 }), -17, CHAO, 11);
  add(cartao(40, 20, arbusto, { ppu: 8 }), 17.5, CHAO, 12);

  /* ---------- Estrutura da banca ---------- */
  const ripas = tp(16, 16, function (c, w, h) { // tábuas verdes na vertical
    c.fillStyle = C.verde; c.fillRect(0, 0, w, h);
    c.fillStyle = C.verdeEsc; c.fillRect(0, 0, 1, h); c.fillRect(8, 0, 1, h);
    c.fillStyle = "#3d7327"; c.fillRect(2, 0, 1, h); c.fillRect(10, 0, 1, h);
  }, [3, 2]);
  const ripasMat = new THREE.MeshLambertMaterial({ map: ripas });
  const cremeMat = new THREE.MeshLambertMaterial({ color: "#f3efd8" });
  [-1, 1].forEach(function (lado) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.8, 5.0), ripasMat), lado * 8.32, 1.7, -0.05);   // laterais
    addF(new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.8, 0.32), cremeMat), lado * 8.45, CHAO + 4.4, 4.6); // colunas
  });
  add(new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.32, 2.8), ripasMat), 0, 6.76, -1.2); // telhado

  /* Toldo listrado (verde e creme), inclinado para a frente */
  const listras = tp(16, 4, function (c, w, h) { c.fillStyle = C.verde; c.fillRect(0, 0, 8, h); c.fillStyle = "#f3efd8"; c.fillRect(8, 0, 8, h); }, [9, 1]);
  const toldo = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 5.1), new THREE.MeshLambertMaterial({ map: listras, side: THREE.DoubleSide }));
  toldo.rotation.x = -Math.PI / 2 + Math.atan2(1, 5); addF(toldo, 0, 6.1, 2.3);
  const babadoTex = tp(16, 8, function (c, w, h) { // babado ondulado na beirada
    c.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = x < 8 ? 0 : 1, cx = s * 8 + 4, dx = x + 0.5 - cx, dy = y + 0.5 - 4;
      if (y < 4 || dx * dx + dy * dy <= 16) { c.fillStyle = s ? "#f3efd8" : C.verde; c.fillRect(x, y, 1, 1); }
    }
  }, [9, 1]);
  addF(new THREE.Mesh(new THREE.PlaneGeometry(17.6, 1.0), new THREE.MeshLambertMaterial({ map: babadoTex, alphaTest: 0.5, side: THREE.DoubleSide })), 0, 5.1, 4.82);

  /* Placa em cima: "matcha · pães · flores" na fonte pixelada */
  const placaTex = tp(150, 22, function (c, w, h) {
    c.fillStyle = "#f3efd8"; c.fillRect(0, 0, w, h);
    c.fillStyle = C.verde; c.fillRect(0, 0, w, 1); c.fillRect(0, h - 1, w, 1); c.fillRect(0, 0, 1, h); c.fillRect(w - 1, 0, 1, h);
    const t = document.createElement("canvas"); t.width = w; t.height = h; const tc = t.getContext("2d");
    tc.font = "700 12px 'Pixelify Sans', monospace"; tc.textAlign = "center"; tc.textBaseline = "middle";
    tc.fillStyle = "#000"; tc.fillText("matcha · pães · flores", w / 2, h / 2 + 1);
    const d = tc.getImageData(0, 0, w, h).data; c.fillStyle = C.verdeEsc;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 110) c.fillRect(x, y, 1, 1); // sem borrado
    c.fillStyle = C.rosa; c.fillRect(5, 10, 2, 2); c.fillRect(w - 7, 10, 2, 2);
  });
  const madeiraMat = new THREE.MeshLambertMaterial({ color: C.madeira });
  const placa = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.26, 0.25), [madeiraMat, madeiraMat, madeiraMat, madeiraMat, new THREE.MeshLambertMaterial({ map: placaTex }), madeiraMat]);
  addF(placa, 0, 7.55, -0.1);
  if (document.fonts && document.fonts.load) document.fonts.load("700 12px 'Pixelify Sans'").then(function () { placaTex.redesenhar(); pedir(); }).catch(function () {});

  /* Varal de luzinhas na frente do toldo (acendem à noite) */
  const fio = [], LUZES = 15, lampMat = new THREE.MeshBasicMaterial({ color: "#f3e6b0" });
  const brilhoTex = (function () {
    const cv = document.createElement("canvas"); cv.width = cv.height = 32; const c = cv.getContext("2d");
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,214,130,.9)"); g.addColorStop(1, "rgba(255,214,130,0)");
    c.fillStyle = g; c.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const brilhos = [];
  for (let i = 0; i <= 40; i++) { const x = -8.3 + 16.6 * i / 40; fio.push(new THREE.Vector3(x, 4.55 - 0.45 * (1 - Math.pow(x / 8.3, 2)), 4.9)); }
  fachada.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fio), new THREE.LineBasicMaterial({ color: C.contorno })));
  for (let i = 0; i < LUZES; i++) {
    const q = fio[Math.round((i + 0.5) / LUZES * 40)];
    addF(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lampMat), q.x, q.y - 0.12, q.z);
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    b.scale.set(0.9, 0.9, 1); brilhos.push(addF(b, q.x, q.y - 0.12, q.z + 0.05));
  }
  addF(cartao(15, 26, plantaPendurada), -6.6, 3.0, 4.3);
  addF(cartao(15, 26, plantaPendurada), 6.6, 3.0, 4.3).scale.x = -1;

  /* ---------- No balcão (tampo em y = 0) ---------- */
  add(cartao(30, 24, cestoDeBaguetes), -4.7, 0, 0.9);
  add(cartao(28, 14, paesRedondos), -3.6, 0, 1.6);
  add(cartao(26, 14, croissants), 3.8, 0, 1.5);
  add(cartao(26, 19, rolinhosDeCanela), 5.0, 0, 0.6);
  add(cartao(12, 20, vasinho), -6.7, 0, 0.4);

  /* ---------- Na calçada ---------- */
  const caixoteMat = new THREE.MeshLambertMaterial({ map: tp(16, 16, function (c, w, h) {
    c.fillStyle = C.cesto; c.fillRect(0, 0, w, h); c.fillStyle = C.cestoEsc;
    c.fillRect(0, 0, w, 1); c.fillRect(0, 5, w, 1); c.fillRect(0, 10, w, 1); c.fillRect(0, 15, w, 1); c.fillRect(0, 0, 1, h); c.fillRect(w - 1, 0, 1, h);
  }) });
  addF(new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 1.5), caixoteMat), -6.3, CHAO + 0.65, 3.4);
  addF(cartao(20, 28, balde("tulipa")), -7.1, CHAO + 1.3, 3.5);
  addF(cartao(20, 28, balde("margarida")), -5.5, CHAO + 1.3, 3.3);
  addF(cartao(20, 28, balde("girassol")), -3.7, CHAO, 3.9);
  addF(cartao(20, 28, balde("lavanda")), -2.1, CHAO, 4.3);
  addF(cartao(20, 30, lousa), 6.3, CHAO, 4.4);
  addF(cartao(16, 26, plantaNoVaso), 7.7, CHAO, 3.6);
  const cao = addF(cartao(24, 22, cachorrinho, { quadros: 2 }), 4.4, CHAO, 4.9);
  cao.rotation.y = -0.15;

  /* ---------- Hora do dia e chuva ---------- */
  function aplicarPeriodo(p) {
    per = p; ceuTex.redesenhar(); astroTex.redesenhar();
    const ceu = CEUS[p], noite = p === "noite";
    astro.position.set(14, ceu.astro === "lua" ? 36 : 6 + 30 * (1 - ceu.solY), -73);
    estrelas.visible = noite && !chuva;
    lampMat.color.set(noite ? "#ffd98a" : "#f3e6b0");
    brilhos.forEach(function (b) { b.visible = noite; });
    const tinta = noite ? "#5a5684" : p === "entardecer" ? "#f7d4c4" : chuva ? "#c9ccd6" : "#ffffff";
    nuvens.forEach(function (n) { n.material.color.set(tinta); });
    pedir();
  }
  aplicarPeriodo(per);
  aoMudarPeriodo(aplicarPeriodo);
  document.addEventListener("matcha:chuva", function (e) { chuva = !!e.detail; aplicarPeriodo(per); });

  /* ---------- A fachada some no fim da entrada ----------
     Os cartões usam alphaTest (recorte); para sumir aos poucos, ficam transparentes durante
     a transição, com o recorte acompanhando a opacidade. */
  const fadeMats = [];
  fachada.traverse(function (o) {
    if (o.material) [].concat(o.material).forEach(function (m) {
      if (fadeMats.indexOf(m) < 0) { m.userData.transp0 = m.transparent; m.userData.alpha0 = m.alphaTest; fadeMats.push(m); }
    });
  });
  let fadeAtual = 1;
  function aparecer(a) {
    if (a === fadeAtual) return;
    fadeAtual = a; fachada.visible = a > 0.001;
    fadeMats.forEach(function (m) {
      const t = m.userData.transp0 || a < 1;
      if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      m.opacity = a; if (m.userData.alpha0) m.alphaTest = m.userData.alpha0 * a;
    });
  }
  const suave = function (t) { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- Animação (só durante a entrada) ---------- */
  let naEntrada = false, relogio = 0, quadroCao = 0;
  return {
    /** Progresso da entrada (0 = na rua … 1 = no copo; null = acabou). Na rua, as nuvens andam e o
        cachorrinho abana o rabo; perto do copo, a fachada some. */
    entrada: function (p) {
      naEntrada = p !== null && p < 1;
      aparecer(p === null ? 0 : 1 - suave((p - 0.55) / 0.35));
    },
    /** 0 = nada a animar; 1 = anima devagar (~20 quadros/s basta). */
    animar: function (dt) {
      if (!naEntrada) return 0;
      relogio += dt;
      nuvens.forEach(function (n, i) { n.position.x += dt * (0.5 + i * 0.12); if (n.position.x > 80) n.position.x = -80; });
      const q = relogio % 3 < 1.6 ? Math.floor(relogio * 5) % 2 : 0; // abana em rajadas
      if (q !== quadroCao) { quadroCao = q; cao.userData.tex.offset.x = q * 0.5; }
      return 1;
    },
  };
}
