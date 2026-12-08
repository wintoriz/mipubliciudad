self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;
  // No intercepta audios MP3 ni la hoja de Google Sheets para evitar cortes en segundo plano
  if (url.endsWith(".mp3") || url.includes("docs.google.com")) {
    return;
  }
  event.respondWith(fetch(event.request));
});
