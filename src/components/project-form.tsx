import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EARTHINGS, NETWORKS, SITE_TYPES, type Installation } from "@/lib/projects";
import { invalidateWorkflow } from "@/lib/project-workflow";

export interface ProjectValues {
  name: string;
  description: string;
  installation: Installation;
}

const SELECTS: { key: "siteType" | "network" | "earthing"; label: string; options: string[] }[] = [
  { key: "siteType", label: "Type d'installation", options: SITE_TYPES },
  { key: "network", label: "Réseau", options: NETWORKS },
  { key: "earthing", label: "Schéma de liaison à la terre", options: EARTHINGS },
];

export function ProjectForm({ initial, submitLabel, disabled, onSubmit }: { initial: ProjectValues; submitLabel: string; disabled: boolean; onSubmit: (v: ProjectValues) => void }) {
  const [v, setV] = useState(initial);
  const [model, setModel] = useState("");
  const setInst = (patch: Installation) => setV({ ...v, installation: { ...v.installation, ...patch } });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const before = { ...initial.installation, workflow: undefined };
        const after = { ...v.installation, workflow: undefined };
        const changed = initial.name !== v.name.trim() || initial.description !== v.description || JSON.stringify(before) !== JSON.stringify(after);
        onSubmit({ ...v, name: v.name.trim(), installation: changed && initial.installation.workflow ? { ...v.installation, workflow: invalidateWorkflow(initial.installation.workflow) } : v.installation });
      }}
    >
      <div className="sm:col-span-2">
        <Label htmlFor="project-model" className="mb-1.5 block">Modèle de bâtiment</Label>
        <select id="project-model" className="field-select" value={model} onChange={e => {
          const building = e.target.value;
          setModel(building);
          if (building) setInst({ building, siteType: building === "Logement" ? "Habitation" : ["Atelier", "Installation industrielle"].includes(building) ? "Industriel" : "Tertiaire" });
        }}>
          <option value="">Saisie personnalisée</option>{["Logement", "Bureau", "Commerce", "Atelier", "Installation industrielle"].map(m => <option key={m}>{m}</option>)}
        </select>
        <p className="mt-1 text-xs text-muted-foreground">Le modèle renseigne uniquement le type de bâtiment et d’installation ; aucune surface, puissance ou quantité n’est inventée.</p>
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="project-name" className="mb-1.5 block">Nom du projet</Label>
        <Input id="project-name" required maxLength={120} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </div>
      {SELECTS.map((s) => (
        <div key={s.key}>
          <Label htmlFor={`project-${s.key}`} className="mb-1.5 block">{s.label}</Label>
          <select id={`project-${s.key}`} className="field-select" value={v.installation[s.key] ?? ""} onChange={(e) => setInst({ [s.key]: e.target.value })}>
            <option value="">Non précisé</option>
            {s.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      ))}
      <div>
        <Label htmlFor="project-location" className="mb-1.5 block">Lieu</Label>
        <Input id="project-location" maxLength={120} value={v.installation.location ?? ""} onChange={(e) => setInst({ location: e.target.value })} />
      </div>
      {([['building', 'Type de bâtiment'], ['usage', 'Usage du bâtiment']] as const).map(([key, label]) => <div key={key}><Label htmlFor={`project-${key}`} className="mb-1.5 block">{label}</Label><Input id={`project-${key}`} maxLength={120} value={v.installation[key] ?? ''} onChange={e => setInst({ [key]: e.target.value })} /></div>)}
      {([['surface', 'Surface (m²)', 'any'], ['rooms', 'Nombre de pièces ou locaux', '1'], ['levels', 'Nombre de niveaux', '1'], ['voltage', 'Tension d’alimentation (V)', 'any']] as const).map(([key, label, step]) => <div key={key}><Label htmlFor={`project-${key}`} className="mb-1.5 block">{label}</Label><Input id={`project-${key}`} type="number" min={step === '1' ? 1 : 0.001} max={1000000} step={step} value={v.installation[key] ?? ''} onChange={e => setInst({ [key]: e.target.value })} /></div>)}
      <div className="sm:col-span-2"><Label htmlFor="project-needs" className="mb-1.5 block">Besoins du client</Label><Textarea id="project-needs" rows={3} maxLength={2000} value={v.installation.clientNeeds ?? ''} onChange={e => setInst({ clientNeeds: e.target.value })} /></div>
      <p className="text-xs text-muted-foreground sm:col-span-2">La tension saisie précise le projet sans modifier les calculs déjà enregistrés. Toute modification de l’identification signale l’avancement existant comme à revérifier.</p>
      <div className="sm:col-span-2">
        <Label htmlFor="project-description" className="mb-1.5 block">Description</Label>
        <Textarea id="project-description" rows={3} maxLength={1000} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={disabled}>{submitLabel}</Button>
      </div>
    </form>
  );
}
