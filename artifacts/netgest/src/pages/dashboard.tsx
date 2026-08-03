import { useLocation } from "wouter";
import { useGetDashboard, useListProduits, useGetAffiliations } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  TrendingUp,
  Users,
  AlertTriangle,
  Calculator,
  ArrowRight,
  Receipt,
  Share2,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { maquisId, maquisParrainage } = useSession();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: dashboard, isLoading } = useGetDashboard(maquisId!);
  const { data: produits = [] } = useListProduits(maquisId!);
  const { data: affiliations } = useGetAffiliations(maquisId!);

  const lowStockProducts = produits.filter((p) => p.stockBas);

  const copyParrainage = () => {
    const code = affiliations?.codeParrainage ?? maquisParrainage ?? "";
    if (code) {
      navigator.clipboard.writeText(code);
      toast({ title: "Code copié !" });
    }
  };

  if (isLoading || !dashboard) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Chargement du tableau de bord...
      </div>
    );
  }

  const parrainageCode = affiliations?.codeParrainage ?? maquisParrainage ?? "—";

  return (
    <div className="p-4 space-y-6 pb-6">
      {/* Date */}
      <div className="text-center pt-2">
        <p className="text-muted-foreground font-medium uppercase tracking-wider text-sm">
          {format(new Date(dashboard.date), "EEEE d MMMM yyyy", { locale: fr })}
        </p>
      </div>

      {/* Main KPI */}
      <div className="bg-primary text-primary-foreground p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <TrendingUp className="absolute -right-4 -top-4 w-32 h-32 opacity-10" />
        <h2 className="text-primary-foreground/80 font-medium">Chiffre d'Affaires du Jour</h2>
        <p className="text-5xl font-display font-bold mt-1 tracking-tight">
          {dashboard.caJour.toLocaleString("fr-FR")}{" "}
          <span className="text-2xl">F</span>
        </p>
        <div className="flex items-center gap-2 mt-4 text-sm bg-black/10 w-fit px-3 py-1 rounded-full font-medium">
          <Receipt className="w-4 h-4" />
          <span>{dashboard.nombreVentesJour} ventes enregistrées</span>
        </div>
      </div>

      {/* Clôture de caisse */}
      <Button
        className="w-full h-16 text-lg rounded-2xl shadow-md border-2 border-primary/20"
        variant="secondary"
        onClick={() => setLocation("/cloture")}
      >
        <Calculator className="mr-2" />
        Faire la clôture de caisse
        <ArrowRight className="ml-auto" />
      </Button>

      {/* Ventes par employé */}
      <div className="space-y-3">
        <h3 className="font-bold text-lg px-1 flex items-center gap-2">
          <Users className="w-5 h-5 text-muted-foreground" />
          Ventes par Employé
        </h3>
        <div className="bg-card border rounded-2xl overflow-hidden divide-y">
          {dashboard.statsByEmploye.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              Aucune vente aujourd'hui.
            </div>
          ) : (
            dashboard.statsByEmploye.map((stat, i) => (
              <div key={i} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-lg">{stat.prenom}</p>
                  <p className="text-sm text-muted-foreground">{stat.nombreVentes} ventes</p>
                </div>
                <div className="text-right">
                  <p className="font-bold font-mono text-lg">
                    {stat.ca.toLocaleString("fr-FR")} F
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Stock bas */}
      <div className="space-y-3">
        <h3 className="font-bold text-lg px-1 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-destructive" />
          Stock Critique ({dashboard.produitsStockBas})
        </h3>
        {lowStockProducts.length === 0 ? (
          <div className="bg-card border rounded-2xl p-6 text-center text-muted-foreground">
            Tous les stocks sont normaux.
          </div>
        ) : (
          <div className="bg-destructive/5 border border-destructive/20 rounded-2xl overflow-hidden divide-y divide-destructive/10">
            {lowStockProducts.map((p) => (
              <div key={p.id} className="p-4 flex justify-between items-center">
                <span className="font-bold">{p.nom}</span>
                <span className="font-mono font-bold text-destructive px-2 py-1 bg-destructive/10 rounded-md">
                  {p.stockActuel} restant
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ardoises */}
      <div className="bg-card border rounded-2xl p-5 flex justify-between items-center">
        <div>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider mb-1">
            Ardoises En Cours
          </p>
          <p className="font-display font-bold text-2xl">
            {dashboard.totalArdoisesEnCours.toLocaleString("fr-FR")} F
          </p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-sm">Clients</p>
          <p className="font-bold text-xl">{dashboard.nombreArdoisesEnCours}</p>
        </div>
      </div>

      {/* Parrainage */}
      <div className="space-y-3">
        <h3 className="font-bold text-lg px-1 flex items-center gap-2">
          <Share2 className="w-5 h-5 text-primary" />
          Programme de Parrainage
        </h3>
        <div className="bg-card border rounded-2xl p-5 space-y-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Votre code de parrainage</p>
            <div className="text-3xl font-mono font-bold tracking-widest text-primary">
              {parrainageCode}
            </div>
            <Button variant="outline" size="sm" className="mt-3" onClick={copyParrainage}>
              <Copy className="w-4 h-4 mr-2" /> Copier
            </Button>
          </div>

          <p className="text-sm text-muted-foreground text-center border-t pt-4">
            Partagez ce code avec d'autres patrons. Recevez 20% de commission sur leur
            abonnement pendant 12 mois.
          </p>

          {affiliations && affiliations.filleuls.length > 0 && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-semibold">
                Filleuls actifs ({affiliations.filleuls.length})
              </p>
              {affiliations.filleuls.map((f) => (
                <div key={f.id} className="flex justify-between items-center text-sm py-1">
                  <span className="font-medium">{f.nom}</span>
                  <span className="text-muted-foreground text-xs">
                    depuis{" "}
                    {format(new Date(f.dateInscription), "dd/MM/yy", { locale: fr })}
                  </span>
                </div>
              ))}
            </div>
          )}

          {affiliations && affiliations.filleuls.length === 0 && (
            <p className="text-xs text-muted-foreground text-center pt-2">
              Aucun filleul pour l'instant. Partagez votre code !
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
