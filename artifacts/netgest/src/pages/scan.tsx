import { useState, useEffect, useRef } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { useListProduits } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useOfflineQueue } from "@/hooks/use-offline-queue";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ScanLine, Search, AlertCircle, ShoppingCart, CameraOff } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

export default function Scan() {
  const { maquisId, employeId, role } = useSession();
  const { addVente } = useOfflineQueue();
  const { toast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  // Start scanning automatically when the page opens — scanner is the primary feature
  const [isScanning, setIsScanning] = useState(true);
  const [cameraError, setCameraError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: produits = [] } = useListProduits(maquisId!);

  const matchedProduct = scannedBarcode
    ? produits.find((p) => p.codeBarre === scannedBarcode)
    : null;

  useEffect(() => {
    if (!isScanning || !videoRef.current) return;

    const video = videoRef.current;
    let cancelled = false;

    setCameraError(false);

    const reader = new BrowserMultiFormatReader();

    reader
      .decodeFromConstraints(
        // Request the back (environment) camera explicitly for mobile
        { video: { facingMode: { ideal: "environment" } } },
        video,
        (result, _err) => {
          if (cancelled) return;
          if (result) {
            setScannedBarcode(result.getText());
            setIsScanning(false);
          }
        }
      )
      .then((controls) => {
        if (cancelled) {
          // cleanup already ran before .then() — stop immediately
          controls.stop();
        } else {
          controlsRef.current = controls;
        }
      })
      .catch((_err) => {
        if (!cancelled) {
          setCameraError(true);
          setIsScanning(false);
        }
      });

    return () => {
      cancelled = true;
      if (controlsRef.current) {
        try {
          controlsRef.current.stop();
        } catch (e) {
          // ignore
        }
        controlsRef.current = null;
      }
    };
  }, [isScanning]);

  const confirmSale = (produitId: number, montant: number) => {
    const vente = {
      maquiId: maquisId!,
      produitId,
      employeId: role === "employe" ? employeId : undefined,
      montant,
      dateHeure: new Date().toISOString(),
    };
    addVente(vente);
    setScannedBarcode(null);
    setDrawerOpen(false);
    toast({
      title: "Vente enregistrée",
      description: "La vente a été ajoutée à la file.",
    });
    // Auto-restart scanning
    setIsScanning(true);
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Viewfinder area */}
      <div className="flex-1 bg-black relative flex flex-col items-center justify-center overflow-hidden">
        {/* Video element — autoPlay + playsInline + muted are required for mobile */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${isScanning ? "opacity-80" : "hidden"}`}
        />

        {!isScanning && !cameraError && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <ScanLine className="w-16 h-16 text-white/20" />
          </div>
        )}

        {cameraError && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 px-8">
            <CameraOff className="w-16 h-16 text-white/40" />
            <p className="text-white/70 text-center text-sm">
              Impossible d'accéder à la caméra. Vérifiez les permissions ou utilisez la sélection manuelle.
            </p>
          </div>
        )}

        {/* Scanning frame overlay */}
        {isScanning && (
          <div className="z-10 w-64 h-64 border-2 border-primary/50 rounded-2xl relative pointer-events-none">
            <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-primary rounded-tl-xl" />
            <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-primary rounded-tr-xl" />
            <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-primary rounded-bl-xl" />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-primary rounded-br-xl" />
          </div>
        )}

        {/* Main action button */}
        <div className="absolute bottom-8 left-0 right-0 px-6 flex justify-center gap-4 z-20">
          {!isScanning ? (
            <Button
              size="lg"
              onClick={() => setIsScanning(true)}
              className="h-16 text-lg w-full max-w-xs shadow-xl font-bold rounded-2xl"
            >
              <ScanLine className="mr-2" /> Scanner un produit
            </Button>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setIsScanning(false)}
              className="h-16 text-lg w-full max-w-xs shadow-xl font-bold rounded-2xl"
            >
              Annuler
            </Button>
          )}
        </div>
      </div>

      {/* Scanned product result */}
      {scannedBarcode && (
        <div className="absolute inset-x-4 top-20 bg-card rounded-2xl p-6 shadow-2xl z-30 animate-in fade-in slide-in-from-bottom-4">
          {matchedProduct ? (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <ShoppingCart className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-display font-bold">{matchedProduct.nom}</h2>
                <p className="text-3xl font-bold text-primary mt-2">{matchedProduct.prix} F</p>
              </div>
              <Button
                size="lg"
                className="w-full h-14 text-lg rounded-xl"
                onClick={() => confirmSale(matchedProduct.id, matchedProduct.prix)}
              >
                Valider la vente
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setScannedBarcode(null);
                  setIsScanning(true);
                }}
              >
                Annuler
              </Button>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>
              <div>
                <h2 className="text-xl font-display font-bold">Produit inconnu</h2>
                <p className="text-muted-foreground mt-1">Code: {scannedBarcode}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Assignez ce code à un produit depuis le stock.
                </p>
              </div>
              <Button
                variant="outline"
                className="w-full h-14"
                onClick={() => {
                  setScannedBarcode(null);
                  setIsScanning(true);
                }}
              >
                Scanner à nouveau
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Manual product selection drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerTrigger asChild>
          <div className="absolute top-4 right-4 z-20">
            <Button
              variant="secondary"
              size="icon"
              className="h-12 w-12 rounded-full shadow-lg"
              onClick={() => setIsScanning(false)}
            >
              <Search className="w-6 h-6" />
            </Button>
          </div>
        </DrawerTrigger>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader>
            <DrawerTitle>Sélection manuelle</DrawerTitle>
            <DrawerDescription>Choisissez le produit vendu</DrawerDescription>
          </DrawerHeader>
          <div className="p-4 overflow-y-auto grid grid-cols-2 gap-3 max-h-[60vh]">
            {produits.map((p) => (
              <button
                key={p.id}
                onClick={() => confirmSale(p.id, p.prix)}
                className="flex flex-col items-center p-4 bg-card border rounded-xl active:scale-95 transition-transform"
              >
                <span className="font-bold text-center leading-tight mb-2">{p.nom}</span>
                <span className="text-primary font-bold">{p.prix} F</span>
              </button>
            ))}
            {produits.length === 0 && (
              <div className="col-span-2 text-center py-8 text-muted-foreground">
                Aucun produit disponible.
              </div>
            )}
          </div>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline" className="h-14">
                Fermer
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
