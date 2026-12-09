import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, BookOpen, Calculator, CircuitBoard, Crown, FolderKanban, FolderPlus, GraduationCap, History, Ruler, UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { CALCS } from "@/lib/calc";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Dimensionnement des installations électriques", "L'outil de travail des électriciens, techniciens, étudiants et ingénieurs : câbles, protections, chute de tension, moteurs, terre, éclairage."),
  component: Index,
});

const TILES = [
  { to: "/projets", label: "Nouveau projet électrique", text: "Créez un projet et rassemblez ses calculs.", icon: FolderPlus },
  { to: "/dimensionnement", label: "Dimensionnement", text: "Les sept modules de calcul.", icon: Ruler },
  { to: "/calculatrices", label: "Calculatrices électriques", text: "Loi d'Ohm, puissances, compensation.", icon: Calculator },
  { to: "/schemas", label: "Schémas électriques", text: "Schéma unifilaire d'un tableau.", icon: CircuitBoard },
  { to: "/bibliotheque", label: "Bibliothèque de matériels", text: "Caractéristiques et domaines d'emploi.", icon: BookOpen },
  { to: "/formation", label: "Cours et formations", text: "Cours, formules, exercices, quiz.", icon: GraduationCap },
  { to: "/projets", label: "Historique des projets", text: "Retrouvez vos anciens projets.", icon: History },
  { to: "/compte", label: "Mon compte", text: "Profil, profession, niveau.", icon: UserRound },
  { to: "/abonnement", label: "Abonnement PRO", text: "Projets, historique et export PDF.", icon: Crown },
] as const;

function Index() {
  return (
    <div className="space-y-8">
      <section className="bg-hero overflow-hidden rounded-2xl px-6 py-10 text-navy-foreground sm:px-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">XYNERGIX CI</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">
          Dimensionnez vos installations électriques avec méthode.
        </h1>
        <p className="mt-4 max-w-xl text-base text-navy-foreground/80">
          Sections de câbles, protections, chute de tension, moteurs, terre, éclairage : chaque résultat est justifié par ses formules, ses hypothèses et ses limites.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button size="lg" asChild className="bg-cyan text-navy hover:bg-cyan/90">
            <Link to="/dimensionnement">
              Commencer un dimensionnement <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="border-navy-foreground/30 bg-transparent text-navy-foreground hover:bg-navy-soft hover:text-navy-foreground">
            <Link to="/projets">
              <FolderKanban /> Mes projets
            </Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="modules">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 id="modules" className="text-xl font-bold">Modules de dimensionnement</h2>
          <Link to="/dimensionnement" className="shrink-0 text-sm font-semibold text-primary hover:underline">Tout voir</Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CALCS.map((c, i) => (
            <li key={c.kind}>
              <Link to={c.path} className="flex h-full flex-col rounded-xl border bg-card p-4 shadow-card transition-colors hover:border-primary">
                <span className="font-mono text-xs font-semibold text-cyan-deep">{String(i + 1).padStart(2, "0")}</span>
                <span className="mt-1 font-display text-base font-semibold">{c.title}</span>
                <span className="mt-1 text-sm text-muted-foreground">{c.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tableau">
        <h2 id="tableau" className="mb-4 text-xl font-bold">Tableau de bord</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map((t) => (
            <li key={t.label}>
              <Link to={t.to} className="grid h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary">
                <span className="flex size-11 items-center justify-center rounded-lg bg-navy text-cyan">
                  <t.icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{t.label}</span>
                  <span className="block text-sm text-muted-foreground">{t.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
