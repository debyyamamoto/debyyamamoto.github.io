/* Livraria 3D: a livraria vizinha da banca do Matcha Pomodoro, na mesma rua.

   Estilo diorama, igual ao do pomodoro: as coisas são "cartões" de pixel art (planos com
   textura pixelada desenhada em canvas, com contorno de 1 pixel), em pé dentro da cena 3D.
   Nenhum arquivo de imagem.

   Entrada: a câmera começa na calçada vendo a fachada inteira (setEntrada(0)) e anda até a
   vista da sala (setEntrada(1)). No caminho a fachada some, e a livraria fica aberta como
   uma casinha de bonecas: estante, janela, TV, projetor, globo, cantinho de leitura...
   Cada objeto abre uma parte do arquivo (aoClicar). Com uma parte aberta, a câmera chega
   perto do objeto dela (focar).

   Bateria: não existe loop contínuo rápido. Na sala, a cena anda a ~20 quadros por segundo
   (globo girando, vela, gato, nuvens); parada quando a aba some ou com menos movimento. */

import * as THREE from "three";
import { CEUS, periodo, aoMudarPeriodo } from "./ceu.js";

const TAU = Math.PI * 2;
const PPU = 12; // pixels de textura por unidade da cena nos cartões
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const suave = (t) => { t = limitar(t, 0, 1); return t * t * (3 - 2 * t); };
const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

/* Cores fixas da livraria (as mesmas famílias da banca do pomodoro). */
const C = {
  contorno: "#3b2a1e", branco: "#fffdf3", creme: "#f3efd8", papel: "#fbf3dc",
  madeira: "#9a6a42", madeiraEsc: "#7a4f2e", madeiraClara: "#b88556", fundoEstante: "#5a3a24",
  petroleo: "#2f5f63", petroleoEsc: "#1f4447", petroleoClaro: "#4d7f82",
  rosa: "#e98aa0", rosaEsc: "#c25a70", rosaClaro: "#f6c3cd", vinho: "#7a2f45",
  verde: "#2f5d1e", verdeEsc: "#1f3d1c", folha: "#5c8f3a", folhaClara: "#8fb339",
  amarelo: "#f4cf4e", laranja: "#f0a24a", caramelo: "#d89a52", caramelEsc: "#a8642a", dourado: "#d9a441",
  terracota: "#c9744a", terracotaEsc: "#9a5234", lilas: "#9b7fd0", azul: "#5f86b8", ceuClaro: "#a9cdea",
  cinza: "#4a5560", cinzaEsc: "#2c343b", cinzaClaro: "#9aa6ae",
  caixa: "#c99660", caixaClara: "#e0b884", caixaEsc: "#a37440",
  gato: "#eaa560", gatoEsc: "#c47a38", gatoClaro: "#f8dcb4",
  parede: "#efe4c4", paredeRisca: "#e4d5ad", piso: "#b98a5a", pisoEsc: "#a37548", pisoJunta: "#8a5f3a",
  calcada: "#d8d0bb", calcadaJunta: "#bfb59c", grama: "#7fa650", gramaEsc: "#6a9142",
  lousa: "#2c3b2a", giz: "#eef0d0",
  livros: ["#2f5f63", "#c25a70", "#8fb339", "#d89a52", "#9b7fd0", "#e98aa0", "#2f5d1e", "#f4cf4e", "#5f86b8", "#a8642a", "#f3efd8", "#7a2f45", "#4d7f82"],
};
function misturar(a, b, t) { return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }

