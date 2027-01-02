import { CalcError, type ReportStep } from './types';
import type { SchemaValues, SchemaPlacement } from './schema';
export interface PlanPosition { x:string; y:string }
export interface SchemaZone extends PlanPosition { id:string; name:string; width:string; depth:string; reference:string }
export interface SchemaWall { id:string; label:string; from:PlanPosition; to:PlanPosition; reference:string }
export interface SchemaRoute { id:string; circuitId:string; fromPoint:string; toPoint:string; label:string; reference:string; via:PlanPosition[] }
export interface SchemaLayout { zones:SchemaZone[]; walls:SchemaWall[]; routes:SchemaRoute[] }
export const EMPTY_SCHEMA_LAYOUT:SchemaLayout={zones:[],walls:[],routes:[]};
export interface NumericPosition { x:number; y:number }
/** Plan distances are geometric only, never a cable sizing or purchasing quantity. */
export function planPathLength(points:NumericPosition[]) { if(points.length<2||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))) throw new CalcError('Cheminement : au moins deux positions finies requises.');return points.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-points[i]!.x,p.y-points[i]!.y),0); }
function segmentCrosses(a:NumericPosition,b:NumericPosition,c:NumericPosition,d:NumericPosition) {
  const cross=(p:NumericPosition,q:NumericPosition,r:NumericPosition)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);
  const on=(p:NumericPosition,q:NumericPosition,r:NumericPosition)=>Math.abs(cross(p,q,r))<1e-9&&r.x>=Math.min(p.x,q.x)&&r.x<=Math.max(p.x,q.x)&&r.y>=Math.min(p.y,q.y)&&r.y<=Math.max(p.y,q.y);
  return ab1*ab2<0&&cd1*cd2<0 || on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
