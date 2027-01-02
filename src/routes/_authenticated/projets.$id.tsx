import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Crown, FileDown, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app-shell";
import { ReportView } from "@/components/calc/report-view";
import { ProjectForm } from "@/components/project-form";
import { ProjectWorkflow } from "@/components/project-workflow";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { calcMeta } from "@/lib/calc";
import type { Report } from "@/lib/calc/types";
import { exportReportsPdf, slugify } from "@/lib/pdf";
import { setPendingCalc } from "@/lib/pending-calc";
import { installationLines, projectQuery, type Installation } from "@/lib/projects";
import { ReportPdfButton } from '@/components/report-pdf-button';
import { seo } from "@/lib/seo";
import { effectiveWorkflow, PROJECT_STEPS, type Workflow } from "@/lib/project-workflow";

export const Route = createFileRoute("/_authenticated/projets/$id")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const project = await context.queryClient.ensureQueryData(projectQuery(params.id));
    if (!project) throw notFound();
  },
  head: () => ({ meta: [...seo("Projet", "Retrouvez les calculs, schémas et devis de votre projet électrique.").meta, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Page() {
  const { id } = Route.useParams();
  const { data: project } = useSuspenseQuery(projectQuery(id));
  const { isPro } = useSubscription();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [workflowVersion, setWorkflowVersion] = useState(0);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["projects"] });

  const update = useMutation({
    mutationFn: async (v: { name: string; description: string; installation: Installation }) => {
      if (!isPro) throw new Error("Accès PRO requis.");
      const { error } = await supabase.from("projects").update({ name: v.name, description: v.description, installation: v.installation as unknown as NonNullable<Json> }).eq("id", id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await refresh();
      setEditing(false);
      setWorkflowVersion(n => n + 1);
      toast.success("Projet modifié.");
    },
    onError: () => toast.error("La modification a échoué. Vérifiez que votre accès PRO est actif."),
  });
  const saveWorkflow = useMutation({
    mutationFn: async (workflow: Workflow) => {
      if (!isPro || !project) throw new Error("Accès PRO requis.");
      const installation = { ...((project.installation ?? {}) as Installation), workflow };
      const { error } = await supabase.from("projects").update({ installation: installation as unknown as NonNullable<Json> }).eq("id", id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => { await refresh(); setWorkflowVersion(n => n + 1); toast.success("Avancement enregistré."); },
    onError: () => toast.error("L’avancement n’a pas pu être enregistré. Vos notes restent affichées ; vérifiez votre connexion et votre accès PRO."),
  });
  const removeCalc = useMutation({
    mutationFn: async (calcId: string) => {
      const { error } = await supabase.from("calculations").delete().eq("id", calcId);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("La suppression a échoué."),
  });
  const removeProject = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await navigate({ to: "/projets" });
      queryClient.removeQueries({ queryKey: ["projects", id] });
      await queryClient.invalidateQueries({ queryKey: ["projects"], exact: true });
    },
    onError: () => toast.error("La suppression a échoué."),
  });

  if (!project) return <RouteNotFound />;
  const installation = (project.installation ?? {}) as Installation;
  const lines = installationLines(installation);
  const calcs = project.calculations.map((c) => ({ ...c, report: c.report as unknown as Report }));
  const workflow = effectiveWorkflow(installation.workflow, calcs);
  const workflowReport: Report = { title: "Avancement et observations du projet", inputs: lines, summary: [{ label: "Étapes déclarées terminées", value: `${workflow.steps.filter(s => s.status === 'Terminée').length} / 10` }], checks: [{ label: "Validation humaine", status: "warn", detail: "Les états sont déclarés par l’utilisateur et ne constituent pas une certification de conformité. Les étapes à corriger doivent être revérifiées." }], steps: PROJECT_STEPS.map((s, i) => ({ title: `${i + 1}. ${s.title}`, formula: workflow.steps[i]!.status, detail: workflow.steps[i]!.notes || "Notes non renseignées." })), hypotheses: ["Documents enregistrés à vérifier dans leurs modules respectifs."], limits: ["Seuls les dessins capturés dans les rapports enregistrés sont inclus. Rouvrez et mettez à jour les anciens schémas pour ajouter leur vue actuelle."], references: ["Notes de projet saisies par l’utilisateur."] };

  return (
    <div>
      <Link to="/projets" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" /> Tous les projets
      </Link>
      <PageHeader eyebrow="Projet" title={project.name} description={project.description}>
        {isPro ? (
          <>
            <ReportPdfButton label="Préparer le rapport final PDF" options={()=>({filename:`xynergix-${slugify(project.name)}.pdf`,title:project.name,subtitle:project.description,meta:lines,reports:[workflowReport,...calcs.map(c=>c.report)]})}/>

            <Button variant="outline" onClick={() => setEditing(!editing)}><Pencil /> Modifier</Button>
          </>
        ) : (
          <Button variant="outline" asChild><Link to="/abonnement"><Crown /> PRO requis pour modifier et exporter</Link></Button>
        )}
      </PageHeader>

      <p className="mb-4 text-sm text-muted-foreground">Le PDF inclut les dessins capturés lors des nouveaux enregistrements ou mises à jour. Pour un ancien document sans dessin, rouvrez son éditeur puis mettez-le à jour ; vos données restent conservées. Préparez le PDF puis téléchargez le fichier prêt.</p>

      {editing && (
        <Panel className="mb-5">
          <ProjectForm initial={{ name: project.name, description: project.description, installation }} submitLabel="Enregistrer les modifications" disabled={update.isPending} onSubmit={(v) => update.mutate(v)} />
        </Panel>
      )}

      <Panel className="mb-5">
        <h2 className="text-base font-semibold">Caractéristiques de l'installation</h2>
        {lines.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Non renseignées.</p>
        ) : (
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{l.label}</dt>
                <dd className="text-right font-medium">{l.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      <ProjectWorkflow key={`${id}-${workflowVersion}`} raw={installation.workflow} documents={calcs} projectId={id} editable={isPro} saving={saveWorkflow.isPending} onSave={w => saveWorkflow.mutate(w)} />

      <Panel className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><h2 className="font-semibold">Quantitatif et devis</h2><p className="mt-1 text-sm text-muted-foreground">Articles, quantités, prix fournisseurs, main-d’œuvre et frais. Aucun prix ajouté automatiquement.</p></div>
          <Button variant="outline" asChild><Link to="/projets/$id/devis" params={{ id }}>{isPro ? "Ouvrir le devis" : "Devis : accès PRO"}</Link></Button>
        </div>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Calculs enregistrés ({calcs.length})</h2>
        <Button variant="outline" size="sm" asChild><Link to="/dimensionnement"><Plus /> Ajouter un calcul</Link></Button>
      </div>
      {calcs.length === 0 && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Ouvrez un module de dimensionnement puis choisissez « Enregistrer dans un projet ».</p>}
      <ul className="space-y-3">
        {calcs.map((c) => {
          const meta = calcMeta(c.kind);
          return (
            <li key={c.id}>
              <details className="rounded-xl border bg-card shadow-card">
                <summary className="cursor-pointer px-4 py-3">
                  <span className="font-semibold">{c.title}</span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    {c.report.summary[0] ? `${c.report.summary[0].label} : ${c.report.summary[0].value}` : ""} · {new Date(c.updated_at).toLocaleDateString("fr-FR")}
                  </span>
                </summary>
                <div className="border-t p-4">
                  <div className="mb-4 flex flex-wrap gap-2">
                    {isPro && c.kind === "devis" && <Button size="sm" variant="outline" asChild><Link to="/projets/$id/devis" params={{ id }}>Rouvrir le devis</Link></Button>}
                    {isPro && meta && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPendingCalc({ id: c.id, kind: c.kind, title: c.title, projectId: project.id, projectName: project.name, inputs: c.inputs });
                          void navigate({ to: meta.path });
                        }}
                      >
                        <Pencil /> Rouvrir et modifier
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" disabled={removeCalc.isPending} onClick={() => { if (window.confirm(`Supprimer « ${c.title} » ?`)) removeCalc.mutate(c.id); }}>
                      <Trash2 /> Supprimer
                    </Button>
                  </div>
                  <ReportView report={c.report} showInputs />
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 border-t pt-5">
        <Button variant="destructive" disabled={removeProject.isPending} onClick={() => { if (window.confirm("Supprimer ce projet et tous ses calculs ?")) removeProject.mutate(); }}>
          <Trash2 /> Supprimer le projet
        </Button>
      </div>
    </div>
  );
}
