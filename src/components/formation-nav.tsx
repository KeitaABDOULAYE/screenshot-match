import { Link } from "@tanstack/react-router";

const TABS = [
  { to: "/formation", label: "Cours", exact: true },
  { to: "/formation/formules", label: "Formules", exact: false },
  { to: "/formation/exercices", label: "Exercices corrigés", exact: false },
  { to: "/formation/quiz", label: "Quiz", exact: false },
] as const;

export function FormationNav() {
  return (
    <nav aria-label="Formation" className="mb-6 flex gap-1 overflow-x-auto rounded-lg border bg-card p-1">
      {TABS.map((t) => (
        <Link
          key={t.to}
          to={t.to}
          activeOptions={{ exact: t.exact }}
          className="shrink-0 rounded-md px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          activeProps={{ className: "bg-navy text-navy-foreground hover:text-navy-foreground" }}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function FormulaBox({ children }: { children: string }) {
  return <p className="overflow-x-auto rounded bg-navy px-3 py-2 font-mono text-[13px] text-navy-foreground">{children}</p>;
}
