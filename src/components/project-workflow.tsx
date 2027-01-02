import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { effectiveWorkflow, PROJECT_STEPS, setWorkflowStep, STEP_STATUS, workflowProgress, type ProjectStep, type Workflow, type WorkflowDocument } from '@/lib/project-workflow';

export function ProjectWorkflow({ raw, documents, projectId, editable, saving, onSave }: { raw: unknown; documents: WorkflowDocument[]; projectId: string; editable: boolean; saving: boolean; onSave: (w: Workflow) => void }) {
  const [draft, setDraft] = useState(() => effectiveWorkflow(raw, documents));
  const [dirty, setDirty] = useState(false);
  const workflow = effectiveWorkflow(draft, documents);
  const patch = (i: number, value: Partial<ProjectStep>) => {
    try { setDraft(setWorkflowStep(workflow, i, value, documents)); setDirty(true); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Modification impossible.'); }
  };
  const progress = workflowProgress(workflow);
  return <Panel className="mb-5">
    <h2 className="text-lg font-semibold">Parcours du projet · 10 étapes</h2>
    <p className="mt-2 text-sm text-muted-foreground">États déclarés par vous, sans validation automatique de conformité. Une modification antérieure ou un document modifié après vérification signale les étapes concernées « À corriger » ; les calculs enregistrés ne sont pas recalculés automatiquement.</p>
    <div className="my-4"><p className="mb-2 text-sm font-semibold">Progression déclarée : {progress} % · {progress / 10} / 10 étapes terminées</p><Progress value={progress} aria-label="Progression du projet" /></div>
    <fieldset disabled={!editable || saving} className="min-w-0">
      <ol className="space-y-3">{PROJECT_STEPS.map((def, i) => {
        const step = workflow.steps[i]!;
        const related = documents.filter(d => (def.kinds as readonly string[]).includes('*') || (def.kinds as readonly string[]).includes(d.kind));
        const blocked = workflow.steps.slice(0, i).some(s => s.status !== 'Terminée');
        return <li key={def.title} className="rounded-lg border p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]"><div className="min-w-0"><h3 className="font-semibold">{i + 1}. {def.title}</h3><p className="mt-1 text-sm text-muted-foreground">{def.detail}</p></div><label className="text-sm font-medium">État étape {i + 1}<select className="field-select mt-1" value={step.status} onChange={e => patch(i, { status: e.target.value as ProjectStep['status'] })}>{STEP_STATUS.map(s => <option key={s} disabled={s === 'Terminée' && blocked}>{s}</option>)}</select></label></div>
          {step.status === 'À corriger' && <p className="mt-2 text-sm text-warning">À relire : vos notes ou les documents de cette étape et des étapes précédentes ont évolué, ou vous avez signalé une correction.</p>}
          <label className="mt-3 block text-sm">Notes étape {i + 1}<Textarea className="mt-1" rows={2} maxLength={3000} value={step.notes} onChange={e => patch(i, { notes: e.target.value })} /></label>
          {def.kinds.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Documents associés : {related.length}. Leur présence ne termine pas l’étape automatiquement.</p>}
          {blocked && <p className="mt-2 text-xs text-muted-foreground">Vous pouvez préparer cette étape ; pour la terminer, terminez ou revérifiez d’abord les étapes précédentes.</p>}
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-medium text-primary">
            {i === 2 && <Link to="/dimensionnement/bilan-puissance">Ouvrir le bilan de puissance</Link>}
            {i === 4 && <Link to="/dimensionnement">Ouvrir le dimensionnement</Link>}
            {(i === 3 || i === 5) && <><Link to="/schemas">Ouvrir les schémas</Link><Link to="/coffrets">Ouvrir les coffrets</Link></>}
            {(i === 6 || i === 7) && <Link to="/projets/$id/devis" params={{ id: projectId }}>Ouvrir le quantitatif et devis</Link>}
          </div>
        </li>;
      })}</ol>
      {editable && <div className="mt-4 flex flex-wrap items-center gap-3"><Button disabled={!dirty || saving} onClick={() => onSave(workflow)}>{saving ? 'Enregistrement…' : 'Enregistrer l’avancement'}</Button><p className="text-sm text-muted-foreground">{dirty ? 'Modifications non enregistrées.' : 'Avancement enregistré ou non modifié.'}</p></div>}
    </fieldset>
    {!editable && <p className="mt-4 text-sm text-muted-foreground">Consultation uniquement : l’enregistrement de l’avancement nécessite PRO.</p>}
  </Panel>;
}
