import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useCreateMaquis, useCreateProduit } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { Copy, ArrowRight, Store, User, Users } from "lucide-react";

type Step = "mode" | "form" | "code";

const formSchema = z.object({
  nom: z.string().min(1, "Le nom du maquis est requis"),
  nombreEmployes: z.coerce.number().min(0).max(20).optional().default(0),
  codeParrain: z.string().optional(),
});

const defaultProducts = [
  { nom: "Flag", prix: 500 },
  { nom: "Bock", prix: 600 },
  { nom: "Beaufort Lager", prix: 500 },
  { nom: "Castel Beer", prix: 500 },
  { nom: "Guinness", prix: 700 },
  { nom: "Ivoire", prix: 600 },
  { nom: "Ivoire Black", prix: 700 },
  { nom: "Number One", prix: 500 },
  { nom: "Gold 5.5", prix: 600 },
  { nom: "Doppel Munich", prix: 700 },
  { nom: "Chill Citron", prix: 500 },
  { nom: "Heineken", prix: 800 },
  { nom: "Desperados", prix: 900 },
  { nom: "Youki", prix: 300 },
  { nom: "World Cola", prix: 300 },
];

export default function Onboarding() {
  const { loginPatron } = useSession();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>("mode");
  const [modeSolo, setModeSolo] = useState(false);
  const [createdData, setCreatedData] = useState<{
    id: number;
    code: string;
    parrainage: string;
    nom: string;
  } | null>(null);
  const [showParrainField, setShowParrainField] = useState(false);

  const createMaquis = useCreateMaquis();
  const createProduit = useCreateProduit();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { nom: "", nombreEmployes: 1, codeParrain: "" },
  });

  const chooseMode = (solo: boolean) => {
    setModeSolo(solo);
    form.setValue("nombreEmployes", solo ? 0 : 1);
    setStep("form");
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const maquis = await createMaquis.mutateAsync({
        data: {
          nom: values.nom,
          nombreEmployes: modeSolo ? 0 : (values.nombreEmployes ?? 1),
          modeSolo,
          ...(values.codeParrain ? { codeParrain: values.codeParrain } : {}),
        },
      });

      // Seed the 15 default drinks
      await Promise.all(
        defaultProducts.map((p) =>
          createProduit.mutateAsync({
            maquiId: maquis.id,
            data: { nom: p.nom, prix: p.prix, stockDepart: 24 },
          })
        )
      );

      if (modeSolo) {
        // Solo: log in immediately, no code screen needed
        loginPatron(maquis.id, maquis.nom, maquis.codeUnique, maquis.codeParrainage, true);
      } else {
        setCreatedData({
          id: maquis.id,
          code: maquis.codeUnique,
          parrainage: maquis.codeParrainage,
          nom: maquis.nom,
        });
        setStep("code");
      }
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de créer le maquis. Réessayez.",
        variant: "destructive",
      });
    }
  };

  const copyCode = () => {
    if (createdData) {
      navigator.clipboard.writeText(createdData.code);
      toast({ title: "Code copié !" });
    }
  };

  const finish = () => {
    if (createdData) {
      loginPatron(createdData.id, createdData.nom, createdData.code, createdData.parrainage, false);
    }
  };

  // ── Step: MODE CHOICE ─────────────────────────────────────────────────────────
  if (step === "mode") {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-background p-6">
        <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-display font-bold">Comment travaillez-vous ?</h1>
            <p className="text-muted-foreground">
              Choisissez votre mode pour configurer l'application.
            </p>
          </div>

          <div className="space-y-4">
            {/* Solo */}
            <button
              onClick={() => chooseMode(true)}
              className="w-full text-left p-5 bg-card border-2 border-border rounded-2xl hover:border-primary transition-colors group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-lg">Je travaille seul</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Vous gérez tout vous-même : ventes, ardoises et stock. Accès direct et complet sans code de connexion.
                  </p>
                </div>
              </div>
            </button>

            {/* Avec employés */}
            <button
              onClick={() => chooseMode(false)}
              className="w-full text-left p-5 bg-card border-2 border-border rounded-2xl hover:border-primary transition-colors group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-lg">J'ai des employés</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Un code secret est généré pour que vos employés puissent se connecter et enregistrer les ventes.
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Step: CODE (non-solo only) ────────────────────────────────────────────────
  if (step === "code" && createdData) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-background p-6 items-center justify-center">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
            <Store className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-display font-bold">Maquis Créé !</h1>
            <p className="text-muted-foreground">
              Partagez ce code avec vos employés pour qu'ils puissent se connecter.
            </p>
          </div>

          <div className="p-8 bg-card border rounded-2xl shadow-sm space-y-4">
            <p className="text-sm text-muted-foreground uppercase tracking-wider font-medium">
              Code employés
            </p>
            <div className="text-5xl font-mono font-bold tracking-widest text-primary">
              {createdData.code}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={copyCode}
              className="mx-auto"
            >
              <Copy className="w-4 h-4 mr-2" /> Copier le code
            </Button>
          </div>

          <Button
            size="lg"
            className="w-full h-14 text-lg rounded-xl"
            onClick={finish}
          >
            Accéder à mon espace
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </div>
    );
  }

  // ── Step: FORM ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background p-6">
      <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => setStep("mode")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Retour
            </button>
          </div>
          <h1 className="text-3xl font-display font-bold">Créer mon maquis</h1>
          <p className="text-muted-foreground">
            {modeSolo
              ? "Mode solo — vous serez le seul utilisateur."
              : "Mode équipe — un code sera généré pour vos employés."}
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="nom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Nom du Maquis</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Maquis Le Paradis"
                      className="h-14 text-lg px-4"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!modeSolo && (
              <FormField
                control={form.control}
                name="nombreEmployes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base">Nombre d'employés</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="20"
                        className="h-14 text-lg px-4"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Affiliation — optional */}
            {!showParrainField ? (
              <button
                type="button"
                onClick={() => setShowParrainField(true)}
                className="text-sm text-primary hover:underline"
              >
                Vous avez un code de parrainage ? →
              </button>
            ) : (
              <FormField
                control={form.control}
                name="codeParrain"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base">Code de parrainage (optionnel)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: AB12CD34"
                        className="h-14 text-lg px-4 font-mono tracking-widest uppercase"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      />
                    </FormControl>
                    <p className="text-sm text-muted-foreground">
                      Le parrain recevra une commission sur votre abonnement pendant 12 mois.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full h-14 text-lg rounded-xl mt-4"
              disabled={createMaquis.isPending}
            >
              {createMaquis.isPending
                ? "Création..."
                : modeSolo
                ? "Créer mon maquis"
                : "Générer mon code"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
