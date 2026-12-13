/* Sons: aviso de fim de ciclo (sininho, música própria ou nada) e sons ambiente
   do café (chuva e lareira), todos gerados com Web Audio.
   No iPhone o som só toca depois de um toque: chame unlock() no clique de "Começar". */

import { $ } from "./efeitos.js";
import { ler, gravar, lerMusica, gravarMusica } from "./storage.js";
import { setChuva } from "./janela.js";

let actx = null;
export function unlock() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch (e) {}
}

/* ---------- Aviso de fim de ciclo ---------- */
let sndMode = ler("som") || "sino", song = null, songUrl = lerMusica();

export function chime() {
  if (sndMode === "nada") return;
  if (sndMode === "musica" && songUrl) {
    try {
      if (!song) song = new Audio(songUrl);
      song.currentTime = 0; song.play().catch(function () { bell(); });
      return;
    } catch (e) {}
  }
  bell();
}
export function hush() { if (song) { song.pause(); song.currentTime = 0; } }

function bell() {
  try {
    unlock(); const a = actx;
    [523.25, 659.25, 783.99].forEach(function (f, i) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(a.destination);
      const t = a.currentTime + i * 0.22;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.start(t); o.stop(t + 1.2);
    });
  } catch (e) {}
}

const sel = $("snd"), info = $("sndinfo");
function soundUI() {
  sel.value = sndMode; $("filerow").hidden = sndMode !== "musica";
  info.textContent = sndMode === "musica" ? (songUrl ? "Música escolhida. Ela toca inteira até você parar." : "Escolha um arquivo de áudio do seu computador.") : "";
}
sel.addEventListener("change", function () { sndMode = sel.value; gravar("som", sndMode); soundUI(); });
$("file").addEventListener("change", function () {
  const f = this.files && this.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = function () {
    songUrl = rd.result; song = null;
    soundUI();
    if (!gravarMusica(songUrl)) info.textContent = "Música escolhida. É grande demais para salvar, então escolha de novo da próxima vez que abrir.";
  };
  rd.readAsDataURL(f);
});
$("test").addEventListener("click", function () { unlock(); chime(); });
$("hush").addEventListener("click", hush);
soundUI();

/* ---------- Sons ambiente ---------- */
let ambGain = null; const amb = {};
function master() {
  unlock();
  if (!ambGain) { ambGain = actx.createGain(); ambGain.gain.value = +$("vol").value; ambGain.connect(actx.destination); }
  return ambGain;
}
function noise(kind) {
  const len = actx.sampleRate * 3, b = actx.createBuffer(1, len, actx.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  const s = actx.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
function startRain() {
  const out = master(), s = noise("white"), hp = actx.createBiquadFilter(), lp = actx.createBiquadFilter(), g = actx.createGain();
  hp.type = "highpass"; hp.frequency.value = 500; lp.type = "lowpass"; lp.frequency.value = 2600; g.gain.value = 0.22;
  s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); s.start();
  return { stop: function () { s.stop(); } };
}
function startFire() {
  const out = master(), s = noise("brown"), lp = actx.createBiquadFilter(), g = actx.createGain();
  lp.type = "lowpass"; lp.frequency.value = 450; g.gain.value = 0.55; s.connect(lp); lp.connect(g); g.connect(out); s.start();
  const iv = setInterval(function () {
    if (Math.random() < 0.55) return;
    const n = Math.floor(actx.sampleRate * 0.02), bb = actx.createBuffer(1, n, actx.sampleRate), dd = bb.getChannelData(0);
    for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), cg = actx.createGain();
    bp.type = "bandpass"; bp.frequency.value = 1500 + Math.random() * 2500; cg.gain.value = 0.12 + Math.random() * 0.35;
    src.buffer = bb; src.connect(bp); bp.connect(cg); cg.connect(out); src.start();
  }, 120);
  return { stop: function () { s.stop(); clearInterval(iv); } };
}
function toggleAmb(id, fn, onChange) {
  const b = $(id);
  b.addEventListener("click", function () {
    const on = b.getAttribute("aria-pressed") !== "true";
    try { if (on) amb[id] = fn(); else if (amb[id]) { amb[id].stop(); amb[id] = null; } } catch (e) {}
    b.setAttribute("aria-pressed", on ? "true" : "false");
    if (onChange) onChange(on);
  });
}
toggleAmb("a-chuva", startRain, setChuva);
toggleAmb("a-lareira", startFire);
$("vol").addEventListener("input", function () { if (ambGain) ambGain.gain.value = +this.value; });
