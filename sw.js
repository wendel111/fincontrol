// FinControl — Service Worker.
// Objetivo: o app abre offline, MAS nunca fica preso a arquivos antigos depois de uma publicação.
//  - HTML/JS/manifesto: "rede primeiro" (sempre tenta a versão nova; cai no cache se estiver offline ou lento).
//  - Ícones: cache com revalidação em segundo plano.
//  - A cada publicação, aumente VERSION aqui E o <meta name="fincontrol-build"> no index.html.
// IMPORTANTE: este arquivo NUNCA toca em localStorage (os dados financeiros ficam fora do cache) e só apaga
// caches antigos do próprio FinControl (prefixo abaixo).
const VERSION = "4.0.0";
const CACHE_PREFIX = "fincontrol-pwa-";
const CACHE_NAME = CACHE_PREFIX + VERSION;
const NETWORK_TIMEOUT_MS = 4000;
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/favicon.svg",
  "./icons/icon-96.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./vendor/chartjs/chart.umd.min.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // cache: "reload" ignora o cache HTTP do navegador: o pré-cache nunca guarda arquivo antigo.
      cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "reload" })))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "GET_VERSION" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION, cache: CACHE_NAME });
  }
  if (data.type === "SKIP_WAITING") self.skipWaiting();
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

async function networkFirst(request, isNavigation) {
  const cache = await caches.open(CACHE_NAME);
  const network = fetch(request, { cache: "no-cache" }).then((response) => {
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  });
  try {
    return await withTimeout(network, NETWORK_TIMEOUT_MS);
  } catch (error) {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (isNavigation ? (await cache.match("./index.html")) || (await cache.match("./")) : undefined);
    if (cached) return cached;
    return network; // sem cache: espera a rede (ou falha de verdade)
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const refresh = fetch(request).then((response) => {
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  });
  if (cached) {
    refresh.catch(() => {});
    return cached;
  }
  return refresh;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // CDN (Chart.js, fontes) fica com o navegador

  if (url.pathname.endsWith("/sw.js")) return; // o navegador atualiza o próprio SW sem passar por aqui

  const isNavigation = request.mode === "navigate";
  const isCode = /\.(?:html|js|css|webmanifest|json)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (isNavigation || isCode) {
    event.respondWith(networkFirst(request, isNavigation));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
