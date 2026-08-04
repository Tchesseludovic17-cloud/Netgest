// Fonction de synchronisation : à appeler quand online (ex: on 'online' event, ou via SW sync)
import { peekQueue, flushSynced } from '../lib/offlineQueue';

const API_BASE = '/api'; // ajuster selon votre backend

export async function syncVentes() {
  if (!navigator.onLine) return;
  const queue = await peekQueue();
  if (!queue.length) return;

  const syncedIds: string[] = [];
  for (const vente of queue) {
    try {
      const res = await fetch(`${API_BASE}/ventes/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vente),
      });
      if (res.ok) {
        syncedIds.push(vente.id);
      } else {
        console.warn('échec sync vente', await res.text());
      }
    } catch (err) {
      console.warn('erreur réseau pendant sync', err);
      break; // stopper pour réessayer plus tard
    }
  }
  if (syncedIds.length) {
    await flushSynced(syncedIds);
  }
}
