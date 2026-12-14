/* Service worker da Minha rua (escopo /apps/).
   Estratégia "rede primeiro": com internet, sempre a versão mais nova (não precisa trocar a
   versão a cada publicação); sem internet, a última cópia guardada. Fontes do Google: cache primeiro.
   O nome do cache começa com "rua-" de propósito: o sw.js do pomodoro apaga os caches "matcha-*",
   e o daqui só apaga os "rua-*". (Os caches são compartilhados pelo site inteiro.) */
const CACHE = "rua-v1";
const ARQUIVOS = ["./", "index.html", "rua.css", "rua.js", "lojas.js", "dados.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("rua-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const FONTES = ["https://fonts.googleapis.com/", "https://fonts.gstatic.com/"];

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (FONTES.some((f) => req.url.startsWith(f))) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))),
  );
});
