import { useNavigate } from '@tanstack/react-router';
import { useRef } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { CoffretDrawing } from '@/components/coffret-drawing';
import { Button } from '@/components/ui/button';
import type { GeneratorCoffretProposal } from '@/lib/calc/generator-coffret';
import { inspectCoffret } from '@/lib/calc/coffret';
import { setPendingCoffretDraft } from '@/lib/pending-calc';

export function GeneratorCoffretPreview({ proposal }: { proposal: GeneratorCoffretProposal }) {
  const svg = useRef<SVGSVGElement>(null);
  const navigate = useNavigate();
  const v = proposal.values;
  const inspection = v ? inspectCoffret(v) : null;
  const download = () => {
    if (!svg.current) return;
    const clone = svg.current.cloneNode(true) as SVGSVGElement;
    clone.style.color = getComputedStyle(svg.current).color;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'xynergix-generateur-coffret.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  return <Panel className="my-5 min-w-0"><h2 className="text-lg font-semibold">Vue de face du coffret proposé</h2>
    {proposal.issues.length > 0 && <ul className="my-3 list-disc space-y-2 pl-5 text-sm">{proposal.issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul>}
    {v && inspection ? <><p className="my-3 text-sm">{v.devices.length} appareils · {inspection.free} modules libres sur {inspection.capacity} · réserve demandée : {inspection.requiredFree} modules. Implantation géométrique uniquement, à vérifier.</p><TransformWrapper minScale={0.4} maxScale={3} initialScale={1} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <><div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" onClick={() => zoomIn()}>Agrandir le coffret proposé</Button><Button variant="outline" onClick={() => zoomOut()}>Réduire le coffret proposé</Button><Button variant="outline" onClick={() => resetTransform()}>Recentrer le coffret proposé</Button></div><div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 440 }}><CoffretDrawing ref={svg} values={v} /></TransformComponent></div></>}</TransformWrapper><div className="mt-4 flex flex-wrap gap-3"><Button onClick={download}>Télécharger le coffret proposé</Button><Button variant="outline" onClick={() => { setPendingCoffretDraft(v); void navigate({ to: '/coffrets' }); }}>Modifier dans l’éditeur de coffrets</Button></div><p className="mt-3 text-xs text-muted-foreground">Nouveau brouillon sans écraser un coffret enregistré. Enregistrez la proposition avant de quitter cette page ; la vue de face s’enregistre ensuite séparément depuis l’éditeur. Une actualisation avant enregistrement perd le brouillon. Le placement ne vérifie ni câblage, ni dissipation, ni distances constructeur, ni conformité.</p></> : <p className="mt-3 text-sm text-muted-foreground">Coffret non préparé ; bilan, câbles et schéma restent disponibles. Aucun appareil n’est supprimé pour contourner la capacité.</p>}
  </Panel>;
}