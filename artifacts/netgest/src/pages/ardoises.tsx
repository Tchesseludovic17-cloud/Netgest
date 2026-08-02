import { useState } from "react";
import { useListArdoises, useCreateArdoise, useUpdateArdoise } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { BookOpenText, Plus, CheckCircle2 } from "lucide-react";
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
import { getListArdoisesQueryKey } from "@workspace/api-client-react";

const ardoiseSchema = z.object({
  nomClient: z.string().min(1, "Nom du client requis"),
  montant: z.coerce.number().min(100, "Le montant doit être valide"),
});

export default function Ardoises() {
  const { maquisId, employeId, role } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openAdd, setOpenAdd] = useState(false);
  const [selectedArdoise, setSelectedArdoise] = useState<number | null>(null);

  const { data: ardoises = [], isLoading } = useListArdoises(maquisId!, {
    query: { enabled: !!maquisId }
  });

  const createMutation = useCreateArdoise();
  const updateMutation = useUpdateArdoise();

  const form = useForm<z.infer<typeof ardoiseSchema>>({
    resolver: zodResolver(ardoiseSchema),
    defaultValues: {
      nomClient: "",
      montant: 0,
    },
  });

  const onSubmit = async (values: z.infer<typeof ardoiseSchema>) => {
    try {
      await createMutation.mutateAsync({
        data: {
          maquiId: maquisId!,
          nomClient: values.nomClient,
          montant: values.montant,
          employeIdCreation: role === 'employe' ? employeId : undefined,
        }
      });
      queryClient.invalidateQueries({ queryKey: getListArdoisesQueryKey(maquisId!) });
      setOpenAdd(false);
      form.reset();
      toast({ title: "Ardoise ajoutée" });
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const markAsPaid = async (id: number) => {
    try {
      await updateMutation.mutateAsync({
        id,
        data: { statut: "regle" }
      });
      queryClient.invalidateQueries({ queryKey: getListArdoisesQueryKey(maquisId!) });
      setSelectedArdoise(null);
      toast({ title: "Ardoise marquée comme payée" });
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const activeArdoises = ardoises.filter(a => a.statut === 'en_cours').sort((a, b) => new Date(a.dateCreation).getTime() - new Date(b.dateCreation).getTime());
  const total = activeArdoises.reduce((acc, curr) => acc + curr.montant, 0);

  return (
    <div className="p-4 space-y-6">
      
      {/* Header Total */}
      <div className="bg-primary text-primary-foreground p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <BookOpenText className="absolute -right-4 -bottom-4 w-32 h-32 opacity-10" />
        <h2 className="text-primary-foreground/80 font-medium">Total des ardoises</h2>
        <p className="text-4xl font-display font-bold mt-1">{total.toLocaleString('fr-FR')} F</p>
        <p className="text-sm mt-2 opacity-90">{activeArdoises.length} client(s) doivent de l'argent</p>
      </div>

      {/* Add Button */}
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogTrigger asChild>
          <Button className="w-full h-14 text-lg rounded-xl shadow-md">
            <Plus className="mr-2 h-6 w-6" />
            Nouvelle Ardoise
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une ardoise</DialogTitle>
            <DialogDescription>Notez le crédit accordé à un client.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="nomClient"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom du client</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Vieux Père" className="h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="montant"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Montant (F CFA)</FormLabel>
                    <FormControl>
                      <Input type="number" className="h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="submit" className="w-full h-12" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Ajout..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* List */}
      <div className="space-y-3">
        <h3 className="font-bold text-lg px-1">En cours</h3>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Chargement...</div>
        ) : activeArdoises.length === 0 ? (
          <div className="text-center py-8 bg-card border rounded-2xl text-muted-foreground">
            Aucune ardoise en cours.
          </div>
        ) : (
          activeArdoises.map((a) => (
            <Dialog key={a.id} open={selectedArdoise === a.id} onOpenChange={(open) => !open && setSelectedArdoise(null)}>
              <DialogTrigger asChild>
                <div 
                  className="bg-card border rounded-2xl p-4 flex items-center justify-between hover-elevate active-elevate-2 transition-all cursor-pointer"
                  onClick={() => role === 'patron' && setSelectedArdoise(a.id)}
                >
                  <div>
                    <p className="font-bold text-lg">{a.nomClient}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(a.dateCreation), "d MMM yyyy 'à' HH:mm", { locale: fr })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary text-xl">{a.montant.toLocaleString('fr-FR')} F</p>
                  </div>
                </div>
              </DialogTrigger>
              {role === 'patron' && (
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Ardoise de {a.nomClient}</DialogTitle>
                    <DialogDescription>
                      Ce client a-t-il remboursé ses {a.montant} F ?
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" className="h-12 w-full" onClick={() => setSelectedArdoise(null)}>
                      Non, annuler
                    </Button>
                    <Button 
                      className="h-12 w-full bg-green-600 hover:bg-green-700 text-white" 
                      onClick={() => markAsPaid(a.id)}
                      disabled={updateMutation.isPending}
                    >
                      <CheckCircle2 className="mr-2" /> Oui, c'est payé
                    </Button>
                  </DialogFooter>
                </DialogContent>
              )}
            </Dialog>
          ))
        )}
      </div>

    </div>
  );
}
