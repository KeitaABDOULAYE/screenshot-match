import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app-shell";
import { SaveDialog } from "@/components/calc/calc-page";
import { ReportView } from "@/components/calc/report-view";
import { Button } from "@/components/ui/button";
import { CoffretDrawing, coffretDimensions } from "@/components/coffret-drawing";
import { Input } from "@/components/ui/input";
import { useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { autoArrange, coffretDef, EMPTY_COFFRET, inspectCoffret, type CoffretValues, type DinDevice } from "@/lib/calc/coffret";
import { CalcError, type Report, type ReportDrawing } from "@/lib/calc/types";
import { exportReportsPdf } from "@/lib/pdf";
import { takePendingCalc, takePendingCoffretDraft, type PendingCalc } from "@/lib/pending-calc";
import { captureReportDrawings } from '@/lib/report-drawings';
import { ReportPdfButton } from '@/components/report-pdf-button';
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/coffrets")({
  head: () => seo("Vue de face des coffrets", "Placez les appareils sur les rails DIN, contrôlez les modules libres et la réserve configurée, puis enregistrez la vue de face dans un projet."),
  component: Page,
});

function Page() {
  const [values, setValues] = useState<CoffretValues>(EMPTY_COFFRET);
  const [draft, setDraft] = useState({ name: "Disjoncteur divisionnaire", reference: "", modules: "", characteristics: "" });
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<PendingCalc | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [generated, setGenerated] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const root=useRef<HTMLDivElement>(null);
  const [drawings,setDrawings]=useState<ReportDrawing[]>([]);
  const { isPro } = useSubscription();
  const queryClient = useQueryClient();

  useEffect(() => {
    setHydrated(true);
    const generatedDraft = takePendingCoffretDraft();
    if (generatedDraft) { setValues(generatedDraft); setGenerated(true); return; }
    const pending = takePendingCalc("coffret");
    if (pending) { setValues(pending.inputs as CoffretValues); setEditing(pending); }
  }, []);

  let report: Report | null = null;
  let error = "";
  try {
    report = { title: coffretDef.title, inputs: [{ label: "Type de coffret", value: values.enclosure }, { label: "Rangées", value: String(values.rows) }, { label: "Modules par rangée", value: String(values.perRow) }], ...coffretDef.compute(values) };
  } catch (e) { error = e instanceof Error ? e.message : "Données invalides."; }

  const updateSaved = useMutation({
    mutationFn: async () => {
      if (!editing || !report || !isPro) throw new Error("Accès PRO requis.");
      const { data, error } = await supabase.from("calculations").update({ inputs: values as unknown as NonNullable<Json>, report: { ...report, title: editing.title, drawings:captureReportDrawings(root.current) } as unknown as NonNullable<Json> }).eq("id", editing.id).select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["projects"] }); toast.success("Coffret mis à jour dans le projet."); },
    onError: () => toast.error("La sauvegarde a échoué. Vérifiez votre accès PRO."),
  });

  const patchDevice = (id: string, patch: Partial<DinDevice>) => setValues((v) => ({ ...v, devices: v.devices.map((d) => d.id === id ? { ...d, ...patch } : d) }));
  const arrange = () => {
    try { setValues(autoArrange(values)); toast.success("Appareils réorganisés dans l’ordre de la liste."); }
    catch (e) { toast.error(e instanceof CalcError ? e.message : "Réorganisation impossible."); }
  };
  const download = () => {
    if (!svg.current) return;
    const clone = svg.current.cloneNode(true) as SVGSVGElement;
    clone.style.color = getComputedStyle(svg.current).color;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "xynergix-coffret.svg";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const { height } = coffretDimensions(values);
  const geometricIssues = report ? inspectCoffret(values).issues : [];

  return (
    <div ref={root} className="space-y-5">
      <Link to="/schemas" className="text-sm font-medium text-primary hover:underline">← Schémas électriques</Link>
      <PageHeader eyebrow="Schémas · implantation" title="Vue de face du coffret" description="Renseignez les largeurs depuis les notices, placez les appareils et contrôlez l’espace disponible. Aucun appareil ni raccordement n’est ajouté automatiquement.">
        <Button disabled={!hydrated || !report} variant="outline" onClick={download}><Download /> Exporter l’image SVG</Button>
        {isPro ? <>
          <Button disabled={!report} onClick={() => {setDrawings(captureReportDrawings(root.current));setDialog(true);}}><Save /> Enregistrer dans un projet</Button>
          <ReportPdfButton disabled={!report} label="Préparer le rapport et le dessin PDF" options={()=>({filename:"xynergix-coffret-implantation.pdf",title:"Rapport d’implantation du coffret",reports:report?[{...report,drawings:captureReportDrawings(root.current)}]:[]})}/>
        </> : <Button asChild variant="outline"><Link to="/abonnement">Sauvegarde et rapport PDF : PRO</Link></Button>}
      </PageHeader>
      {editing && <Panel><div className="flex flex-wrap items-center gap-3"><p className="text-sm">Modification de <strong>{editing.title}</strong> · {editing.projectName}</p><Button disabled={!isPro || !report || updateSaved.isPending} onClick={() => updateSaved.mutate()}>Mettre à jour</Button><Button asChild variant="outline"><Link to="/projets/$id" params={{ id: editing.projectId }}>Retour au projet</Link></Button></div></Panel>}
      {generated && <Panel><h2 className="font-semibold">Nouveau brouillon de coffret issu du générateur</h2><p className="mt-2 text-sm text-muted-foreground">Aucun coffret enregistré n’a été remplacé. Vérifiez les largeurs, références, réserve et contraintes fabricant, puis enregistrez cette vue séparément dans un projet. Placement géométrique uniquement ; borniers, accessoires, câblage et dissipation thermique restent à étudier.</p></Panel>}
      <Panel>
        <h2 className="mb-4 font-semibold">Caractéristiques du coffret</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm font-medium">Type de coffret<select className="field-select mt-1" value={values.enclosure} onChange={(e) => setValues({ ...values, enclosure: e.target.value })}>{["Apparent plastique", "Encastré plastique", "Apparent métallique", "Encastré métallique"].map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="text-sm font-medium">Nombre de rangées<Input type="number" min={1} max={8} value={values.rows || ""} onChange={(e) => setValues({ ...values, rows: Number(e.target.value) })} /></label>
          <label className="text-sm font-medium">Modules par rangée<Input type="number" min={1} max={36} value={values.perRow || ""} onChange={(e) => setValues({ ...values, perRow: Number(e.target.value) })} /></label>
          <label className="text-sm font-medium">Réserve souhaitée (%)<Input type="number" min={0} max={100} value={values.reserve} onChange={(e) => setValues({ ...values, reserve: Number(e.target.value) })} /></label>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">La réserve initiale de 20 % est un exemple modifiable, pas une exigence réglementaire. Dimensions en millimètres non représentées.</p>
      </Panel>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
        <Panel>
          <h2 className="mb-3 font-semibold">Ajouter un appareil</h2>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (!report || values.devices.length >= 100) return;
            const modules = Number(draft.modules);
            const id = `Q${Math.max(0, ...values.devices.map((d) => Number(d.id.slice(1)) || 0)) + 1}`;
            const d = { ...draft, id, name: draft.name.trim(), modules, row: 1, start: 1 };
            try { inspectCoffret({ ...values, devices: [...values.devices, d] }); setValues({ ...values, devices: [...values.devices, d] }); }
            catch (e) { toast.error(e instanceof Error ? e.message : "Données invalides."); }
          }}>
            <label className="block text-sm font-medium">Nom de l’appareil<Input required maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label className="block text-sm font-medium">Largeur documentée (modules)<Input required type="number" min={1} max={36} step={1} placeholder="À lire dans la notice" value={draft.modules} onChange={(e) => setDraft({ ...draft, modules: e.target.value })} /></label>
            <label className="block text-sm font-medium">Référence ou notice constructeur<Input maxLength={160} value={draft.reference} onChange={(e) => setDraft({ ...draft, reference: e.target.value })} /></label>
            <label className="block text-sm font-medium">Caractéristiques de l’appareil<Input maxLength={160} placeholder="Calibre, pôles, sensibilité…" value={draft.characteristics} onChange={(e) => setDraft({ ...draft, characteristics: e.target.value })} /></label>
            <p className="text-xs text-muted-foreground">Tous types modulaires possibles : différentiel, parafoudre, contacteur, horloge, borniers… Renseignez la largeur réelle, sans la déduire du nom.</p>
            <Button type="submit" disabled={!hydrated || !report || values.devices.length >= 100}><Plus /> Ajouter l’appareil</Button>
          </form>
        </Panel>
        <Panel className="min-w-0">
          <h2 className="mb-3 font-semibold">Implantation sur rails DIN</h2>
          <p className="mb-3 text-xs text-muted-foreground">Molette ou pincement : zoom. Glissez la vue pour la déplacer. Les positions des appareils se règlent dans la liste ci-dessous.</p>
          <TransformWrapper initialScale={1} minScale={0.4} maxScale={3} centerOnInit wheel={{ step: 0.08 }}>
            {({ zoomIn, zoomOut, resetTransform }) => <>
              <div className="mb-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => zoomIn()}>Agrandir</Button><Button size="sm" variant="outline" onClick={() => zoomOut()}>Réduire</Button><Button size="sm" variant="outline" onClick={() => resetTransform()}>Recentrer</Button></div>
              <div className="overflow-hidden rounded-lg border bg-muted/30">
                <TransformComponent wrapperStyle={{ width: "100%", height: Math.min(600, height + 20) }}>
                  <CoffretDrawing ref={svg} values={values} />
                </TransformComponent>
              </div>
            </>}
          </TransformWrapper>
          {geometricIssues.length > 0 && <p role="alert" className="mt-3 rounded bg-danger-soft p-3 text-sm text-destructive">{geometricIssues.join(" ")}</p>}
        </Panel>
      </div>
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Appareils et positions ({values.devices.length})</h2><Button variant="outline" disabled={!report || !values.devices.length} onClick={arrange}>Réorganiser automatiquement</Button></div>
        {values.devices.length === 0 && <p className="text-sm text-muted-foreground">Coffret vide : ajoutez un appareil avec sa largeur documentée.</p>}
        <ul className="space-y-3">{values.devices.map((d) => <li key={d.id} className="rounded-lg border p-3">
          <div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-semibold">{d.id} · {d.name}</h3><Button variant="ghost" size="icon" aria-label={`Supprimer ${d.id}`} onClick={() => setValues({ ...values, devices: values.devices.filter((item) => item.id !== d.id) })}><Trash2 /></Button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">{`Rangée ${d.id}`}<Input type="number" min={1} max={8} value={d.row} onChange={(e) => patchDevice(d.id, { row: Number(e.target.value) })} /></label>
            <label className="text-sm">{`Premier module ${d.id}`}<Input type="number" min={1} max={36} value={d.start} onChange={(e) => patchDevice(d.id, { start: Number(e.target.value) })} /></label>
            <label className="text-sm">{`Largeur ${d.id} (modules)`}<Input type="number" min={1} max={36} value={d.modules} onChange={(e) => patchDevice(d.id, { modules: Number(e.target.value) })} /></label>
            <label className="text-sm">{`Nom ${d.id}`}<Input maxLength={80} value={d.name} onChange={(e) => patchDevice(d.id, { name: e.target.value })} /></label>
            <label className="text-sm">{`Référence ${d.id}`}<Input maxLength={160} value={d.reference} onChange={(e) => patchDevice(d.id, { reference: e.target.value })} /></label>
            <label className="text-sm">{`Caractéristiques ${d.id}`}<Input maxLength={160} value={d.characteristics} onChange={(e) => patchDevice(d.id, { characteristics: e.target.value })} /></label>
          </div>
          {!d.reference && <p className="mt-2 text-xs text-warning">Notice ou référence non renseignée : dimensions à confirmer.</p>}
        </li>)}</ul>
      </Panel>
      {report ? <ReportView report={report} /> : <p role="alert" className="rounded border border-destructive bg-danger-soft p-4 text-destructive">{error}</p>}
      {dialog && report && isPro && <SaveDialog kind="coffret" report={{...report,drawings}} inputs={values} onClose={() => setDialog(false)} />}
    </div>
  );
}