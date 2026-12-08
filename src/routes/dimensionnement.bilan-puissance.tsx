import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";

import { CalcPage, NumberInput } from "@/components/calc/calc-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { balanceDef, type Receiver } from "@/lib/calc/power-balance";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/bilan-puissance")({
  head: () => seo("Bilan de puissance", "Saisissez vos récepteurs et obtenez la puissance installée, utilisée et appelée de l'installation."),
  component: Page,
});

const COLS: { key: "power" | "qty" | "cosphi" | "ku"; label: string; step?: number }[] = [
  { key: "power", label: "P (kW)" },
  { key: "qty", label: "Quantité" },
  { key: "cosphi", label: "cos φ", step: 0.01 },
  { key: "ku", label: "ku", step: 0.05 },
];

function Page() {
  return (
    <CalcPage
      def={balanceDef}
      extra={(v, update) => {
        const setRow = (i: number, patch: Partial<Receiver>) => update({ ...v, rows: v.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
        return (
          <div className="mt-6">
            <h3 className="mb-1 text-sm font-semibold">Récepteurs</h3>
            <p className="mb-3 text-xs text-muted-foreground">
              ku : coefficient d'utilisation (repères : éclairage et chauffage 1 ; moteurs 0,75 ; prises de courant 0,1 à 0,2).
            </p>
            <ul className="space-y-3">
              {v.rows.map((r, i) => (
                <li key={i} className="rounded-lg border bg-muted/40 p-3">
                  <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <Input aria-label={`Nom du récepteur ${i + 1}`} placeholder="Nom du récepteur" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} className="bg-card" />
                    <Button variant="ghost" size="icon" aria-label={`Supprimer le récepteur ${i + 1}`} onClick={() => update({ ...v, rows: v.rows.filter((_, j) => j !== i) })}>
                      <Trash2 />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                    {COLS.map((c) => (
                      <label key={c.key} className="block text-xs font-medium text-muted-foreground">
                        {c.label}
                        <NumberInput value={r[c.key]} step={c.step} onChange={(n) => setRow(i, { [c.key]: n })} />
                      </label>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => update({ ...v, rows: [...v.rows, { name: "", power: 1, qty: 1, cosphi: 0.9, ku: 1 }] })}>
              <Plus /> Ajouter un récepteur
            </Button>
          </div>
        );
      }}
    />
  );
}
