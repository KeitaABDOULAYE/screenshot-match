import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LEVELS, PROFESSIONS } from "@/lib/profile-options";

export interface ProfileValues {
  full_name: string;
  profession: string;
  experience_level: string;
}

export function ProfileFields({ value, onChange }: { value: ProfileValues; onChange: (v: ProfileValues) => void }) {
  return (
    <>
      <div>
        <Label htmlFor="pf-name" className="mb-1.5 block">Nom complet</Label>
        <Input id="pf-name" required maxLength={100} autoComplete="name" value={value.full_name} onChange={(e) => onChange({ ...value, full_name: e.target.value })} />
      </div>
      <div>
        <Label htmlFor="pf-profession" className="mb-1.5 block">Profession</Label>
        <select id="pf-profession" className="field-select" value={value.profession} onChange={(e) => onChange({ ...value, profession: e.target.value })}>
          <option value="">Non précisée</option>
          {PROFESSIONS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>
      <div>
        <Label htmlFor="pf-level" className="mb-1.5 block">Niveau d'expérience</Label>
        <select id="pf-level" className="field-select" value={value.experience_level} onChange={(e) => onChange({ ...value, experience_level: e.target.value })}>
          <option value="">Non précisé</option>
          {LEVELS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>
    </>
  );
}
