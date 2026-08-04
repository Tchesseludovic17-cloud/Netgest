import React, { useEffect, useRef, useState } from 'react';
import { enqueueSale } from '../lib/offlineQueue';

// NOTE: Ce composant doit être rendu uniquement côté client (Next.js SSR-safe).
// Il tente BarcodeDetector puis bascule sur un decodeur JS si nécessaire.

type Props = {
  maquisId: string;
  produitMap: { [codeBarre: string]: { id: string; nom: string; prix: number } };
  employeId?: string | null;
  isPatron?: boolean;
};

export default function Scanner({ maquisId, produitMap, employeId, isPatron }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId: number | null = null;
    let barcodeDetector: any = null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    async function startCamera() {
      setMessage(null);
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        console.error('Erreur accès caméra:', err);
        setMessage('Impossible d’accéder à la caméra. Vérifiez les permissions et que le site est en HTTPS.');
        return;
      }

      // Essayer BarcodeDetector si disponible
      if ('BarcodeDetector' in window) {
        try {
          // @ts-ignore
          barcodeDetector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_e', 'code_128', 'qr_code'] });
        } catch (e) {
          barcodeDetector = null;
        }
      }

      setScanning(true);

      if (barcodeDetector) {
        const loop = async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) {
            rafId = requestAnimationFrame(loop);
            return;
          }
          try {
            const detections = await barcodeDetector.detect(videoRef.current);
            if (detections && detections.length) {
              const raw = detections[0].rawValue;
              handleDetectedCode(raw);
            }
          } catch (e) {
            console.warn('BarcodeDetector erreur', e);
          }
          rafId = requestAnimationFrame(loop);
        };
        loop();
      } else {
        // fallback simple: capturer frame toutes les 300ms et traiter via decodeur externe si intégré
        const fallbackLoop = async () => {
          if (!videoRef.current || !ctx) {
            rafId = window.setTimeout(fallbackLoop, 300) as unknown as number;
            return;
          }
          const w = videoRef.current.videoWidth;
          const h = videoRef.current.videoHeight;
          if (!w || !h) {
            rafId = window.setTimeout(fallbackLoop, 300) as unknown as number;
            return;
          }
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(videoRef.current, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          // Ici on pourrait appeler un décodeur JS (ex: @zxing/library) pour analyser imageData
          // Pour simplicité, on n'implémente pas le décodeur complet ici.
          rafId = window.setTimeout(fallbackLoop, 300) as unknown as number;
        };
        fallbackLoop();
        setMessage('Scanner : API native non disponible. Utiliser le bouton manuel si impossible.');
      }
    }

    startCamera();

    async function handleDetectedCode(code: string) {
      // Eviter double-détection
      setScanning(false);
      try {
        const prod = produitMap[code];
        if (!prod) {
          setMessage(`Code inconnu: ${code}. Vous pouvez l'ajouter via la configuration.`);
        } else {
          const vente = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            maquis_id: maquisId,
            produit_id: prod.id,
            employe_id: employeId || null,
            date_heure: new Date().toISOString(),
            montant: prod.prix,
            synchronise: false,
            code_barre: code,
          };
          await enqueueSale(vente);
          setMessage(`Vente enregistrée localement: ${prod.nom} — ${prod.prix} FCFA`);
        }
      } catch (err) {
        console.error('Erreur enregistrement vente', err);
        setMessage('Erreur interne lors de l’enregistrement de la vente.');
      }
      setTimeout(() => setScanning(true), 800);
    }

    return () => {
      setScanning(false);
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const manualAdd = async () => {
    // Le bouton manuel doit être visible au patron ; ici on montre l'exemple
    const nom = prompt('Nom du produit (ou code-barre) :');
    const prixS = prompt('Montant (en FCFA) :');
    if (!nom || !prixS) return;
    const montant = Number(prixS);
    const vente = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      maquis_id: maquisId,
      produit_id: null,
      employe_id: employeId || null,
      date_heure: new Date().toISOString(),
      montant,
      synchronise: false,
      description: `Ajout manuel: ${nom}`,
    };
    await enqueueSale(vente);
    setMessage('Vente manuelle ajoutée et enregistrée localement.');
  };

  return (
    <div>
      <div>
        <video ref={videoRef} style={{ width: '100%', height: 'auto' }} muted playsInline />
      </div>
      <div>
        <button onClick={() => setScanning((s) => !s)}>{scanning ? 'Pause' : 'Démarrer le scan'}</button>
        {isPatron && <button onClick={manualAdd} style={{ marginLeft: 8 }}>Ajouter manuellement</button>}
      </div>
      <div aria-live="polite" style={{ marginTop: 8 }}>{message}</div>
    </div>
  );
}