/* ---------- Texturas e pincel de pixel art (a mesma técnica do pomodoro) ---------- */
function texPixel(w, h, desenhar, repetir) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  if (repetir) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repetir[0], repetir[1]); }
  tex.redesenhar = function () { desenhar(cv.getContext("2d"), w, h); tex.needsUpdate = true; tex.pixels = null; };
  return tex;
}
function tp(w, h, desenhar, repetir) { const t = texPixel(w, h, desenhar, repetir); t.redesenhar(); return t; }
function rnd(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

function pincel(c) {
  const p = {
    c: c,
    ret: function (x, y, w, h, cor) { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    pt: function (x, y, cor) { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), 1, 1); },
    limpar: function (x, y, w, h) { c.clearRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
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
    /* Texto na fonte pixelada, sem borrado (só os pixels bem cheios). */
    texto: function (txt, x, y, w, h, cor, px) {
      const t = document.createElement("canvas"); t.width = w; t.height = h; const tc = t.getContext("2d");
      tc.font = "700 " + px + "px 'Pixelify Sans', monospace"; tc.textAlign = "center"; tc.textBaseline = "middle";
      tc.fillStyle = "#000"; tc.fillText(txt, w / 2, h / 2 + 1);
      const d = tc.getImageData(0, 0, w, h).data; c.fillStyle = cor;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 110) c.fillRect(x + xx, y + yy, 1, 1);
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
  m.userData.tex = tex; m.userData.quadros = o.quadros;
  return m;
}
/* O ponto tocado de um cartão é desenho ou é vazio? (para o toque "atravessar" o vazio) */
function opaco(hit) {
  const tex = hit.object.userData.tex;
  if (!tex || !hit.uv) return true;
  const cv = tex.image;
  if (!tex.pixels) tex.pixels = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
  const u = hit.uv.x * tex.repeat.x + tex.offset.x;
  const x = limitar(Math.floor(u * cv.width), 0, cv.width - 1), y = limitar(Math.floor((1 - hit.uv.y) * cv.height), 0, cv.height - 1);
  return tex.pixels[(y * cv.width + x) * 4 + 3] > 127;
}

/* =========================================================
   DESENHOS
   ========================================================= */

/* ---------- Rua (os mesmos da banca do pomodoro) ---------- */
function arbusto(p, w, h) {
  const r = rnd(21);
  for (let i = 0; i < 9; i++) p.elipse(4 + i * (w - 8) / 8, h - 6 - r() * 4, 5 + r() * 2, 5 + r() * 2, i % 2 ? C.folha : C.verde);
  for (let i = 0; i < 22; i++) p.pt(3 + r() * (w - 6), h - 12 + r() * 7, C.folhaClara);
  for (let i = 0; i < 5; i++) { const x = 5 + r() * (w - 10), y = h - 11 + r() * 5; p.pt(x, y, C.rosa); p.pt(x + 1, y, C.rosa); }
}
function arvore(p, w, h) {
  p.ret(w / 2 - 3, h - 30, 6, 30, "#7a4a24"); p.ret(w / 2 - 3, h - 30, 2, 30, C.caramelEsc);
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
function plantaNoVaso(p) {
  [[8, 3], [3, 7], [13, 6], [1, 13], [15, 12], [6, 2], [11, 2]].forEach(function (q, i) {
    p.linha(8, 18, q[0], q[1], 3, i % 2 ? C.folha : C.verde);
    p.pt((8 + q[0]) / 2, (18 + q[1]) / 2 - 1, C.folhaClara);
  });
  for (let y = 17; y < 26; y++) { const ins = (y - 17) * 0.3; p.ret(3 + ins, y, 10 - 2 * ins, 1, y === 18 ? C.terracotaEsc : C.terracota); }
  p.ret(2, 16, 12, 2, C.terracota);
}

/* ---------- Fachada da livraria ---------- */
function lotusPixel(p, cx, cy, cor, escura) {
  p.ret(cx, cy - 3, 1, 4, cor); p.pt(cx - 1, cy - 2, cor); p.pt(cx + 1, cy - 2, cor);
  p.ret(cx - 3, cy - 1, 2, 2, escura); p.ret(cx + 2, cy - 1, 2, 2, escura);
  p.ret(cx - 2, cy, 5, 1, cor); p.ret(cx - 4, cy + 1, 9, 1, escura);
}
function janelaDaLoja(p, x, y, w, h) {
  p.ret(x - 2, y - 2, w + 4, h + 4, C.creme);
  p.limpar(x + 1, y + 1, w - 2, h - 2);                           // vidro (vazado: dá para ver a sala)
  [[x + 1, y + 1], [x + w - 4, y + 1]].forEach(function (k, i) {  // cantos de cima arredondados
    p.ret(k[0], k[1], 3, 1, C.creme); p.pt(i ? k[0] + 2 : k[0], k[1] + 1, C.creme);
  });
  p.ret(x + w / 2 - 1, y + 1, 2, h - 2, C.creme);                   // divisória do meio
  p.ret(x + 1, y + Math.round(h * 0.3), w - 2, 2, C.creme);        // bandeira
  for (let i = 0; i < 4; i++) p.pt(x + 5 + i, y + 16 - i, C.branco); // reflexo
  p.pt(x + 5, y + 18, C.branco);
}
function floreira(p, x, y, w) {
  const r = rnd(x + 3);
  for (let i = 0; i < w / 3; i++) {
    const fx = x + 2 + i * 3 + r() * 2;
    p.ret(fx, y - 3 - r() * 3, 2, 4, i % 2 ? C.folha : C.verde);
    if (r() < 0.6) { const cor = [C.rosa, C.amarelo, C.branco, C.rosaClaro][Math.floor(r() * 4)]; p.ret(fx - 1 + r() * 2, y - 6 - r() * 3, 2, 2, cor); }
  }
  p.ret(x, y, w, 6, C.madeira); p.ret(x, y, w, 1, C.madeiraClara); p.ret(x + 2, y + 6, w - 4, 1, C.madeiraEsc);
}
function fachada(p, w, h) {
  p.ret(0, 6, w, h - 6, C.petroleo);
  for (let x = 3; x < w; x += 6) p.ret(x, 31, 1, h - 37, C.petroleoEsc);       // tábuas
  p.ret(0, 0, w, 4, C.creme); p.ret(0, 4, w, 2, C.petroleoEsc);                // cornija
  for (let x = 2; x < w; x += 8) p.ret(x, 6, 4, 2, C.creme);                   // dentículos
  p.ret(0, 28, w, 3, C.creme);
  // placa: "livraria"
  p.ret(46, 10, 100, 17, C.creme); p.ret(48, 12, 96, 13, C.papel);
  p.texto("livraria", 48, 11, 96, 15, C.petroleoEsc, 13);
  lotusPixel(p, 56, 19, C.rosa, C.rosaEsc); lotusPixel(p, 136, 19, C.rosa, C.rosaEsc);
  // vitrines e porta
  janelaDaLoja(p, 14, 40, 52, 60); janelaDaLoja(p, 126, 40, 52, 60);
  floreira(p, 11, 103, 58); floreira(p, 123, 103, 58);
  p.ret(77, 36, 38, h - 40, C.creme);                                          // batente
  p.ret(80, 39, 32, h - 42, C.madeira);
  p.limpar(84, 43, 24, 32);                                                    // vidro da porta
  p.ret(95, 43, 2, 32, C.madeira);
  p.ret(84, 80, 24, 1, C.madeiraEsc); p.ret(84, 80, 1, 15, C.madeiraEsc); p.ret(84, 95, 24, 1, C.madeiraClara); p.ret(107, 80, 1, 16, C.madeiraClara);
  p.ret(84, 100, 24, 1, C.madeiraEsc); p.ret(84, 100, 1, 15, C.madeiraEsc); p.ret(84, 115, 24, 1, C.madeiraClara); p.ret(107, 100, 1, 16, C.madeiraClara);
  p.ret(108, 86, 2, 2, C.amarelo);                                             // maçaneta
  p.ret(86, 46, 3, 1, C.branco); p.ret(86, 47, 1, 3, C.branco);
  // plaquinha "aberto" pendurada no vidro
  p.ret(88, 62, 16, 7, C.rosa); p.ret(89, 63, 14, 5, C.rosaClaro); p.ret(91, 65, 10, 1, C.rosaEsc);
  p.pt(96, 60, C.contorno); p.pt(95, 61, C.contorno); p.pt(97, 61, C.contorno);
  // base e degrau
  p.ret(0, h - 5, w, 5, C.petroleoEsc); p.ret(72, h - 4, 48, 4, C.creme); p.ret(72, h - 4, 48, 1, C.branco);
}
function frontao(p, w, h) {
  for (let y = 0; y < h; y++) {
    const ins = Math.round((h - y) * 1.5);
    p.ret(ins, y, w - 2 * ins, 1, y < 2 ? C.creme : (y % 4 === 0 ? C.petroleoEsc : C.petroleo));
  }
  p.elipse(w / 2, h - 10, 8, 8, C.creme); p.elipse(w / 2, h - 10, 6, 6, C.rosaClaro);
  lotusPixel(p, w / 2, h - 9, C.rosa, C.rosaEsc);
}
function carrinhoDeLivros(p, w, h) {
  const r = rnd(41);
  let x = 4;
  while (x < w - 6) { const bw = 2 + Math.floor(r() * 2), bh = 7 + Math.floor(r() * 4); p.ret(x, 13 - bh, bw, bh, C.livros[Math.floor(r() * C.livros.length)]); x += bw; }
  p.ret(2, 12, w - 4, 9, C.madeira); p.ret(2, 12, w - 4, 1, C.madeiraClara);
  p.ret(5, 14, w - 10, 5, C.madeiraEsc); p.texto("R$5", 5, 13, w - 10, 7, C.creme, 7);
  p.linha(w - 3, 12, w - 1, 5, 2, C.petroleoEsc);                              // alça
  p.elipse(7, h - 4, 3.5, 3.5, C.cinzaEsc); p.elipse(w - 8, h - 4, 3.5, 3.5, C.cinzaEsc);
  p.pt(7, h - 4, C.cinzaClaro); p.pt(w - 8, h - 4, C.cinzaClaro);
}
function lousaDoDia(p) {
  p.linha(4, 2, 1, 29, 2, C.madeira); p.linha(16, 2, 19, 29, 2, C.madeira);
  p.ret(3, 3, 14, 18, C.madeira); p.ret(4, 4, 12, 16, C.lousa);
  // um livro aberto desenhado a giz + coração + rabiscos
  p.ret(6, 9, 4, 4, C.giz); p.ret(10, 9, 4, 4, C.giz); p.ret(10, 9, 1, 4, C.lousa); p.ret(6, 13, 8, 1, C.giz);
  p.pt(7, 10, C.lousa); p.pt(8, 11, C.lousa); p.pt(12, 10, C.lousa); p.pt(11, 11, C.lousa);
  p.pt(9, 6, C.rosa); p.pt(11, 6, C.rosa); p.ret(9, 7, 3, 1, C.rosa); p.pt(10, 8, C.rosa);
  p.ret(6, 16, 8, 1, C.giz); p.ret(7, 18, 5, 1, C.amarelo);
}
function poste(p, w, h) {
  p.ret(w / 2 - 1, 14, 2, h - 18, C.petroleoEsc); p.ret(w / 2 - 3, h - 5, 6, 5, C.petroleoEsc);
  p.ret(w / 2 - 4, 2, 8, 2, C.petroleoEsc); p.ret(w / 2 - 3, 4, 6, 8, C.amarelo); p.ret(w / 2 - 3, 4, 1, 8, "#fff3b0");
  p.ret(w / 2 - 4, 12, 8, 2, C.petroleoEsc); p.pt(w / 2, 1, C.petroleoEsc);
}

/* ---------- Sala ---------- */
function estante(p, w, h) {
  const r = rnd(11);
  p.ret(0, 0, w, h, C.madeira);
  p.ret(3, 6, w - 6, h - 10, C.fundoEstante);
  p.ret(0, 0, w, 4, C.madeiraClara); p.ret(1, 4, w - 2, 2, C.madeiraEsc);    // coroa
  const linhas = 6, alt = (h - 10) / linhas;
  for (let i = 0; i < linhas; i++) {
    const base = Math.round(6 + alt * (i + 1));
    let x = 4;
    while (x < w - 5) {
      const v = r();
      if (v < 0.05) { x += 3 + Math.floor(r() * 3); continue; }               // vãozinho
      if (v > 0.965 && x < w - 16) {                                           // pilha deitada
        let y = base - 1;
        for (let k = 0; k < 3; k++) { const ww = 8 + Math.floor(r() * 3); y -= 2; p.ret(x + Math.floor(r() * 2), y, ww, 2, C.livros[Math.floor(r() * C.livros.length)]); }
        x += 12; continue;
      }
      if (v > 0.94 && i === 2 && x < w - 12) {                                // vasinho com planta
        p.ret(x, base - 4, 5, 4, C.terracota); p.ret(x - 1, base - 9, 3, 5, C.folha); p.ret(x + 3, base - 8, 3, 4, C.verde); p.pt(x + 2, base - 10, C.folhaClara);
        x += 8; continue;
      }
      const bw = 2 + Math.floor(r() * 3), bh = Math.round(alt - 3 - r() * 4);
      if (x + bw > w - 4) break;
      const cor = C.livros[Math.floor(r() * C.livros.length)];
      p.ret(x, base - 1 - bh, bw, bh, cor);
      if (bw > 2 && r() < 0.55) p.ret(x, base - bh + 1, bw, 1, r() < 0.5 ? C.dourado : misturar(cor, "#000000", 0.3));
      x += bw + (r() < 0.12 ? 1 : 0);
    }
    p.ret(2, base - 1, w - 4, 2, C.madeira); p.ret(2, base - 1, w - 4, 1, C.madeiraClara);
  }
  p.ret(0, h - 4, w, 4, C.madeiraEsc);
}
function escada(p, w, h) {
  p.linha(2, h - 1, 7, 1, 2, C.madeiraEsc); p.linha(9, h - 1, 14, 1, 2, C.madeiraEsc);
  for (let y = 7; y < h - 2; y += 8) {
    const xa = 2 + 5 * (h - 1 - y) / (h - 2);
    p.ret(xa + 1, y, 6, 2, C.madeiraClara);
  }
  p.ret(6, 0, 10, 2, C.madeira);
}
function janela(p, w, h, q, ctx) {
  const ceu = CEUS[ctx.per], chuva = ctx.chuva;
  const x0 = 9, x1 = w - 9, ww = x1 - x0, topo = 4, base = h - 7, cx = (x0 + x1) / 2, r = ww / 2;
  const na = function (x, y, e) {
    const cy = topo + r;
    if (y < cy) { const dx = x - cx, dy = y - cy; return dx * dx + dy * dy <= (r - e) * (r - e); }
    return x >= x0 + e && x <= x1 - e && y <= base - e;
  };
  const cTopo = chuva ? misturar(ceu.topo, "#8a8f9e", 0.45) : ceu.topo, cBase = chuva ? misturar(ceu.base, "#8a8f9e", 0.45) : ceu.base;
  for (let y = topo; y <= base; y++) {
    const t = Math.round(((y - topo) / (base - topo)) * 7) / 7, cor = misturar(cTopo, cBase, t);
    for (let x = x0; x <= x1; x++) {
      if (!na(x + 0.5, y + 0.5, 0)) continue;
      p.pt(x, y, na(x + 0.5, y + 0.5, 3) ? cor : C.creme);
    }
  }
  // sol ou lua, morros e uma arvorezinha lá fora
  if (!chuva) {
    if (ceu.astro === "lua") { p.elipse(cx + 8, 16, 3.5, 3.5, "#fffbe6"); p.elipse(cx + 9.5, 15, 3, 3, ceu.topo); for (let i = 0; i < 6; i++) p.pt(x0 + 5 + i * 5, 12 + (i * 7) % 13, "#f0d58a"); }
    else p.elipse(cx + 7, 10 + 22 * (1 - ceu.solY), 3.5, 3.5, ceu.sol);
  }
  const noite = ctx.per === "noite";
  for (let x = x0 + 3; x <= x1 - 3; x++) {
    const yh = base - 9 - Math.round(3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3));
    for (let y = yh; y <= base - 3; y++) if (na(x + 0.5, y + 0.5, 3)) p.pt(x, y, noite ? "#24402a" : (y < yh + 2 ? C.folhaClara : C.folha));
  }
  p.elipse(x0 + 9, base - 15, 4, 5, noite ? "#1d3322" : C.verde); p.ret(x0 + 8, base - 11, 2, 6, C.caramelEsc);
  if (chuva) {
    const rr = rnd(7);
    for (let i = 0; i < 26; i++) {
      const x = x0 + 3 + rr() * (ww - 6), y = topo + ((rr() * (base - topo)) + q * 6) % (base - topo);
      for (let k = 0; k < 3; k++) if (na(x + 0.5, y + k + 0.5, 3)) p.pt(x - k * 0.3, y + k, "#e8f0f8");
    }
  }
  // caixilhos, peitoril, varão e cortinas
  for (let y = topo + 3; y <= base - 3; y++) if (na(cx, y + 0.5, 3)) p.ret(cx - 1, y, 2, 1, C.creme);
  p.ret(x0 + 3, topo + r + 4, ww - 6, 2, C.creme);
  p.ret(x0 - 3, base, ww + 6, 4, C.madeira); p.ret(x0 - 3, base, ww + 6, 1, C.madeiraClara);
  p.ret(0, 1, w, 2, C.madeiraEsc); p.pt(0, 0, C.madeiraEsc); p.pt(w - 1, 0, C.madeiraEsc);
  [0, 1].forEach(function (lado) {
    for (let y = 3; y < h - 4; y++) {
      const amarra = y > h * 0.55 && y < h * 0.6, larg = y < h * 0.57 ? 10 - Math.round((y / (h * 0.57)) * 3) : 7 + Math.round(((y - h * 0.57) / (h * 0.43)) * 4);
      for (let k = 0; k < larg; k++) {
        const x = lado ? w - 1 - k : k;
        p.pt(x, y, amarra ? C.rosaEsc : (k % 3 === 1 ? C.rosaEsc : C.rosa));
      }
    }
  });
  // vaso de lótus no peitoril
  p.ret(cx + 6, base - 5, 6, 5, C.creme); p.ret(cx + 7, base - 9, 1, 4, C.folha); lotusPixel(p, cx + 9, base - 10, C.rosa, C.rosaEsc);
}
function rack(p, w, h) {
  p.ret(0, 0, w, 3, C.madeiraClara); p.ret(1, 3, w - 2, h - 7, C.madeira);
  p.ret(3, 5, w / 2 - 4, h - 11, C.madeiraEsc); p.ret(w / 2 + 1, 5, w / 2 - 4, h - 11, C.madeiraEsc);
  p.ret(4, 6, w / 2 - 6, h - 13, C.madeira); p.ret(w / 2 + 2, 6, w / 2 - 6, h - 13, C.madeira);
  p.ret(w / 2 - 3, h / 2 - 1, 2, 2, C.amarelo); p.ret(w / 2 + 2, h / 2 - 1, 2, 2, C.amarelo);
  p.ret(3, h - 4, 3, 4, C.madeiraEsc); p.ret(w - 6, h - 4, 3, 4, C.madeiraEsc);
}
function tv(p, w, h, q) {
  p.linha(15, 7, 9, 0, 1, C.cinzaEsc); p.linha(15, 7, 22, 1, 1, C.cinzaEsc); p.pt(15, 7, C.cinzaEsc);
  p.ret(1, 7, w - 2, h - 10, C.caramelo); p.ret(1, 7, w - 2, 1, "#f0c47e"); p.ret(1, h - 4, w - 2, 1, C.caramelEsc);
  // tela com uma cena (morro, sol) que pisca entre os quadros
  const tx = 4, ty = 10, tw = 17, th = 11;
  p.ret(tx - 1, ty - 1, tw + 2, th + 2, C.cinzaEsc);
  p.ret(tx, ty, tw, th, q ? "#8fc1c4" : "#9ccbce");
  p.ret(tx, ty + th - 4, tw, 4, C.folhaClara); p.ret(tx + 6, ty + th - 6, 7, 2, C.folhaClara);
  p.ret(tx + 12, ty + 2, 3, 3, C.amarelo);
  p.ret(tx, ty + (q ? 3 : 7), tw, 1, "#c9e5e6");
  p.pt(tx, ty, C.cinzaEsc); p.pt(tx + tw - 1, ty, C.cinzaEsc); p.pt(tx, ty + th - 1, C.cinzaEsc); p.pt(tx + tw - 1, ty + th - 1, C.cinzaEsc);
  p.elipse(25, 12, 1.6, 1.6, C.cinzaEsc); p.elipse(25, 17, 1.6, 1.6, C.cinzaEsc);
  for (let i = 0; i < 3; i++) p.ret(23, 20 + i * 2 - 1, 5, 1, C.caramelEsc);
  p.ret(4, h - 3, 2, 3, C.cinzaEsc); p.ret(w - 6, h - 3, 2, 3, C.cinzaEsc);
}
function prateleira(p, w, h) {
  const r = rnd(29);
  let x = 2;
  while (x < 20) { const bw = 2 + Math.floor(r() * 2), bh = 8 + Math.floor(r() * 5); p.ret(x, h - 5 - bh, bw, bh, C.livros[Math.floor(r() * C.livros.length)]); x += bw; }
  p.linha(21, h - 5, 25, h - 13, 3, C.livros[1]);                         // livro encostado
  // plantinha pendente
  p.ret(28, h - 10, 8, 5, C.terracota); p.ret(27, h - 11, 10, 2, C.terracotaEsc);
  [[26, h - 1], [30, h + 2], [35, h], [38, h - 3]].forEach(function (k, i) { p.linha(32, h - 11, k[0], Math.min(h - 1, k[1]), 2, i % 2 ? C.folha : C.verde); });
  p.elipse(32, h - 14, 4, 3, C.folha); p.pt(31, h - 15, C.folhaClara);
  // pote com lótus
  p.ret(41, h - 10, 6, 5, C.creme); p.ret(43, h - 13, 1, 3, C.folha); lotusPixel(p, 43, h - 13, C.rosa, C.rosaEsc);
  p.ret(0, h - 5, w, 3, C.madeira); p.ret(0, h - 5, w, 1, C.madeiraClara);
  p.ret(5, h - 2, 2, 2, C.madeiraEsc); p.ret(w - 7, h - 2, 2, 2, C.madeiraEsc);
}
function relogio(p, w, h, q, ctx) {
  const cx = w / 2, cy = h / 2;
  p.elipse(cx, cy, w / 2 - 0.5, h / 2 - 0.5, C.madeira); p.elipse(cx, cy, w / 2 - 2, h / 2 - 2, C.creme);
  p.pt(cx - 0.5, 3, C.contorno); p.pt(cx - 0.5, h - 4, C.contorno); p.pt(3, cy - 0.5, C.contorno); p.pt(w - 4, cy - 0.5, C.contorno);
  const d = ctx.agora || new Date(), m = d.getMinutes(), hr = (d.getHours() % 12) + m / 60;
  const am = m / 60 * TAU, ah = hr / 12 * TAU;
  p.linha(cx - 0.5, cy - 0.5, cx - 0.5 + Math.sin(am) * 5.5, cy - 0.5 - Math.cos(am) * 5.5, 1, C.contorno);
  p.linha(cx - 0.5, cy - 0.5, cx - 0.5 + Math.sin(ah) * 3.5, cy - 0.5 - Math.cos(ah) * 3.5, 1.6, C.rosaEsc);
}
function cantinho(p, w, h, q) {
  // poltrona
  p.elipse(15, 10, 11, 6, C.petroleo); p.ret(4, 10, 22, 14, C.petroleo);
  for (let i = 0; i < 3; i++) { p.pt(9 + i * 6, 12, C.petroleoEsc); p.pt(12 + i * 6 - 3, 17, C.petroleoEsc); }
  p.elipse(15, 18, 5, 4, C.rosa); p.ret(12, 16, 6, 1, C.rosaClaro); p.ret(12, 19, 6, 1, C.rosaEsc);   // almofada
  p.ret(5, 23, 20, 5, C.petroleoClaro); p.ret(5, 23, 20, 1, "#6c9a9c");
  p.ret(0, 15, 6, 14, C.petroleo); p.elipse(3, 15, 3, 2, C.petroleoClaro);
  p.ret(24, 15, 6, 14, C.petroleo); p.elipse(27, 15, 3, 2, C.petroleoClaro);
  p.ret(0, 22, 9, 9, C.creme); for (let y = 23; y < 31; y += 2) p.ret(0, y, 9, 1, C.rosaClaro); p.ret(8, 22, 1, 9, C.rosaEsc); // mantinha
  p.ret(2, 29, 2, 6, C.madeiraEsc); p.ret(26, 29, 2, 6, C.madeiraEsc);
  // mesinha redonda
  p.elipse(44, 22, 11, 2.5, C.madeira); p.ret(33, 22, 22, 1, C.madeiraEsc);
  p.ret(43, 24, 2, 9, C.madeiraEsc); p.ret(38, 33, 12, 2, C.madeiraEsc);
  // Bíblia aberta, fitinha e vela
  p.ret(34, 16, 8, 5, C.papel); p.ret(42, 16, 8, 5, C.papel); p.pt(41, 16, "#e9dfc0"); p.pt(42, 16, "#e9dfc0");
  for (let i = 0; i < 2; i++) { p.ret(35, 17 + i * 2, 5, 1, "#c9bd98"); p.ret(43, 17 + i * 2, 5, 1, "#c9bd98"); }
  p.ret(33, 20, 18, 1, C.vinho); p.pt(33, 19, C.vinho); p.pt(50, 19, C.vinho);
  p.ret(44, 21, 1, 3, C.rosaEsc);
  p.ret(51, 13, 3, 7, C.creme); p.ret(51, 13, 1, 7, C.branco); p.pt(52, 12, C.contorno);
  if (q === 0) { p.ret(52, 8, 1, 4, C.amarelo); p.pt(51, 10, C.laranja); p.pt(53, 10, C.laranja); p.pt(52, 11, C.laranja); }
  else { p.ret(52, 9, 1, 3, C.amarelo); p.pt(53, 8, C.amarelo); p.pt(51, 11, C.laranja); p.pt(53, 11, C.laranja); }
}
function suporteGlobo(p, w, h) {
  const cx = w / 2, cy = 11, r = 10.5;
  for (let a = 0.5; a < 5.4; a += 0.04) p.ret(cx + Math.cos(a + 1.1) * r - 0.5, cy + Math.sin(a + 1.1) * r - 0.5, 2, 2, C.dourado);
  p.ret(cx - 1, cy + r, 2, 9, C.madeiraEsc); p.ret(cx - 2, cy + r + 8, 4, 3, C.madeira);
  p.linha(cx, cy + r + 10, 4, h - 1, 2, C.madeira); p.linha(cx, cy + r + 10, w - 4, h - 1, 2, C.madeira); p.ret(cx - 1, cy + r + 10, 2, h - cy - r - 10, C.madeira);
}
function caixaMemorias(p, w, h) {
  [[5, 3, 8, 9, C.rosa], [12, 0, 8, 10, C.ceuClaro], [18, 4, 7, 8, C.folhaClara]].forEach(function (k) {
    p.ret(k[0], k[1], k[2], k[3], C.branco); p.ret(k[0] + 1, k[1] + 1, k[2] - 2, k[3] - 4, k[4]);
  });
  p.ret(2, 9, w - 4, h - 9, C.caixa); p.ret(2, 9, w - 4, 1, C.caixaEsc);
  p.ret(0, 7, 7, 3, C.caixaClara); p.ret(w - 7, 7, 7, 3, C.caixaClara);
  p.ret(12, 10, 5, h - 10, C.caixaClara);
  p.ret(5, 13, 6, 4, C.creme); p.pt(7, 14, C.rosaEsc); p.pt(8, 14, C.rosaEsc); p.pt(7, 15, C.rosaEsc); p.pt(8, 15, C.rosaEsc); p.pt(6, 14, C.rosaEsc); p.pt(9, 14, C.rosaEsc);
  p.ret(2, h - 2, w - 4, 2, C.caixaEsc);
}
function projetor(p, w, h, q) {
  p.linha(15, 22, 5, h - 1, 2, C.cinzaEsc); p.linha(15, 22, w - 5, h - 1, 2, C.cinzaEsc); p.ret(14, 22, 2, h - 22, C.cinzaEsc);
  p.linha(10, 8, 18, 15, 1, C.cinzaEsc); p.linha(21, 7, 22, 15, 1, C.cinzaEsc);              // fita
  [[10, 8, 6], [21, 7, 5]].forEach(function (k) {
    p.elipse(k[0], k[1], k[2], k[2], C.cinzaClaro); p.elipse(k[0], k[1], k[2] - 1.5, k[2] - 1.5, C.cinza);
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + q * TAU / 6; p.linha(k[0], k[1], k[0] + Math.cos(a) * (k[2] - 1.5), k[1] + Math.sin(a) * (k[2] - 1.5), 1, C.cinzaClaro); }
    p.pt(k[0] - 0.5, k[1] - 0.5, C.cinzaEsc);
  });
  p.ret(5, 14, 19, 9, C.cinza); p.ret(5, 14, 19, 1, C.cinzaClaro); p.ret(7, 17, 6, 3, C.cinzaEsc);
  p.ret(24, 15, 5, 6, C.cinzaEsc); p.ret(28, 16, 1, 4, C.amarelo);
  p.ret(9, 18, 1, 1, C.rosa);
}
function gato(p, w, h, q) {
  if (q === 0) p.linha(4, 12, 15, 13, 2, C.gato); else { p.linha(4, 12, 9, 13, 2, C.gato); p.linha(4, 12, 2, 9, 2, C.gato); }
  p.elipse(13, 8.5, 9.5, 5, C.gato);
  for (let i = 0; i < 4; i++) p.ret(8 + i * 3, 4, 1, 3, C.gatoEsc);
  p.elipse(13, 11, 7, 2, C.gatoClaro);
  p.elipse(21, 8.5, 5, 4, C.gato);
  p.pt(18, 4, C.gato); p.ret(18, 5, 2, 1, C.gato); p.pt(24, 4, C.gato); p.ret(23, 5, 2, 1, C.gato);
  p.pt(18, 5, C.rosa); p.pt(24, 5, C.rosa);
  p.ret(19, 8, 2, 1, C.contorno); p.ret(22, 8, 2, 1, C.contorno); p.pt(21, 10, C.rosaEsc);
  p.elipse(21, 11, 2.5, 1.2, C.gatoClaro);
}
function plantaGrande(p, w, h) {
  [[13, 4, 7, 5], [5, 12, 5, 4], [21, 11, 5, 4], [7, 21, 6, 4], [19, 20, 6, 4], [13, 14, 5, 6]].forEach(function (f, i) {
    p.linha(13, h - 13, f[0], f[1], 1, C.verde);
    p.elipse(f[0], f[1], f[2], f[3], i % 2 ? C.folha : C.verde);
    p.pt(f[0], f[1], C.verdeEsc); p.pt(f[0] - 1, f[1] - 1, C.folhaClara);
  });
  for (let y = h - 13; y < h; y++) { const ins = (y - (h - 13)) * 0.35; p.ret(5 + ins, y, 16 - 2 * ins, 1, y === h - 12 ? C.terracotaEsc : C.terracota); }
  p.ret(4, h - 14, 18, 2, C.terracota);
}
function pendente(p, w, h) {
  p.ret(w / 2, 0, 1, h - 12, C.contorno);
  for (let y = h - 12; y < h - 5; y++) { const lw = 3 + (y - (h - 12)) * 1.2; p.ret(w / 2 + 0.5 - lw / 2, y, lw, 1, y === h - 6 ? C.petroleoEsc : C.petroleo); }
  p.elipse(w / 2 + 0.5, h - 3, 2, 2, "#fff1b0");
}
function quadroLotus(p, w, h) {
  p.ret(0, 0, w, h, C.madeira); p.ret(2, 2, w - 4, h - 4, "#bfe0dc");
  p.ret(2, h * 0.55, w - 4, h * 0.45 - 2, C.petroleoClaro);
  p.elipse(8, h - 6, 4, 1.5, C.folha); p.elipse(w - 8, h - 5, 5, 1.6, C.folha);
  const cx = w / 2, cy = h * 0.58;
  p.elipse(cx, cy - 3, 2, 4.5, C.rosa); p.elipse(cx - 4, cy - 1, 3, 2.5, C.rosaEsc); p.elipse(cx + 4, cy - 1, 3, 2.5, C.rosaEsc);
  p.elipse(cx, cy + 1, 6, 1.5, C.rosa);
  p.pt(w - 7, 6, C.amarelo); p.pt(w - 6, 6, C.amarelo);
}
function pilhaDeLivros(p, w, h) {
  const cores = [C.petroleo, C.rosa, C.caramelo, C.folhaClara, C.lilas];
  for (let i = 0; i < 4; i++) { const y = h - 3 - i * 3, x = (i % 2) * 1.5; p.ret(x, y, w - 2 - x, 3, cores[i]); p.ret(x + 1, y + 1, w - 4 - x, 1, C.papel); }
  p.ret(4, 0, 5, 2, C.creme); p.ret(4, 0, 5, 1, C.caramelEsc);
}
function tapete(c, w, h) {
  const p = pincel(c); c.clearRect(0, 0, w, h);
  p.elipse(w / 2, h / 2, w / 2 - 0.5, h / 2 - 0.5, C.rosaEsc);
  p.elipse(w / 2, h / 2, w / 2 - 2.5, h / 2 - 2.5, C.rosa);
  p.elipse(w / 2, h / 2, w / 2 - 6, h / 2 - 5, C.rosaClaro);
  p.elipse(w / 2, h / 2, w / 2 - 9, h / 2 - 8, C.rosa);
  for (let a = 0; a < TAU; a += TAU / 22) p.pt(w / 2 + Math.cos(a) * (w / 2 - 4.2), h / 2 + Math.sin(a) * (h / 2 - 3.8), C.creme);
}

/* =========================================================
   CENA
   ========================================================= */
export function criar(canvas, { aoClicar, aoFalhar, dados } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (aoFalhar) aoFalhar(); });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 260);
  const grupo = new THREE.Group(); scene.add(grupo);
  const fachadaG = new THREE.Group(); scene.add(fachadaG);
  const add = function (m, x, y, z) { m.position.set(x, y, z); grupo.add(m); return m; };
  const addF = function (m, x, y, z) { m.position.set(x, y, z); fachadaG.add(m); return m; };
  const ctx = { per: periodo(), chuva: false, agora: new Date() };
  const clicaveis = [];
  function clicavel(obj, acao) { obj.userData.acao = acao; clicaveis.push(obj); return obj; }

  /* ---------- Luzes ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb8a58f, 2.3); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 1.3); sol.position.set(-3, 6, 5); scene.add(sol);
  const abajur1 = new THREE.PointLight(0xffc27a, 0, 0, 2); abajur1.position.set(-2.8, 5.4, 0.6); scene.add(abajur1);
  const abajur2 = new THREE.PointLight(0xffc27a, 0, 0, 2); abajur2.position.set(3.4, 5.4, 0.6); scene.add(abajur2);

  /* ---------- Céu, sol/lua, estrelas, nuvens (como na banca do pomodoro) ---------- */
  const ceuTex = tp(4, 70, function (c, w, h) {
    const ceu = CEUS[ctx.per], topo = new THREE.Color(ceu.topo), base = new THREE.Color(ceu.base), k = new THREE.Color();
    for (let y = 0; y < h; y += 2) {
      const alt = 100 - y * 2, t = limitar((alt + 3) / 48, 0, 1);
      k.copy(base).lerp(topo, Math.round(t * 11) / 11);
      if (ctx.chuva) k.lerp(new THREE.Color("#8a8f9e"), 0.35);
      c.fillStyle = "#" + k.getHexString(); c.fillRect(0, y, w, 2);
    }
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(420, 140), new THREE.MeshBasicMaterial({ map: ceuTex, depthWrite: false })), 0, 30, -95);
  const astroTex = tp(16, 16, function (c) {
    const ceu = CEUS[ctx.per], p = pincel(c); c.clearRect(0, 0, 16, 16);
    if (ceu.astro === "lua") { p.elipse(8, 8, 6.5, 6.5, "#fffbe6"); p.elipse(10.5, 6.5, 5.5, 5.5, ceu.topo); }
    else { p.elipse(8, 8, 7, 7, ceu.sol); p.elipse(7, 7, 4, 4, "#fff6d6"); }
  });
  const astro = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: astroTex, transparent: true, alphaTest: 0.5, depthWrite: false }));
  grupo.add(astro);
  const estrelasGeo = new THREE.BufferGeometry(), pos = [], rE = rnd(4);
  for (let i = 0; i < 130; i++) pos.push((rE() - 0.5) * 190, 8 + rE() * 64, -94);
  estrelasGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const estrelas = new THREE.Points(estrelasGeo, new THREE.PointsMaterial({ color: 0xf0d58a, size: 3, sizeAttenuation: false }));
  grupo.add(estrelas);
  const nuvens = [[-34, 30, 1], [8, 37, 0.8], [40, 26, 1.15], [-66, 39, 0.9], [70, 35, 0.85]].map(function (n) {
    const m = cartao(36, 14, nuvem, { ppu: 2.2 / n[2], contorno: null, luz: false });
    m.material.depthWrite = false; return add(m, n[0], n[1], -80);
  });

  /* ---------- Chão: grama, calçada, sebe, árvores ---------- */
  const grama = tp(16, 16, function (c, w, h) {
    c.fillStyle = C.grama; c.fillRect(0, 0, w, h); const r = rnd(8); c.fillStyle = C.gramaEsc;
    for (let i = 0; i < 18; i++) c.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 2);
  }, [130, 50]);
  const gramado = new THREE.Mesh(new THREE.PlaneGeometry(420, 150), new THREE.MeshLambertMaterial({ map: grama }));
  gramado.rotation.x = -Math.PI / 2; add(gramado, 0, -0.03, -71);
  const lajotas = tp(16, 16, function (c, w, h) {
    c.fillStyle = C.calcada; c.fillRect(0, 0, w, h); c.fillStyle = C.calcadaJunta;
    c.fillRect(0, 0, w, 1); c.fillRect(0, 8, w, 1); c.fillRect(0, 0, 1, 8); c.fillRect(8, 8, 1, 8);
    c.fillStyle = "#e6dfcc"; c.fillRect(3, 3, 2, 1); c.fillRect(11, 11, 2, 1);
  }, [170, 60]);
  const calcada = new THREE.Mesh(new THREE.PlaneGeometry(340, 120), new THREE.MeshLambertMaterial({ map: lajotas }));
  calcada.rotation.x = -Math.PI / 2; add(calcada, 0, -0.01, 64);
  const sebe = cartao(16, 10, function (p, w, h) {
    for (let x = 0; x < w; x++) { const top = Math.round(3 + 1.6 * Math.sin(x / w * TAU * 2) + Math.sin(x / w * TAU * 5)); p.ret(x, top, 1, h - top, x % 5 ? C.verde : C.folha); }
    p.pt(3, 5, C.folhaClara); p.pt(11, 4, C.folhaClara);
  }, { ppu: 2, contorno: null });
  sebe.material.map.wrapS = THREE.RepeatWrapping; sebe.material.map.repeat.x = 50;
  sebe.geometry = new THREE.PlaneGeometry(420, 5); sebe.geometry.translate(0, 2.5, 0);
  add(sebe, 0, 0, -36);
  add(cartao(60, 84, arvore, { ppu: 6.2 }), -17, 0, -10);
  add(cartao(60, 84, arvore, { ppu: 5.8 }), 18.5, 0, -13);
  add(cartao(60, 84, arvore, { ppu: 6.6 }), -29, 0, -22);
  add(cartao(60, 84, arvore, { ppu: 7 }), 30, 0, -24);
  add(cartao(40, 20, arbusto, { ppu: 8 }), -11.6, 0, 1.5);
  add(cartao(40, 20, arbusto, { ppu: 8 }), 11.8, 0, 2);
  add(cartao(40, 20, arbusto, { ppu: 7 }), -18, 0, 9);
  add(cartao(40, 20, arbusto, { ppu: 7 }), 18.5, 0, 10);

  /* ---------- A sala (casinha aberta na frente) ----------
     Paredes só com a face de dentro: de fora (câmera girando) elas somem, como numa casa de bonecas. */
  const L = 8, FUNDO = -4, FRENTE = 4, ALT = 9.2;
  const papelParede = function (rx, ry) {
    return tp(16, 16, function (c, w, h) {
      c.fillStyle = C.parede; c.fillRect(0, 0, w, h); c.fillStyle = C.paredeRisca; c.fillRect(0, 0, 2, h); c.fillRect(8, 0, 1, h);
      c.fillStyle = C.rosaClaro; c.fillRect(4, 5, 2, 1); c.fillRect(4, 4, 1, 1); c.fillRect(12, 13, 2, 1); c.fillRect(13, 12, 1, 1);
      c.fillStyle = C.folhaClara; c.fillRect(5, 6, 1, 1); c.fillRect(13, 14, 1, 1);
    }, [rx, ry]);
  };
  const lambris = function (rx) {
    return tp(16, 16, function (c, w, h) {
      c.fillStyle = C.petroleoClaro; c.fillRect(0, 0, w, h); c.fillStyle = C.petroleo; c.fillRect(0, 0, 1, h); c.fillRect(8, 0, 1, h);
      c.fillStyle = C.creme; c.fillRect(0, 0, w, 2); c.fillStyle = C.petroleoEsc; c.fillRect(0, h - 2, w, 2);
    }, [rx, 1]);
  };
  const paredeFundo = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, ALT), new THREE.MeshLambertMaterial({ map: papelParede(12, 6.9) }));
  add(paredeFundo, 0, ALT / 2, FUNDO);
  [-1, 1].forEach(function (lado) {
    const pd = new THREE.Mesh(new THREE.PlaneGeometry(FRENTE - FUNDO, ALT), new THREE.MeshLambertMaterial({ map: papelParede(6, 6.9) }));
    pd.rotation.y = -lado * Math.PI / 2; add(pd, lado * L, ALT / 2, 0);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(FRENTE - FUNDO, 1.5), new THREE.MeshLambertMaterial({ map: lambris(6) }));
    lb.rotation.y = -lado * Math.PI / 2; add(lb, lado * (L - 0.01), 0.75, 0);
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 1.5), new THREE.MeshLambertMaterial({ map: lambris(12) })), 0, 0.75, FUNDO + 0.01);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, FRENTE - FUNDO), new THREE.MeshLambertMaterial({ map: tp(16, 16, function (c, w, h) {
    c.fillStyle = C.piso; c.fillRect(0, 0, w, h); c.fillStyle = C.pisoJunta;
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
    c.fillRect(3, 1, 1, 3); c.fillRect(11, 5, 1, 3); c.fillRect(6, 9, 1, 3); c.fillRect(14, 13, 1, 3);
    c.fillStyle = C.pisoEsc; c.fillRect(8, 2, 2, 1); c.fillRect(1, 10, 3, 1);
  }, [12, 6]) }));
  piso.rotation.x = -Math.PI / 2; add(piso, 0, 0, 0);
  const teto = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, FRENTE - FUNDO), new THREE.MeshLambertMaterial({ color: "#e8dcbc" }));
  teto.rotation.x = Math.PI / 2; add(teto, 0, ALT, 0);
  const vigaMat = new THREE.MeshLambertMaterial({ color: C.madeira });
  [-2.6, 0.4, 3.2].forEach(function (z) { add(new THREE.Mesh(new THREE.BoxGeometry(2 * L, 0.35, 0.45), vigaMat), 0, ALT - 0.18, z); });
  // o corte da casinha: moldura na frente e o telhado por cima
  const corteMat = new THREE.MeshLambertMaterial({ color: C.petroleoEsc }), cremeMat = new THREE.MeshLambertMaterial({ color: C.creme });
  [-1, 1].forEach(function (lado) { add(new THREE.Mesh(new THREE.BoxGeometry(0.4, ALT + 0.6, 0.4), corteMat), lado * (L + 0.2), (ALT + 0.6) / 2, FRENTE); });
  add(new THREE.Mesh(new THREE.BoxGeometry(2 * L + 0.8, 0.8, 0.4), corteMat), 0, ALT + 0.4, FRENTE);
  add(new THREE.Mesh(new THREE.BoxGeometry(2 * L + 1.2, 0.25, 0.6), cremeMat), 0, ALT + 0.9, FRENTE + 0.05);
  add(new THREE.Mesh(new THREE.BoxGeometry(2 * L + 0.8, 1.2, FRENTE - FUNDO + 0.4), corteMat), 0, ALT + 0.6, 0);

  /* ---------- Objetos da sala ---------- */
  const oEstante = clicavel(add(cartao(72, 92, estante), -4.7, 0, FUNDO + 0.12), "livros");
  clicavel(add(cartao(16, 86, escada), -1.75, 0, FUNDO + 0.9), "livros");
  const janelaM = clicavel(add(cartao(56, 66, function (p, w, h, q) { janela(p, w, h, q, ctx); }, { luz: false, quadros: 3 }), 1.05, 1.9, FUNDO + 0.05), "chuva");
  clicavel(add(cartao(50, 24, rack), 5.4, 0, FUNDO + 0.4), "series");
  const oTv = clicavel(add(cartao(30, 26, tv, { quadros: 2 }), 5.1, 2.0, FUNDO + 0.55), "series");
  add(cartao(50, 22, prateleira), 5.4, 4.9, FUNDO + 0.05);
  const relogioM = add(cartao(18, 18, function (p, w, h, q) { relogio(p, w, h, q, ctx); }), 5.4, 7.0, FUNDO + 0.05);
  const quadroL = add(cartao(30, 24, quadroLotus), -L + 0.03, 3.4, -0.6); quadroL.rotation.y = Math.PI / 2;
  const quadro2 = add(cartao(20, 26, function (p, w, h) {
    p.ret(0, 0, w, h, C.creme); p.ret(2, 2, w - 4, h - 4, C.petroleo); p.texto("ler", 2, 3, w - 4, 9, C.amarelo, 8);
    for (let i = 0; i < 3; i++) p.ret(4, 14 + i * 3, w - 8, 1, C.rosaClaro);
  }), L - 0.03, 3.6, 0.6); quadro2.rotation.y = -Math.PI / 2;
  add(cartao(26, 42, plantaGrande), 7.0, 0, FUNDO + 1.4);
  add(cartao(16, 26, plantaNoVaso), -7.2, 0, 1.0);
  add(cartao(12, 44, pendente), -2.8, ALT - 44 / PPU, 0.6);
  add(cartao(12, 44, pendente), 3.4, ALT - 44 / PPU, 0.6);
  const tapeteM = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), new THREE.MeshLambertMaterial({ map: tp(96, 40, tapete), alphaTest: 0.5 }));
  tapeteM.rotation.x = -Math.PI / 2; add(tapeteM, 0.4, 0.015, 1.7);
  const oCantinho = clicavel(add(cartao(56, 36, cantinho, { quadros: 2 }), -0.6, 0, 0.7), "devocional");
  const oCaixa = clicavel(add(cartao(28, 22, caixaMemorias), -6.6, 0, 2.6), "retro");
  const oProjetor = clicavel(add(cartao(30, 38, projetor, { quadros: 2 }), 4.5, 0, 1.6), "filmes");
  const oGato = clicavel(add(cartao(28, 14, gato, { quadros: 2 }), 1.9, 0.03, 2.4), "gato");
  add(cartao(16, 14, pilhaDeLivros), 6.7, 0, 3.0);
  add(cartao(16, 14, pilhaDeLivros), -3.1, 0, 3.3).scale.x = -1;

  /* Globo de verdade (3D), com o mapa em pixel art e um pin em cada país lido */
  const oGloboSup = clicavel(add(cartao(24, 40, suporteGlobo), -4.6, 0, 1.4), "mundo");
  const RG = 0.74, globoEixo = new THREE.Group(); globoEixo.rotation.z = -0.41;
  add(globoEixo, -4.6, (40 - 11) / PPU, 1.4);
  const mapaTex = texPixel(192, 96, desenharMapa); mapaTex.minFilter = THREE.NearestFilter;
  const globo = clicavel(new THREE.Mesh(new THREE.SphereGeometry(RG, 40, 24), new THREE.MeshLambertMaterial({ map: mapaTex })), "mundo");
  globoEixo.add(globo);
  const pinos = new THREE.Group(); globo.add(pinos);
  const pinoMat = new THREE.MeshLambertMaterial({ color: C.rosaEsc }), pinoLendoMat = new THREE.MeshLambertMaterial({ color: C.amarelo }), hasteMat = new THREE.MeshLambertMaterial({ color: C.branco });
  function noGlobo(lon, lat, r) {
    const phi = (lon + 180) / 360 * TAU, th = (90 - lat) / 180 * Math.PI;
    return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
  }
  function desenharMapa(c, w, h) {
    const lidos = (dados && dados.paises()) || new Map();
    c.fillStyle = "#4f8fa0"; c.fillRect(0, 0, w, h);
    if (window.d3 && window.PAISES) {
      const proj = d3.geoEquirectangular().scale(w / TAU).translate([w / 2, h / 2]);
      const caminho = d3.geoPath(proj, c);
      for (const f of PAISES.features) {
        const st = lidos.get(f.properties.iso);
        c.fillStyle = st ? (st.lidos.length ? C.rosa : C.amarelo) : C.folhaClara;
        c.beginPath(); caminho(f); c.fill();
      }
      // sem borrado: cada pixel vira a cor mais próxima da paleta
      const pal = ["#4f8fa0", C.folhaClara, C.rosa, C.amarelo].map(function (hx) { const k = new THREE.Color(hx); return [k.r * 255, k.g * 255, k.b * 255]; });
      const img = c.getImageData(0, 0, w, h), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        let mi = 0, md = 1e9;
        for (let j = 0; j < pal.length; j++) { const dr = d[i] - pal[j][0], dg = d[i + 1] - pal[j][1], db = d[i + 2] - pal[j][2], dd = dr * dr + dg * dg + db * db; if (dd < md) { md = dd; mi = j; } }
        d[i] = pal[mi][0]; d[i + 1] = pal[mi][1]; d[i + 2] = pal[mi][2]; d[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      c.fillStyle = "rgba(255,255,255,.18)"; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 1);
    }
  }
  function atualizarGlobo() {
    mapaTex.redesenhar();
    while (pinos.children.length) pinos.remove(pinos.children[0]);
    const lidos = (dados && dados.paises()) || new Map();
    lidos.forEach(function (st, iso) {
      const pt = dados.ponto(iso); if (!pt) return;
      const base = noGlobo(pt[0], pt[1], RG), ponta = noGlobo(pt[0], pt[1], RG + 0.16);
      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), hasteMat);
      haste.position.copy(base).lerp(ponta, 0.5); haste.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), base.clone().normalize());
      const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), st.lidos.length ? pinoMat : pinoLendoMat);
      cabeca.position.copy(ponta);
      pinos.add(haste); pinos.add(cabeca);
    });
    pedir();
  }

  /* ---------- Fachada (some no fim da entrada) ---------- */
  const fachadaM = addF(cartao(192, 125, fachada), 0, 0, FRENTE + 0.05);
  addF(cartao(96, 22, frontao), 0, 125 / PPU, FRENTE + 0.05);
  const listras = tp(16, 4, function (c, w, h) { c.fillStyle = C.rosa; c.fillRect(0, 0, 8, h); c.fillStyle = C.creme; c.fillRect(8, 0, 8, h); }, [4, 1]);
  const babadoTex = tp(16, 8, function (c, w, h) {
    c.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = x < 8 ? 0 : 1, cx = s * 8 + 4, dx = x + 0.5 - cx, dy = y + 0.5 - 4;
      if (y < 4 || dx * dx + dy * dy <= 16) { c.fillStyle = s ? C.creme : C.rosa; c.fillRect(x, y, 1, 1); }
    }
  }, [4, 1]);
  [-1, 1].forEach(function (lado) {
    const x = lado * 4.67;
    const toldo = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.5), new THREE.MeshLambertMaterial({ map: listras, side: THREE.DoubleSide }));
    toldo.rotation.x = -Math.PI / 2 + Math.atan2(0.8, 1.25); addF(toldo, x, 7.4, FRENTE + 0.7);
    addF(new THREE.Mesh(new THREE.PlaneGeometry(5.3, 0.5), new THREE.MeshLambertMaterial({ map: babadoTex, alphaTest: 0.5, side: THREE.DoubleSide })), x, 6.78, FRENTE + 1.33);
  });
  addF(cartao(32, 28, carrinhoDeLivros), -5.4, 0, FRENTE + 2.2).rotation.y = 0.12;
  addF(cartao(20, 30, lousaDoDia), 5.0, 0, FRENTE + 2.3).rotation.y = -0.15;
  addF(cartao(16, 26, plantaNoVaso), -2.15, 0, FRENTE + 0.6);
  addF(cartao(16, 26, plantaNoVaso), 2.15, 0, FRENTE + 0.6).scale.x = -1;
  addF(cartao(14, 86, poste), 9.8, 0, FRENTE + 3);
  // brilhos (à noite): poste, janelas e luminárias
  const brilhoTex = (function () {
    const cv = document.createElement("canvas"); cv.width = cv.height = 32; const c = cv.getContext("2d");
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,214,130,.9)"); g.addColorStop(1, "rgba(255,214,130,0)");
    c.fillStyle = g; c.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const brilho = function (s) { const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); b.scale.set(s, s, 1); return b; };
  const brilhosNoite = [addF(brilho(3.2), 9.8, 86 / PPU - 0.6, FRENTE + 3.1), add(brilho(2.6), -2.8, ALT - 44 / PPU + 0.25, 0.75), add(brilho(2.6), 3.4, ALT - 44 / PPU + 0.25, 0.75)];
  const velaBrilho = add(brilho(0.9), -0.6 + (52 - 28) / PPU, (36 - 9) / PPU, 0.75);

  /* ---------- Hora do dia e chuva ---------- */
  function aplicarPeriodo(p) {
    ctx.per = p; ceuTex.redesenhar(); astroTex.redesenhar(); janelaM.userData.tex.redesenhar();
    const ceu = CEUS[p], noite = p === "noite", fim = p === "entardecer";
    astro.position.set(18, ceu.astro === "lua" ? 42 : 8 + 34 * (1 - ceu.solY), -93);
    estrelas.visible = noite && !ctx.chuva;
    hemi.color.set(noite ? 0x9096c8 : fim ? 0xffe2c8 : 0xffffff); hemi.intensity = noite ? 1.25 : fim ? 2.0 : ctx.chuva ? 1.9 : 2.3;
    sol.color.set(fim ? 0xffc89a : 0xffffff); sol.intensity = noite ? 0.2 : ctx.chuva ? 0.7 : fim ? 1.1 : 1.3;
    abajur1.intensity = abajur2.intensity = noite ? 14 : fim ? 5 : 0;
    brilhosNoite.forEach(function (b) { b.visible = noite || fim; });
    const tinta = noite ? "#5a5684" : fim ? "#f7d4c4" : ctx.chuva ? "#c9ccd6" : "#ffffff";
    nuvens.forEach(function (n) { n.material.color.set(tinta); });
    pedir();
  }
  aoMudarPeriodo(aplicarPeriodo);

  /* ---------- A fachada some no fim da entrada (como no pomodoro) ---------- */
  const fadeMats = [];
  fachadaG.traverse(function (o) {
    if (o.material) [].concat(o.material).forEach(function (m) {
      if (fadeMats.indexOf(m) < 0) { m.userData.transp0 = m.transparent; m.userData.alpha0 = m.alphaTest; fadeMats.push(m); }
    });
  });
  let fadeAtual = 1;
  function aparecer(a) {
    if (a === fadeAtual) return;
    fadeAtual = a; fachadaG.visible = a > 0.001;
    fadeMats.forEach(function (m) {
      const t = m.userData.transp0 || a < 1;
      if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      m.opacity = a; if (m.userData.alpha0) m.alphaTest = m.userData.alpha0 * a;
    });
  }

  /* ---------- Câmera ----------
     Parâmetros: alvo (tx, ty, tz), distância d, giro az, inclinação el e deslocamento na tela
     (ox, oy, com setViewOffset) para o objeto ficar no espaço livre ao lado da folha. */
  const tanM = Math.tan(THREE.MathUtils.degToRad(27 / 2));
  const FOCOS = {
    devocional: { x: -0.6, y: 1.5, z: 0.7, f: 4.6, az: 0.06 },
    livros:     { x: -4.4, y: 3.9, z: FUNDO + 0.2, f: 6.8, az: -0.08 },
    filmes:     { x: 4.5, y: 1.6, z: 1.6, f: 4.4, az: 0.1 },
    series:     { x: 5.2, y: 2.6, z: FUNDO + 0.5, f: 5.0, az: 0.12 },
    mundo:      { x: -4.6, y: 2.1, z: 1.4, f: 4.2, az: -0.1 },
    retro:      { x: -6.4, y: 1.1, z: 2.6, f: 3.6, az: -0.14 },
  };
  let larg = 1, alt = 1, entradaP = null, foco = null, azUser = 0, elUser = 0, cam = null;
  function vista() {
    const asp = larg / alt, f = Math.max(12.4, 10.8 / asp);
    return { tx: 0, ty: 4.4, tz: 0, d: f / (2 * tanM), az: azUser, el: 0.12 + elUser, ox: 0, oy: Math.min(30, alt * 0.035) };
  }
  function rua() {
    const asp = larg / alt, visH = Math.max(26, 19 / asp), cy = 0.3 * visH;
    return { tx: 0, ty: cy, tz: FRENTE, d: visH / (2 * tanM), az: 0, el: 0.02, ox: 0, oy: 0 };
  }
  function focado(nome) {
    const o = FOCOS[nome], folha = document.getElementById("folha");
    let ox = 0, oy = 0, f = o.f * 1.45;
    if (folha && larg > 820) {
      const livre = larg - folha.offsetWidth - 12;               // espaço à esquerda da folha
      if (livre > 260) { ox = larg / 2 - livre / 2; f *= Math.max(1, (larg * 0.55) / livre); }
    } else if (folha) {
      const livre = Math.max(80, alt - folha.offsetHeight);       // no celular: o pedacinho acima da folha
      oy = alt / 2 - livre / 2; f *= Math.max(1, alt * 0.5 / livre) * 0.9;
    }
    if (larg < alt) f *= Math.max(1, 0.75 / (larg / alt));          // retrato: a largura é que aperta
    return { tx: o.x, ty: o.y, tz: o.z, d: Math.min(f, 20) / (2 * tanM), az: o.az, el: 0.17, ox: ox, oy: oy };
  }
  function lerpCam(a, b, t) { const r = {}; for (const k in a) r[k] = a[k] + (b[k] - a[k]) * t; return r; }
  function alvoCam() {
    if (entradaP !== null) { const t = entradaP; return lerpCam(rua(), vista(), t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); }
    return foco ? focado(foco) : vista();
  }
  const olho = new THREE.Vector3();
  function aplicarCam(c) {
    olho.set(c.tx, c.ty, c.tz);
    camera.position.set(c.tx + c.d * Math.sin(c.az) * Math.cos(c.el), c.ty + c.d * Math.sin(c.el), c.tz + c.d * Math.cos(c.az) * Math.cos(c.el));
    camera.lookAt(olho);
    camera.setViewOffset(larg, alt, c.ox, c.oy, larg, alt);
  }
  /** Aproxima a câmera do alvo; true enquanto ainda anda. */
  function andarCamera(dt) {
    const a = alvoCam();
    if (!cam || entradaP !== null || RM) { cam = a; aplicarCam(cam); return false; }
    const k = 1 - Math.pow(0.003, dt);
    let longe = false;
    for (const p in a) {
      const dif = a[p] - cam[p], tol = p === "ox" || p === "oy" ? 0.3 : 0.0008;
      if (Math.abs(dif) < tol) cam[p] = a[p]; else { cam[p] += dif * k; longe = true; }
    }
    aplicarCam(cam);
    return longe;
  }

  /* ---------- Animação ---------- */
  let ligado = true, raf = 0, espera = 0, tAnt = 0, relogioT = 0, quadroT = 0, chuvaT = 0, quadroChuva = 0;
  const animados = [oCantinho, oTv, oProjetor, oGato];
  function animar(dt) {
    if (RM || document.hidden) return 0;
    const naRua = entradaP !== null && entradaP < 1;
    nuvens.forEach(function (n, i) { n.position.x += dt * (0.5 + i * 0.12); if (n.position.x > 100) n.position.x = -100; });
    if (naRua && entradaP < 0.4) return 1;
    globo.rotation.y += dt * 0.18;
    quadroT += dt;
    if (quadroT > 0.35) {
      quadroT = 0;
      animados.forEach(function (m, i) {
        const tex = m.userData.tex, r = Math.random();
        if (m === oGato && r < 0.6) return;                              // o rabo mexe de vez em quando
        if (m === oTv && r < 0.5) return;
        tex.offset.x = (tex.offset.x > 0 ? 0 : 0.5);
      });
      velaBrilho.scale.setScalar(0.8 + Math.random() * 0.25);
    }
    if (ctx.chuva) {
      chuvaT += dt;
      if (chuvaT > 0.11) { chuvaT = 0; quadroChuva = (quadroChuva + 1) % 3; janelaM.userData.tex.offset.x = quadroChuva / 3; }
    }
    return 1;
  }
  function quadro(t) {
    raf = 0; espera = 0;
    const dt = tAnt ? Math.min(0.06, (t - tAnt) / 1000) : 1 / 60; tAnt = t;
    if (Date.now() - relogioT > 20000) {
      relogioT = Date.now(); const agora = new Date();
      if (!ctx.agora || agora.getMinutes() !== ctx.agora.getMinutes()) { ctx.agora = agora; relogioM.userData.tex.redesenhar(); }
    }
    const cena = animar(dt);
    const mexendo = andarCamera(dt) || hover.anda();
    renderer.render(scene, camera);
    if (mexendo) pedir();
    else if (cena) { if (ligado && !espera) espera = setTimeout(pedir, 50); }
    else tAnt = 0;
  }
  function pedir() { if (ligado && !raf) { if (espera) { clearTimeout(espera); espera = 0; } raf = requestAnimationFrame(quadro); } }

  /* ---------- Tamanho ---------- */
  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    larg = w; alt = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    pedir();
  }
  new ResizeObserver(medir).observe(canvas);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { tAnt = 0; pedir(); } });

  /* ---------- Toque, arraste e "passar o mouse" ---------- */
  const raycaster = new THREE.Raycaster(), ponteiro = new THREE.Vector2();
  const rotulo = document.getElementById("rotulo");
  const NOMES = { devocional: "devocional", livros: "livros", filmes: "filmes", series: "séries", mundo: "mundo", retro: "memórias", chuva: "janela · chuva", gato: "o gato" };
  function acharAcao(x, y) {
    const r = canvas.getBoundingClientRect(); if (!r.width) return null;
    ponteiro.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ponteiro, camera);
    const hits = raycaster.intersectObjects(clicaveis, true);
    for (const h of hits) {
      if (!opaco(h)) continue;
      let o = h.object; while (o && !o.userData.acao) o = o.parent;
      if (o) return { acao: o.userData.acao, obj: o };
    }
    return null;
  }
  const hover = (function () {
    let atual = null, escala = 1;
    return {
      definir: function (alvo, x, y) {
        if (alvo && rotulo) {
          rotulo.textContent = NOMES[alvo.acao] || alvo.acao;
          rotulo.style.left = x + "px"; rotulo.style.top = y + "px"; rotulo.classList.add("visivel");
        } else if (rotulo) rotulo.classList.remove("visivel");
        const o = alvo ? alvo.obj : null;
        canvas.style.cursor = o ? "pointer" : "";
        if (o !== atual) {
          if (atual) atual.scale.set(Math.sign(atual.scale.x) || 1, 1, 1);
          atual = o; escala = 1; pedir();
        }
      },
      /* o objeto embaixo do mouse cresce um pouquinho */
      anda: function () {
        if (!atual || atual === globo) return false;
        const alvoE = 1.05; if (Math.abs(escala - alvoE) < 0.002) return false;
        escala += (alvoE - escala) * 0.3; atual.scale.set((Math.sign(atual.scale.x) || 1) * escala, escala, 1);
        return true;
      },
      limpar: function () { this.definir(null); },
    };
  })();

  let arrasto = null;
  canvas.addEventListener("pointerdown", function (e) {
    if (entradaP !== null) return;
    arrasto = { x: e.clientX, y: e.clientY, az: azUser, el: elUser, moveu: false, tipo: e.pointerType };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) {
    if (entradaP !== null) return;
    if (arrasto) {
      const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) arrasto.moveu = true;
      if (arrasto.moveu && !foco) {
        azUser = limitar(arrasto.az - dx * 0.0035, -0.34, 0.34);
        elUser = limitar(arrasto.el + dy * 0.0016, -0.08, 0.16);
        hover.limpar(); pedir();
      }
      return;
    }
    if (e.pointerType === "mouse") hover.definir(acharAcao(e.clientX, e.clientY), e.clientX, e.clientY);
  });
  canvas.addEventListener("pointerup", function (e) {
    const a = arrasto; arrasto = null;
    if (!a || a.moveu || entradaP !== null) return;
    const alvo = acharAcao(e.clientX, e.clientY);
    if (!alvo) return;
    if (alvo.acao === "gato") { ronronar(e.clientX, e.clientY); return; }
    if (aoClicar) aoClicar(alvo.acao);
  });
  canvas.addEventListener("pointercancel", function () { arrasto = null; });
  canvas.addEventListener("pointerleave", function () { if (!arrasto) hover.limpar(); });
  function ronronar(x, y) {
    if (!rotulo) return;
    rotulo.textContent = "prrr ♡"; rotulo.style.left = x + "px"; rotulo.style.top = y + "px"; rotulo.classList.add("visivel");
    oGato.userData.tex.offset.x = 0.5; pedir();
    setTimeout(function () { rotulo.classList.remove("visivel"); }, 1400);
  }

  aplicarPeriodo(ctx.per);
  atualizarGlobo();
  if (document.fonts && document.fonts.load) document.fonts.load("700 13px 'Pixelify Sans'").then(function () {
    fachadaM.userData.tex.redesenhar(); pedir();
  }).catch(function () {});
  medir();

  return {
    /** Entrada: p de 0 (na calçada) a 1 (na sala); null = acabou (a fachada some de vez). */
    setEntrada: function (p) {
      entradaP = p === null ? null : limitar(p, 0, 1);
      aparecer(p === null ? 0 : 1 - suave((p - 0.42) / 0.4));
      if (p === null) cam = null;
      pedir();
    },
    /** Aproxima a câmera do objeto de uma parte do arquivo (null = volta para a sala inteira). */
    focar: function (nome) { foco = FOCOS[nome] ? nome : null; if (foco) { azUser = 0; elUser = 0; } hover.limpar(); pedir(); },
    setChuva: function (on) { ctx.chuva = !!on; janelaM.userData.tex.offset.x = 0; aplicarPeriodo(ctx.per); },
    atualizarDados: atualizarGlobo,
    ativo: function (on) { ligado = on; if (on) { medir(); pedir(); } else if (espera) { clearTimeout(espera); espera = 0; } },
  };
}
