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
import { useLoginEmploye } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { UserCircle } from "lucide-react";

const loginSchema = z.object({
  codeUnique: z.string().length(6, "Le code doit faire 6 caractères"),
  prenom: z.string().min(1, "Votre prénom est requis"),
});

export default function EmployeLogin() {
  const { loginEmploye } = useSession();
  const { toast } = useToast();
  const loginMutation = useLoginEmploye();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      codeUnique: "",
      prenom: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    try {
      const data = await loginMutation.mutateAsync({
        data: values,
      });

      loginEmploye(
        data.maquis.id,
        data.maquis.nom,
        data.maquis.codeUnique,
        data.employe.id,
        data.employe.prenom
      );
    } catch (error) {
      toast({
        title: "Erreur de connexion",
        description: "Code ou prénom incorrect.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background p-6">
      <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full space-y-8">
        
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <UserCircle className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-3xl font-display font-bold">Connexion Employé</h1>
          <p className="text-muted-foreground">Demandez le code à 6 chiffres à votre patron.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="codeUnique"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Code du Maquis</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Ex: 123456" 
                      className="h-14 text-lg px-4 font-mono tracking-widest uppercase uppercase" 
                      {...field} 
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      data-testid="input-code" 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="prenom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Votre Prénom</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Moussa" className="h-14 text-lg px-4" {...field} data-testid="input-prenom" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              size="lg" 
              className="w-full h-14 text-lg rounded-xl mt-8" 
              disabled={loginMutation.isPending}
              data-testid="button-submit"
            >
              {loginMutation.isPending ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
