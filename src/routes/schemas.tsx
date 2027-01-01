import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { PageHeader, Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RATINGS, SECTION_OPTIONS } from "@/lib/calc/tables";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/schemas")({
  head: () => seo("Schémas électriques", "Composez le schéma unifilaire d'un tableau : disjoncteur général, différentiel, départs avec calibres et sections."),
  component: Page,
});

interface Circuit {
  name: string;
  rating: string;
  section: string;
}

const RATING_OPTIONS = RATINGS.filter((r) => r <= 125).map(String);

function Breaker({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <line x1={x} y1={y} x2={x} y2={y + 14} />
      <line x1={x - 5} y1={y + 9} x2={x + 5} y2={y + 19} />
      <line x1={x + 5} y1={y + 9} x2={x - 5} y2={y + 19} />
      <line x1={x - 12} y1={y + 16} x2={x} y2={y + 40} />
      <line x1={x} y1={y + 40} x2={x} y2={y + 54} />
    </g>
  );
}

function Page() {
  const [general, setGeneral] = useState("63");
  const [rcd, setRcd] = useState("30");
  const [circuits, setCircuits] = useState<Circuit[]>([
    { name: "Éclairage", rating: "10", section: "1.5" },
    { name: "Prises", rating: "16", section: "2.5" },
    { name: "Chauffe-eau", rating: "20", section: "2.5" },
  ]);
  const ref = useRef<SVGSVGElement>(null);
  const set = (i: number, patch: Partial<Circuit>) => setCircuits(circuits.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const step = 130;
  const width = Math.max(420, circuits.length * step + 60);
  const cx = width / 2;
  const first = (width - (circuits.length - 1) * step) / 2;

  const download = () => {
    if (!ref.current) return;
    const xml = new XMLSerializer().serializeToString(ref.current);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "schema-unifilaire.svg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  return (
    <div>
      <PageHeader eyebrow="Schémas" title="Schéma unifilaire d'un tableau" description="Décrivez les départs : le schéma se dessine au fur et à mesure. Les calibres et sections sont ceux que vous saisissez ; vérifiez-les avec les modules de dimensionnement.">
        <Button variant="outline" asChild><Link to="/coffrets">Vue de face du coffret</Link></Button>
        <Button onClick={download}><Download /> Télécharger le schéma</Button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel className="h-fit">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium">
              Disjoncteur général (A)
              <select className="field-select mt-1" value={general} onChange={(e) => setGeneral(e.target.value)}>
                {RATING_OPTIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Différentiel (mA)
              <select className="field-select mt-1" value={rcd} onChange={(e) => setRcd(e.target.value)}>
                {["30", "100", "300", "500"].map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
          </div>
          <h2 className="mb-2 mt-5 text-sm font-semibold">Départs</h2>
          <ul className="space-y-2">
            {circuits.map((c, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_auto] items-center gap-2">
                <Input aria-label={`Nom du départ ${i + 1}`} value={c.name} maxLength={18} onChange={(e) => set(i, { name: e.target.value })} />
                <select aria-label={`Calibre du départ ${i + 1}`} className="field-select" value={c.rating} onChange={(e) => set(i, { rating: e.target.value })}>
                  {RATING_OPTIONS.map((r) => <option key={r} value={r}>{r} A</option>)}
                </select>
                <select aria-label={`Section du départ ${i + 1}`} className="field-select" value={c.section} onChange={(e) => set(i, { section: e.target.value })}>
                  {SECTION_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <Button variant="ghost" size="icon" aria-label={`Supprimer le départ ${i + 1}`} disabled={circuits.length === 1} onClick={() => setCircuits(circuits.filter((_, j) => j !== i))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" className="mt-3" disabled={circuits.length >= 12} onClick={() => setCircuits([...circuits, { name: `Départ ${circuits.length + 1}`, rating: "16", section: "2.5" }])}>
            <Plus /> Ajouter un départ
          </Button>
        </Panel>
        <Panel className="overflow-x-auto text-navy">
          <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} 400`} width={width} height={400} role="img" aria-label="Schéma unifilaire du tableau" fontFamily="sans-serif" fontSize="12" fill="currentColor">
            <text x={cx} y="16" textAnchor="middle" fontWeight="bold">Arrivée réseau</text>
            <line x1={cx} y1="22" x2={cx} y2="40" stroke="currentColor" strokeWidth="2" />
            <Breaker x={cx} y={40} />
            <text x={cx + 16} y="70">Disjoncteur général {general} A</text>
            <line x1={cx} y1="94" x2={cx} y2="110" stroke="currentColor" strokeWidth="2" />
            <ellipse cx={cx} cy="124" rx="16" ry="9" fill="none" stroke="currentColor" strokeWidth="2" />
            <line x1={cx} y1="110" x2={cx} y2="170" stroke="currentColor" strokeWidth="2" />
            <text x={cx + 22} y="128">Différentiel {rcd} mA</text>
            <line x1={Math.min(first, cx) - 20} y1="170" x2={Math.max(first + (circuits.length - 1) * step, cx) + 20} y2="170" stroke="currentColor" strokeWidth="4" />
            {circuits.map((c, i) => {
              const x = first + i * step;
              return (
                <g key={i}>
                  <line x1={x} y1="170" x2={x} y2="190" stroke="currentColor" strokeWidth="2" />
                  <Breaker x={x} y={190} />
                  <text x={x + 10} y="222">{c.rating} A</text>
                  <line x1={x} y1="244" x2={x} y2="320" stroke="currentColor" strokeWidth="2" />
                  <text x={x + 8} y="286">{c.section.replace(".", ",")} mm²</text>
                  <path d={`M${x - 7} 320 L${x + 7} 320 L${x} 334 Z`} />
                  <text x={x} y="356" textAnchor="middle" fontWeight="bold">{c.name}</text>
                </g>
              );
            })}
          </svg>
        </Panel>
      </div>
    </div>
  );
}
