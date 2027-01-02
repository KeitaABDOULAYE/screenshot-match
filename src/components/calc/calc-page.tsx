import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Crown, FileDown, RotateCcw, Save } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app-shell";
import { ReportView } from "@/components/calc/report-view";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { CalcError, fmt, type CalcDef, type FieldDef, type Report, type ReportDrawing, type ReportLine } from "@/lib/calc/types";
import { exportReportsPdf, slugify } from "@/lib/pdf";
import { takePendingCalc, type PendingCalc } from "@/lib/pending-calc";
import { captureReportDrawings } from '@/lib/report-drawings';
import { ReportPdfButton } from '@/components/report-pdf-button';
import { projectsQuery } from "@/lib/projects";

export function NumberInput({ id, value, onChange, step }: { id?: string; value: number; onChange: (n: number) => void; step?: number | undefined }) {
  return (
    <Input
      id={id}
      type="number"
      inputMode="decimal"
      step={step ?? "any"}
      value={Number.isFinite(value) ? value : ""}
      onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
      className="bg-card font-mono"
    />
  );
}

function echoInputs<T extends object>(fields: FieldDef<T>[], values: T): ReportLine[] {
  const rec = values as Record<string, unknown>;
  return fields
    .filter((f) => !f.show || f.show(values))
    .map((f) => {
      const raw = rec[f.key];
      const value =
        f.type === "select"
          ? (f.options?.find((o) => o.value === raw)?.label ?? String(raw))
          : `${typeof raw === "number" ? fmt(raw, Number.isInteger(raw) ? 0 : 2) : String(raw)}${f.unit ? ` ${f.unit}` : ""}`;
      return { label: f.label, value };
    });
}

