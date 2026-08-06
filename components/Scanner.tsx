import React, { useEffect, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { enqueueSale } from '../lib/offlineQueue';

// NOTE: Ce composant doit être rendu uniquement côté client (Next.js SSR-safe).
// Utilise html5-qrcode pour scanner les codes-barres et QR codes.

type Props = {
  maquisId: string;
  produitMap: {
    [codeBarre: string]: {
      id: string;
      nom: string;
      prix: number;
      stockActuel: number;
      seuilAlerte: number;
      stockDepart: number;
    };
  };
  onStockUpdate?: (produitId: string, newStock: number) => void;
  employeId?: string | null;
  isPatron?: boolean;
};

export default function Scanner({ maquisId, produitMap, employeId, isPatron, onStockUpdate }: Props) {
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'warning' | 'error'>('success');
  const scannerRef = React.useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    async function initializeScanner() {
      setMessage(null);
      try {
        const scanner = new Html5Qrcode('reader', {
          formFactor: 'portrait',
          aspectRatio: 0.5625,
        });

        scannerRef.current = scanner;

        // Configuration pour scanner les codes QR et codes-barres
        const config = {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 0.5625,
          disableFlip: false,
        };

        // Démarrer le scanner avec la caméra arrière
        await scanner.start(
          { facingMode: 'environment' },
          config,
          async (decodedText: string) => {
            // Code détecté
            if (scanning) {
              await handleDetectedCode(decodedText);
            }
          },
          (error: any) => {
            // Silencieusement ignorer les erreurs de décodage
          }
        );

        setScanning(true);
      } catch (err) {
        console.error('Erreur initialisation scanner:', err);
        setMessage('Impossible d\'accéder à la caméra. Vérifiez les permissions et que le site est en HTTPS.');
        setScanning(false);
      }
    }

    initializeScanner();

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch((err) => console.error('Erreur arrêt scanner:', err));
        scannerRef.current = null;
      }
      setScanning(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDetectedCode(code: string) {
    // Eviter double-détection
    if (!scanning) return;
    setScanning(false);

    try {
      const prod = produitMap[code];
      if (!prod) {
        setMessageType('error');
        setMessage(`❌ Code inconnu: ${code}\nVeuillez l'ajouter via la configuration.`);
      } else {
        // Déduire 1 unité du stock
        const newStock = Math.max(0, prod.stockActuel - 1);
        const BOUTEILLES_PAR_CASIER = 12;
        const casierRestant = Math.floor(newStock / BOUTEILLES_PAR_CASIER);
        const bouteilleLot = newStock % BOUTEILLES_PAR_CASIER;

        // Enregistrer la vente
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

        // Notifier la mise à jour du stock
        if (onStockUpdate) {
          onStockUpdate(prod.id, newStock);
        }

        // Déterminer le type de message et son contenu
        let alerteMessage = '';
        
        // Vérifier si le stock est faible (seuil d'alerte)
        if (newStock <= prod.seuilAlerte) {
          setMessageType('warning');
          
          if (newStock === 0) {
            alerteMessage = `⚠️ RUPTURE DE STOCK: ${prod.nom}\nLe produit est épuisé! Réapprovisionnement urgent!`;
          } else if (newStock <= Math.floor(prod.seuilAlerte / 2)) {
            alerteMessage = `🚨 STOCK CRITIQUE: ${prod.nom}\nStock restant: ${casierRestant} casier${casierRestant > 1 ? 's' : ''} + ${bouteilleLot} bouteille${bouteilleLot > 1 ? 's' : ''}`;
          } else {
            alerteMessage = `⚠️ Stock faible: ${prod.nom}\nStock restant: ${casierRestant} casier${casierRestant > 1 ? 's' : ''} + ${bouteilleLot} bouteille${bouteilleLot > 1 ? 's' : ''}`;
          }
        } else {
          setMessageType('success');
          alerteMessage = `✅ Vente enregistrée: ${prod.nom}\n${prod.prix} FCFA | Stock: ${casierRestant} casier${casierRestant > 1 ? 's' : ''} + ${bouteilleLot} bouteille${bouteilleLot > 1 ? 's' : ''}`;
        }

        setMessage(alerteMessage);
      }
    } catch (err) {
      console.error('Erreur enregistrement vente', err);
      setMessageType('error');
      setMessage('❌ Erreur interne lors de l\'enregistrement de la vente.');
    }
    setTimeout(() => setScanning(true), 800);
  }

  const manualAdd = async () => {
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
      <div id="reader" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}></div>
      <div>
        <button onClick={() => setScanning((s) => !s)}>{scanning ? 'Pause' : 'Démarrer le scan'}</button>
        {isPatron && <button onClick={manualAdd} style={{ marginLeft: 8 }}>Ajouter manuellement</button>}
      </div>
      <div 
        aria-live="polite" 
        style={{ 
          marginTop: 8,
          padding: '12px',
          borderRadius: '4px',
          whiteSpace: 'pre-wrap',
          backgroundColor: 
            messageType === 'error' ? '#fee' :
            messageType === 'warning' ? '#ffe' :
            '#efe',
          color:
            messageType === 'error' ? '#c00' :
            messageType === 'warning' ? '#660' :
            '#060',
          minHeight: '40px',
          display: message ? 'block' : 'none',
        }}
      >
        {message}
      </div>
    </div>
  );
}
