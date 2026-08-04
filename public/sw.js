// Exemple minimal de service worker pour stratégie PWA et sync (Background Sync API si supportée).
// Pour Next.js, la configuration exacte dépend de votre setup (next-pwa, workbox, etc).
self.addEventListener('install', (e) => {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  clients.claim();
});

// Exemple d'écoute d'un message pour forcer sync depuis le client
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SYNC_VENTES') {
    // Vous pourriez déclencher un fetch ici ou utiliser Background Sync API
    // L'implémentation dépend de la structure backend.
  }
});
