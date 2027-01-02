import { useNavigate } from '@tanstack/react-router';
import { useRef } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { SchemaDrawing } from '@/components/schema-drawing';
import { Button } from '@/components/ui/button';
import type { GeneratorSchemaProposal } from '@/lib/calc/generator-schema';
import { setPendingSchemaDraft } from '@/lib/pending-calc';

export function GeneratorSchemaPreview({ proposal }: { proposal: GeneratorSchemaProposal }) {
  const svg = useRef<SVGSVGElement>(null);
  const navigate = useNavigate();
  const values = proposal.values;
  const download = () => {
    if (!svg.current) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'xynergix-generateur-schema-unifilaire.svg';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  return <Panel className="my-5 min-w-0"><h2 className="text-lg font-semibold">Schéma unifilaire prévisionnel</h2>{values ? <>
    <p className="my-3 text-sm text-muted-foreground">Vos groupes et affectations, sections et calibres indicatifs issus des câbles. N et PE distincts, neutres séparés par différentiel. Ce dessin reste à vérifier ; il ne valide ni les protections ni la conformité.</p>
    <TransformWrapper minScale={0.25} maxScale={3} initialScale={0.65} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <><div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" onClick={() => zoomIn()}>Agrandir le schéma généré</Button><Button variant="outline" onClick={() => zoomOut()}>Réduire le schéma généré</Button><Button variant="outline" onClick={() => resetTransform()}>Recentrer le schéma généré</Button></div><div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 520 }}><SchemaDrawing ref={svg} values={values} multi={false} /></TransformComponent></div></>}</TransformWrapper>
    <div className="mt-4 flex flex-wrap gap-3"><Button onClick={download}>Télécharger le schéma généré</Button><Button variant="outline" onClick={() => { setPendingSchemaDraft(values); void navigate({ to: '/schemas' }); }}>Modifier dans l’éditeur de schémas</Button></div><p className="mt-3 text-xs text-muted-foreground">Le transfert ouvre un nouveau brouillon, sans écraser un schéma enregistré. Enregistrez la proposition avant de quitter cette page ; le dessin se sauvegarde ensuite séparément depuis l’éditeur. Une actualisation avant enregistrement perd le brouillon.</p>
  </> : <><p className="my-3 text-sm text-muted-foreground">Schéma non préparé ; le bilan et les câbles restent disponibles. Aucun départ n’est omis pour contourner une limite.</p><ul className="list-disc space-y-2 pl-5 text-sm">{proposal.issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul></>}
  </Panel>;
}