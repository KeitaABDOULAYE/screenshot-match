import { useRef } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { SchemaLayoutEditor } from '@/components/schema-layout-editor';
import { inspectSchemaLayout } from '@/lib/calc/schema-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EMPTY_SCHEMA_FLOOR, inspectSchemaFloor, type SchemaFloor, type SchemaPlacement, type SchemaValues } from '@/lib/calc/schema';

export function SchemaFloorEditor({ values, onChange }: { values: SchemaValues; onChange: (v: SchemaValues) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const floor = values.floor;
  const inspected = inspectSchemaFloor(values);
  const layout = inspectSchemaLayout(values,inspected.points);
  const issues = [...inspected.issues,...layout.issues];
  const patch = (p: Partial<SchemaFloor>) => onChange({...values,floor:{...(floor ?? EMPTY_SCHEMA_FLOOR),...p}});
  const pointPatch = (id: string,p: Partial<SchemaPlacement>) => patch({points:(floor?.points ?? []).map(a => a.id===id?{...a,...p}:a)});
  const scale = inspected.width && inspected.depth ? Math.min(760/inspected.width,480/inspected.depth) : 1;
  const download = () => {
    if (!svg.current) return;
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.current)],{type:'image/svg+xml;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='xynergix-implantation.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  return <Panel className="min-w-0">
    <h2 className="text-lg font-semibold">Implantation des récepteurs</h2>
    <p className="my-3 text-sm text-muted-foreground">Un plan rectangulaire subdivisible en zones, avec murs et cheminements déclarés. Plusieurs points possibles par départ. Dimensions et positions à renseigner d’après votre plan ; aucun placement ni longueur de câble inventés. Les points sont associés à des circuits, sans dessiner de câblage physique. Les symboles n’ont pas les dimensions réelles des appareils.</p>
    {!floor ? <Button variant="outline" onClick={()=>patch({points:[]})}>Créer une implantation</Button> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Nom de la zone<Input maxLength={80} value={floor.name} onChange={e=>patch({name:e.target.value})}/></label>
        <label className="text-sm">Source du plan et des positions<Input maxLength={200} value={floor.reference} onChange={e=>patch({reference:e.target.value})}/></label>
        <label className="text-sm">Largeur de la zone (m)<Input type="number" min="0" max="1000" step="any" value={floor.width} onChange={e=>patch({width:e.target.value})}/></label>
        <label className="text-sm">Profondeur de la zone (m)<Input type="number" min="0" max="1000" step="any" value={floor.depth} onChange={e=>patch({depth:e.target.value})}/></label>
      </div>
      <p className="my-3 text-sm">Origine en haut à gauche ; X vers la droite, Y vers le bas. La zone doit contenir les coordonnées saisies.</p>
      <Button variant="outline" disabled={floor.points.length>=60} onClick={()=>{const id=`P${Math.max(0,...floor.points.map(p=>Number(p.id.slice(1))))+1}`;patch({points:[...floor.points,{id,circuitId:values.circuits[0]?.id ?? '',label:'',x:'',y:''}]});}}>Ajouter un point d’implantation</Button>
      <ul className="my-4 space-y-3">{floor.points.map(p=><li key={p.id} className="rounded-lg border p-3">
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">Point {p.id}</h3><Button size="sm" variant="outline" onClick={()=>patch({points:floor.points.filter(a=>a.id!==p.id)})}>Supprimer le point {p.id}</Button></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm">Désignation {p.id}<Input maxLength={80} value={p.label} onChange={e=>pointPatch(p.id,{label:e.target.value})}/></label>
          <label className="text-sm">Départ du point {p.id}<select className="field-select" value={p.circuitId} onChange={e=>pointPatch(p.id,{circuitId:e.target.value})}>{!values.circuits.some(c=>c.id===p.circuitId)&&<option value={p.circuitId}>Départ absent</option>}{values.circuits.map(c=><option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}</select></label>
          <label className="text-sm">Zone du point {p.id}<select className="field-select" value={p.zoneId ?? ''} onChange={e=>pointPatch(p.id,{zoneId:e.target.value})}><option value="">Plan général</option>{p.zoneId&&!layout.zones.some(z=>z.id===p.zoneId)&&<option value={p.zoneId}>Zone absente ou invalide</option>}{layout.zones.map(z=><option key={z.id} value={z.id}>{z.id} · {z.name}</option>)}</select></label>
          <label className="text-sm">Position X {p.id} (m)<Input type="number" step="any" value={p.x} onChange={e=>pointPatch(p.id,{x:e.target.value})}/></label>
          <label className="text-sm">Position Y {p.id} (m)<Input type="number" step="any" value={p.y} onChange={e=>pointPatch(p.id,{y:e.target.value})}/></label>
        </div>
      </li>)}</ul>
      <SchemaLayoutEditor values={values} onChange={onChange}/>
      <ul className="my-3 text-sm" data-testid="route-lengths">{layout.routes.map(r=><li key={r.id}>{r.id} · {r.circuitId} · longueur géométrique horizontale : {r.length.toFixed(2).replace('.',',')} m</li>)}</ul>
      <p className="my-3 text-sm" data-testid="implantation-count">{inspected.points.length} point(s) placé(s) sur {floor.points.length}</p>
      {issues.length>0&&<div role="alert" className="my-3 rounded-lg border p-3 text-sm"><h3 className="font-semibold">Implantation à compléter</h3><ul className="mt-2 list-disc pl-5">{issues.map(issue=><li key={issue}>{issue}</li>)}</ul></div>}
      {inspected.width>0&&inspected.depth>0&&<>
        <Button variant="outline" onClick={download}>Télécharger l’implantation SVG</Button>
        <TransformWrapper minScale={0.25} maxScale={4} initialScale={0.8} wheel={{step:0.08}} centerOnInit>{({zoomIn,zoomOut,resetTransform})=><>
          <div className="my-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>zoomIn()}>Agrandir l’implantation</Button><Button size="sm" variant="outline" onClick={()=>zoomOut()}>Réduire l’implantation</Button><Button size="sm" variant="outline" onClick={()=>resetTransform()}>Recentrer l’implantation</Button></div>
          <p className="mb-3 text-xs text-muted-foreground">Molette ou pincement pour zoomer, glisser pour déplacer la vue. Positions modifiables par les champs X et Y.</p>
          <div className="overflow-hidden rounded-lg border"><TransformComponent wrapperStyle={{width:'100%',height:520}}>
            <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 900 ${780+inspected.points.length*22+issues.length*20+layout.routes.length*22}`} width={900} height={780+inspected.points.length*22+issues.length*20+layout.routes.length*22} role="img" aria-label="Schéma d’implantation des récepteurs" fontFamily="sans-serif" fontSize={12} fill="#0f1b46">
              <rect width="100%" height="100%" fill="white"/>
              <text x={30} y={30} fontSize={17} fontWeight="bold">XYNERGIX CI · Implantation déclarée</text><text x={30} y={52}>{floor.name} · {floor.width} × {floor.depth} m</text>
              <rect x={70} y={90} width={inspected.width*scale} height={inspected.depth*scale} fill="#f5f7fb" stroke="#0f1b46"/>
              <text x={70} y={80}>Origine (0 ; 0) · X → · Y ↓</text>
              {layout.zones.map(z=><g key={z.id} data-zone={z.id}><rect x={70+z.position.x*scale} y={90+z.position.y*scale} width={z.w*scale} height={z.d*scale} fill="none" stroke="#176bd1" strokeDasharray="5 4"/><text x={74+z.position.x*scale} y={106+z.position.y*scale}>{z.id} · {z.name}</text></g>)}
              {layout.walls.map(w=><g key={w.id} data-wall={w.id}><line x1={70+w.a.x*scale} y1={90+w.a.y*scale} x2={70+w.b.x*scale} y2={90+w.b.y*scale} stroke="#0f1b46" strokeWidth={4}/><text x={75+w.a.x*scale} y={85+w.a.y*scale}>{w.id}</text></g>)}
              {layout.routes.map(r=><g key={r.id} data-route={r.id}><title>{r.id} · {r.circuitId} · {r.reference} · longueur géométrique {r.length.toFixed(2)} m</title><polyline points={r.positions.map(p=>`${70+p.x*scale},${90+p.y*scale}`).join(' ')} fill="none" stroke="#a13369" strokeWidth={2} strokeDasharray="7 4"/></g>)}
              {inspected.points.map(p=><g key={p.id} data-point={p.id}><title>{`${p.id} · ${p.circuitId} · ${p.label} · (${p.x} ; ${p.y}) m`}</title><circle cx={70+Number(p.x)*scale} cy={90+Number(p.y)*scale} r={8} fill="#176bd1"/><text x={70+Number(p.x)*scale} y={90+Number(p.y)*scale-13} textAnchor="middle">{p.id} / {p.circuitId}</text></g>)}
              <text x={30} y={620}>Positions et associations déclarées · cheminements déclarés sans liaison électrique ni quantité d’achat</text>
              <text x={30} y={642}>Source : {floor.reference.slice(0,100) || 'à renseigner'}</text><text x={30} y={660}>{floor.reference.slice(100)}</text>
              <text x={30} y={684}>{inspected.points.length} point(s) placé(s) sur {floor.points.length} · symboles sans dimensions constructeur</text>
              {inspected.points.map((p,i)=><text key={p.id} x={30} y={708+i*22}>{p.id} / {p.circuitId} · {p.label} · X={p.x} m ; Y={p.y} m</text>)}
              {layout.routes.map((r,i)=><text key={r.id} x={30} y={738+inspected.points.length*22+i*22}>{r.id} / {r.circuitId} · géométrie horizontale : {r.length.toFixed(2)} m · hors hauteurs et surplus</text>)}
              {issues.map((issue,i)=><text key={issue} x={30} y={738+inspected.points.length*22+layout.routes.length*22+i*20}>À vérifier : {issue}</text>)}
            </svg>
          </TransformComponent></div>
        </>}</TransformWrapper>
      </>}
      <p className="mt-4 text-xs text-muted-foreground">Implantation non exhaustive : murs sans épaisseur ni ouvertures, hauteurs, obstacles, zones de sécurité et distances réglementaires à étudier. Les rencontres avec les murs sont signalées ; aucun passage ou percement n’est autorisé automatiquement. Saisies incluses dans le schéma sauvegardé en PRO ; sans sauvegarde, un rechargement les efface.</p>
    </>}
  </Panel>;
}