export function inspectSchemaLayout(v:SchemaValues,placed:SchemaPlacement[]) {
  const layout=v.layout??EMPTY_SCHEMA_LAYOUT;const issues:string[]=[];
  if(layout.zones.length>30||layout.walls.length>60||layout.routes.length>60)throw new CalcError('Plan : 30 zones, 60 murs et 60 cheminements maximum.');
  const width=Number(v.floor?.width),depth=Number(v.floor?.depth);
  const valid=Number.isFinite(width)&&Number.isFinite(depth)&&width>0&&depth>0&&width<=1000&&depth<=1000;
  const position=(p:PlanPosition):NumericPosition|null=>valid&&p.x.trim()&&p.y.trim()&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y))&&Number(p.x)>=0&&Number(p.y)>=0&&Number(p.x)<=width&&Number(p.y)<=depth?{x:Number(p.x),y:Number(p.y)}:null;
  const ids=new Set<string>();
  const checkId=(id:string,prefix:string)=>{if(!new RegExp(`^${prefix}[1-9]\\d*$`).test(id)||ids.has(id))throw new CalcError('Repères du plan invalides ou dupliqués.');ids.add(id);};
  const zones:(SchemaZone&{position:NumericPosition;w:number;d:number})[]=[];
  for(const z of layout.zones){checkId(z.id,'Z');if(z.name.length>80||z.reference.length>200)throw new CalcError(`${z.id} : texte trop long.`);const p=position(z),w=Number(z.width),d=Number(z.depth);if(!p||!Number.isFinite(w)||!Number.isFinite(d)||w<=0||d<=0||p.x+w>width||p.y+d>depth){issues.push(`${z.id} : dimensions absentes ou zone hors du plan.`);continue;}if(!z.name.trim()||!z.reference.trim())issues.push(`${z.id} : nom et source des dimensions à renseigner.`);zones.push({...z,position:p,w,d});}
  for(let i=0;i<zones.length;i++)for(const b of zones.slice(i+1)){const a=zones[i]!;if(a.position.x<b.position.x+b.w&&a.position.x+a.w>b.position.x&&a.position.y<b.position.y+b.d&&a.position.y+a.d>b.position.y)issues.push(`${a.id} / ${b.id} : zones superposées.`);}
  for(const p of placed)if(p.zoneId){const z=zones.find(z=>z.id===p.zoneId);if(!z)issues.push(`${p.id} : zone absente ou invalide.`);else if(Number(p.x)<z.position.x||Number(p.y)<z.position.y||Number(p.x)>z.position.x+z.w||Number(p.y)>z.position.y+z.d)issues.push(`${p.id} : point hors de sa zone ${z.id}.`);}
  const walls:(SchemaWall&{a:NumericPosition;b:NumericPosition})[]=[];
  for(const w of layout.walls){checkId(w.id,'M');if(w.label.length>80||w.reference.length>200)throw new CalcError(`${w.id} : texte trop long.`);const a=position(w.from),b=position(w.to);if(!a||!b||a.x===b.x&&a.y===b.y){issues.push(`${w.id} : extrémités manquantes, identiques ou hors du plan.`);continue;}if(!w.label.trim()||!w.reference.trim())issues.push(`${w.id} : désignation et source à renseigner.`);walls.push({...w,a,b});}
  const routes:(SchemaRoute&{positions:NumericPosition[];length:number;crossings:string[]})[]=[];
  for(const r of layout.routes){checkId(r.id,'R');if(r.label.length>80||r.reference.length>200||r.via.length>20)throw new CalcError(`${r.id} : texte trop long ou plus de vingt points intermédiaires.`);
    const a=placed.find(p=>p.id===r.fromPoint),b=placed.find(p=>p.id===r.toPoint);
    if(!v.circuits.some(c=>c.id===r.circuitId)||!a||!b||a.id===b.id||a.circuitId!==r.circuitId||b.circuitId!==r.circuitId){issues.push(`${r.id} : deux points distincts du même départ existant sont requis.`);continue;}
    const via=r.via.map(position);if(via.some(p=>!p)){issues.push(`${r.id} : point intermédiaire manquant ou hors du plan.`);continue;}
    const positions=[{x:Number(a.x),y:Number(a.y)},...via as NumericPosition[],{x:Number(b.x),y:Number(b.y)}];const length=planPathLength(positions);if(length===0){issues.push(`${r.id} : cheminement de longueur nulle.`);continue;}
    if(!r.label.trim()||!r.reference.trim())issues.push(`${r.id} : désignation et source du cheminement à renseigner.`);
    const crossings=walls.filter(w=>positions.slice(1).some((p,i)=>segmentCrosses(positions[i]!,p,w.a,w.b))).map(w=>w.id);
    if(crossings.length)issues.push(`${r.id} : rencontre ${crossings.join(', ')} ; passage, percement ou contournement à étudier.`);
    routes.push({...r,positions,length,crossings});
  }
  return {zones,walls,routes,issues};
}
export function schemaLayoutSteps(v:SchemaValues,placed:SchemaPlacement[]):ReportStep[]{const plan=inspectSchemaLayout(v,placed);return [...plan.zones.map(z=>({title:`Zone ${z.id} · ${z.name}`,formula:`(${z.x} ; ${z.y}) m · ${z.width} × ${z.depth} m`,detail:`Source : ${z.reference||'non renseignée'}`})),...plan.walls.map(w=>({title:`Mur ${w.id} · ${w.label}`,formula:`(${w.from.x} ; ${w.from.y}) → (${w.to.x} ; ${w.to.y}) m`,detail:`Source : ${w.reference||'non renseignée'}. Épaisseur, ouvertures et structure non modélisées.`})),...plan.routes.map(r=>({title:`Cheminement ${r.id} · ${r.circuitId}`,formula:`L géométrique = Σ √(Δx² + Δy²) = ${r.length.toFixed(2)} m`,detail:`${r.fromPoint} → ${r.toPoint} · ${r.label}. Source : ${r.reference||'non renseignée'}. Plan horizontal uniquement, pas une quantité d’achat ni une liaison électrique. ${r.crossings.length?`Rencontres : ${r.crossings.join(', ')}.`:''}`}))];}
