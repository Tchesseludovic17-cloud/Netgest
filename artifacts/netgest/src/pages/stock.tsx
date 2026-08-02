import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListProduits, useCreateProduit } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, Package, Plus, ChevronRight, Barcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { getListProduitsQueryKey } from "@workspace/api-client-react";

const produitSchema = z.object({
  nom: z.string().min(1, "Nom du produit requis"),
  prix: z.coerce.number().min(50, "Prix invalide"),
  stockDepart: z.coerce.number().min(0, "Stock invalide"),
});

export default function Stock() {
  const { maquisId, role } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [openAdd, setOpenAdd] = useState(false);

  const { data: produits = [], isLoading } = useListProduits(maquisId!, {
    query: { enabled: !!maquisId }
  });

  const createMutation = useCreateProduit();

  const form = useForm<z.infer<typeof produitSchema>>({
    resolver: zodResolver(produitSchema),
    defaultValues: {
      nom: "",
      prix: 0,
      stockDepart: 24,
    },
  });

  const onSubmit = async (values: z.infer<typeof produitSchema>) => {
    try {
      await createMutation.mutateAsync({
        maquiId: maquisId!,
        data: values
      });
      queryClient.invalidateQueries({ queryKey: getListProduitsQueryKey(maquisId!) });
      setOpenAdd(false);
      form.reset();
      toast({ title: "Produit ajouté" });
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const lowStockCount = produits.filter(p => p.stockBas).length;

  return (
    <div className="p-4 space-y-6">
      
      {lowStockCount > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="text-destructive mt-0.5" />
          <div>
            <h3 className="font-bold text-destructive">Attention Stock Bas</h3>
            <p className="text-sm text-destructive/80 mt-1">
              {lowStockCount} produit(s) sont presque épuisés. Pensez à réapprovisionner.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold">Produits ({produits.length})</h2>
        {role === 'patron' && (
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button size="icon" className="h-10 w-10 rounded-full">
                <Plus />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nouveau Produit</DialogTitle>
                <DialogDescription>Ajoutez une boisson ou un article.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="nom"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nom</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Beaufort" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="prix"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Prix (F CFA)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="stockDepart"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stock Initial</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter className="pt-4">
                    <Button type="submit" className="w-full h-12" disabled={createMutation.isPending}>
                      {createMutation.isPending ? "Ajout..." : "Enregistrer"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-3 pb-6">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Chargement...</div>
        ) : produits.length === 0 ? (
          <div className="text-center py-8 bg-card border rounded-2xl text-muted-foreground">
            Aucun produit.
          </div>
        ) : (
          produits.map((p) => (
            <div 
              key={p.id}
              onClick={() => setLocation(`/produit/${p.id}`)}
              className="bg-card border rounded-2xl p-4 flex items-center justify-between hover-elevate active-elevate-2 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${p.stockBas ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-lg leading-tight">{p.nom}</p>
                  <p className="font-bold text-primary">{p.prix} F</p>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Stock:</span>
                  <span className={`font-mono font-bold text-lg ${p.stockBas ? 'text-destructive' : ''}`}>
                    {p.stockActuel}
                  </span>
                </div>
                {!p.codeBarre ? (
                  <span className="text-[10px] text-muted-foreground flex items-center mt-1">
                    <Barcode className="w-3 h-3 mr-1" /> Pas de code
                  </span>
                ) : (
                  <span className="text-[10px] text-green-600 flex items-center mt-1">
                    <Barcode className="w-3 h-3 mr-1" /> Code OK
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
