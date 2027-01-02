import { Link, useLocation } from "@tanstack/react-router";
import {
  BookOpen, Calculator, CircuitBoard, Crown, FolderKanban, GraduationCap, Home, Menu, Ruler, UserRound, CircleHelp,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth, useSubscription } from "@/hooks/use-auth";
import { helpTopicForPath } from "@/lib/help-context";

const NAV = [
  { to: "/", label: "Accueil", icon: Home, exact: true },
  { to: "/dimensionnement", label: "Dimensionnement", icon: Ruler, exact: false },
  { to: "/generateur", label: "Générateur · PRO", icon: CircuitBoard, exact: false },
  { to: "/projets", label: "Projets et historique", icon: FolderKanban, exact: false },
  { to: "/calculatrices", label: "Calculatrices", icon: Calculator, exact: false },
  { to: "/schemas", label: "Schémas électriques", icon: CircuitBoard, exact: false },
  { to: "/plans", label: "Plans architecturaux 2D", icon: Ruler, exact: false },
  { to: "/agenda", label: "Agenda professionnel", icon: FolderKanban, exact: false },
  { to: "/bibliotheque", label: "Bibliothèque", icon: BookOpen, exact: false },
  { to: "/formation", label: "Cours et formations", icon: GraduationCap, exact: false },
  { to: "/aide", label: "AIDE", icon: CircleHelp, exact: false },
  { to: "/abonnement", label: "Abonnement PRO", icon: Crown, exact: false },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const item =
    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-navy-foreground/75 transition-colors hover:bg-navy-soft hover:text-navy-foreground";
  const active = { className: "bg-navy-soft text-navy-foreground shadow-[inset_3px_0_0_var(--cyan)]" };
  return (
    <div className="flex h-full flex-col bg-navy text-navy-foreground">
      <Link to="/" onClick={onNavigate} className="px-5 py-5">
        <Logo />
      </Link>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Navigation principale">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} onClick={onNavigate} className={item} activeProps={active} activeOptions={{ exact: n.exact }}>
            <n.icon className="size-4 shrink-0" />
            <span className="truncate">{n.label}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        {user ? (
          <Link to="/compte" onClick={onNavigate} className={item} activeProps={active}>
            <UserRound className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{user.email ?? "Mon compte"}</span>
            {isPro && <span className="shrink-0 rounded bg-cyan px-1.5 py-0.5 text-[10px] font-bold text-navy">PRO</span>}
          </Link>
        ) : (
          <Link to="/auth" onClick={onNavigate} className={item} activeProps={active}>
            <UserRound className="size-4 shrink-0" />
            Connexion / Inscription
          </Link>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });
  const helpTopic = helpTopicForPath(pathname);
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <NavList />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-navy-foreground lg:hidden">
        <Link to="/">
          <Logo />
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="rounded-md p-2 hover:bg-navy-soft" aria-label="Ouvrir le menu">
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-0 p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <NavList onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {helpTopic && <div className="mb-4 flex justify-end"><Link to="/aide" search={{ sujet: helpTopic }} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-medium text-primary hover:bg-accent"><CircleHelp className="size-4" /> Aide sur cet écran <span className="sr-only">(nouvel onglet)</span></Link></div>}
        {children}
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-cyan-deep">{eyebrow}</p>}
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-xl border bg-card p-5 shadow-card ${className}`}>{children}</section>;
}
