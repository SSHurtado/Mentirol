/* Guarda una copia de Mentirol para que se abra sin conexión.
   Con conexión manda siempre la red, así que nadie se queda en una versión vieja. */
const CAJA = "mentirol-2", BASE = new URL("./", self.location).href, ESPERA = 4000;
const COSAS = ["./", "tarjetas.json", "app.webmanifest", "iconos/mentirol-192.png", "iconos/mentirol-512.png", "iconos/mentirol-iphone.png"];
const pide = x => new Request(new URL(x, BASE), { cache: "no-cache" });

self.addEventListener("install", e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(COSAS.map(pide))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(l => Promise.all(l.filter(k => k.startsWith("mentirol-") && k !== CAJA).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), dir = u.origin + u.pathname;
  if (e.request.method !== "GET" || !dir.startsWith(BASE)) return;
  let cosa = dir.slice(BASE.length);
  if (cosa === "" || cosa === "index.html") cosa = "./";      // sin el código de la partida, que no se guarda
  if (!COSAS.includes(cosa)) return;
  const red = fetch(pide(cosa)).then(r => { if (!r.ok) throw new Error(r.status); return [r, r.clone()]; });
  e.waitUntil(red.then(async ([, copia]) => (await caches.open(CAJA)).put(pide(cosa).url, copia)).catch(() => {}));
  e.respondWith((async () => {
    const viva = red.then(([r]) => r, () => null);
    return await Promise.race([viva, new Promise(r => setTimeout(r, ESPERA))])
      || await (await caches.open(CAJA)).match(pide(cosa).url) || await viva || Response.error();
  })());
});
