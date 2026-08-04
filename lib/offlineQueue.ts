// Queue simple basée sur localforage (IndexedDB) pour stocker ventes localement.
// Installer: pnpm add -w localforage  (ou ajouter à votre package.json)
import localforage from 'localforage';

localforage.config({
  name: 'netgest',
  storeName: 'ventes_queue',
});

type Vente = any;

const QUEUE_KEY = 'ventes_queue_v1';

export async function enqueueSale(vente: Vente) {
  const q: Vente[] = (await localforage.getItem(QUEUE_KEY)) || [];
  q.push(vente);
  await localforage.setItem(QUEUE_KEY, q);
}

export async function peekQueue(): Promise<Vente[]> {
  return (await localforage.getItem(QUEUE_KEY)) || [];
}

export async function flushSynced(syncedIds: string[]) {
  const q: Vente[] = (await localforage.getItem(QUEUE_KEY)) || [];
  const remaining = q.filter((v) => !syncedIds.includes(v.id));
  await localforage.setItem(QUEUE_KEY, remaining);
}

export async function clearQueue() {
  await localforage.setItem(QUEUE_KEY, []);
}