export function CalcPage<T extends object>({ def, extra, visualization }: { def: CalcDef<T>; extra?: (values: T, update: (next: T) => void) => ReactNode; visualization?: (values: T, update: (next: T) => void) => ReactNode }) {
  const [values, setValues] = useState<T>(def.defaults);
  const [editing, setEditing] = useState<PendingCalc | null>(null);
  const [dialog, setDialog] = useState(false);
  const visualizationRoot = useRef<HTMLDivElement>(null);
  const [drawings,setDrawings] = useState<ReportDrawing[]>([]);
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const queryClient = useQueryClient();

  useEffect(() => {
    const p = takePendingCalc(def.kind);
    if (!p) return;
    setValues({ ...def.defaults, ...(p.inputs as Partial<T>) });
    setEditing(p);
  }, [def]);

  const update = (next: T) => setValues((prev) => (def.derive ? def.derive(next, prev) : next));
  const rec = values as Record<string, unknown>;

  const result = useMemo((): { report: Report } | { error: string } => {
    try {
      return { report: { title: def.title, inputs: echoInputs(def.fields, values), ...def.compute(values) } };
    } catch (e) {
      if (e instanceof CalcError) return { error: e.message };
      throw e;
    }
  }, [def, values]);
  const report = "report" in result ? result.report : null;

  const updateSaved = useMutation({
    mutationFn: async () => {
      if (!editing || !report) return;
      const { error } = await supabase
        .from("calculations")
        .update({ inputs: values as unknown as NonNullable<Json>, report: { ...report, title: editing.title, drawings: captureReportDrawings(visualizationRoot.current) } as unknown as NonNullable<Json> })
        .eq("id", editing.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Calcul mis à jour dans le projet.");
    },
    onError: () => toast.error("La mise à jour a échoué. Vérifiez que votre accès PRO est actif."),
  });

  return (
    <div>
      <Link to="/dimensionnement" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" /> Tous les modules
      </Link>
      <PageHeader eyebrow="Dimensionnement" title={def.title} description={def.description} />

      {editing && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm">
            Vous modifiez <strong>{editing.title}</strong> du projet <strong>{editing.projectName}</strong>.
          </p>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button size="sm" disabled={!report || updateSaved.isPending} onClick={() => updateSaved.mutate()}>
              <Save /> Mettre à jour
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/projets/$id" params={{ id: editing.projectId }}>Retour au projet</Link>
            </Button>
          </div>
        </div>
      )}

      {visualization && <div ref={visualizationRoot} className="mb-6 min-w-0">{visualization(values, update)}</div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel className="h-fit">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Données</h2>
            <Button variant="ghost" size="sm" onClick={() => setValues(def.defaults)}>
              <RotateCcw /> Réinitialiser
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {def.fields
              .filter((f) => !f.show || f.show(values))
              .map((f) => {
                const id = `${def.kind}-${f.key}`;
                return (
                  <div key={f.key} className={f.type === "select" ? "sm:col-span-2 lg:col-span-1 xl:col-span-2" : ""}>
                    <Label htmlFor={id} className="mb-1.5 block">
                      {f.label}
                      {f.unit && <span className="font-normal text-muted-foreground"> ({f.unit})</span>}
                    </Label>
                    {f.type === "select" ? (
                      <select id={id} className="field-select" value={String(rec[f.key])} onChange={(e) => update({ ...values, [f.key]: e.target.value })}>
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : (
                      <NumberInput id={id} value={rec[f.key] as number} step={f.step} onChange={(n) => update({ ...values, [f.key]: n })} />
                    )}
                    {f.hint && <p className="mt-1 text-xs text-muted-foreground">{f.hint}</p>}
                  </div>
                );
              })}
          </div>
          {extra?.(values, update)}
        </Panel>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Résultats</h2>
            {report && (
              <div className="flex flex-wrap gap-2">
                {isPro ? (
                  <>
                    <Button size="sm" onClick={() => {setDrawings(captureReportDrawings(visualizationRoot.current));setDialog(true);}}>
                      <Save /> Enregistrer dans un projet
                    </Button>
                    <ReportPdfButton label="Préparer le rapport et les dessins PDF" options={()=>({filename:`xynergix-${slugify(def.title)}.pdf`,title:def.title,reports:[{...report,drawings:captureReportDrawings(visualizationRoot.current)}]})}/>

                  </>
                ) : (
                  <Button size="sm" variant="outline" asChild>
                    <Link to={user ? "/abonnement" : "/auth"}>
                      <Crown /> {user ? "Enregistrer et exporter en PDF : passer en PRO" : "Connectez-vous pour enregistrer"}
                    </Link>
                  </Button>
                )}
              </div>
            )}
          </div>
          {report ? (
            <ReportView report={report} />
          ) : (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft p-4 text-sm font-medium text-destructive">
              {"error" in result ? result.error : ""}
            </p>
          )}
        </div>
      </div>

      {report && dialog && <SaveDialog report={{...report,drawings}} inputs={values} kind={def.kind} onClose={() => setDialog(false)} />}
    </div>
  );
}

export function SaveDialog({ report, inputs, kind, onClose }: { report: Report; inputs: object; kind: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const projects = useQuery(projectsQuery);
  const [projectId, setProjectId] = useState("");
  const [newName, setNewName] = useState("");
  const [title, setTitle] = useState(report.title);
  const list = projects.data ?? [];
  const creating = projectId === "new" || (projectId === "" && list.length === 0);
  const selected = creating ? "new" : projectId || (list[0]?.id ?? "new");

  const save = useMutation({
    mutationFn: async () => {
      let id = selected;
      if (creating) {
        const { data, error } = await supabase.from("projects").insert({ name: newName.trim() }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      const name = title.trim() || report.title;
      const { error } = await supabase.from("calculations").insert({
        project_id: id,
        kind,
        title: name,
        inputs: inputs as unknown as NonNullable<Json>,
        report: { ...report, title: name } as unknown as NonNullable<Json>,
      });
      if (error) throw error;
      return id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
      toast.success("Calcul enregistré.", { action: { label: "Voir le projet", onClick: () => void navigate({ to: "/projets/$id", params: { id } }) } });
    },
    onError: () => toast.error("L'enregistrement a échoué. Vérifiez que votre accès PRO est actif."),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enregistrer dans un projet</DialogTitle>
          <DialogDescription>Les données saisies et les résultats sont conservés dans le projet.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div>
            <Label htmlFor="save-project" className="mb-1.5 block">Projet</Label>
            <select id="save-project" className="field-select" value={selected} onChange={(e) => setProjectId(e.target.value)}>
              {list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="new">Nouveau projet…</option>
            </select>
          </div>
          {creating && (
            <div>
              <Label htmlFor="save-new" className="mb-1.5 block">Nom du nouveau projet</Label>
              <Input id="save-new" required maxLength={120} value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
          )}
          <div>
            <Label htmlFor="save-title" className="mb-1.5 block">Nom du calcul</Label>
            <Input id="save-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={save.isPending || projects.isLoading}>Enregistrer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
