/* global clients */
self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || event.request.mode !== "navigate" ||
      url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  event.respondWith(fetch(event.request).catch(() => {
    const english = /^\/en(?:\/|$)/.test(url.pathname);
    const name = english ? "My Car" : "ماشین من";
    const title = english ? "You’re offline" : "اتصال اینترنت قطع است";
    const message = english ? "Reconnect and reload to use My Car." : "پس از اتصال دوباره، صفحه را تازه‌سازی کنید.";
    return new Response(`<!doctype html>
      <html lang="${english ? "en" : "fa"}" dir="${english ? "ltr" : "rtl"}">
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${name} · ${title}</title>
        <main><h1>${title}</h1><p>${message}</p></main>
      </html>`, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }));
});
