import { useState, useEffect, useCallback } from 'react';
import { useSyncVentes } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import type { VenteInput } from '@workspace/api-client-react';

export interface PendingSale {
  localId: string;
  vente: VenteInput;
}

export function useOfflineQueue() {
  const [queue, setQueue] = useState<PendingSale[]>(() => {
    const stored = localStorage.getItem('netgest_offline_queue');
    return stored ? JSON.parse(stored) : [];
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const syncMutation = useSyncVentes();
  const { toast } = useToast();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    // Sync cross-tab/cross-component
    const handleStorage = () => {
      const stored = localStorage.getItem('netgest_offline_queue');
      setQueue(stored ? JSON.parse(stored) : []);
    };

    const handleCustomChange = (e: any) => {
      setQueue(e.detail);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('netgest_queue_changed', handleCustomChange);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('netgest_queue_changed', handleCustomChange);
    };
  }, []);

  const saveQueue = useCallback((newQueue: PendingSale[]) => {
    setQueue(newQueue);
    localStorage.setItem('netgest_offline_queue', JSON.stringify(newQueue));
    window.dispatchEvent(new CustomEvent('netgest_queue_changed', { detail: newQueue }));
  }, []);

  const addVente = useCallback((vente: VenteInput) => {
    console.debug('[offlineQueue] addVente', vente);
    const localId = Math.random().toString(36).substring(2, 9);
    const newQueue = [...queue, { localId, vente }];
    saveQueue(newQueue);
  }, [queue, saveQueue]);

  const removeVente = useCallback((localId: string) => {
    saveQueue(queue.filter(q => q.localId !== localId));
  }, [queue, saveQueue]);

  const syncAll = useCallback(() => {
    if (queue.length === 0 || !isOnline) return;

    syncMutation.mutate(
      { data: { ventes: queue.map(q => q.vente) } },
      {
        onSuccess: (data) => {
          if (data.synced > 0) {
            toast({
              title: "Synchronisation réussie",
              description: `${data.synced} vente(s) synchronisée(s).`,
            });
            saveQueue([]);
          }
          if (data.errors > 0) {
            toast({
              title: "Erreurs de synchronisation",
              description: `${data.errors} vente(s) n'ont pas pu être synchronisée(s).`,
              variant: "destructive",
            });
          }
        },
        onError: () => {
          toast({
            title: "Hors ligne",
            description: "La vente est en attente de synchronisation réseau.",
          });
        }
      }
    );
  }, [queue, isOnline, syncMutation, saveQueue, toast]);

  // Auto-sync quand on repasse en ligne
  useEffect(() => {
    if (isOnline && queue.length > 0) {
      syncAll();
    }
  }, [isOnline]); // Intentionnellement sans queue pour ne pas boucler

  return { queue, addVente, removeVente, syncAll, isOnline };
}
