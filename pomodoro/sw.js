/* Service worker do Matcha Pomodoro.
   TODA publicação troca a versão abaixo (vN → vN+1). Sem isso, o iPhone continua
   mostrando a versão antiga. Se criar um arquivo novo, coloque-o em ARQUIVOS. */
const CACHE = "matcha-pomodoro-v16";
/* Three.js (copo 3D). Mesma URL do importmap do index.html. */
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
const ARQUIVOS = [
  "./", "index.html", "styles.css", "manifest.webmanifest",
  "icon-180.png", "icon-192.png", "icon-512.png",
  "js/app.js", "js/storage.js", "js/efeitos.js", "js/timer.js", "js/copo.js",
  "js/historico.js", "js/vitrine.js", "js/sons.js", "js/janela.js", "js/ios.js",
  "js/pip.js", "js/distracoes.js", "js/tarefas.js", "js/atalhos.js", "js/copo3d.js", "js/cafe3d.js", "js/ceu.js", "js/telas.js",
  "js/banca3d.js", "js/entrada.js", "js/telacheia.js"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // Three.js é opcional: se a CDN falhar, a instalação continua (o copo fica 2D)
      return c.addAll(ARQUIVOS).then(function () { return c.add(THREE_URL).catch(function () {}); });
    }).then(function () {
      // Versões antigas (antes do aviso "Nova versão disponível") não sabem pedir a
      // atualização: nesse caso a nova versão assume sozinha. Nas próximas, espera o toque.
      return caches.keys().then(function (ks) {
        const temAviso = ks.some(function (k) { return k.indexOf("matcha-pomodoro-") === 0 && k !== CACHE; });
        if (!temAviso) return self.skipWaiting();
      });
    })
  );
});

self.addEventListener("message", function (e) { if (e.data === "atualizar") self.skipWaiting(); });

self.addEventListener("activate", function (e) {
  // Apaga só os caches antigos do pomodoro (o portfólio usa o mesmo endereço).
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("matcha-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Primeiro o cache (funciona offline); se não estiver no cache, busca na rede e guarda
   (ex.: fontes do Google). */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: e.request.mode === "navigate" }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) c.put(e.request, res.clone());
        return res;
      });
    });
  }));
});
