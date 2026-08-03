import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateCloture, useGetDashboard } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { Calculator, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function Cloture() {
  const { maquisId, employeId, role } = useSession();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [montantCompte, setMontantCompte] = useState("");
  const [clotureResult, setClotureResult] = useState<{ attendu: number; compte: number; ecart: number } | null>(null);

  const { data: dashboard } = useGetDashboard(maquisId!);

  const clotureMutation = useCreateCloture();

  const handleCloture = async () => {
    if (!montantCompte) return;

    try {
      const result = await clotureMutation.mutateAsync({
        maquiId: maquisId!,
        data: {
          date: new Date().toISOString().split("T")[0], // YYYY-MM-DD
          montantCompte: Number(montantCompte),
          employeId: role === "employe" ? employeId : undefined,
        },
      });
      
      setClotureResult({
        attendu: result.montantAttendu,
        compte: result.montantCompte,
        ecart: result.ecart
      });

      toast({ title: "Clôture enregistrée" });
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  if (clotureResult) {
    const isOk = clotureResult.ecart >= 0;
    
    return (
      <div className="flex flex-col h-full bg-background relative pb-20">
        <header className="flex items-center p-4 border-b bg-card shrink-0">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/dashboard')} className="mr-2">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h1 className="text-xl font-display font-bold">Résultat Clôture</h1>
        </header>

        <div className="p-6 space-y-8 flex-1 flex flex-col items-center justify-center text-center">
          
          {isOk ? (
            <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-12 h-12" />
            </div>
          ) : (
            <div className="w-24 h-24 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-12 h-12" />
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-3xl font-display font-bold">{isOk ? "Caisse Juste" : "Écart de Caisse !"}</h2>
            <p className="text-muted-foreground text-lg">
              {isOk ? "Tout l'argent est là. Bon travail !" : "Il manque de l'argent par rapport aux ventes enregistrées."}
            </p>
          </div>

          <div className="w-full bg-card border rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center text-lg">
              <span className="text-muted-foreground">Attendu (Système)</span>
              <span className="font-bold">{clotureResult.attendu.toLocaleString('fr-FR')} F</span>
            </div>
            <div className="flex justify-between items-center text-lg">
              <span className="text-muted-foreground">Compté (Physique)</span>
              <span className="font-bold">{clotureResult.compte.toLocaleString('fr-FR')} F</span>
            </div>
            <div className="pt-4 border-t flex justify-between items-center text-xl font-bold">
              <span>Écart</span>
              <span className={isOk ? "text-green-600" : "text-destructive"}>
                {clotureResult.ecart > 0 ? "+" : ""}{clotureResult.ecart.toLocaleString('fr-FR')} F
              </span>
            </div>
          </div>

          <Button size="lg" className="w-full h-14 text-lg rounded-xl mt-auto" onClick={() => setLocation('/dashboard')}>
            Retour au tableau de bord
          </Button>

        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background relative pb-20">
      
      <header className="flex items-center p-4 border-b bg-card shrink-0">
        <Button variant="ghost" size="icon" onClick={() => setLocation('/dashboard')} className="mr-2">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <h1 className="text-xl font-display font-bold">Clôture de Caisse</h1>
      </header>

      <div className="p-6 space-y-8 flex-1">
        
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calculator className="w-8 h-8 text-primary" />
          </div>
          <p className="text-muted-foreground font-medium uppercase tracking-wider text-sm">
            {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
          </p>
          <h2 className="text-2xl font-display font-bold">Combien d'argent avez-vous en caisse ?</h2>
        </div>

        <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
          <div className="space-y-4">
            <Label className="text-lg">Montant total compté (F CFA)</Label>
            <Input 
              type="number" 
              value={montantCompte} 
              onChange={e => setMontantCompte(e.target.value)} 
              className="text-4xl font-display font-bold h-20 text-center text-primary" 
              placeholder="0"
              autoFocus
            />
          </div>
          
          <div className="bg-muted p-4 rounded-xl text-sm text-muted-foreground flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>Le système comparera ce montant avec les ventes de la journée ({dashboard?.caJour.toLocaleString('fr-FR') || 0} F théorique) pour calculer l'écart.</p>
          </div>
        </div>

        <Button 
          size="lg" 
          className="w-full h-16 text-lg rounded-xl shadow-lg" 
          onClick={handleCloture} 
          disabled={!montantCompte || clotureMutation.isPending}
        >
          {clotureMutation.isPending ? "Calcul en cours..." : "Valider la clôture"}
        </Button>

      </div>
    </div>
  );
}
