import { CalcError, type CalcDef } from './types';
import type { Conductor } from './schema';

export const FREE_DEVICE_KINDS = ['Alimentation', 'Disjoncteur', 'Différentiel', 'Contacteur', 'Relais', 'Contact NO', 'Contact NF', 'Récepteur', 'Bornier', 'Terre'] as const;
export interface FreeTerminal { id: string; label: string; conductor: Conductor | 'commande' | ''; }
export interface FreeDevice { id: string; label: string; kind: typeof FREE_DEVICE_KINDS[number]; x: number; y: number; characteristics: string; reference: string; terminals: FreeTerminal[] }
export interface FreeWire { id: string; from: string; to: string; conductor: Conductor | 'commande'; label: string; section: string; length: string; reference: string; bends: {x:number;y:number}[] }
export interface FreeSchemaValues { name: string; reference: string; devices: FreeDevice[]; wires: FreeWire[] }
export const EMPTY_FREE_SCHEMA: FreeSchemaValues = { name:'', reference:'', devices:[], wires:[] };
export const FREE_CONDUCTORS = ['L1','L2','L3','N','PE','commande'] as const;
export function freeEndpoint(device: string, terminal: string) { return `${device}:${terminal}`; }
export function freeTerminals(v: FreeSchemaValues) { return v.devices.flatMap(d=>d.terminals.map((t,i)=>({...t,device:d.id,key:freeEndpoint(d.id,t.id),x:d.x+24+(i%4)*48,y:d.y+100+Math.floor(i/4)*24}))); }
const coordinate = (n:number) => Number.isFinite(n) && n >= 0 && n <= 2000;
/** Explicit terminal graph only: a line crossing never becomes a junction. */
export function inspectFreeSchema(v: FreeSchemaValues) {
  if(v.devices.length>40 || v.wires.length>120) throw new CalcError('Édition libre : 40 composants et 120 liaisons maximum.');
  if(v.name.length>120 || v.reference.length>200) throw new CalcError('Nom ou source trop long.');
  const ids=new Set<string>();
  const issues:string[]=[];
  if(!v.name.trim()) issues.push('Nom du schéma à renseigner.');
  if(!v.reference.trim()) issues.push('Source du schéma à renseigner.');
  if(!v.devices.length) issues.push('Ajoutez des composants et leurs bornes explicites.');
  for(const d of v.devices) {
    if(!/^C[1-9]\d*$/.test(d.id) || ids.has(d.id)) throw new CalcError('Repères de composants invalides ou dupliqués.'); ids.add(d.id);
    if(!FREE_DEVICE_KINDS.includes(d.kind) || !coordinate(d.x) || !coordinate(d.y)) throw new CalcError(`${d.id} : type ou position invalide (0 à 2 000).`);
    if(d.label.length>80 || d.characteristics.length>200 || d.reference.length>200 || d.terminals.length>12) throw new CalcError(`${d.id} : textes trop longs ou plus de douze bornes.`);
    if(!d.label.trim() || !d.reference.trim()) issues.push(`${d.id} : désignation et notice à renseigner.`);
    if(!d.terminals.length) issues.push(`${d.id} : aucune borne définie.`);
    const terminals=new Set<string>();
    for(const t of d.terminals) {
      if(!/^T[1-9]\d*$/.test(t.id) || terminals.has(t.id) || t.label.length>60 || !['',...FREE_CONDUCTORS].includes(t.conductor)) throw new CalcError(`${d.id} : borne invalide ou dupliquée.`);
      terminals.add(t.id);
      if(!t.label.trim() || !t.conductor) issues.push(`${d.id}:${t.id} : repère constructeur et rôle à renseigner.`);
    }
  }
  const terminals=freeTerminals(v); const pairs=new Set<string>(); const wireIds=new Set<string>();
  for(const w of v.wires) {
    if(!/^W[1-9]\d*$/.test(w.id) || wireIds.has(w.id) || !FREE_CONDUCTORS.includes(w.conductor)) throw new CalcError('Repère de liaison ou conducteur invalide.'); wireIds.add(w.id);
    if(w.label.length>80 || w.section.length>20 || w.length.length>20 || w.reference.length>200 || w.bends.length>12 || w.bends.some(p=>!coordinate(p.x)||!coordinate(p.y))) throw new CalcError(`${w.id} : caractéristiques ou chemin graphique invalides.`);
    const a=terminals.find(t=>t.key===w.from), b=terminals.find(t=>t.key===w.to);
    if(!a || !b) throw new CalcError(`${w.id} : borne absente.`);
    if(a.key===b.key) throw new CalcError(`${w.id} : une liaison nécessite deux bornes distinctes.`);
    const pair=[a.key,b.key].sort().join('|'); if(pairs.has(pair)) throw new CalcError(`${w.id} : liaison dupliquée.`); pairs.add(pair);
    if((a.conductor && a.conductor!==w.conductor) || (b.conductor && b.conductor!==w.conductor)) throw new CalcError(`${w.id} : rôles incompatibles ; N, PE, phases et commande restent distincts.`);
    if(!a.conductor || !b.conductor) issues.push(`${w.id} : rôle d’une borne non documenté.`);
    if(a.device===b.device) issues.push(`${w.id} : pont interne déclaré, à vérifier d’après notice.`);
    if(!w.reference.trim() || !w.section.trim()) issues.push(`${w.id} : notice et section à documenter.`);
    for(const [label,n] of [['section',w.section],['longueur',w.length]]) if(n?.trim() && (!Number.isFinite(Number(n)) || Number(n)<=0)) throw new CalcError(`${w.id} : ${label} positive requise.`);
    if(w.conductor==='PE' && [a.device,b.device].some(id=>v.devices.find(d=>d.id===id)?.kind==='Contact NO'||v.devices.find(d=>d.id===id)?.kind==='Contact NF')) issues.push(`${w.id} : PE relié à un contact ; architecture de protection à corriger.`);
  }
  for(const t of terminals) if(!v.wires.some(w=>w.from===t.key||w.to===t.key)) issues.push(`${t.key} : borne sans liaison déclarée.`);
  return {terminals,issues};
}
/** Deletion removes incident wires, preserving all remaining identifiers. */
export function removeFreeDevice(v:FreeSchemaValues,id:string):FreeSchemaValues { return {...v,devices:v.devices.filter(d=>d.id!==id),wires:v.wires.filter(w=>!w.from.startsWith(`${id}:`)&&!w.to.startsWith(`${id}:`))}; }
export function removeFreeTerminal(v:FreeSchemaValues,device:string,terminal:string):FreeSchemaValues { const key=freeEndpoint(device,terminal); return {...v,devices:v.devices.map(d=>d.id===device?{...d,terminals:d.terminals.filter(t=>t.id!==terminal)}:d),wires:v.wires.filter(w=>w.from!==key&&w.to!==key)}; }
export function addFreeWire(v:FreeSchemaValues,w:FreeWire):FreeSchemaValues { const next={...v,wires:[...v.wires,w]};inspectFreeSchema(next);return next; }
export function freeSchemaReport(v:FreeSchemaValues) {
  const {issues}=inspectFreeSchema(v);
  return {
    summary:[{label:'Composants',value:String(v.devices.length)},{label:'Liaisons explicites',value:String(v.wires.length)}],
    checks:[{label:'Documentation et raccordements',status:issues.length?'warn' as const:'info' as const,detail:issues.join(' ')||'Données déclarées ; aucune validation électrique automatique.'}],
    steps:[...v.devices.map(d=>({title:`${d.id} · ${d.label}`,formula:`${d.kind} · (${d.x} ; ${d.y}) unités graphiques`,detail:`${d.characteristics || 'Caractéristiques non renseignées'} · notice : ${d.reference||'absente'} · bornes : ${d.terminals.map(t=>`${t.id} = ${t.label||'non renseigné'} / ${t.conductor||'rôle absent'}`).join(', ')}`})),...v.wires.map(w=>({title:`${w.id} · ${w.label}`,formula:`${w.from} → ${w.to} · ${w.conductor}`,detail:`Section : ${w.section||'non renseignée'} mm² ; longueur déclarée : ${w.length||'non renseignée'} m ; notice : ${w.reference||'absente'} ; ${w.bends.length} point(s) graphique(s), sans métré déduit.`}))],
    hypotheses:['Seules les liaisons explicitement ajoutées connectent des bornes. Les croisements ne créent pas de jonction.','Bornes, fonctions et caractéristiques déclarées par l’utilisateur, à confirmer dans les notices.'],
    limits:['Aucun circuit interne, simulation de contacts, choix de protection ou conformité déduit.','Coordonnées et coudes symboliques : aucun cheminement physique ni longueur de câble calculé.','Ce dessin n’est pas un plan d’exécution validé ; court-circuit, coordination, sécurité machine et environnement à étudier.'],
    references:[v.reference||'Source du schéma à renseigner',...v.devices.filter(d=>d.reference).map(d=>`${d.id} : ${d.reference}`)],
  };
}
export const freeSchemaDef:CalcDef<FreeSchemaValues>={kind:'schema-libre',title:'Schéma électrique · édition libre',description:'Composez vos appareils et bornes, puis ajoutez chaque liaison explicitement. Aucun raccordement ni caractéristique constructeur inventé.',defaults:EMPTY_FREE_SCHEMA,fields:[],compute:freeSchemaReport};
