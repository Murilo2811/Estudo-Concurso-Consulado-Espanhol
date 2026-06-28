// Service worker do PWA. App-shell cache-first; navegação network-first;
// /api/* nunca é cacheado (chamadas de IA/database são sempre dinâmicas).
// Suba o número da versão para invalidar o cache antigo num novo deploy.
const CACHE = "consulado-es-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  // Pré-cache só do shell mínimo; os assets com hash entram em runtime.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/index.html"])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // POSTs (/api) passam direto pela rede
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // CDNs/externos: sem intercept
  if (url.pathname.startsWith("/api/")) return;     // dados dinâmicos: só rede

  // Navegação (HTML): rede primeiro p/ pegar updates, cai no cache offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          caches.open(CACHE).then((c) => c.put("/index.html", res.clone()));
          return res;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Assets estáticos (JS/CSS/img com hash): cache-first, popula ao buscar.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
    )
  );
});
