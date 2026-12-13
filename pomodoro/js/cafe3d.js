/* Cenário do café 3D em volta do copo: mesa, parede, janela com o céu da hora do dia
   (ceu.js) e chuva, vela (acende sozinha à noite; tocar acende/apaga), estrelinhas, luzes
   e o objeto da área: pilha de livros (Estudo) ou notebook (Trabalho).
   Estilo: low-poly com texturas pixeladas pequenas (NearestFilter), feitas em canvas —
   nenhum arquivo de imagem. Cores vêm do tema (cols). */

import * as THREE from "three";
import { cols } from "./efeitos.js";
import { CEUS, periodo, aoMudarPeriodo } from "./ceu.js";

/* Textura pixelada desenhada num canvas pequeno. */
export function texPixel(w, h, desenhar, repetir) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  if (repetir) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repetir[0], repetir[1]); }
  tex.redesenhar = function () { desenhar(cv.getContext("2d"), w, h); tex.needsUpdate = true; };
  return tex;
}
/* Pseudoaleatório fixo (a madeira não muda a cada tema). */
export function rnd(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function tom(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return "#" + c.getHexString(); }

export function criarCafe(scene, pedir) {
  /* ---------- Luzes ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb8a58f, 2.4); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 1.5); sol.position.set(-3, 5, 4); scene.add(sol);

  /* ---------- Mesa ---------- */
  const madeira = texPixel(32, 32, function (c, w, h) {
    const r = rnd(7); c.fillStyle = cols.wood; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = r();
      if (v < 0.07) { c.fillStyle = tom(cols.wood, 0.85); c.fillRect(x, y, 2, 1); }
      else if (v > 0.95) { c.fillStyle = tom(cols.wood, 1.12); c.fillRect(x, y, 3, 1); }
    }
    c.fillStyle = tom(cols.wood, 0.72); for (let y = 7; y < h; y += 8) c.fillRect(0, y, w, 1); // tábuas
  }, [9, 2.7]);
  /* A mesa é o balcão da banca de pães e flores (banca3d.js): tampo de madeira, frente de
     tábuas verdes; vai do fundo da banca (parede) até um pouco na frente do copo. */
  const ripasBalcao = texPixel(16, 16, function (c, w, h) {
    c.fillStyle = "#2f5d1e"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1f3d1c"; c.fillRect(0, 0, 1, h); c.fillRect(8, 0, 1, h);
    c.fillStyle = "#3d7327"; c.fillRect(2, 0, 1, h); c.fillRect(10, 0, 1, h);
  }, [10, 2]);
  const tampoMat = new THREE.MeshLambertMaterial({ map: madeira }), frenteMat = new THREE.MeshLambertMaterial({ map: ripasBalcao });
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.2, 4.9), [frenteMat, frenteMat, tampoMat, frenteMat, frenteMat, frenteMat]);
  mesa.position.set(0, -1.6, -0.05); scene.add(mesa);

  /* ---------- Parede do fundo da banca: papel de parede listrado (creme de dia, verde escuro à noite) ---------- */
  const papel = texPixel(16, 16, function (c, w, h) {
    c.fillStyle = cols.bg; c.fillRect(0, 0, w, h);
    c.fillStyle = cols.line; c.fillRect(0, 0, 5, h);       // listra larga
    c.fillRect(9, 0, 1, h);                                  // fiozinho
    c.fillStyle = cols.butter || cols.gold; c.fillRect(12, 7, 1, 1); // pontinho de brilho
  }, [20.5, 12.25]);
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 9.8), new THREE.MeshLambertMaterial({ map: papel })); // fundo da banca
  parede.position.set(0, 1.7, -2.5); scene.add(parede);

  /* ---------- Janela ---------- */
  const JX = 1.45, JY = 2.35, JW = 2.0, JH = 1.7, JZ = -2.48;
  let chuva = false, per = periodo();
  const ceuTex = texPixel(48, 40, function (c, w, h) {
    const ceu = CEUS[per];
    const topo = new THREE.Color(ceu.topo), base = new THREE.Color(ceu.base), k = new THREE.Color();
    for (let y = 0; y < h; y += 2) { // gradiente em faixas (retrô)
      k.copy(topo).lerp(base, y / (h - 2)); if (chuva) k.lerp(new THREE.Color("#8a8f9e"), 0.35);
      c.fillStyle = "#" + k.getHexString(); c.fillRect(0, y, w, 2);
    }
    c.globalAlpha = chuva ? 0.4 : 1;
    if (ceu.astro === "lua") {
      c.fillStyle = cols.cup; c.beginPath(); c.arc(36, 11, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = ceu.topo; c.beginPath(); c.arc(38.5, 9.5, 4.8, 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = ceu.sol; c.beginPath(); c.arc(36, h * ceu.solY, 5.5, 0, Math.PI * 2); c.fill();
    }
    if (ceu.estrelas && !chuva) {
      const r = rnd(3); c.fillStyle = cols.gold;
      for (let i = 0; i < 16; i++) c.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.75), 1, 1);
    }
    c.globalAlpha = 1;
  });
  const ceuMesh = new THREE.Mesh(new THREE.PlaneGeometry(JW, JH), new THREE.MeshBasicMaterial({ map: ceuTex }));
  ceuMesh.position.set(JX, JY, JZ); scene.add(ceuMesh);

  const chuvaTex = texPixel(32, 32, function (c, w, h) {
    c.clearRect(0, 0, w, h); const r = rnd(11); c.fillStyle = cols.rain;
    for (let i = 0; i < 14; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); c.fillRect(x, y, 1, 3); c.fillRect(x - 1, y + 3, 1, 2); }
  }, [2, 2]);
  const chuvaMesh = new THREE.Mesh(new THREE.PlaneGeometry(JW, JH), new THREE.MeshBasicMaterial({ map: chuvaTex, transparent: true, opacity: 0.8, depthWrite: false }));
  chuvaMesh.position.set(JX, JY, JZ + 0.01); chuvaMesh.visible = false; scene.add(chuvaMesh);

  const molduraMat = new THREE.MeshLambertMaterial();
  function viga(w, h, x, y) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), molduraMat);
    m.position.set(JX + x, JY + y, JZ + 0.05); scene.add(m);
  }
  const T = 0.14;
  viga(JW + 2 * T, T, 0, JH / 2 + T / 2); viga(JW + 2 * T, T, 0, -JH / 2 - T / 2);
  viga(T, JH, -JW / 2 - T / 2, 0); viga(T, JH, JW / 2 + T / 2, 0);
  viga(0.08, JH, 0, 0); viga(JW, 0.08, 0, JH * 0.04); // cruz da janela, como no 2D
  const peitoril = new THREE.Mesh(new THREE.BoxGeometry(JW + 0.6, 0.1, 0.35), molduraMat);
  peitoril.position.set(JX, JY - JH / 2 - T - 0.05, JZ + 0.17); scene.add(peitoril);

  /* ---------- Vela ---------- */
  const vela = new THREE.Group(); vela.position.set(-1.75, 0, -0.9); scene.add(vela);
  const pratoMat = new THREE.MeshLambertMaterial(), ceraMat = new THREE.MeshLambertMaterial();
  const prato = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.06, 20), pratoMat); prato.position.y = 0.03; vela.add(prato);
  const cera = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.7, 16), ceraMat); cera.position.y = 0.41; vela.add(cera);
  const pavio = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), new THREE.MeshBasicMaterial({ color: 0x3a2e2a })); pavio.position.y = 0.81; vela.add(pavio);
  const chama = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffcf6b }));
  chama.scale.set(1, 1.9, 1); chama.position.y = 0.92; vela.add(chama);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (function () {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d");
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,200,110,.9)"); g.addColorStop(1, "rgba(255,200,110,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.set(1.1, 1.1, 1); halo.position.y = 0.92; vela.add(halo);
  const luzVela = new THREE.PointLight(0xffb45a, 0, 5, 2); luzVela.position.set(0, 1.0, 0); vela.add(luzVela);
  let acesa = false, velaManual = null; // null = automática (acende à noite)
  function acender(on) { acesa = on; chama.visible = halo.visible = on; luzVela.intensity = on ? 5 : 0; }

  /* ---------- Estrelinhas ao redor do copo (como no desenho 2D) ---------- */
  const estrelaTex = (function () {
    const cv = document.createElement("canvas"); cv.width = cv.height = 16; const c = cv.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(7, 1, 2, 14); c.fillRect(1, 7, 14, 2); c.fillRect(5, 5, 6, 6);
    const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const ESTRELAS = [[-1.55, 2.75, 0.3, 0.22, "gold"], [1.25, 0.65, 0.6, 0.18, "gold"], [-1.25, 1.2, 0.8, 0.14, "lilac"], [0.0, 3.25, 0.2, 0.16, "gold"], [1.35, 1.9, 0.9, 0.12, "lilac"]];
  const estrelas = ESTRELAS.map(function (e) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrelaTex, transparent: true, depthWrite: false }));
    s.position.set(e[0], e[1], e[2]); s.scale.set(e[3], e[3], 1); scene.add(s); return s;
  });

  /* ---------- Área: livros (Estudo) × notebook (Trabalho) ---------- */
  const livros = new THREE.Group(), note = new THREE.Group();
  livros.position.set(1.68, 0, -0.3); note.position.set(1.7, 0, -0.38);
  scene.add(livros); scene.add(note);
  const paginasMat = new THREE.MeshLambertMaterial();
  const capas = [new THREE.MeshLambertMaterial(), new THREE.MeshLambertMaterial(), new THREE.MeshLambertMaterial()];
  [[0.95, 0.17, 0.68, 0.0], [0.85, 0.15, 0.62, 0.25], [0.9, 0.13, 0.64, -0.12]].forEach(function (b, i) {
    const y = [0.085, 0.245, 0.385][i];
    const capa = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[1], b[2]), capas[i]);
    const pag = new THREE.Mesh(new THREE.BoxGeometry(b[0] - 0.06, b[1] - 0.05, b[2] - 0.04), paginasMat);
    pag.position.x = 0.04; // folhas aparecendo de um lado
    const livro = new THREE.Group(); livro.add(capa); livro.add(pag);
    livro.position.y = y; livro.rotation.y = b[3]; livros.add(livro);
  });
  const corpoNoteMat = new THREE.MeshLambertMaterial();
  const telaTex = texPixel(32, 20, function (c, w, h) {
    c.fillStyle = cols.surface; c.fillRect(0, 0, w, h);
    c.fillStyle = cols.gold; c.fillRect(0, 0, w, 3); // barra de título
    const r = rnd(5), tinta = [cols.lilac, cols.matcha, cols.rose, cols.muted || cols.glass];
    for (let y = 5; y < h - 1; y += 3) { // linhas de texto/código
      let x = 2 + Math.floor(r() * 3) * 2;
      while (x < w - 4) { const l = 2 + Math.floor(r() * 6); c.fillStyle = tinta[Math.floor(r() * tinta.length)]; c.fillRect(x, y, Math.min(l, w - 2 - x), 1); x += l + 2; }
    }
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.72), corpoNoteMat);
  base.position.y = 0.025; note.add(base);
  const teclado = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.36), new THREE.MeshLambertMaterial({ color: 0x3a2e2a }));
  teclado.rotation.x = -Math.PI / 2; teclado.position.set(0, 0.052, 0.08); note.add(teclado);
  const dobra = new THREE.Group(); dobra.position.set(0, 0.05, -0.36); dobra.rotation.x = -0.32; note.add(dobra);
  const tampa = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.7, 0.04), corpoNoteMat);
  tampa.position.y = 0.35; dobra.add(tampa);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), new THREE.MeshBasicMaterial({ map: telaTex }));
  tela.position.set(0, 0.35, 0.021); dobra.add(tela);
  note.rotation.y = -0.45; livros.rotation.y = -0.2;

  let area = document.documentElement.dataset.area === "trab" ? "trab" : "est", pop = 0;
  function mostrarArea() { livros.visible = area === "est"; note.visible = area === "trab"; }
  mostrarArea();
  document.addEventListener("matcha:area", function (e) { area = e.detail === "trab" ? "trab" : "est"; mostrarArea(); pop = 1; pedir(); });
  function crescer(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } // "pulinho"

  /* ---------- Tema, hora do dia e chuva ---------- */
  function cores() {
    madeira.redesenhar(); ripasBalcao.redesenhar(); papel.redesenhar(); chuvaTex.redesenhar(); ceuTex.redesenhar();
    molduraMat.color.set(cols.wood); pratoMat.color.set(cols.gold); ceraMat.color.set(cols.cup);
    estrelas.forEach(function (s, i) { s.material.color.set(cols[ESTRELAS[i][4]]); });
    capas[0].color.set(cols.lilac); capas[1].color.set(cols.rose); capas[2].color.set(cols.matcha);
    paginasMat.color.set(cols.cup); corpoNoteMat.color.set(cols.glass); telaTex.redesenhar();
  }
  function aplicarPeriodo(p) {
    per = p; velaManual = null; ceuTex.redesenhar();
    const noite = p === "noite";
    hemi.intensity = noite ? 1.35 : p === "entardecer" ? 2.0 : 2.4;
    sol.intensity = noite ? 0.5 : 1.5;
    sol.color.set(noite ? "#b9b0e6" : p === "entardecer" ? "#ffd2a8" : p === "manha" ? "#fff2dc" : "#ffffff");
    acender(noite);
    pedir();
  }
  aplicarPeriodo(per);
  aoMudarPeriodo(aplicarPeriodo);
  document.addEventListener("matcha:chuva", function (e) {
    chuva = !!e.detail; chuvaMesh.visible = chuva; ceuTex.redesenhar(); pedir();
  });

  return {
    cores: cores,
    /** Anima o que precisa: 0 = nada, 1 = só a chuva (~20 quadros/s basta), 2 = o pulinho da troca de área. */
    animar: function (dt) {
      let pede = 0;
      if (chuva) { chuvaTex.offset.y += dt * 1.4; chuvaTex.offset.x -= dt * 0.15; pede = 1; }
      if (pop > 0) {
        pop = Math.max(0, pop - dt * 2.8);
        const s = crescer(1 - pop) * (pop > 0.999 ? 0 : 1);
        (area === "trab" ? note : livros).scale.setScalar(Math.max(0.001, s));
        if (pop > 0) pede = 2;
      }
      return pede;
    },
    /** Toque na cena: true se acertou a vela (acende/apaga). */
    tocar: function (raycaster) {
      if (!raycaster.intersectObject(vela, true).length) return false;
      velaManual = !acesa; acender(velaManual); pedir(); return true;
    },
  };
}
