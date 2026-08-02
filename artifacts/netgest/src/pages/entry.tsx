import { Link } from "wouter";
import { Store, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Entry() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background p-6">
      <div className="flex-1 flex flex-col items-center justify-center max-w-sm mx-auto w-full space-y-12">
        
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Store className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold text-foreground">Netgest</h1>
          <p className="text-lg text-muted-foreground">La gestion de votre maquis, claire et rapide.</p>
        </div>

        <div className="w-full space-y-4">
          <Button asChild size="lg" className="w-full h-16 text-lg rounded-xl">
            <Link href="/onboarding" data-testid="link-patron">
              <Store className="mr-3 h-6 w-6" />
              Je suis patron
            </Link>
          </Button>

          <Button asChild variant="secondary" size="lg" className="w-full h-16 text-lg rounded-xl">
            <Link href="/employe-login" data-testid="link-employe">
              <UserCircle className="mr-3 h-6 w-6" />
              Je suis employé
            </Link>
          </Button>
        </div>

      </div>
    </div>
  );
}
