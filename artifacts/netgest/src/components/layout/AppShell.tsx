import { Link, useLocation } from "wouter";
import { ScanBarcode, BookOpenText, Package, LayoutDashboard, LogOut } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useOfflineQueue } from "@/hooks/use-offline-queue";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { role, logout, maquisCode, modeSolo, employePrenom, maquisNom } = useSession();
  const { queue } = useOfflineQueue();

  const isScan = location === "/scan";
  const isArdoises = location === "/ardoises";
  const isStock = location === "/stock";
  const isDashboard = location === "/dashboard";

  const subtitle =
    role === "patron"
      ? modeSolo
        ? "Patron · Mode Solo"
        : `Patron · Code: ${maquisCode}`
      : `${employePrenom} · Code: ${maquisCode}`;

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-card border-b shadow-sm shrink-0">
        <div>
          <h1 className="text-xl font-display font-bold text-foreground leading-none">
            {maquisNom}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        </div>
        <button
          onClick={logout}
          className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          data-testid="button-logout"
          title="Déconnexion"
        >
          <LogOut size={20} />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto pb-20">{children}</main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
        <div className="flex items-stretch justify-around h-16">
          <Link
            href="/scan"
            className={`flex flex-col items-center justify-center flex-1 relative ${isScan ? "text-primary" : "text-muted-foreground"}`}
            data-testid="nav-scan"
          >
            <ScanBarcode size={24} strokeWidth={isScan ? 2.5 : 2} />
            <span className="text-[10px] mt-1 font-medium">Scan</span>
            {queue.length > 0 && (
              <span className="absolute top-2 right-1/4 translate-x-1 -translate-y-1 bg-destructive text-destructive-foreground text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {queue.length}
              </span>
            )}
          </Link>
          <Link
            href="/ardoises"
            className={`flex flex-col items-center justify-center flex-1 ${isArdoises ? "text-primary" : "text-muted-foreground"}`}
            data-testid="nav-ardoises"
          >
            <BookOpenText size={24} strokeWidth={isArdoises ? 2.5 : 2} />
            <span className="text-[10px] mt-1 font-medium">Ardoises</span>
          </Link>
          <Link
            href="/stock"
            className={`flex flex-col items-center justify-center flex-1 ${isStock ? "text-primary" : "text-muted-foreground"}`}
            data-testid="nav-stock"
          >
            <Package size={24} strokeWidth={isStock ? 2.5 : 2} />
            <span className="text-[10px] mt-1 font-medium">Stock</span>
          </Link>
          {role === "patron" && (
            <Link
              href="/dashboard"
              className={`flex flex-col items-center justify-center flex-1 ${isDashboard ? "text-primary" : "text-muted-foreground"}`}
              data-testid="nav-dashboard"
            >
              <LayoutDashboard size={24} strokeWidth={isDashboard ? 2.5 : 2} />
              <span className="text-[10px] mt-1 font-medium">Tableau</span>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
