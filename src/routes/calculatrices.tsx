import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { PageHeader, Panel } from "@/components/app-shell";
import { NumberInput } from "@/components/calc/calc-page";
import { fmt } from "@/lib/calc/types";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/calculatrices")({
  head: () => seo("Calculatrices électriques", "Loi d'Ohm, puissances en monophasé et triphasé, courant d'un transformateur, résistance d'un conducteur, compensation du facteur de puissance."),
  component: Page,
});

type V = Record<string, number>;
interface Mini {
  title: string;
  formula: string;
  system?: boolean;
  fields: { key: string; label: string; value: number }[];
  compute: (v: V, tri: boolean) => { label: string; value: string }[];
}

const g = (v: V, k: string) => v[k] ?? Number.NaN;
const tanAcos = (c: number) => Math.tan(Math.acos(c));

const MINIS: Mini[] = [
  {
    title: "Loi d'Ohm",
    formula: "I = U / R ; P = U² / R",
    fields: [{ key: "u", label: "Tension U (V)", value: 230 }, { key: "r", label: "Résistance R (Ω)", value: 46 }],
    compute: (v) => [
      { label: "Courant I", value: `${fmt(g(v, "u") / g(v, "r"))} A` },
      { label: "Puissance P", value: `${fmt(g(v, "u") ** 2 / g(v, "r"), 0)} W` },
    ],
  },
  {
    title: "Puissances en alternatif",
    formula: "P = k·U·I·cos φ ; Q = k·U·I·sin φ ; S = k·U·I (k = 1 mono, √3 tri)",
    system: true,
    fields: [{ key: "u", label: "Tension U (V)", value: 230 }, { key: "i", label: "Courant I (A)", value: 16 }, { key: "c", label: "cos φ", value: 0.9 }],
    compute: (v, tri) => {
      const s = (tri ? Math.sqrt(3) : 1) * g(v, "u") * g(v, "i");
      const c = g(v, "c");
      return [
        { label: "Puissance active P", value: `${fmt((s * c) / 1000)} kW` },
        { label: "Puissance réactive Q", value: `${fmt((s * Math.sqrt(1 - c * c)) / 1000)} kvar` },
        { label: "Puissance apparente S", value: `${fmt(s / 1000)} kVA` },
      ];
    },
  },
  {
    title: "Courant depuis la puissance apparente",
    formula: "I = S / (k·U) (k = 1 mono, √3 tri)",
    system: true,
    fields: [{ key: "s", label: "Puissance S (kVA)", value: 100 }, { key: "u", label: "Tension U (V)", value: 400 }],
    compute: (v, tri) => [{ label: "Courant I", value: `${fmt((g(v, "s") * 1000) / ((tri ? Math.sqrt(3) : 1) * g(v, "u")), 1)} A` }],
  },
  {
    title: "Résistance d'un conducteur à 20 °C",
    formula: "R = ρ × L / S (ρ cuivre = 0,0185 ; ρ aluminium = 0,0294 Ω·mm²/m)",
    fields: [{ key: "l", label: "Longueur L (m)", value: 50 }, { key: "s", label: "Section S (mm²)", value: 2.5 }],
    compute: (v) => [
      { label: "Cuivre", value: `${fmt((0.0185 * g(v, "l")) / g(v, "s"), 3)} Ω` },
      { label: "Aluminium", value: `${fmt((0.0294 * g(v, "l")) / g(v, "s"), 3)} Ω` },
    ],
  },
  {
    title: "Compensation du facteur de puissance",
    formula: "Qc = P × (tan φ1 − tan φ2)",
    fields: [{ key: "p", label: "Puissance active P (kW)", value: 50 }, { key: "c1", label: "cos φ actuel", value: 0.75 }, { key: "c2", label: "cos φ visé", value: 0.95 }],
    compute: (v) => [{ label: "Batterie de condensateurs Qc", value: `${fmt(g(v, "p") * (tanAcos(g(v, "c1")) - tanAcos(g(v, "c2"))), 1)} kvar` }],
  },
];

function MiniCalc({ mini }: { mini: Mini }) {
  const [v, setV] = useState<V>(() => Object.fromEntries(mini.fields.map((f) => [f.key, f.value])));
  const [tri, setTri] = useState(mini.fields.some((f) => f.value === 400));
  return (
    <Panel>
      <h2 className="text-lg font-semibold">{mini.title}</h2>
      <p className="mt-2 overflow-x-auto rounded bg-navy px-3 py-2 font-mono text-[13px] text-navy-foreground">{mini.formula}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {mini.system && (
          <label className="block text-sm font-medium sm:col-span-2">
            Réseau
            <select className="field-select mt-1" value={tri ? "tri" : "mono"} onChange={(e) => setTri(e.target.value === "tri")}>
              <option value="mono">Monophasé</option>
              <option value="tri">Triphasé</option>
            </select>
          </label>
        )}
        {mini.fields.map((f) => (
          <label key={f.key} className="block text-sm font-medium">
            {f.label}
            <span className="mt-1 block">
              <NumberInput value={g(v, f.key)} onChange={(n) => setV({ ...v, [f.key]: n })} />
            </span>
          </label>
        ))}
      </div>
      <dl className="mt-4 space-y-2">
        {mini.compute(v, tri).map((l) => (
          <div key={l.label} className="flex items-baseline justify-between gap-3 rounded-lg bg-primary/5 px-3 py-2">
            <dt className="text-sm text-muted-foreground">{l.label}</dt>
            <dd className="font-mono text-lg font-semibold">{l.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function Page() {
  return (
    <div>
      <PageHeader eyebrow="Outils rapides" title="Calculatrices électriques" description="Des calculs simples avec leur formule. Les résultats affichent « — » tant qu'une donnée manque ou est incohérente." />
      <div className="grid gap-5 lg:grid-cols-2">
        {MINIS.map((m) => <MiniCalc key={m.title} mini={m} />)}
      </div>
    </div>
  );
}
