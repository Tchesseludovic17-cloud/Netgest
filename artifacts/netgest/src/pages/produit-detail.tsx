import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useListProduits, useUpdateProduit } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, Barcode, Save } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListProduitsQueryKey } from "@workspace/api-client-react";
import { BrowserMultiFormatReader } from "@zxing/browser";

export default function ProduitDetail() {
  const [, params] = useRoute("/produit/:id");
  const [, setLocation] = useLocation();
  const { maquisId, role } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const id = Number(params?.id);
  const { data: produits = [] } = useListProduits(maquisId!, {
    query: { enabled: !!maquisId }
  });

  const produit = produits.find(p => p.id === id);
  const updateMutation = useUpdateProduit();

  const [prix, setPrix] = useState("");
  const [stockActuel, setStockActuel] = useState("");
  const [codeBarre, setCodeBarre] = useState("");
  
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (produit) {
      setPrix(String(produit.prix));
      setStockActuel(String(produit.stockActuel));
      setCodeBarre(produit.codeBarre || "");
    }
  }, [produit]);

  useEffect(() => {
    let controls: any = null;
    const reader = new BrowserMultiFormatReader();

    if (isScanning && videoRef.current) {
      reader.decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
        if (result) {
          setCodeBarre(result.getText());
          setIsScanning(false);
          toast({ title: "Code-barres capturé" });
        }
      }).then(c => { controls = c; }).catch(console.error);
    }

    return () => {
      if (controls) {
        controls.stop();
      }
    };
  }, [isScanning, toast]);

  if (!produit) return <div className="p-4 text-center">Produit introuvable</div>;

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync({
        id,
        data: {
          prix: Number(prix),
          stockActuel: Number(stockActuel),
          codeBarre: codeBarre || null,
        }
      });
      queryClient.invalidateQueries({ queryKey: getListProduitsQueryKey(maquisId!) });
      toast({ title: "Produit mis à jour" });
      setLocation('/stock');
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const canEdit = role === 'patron';

  return (
    <div className="flex flex-col h-full bg-background relative pb-20">
      
      {/* Header */}
      <header className="flex items-center p-4 border-b bg-card shrink-0">
        <Button variant="ghost" size="icon" onClick={() => setLocation('/stock')} className="mr-2">
          <ChevronLeft className="w-6 h-6" />
        </Button>
        <h1 className="text-xl font-display font-bold truncate">{produit.nom}</h1>
      </header>

      {/* Content */}
      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        
        <div className="space-y-4 bg-card border rounded-2xl p-6">
          
          <div className="space-y-2">
            <Label className="text-muted-foreground">Prix (F CFA)</Label>
            <Input 
              type="number" 
              value={prix} 
              onChange={e => setPrix(e.target.value)} 
              className="text-2xl font-bold h-14" 
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Stock Actuel</Label>
            <Input 
              type="number" 
              value={stockActuel} 
              onChange={e => setStockActuel(e.target.value)} 
              className="text-2xl font-bold font-mono h-14" 
            />
            <p className="text-xs text-muted-foreground">Tout le monde peut mettre à jour le stock après un inventaire physique.</p>
          </div>

          <div className="space-y-2 pt-4 border-t">
            <Label className="text-muted-foreground">Code-barres</Label>
            <div className="flex gap-2">
              <Input 
                value={codeBarre} 
                onChange={e => setCodeBarre(e.target.value)} 
                placeholder="Aucun code-barres" 
                className="font-mono h-12 flex-1"
                disabled={!canEdit}
              />
              {canEdit && (
                <Button variant="outline" size="icon" className="h-12 w-12 shrink-0" onClick={() => setIsScanning(!isScanning)}>
                  <Barcode className="w-6 h-6" />
                </Button>
              )}
            </div>
            
            {isScanning && (
              <div className="relative h-48 bg-black rounded-xl overflow-hidden mt-4">
                <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 border-4 border-primary/50 m-4 rounded-lg pointer-events-none" />
                <Button size="sm" variant="secondary" className="absolute bottom-2 right-2" onClick={() => setIsScanning(false)}>
                  Annuler
                </Button>
              </div>
            )}
          </div>

        </div>

        <Button size="lg" className="w-full h-14 text-lg rounded-xl" onClick={handleSave} disabled={updateMutation.isPending}>
          <Save className="mr-2" /> {updateMutation.isPending ? "Sauvegarde..." : "Enregistrer les modifications"}
        </Button>

      </div>
    </div>
  );
}
