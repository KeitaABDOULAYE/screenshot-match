import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EARTHINGS, NETWORKS, SITE_TYPES, type Installation } from "@/lib/projects";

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
  const setInst = (patch: Installation) => setV({ ...v, installation: { ...v.installation, ...patch } });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...v, name: v.name.trim() });
      }}
    >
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
