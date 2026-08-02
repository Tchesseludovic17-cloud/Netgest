import { useState } from "react";
import { useLocation } from "wouter";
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
import { Copy, ArrowRight, Store } from "lucide-react";

const onboardingSchema = z.object({
  nom: z.string().min(1, "Le nom du maquis est requis"),
  nombreEmployes: z.coerce.number().min(0).max(10, "Maximum 10 employés pour l'instant"),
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
  const [, setLocation] = useLocation();
  const { loginPatron } = useSession();
  const { toast } = useToast();
  
  const createMaquis = useCreateMaquis();
  const createProduit = useCreateProduit();
  
  const [createdData, setCreatedData] = useState<{ id: number; code: string; nom: string } | null>(null);

  const form = useForm<z.infer<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      nom: "",
      nombreEmployes: 1,
    },
  });

  const onSubmit = async (values: z.infer<typeof onboardingSchema>) => {
    try {
      const maquis = await createMaquis.mutateAsync({
        data: values,
      });

      // Seed products
      await Promise.all(
        defaultProducts.map(p => 
          createProduit.mutateAsync({
            maquiId: maquis.id,
            data: {
              nom: p.nom,
              prix: p.prix,
              stockDepart: 24, // One case default
            }
          })
        )
      );

      setCreatedData({
        id: maquis.id,
        code: maquis.codeUnique,
        nom: maquis.nom
      });
      
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de créer le maquis.",
        variant: "destructive"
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
      loginPatron(createdData.id, createdData.nom, createdData.code);
    }
  };

  if (createdData) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-background p-6 items-center justify-center">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-10 h-10" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-display font-bold">Maquis Créé !</h1>
            <p className="text-muted-foreground">Voici votre code secret. Partagez-le avec vos employés pour qu'ils puissent se connecter.</p>
          </div>

          <div className="p-8 bg-card border rounded-2xl shadow-sm space-y-4 relative">
            <div className="text-5xl font-mono font-bold tracking-widest text-primary">
              {createdData.code}
            </div>
            <Button variant="outline" size="sm" onClick={copyCode} className="mx-auto" data-testid="button-copy">
              <Copy className="w-4 h-4 mr-2" /> Copier le code
            </Button>
          </div>

          <Button size="lg" className="w-full h-14 text-lg rounded-xl" onClick={finish} data-testid="button-finish">
            Accéder à mon espace
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background p-6">
      <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-display font-bold">Créer mon maquis</h1>
          <p className="text-muted-foreground">Configurez votre espace en quelques secondes.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="nom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Nom du Maquis</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Maquis Le Paradis" className="h-14 text-lg px-4" {...field} data-testid="input-nom" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nombreEmployes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Nombre d'employés</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="10" className="h-14 text-lg px-4" {...field} data-testid="input-employes" />
                  </FormControl>
                  <p className="text-sm text-muted-foreground">Nous allons préparer le terrain pour eux.</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              size="lg" 
              className="w-full h-14 text-lg rounded-xl mt-8" 
              disabled={createMaquis.isPending}
              data-testid="button-submit"
            >
              {createMaquis.isPending ? "Création..." : "Générer mon code"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
