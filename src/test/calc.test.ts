import { addFreeWire, inspectFreeSchema, freeTerminals, freeSchemaReport, removeFreeDevice, removeFreeTerminal, EMPTY_FREE_SCHEMA, type FreeDevice, type FreeSchemaValues, type FreeWire } from '@/lib/calc/free-schema';
import { inspectSchemaLayout, planPathLength, type SchemaLayout } from '@/lib/calc/schema-layout';
import type { SchemaValues } from '@/lib/calc/schema';
import { describe, expect, it } from "vitest";

import { sizeCable } from "@/lib/calc/cable";
import { autoArrange, EMPTY_COFFRET, inspectCoffret } from "@/lib/calc/coffret";
import { earthResistance, maxEarthResistance } from "@/lib/calc/earthing";
import { luminaireCount } from "@/lib/calc/lighting";
import { motorCurrent } from "@/lib/calc/motor";
import { generateInstallation, generatorReport } from "@/lib/calc/generator";
import { generatorSchemaProposal } from '@/lib/calc/generator-schema';
import { generatorCoffretProposal, generatorCoffretTargets } from '@/lib/calc/generator-coffret';
import { EMPTY_GENERATOR, type GeneratorInput } from "@/lib/generator-input";
import { setPendingSchemaDraft, takePendingSchemaDraft } from '@/lib/pending-calc';
import { setPendingCoffretDraft, takePendingCoffretDraft } from '@/lib/pending-calc';
import { powerBalance } from "@/lib/calc/power-balance";
import { fuseK3, selectProtection } from "@/lib/calc/protection";
import { tempFactor } from "@/lib/calc/tables";
import { DEFAULT_SCHEMA, schemaConnectionId, schemaEndpointLabel, schemaTopology, schemaCircuitPhases, schemaCircuitPoles, schemaDifferentials, removeSchemaDifferential, schemaReport, schemaWiringSchedule, schemaDrawingColumns, moveSchemaCircuit, inspectSchemaFloor, EMPTY_SCHEMA_FLOOR } from "@/lib/calc/schema";
import { generatorCableComposition } from '@/lib/calc/generator-composition';
import { EMPTY_GENERATOR_CABLE_COMPOSITION } from '@/lib/generator-input';
import { generatorCableTakeoff } from '@/lib/calc/generator-takeoff';
import { generatorInputSchema, EMPTY_GENERATOR_CABLE_PURCHASE } from '@/lib/generator-input';
import { generatorBudgetTargets } from '@/lib/generator-budget';
import { generatorQuoteProposal } from '@/lib/calc/generator-quote';
import { setPendingQuoteDraft, takePendingQuoteDraft } from '@/lib/pending-calc';
import { EMPTY_QUOTE, quoteTotals } from "@/lib/calc/devis";
import { DEFAULT_INDUSTRIAL, INDUSTRIAL_CONNECTIONS, industrialTopology, industrialReport, industrialWiringSchedule } from "@/lib/calc/industrial";
import { DEFAULT_REVERSING, REVERSING_CONNECTIONS, reversingTopology, reversingReport, reversingWiringSchedule } from '@/lib/calc/reversing';
import { DEFAULT_STAR_DELTA, STAR_DELTA_CONNECTIONS, starDeltaTopology, starDeltaReport, starDeltaWiringSchedule } from '@/lib/calc/star-delta';
import { DEFAULT_DRIVE, DRIVE_CONNECTIONS, driveTopology, driveReport, driveWiringSchedule } from '@/lib/calc/drive';
import { calcMeta } from "@/lib/calc";
import { stepEvidence } from "@/lib/project-workflow";
import { voltageDrop } from "@/lib/calc/voltage-drop";
import { isProActive, PRO_PRICE_FCFA, TRIAL_DAYS } from "@/lib/plan";

describe("chute de tension", () => {
  it("monophasé : ΔU = 2 × Ib × L × ρ1/S à cos φ = 1", () => {
    const d = voltageDrop({ system: "mono", voltage: 230, current: 16, length: 20, section: 2.5, material: "cu", cosphi: 1 });
    expect(d.dU).toBeCloseTo(5.76, 2);
    expect(d.pct).toBeCloseTo(2.504, 2);
  });
  it("triphasé : facteur √3 et réactance prise en compte", () => {
    const d = voltageDrop({ system: "tri", voltage: 400, current: 100, length: 50, section: 35, material: "cu", cosphi: 0.8 });
    expect(d.dU).toBeCloseTo(Math.sqrt(3) * 100 * 50 * ((0.0225 / 35) * 0.8 + 0.00008 * 0.6), 6);
  });
});

describe("câbles", () => {
  const base = { system: "mono", voltage: 230, cosphi: 1, material: "cu", insulation: "pvc", method: "B", ambient: 30, grouped: 1, maxDropPct: 5 } as const;
  it("20 A sur 15 m en pose B1 : 2,5 mm² (24 A admissibles), calibre 20 A", () => {
    const r = sizeCable({ ...base, current: 20, length: 15 });
    expect(r.In).toBe(20);
    expect(r.section).toBe(2.5);
    expect(r.governing).toBe("thermique");
  });
  it("augmente la section quand la chute de tension dépasse la limite", () => {
    const r = sizeCable({ ...base, current: 16, length: 80 });
    expect(r.thermalSection).toBe(1.5);
    expect(r.section).toBe(6);
    expect(r.pct).toBeLessThanOrEqual(5);
    expect(r.governing).toBe("chute de tension");
  });
  it("facteur de température PVC à 40 °C ≈ 0,87 ; PR ≈ 0,91", () => {
    expect(tempFactor("pvc", "B", 40)).toBeCloseTo(0.87, 2);
    expect(tempFactor("pr", "B", 40)).toBeCloseTo(0.91, 2);
    expect(tempFactor("pvc", "B", 30)).toBe(1);
  });
});

describe("protections", () => {
  it("disjoncteur : In ≤ Iz", () => {
    expect(selectProtection(14, 21, false)).toMatchObject({ In: 16, coordinated: true });
    expect(selectProtection(18, 17.5, false)).toMatchObject({ In: 20, coordinated: false });
  });
  it("fusible gG : In × k3 ≤ Iz avec k3 = 1,31 sous 16 A et 1,10 au-delà", () => {
    expect(fuseK3(10)).toBe(1.31);
    expect(fuseK3(16)).toBe(1.1);
    expect(selectProtection(15, 17, true).coordinated).toBe(false);
    expect(selectProtection(15, 18, true).coordinated).toBe(true);
  });
});

describe("moteur, terre, éclairage, bilan", () => {
  it("moteur triphasé 7,5 kW 400 V η 0,88 cos φ 0,85 ≈ 14,5 A", () => {
    expect(motorCurrent("tri", 400, 7.5, 0.88, 0.85)).toBeCloseTo(14.47, 1);
  });
  it("terre : piquet R = ρ/L, boucle R = 2ρ/L, RA max = UL / IΔn", () => {
    expect(earthResistance("piquet", 100, 2)).toBe(50);
    expect(earthResistance("piquet", 100, 2, 2)).toBe(25);
    expect(earthResistance("boucle", 100, 40)).toBe(5);
    expect(maxEarthResistance(50, 500)).toBe(100);
    expect(maxEarthResistance(50, 30)).toBeCloseTo(1666.67, 1);
  });
  it("éclairage : N = E × S / (Φ × U × Fm) arrondi au supérieur", () => {
    expect(luminaireCount(500, 40, 3600, 0.5, 0.8)).toBe(14);
    expect(luminaireCount(100, 36, 3600, 0.5, 0.5)).toBe(4);
  });
  it("bilan de puissance : ku par récepteur puis ks global", () => {
    const b = powerBalance("tri", 400, 0.8, [
      { name: "a", power: 10, qty: 1, cosphi: 1, ku: 1 },
      { name: "b", power: 5, qty: 2, cosphi: 0.8, ku: 0.5 },
    ]);
    expect(b.installed).toBe(20);
    expect(b.used).toBe(15);
    expect(b.p).toBeCloseTo(12, 6);
    expect(b.q).toBeCloseTo(3, 6);
    expect(b.current).toBeCloseTo((Math.sqrt(153) * 1000) / (Math.sqrt(3) * 400), 6);
  });
});

describe("offre PRO", () => {
  it("1 000 FCFA par mois, essai de 7 jours", () => {
    expect(PRO_PRICE_FCFA).toBe(1000);
    expect(TRIAL_DAYS).toBe(7);
  });
  it("PRO actif pendant l'essai, inactif ensuite", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(isProActive({ trial_ends_at: "2026-12-10T00:00:00Z", pro_until: null }, now)).toBe(true);
    expect(isProActive({ trial_ends_at: "2026-12-01T00:00:00Z", pro_until: null }, now)).toBe(false);
    expect(isProActive({ trial_ends_at: null, pro_until: "2027-01-01T00:00:00Z" }, now)).toBe(true);
    expect(isProActive(null, now)).toBe(false);
  });
});

describe("implantation des coffrets", () => {
  const device = { id: "Q1", name: "Appareil", reference: "Notice utilisateur", modules: 2, row: 1, start: 1, characteristics: "" };
  it("calcule capacité, places libres et réserve arrondie au supérieur", () => {
    expect(inspectCoffret({ ...EMPTY_COFFRET, devices: [device] })).toMatchObject({ capacity: 26, occupied: 2, free: 24, requiredFree: 6, reserveMet: true });
  });
  it("signale les chevauchements sans compter deux fois les mêmes places", () => {
    const c = inspectCoffret({ ...EMPTY_COFFRET, devices: [device, { ...device, id: "Q2", start: 2 }] });
    expect(c.occupied).toBe(3);
    expect(c.issues.join(" ")).toContain("chevauchement");
  });
  it("signale les appareils hors coffret et réserve insuffisante", () => {
    const c = inspectCoffret({ ...EMPTY_COFFRET, rows: 1, perRow: 2, devices: [{ ...device, start: 2 }] });
    expect(c.issues.join(" ")).toContain("dépassement");
    expect(inspectCoffret({ ...EMPTY_COFFRET, rows: 1, perRow: 2, devices: [device] }).reserveMet).toBe(false);
  });
  it("réorganise par rangées et refuse une capacité insuffisante", () => {
    const v = { ...EMPTY_COFFRET, perRow: 3, devices: [device, { ...device, id: "Q2" }] };
    expect(autoArrange(v).devices.map((d) => [d.row, d.start])).toEqual([[1, 1], [2, 1]]);
    expect(() => autoArrange({ ...v, rows: 1 })).toThrow("Capacité insuffisante");
  });
  it("refuse les dimensions absentes et les repères dupliqués", () => {
    expect(() => inspectCoffret({ ...EMPTY_COFFRET, devices: [{ ...device, modules: NaN }] })).toThrow("Largeur");
    expect(() => inspectCoffret({ ...EMPTY_COFFRET, devices: [device, device] })).toThrow("uniques");
  });
});

describe("raccordements des schémas", () => {
  it('déplace un départ, échange une colonne occupée et conserve toutes les liaisons', () => {
    expect(schemaDrawingColumns(DEFAULT_SCHEMA)).toEqual({Q1:1,Q2:2,Q3:3});
    const original=structuredClone(DEFAULT_SCHEMA);
    const moved=moveSchemaCircuit(original,'Q1',3);
    expect(schemaDrawingColumns(moved)).toEqual({Q1:3,Q2:2,Q3:1});
    expect(schemaTopology(moved)).toEqual(schemaTopology(original));
    expect(original).toEqual(DEFAULT_SCHEMA);
    expect(schemaDrawingColumns(moveSchemaCircuit(moved,'Q1',12))['Q1']).toBe(12);
    expect(()=>moveSchemaCircuit(original,'Q1',0)).toThrow('colonne');
    expect(()=>moveSchemaCircuit(original,'Q1',1.5)).toThrow('colonne');
  });
  it('garde les colonnes propres à chaque groupe et refuse les positions dupliquées', () => {
    const v={...DEFAULT_SCHEMA,differentials:[...schemaDifferentials(DEFAULT_SCHEMA),{id:'ID1',rating:'63',sensitivity:'30',type:'A',reference:''}],circuits:DEFAULT_SCHEMA.circuits.map(c=>c.id==='Q3'?{...c,differentialId:'ID1',drawingColumn:3}:c)};
    expect(schemaDrawingColumns(moveSchemaCircuit(v,'Q1',3))).toEqual({Q1:3,Q2:2,Q3:3});
    expect(()=>schemaDrawingColumns({...DEFAULT_SCHEMA,circuits:DEFAULT_SCHEMA.circuits.map(c=>({...c,drawingColumn:1}))})).toThrow('uniques');
  });
  it('accepte plusieurs points par circuit sans créer de liaison ni de longueur électrique', () => {
    const floor={...EMPTY_SCHEMA_FLOOR,name:'Zone fictive',reference:'Plan exemple',width:'10',depth:'6',points:[{id:'P1',circuitId:'Q1',label:'Luminaire A',x:'2',y:'3'},{id:'P2',circuitId:'Q1',label:'Luminaire B',x:'8',y:'3'}]};
    const v={...DEFAULT_SCHEMA,floor};
    expect(inspectSchemaFloor(v).points).toHaveLength(2);
    expect(inspectSchemaFloor(v).issues).toEqual(['Q2 : aucun point placé pour ce départ.','Q3 : aucun point placé pour ce départ.']);
    expect(schemaTopology(v)).toEqual(schemaTopology(DEFAULT_SCHEMA));
    expect(schemaReport(v).steps.find(s=>s.title==='Point P2 · Q1')?.formula).toBe('X = 8 m ; Y = 3 m');
  });
  it('signale coordonnées absentes, limites de zone et points associés à un départ supprimé', () => {
    const floor={...EMPTY_SCHEMA_FLOOR,name:'Zone fictive',reference:'Plan exemple',width:'10',depth:'6',points:[{id:'P1',circuitId:'Q1',label:'Point A',x:'',y:'0'},{id:'P2',circuitId:'Q2',label:'Point B',x:'11',y:'1'},{id:'P3',circuitId:'Q9',label:'Point C',x:'0',y:'0'}]};
    const result=inspectSchemaFloor({...DEFAULT_SCHEMA,floor});
    expect(result.points).toEqual([]);
    expect(result.issues.join(' ')).toContain('P1 : coordonnées manquantes');
    expect(result.issues.join(' ')).toContain('P2 : coordonnées manquantes ou hors');
    expect(result.issues.join(' ')).toContain('P3 : départ absent');
    expect(inspectSchemaFloor({...DEFAULT_SCHEMA,floor:{...floor,width:'0'}}).width).toBe(0);
  });
  it('accepte les bords et signale les points superposés sans les omettre', () => {
    const floor={...EMPTY_SCHEMA_FLOOR,name:'Zone fictive',reference:'Plan exemple',width:'10',depth:'6',points:[{id:'P1',circuitId:'Q1',label:'A',x:'10',y:'6'},{id:'P2',circuitId:'Q2',label:'B',x:'10',y:'6'}]};
    const result=inspectSchemaFloor({...DEFAULT_SCHEMA,floor});
    expect(result.points).toHaveLength(2);
    expect(result.issues).toContain('P1 / P2 : positions superposées.');
    expect(()=>inspectSchemaFloor({...DEFAULT_SCHEMA,floor:{...floor,points:[floor.points[0]!,floor.points[0]!]}})).toThrow('dupliqués');
    expect(inspectSchemaFloor(DEFAULT_SCHEMA)).toEqual({width:0,depth:0,points:[],issues:[]});
  });
  it('conserve les anciens schémas sans repères inventés ni mutation', () => {
    const old = structuredClone(DEFAULT_SCHEMA);
    const rows = schemaWiringSchedule(old);
    expect(rows).toHaveLength(22);
    expect(rows.every(w => !w.documented)).toBe(true);
    expect(rows[0]?.fromLabel).toBe('Alimentation · L1');
    expect(schemaReport(old).steps).toHaveLength(1);
    expect(old).toEqual(DEFAULT_SCHEMA);
  });
  it('partage un libellé de point sans modifier les connexions', () => {
    const v = {...DEFAULT_SCHEMA, terminalLabels:{'bus:ID0:N':' N aval selon notice ','Q1:in:N':' N entrée Q1 '}};
    const rows = schemaWiringSchedule(v);
    expect(rows.filter(w => w.from === 'bus:ID0:N').map(w => w.fromLabel)).toEqual(['N aval selon notice','N aval selon notice','N aval selon notice']);
    expect(rows.find(w => w.to === 'Q1:in:N')?.documented).toBe(true);
    expect(schemaTopology(v)).toEqual(schemaTopology(DEFAULT_SCHEMA));
  });
  it('conserve les saisies au retrait et à la réorganisation, sans les transférer à un autre groupe', () => {
    const v = {...DEFAULT_SCHEMA, terminalLabels:{'bus:ID0:N':'N groupe 0','charge:Q1:PE':'Terre récepteur'}};
    const removed = {...v,circuits:v.circuits.map(c => c.id==='Q1'?{...c,connected:{...c.connected,pe:false}}:c)};
    expect(schemaWiringSchedule(removed).some(w => w.to==='charge:Q1:PE')).toBe(false);
    expect(schemaWiringSchedule({...removed,circuits:v.circuits}).find(w => w.to==='charge:Q1:PE')?.toLabel).toBe('Terre récepteur');
    expect(schemaWiringSchedule({...v,circuits:[...v.circuits].reverse()}).find(w => w.to==='charge:Q1:PE')?.toLabel).toBe('Terre récepteur');
    const moved = {...v,differentials:[...schemaDifferentials(v),{id:'ID1',rating:'63',sensitivity:'30',type:'A',reference:''}],circuits:v.circuits.map(c => ({...c,differentialId:'ID1'}))};
    expect(schemaWiringSchedule(moved).find(w => w.to==='Q1:in:N')?.fromLabel).toBe('Bus aval ID1 · N');
  });
  it('ne documente pas une valeur blanche et borne la taille des repères', () => {
    expect(schemaWiringSchedule({...DEFAULT_SCHEMA,terminalLabels:{'source:L1':' ','Q0:in:L1':'entrée'}})[0]?.documented).toBe(false);
    expect(() => schemaWiringSchedule({...DEFAULT_SCHEMA,terminalLabels:{'source:L1':'x'.repeat(61)}})).toThrow('60 caractères');
    expect(() => schemaWiringSchedule({...DEFAULT_SCHEMA,terminalReference:'x'.repeat(201)})).toThrow('200 caractères');
  });
  it('reprend seulement les liaisons actives dans le rapport documenté', () => {
    const v = {...DEFAULT_SCHEMA,terminalLabels:{'charge:Q1:PE':'Terre utilisateur'},terminalReference:'Notice utilisateur'};
    expect(schemaReport(v).steps.find(s => s.title==='Liaison PE|bus:PE|charge:Q1:PE')).toMatchObject({formula:'Bus PE commun → Terre utilisateur',detail:expect.stringContaining('Notice utilisateur')});
    const removed = {...v,terminalLabels:{...v.terminalLabels,'source:L1':'Source atelier'},circuits:v.circuits.map(c => c.id==='Q1'?{...c,connected:{...c.connected,pe:false}}:c)};
    expect(schemaReport(removed).steps.filter(s => s.title.startsWith('Liaison '))).toHaveLength(21);
    expect(schemaReport(removed).steps.some(s => s.title==='Liaison PE|bus:PE|charge:Q1:PE')).toBe(false);
  });
  it('conserve les identifiants logiques après réorganisation et retrait du PE', () => {
    const original = schemaTopology(DEFAULT_SCHEMA).wires.map(schemaConnectionId);
    const reordered = schemaTopology({...DEFAULT_SCHEMA,circuits:[...DEFAULT_SCHEMA.circuits].reverse()}).wires.map(schemaConnectionId);
    expect([...reordered].sort()).toEqual([...original].sort());
    const changed = schemaTopology({...DEFAULT_SCHEMA,circuits:DEFAULT_SCHEMA.circuits.map(c=>c.id==='Q1'?{...c,connected:{...c.connected,pe:false}}:c)}).wires.map(schemaConnectionId);
    expect(changed).toEqual(original.filter(id=>id!=='PE|bus:PE|charge:Q1:PE'));
    expect(new Set(original).size).toBe(original.length);
  });
  it('change seulement les liaisons amont du départ réaffecté à un autre groupe', () => {
    const groups = [...schemaDifferentials(DEFAULT_SCHEMA),{id:'ID1',rating:'63',sensitivity:'30',type:'A',reference:''}];
    const values = {...DEFAULT_SCHEMA,differentials:groups};
    const before = schemaTopology(values).wires.map(schemaConnectionId);
    const after = schemaTopology({...values,circuits:values.circuits.map(c=>c.id==='Q1'?{...c,differentialId:'ID1'}:c)}).wires.map(schemaConnectionId);
    expect(after.filter(id=>!before.includes(id))).toEqual(['L1|bus:ID1:L1|Q1:in:L1','N|bus:ID1:N|Q1:in:N']);
    expect(before.filter(id=>!after.includes(id))).toEqual(['L1|bus:ID0:L1|Q1:in:L1','N|bus:ID0:N|Q1:in:N']);
    expect(after).toContain('PE|bus:PE|charge:Q1:PE');
  });
  it('désigne des points logiques distincts sans inventer des bornes constructeur', () => {
    expect(schemaEndpointLabel('ID1:in:N')).toBe('ID1 · entrée logique · N');
    expect(schemaEndpointLabel('Q1:out:L3')).toBe('Q1 · sortie logique · L3');
    expect(schemaEndpointLabel('bus:ID1:N')).toBe('Bus aval ID1 · N');
    expect(schemaEndpointLabel('bus:PE')).toBe('Bus PE commun');
    expect(schemaEndpointLabel('charge:Q1:PE')).toBe('Récepteur Q1 · PE');
  });
  it("sépare le neutre et la terre et ne fait jamais passer PE dans les protections", () => {
    const { wires, issues } = schemaTopology(DEFAULT_SCHEMA);
    expect(issues).toEqual([]);
    expect(wires.filter(w => w.conductor === 'PE')).toHaveLength(4);
    expect(wires.filter(w => w.conductor === 'PE').every(w => !w.from.startsWith('Q') && !w.to.startsWith('Q') && !w.to.startsWith('ID'))).toBe(true);
    expect(wires.every(w => w.from.endsWith(`:${w.conductor}`) && w.to.endsWith(`:${w.conductor}`))).toBe(true);
  });
  it("retire réellement un raccordement décoché et signale le PE manquant lorsqu’il est requis", () => {
    const first = DEFAULT_SCHEMA.circuits[0]!;
    const result = schemaTopology({ ...DEFAULT_SCHEMA, circuits: [{ ...first, connected: { phase: false, neutral: true, pe: false } }] });
    expect(result.wires.some(w => w.to === 'Q1:in:L1')).toBe(false);
    expect(result.wires.some(w => w.to === 'charge:Q1:PE')).toBe(false);
    expect(result.wires.some(w => w.to === 'charge:Q1:N')).toBe(true);
    expect(result.issues).toHaveLength(2);
    expect(schemaTopology({ ...DEFAULT_SCHEMA, circuits: [{ ...first, peRequired: false, connected: { phase: true, neutral: true, pe: false } }] }).issues).toEqual([]);
  });
  it("raccorde un départ triphasé à la phase choisie, sans garder l’ancienne liaison", () => {
    const first = DEFAULT_SCHEMA.circuits[0]!;
    const v = { ...DEFAULT_SCHEMA, system: 'tri' as const, circuits: [{ ...first, phase: 'L3' as const }] };
    const { wires } = schemaTopology(v);
    expect(wires).toContainEqual({ from: 'bus:ID0:L3', to: 'Q1:in:L3', conductor: 'L3' });
    expect(wires.some(w => w.to === 'Q1:in:L1')).toBe(false);
    expect(() => schemaTopology({ ...v, system: 'mono' })).toThrow('phase indisponible');
  });
  it("préserve les repères au réordonnancement et refuse leur duplication", () => {
    const reversed = { ...DEFAULT_SCHEMA, circuits: [...DEFAULT_SCHEMA.circuits].reverse() };
    expect(schemaTopology(reversed).wires).toHaveLength(schemaTopology(DEFAULT_SCHEMA).wires.length);
    expect(() => schemaTopology({ ...DEFAULT_SCHEMA, circuits: [DEFAULT_SCHEMA.circuits[0]!, DEFAULT_SCHEMA.circuits[0]!] })).toThrow('dupliqués');
  });
});

describe('départs triphasés des schémas', () => {
  const c = { ...DEFAULT_SCHEMA.circuits[0]!, supply: 'tri' as const, neutralRequired: false, connected: { phase: true, neutral: false, pe: true } };
  const v = { ...DEFAULT_SCHEMA, system: 'tri' as const, circuits: [c] };
  it('raccorde L1 L2 L3 et PE sans créer de neutre pour un départ 3P', () => {
    const t = schemaTopology(v); expect(t.issues).toEqual([]);
    for (const phase of ['L1','L2','L3'] as const) {
      expect(t.wires).toContainEqual({ from: `bus:ID0:${phase}`, to: `Q1:in:${phase}`, conductor: phase });
      expect(t.wires).toContainEqual({ from: `Q1:out:${phase}`, to: `charge:Q1:${phase}`, conductor: phase });
    }
    expect(t.wires.some(w => w.to === 'Q1:in:N' || w.to === 'charge:Q1:N')).toBe(false);
    expect(t.wires).toContainEqual({ from: 'bus:PE', to: 'charge:Q1:PE', conductor: 'PE' });
    expect(schemaCircuitPoles(c)).toBe('3P'); expect(schemaCircuitPhases(c)).toEqual(['L1','L2','L3']);
  });
  it('raccorde le neutre choisi au même différentiel sans confondre N et PE', () => {
    const withN = { ...c, neutralRequired: true, connected: { ...c.connected, neutral: true }, differentialId: 'ID1' };
    const d = { ...v, differentials: [{ id: 'ID0', rating: '63', sensitivity: '30', type: 'A', reference: '' }, { id: 'ID1', rating: '63', sensitivity: '30', type: 'A', reference: '' }], circuits: [withN] };
    const t = schemaTopology(d);
    expect(t.wires).toContainEqual({ from: 'bus:ID1:N', to: 'Q1:in:N', conductor: 'N' });
    expect(t.wires.filter(w => w.to.startsWith('Q1:in:')).every(w => w.from.startsWith('bus:ID1:'))).toBe(true);
    expect(t.wires.filter(w => w.conductor === 'PE').every(w => !w.from.startsWith('ID') && !w.to.startsWith('Q'))).toBe(true);
    expect(schemaCircuitPoles(withN)).toBe('3P+N');
    expect(schemaReport(d).table?.rows[0]?.[2]).toBe('L1 + L2 + L3 + N');
  });
  it('retire les trois liaisons de phase ensemble et signale chaque phase', () => {
    const t = schemaTopology({ ...v, circuits: [{ ...c, connected: { ...c.connected, phase: false } }] });
    expect(t.wires.filter(w => w.to.startsWith('Q1:in:'))).toHaveLength(0);
    expect(t.issues).toHaveLength(3); expect(t.issues.join(' ')).toContain('phase L3');
  });
  it('refuse un départ tri sur arrivée mono et un neutre connecté déclaré absent', () => {
    expect(() => schemaTopology({ ...v, system: 'mono' })).toThrow('départ triphasé incompatible');
    expect(() => schemaTopology({ ...v, circuits: [{ ...c, connected: { ...c.connected, neutral: true } }] })).toThrow('neutre raccordé');
    expect(() => schemaTopology({ ...v, circuits: [{ ...c, supply: 'mono' }] })).toThrow('phase-neutre');
  });
  it('préserve un ancien départ mono sur réseau tri sans ajouter L2 ni L3', () => {
    const old = { ...DEFAULT_SCHEMA, system: 'tri' as const, circuits: [{ ...DEFAULT_SCHEMA.circuits[0]!, phase: 'L3' as const }] }; const before = structuredClone(old);
    expect(schemaCircuitPoles(old.circuits[0]!)).toBe('1P+N');
    expect(schemaTopology(old).wires.filter(w => w.to.startsWith('Q1:in:')).map(w => w.conductor)).toEqual(['L3','N']);
    expect(old).toEqual(before);
  });
});

describe("groupes différentiels", () => {
  const groups = [{ id: 'ID0', rating: '63', sensitivity: '30', type: 'A', reference: 'Notice 0' }, { id: 'ID1', rating: '40', sensitivity: '300', type: 'AC', reference: 'Notice 1' }];
  const values = { ...DEFAULT_SCHEMA, differentials: groups, circuits: DEFAULT_SCHEMA.circuits.map((c, i) => ({ ...c, differentialId: i === 0 ? 'ID0' : 'ID1' })) };
  it("relit les anciens schémas sans changer les entrées sauvegardées", () => {
    const old = structuredClone(DEFAULT_SCHEMA);
    expect(schemaDifferentials(old)).toEqual([{ id: 'ID0', rating: '63', sensitivity: '30', type: 'A', reference: '' }]);
    expect(schemaTopology(old).wires).toContainEqual({ from: 'bus:ID0:N', to: 'Q1:in:N', conductor: 'N' });
    expect(old).toEqual(DEFAULT_SCHEMA);
  });
  it("sépare les neutres aval et alimente chaque groupe depuis Q0", () => {
    const { wires } = schemaTopology(values);
    expect(wires).toContainEqual({ from: 'Q0:out:N', to: 'ID1:in:N', conductor: 'N' });
    expect(wires).toContainEqual({ from: 'bus:ID1:N', to: 'Q2:in:N', conductor: 'N' });
    expect(wires.some(w => w.from === 'bus:ID0:N' && w.to === 'Q2:in:N')).toBe(false);
    expect(wires.filter(w => w.conductor === 'PE').every(w => !`${w.from} ${w.to}`.includes('ID'))).toBe(true);
  });
  it("réaffecte ensemble phase et neutre, sans garder les anciennes liaisons", () => {
    const changed = { ...values, circuits: values.circuits.map(c => ({ ...c, differentialId: 'ID1' })) };
    const { wires } = schemaTopology(changed);
    expect(wires).toContainEqual({ from: 'bus:ID1:L1', to: 'Q1:in:L1', conductor: 'L1' });
    expect(wires).toContainEqual({ from: 'bus:ID1:N', to: 'Q1:in:N', conductor: 'N' });
    expect(wires.some(w => w.from.startsWith('bus:ID0:'))).toBe(false);
  });
  it("refuse la suppression d’un groupe utilisé et conserve au moins un groupe", () => {
    expect(() => removeSchemaDifferential(values, 'ID1')).toThrow('Réaffectez');
    expect(() => removeSchemaDifferential(DEFAULT_SCHEMA, 'ID0')).toThrow('au moins un');
    const changed = { ...values, circuits: values.circuits.map(c => ({ ...c, differentialId: 'ID1' })) };
    expect(schemaTopology(removeSchemaDifferential(changed, 'ID0')).groups).toEqual([groups[1]]);
  });
  it("refuse les groupes absents, dupliqués, trop nombreux et les caractéristiques invalides", () => {
    expect(() => schemaTopology({ ...values, differentials: [groups[0]!] })).toThrow('différentiel absent');
    expect(() => schemaTopology({ ...values, differentials: [groups[0]!, groups[0]!] })).toThrow('dupliqués');
    expect(() => schemaTopology({ ...values, differentials: [] })).toThrow('1 à 6');
    expect(() => schemaTopology({ ...values, differentials: Array.from({ length: 7 }, (_, i) => ({ ...groups[0]!, id: `ID${i}` })) })).toThrow('1 à 6');
    expect(() => schemaTopology({ ...values, differentials: [{ ...groups[0]!, sensitivity: '0' }] })).toThrow('caractéristiques');
  });
  it("inclut les affectations et notices de tous les groupes dans le rapport", () => {
    const report = schemaReport(values);
    expect(report.table?.rows[1]?.[0]).toBe('Q2 / ID1');
    expect(report.hypotheses.join(' ')).toContain('ID1 : 40 A, 300 mA, type AC');
    expect(report.hypotheses.join(' ')).toContain('Notice 1');
  });
});

describe("commande et puissance industrielle", () => {
  it("sépare la commande, les trois phases et le PE sans raccorder leurs retours", () => {
    const { wires, missing } = industrialTopology(DEFAULT_INDUSTRIAL);
    expect(missing).toEqual([]);
    expect(wires.filter(w => ['L1', 'L2', 'L3'].includes(w.conductor))).toHaveLength(12);
    expect(wires.filter(w => w.conductor === 'PE')).toEqual([expect.objectContaining({ from: 'terre:PE', to: 'M1:PE' })]);
    expect(wires.filter(w => w.conductor === 'C' || w.conductor === 'R').every(w => !w.from.startsWith('source:L') && !w.to.startsWith('M1:') && !w.from.includes('PE') && !w.to.includes('PE'))).toBe(true);
    expect(wires.some(w => w.to === 'M1:N')).toBe(false);
  });
  it("place marche et auto-maintien entre les mêmes jonctions mais via des contacts distincts", () => {
    const { wires } = industrialTopology(DEFAULT_INDUSTRIAL);
    expect(wires).toContainEqual(expect.objectContaining({ from: 'jonction:amont', to: 'S1:in' }));
    expect(wires).toContainEqual(expect.objectContaining({ from: 'jonction:amont', to: 'KM1:aux:in' }));
    expect(wires.filter(w => w.to === 'jonction:aval').map(w => w.from).sort()).toEqual(['KM1:aux:out', 'S1:out']);
    expect(wires.some(w => w.from === 'jonction:amont' && w.to === 'jonction:aval')).toBe(false);
  });
  it("retire chaque liaison décochée du graphe et la signale sans toucher aux autres", () => {
    for (const c of INDUSTRIAL_CONNECTIONS) {
      const result = industrialTopology({ ...DEFAULT_INDUSTRIAL, connections: { ...DEFAULT_INDUSTRIAL.connections, [c.key]: false } });
      expect(result.wires.some(w => w.connection === c.key)).toBe(false);
      expect(result.wires).toEqual(industrialTopology(DEFAULT_INDUSTRIAL).wires.filter(w => w.connection !== c.key));
      expect(result.missing).toEqual([c]);
    }
  });
  it("calcule le courant avec les valeurs saisies et signale les notices absentes", () => {
    const report = industrialReport(DEFAULT_INDUSTRIAL);
    expect(report.summary.find(s => s.label === 'Courant théorique à pleine charge')?.value).toBe('14,47 A');
    expect(report.checks.find(c => c.label === 'Documentation des appareils')?.detail).toContain('Q1, KM1, F1');
    const updated = industrialReport({ ...DEFAULT_INDUSTRIAL, power: 15, protection: 'Q1 notice', contactor: 'KM1 notice', thermal: 'F1 notice', reference: 'Étude utilisateur' });
    expect(updated.summary.find(s => s.label === 'Courant théorique à pleine charge')?.value).toBe('28,94 A');
    expect(updated.references).toEqual(['Étude utilisateur']);
    expect(updated.checks.find(c => c.label === 'Documentation des appareils')?.status).toBe('warn');
  });
  it("refuse les tensions, rendement et facteur de puissance invalides", () => {
    expect(() => industrialReport({ ...DEFAULT_INDUSTRIAL, voltage: 0 })).toThrow('Tension');
    expect(() => industrialReport({ ...DEFAULT_INDUSTRIAL, commandVoltage: NaN })).toThrow('commande');
    expect(() => industrialReport({ ...DEFAULT_INDUSTRIAL, eta: 101 })).toThrow('Rendement');
    expect(() => industrialReport({ ...DEFAULT_INDUSTRIAL, cosphi: 0 })).toThrow('Facteur');
  });
  it("associe le nouveau schéma aux documents de l’étape 6 et à la réouverture", () => {
    expect(calcMeta('schema-industriel')?.path).toBe('/schemas-industriels');
    expect(stepEvidence(5, [{ id: 'industrial1', kind: 'schema-industriel', updated_at: '2027-01-02' }])).toBe('industrial1:2027-01-02');
  });
});

describe("repérage industriel borne à borne", () => {
  it("conserve les identifiants des fils après retrait et rétablissement des liaisons", () => {
    const original = industrialWiringSchedule(DEFAULT_INDUSTRIAL);
    const changed = industrialWiringSchedule({ ...DEFAULT_INDUSTRIAL, connections: { ...DEFAULT_INDUSTRIAL.connections, powerL1: false } });
    expect(original[0]?.wireRef).toBe('W01');
    expect(changed[0]?.wireRef).toBe('W05');
    expect(changed).toEqual(original.filter(w => w.connection !== 'powerL1'));
    expect(new Set(original.map(w => w.wireRef)).size).toBe(original.length);
  });
  it("utilise les repères saisis sans changer les connexions ni les anciens schémas", () => {
    const original = structuredClone(DEFAULT_INDUSTRIAL);
    const v = { ...original, terminalLabels: { 'source:L1': ' Source atelier L1 ', 'Q1:in:L1': ' Q1 borne selon notice ' } };
    const wire = industrialWiringSchedule(v)[0];
    expect(wire).toMatchObject({ from: 'source:L1', to: 'Q1:in:L1', fromLabel: 'Source atelier L1', toLabel: 'Q1 borne selon notice', documented: true });
    expect(industrialTopology(v).wires).toEqual(industrialTopology(original).wires);
    expect(original).toEqual(DEFAULT_INDUSTRIAL);
  });
  it("signale les bornes non documentées et inclut uniquement les fils actifs dans le rapport", () => {
    const v = { ...DEFAULT_INDUSTRIAL, terminalLabels: { 'source:L1': 'Départ réel' }, connections: { ...DEFAULT_INDUSTRIAL.connections, hold: false } };
    expect(industrialWiringSchedule(v)[0]?.documented).toBe(false);
    const report = industrialReport(v);
    expect(report.steps.find(s => s.title === 'Liaison W01 · L1')?.formula).toBe('Départ réel → Q1:in:L1');
    expect(report.steps.filter(s => s.title.startsWith('Liaison '))).toHaveLength(20);
    expect(report.steps.some(s => s.title.startsWith('Liaison W19'))).toBe(false);
  });
  it("reste utilisable sans fil actif et refuse un repère trop long", () => {
    const connections = Object.fromEntries(INDUSTRIAL_CONNECTIONS.map(c => [c.key, false])) as typeof DEFAULT_INDUSTRIAL.connections;
    expect(industrialWiringSchedule({ ...DEFAULT_INDUSTRIAL, connections })).toEqual([]);
    expect(industrialTopology({ ...DEFAULT_INDUSTRIAL, connections }).terminals).toContain('KM1:A1');
    expect(() => industrialReport({ ...DEFAULT_INDUSTRIAL, terminalLabels: { 'KM1:A1': 'x'.repeat(61) } })).toThrow('60 caractères');
  });
});

describe("devis modifiables", () => {
  const line = { id: 'article1', designation: 'Câble', unit: 'm', quantity: 12.5, unitPrice: 1200 };
  it("additionne les quantités × prix, la main-d’œuvre et les frais", () => {
    expect(quoteTotals({ ...EMPTY_QUOTE, lines: [line], labor: 5000, fees: 1000 })).toMatchObject({ amounts: [15000], material: 15000, total: 21000, complete: true });
  });
  it("actualise le total après modification et suppression d’un article", () => {
    const v = { ...EMPTY_QUOTE, labor: 0, fees: 0, lines: [line, { ...line, id: 'article2', quantity: 2, unitPrice: 300 }] };
    expect(quoteTotals(v).total).toBe(15600);
    expect(quoteTotals({ ...v, lines: [{ ...line, quantity: 3, unitPrice: 500 }] }).total).toBe(1500);
  });
  it("distingue les prix absents des valeurs nulles saisies explicitement", () => {
    const incomplete = quoteTotals({ ...EMPTY_QUOTE, lines: [{ ...line, unitPrice: null }] });
    expect(incomplete.complete).toBe(false);
    expect(incomplete.amounts).toEqual([null]);
    expect(incomplete.missing).toContain('Prix de la ligne 1');
    expect(quoteTotals({ ...EMPTY_QUOTE, lines: [{ ...line, unitPrice: 0 }], labor: 0, fees: 0 }).complete).toBe(true);
  });
  it("arrondit à un franc par ligne et par forfait avant addition", () => {
    expect(quoteTotals({ ...EMPTY_QUOTE, lines: [{ ...line, quantity: 1.5, unitPrice: 3 }], labor: 1.5, fees: 0.4 }).total).toBe(7);
  });
  it("refuse les quantités invalides, les montants négatifs et les identifiants dupliqués", () => {
    expect(() => quoteTotals({ ...EMPTY_QUOTE, lines: [{ ...line, quantity: 0 }] })).toThrow('quantité');
    expect(() => quoteTotals({ ...EMPTY_QUOTE, lines: [{ ...line, unitPrice: -1 }] })).toThrow('montant');
    expect(() => quoteTotals({ ...EMPTY_QUOTE, lines: [line, line] })).toThrow('uniques');
    expect(() => quoteTotals({ ...EMPTY_QUOTE, labor: NaN })).toThrow('montant');
  });
});

describe('générateur traçable', () => {
  const base: GeneratorInput = { ...EMPTY_GENERATOR, surface: 40, levels: 1, voltage: 230, ks: 0.8, earthing: 'TT', rooms: [{ id: 'r', name: 'Bureau', usage: 'Travail', surface: 40 }], equipment: [{ id: 'e', roomId: 'r', name: 'Éclairage prévu', type: 'Éclairage', quantity: 4, power: 0.02, cosphi: 1, ku: 1, supply: 'mono', price: null }] };
  it('reprend les quantités saisies et le bilan existant sans minimum arbitraire', () => {
    const g = generateInstallation(base);
    expect(g.circuits).toHaveLength(1);
    expect(g.circuits[0]).toMatchObject({ id: 'C1', equipmentId: 'e', quantity: 4, installed: 0.08, room: 'Bureau', conductors: 'L + N + PE selon classe du matériel' });
    expect(g.balance?.p).toBeCloseTo(0.064);
    expect(g.balance?.current).toBeCloseTo(64 / 230);
    expect(g.missing).toEqual([]);
  });
  it('ne remplace pas les données manquantes et ne publie pas un bilan partiel', () => {
    const g = generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, power: null }] });
    expect(g.balance).toBeNull();
    expect(g.missing).toContain('Puissance absorbée de Éclairage prévu');
    expect(generatorReport({ ...base, ks: null }).summary.find(x => x.label === 'Puissance installée')?.value).toBe('Non calculée · données manquantes');
    expect(generateInstallation({ ...base, equipment: [] }).balance).toBeNull();
  });
  it('met à jour les besoins et le bilan après modification, sans toucher les entrées', () => {
    const before = structuredClone(base);
    const g = generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, quantity: 8 }] });
    expect(g.balance?.installed).toBeCloseTo(0.16);
    expect(base).toEqual(before);
  });
  it('distingue un prix manquant de zéro et arrondit le sous-total par groupe', () => {
    expect(generateInstallation(base)).toMatchObject({ missingPrices: 1, materialSubtotal: 0 });
    expect(generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, price: 0 }] })).toMatchObject({ missingPrices: 0, materialSubtotal: 0 });
    expect(generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, quantity: 3, price: 2.5 }] }).materialSubtotal).toBe(8);
  });
  it('refuse équipements orphelins, doublons, puissances négatives et triphasé sur monophasé', () => {
    expect(() => generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, roomId: 'absente' }] })).toThrow('pièce absente');
    expect(() => generateInstallation({ ...base, rooms: [...base.rooms, ...base.rooms] })).toThrow('uniques');
    expect(() => generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, power: -1 }] })).toThrow('valeurs');
    expect(() => generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, supply: 'tri' }] })).toThrow('monophasé');
  });
  it('signale les surfaces incohérentes et ne déduit pas de connexion neutre-terre', () => {
    const r = generatorReport({ ...base, surface: 20, earthing: 'TN-C' });
    expect(r.checks.some(c => c.label === 'Surfaces')).toBe(true);
    expect(r.checks.find(c => c.label === 'Neutre et terre')?.detail).toContain('aucune liaison N-PE');
    expect(r.checks.find(c => c.label === 'Câbles, protections et coffret')?.detail).toContain('Aucune section');
    expect(calcMeta('generateur')?.path).toBe('/generateur');
  });
});

describe('pré-dimensionnement des départs du générateur', () => {
  const base: GeneratorInput = { ...EMPTY_GENERATOR, voltage: 230, ks: 0.2, earthing: 'TT', rooms: [{ id: 'r', name: 'Atelier', usage: '', surface: null }], equipment: [{ id: 'e', roomId: 'r', name: 'Charge', type: 'Équipement', quantity: 2, power: 1.15, cosphi: 1, ku: 0.1, supply: 'mono', price: null, cable: { length: 20, material: 'cu', insulation: 'pvc', method: 'B', ambient: 30, grouped: 1, maxDropPct: 3, reference: 'Relevé utilisateur' } }] };
  it('réutilise le module câble à pleine charge sans réduire par ku ou ks', () => {
    const s = generateInstallation(base).circuits[0]!.sizing;
    expect(s.status).toBe('sized');
    if (s.status !== 'sized') throw new Error('Dimensionnement attendu');
    expect(s.current).toBeCloseTo(10);
    expect(s.result).toEqual(sizeCable({ system: 'mono', voltage: 230, current: 10, cosphi: 1, length: 20, material: 'cu', insulation: 'pvc', method: 'B', ambient: 30, grouped: 1, maxDropPct: 3 }));
    expect(s.result.section).toBe(1.5);
    expect(s.result.In).toBe(10);
  });
  it('ne remplit aucune donnée de pose absente et conserve les anciens enregistrements', () => {
    const { cable, ...e } = base.equipment[0]!;
    expect(generateInstallation({ ...base, equipment: [e] }).circuits[0]!.sizing.status).toBe('pending');
    for (const key of ['length', 'material', 'insulation', 'method', 'ambient', 'grouped', 'maxDropPct'] as const) {
      expect(generateInstallation({ ...base, equipment: [{ ...e, cable: { ...cable!, [key]: null } }] }).circuits[0]!.sizing.status).toBe('pending');
    }
    expect(generateInstallation({ ...base, equipment: [{ ...e, cable: { ...cable!, reference: '' } }] }).circuits[0]!.sizing.detail).toContain('référence');
  });
  it('convertit la tension entre phases pour le départ monophasé, sans la convertir pour le triphasé', () => {
    const mono = generateInstallation({ ...base, system: 'tri', voltage: 400 }).circuits[0]!.sizing;
    const tri = generateInstallation({ ...base, system: 'tri', voltage: 400, equipment: [{ ...base.equipment[0]!, supply: 'tri' }] }).circuits[0]!.sizing;
    expect(mono.status).toBe('sized'); expect(tri.status).toBe('sized');
    if (mono.status !== 'sized' || tri.status !== 'sized') throw new Error('Dimensionnement attendu');
    expect(mono.voltage).toBeCloseTo(400 / Math.sqrt(3)); expect(mono.current).toBeCloseTo(2300 / (400 / Math.sqrt(3)));
    expect(tri.voltage).toBe(400); expect(tri.current).toBeCloseTo(2300 / (400 * Math.sqrt(3)));
  });
  it('isole un départ hors domaine et refuse les régimes non couverts', () => {
    const g = generateInstallation({ ...base, equipment: [...base.equipment, { ...base.equipment[0]!, id: 'tooLarge', power: 1000 }] });
    expect(g.circuits[0]!.sizing.status).toBe('sized'); expect(g.circuits[1]!.sizing.status).toBe('blocked');
    for (const earthing of ['IT', 'TN-C', 'À préciser'] as const) expect(generateInstallation({ ...base, earthing }).circuits[0]!.sizing.status).toBe('blocked');
    expect(generateInstallation({ ...base, earthing: 'TN-S' }).circuits[0]!.sizing.status).toBe('sized');
  });
  it('signale température inadmissible et champs hors limites sans masquer une erreur', () => {
    const e = base.equipment[0]!;
    expect(generateInstallation({ ...base, equipment: [{ ...e, cable: { ...e.cable!, ambient: 70 } }] }).circuits[0]!.sizing.status).toBe('blocked');
    for (const patch of [{ grouped: 10 }, { grouped: 1.5 }, { length: 0 }, { maxDropPct: 0 }, { ambient: -11 }]) expect(() => generateInstallation({ ...base, equipment: [{ ...e, cable: { ...e.cable!, ...patch } }] })).toThrow('valeurs');
  });
  it('met à jour les sections après changement de longueur et documente les limites', () => {
    const before = structuredClone(base);
    const short = generateInstallation(base).circuits[0]!.sizing;
    const long = generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, cable: { ...base.equipment[0]!.cable!, length: 100 } }] }).circuits[0]!.sizing;
    if (short.status !== 'sized' || long.status !== 'sized') throw new Error('Dimensionnement attendu');
    expect(long.result.section).toBeGreaterThan(short.result.section);
    expect(base).toEqual(before);
    const report = generatorReport(base);
    expect(report.steps.find(s => s.title === 'Câble C1 · Charge')?.detail).toContain('Relevé utilisateur');
    expect(report.limits.join(' ')).toContain('minima d’usage');
    expect(report.hypotheses.join(' ')).toContain('sans réduction par ku ou ks');
  });
});

describe('schéma prévisionnel du générateur', () => {
  const base: GeneratorInput = { ...EMPTY_GENERATOR, voltage: 230, earthing: 'TT', rooms: [{ id: 'r', name: 'Bureau', usage: '', surface: null }],
    distribution: { general: 40, reference: 'Étude utilisateur', differentials: [{ id: 'ID0', rating: 40, sensitivity: 30, type: 'A', reference: 'Notice déclarée' }, { id: 'ID1', rating: 25, sensitivity: 30, type: 'AC', reference: 'Autre notice' }] },
    equipment: [0,1].map(i => ({ id: `e${i}`, roomId: 'r', name: `Charge ${i}`, type: 'Équipement', quantity: 1, power: 2.3, cosphi: 1, ku: 1, supply: 'mono', price: null, distribution: { differentialId: `ID${i}`, phase: null }, cable: { length: 20, material: 'cu', insulation: 'pvc', method: 'B', ambient: 30, grouped: 1, maxDropPct: 3, reference: 'Relevé utilisateur' } })) };
  it('conserve tous les départs et reprend sections, calibres et groupes déclarés sans valeurs d’exemple', () => {
    const p = generatorSchemaProposal(base);
    expect(p.issues).toEqual([]); expect(p.values?.circuits).toHaveLength(2);
    expect(p.values?.general).toBe('40');
    expect(p.values?.circuits[0]).toMatchObject({ id: 'Q1', rating: '10', section: '1.5', phase: 'L1', differentialId: 'ID0', connected: { phase: true, neutral: true, pe: true } });
    expect(p.values?.differentials?.[1]).toMatchObject({ id: 'ID1', rating: '25', type: 'AC', reference: 'Autre notice' });
  });
  const tri = { ...base, system: 'tri' as const, voltage: 400, equipment: [{ ...base.equipment[0]!, supply: 'tri' as const, distribution: { differentialId: 'ID0', phase: null, neutral: false } }] };
  it('prépare le récepteur triphasé sans le convertir ni exiger une phase unique', () => {
    const p = generatorSchemaProposal(tri); expect(p.issues).toEqual([]);
    expect(p.values?.circuits[0]).toMatchObject({ supply: 'tri', neutralRequired: false, connected: { phase: true, neutral: false, pe: true } });
    expect(schemaTopology(p.values!).wires.filter(w => w.to.startsWith('Q1:in:')).map(w => w.conductor)).toEqual(['L1','L2','L3']);
  });
  it('exige une décision explicite du neutre tri et accepte le neutre déclaré', () => {
    expect(generatorSchemaProposal({ ...tri, equipment: [{ ...tri.equipment[0]!, distribution: { differentialId: 'ID0', phase: null } }] }).values).toBeNull();
    const p = generatorSchemaProposal({ ...tri, equipment: [{ ...tri.equipment[0]!, distribution: { ...tri.equipment[0]!.distribution, neutral: true } }] });
    expect(p.values?.circuits[0]?.neutralRequired).toBe(true);
    expect(schemaTopology(p.values!).wires).toContainEqual({ from: 'bus:ID0:N', to: 'Q1:in:N', conductor: 'N' });
  });
  it('transmet les pôles au devis et exige des largeurs documentées pour le coffret', () => {
    const v = { ...tri, coffret: { enclosure: 'Apparent plastique' as const, rows: 2, perRow: 12, reserve: 20, reference: 'Notice déclarée', devices: [{ key: 'general', modules: 4, reference: 'Q0' }, { key: 'diff:ID0', modules: 4, reference: 'ID0' }, { key: 'diff:ID1', modules: 4, reference: 'ID1' }, { key: 'equipment:e0', modules: 3, reference: 'Q1' }] } };
    expect(generatorCoffretProposal(v).values?.devices.find(d => d.id === 'Q1')?.characteristics).toContain('3P');
    expect(generatorQuoteProposal(v).values?.lines.find(l => l.id.startsWith('protection:'))?.designation).toContain('3P');
    expect(generatorCoffretProposal({ ...v, coffret: { ...v.coffret, devices: v.coffret.devices.filter(d => !d.key.startsWith('equipment:')) } }).values).toBeNull();
  });
  it('garde les neutres aval séparés et le PE hors des appareils de coupure', () => {
    const p = generatorSchemaProposal(base); if (!p.values) throw new Error('Schéma attendu');
    const wires = schemaTopology(p.values).wires;
    expect(wires).toContainEqual({ from: 'bus:ID0:N', to: 'Q1:in:N', conductor: 'N' });
    expect(wires).toContainEqual({ from: 'bus:ID1:N', to: 'Q2:in:N', conductor: 'N' });
    expect(wires.some(w => w.conductor === 'PE' && (w.from.startsWith('ID') || w.to.startsWith('ID') || w.to.startsWith('Q')))).toBe(false);
    expect(wires.some(w => w.conductor === 'N' && w.to.includes('PE'))).toBe(false);
  });
  it('refuse un dessin incomplet sans inventer protections, groupes ou sections', () => {
    const { distribution, ...old } = base;
    expect(generatorSchemaProposal(old).values).toBeNull();
    expect(generatorSchemaProposal({ ...base, distribution: { ...distribution!, general: null } }).issues.join(' ')).toContain('Q0');
    expect(generatorSchemaProposal({ ...base, distribution: { ...distribution!, differentials: [{ ...distribution!.differentials[0]!, type: null, reference: '' }] } }).values).toBeNull();
    expect(generatorSchemaProposal({ ...base, equipment: [{ ...base.equipment[0]!, cable: { ...base.equipment[0]!.cable!, length: null } }] }).issues.join(' ')).toContain('câble non pré-dimensionné');
    expect(generatorSchemaProposal({ ...base, equipment: [{ ...base.equipment[0]!, distribution: { phase: null, differentialId: 'ID9' } }] }).issues.join(' ')).toContain('différentiel existant');
  });
  it('exige la phase des départs mono sur réseau tri sans équilibrage arbitraire', () => {
    expect(generatorSchemaProposal({ ...base, system: 'tri', voltage: 400 }).values).toBeNull();
    const p = generatorSchemaProposal({ ...base, system: 'tri', voltage: 400, equipment: base.equipment.map(e => ({ ...e, distribution: { ...e.distribution!, phase: 'L3' } })) });
    expect(p.values?.circuits.map(c => c.phase)).toEqual(['L3', 'L3']);
    expect(generatorSchemaProposal({ ...base, equipment: [{ ...base.equipment[0]!, distribution: { ...base.equipment[0]!.distribution!, phase: 'L2' } }] }).values).toBeNull();
  });
  it('bloque les récepteurs tri, plus de douze départs et les régimes non couverts sans tronquer', () => {
    expect(generatorSchemaProposal({ ...base, system: 'tri', voltage: 400, equipment: [{ ...base.equipment[0]!, supply: 'tri' }] }).issues.join(' ')).toContain('récepteur triphasé');
    const many = { ...base, equipment: Array.from({ length: 13 }, (_, i) => ({ ...base.equipment[0]!, id: `e${i}` })) };
    expect(generateInstallation(many).circuits).toHaveLength(13); expect(generatorSchemaProposal(many).values).toBeNull();
    expect(generatorSchemaProposal({ ...base, earthing: 'TN-C' }).values).toBeNull();
  });
  it('détecte les groupes dupliqués et les calibres non disponibles dans l’éditeur', () => {
    expect(generatorSchemaProposal({ ...base, distribution: { ...base.distribution!, differentials: [base.distribution!.differentials[0]!, base.distribution!.differentials[0]!] } }).issues.join(' ')).toContain('dupliqué');
    expect(generatorSchemaProposal({ ...base, distribution: { ...base.distribution!, general: 39 } }).values).toBeNull();
    expect(generatorSchemaProposal({ ...base, equipment: [{ ...base.equipment[0]!, power: 30 }] }).issues.join(' ')).toContain('125 A');
  });
  it('transfère une copie indépendante comme nouveau brouillon sans identifiant enregistré', () => {
    const before = structuredClone(base); const p = generatorSchemaProposal(base); if (!p.values) throw new Error('Schéma attendu');
    setPendingSchemaDraft(p.values); p.values.circuits[0]!.name = 'Modifié après transfert';
    const draft = takePendingSchemaDraft(); expect(draft?.circuits[0]?.name).toBe('Charge 0');
    expect(takePendingSchemaDraft()).toBeNull(); expect(base).toEqual(before);
  });
});

describe('coffret proposé par le générateur', () => {
  const base: GeneratorInput = { ...EMPTY_GENERATOR, voltage: 230, earthing: 'TT', rooms: [{ id: 'r', name: 'Bureau', usage: '', surface: null }],
    distribution: { general: 40, reference: 'Étude utilisateur', differentials: [{ id: 'ID0', rating: 40, sensitivity: 30, type: 'A', reference: 'Notice déclarée' }, { id: 'ID1', rating: 25, sensitivity: 30, type: 'AC', reference: 'Autre notice' }] },
    equipment: [0,1].map(i => ({ id: `e${i}`, roomId: 'r', name: `Charge ${i}`, type: 'Équipement', quantity: 1, power: 2.3, cosphi: 1, ku: 1, supply: 'mono', price: null, distribution: { differentialId: `ID${i}`, phase: null }, cable: { length: 20, material: 'cu', insulation: 'pvc', method: 'B', ambient: 30, grouped: 1, maxDropPct: 3, reference: 'Relevé utilisateur' } })),
    coffret: { enclosure: 'Apparent plastique', rows: 2, perRow: 6, reserve: 25, reference: 'Notice coffret', devices: [{ key: 'general', modules: 2, reference: 'Notice Q0' }, { key: 'diff:ID0', modules: 2, reference: 'Largeur ID0' }, { key: 'diff:ID1', modules: 2, reference: 'Largeur ID1' }, { key: 'equipment:e0', modules: 1, reference: 'Largeur départ 0' }, { key: 'equipment:e1', modules: 1, reference: 'Largeur départ 1' }] } };
  const accessory = { id: 'terminal', designation: 'Bornier modulaire déclaré', unit: 'u', quantity: 1, price: 100, reference: 'Notice utilisateur', coffretRef: 'X1' };
  const withAccessory: GeneratorInput = { ...base, budget: { prices: [], extras: [accessory], labor: null, fees: null, observations: '' }, coffret: { ...base.coffret!, devices: [...base.coffret!.devices, { key: 'extra:terminal', modules: 2, reference: 'Largeur bornier' }] } };
  it('implante uniquement les accessoires explicitement déclarés sans double chiffrage', () => {
    const p = generatorCoffretProposal(withAccessory);
    expect(p.values?.devices.find(d => d.id === 'X1')).toMatchObject({ name: 'Bornier modulaire déclaré', modules: 2, row: 2, start: 3, reference: 'Largeur bornier' });
    expect(p.values?.devices.find(d => d.id === 'X1')?.characteristics).toContain('sans connexion générée');
    expect(inspectCoffret(p.values!)).toMatchObject({ free: 2, reserveMet: false });
    const q = generatorQuoteProposal(withAccessory).values!;
    expect(q.lines.filter(l => l.id === 'extra:terminal')).toHaveLength(1);
    expect(q.lines.find(l => l.id === 'extra:terminal')).toMatchObject({ quantity: 1, unitPrice: 100 });
    expect(quoteTotals(q).material).toBe(100);
    expect(q.observations).toContain('X1 implanté au coffret');
    expect(generatorSchemaProposal(withAccessory)).toEqual(generatorSchemaProposal(base));
  });
  it('ne place pas un ancien article complémentaire sans choix explicite', () => {
    const { coffretRef, ...old } = accessory;
    const v = { ...base, budget: { ...withAccessory.budget!, extras: [old] } };
    expect(generatorCoffretProposal(v)).toEqual(generatorCoffretProposal(base));
    expect(generatorQuoteProposal(v).values?.lines.find(l => l.id === 'extra:terminal')).toBeDefined();
  });
  it('exige la largeur et la notice sans attribuer une dimension implicite', () => {
    for (const devices of [base.coffret!.devices, [...base.coffret!.devices, { key: 'extra:terminal', modules: null, reference: '' }]]) {
      const v = { ...withAccessory, coffret: { ...base.coffret!, devices } };
      expect(generatorCoffretProposal(v).values).toBeNull();
      expect(generatorQuoteProposal(v).issues.join(' ')).toContain('X1');
    }
    const v = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [{ ...accessory, reference: '' }] } };
    expect(generatorCoffretProposal(v).issues.join(' ')).toContain('notice de l’accessoire');
  });
  it('refuse quantité multiple, unité incompatible et repère invalide sans modifier le devis', () => {
    for (const patch of [{ quantity: 2 }, { quantity: 1.5 }, { unit: 'm' }, { coffretRef: 'Q0' }, { coffretRef: '' }, { coffretRef: 'X0' }]) {
      const v = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [{ ...accessory, ...patch }] } };
      expect(generatorCoffretProposal(v).values).toBeNull();
      expect(generatorQuoteProposal(v).values?.lines.find(l => l.id === 'extra:terminal')?.quantity).toBe(patch.quantity ?? 1);
    }
  });
  it('refuse les repères et identifiants dupliqués', () => {
    const repeated = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [accessory, { ...accessory, id: 'other' }] } };
    expect(generatorCoffretProposal(repeated).issues.join(' ')).toContain('Repères d’implantation dupliqués');
    const duplicate = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [accessory, { ...accessory, coffretRef: 'X2' }] } };
    expect(generatorCoffretProposal(duplicate).issues.join(' ')).toContain('Identifiants des accessoires dupliqués');
  });
  it('bloque la capacité sans omettre de matériel et signale la réserve insuffisante', () => {
    expect(generatorCoffretProposal(withAccessory).issues.join(' ')).toContain('Réserve demandée');
    const v = { ...withAccessory, coffret: { ...withAccessory.coffret!, devices: withAccessory.coffret!.devices.map(d => d.key === 'extra:terminal' ? { ...d, modules: 5 } : d) } };
    expect(generatorCoffretProposal(v).values).toBeNull();
    expect(generatorCoffretProposal(v).issues.join(' ')).toContain('Capacité insuffisante');
    expect(generatorQuoteProposal(v).values?.lines.find(l => l.id === 'extra:terminal')).toBeDefined();
  });
  it('garde les largeurs et repères liés à l’article après changement d’ordre', () => {
    const other = { ...accessory, id: 'other', designation: 'Autre accessoire', coffretRef: 'X2' };
    const v = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [other, accessory] }, coffret: { ...withAccessory.coffret!, rows: 3, devices: [...withAccessory.coffret!.devices, { key: 'extra:other', modules: 1, reference: 'Largeur autre' }] } };
    expect(generatorCoffretProposal(v).values?.devices.find(d => d.id === 'X1')?.modules).toBe(2);
    expect(generatorCoffretProposal(v).values?.devices.find(d => d.id === 'X2')?.modules).toBe(1);
    const removed = { ...withAccessory, budget: { ...withAccessory.budget!, extras: [] } };
    expect(generatorCoffretProposal(removed).issues.join(' ')).toContain('actualisez');
    expect(generatorCoffretProposal({ ...removed, coffret: base.coffret }).values?.devices.some(d => d.id === 'X1')).toBe(false);
  });
  it('transfère l’accessoire comme copie indépendante sans changer le matériel source', () => {
    const before = structuredClone(withAccessory); const p = generatorCoffretProposal(withAccessory);
    setPendingCoffretDraft(p.values!); p.values!.devices.find(d => d.id === 'X1')!.modules = 9;
    expect(takePendingCoffretDraft()?.devices.find(d => d.id === 'X1')?.modules).toBe(2);
    expect(withAccessory).toEqual(before);
  });
  it('reprend tous les appareils du schéma y compris les différentiels vides et les largeurs saisies', () => {
    const p = generatorCoffretProposal(base); expect(p.issues).toEqual([]); expect(p.values?.devices.map(d => d.id)).toEqual(['Q0','ID0','ID1','Q1','Q2']);
    expect(p.values?.devices.map(d => [d.row, d.start, d.modules])).toEqual([[1,1,2],[1,3,2],[1,5,2],[2,1,1],[2,2,1]]);
    expect(p.values?.devices[3]).toMatchObject({ name: 'Charge 0', reference: 'Largeur départ 0', characteristics: '10 A indicatif · 1.5 mm² · ID0' });
    expect(generatorCoffretTargets(base).map(t => t.key)).toContain('equipment:e0');
  });
  it('ne remplace pas les capacités et largeurs manquantes par des exemples', () => {
    const { coffret, ...old } = base; expect(generatorCoffretProposal(old).values).toBeNull();
    for (const key of ['enclosure','rows','perRow','reserve'] as const) expect(generatorCoffretProposal({ ...base, coffret: { ...coffret!, [key]: null } }).values).toBeNull();
    expect(generatorCoffretProposal({ ...base, coffret: { ...coffret!, reference: '' } }).values).toBeNull();
    expect(generatorCoffretProposal({ ...base, coffret: { ...coffret!, devices: coffret!.devices.filter(d => d.key !== 'equipment:e0') } }).issues.join(' ')).toContain('Q1');
    expect(generatorCoffretProposal({ ...base, coffret: { ...coffret!, devices: coffret!.devices.map(d => d.key === 'general' ? { ...d, modules: null, reference: '' } : d) } }).values).toBeNull();
  });
  it('refuse une capacité insuffisante ou un appareil plus large qu’une rangée sans omettre de matériel', () => {
    expect(generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, rows: 1 } }).values).toBeNull();
    expect(generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, devices: base.coffret!.devices.map(d => d.key === 'general' ? { ...d, modules: 7 } : d) } }).issues.join(' ')).toContain('plus large');
  });
  it('calcule la réserve choisie et signale son insuffisance sans déclarer de conformité', () => {
    const p = generatorCoffretProposal(base); if (!p.values) throw new Error('Coffret attendu');
    expect(inspectCoffret(p.values)).toMatchObject({ free: 4, capacity: 12, requiredFree: 3, reserveMet: true });
    const unmet = generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, reserve: 50 } });
    expect(unmet.values?.devices).toHaveLength(5); expect(unmet.issues.join(' ')).toContain('Réserve demandée non disponible');
    expect(generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, reserve: 0 } }).issues).toEqual([]);
  });
  it('garde les largeurs liées aux équipements après réorganisation et détecte les appareils supprimés', () => {
    const p = generatorCoffretProposal({ ...base, equipment: [...base.equipment].reverse(), coffret: { ...base.coffret!, devices: base.coffret!.devices.map(d => d.key === 'equipment:e0' ? { ...d, modules: 3 } : d) } });
    expect(p.values?.devices.find(d => d.name === 'Charge 0')?.modules).toBe(3); expect(p.values?.devices.find(d => d.name === 'Charge 1')?.modules).toBe(1);
    const changed = { ...base, equipment: [base.equipment[1]!] }; expect(generatorCoffretProposal(changed).issues.join(' ')).toContain('actualisez');
    expect(generatorCoffretProposal({ ...changed, coffret: { ...base.coffret!, devices: base.coffret!.devices.filter(d => d.key !== 'equipment:e0') } }).values?.devices.map(d => d.id)).toEqual(['Q0','ID0','ID1','Q1']);
  });
  it('bloque le coffret si le schéma n’est pas préparé et refuse les largeurs dupliquées', () => {
    expect(generatorCoffretProposal({ ...base, distribution: { ...base.distribution!, general: null } }).issues.join(' ')).toContain('schéma prévisionnel');
    expect(generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, devices: [...base.coffret!.devices, base.coffret!.devices[0]!] } }).issues.join(' ')).toContain('dupliquées');
  });
  it('refuse les dimensions hors domaine et les fractions de module', () => {
    for (const patch of [{ rows: 0 }, { rows: 9 }, { perRow: 37 }, { reserve: -1 }, { reserve: 101 }]) expect(() => generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, ...patch } })).toThrow('valeurs');
    expect(() => generatorCoffretProposal({ ...base, coffret: { ...base.coffret!, devices: [{ ...base.coffret!.devices[0]!, modules: 1.5 }] } })).toThrow('valeurs');
  });
  it('transfère un nouveau brouillon indépendant et ne modifie pas les entrées', () => {
    const before = structuredClone(base); const p = generatorCoffretProposal(base); if (!p.values) throw new Error('Coffret attendu');
    setPendingCoffretDraft(p.values); p.values.devices[0]!.modules = 10;
    const draft = takePendingCoffretDraft(); expect(draft?.devices[0]?.modules).toBe(2); expect(takePendingCoffretDraft()).toBeNull(); expect(base).toEqual(before);
  });
});


describe('quantitatif issu du générateur', () => {
  const base: GeneratorInput = { ...EMPTY_GENERATOR, voltage: 230, earthing: 'TT', rooms: [{ id: 'r', name: 'Bureau', usage: '', surface: null }],
    distribution: { general: 40, reference: 'Étude utilisateur', differentials: [{ id: 'ID0', rating: 40, sensitivity: 30, type: 'A', reference: 'Notice déclarée' }] },
    equipment: [{ id: 'e', roomId: 'r', name: 'Éclairage', type: 'Éclairage', quantity: 4, power: 0.02, cosphi: 1, ku: 1, supply: 'mono', price: 1000.4, distribution: { differentialId: 'ID0', phase: null }, cable: { length: 20, material: 'cu', insulation: 'pvc', method: 'B', ambient: 30, grouped: 1, maxDropPct: 3, reference: 'Relevé' } }],
    coffret: { enclosure: 'Apparent plastique', rows: 1, perRow: 12, reserve: 20, reference: 'Notice coffret', devices: [{ key: 'general', modules: 2, reference: 'Notice Q0' }, { key: 'diff:ID0', modules: 2, reference: 'Notice ID0' }, { key: 'equipment:e', modules: 1, reference: 'Notice Q1' }] } };
  it('reprend quantité, prix saisi, parcours unique, protections et enveloppe sans doublonner les appareils du coffret', () => {
    const p = generatorQuoteProposal(base); const v = p.values; if (!v) throw new Error('Devis attendu');
    expect(v.lines.map(l => l.id)).toEqual(['equipment:e','cable:e','general','diff:ID0','protection:e','enclosure']);
    expect(v.lines[0]).toMatchObject({ quantity: 4, unitPrice: 1000.4 });
    expect(v.lines[1]).toMatchObject({ quantity: 20, unit: 'm', unitPrice: null });
    expect(quoteTotals(v)).toMatchObject({ material: 4002, complete: false });
    expect(v.labor).toBeNull(); expect(v.fees).toBeNull(); expect(v.client).toBe(''); expect(v.date).toBe('');
    expect(v.observations).toContain('sans multiplication');
  });
  it('distingue un prix absent de zéro et n’invente aucun prix de protection', () => {
    for (const price of [null, 0]) {
      const v = generatorQuoteProposal({ ...base, equipment: [{ ...base.equipment[0]!, price }] }).values!;
      expect(v.lines[0]?.unitPrice).toBe(price); expect(v.lines.slice(1).every(l => l.unitPrice === null)).toBe(true);
      expect(quoteTotals(v).missing).toContain('Main-d’œuvre');
      expect(quoteTotals(v).missing.includes('Prix de la ligne 1')).toBe(price === null);
    }
  });
  it('signale les câbles, protections et enveloppe non préparés sans perdre les équipements', () => {
    const p = generatorQuoteProposal({ ...base, distribution: { ...base.distribution!, general: null }, equipment: [{ ...base.equipment[0]!, cable: { ...base.equipment[0]!.cable!, length: null } }] });
    expect(p.values?.lines.map(l => l.id)).toEqual(['equipment:e']);
    expect(p.issues.join(' ')).toContain('câble non repris'); expect(p.issues.join(' ')).toContain('Protections non reprises'); expect(p.issues.join(' ')).toContain('Enveloppe non reprise');
    expect(p.values?.observations).toContain('Protections non reprises');
  });
  it('refuse un devis vide et conserve les 200 lignes d’une grande proposition', () => {
    expect(generatorQuoteProposal({ ...base, equipment: [] }).values).toBeNull();
    const equipment = Array.from({ length: 100 }, (_, i) => ({ ...base.equipment[0]!, id: `e${i}` }));
    const hundred = generatorQuoteProposal({ ...base, equipment }); expect(hundred.values?.lines).toHaveLength(200);
    const over = { ...base, equipment: [{ ...base.equipment[0]!, quantity: 10000, price: 1e9 }] };
    expect(generatorQuoteProposal(over).values?.lines[0]?.quantity).toBe(10000);
  });
  it('garde les clés et prix liés aux équipements après réorganisation', () => {
    const equipment = [base.equipment[0]!, { ...base.equipment[0]!, id: 'other', name: 'Autre', price: 2500 }];
    const reversed = generatorQuoteProposal({ ...base, equipment: [...equipment].reverse() }).values!;
    expect(reversed.lines.find(l => l.id === 'equipment:e')?.unitPrice).toBe(1000.4);
    expect(reversed.lines.find(l => l.id === 'equipment:other')?.unitPrice).toBe(2500);
  });
  it('transfère une copie indépendante une seule fois sans toucher aux données ni au calcul enregistré', () => {
    const before = structuredClone(base); const v = generatorQuoteProposal(base).values!;
    setPendingQuoteDraft(v); v.lines[0]!.quantity = 99;
    expect(takePendingQuoteDraft()?.lines[0]?.quantity).toBe(4); expect(takePendingQuoteDraft()).toBeNull(); expect(base).toEqual(before);
  });
  it('réutilise les totaux du devis quand le chiffrage est renseigné sans revendiquer la complétude technique', () => {
    const v = generatorQuoteProposal(base).values!;
    const complete = { ...v, labor: 1000, fees: 500, lines: v.lines.map(l => ({ ...l, unitPrice: 100 })) };
    expect(quoteTotals(complete)).toMatchObject({ complete: true, material: 2800, total: 4300 });
    expect(complete.observations).toContain('Aucun budget complet ni validation technique automatique');
  });
  const purchase = { designation: 'Câble déclaré 3G1,5', reference: 'Notice utilisateur', count: 2, extraLength: 2.5, price: 100.4 };
  const composition = { phases: 1, total: 3, neutral: true, pe: true, phaseSection: 1.5, neutralSection: 1.5, peSection: 1.5 };
  const composed = { ...base.equipment[0]!, cablePurchase: { ...purchase, composition } };
  it('compte explicitement phases N et PE et conserve la composition au devis', () => {
    const sizing = generateInstallation(base).circuits[0]!.sizing;
    if (sizing.status !== 'sized') throw new Error('Câble attendu');
    expect(generatorCableComposition(composed, sizing.result).status).toBe('declared');
    const quote = generatorQuoteProposal({ ...base, equipment: [composed] }).values!;
    expect(quote.lines.find(l => l.id === 'cable:e')?.designation).toContain('3 conducteurs déclarés');
    expect(quote.observations).toContain('N 1,5 mm² ; PE 1,5 mm²');
    expect(quote.observations).toContain('N non dimensionné');
  });
  it('signale les anciennes compositions et les données partielles sans inventer de conducteurs', () => {
    expect(generatorCableComposition(base.equipment[0]!).status).toBe('pending');
    expect(generatorCableComposition({ ...composed, cablePurchase: { ...purchase, composition: EMPTY_GENERATOR_CABLE_COMPOSITION } }).status).toBe('pending');
    expect(generatorQuoteProposal({ ...base, equipment: [composed] }).values!.lines.find(l => l.id === 'cable:e')?.quantity).toBe(45);
  });
  it('signale le nombre total et les phases incohérents sans supprimer le matériel', () => {
    for (const patch of [{ total: 5 }, { phases: 3 }]) {
      const e = { ...composed, cablePurchase: { ...purchase, composition: { ...composition, ...patch } } };
      expect(generatorCableComposition(e).status).toBe('warn');
      expect(generatorQuoteProposal({ ...base, equipment: [e] }).values?.lines.find(l => l.id === 'cable:e')).toBeDefined();
    }
  });
  it('ne confond pas absence de PE avec dispense et refuse le neutre absent du départ mono', () => {
    const noPe = { ...composed, cablePurchase: { ...purchase, composition: { ...composition, total: 2, pe: false, peSection: null } } };
    expect(generatorCableComposition(noPe).detail).toContain('aucune dispense accordée');
    const noN = { ...composed, cablePurchase: { ...purchase, composition: { ...composition, total: 2, neutral: false, neutralSection: null } } };
    expect(generatorCableComposition(noN)).toMatchObject({ status: 'warn' });
    expect(generatorCableComposition(noN).detail).toContain('Neutre absent');
    expect(generatorCableComposition({ ...composed, cablePurchase: { ...purchase, composition: { ...composition, neutral: false } } }).detail).toContain('Section N renseignée');
  });
  it('accepte une déclaration triphasée sans N sans valider son usage ni produire un schéma mono', () => {
    const e = { ...composed, supply: 'tri' as const, cablePurchase: { ...purchase, composition: { ...composition, phases: 3, total: 4, neutral: false, neutralSection: null } } };
    expect(generatorCableComposition(e).status).toBe('declared');
    expect(generatorSchemaProposal({ ...base, system: 'tri', voltage: 400, equipment: [e] }).values).toBeNull();
  });
  it('signale les sections différentes et ne modifie pas le calcul ni les métrés', () => {
    const e = { ...composed, cablePurchase: { ...purchase, composition: { ...composition, phaseSection: 2.5, peSection: 1 } } };
    const before = generateInstallation(base).circuits[0]!.sizing;
    const after = generateInstallation({ ...base, equipment: [e] }).circuits[0]!.sizing;
    expect(after).toEqual(before);
    if (after.status !== 'sized') throw new Error('Câble attendu');
    const check = generatorCableComposition(e, after.result);
    expect(check.status).toBe('warn'); expect(check.detail).toContain('Section de phase déclarée différente'); expect(check.detail).toContain('Section PE inférieure');
    expect(generatorCableTakeoff(e).status).toBe('documented');
    expect(generatorReport({ ...base, equipment: [e] }).checks.find(c => c.label === 'Composition C1')?.detail).toContain('Section PE inférieure');
  });
  it('valide les bornes de saisie de la composition', () => {
    for (const patch of [{ phases: 0 }, { phases: 4 }, { total: 6 }, { total: 2.5 }, { phaseSection: 0 }, { peSection: 121 }])
      expect(generatorInputSchema.safeParse({ ...base, equipment: [{ ...composed, cablePurchase: { ...purchase, composition: { ...composition, ...patch } } }] }).success).toBe(false);
  });
  it('calcule le métré d’achat sans multiplier par les récepteurs et conserve le prix/m', () => {
    const e = { ...base.equipment[0]!, cablePurchase: purchase };
    expect(generatorCableTakeoff(e)).toMatchObject({ status: 'documented', quantity: 45, unitPrice: 100.4 });
    const v = generatorQuoteProposal({ ...base, equipment: [e] }).values!;
    expect(v.lines.find(l => l.id === 'cable:e')).toMatchObject({ quantity: 45, unitPrice: 100.4 });
    expect(quoteTotals(v).material).toBe(8520);
    expect(v.observations).toContain('Notice utilisateur'); expect(v.observations).toContain('2,50 m');
  });
  it('ne modifie ni la section ni la chute électrique avec du surplus d’achat ou plusieurs câbles achetés', () => {
    const before = generateInstallation(base).circuits[0]!.sizing;
    const after = generateInstallation({ ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: purchase }] }).circuits[0]!.sizing;
    expect(after).toEqual(before); expect(base.equipment[0]?.cable?.length).toBe(20);
    expect(generatorReport({ ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: purchase }] }).steps.find(s => s.title === 'Métré d’achat C1')?.detail).toContain('Stock non posé');
  });
  it('ne transforme pas un métré documenté incomplet en ancien parcours implicite', () => {
    for (const patch of [{ designation: '' }, { reference: '' }, { count: null }, { extraLength: null }]) {
      const e = { ...base.equipment[0]!, cablePurchase: { ...purchase, ...patch } };
      expect(generatorCableTakeoff(e).status).toBe('pending');
      const p = generatorQuoteProposal({ ...base, equipment: [e] });
      expect(p.values?.lines.find(l => l.id === 'cable:e')).toBeUndefined(); expect(p.values?.lines.find(l => l.id === 'equipment:e')).toBeDefined();
      expect(p.issues.join(' ')).toContain('câble non repris');
    }
  });
  it('distingue le surplus nul, le prix nul et les données absentes', () => {
    const e = { ...base.equipment[0]!, cablePurchase: { ...purchase, count: 1, extraLength: 0, price: 0 } };
    expect(generatorCableTakeoff(e)).toMatchObject({ quantity: 20, unitPrice: 0, status: 'documented' });
    expect(generatorCableTakeoff({ ...e, cablePurchase: { ...e.cablePurchase, price: null } })).toMatchObject({ quantity: 20, unitPrice: null });
    expect(generatorCableTakeoff({ ...e, cablePurchase: EMPTY_GENERATOR_CABLE_PURCHASE }).status).toBe('pending');
  });
  it('refuse les quantités et montants hors domaine et signale un métré dépassant un million de mètres', () => {
    for (const patch of [{ count: 0 }, { count: 1.5 }, { count: 101 }, { extraLength: -1 }, { extraLength: 1000001 }, { price: -1 }, { price: 1000000001 }]) {
      expect(generatorInputSchema.safeParse({ ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: { ...purchase, ...patch } }] }).success).toBe(false);
    }
    const p = generatorQuoteProposal({ ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: { ...purchase, count: 100, extraLength: 1000000 } }] });
    expect(p.values?.lines.find(l => l.id === 'cable:e')).toBeUndefined(); expect(p.issues.join(' ')).toContain('1 000 000 m');
  });
  it('préserve les anciens métrés et les données d’achat lors du transfert indépendant', () => {
    expect(generatorCableTakeoff(base.equipment[0]!)).toMatchObject({ quantity: 20, status: 'legacy', unitPrice: null });
    const input = { ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: purchase }] }; const before = structuredClone(input);
    const v = generatorQuoteProposal(input).values!; setPendingQuoteDraft(v); v.lines.find(l => l.id === 'cable:e')!.quantity = 99;
    expect(takePendingQuoteDraft()?.lines.find(l => l.id === 'cable:e')?.quantity).toBe(45); expect(input).toEqual(before);
  });
  it('garde les fractions de mètre jusqu’au chiffrage puis arrondit au franc par ligne', () => {
    const v = generatorQuoteProposal({ ...base, equipment: [{ ...base.equipment[0]!, cable: { ...base.equipment[0]!.cable!, length: 20.125 }, cablePurchase: { ...purchase, count: 3, extraLength: 0.125, price: 12.3 } }] }).values!;
    const line = v.lines.find(l => l.id === 'cable:e')!; expect(line.quantity).toBe(60.75);
    expect(quoteTotals(v).amounts[v.lines.indexOf(line)]).toBe(747);
  });

  const budget: NonNullable<GeneratorInput['budget']> = { prices: [{ key: 'general', price: 1000, reference: 'Fournisseur Q0' }, { key: 'diff:ID0', price: 500, reference: 'Fournisseur ID0' }, { key: 'protection:e', price: 250, reference: 'Fournisseur Q1' }, { key: 'enclosure', price: 2000, reference: 'Fournisseur enveloppe' }], extras: [{ id: 'accessory', designation: 'Accessoire déclaré', unit: 'u', quantity: 2, price: 12.5, reference: 'Notice accessoire' }], labor: 1000.4, fees: 500.6, observations: 'Conditions utilisateur' };
  const budgetBase: GeneratorInput = { ...base, equipment: [{ ...base.equipment[0]!, cablePurchase: purchase }], budget };
  it('additionne prix d’appareils, compléments et forfaits via les totaux existants', () => {
    const v = generatorQuoteProposal(budgetBase).values!;
    expect(v.lines).toHaveLength(7); expect(quoteTotals(v)).toMatchObject({ material: 12295, total: 13796, complete: true });
    expect(v.labor).toBe(1000.4); expect(v.fees).toBe(500.6); expect(v.lines.find(l => l.id === 'extra:accessory')).toMatchObject({ quantity: 2, unitPrice: 12.5 });
    expect(v.observations).toContain('Conditions utilisateur'); expect(v.observations).toContain('Fournisseur Q0'); expect(v.observations).toContain('non ajouté automatiquement');
  });
  it('distingue prix nuls et absents sans accorder un forfait gratuit implicite', () => {
    const zero = { ...budget, prices: budget.prices.map(p => ({ ...p, price: 0 })), labor: 0, fees: 0 };
    expect(quoteTotals(generatorQuoteProposal({ ...budgetBase, budget: zero }).values!).complete).toBe(true);
    const missing = { ...zero, labor: null, prices: zero.prices.map(p => p.key === 'general' ? { ...p, price: null } : p) };
    const t = quoteTotals(generatorQuoteProposal({ ...budgetBase, budget: missing }).values!); expect(t.complete).toBe(false); expect(t.missing).toContain('Main-d’œuvre');
  });
  it('ne réaffecte pas les prix de protections après réorganisation ou retrait d’un équipement', () => {
    const equipment = [budgetBase.equipment[0]!, { ...budgetBase.equipment[0]!, id: 'other', name: 'Autre' }];
    const v = generatorQuoteProposal({ ...budgetBase, equipment: [...equipment].reverse(), budget: { ...budget, prices: [...budget.prices, { key: 'protection:other', price: 900, reference: 'Autre fournisseur' }] } }).values!;
    expect(v.lines.find(l => l.id === 'protection:e')?.unitPrice).toBe(250); expect(v.lines.find(l => l.id === 'protection:other')?.unitPrice).toBe(900);
    const removed = generatorQuoteProposal({ ...budgetBase, equipment: [equipment[1]!] });
    expect(removed.values?.lines.find(l => l.id === 'protection:other')?.unitPrice).toBeNull(); expect(removed.issues.join(' ')).toContain('Prix protection:e non repris');
  });
  it('ne compte pas un prix d’appareil absent et ne permet pas d’écraser les prix dédiés des équipements/câbles', () => {
    const p = generatorQuoteProposal({ ...budgetBase, distribution: { ...budgetBase.distribution!, general: null }, budget: { ...budget, prices: [...budget.prices, { key: 'equipment:e', price: 999999, reference: '' }, { key: 'cable:e', price: 999999, reference: '' }] } });
    expect(p.values?.lines.find(l => l.id === 'equipment:e')?.unitPrice).toBe(1000.4); expect(p.values?.lines.find(l => l.id === 'cable:e')?.unitPrice).toBe(100.4);
    expect(p.issues.join(' ')).toContain('Prix general non repris'); expect(quoteTotals(p.values!).material).toBe(8545);
  });
  it('bloque les doublons de prix ou compléments au lieu de retenir un montant arbitraire', () => {
    expect(generatorQuoteProposal({ ...budgetBase, budget: { ...budget, prices: [...budget.prices, budget.prices[0]!] } }).values).toBeNull();
    expect(generatorQuoteProposal({ ...budgetBase, budget: { ...budget, extras: [...budget.extras, budget.extras[0]!] } }).issues.join(' ')).toContain('dupliqués');
  });
  it('ne tronque pas les articles lorsque le quantitatif dépasse 200 lignes', () => {
    const equipment = Array.from({ length: 100 }, (_, i) => ({ ...base.equipment[0]!, id: `e${i}` }));
    const p = generatorQuoteProposal({ ...base, equipment, budget: { ...budget, extras: Array.from({ length: 100 }, (_, i) => ({ ...budget.extras[0]!, id: `a${i}` })) } });
    expect(p.values).toBeNull(); expect(p.issues.join(' ')).toContain('aucun article n’a été supprimé');
  });
  it('garde un complément sans désignation ou prix comme chiffrage incomplet et valide les limites', () => {
    const v = generatorQuoteProposal({ ...budgetBase, budget: { ...budget, extras: [{ ...budget.extras[0]!, designation: '', price: null }] } }).values!;
    expect(quoteTotals(v).complete).toBe(false);
    for (const patch of [{ labor: -1 }, { fees: 1000000001 }, { extras: [{ ...budget.extras[0]!, quantity: 0 }] }, { prices: [{ ...budget.prices[0]!, price: -1 }] }]) expect(generatorInputSchema.safeParse({ ...budgetBase, budget: { ...budget, ...patch } }).success).toBe(false);
  });
  it('conserve les anciens prix absents et transfère le chiffrage complet sans toucher aux dessins ni entrées', () => {
    const before = structuredClone(budgetBase); const p = generatorQuoteProposal(budgetBase); expect(p.values).not.toBeNull(); setPendingQuoteDraft(p.values!);
    p.values!.labor = 999; expect(takePendingQuoteDraft()?.labor).toBe(1000.4); expect(budgetBase).toEqual(before);
    expect(generatorSchemaProposal(budgetBase).values).toEqual(generatorSchemaProposal(base).values); expect(generatorCoffretProposal(budgetBase).values).toEqual(generatorCoffretProposal(base).values);
    expect(generatorQuoteProposal(base).values?.lines.find(l => l.id === 'general')?.unitPrice).toBeNull();
  });
  it('génère des cibles de prix liées aux appareils déclarés sans indices interchangeables', () => {
    expect(generatorBudgetTargets(base).map(t => t.key)).toEqual(['general', 'diff:ID0', 'protection:e', 'enclosure']);
    expect(generatorBudgetTargets({ ...base, equipment: [{ ...base.equipment[0]!, id: 'other' }] }).some(t => t.key === 'protection:e')).toBe(false);
  });

});

describe('inversion de sens industrielle', () => {
  it('conserve le sens 1 et permute L1/L3 seulement dans le chemin KM2', () => {
    const wires = reversingTopology(DEFAULT_REVERSING).wires;
    for (const phase of ['L1', 'L2', 'L3']) expect(wires.find(w => w.from === `KM1:out:${phase}`)?.to).toBe(`jonction:${phase}`);
    expect(wires.find(w => w.from === 'KM2:out:L1')?.to).toBe('jonction:L3');
    expect(wires.find(w => w.from === 'KM2:out:L2')?.to).toBe('jonction:L2');
    expect(wires.find(w => w.from === 'KM2:out:L3')?.to).toBe('jonction:L1');
    expect(wires.filter(w => w.from.startsWith('F1:out:'))).toHaveLength(3);
  });
  it('met le NF opposé en série avec chaque bobine sans relier la puissance à la commande', () => {
    const wires = reversingTopology(DEFAULT_REVERSING).wires;
    expect(wires.find(w => w.from === 'branche1:aval')?.to).toBe('KM2:NF:in');
    expect(wires.find(w => w.from === 'KM2:NF:out')?.to).toBe('KM1:A1');
    expect(wires.find(w => w.from === 'branche2:aval')?.to).toBe('KM1:NF:in');
    expect(wires.find(w => w.from === 'KM1:NF:out')?.to).toBe('KM2:A1');
    expect(wires.some(w => w.conductor === 'C' && (w.from.includes(':out:L') || w.to.includes(':in:L')))).toBe(false);
  });
  it('sépare PE et retours des deux bobines', () => {
    const wires = reversingTopology(DEFAULT_REVERSING).wires;
    expect(wires.filter(w => w.conductor === 'PE').map(w => [w.from, w.to])).toEqual([['terre:PE', 'M1:PE']]);
    expect(wires.filter(w => w.conductor === 'R').map(w => [w.from, w.to])).toEqual([['KM1:A2', 'commande:retour'], ['KM2:A2', 'commande:retour']]);
    expect(wires.some(w => w.to.endsWith(':N'))).toBe(false);
  });
  it('retire chaque groupe sans renuméroter les autres fils ni modifier le modèle direct', () => {
    const initial = structuredClone(DEFAULT_INDUSTRIAL);
    const all = reversingTopology(DEFAULT_REVERSING).wires;
    for (const c of REVERSING_CONNECTIONS) {
      const changed = reversingTopology({ ...DEFAULT_REVERSING, connections: { ...DEFAULT_REVERSING.connections, [c.key]: false } });
      expect(changed.wires).toEqual(all.filter(w => w.connection !== c.key));
      expect(changed.missing.map(m => m.key)).toEqual([c.key]);
    }
    expect(new Set(all.map(w => w.wireRef)).size).toBe(all.length);
    expect(DEFAULT_INDUSTRIAL).toEqual(initial);
  });
  it('signale le retrait de verrouillage comme défaut sans valider la mécanique', () => {
    const report = reversingReport({ ...DEFAULT_REVERSING, connections: { ...DEFAULT_REVERSING.connections, lock1: false } });
    expect(report.checks.find(c => c.label === 'Verrouillages électriques croisés')?.status).toBe('fail');
    expect(report.checks.find(c => c.label === 'Verrouillage mécanique')?.detail).toContain('non documenté');
    const declared = reversingReport({ ...DEFAULT_REVERSING, mechanicalInterlock: true, interlockReference: 'Notice utilisateur' });
    expect(declared.checks.find(c => c.label === 'Verrouillage mécanique')?.status).toBe('warn');
    expect(declared.checks.find(c => c.label === 'Verrouillage mécanique')?.detail).toContain('ce n’est pas une validation');
    expect(reversingReport({ ...DEFAULT_REVERSING, mechanicalInterlock: true }).checks.find(c => c.label === 'Verrouillage mécanique')?.detail).toContain('non documenté');
  });
  it('conserve le courant théorique et refuse les entrées invalides', () => {
    expect(reversingReport(DEFAULT_REVERSING).summary.find(s => s.label === 'Courant théorique à pleine charge')).toEqual({ label: 'Courant théorique à pleine charge', value: '14,47 A' });
    expect(() => reversingReport({ ...DEFAULT_REVERSING, voltage: 0 })).toThrow('Tension');
    expect(() => reversingReport({ ...DEFAULT_REVERSING, commandType: 'bad' as 'dc' })).toThrow('commande');
    expect(() => reversingReport({ ...DEFAULT_REVERSING, eta: 101 })).toThrow('Rendement');
    expect(reversingReport(DEFAULT_REVERSING).checks.find(c => c.label === 'Changement de sens et sécurité')?.detail).toContain('immobilisation');
  });
  it('nomme les bornes sans changer les connexions et limite les repères', () => {
    const v = { ...DEFAULT_REVERSING, terminalLabels: { 'KM2:NF:out': 'KM2 auxiliaire NF sortie', 'KM1:A1': 'KM1 bobine entrée' } };
    const wire = reversingWiringSchedule(v).find(w => w.from === 'KM2:NF:out');
    expect(wire?.toLabel).toBe('KM1 bobine entrée');
    expect(wire?.documented).toBe(true);
    expect(reversingTopology(v).wires).toEqual(reversingTopology(DEFAULT_REVERSING).wires);
    expect(() => reversingReport({ ...v, terminalLabels: { 'KM2:NF:out': 'x'.repeat(61) } })).toThrow('60 caractères');
  });
  it('conserve les bornes même quand aucun fil n’est déclaré', () => {
    const connections = { ...DEFAULT_REVERSING.connections };
    for (const c of REVERSING_CONNECTIONS) connections[c.key] = false;
    expect(reversingWiringSchedule({ ...DEFAULT_REVERSING, connections })).toEqual([]);
    expect(reversingTopology({ ...DEFAULT_REVERSING, connections }).terminals).toContain('KM2:A1');
    expect(reversingReport({ ...DEFAULT_REVERSING, connections }).summary.find(s => s.label === 'Liaisons retirées')?.value).toBe('16');
  });
  it('identifie le nouveau schéma dans les projets sans remplacer le démarrage direct', () => {
    expect(calcMeta('schema-inversion')?.path).toBe('/schemas-inversion');
    expect(calcMeta('schema-industriel')?.path).toBe('/schemas-industriels');
    expect(stepEvidence(5, [{ id: 'reverse1', kind: 'schema-inversion', updated_at: '2027-01-02' }])).toBe('reverse1:2027-01-02');
  });
});

describe('démarrage étoile-triangle', () => {
  it('représente six bornes moteur et enroulements internes sans les compter comme fils', () => {
    const t = starDeltaTopology(DEFAULT_STAR_DELTA);
    expect(t.wires.filter(w => w.connection === 'motor')).toHaveLength(6);
    expect(t.symbols.filter(s => s.type === 'winding').map(s => s.id)).toEqual(['M1:U1-U2', 'M1:V1-V2', 'M1:W1-W2']);
    for (const start of ['U1', 'V1', 'W1']) expect(t.wires.some(w => w.from === `M1:${start}` && w.to.startsWith('M1:'))).toBe(false);
    expect(t.terminals.filter(p => /^M1:[UVW][12]$/.test(p))).toHaveLength(6);
    expect(t.wires).toHaveLength(50);
  });
  it('réunit U2/V2/W2 via KM2, sans raccorder point étoile, N et PE', () => {
    const wires = starDeltaTopology(DEFAULT_STAR_DELTA).wires;
    expect(wires.filter(w => w.connection === 'star' && w.to === 'etoile:commun').map(w => w.from)).toEqual(['KM2:out:U2', 'KM2:out:V2', 'KM2:out:W2']);
    expect(wires.filter(w => w.conductor === 'PE').map(w => [w.from, w.to])).toEqual([['terre:PE', 'M1:PE']]);
    expect(wires.some(w => w.to.endsWith(':N') || w.from.endsWith(':N'))).toBe(false);
    expect(wires.filter(w => w.conductor === 'R').map(w => w.from)).toEqual(['KM1:A2', 'KT1:A2', 'KM2:A2', 'KM3:A2']);
  });
  it('forme le triangle U1–W2, V1–U2 et W1–V2 via trois pôles distincts', () => {
    const wires = starDeltaTopology(DEFAULT_STAR_DELTA).wires;
    for (const [phase, start, end] of [['L1', 'U1', 'W2'], ['L2', 'V1', 'U2'], ['L3', 'W1', 'V2']]) {
      expect(wires.find(w => w.to === `KM3:in:${phase}`)?.from).toBe(`noeud:${start}`);
      expect(wires.find(w => w.from === `KM3:out:${phase}`)?.to).toBe(`noeud:${end}`);
    }
    expect(wires.filter(w => w.connection === 'delta')).toHaveLength(6);
  });
  it('commande KT1 avec KM1 et croise les auxiliaires NF opposés', () => {
    const wires = starDeltaTopology(DEFAULT_STAR_DELTA).wires;
    expect(wires.find(w => w.to === 'KM1:A1')?.from).toBe('commande:aval');
    expect(wires.find(w => w.to === 'KT1:A1')?.from).toBe('commande:aval');
    expect(wires.find(w => w.from === 'KT1:KM2:out')?.to).toBe('KM3:NF:in');
    expect(wires.find(w => w.from === 'KM3:NF:out')?.to).toBe('KM2:A1');
    expect(wires.find(w => w.from === 'KT1:KM3:out')?.to).toBe('KM2:NF:in');
    expect(wires.find(w => w.from === 'KM2:NF:out')?.to).toBe('KM3:A1');
    expect(wires.some(w => w.conductor === 'C' && (w.from.includes(':out:L') || w.to.includes(':in:L')))).toBe(false);
  });
  it('ne suppose ni compatibilité moteur ni délais et signale les données incompatibles', () => {
    const original = starDeltaReport(DEFAULT_STAR_DELTA);
    expect(original.checks.find(c => c.label === 'Compatibilité moteur déclarée')?.detail).toContain('Aucune compatibilité supposée');
    expect(original.summary.find(s => s.label === 'Durée étoile déclarée')?.value).toBe('À renseigner');
    expect(original.summary.find(s => s.label === 'Temps mort déclaré')?.value).toBe('À renseigner');
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, sixTerminals: 'no' }).checks.find(c => c.label === 'Compatibilité moteur déclarée')?.status).toBe('fail');
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, sixTerminals: 'yes', deltaVoltage: 230 }).checks.find(c => c.label === 'Compatibilité moteur déclarée')?.status).toBe('fail');
    const declared = starDeltaReport({ ...DEFAULT_STAR_DELTA, sixTerminals: 'yes', deltaVoltage: 400, motorReference: 'Plaque utilisateur' });
    expect(declared.checks.find(c => c.label === 'Compatibilité moteur déclarée')?.status).toBe('warn');
    expect(declared.checks.find(c => c.label === 'Compatibilité moteur déclarée')?.detail).toContain('Aucune compatibilité fabricant validée');
  });
  it('requiert temps mort positif et notice, sans proposer de réglage ni simulation', () => {
    for (const [key, message] of [['starTime', 'Durée étoile'], ['deadTime', 'Temps mort'], ['deltaVoltage', 'Tension triangle']] as const) {
      expect(() => starDeltaReport({ ...DEFAULT_STAR_DELTA, [key]: 0 })).toThrow(message);
      expect(() => starDeltaReport({ ...DEFAULT_STAR_DELTA, [key]: NaN })).toThrow(message);
      expect(() => starDeltaReport({ ...DEFAULT_STAR_DELTA, [key]: -1 })).toThrow(message);
    }
    const v = { ...DEFAULT_STAR_DELTA, starTime: 8, deadTime: 0.15 };
    expect(starDeltaReport(v).checks.find(c => c.label === 'Temporisation et transition ouverte')?.detail).toContain('à renseigner');
    const report = starDeltaReport({ ...v, timerReference: 'Notice KT1 utilisateur' });
    expect(report.checks.find(c => c.label === 'Temporisation et transition ouverte')?.detail).toContain('Étoile 8,00 s, puis temps mort 0,15 s déclarés');
    expect(report.checks.find(c => c.label === 'Temporisation et transition ouverte')?.status).toBe('warn');
    expect(report.limits.join(' ')).toContain('Aucun calcul de courant de démarrage');
  });
  it('distingue verrouillages croisés et mécanique non validée', () => {
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, connections: { ...DEFAULT_STAR_DELTA.connections, starLock: false } }).checks.find(c => c.label === 'Verrouillages électriques croisés')?.status).toBe('fail');
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, connections: { ...DEFAULT_STAR_DELTA.connections, deltaLock: false } }).checks.find(c => c.label === 'Verrouillages électriques croisés')?.status).toBe('fail');
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, mechanicalInterlock: true }).checks.find(c => c.label === 'Verrouillage mécanique KM2/KM3')?.detail).toContain('non documenté');
    const report = starDeltaReport({ ...DEFAULT_STAR_DELTA, mechanicalInterlock: true, interlockReference: 'Notice utilisateur' });
    expect(report.checks.find(c => c.label === 'Verrouillage mécanique KM2/KM3')?.status).toBe('warn');
    expect(report.checks.find(c => c.label === 'Verrouillage mécanique KM2/KM3')?.detail).toContain('ce n’est pas une validation');
  });
  it('retire chaque groupe sans renuméroter les fils, préserve les anciens modèles et gère zéro fil', () => {
    const before = structuredClone(DEFAULT_INDUSTRIAL), reverse = structuredClone(DEFAULT_REVERSING);
    const all = starDeltaTopology(DEFAULT_STAR_DELTA).wires;
    for (const c of STAR_DELTA_CONNECTIONS) expect(starDeltaTopology({ ...DEFAULT_STAR_DELTA, connections: { ...DEFAULT_STAR_DELTA.connections, [c.key]: false } }).wires).toEqual(all.filter(w => w.connection !== c.key));
    const connections = { ...DEFAULT_STAR_DELTA.connections };
    for (const c of STAR_DELTA_CONNECTIONS) connections[c.key] = false;
    expect(starDeltaWiringSchedule({ ...DEFAULT_STAR_DELTA, connections })).toEqual([]);
    expect(starDeltaTopology({ ...DEFAULT_STAR_DELTA, connections }).terminals).toContain('M1:W2');
    expect(starDeltaReport({ ...DEFAULT_STAR_DELTA, connections }).summary.find(s => s.label === 'Liaisons retirées')?.value).toBe('17');
    expect(DEFAULT_INDUSTRIAL).toEqual(before); expect(DEFAULT_REVERSING).toEqual(reverse);
  });
  it('noms de bornes sans effet électrique, jonctions uniquement aux extrémités partagées', () => {
    const v = { ...DEFAULT_STAR_DELTA, terminalLabels: { 'M1:U2': 'Moteur borne U2', 'noeud:U2': 'Jonction utilisateur' } };
    expect(starDeltaWiringSchedule(v).find(w => w.from === 'M1:U2')?.documented).toBe(true);
    expect(starDeltaTopology(v).wires).toEqual(starDeltaTopology(DEFAULT_STAR_DELTA).wires);
    expect(() => starDeltaReport({ ...v, terminalLabels: { 'M1:U2': 'x'.repeat(61) } })).toThrow('60 caractères');
    const t = starDeltaTopology(v), positions = new Map<string, string>();
    for (const w of t.wires) for (const [terminal, point] of [[w.from, w.points.split(' ')[0]!], [w.to, w.points.split(' ').at(-1)!]]) {
      if (positions.has(terminal!)) expect(point).toBe(positions.get(terminal!));
      positions.set(terminal!, point!);
    }
    expect(t.junctions.some(j => j.id === 'noeud:U2')).toBe(true);
    expect(t.junctions.some(j => j.id === 'M1:U2')).toBe(false);
  });
  it('conserve le courant moteur existant et associe le rapport aux projets sans remplacer les anciens', () => {
    expect(starDeltaReport(DEFAULT_STAR_DELTA).summary.find(s => s.label === 'Courant théorique à pleine charge')?.value).toBe('14,47 A');
    expect(() => starDeltaReport({ ...DEFAULT_STAR_DELTA, voltage: 0 })).toThrow('Tension');
    expect(calcMeta('schema-etoile-triangle')?.path).toBe('/schemas-etoile-triangle');
    expect(calcMeta('schema-inversion')?.path).toBe('/schemas-inversion');
    expect(stepEvidence(5, [{ id: 'yd1', kind: 'schema-etoile-triangle', updated_at: '2027-01-02' }])).toBe('yd1:2027-01-02');
    expect(starDeltaReport(DEFAULT_STAR_DELTA).steps.find(s => s.title === 'Puissance et six bornes')?.detail).toContain('F1 est en ligne');
  });
});

describe('variateur triphasé pédagogique', () => {
  it('sépare entrée et sortie sans liaison interne artificielle', () => {
    const t = driveTopology(DEFAULT_DRIVE);
    expect(t.wires).toHaveLength(11);
    for (const [phase, output] of [['L1', 'U'], ['L2', 'V'], ['L3', 'W']]) {
      expect(t.wires.find(w => w.to === `VFD1:in:${phase}`)?.from).toBe(`Q1:out:${phase}`);
      expect(t.wires.find(w => w.from === `VFD1:out:${output}`)?.to).toBe(`M1:${output}`);
    }
    expect(t.wires.some(w => w.from.startsWith('VFD1:in:') || w.to.startsWith('VFD1:out:'))).toBe(false);
    expect(t.wires.some(w => w.to.endsWith(':N') || w.from.endsWith(':N'))).toBe(false);
  });
  it('raccorde les deux PE indépendamment sans appareil de coupure', () => {
    expect(driveTopology(DEFAULT_DRIVE).wires.filter(w => w.conductor === 'PE').map(w => [w.from, w.to])).toEqual([['terre:PE', 'VFD1:PE'], ['terre:PE', 'M1:PE']]);
    const t = driveTopology({ ...DEFAULT_DRIVE, connections: { ...DEFAULT_DRIVE.connections, drivePE: false } });
    expect(t.wires.filter(w => w.conductor === 'PE').map(w => w.to)).toEqual(['M1:PE']);
    expect(t.missing.map(c => c.key)).toEqual(['drivePE']);
  });
  it('retire chaque groupe sans renuméroter ni modifier les anciens modèles', () => {
    const original = structuredClone(DEFAULT_INDUSTRIAL), all = driveTopology(DEFAULT_DRIVE).wires;
    for (const c of DRIVE_CONNECTIONS) expect(driveTopology({ ...DEFAULT_DRIVE, connections: { ...DEFAULT_DRIVE.connections, [c.key]: false } }).wires).toEqual(all.filter(w => w.connection !== c.key));
    expect(DEFAULT_INDUSTRIAL).toEqual(original);
    expect(driveWiringSchedule({ ...DEFAULT_DRIVE, connections: { input: false, output: false, drivePE: false, motorPE: false } })).toEqual([]);
    expect(driveTopology({ ...DEFAULT_DRIVE, connections: { input: false, output: false, drivePE: false, motorPE: false } }).terminals).toContain('VFD1:out:U');
  });
  it('ne suppose aucun courant assigné ni compatibilité et signale les incompatibilités', () => {
    expect(DEFAULT_DRIVE.outputCurrent).toBe(null); expect(DEFAULT_DRIVE.inputVoltage).toBe(null);
    expect(driveReport(DEFAULT_DRIVE).checks.find(c => c.label === 'Compatibilité déclarée')?.detail).toContain('Renseigner');
    for (const v of [{ ...DEFAULT_DRIVE, compatibility: 'no' as const }, { ...DEFAULT_DRIVE, inputVoltage: 230 }, { ...DEFAULT_DRIVE, outputCurrent: 10, plateCurrent: 15 }]) expect(driveReport(v).checks.find(c => c.label === 'Compatibilité déclarée')?.status).toBe('fail');
    const declared = { ...DEFAULT_DRIVE, compatibility: 'yes' as const, inputVoltage: 400, outputVoltage: 400, outputCurrent: 16, plateCurrent: 15, driveReference: 'Notice variateur', motorReference: 'Plaque moteur' };
    expect(driveReport(declared).checks.find(c => c.label === 'Compatibilité déclarée')?.status).toBe('warn');
    expect(driveReport(declared).checks.find(c => c.label === 'Compatibilité déclarée')?.detail).toContain('Aucune compatibilité fabricant validée');
    expect(driveReport({ ...declared, outputCurrent: 15 }).checks.find(c => c.label === 'Compatibilité déclarée')?.status).toBe('warn');
  });
  it('refuse les valeurs assignées invalides et distingue courant moteur et entrée variateur', () => {
    for (const key of ['inputVoltage', 'outputVoltage', 'outputCurrent', 'plateCurrent'] as const) for (const value of [0, -1, NaN]) expect(() => driveReport({ ...DEFAULT_DRIVE, [key]: value })).toThrow();
    expect(driveReport(DEFAULT_DRIVE).summary.find(s => s.label === 'Courant théorique à pleine charge')?.value).toBe('14,47 A');
    expect(driveReport(DEFAULT_DRIVE).steps[0]?.detail).toContain('ni le courant d’entrée du variateur');
    expect(() => driveReport({ ...DEFAULT_DRIVE, voltage: 0 })).toThrow('Tension');
  });
  it('ne dessine pas de bornes de commande externe et n’accorde aucune sécurité STO', () => {
    const v = { ...DEFAULT_DRIVE, commandMode: 'remote' as const };
    expect(driveReport(v).checks.find(c => c.label === 'Commande et sécurité')?.detail).toContain('non dessinée');
    expect(driveTopology(v).wires).toEqual(driveTopology(DEFAULT_DRIVE).wires);
    expect(driveReport({ ...DEFAULT_DRIVE, commandMode: 'local', commandReference: 'Notice clavier' }).checks.find(c => c.label === 'Commande et sécurité')?.detail).toContain('Aucun circuit de sécurité validé');
    expect(driveReport(DEFAULT_DRIVE).limits.join(' ')).toContain('sécurité STO');
    expect(driveReport(DEFAULT_DRIVE).checks.find(c => c.label === 'Protection et CEM')?.detail).toContain('Le blindage ne remplace pas le PE');
  });
  it('conserve les noms de bornes sans effet sur les connexions et limite les repères', () => {
    const v = { ...DEFAULT_DRIVE, terminalLabels: { 'VFD1:out:U': 'Variateur sortie U', 'M1:U': 'Moteur borne U' } };
    expect(driveWiringSchedule(v).find(w => w.from === 'VFD1:out:U')?.documented).toBe(true);
    expect(driveTopology(v).wires).toEqual(driveTopology(DEFAULT_DRIVE).wires);
    expect(() => driveReport({ ...v, terminalLabels: { 'VFD1:out:U': 'x'.repeat(61) } })).toThrow('60 caractères');
    expect(() => driveReport({ ...v, compatibility: 'bad' as 'yes' })).toThrow('Déclaration');
  });
  it('associe le rapport aux projets sans remplacer les autres schémas', () => {
    expect(calcMeta('schema-variateur')?.path).toBe('/schemas-variateur');
    expect(calcMeta('schema-etoile-triangle')?.path).toBe('/schemas-etoile-triangle');
    expect(stepEvidence(5, [{ id: 'drive1', kind: 'schema-variateur', updated_at: '2027-01-02' }])).toBe('drive1:2027-01-02');
  });
});

describe('édition libre des schémas',()=>{
  const devices:FreeDevice[]=[{id:'C1',kind:'Alimentation',label:'Source fictive',x:80,y:100,characteristics:'',reference:'Notice fictive',terminals:[{id:'T1',label:'L',conductor:'L1'},{id:'T2',label:'N',conductor:'N'}]},{id:'C2',kind:'Récepteur',label:'Charge fictive',x:500,y:100,characteristics:'',reference:'Notice fictive',terminals:[{id:'T1',label:'L',conductor:'L1'},{id:'T2',label:'N',conductor:'N'}]}];
  const base:FreeSchemaValues={name:'Exemple',reference:'Plan fictif',devices,wires:[]};
  const wire:FreeWire={id:'W1',from:'C1:T1',to:'C2:T1',conductor:'L1',label:'Phase',section:'2.5',length:'',reference:'Plan fictif',bends:[]};
  it('ne crée aucune liaison interne ni jonction aux croisements',()=>{expect(inspectFreeSchema(base).terminals).toHaveLength(4);expect(base.wires).toEqual([]);const v=addFreeWire(addFreeWire(base,wire),{...wire,id:'W2',from:'C1:T2',to:'C2:T2',conductor:'N',bends:[{x:300,y:300}]});expect(v.wires).toHaveLength(2);expect(freeSchemaReport(v).summary[1]?.value).toBe('2');expect(freeSchemaReport(v).hypotheses.join(' ')).toContain('croisements');});
  it('refuse les rôles incompatibles et ne confond jamais N et PE',()=>{for(const conductor of ['N','PE','commande','L2'] as const)expect(()=>addFreeWire(base,{...wire,conductor})).toThrow('rôles incompatibles');expect(()=>addFreeWire(base,{...wire,from:'C1:T2',conductor:'PE'})).toThrow('rôles incompatibles');});
  it('refuse borne absente, auto-liaison et doublon inversé',()=>{expect(()=>addFreeWire(base,{...wire,to:'C9:T1'})).toThrow('borne absente');expect(()=>addFreeWire(base,{...wire,to:wire.from})).toThrow('distinctes');expect(()=>addFreeWire(addFreeWire(base,wire),{...wire,id:'W2',from:wire.to,to:wire.from})).toThrow('dupliquée');});
  it('supprime uniquement les fils incidents sans renuméroter les autres',()=>{const v=addFreeWire(addFreeWire(base,wire),{...wire,id:'W2',from:'C1:T2',to:'C2:T2',conductor:'N'});const removed=removeFreeTerminal(v,'C1','T1');expect(removed.wires.map(w=>w.id)).toEqual(['W2']);expect(removed.devices[0]?.terminals.map(t=>t.id)).toEqual(['T2']);expect(removeFreeDevice(v,'C1').wires).toEqual([]);expect(removeFreeDevice(v,'C1').devices[0]?.id).toBe('C2');expect(v.devices).toHaveLength(2);});
  it('déplace les blocs et coudes sans modifier la topologie et sans longueur déduite',()=>{const v=addFreeWire(base,wire);const moved={...v,devices:v.devices.map(d=>({...d,x:d.x+20})),wires:v.wires.map(w=>({...w,bends:[{x:300,y:500}]}))};expect(freeTerminals(moved)[0]?.x).toBe(freeTerminals(v)[0]!.x+20);expect(moved.wires.map(w=>[w.from,w.to])).toEqual(v.wires.map(w=>[w.from,w.to]));expect(freeSchemaReport(moved).steps.at(-1)?.detail).toContain('longueur déclarée : non renseignée');});
  it('contrôle les coordonnées, textes, identifiants et sections sans valeurs implicites',()=>{expect(()=>inspectFreeSchema({...base,devices:[{...devices[0]!,x:NaN}]})).toThrow('position invalide');expect(()=>addFreeWire(base,{...wire,section:'-1'})).toThrow('section positive');expect(()=>inspectFreeSchema({...base,devices:[devices[0]!,devices[0]!]})).toThrow('dupliqués');expect(inspectFreeSchema(EMPTY_FREE_SCHEMA).issues).toContain('Ajoutez des composants et leurs bornes explicites.');});
  it('inclut le schéma libre dans les projets et leurs dépendances',()=>{expect(calcMeta('schema-libre')?.path).toBe('/schemas-libres');expect(stepEvidence(5,[{id:'libre',kind:'schema-libre',updated_at:'2027-01-02'}])).toBe('libre:2027-01-02');});
});

describe('implantation multizones et cheminements',()=>{
  const floor={...EMPTY_SCHEMA_FLOOR,name:'Plan fictif',reference:'Exemple',width:'10',depth:'6',points:[{id:'P1',circuitId:'Q1',label:'Origine fictive',x:'1',y:'1',zoneId:'Z1'},{id:'P2',circuitId:'Q1',label:'Récepteur fictif',x:'4',y:'5'}]};
  const layout:SchemaLayout={zones:[{id:'Z1',name:'Local fictif',reference:'Plan exemple',x:'0',y:'0',width:'5',depth:'6'}],walls:[{id:'M1',label:'Cloison fictive',reference:'Plan exemple',from:{x:'3',y:'0'},to:{x:'3',y:'6'}}],routes:[{id:'R1',circuitId:'Q1',fromPoint:'P1',toPoint:'P2',label:'Parcours fictif',reference:'Plan exemple',via:[]}]};
  const value={...DEFAULT_SCHEMA,floor,layout};
  const inspect=(v:SchemaValues)=>inspectSchemaLayout(v,inspectSchemaFloor(v).points);
  it('conserve les anciens plans sans zones et sans modifier leur topologie',()=>{expect(inspect({...DEFAULT_SCHEMA,floor})).toEqual({zones:[],walls:[],routes:[],issues:['P1 : zone absente ou invalide.']});expect(inspect(DEFAULT_SCHEMA)).toEqual({zones:[],walls:[],routes:[],issues:[]});expect(schemaTopology(value).wires).toEqual(schemaTopology(DEFAULT_SCHEMA).wires);});
  it('calcule uniquement la longueur horizontale entre positions documentées',()=>{expect(planPathLength([{x:1,y:1},{x:4,y:5}])).toBe(5);expect(inspect(value).routes[0]?.length).toBe(5);expect(inspect({...value,layout:{...layout,routes:[{...layout.routes[0]!,via:[{x:'1',y:'5'}]}]}}).routes[0]?.length).toBe(7);expect(schemaReport(value).steps.find(s=>s.title==='Cheminement R1 · Q1')?.detail).toContain('pas une quantité d’achat');});
  it('signale les rencontres de murs y compris contact et superposition',()=>{expect(inspect(value).issues).toContain('R1 : rencontre M1 ; passage, percement ou contournement à étudier.');const v={...value,layout:{...layout,walls:[{...layout.walls[0]!,from:{x:'1',y:'1'},to:{x:'4',y:'5'}}]}};expect(inspect(v).routes[0]?.crossings).toEqual(['M1']);});
  it('signale les zones superposées, absentes et points hors de leur zone',()=>{expect(inspect({...value,layout:{...layout,zones:[layout.zones[0]!,{...layout.zones[0]!,id:'Z2',x:'1'}]}}).issues).toContain('Z1 / Z2 : zones superposées.');expect(inspect({...value,layout:{...layout,zones:[]}}).issues).toContain('P1 : zone absente ou invalide.');expect(inspect({...value,floor:{...floor,points:[{...floor.points[0]!,x:'9'},floor.points[1]!]}}).issues).toContain('P1 : point hors de sa zone Z1.');});
  it('ne conserve pas de longueur pour points absents, mauvais départ ou coordonnées hors plan',()=>{for(const route of [{...layout.routes[0]!,toPoint:'P9'},{...layout.routes[0]!,circuitId:'Q2'},{...layout.routes[0]!,via:[{x:'11',y:'2'}]}])expect(inspect({...value,layout:{...layout,routes:[route]}}).routes).toEqual([]);expect(inspect({...value,floor:{...floor,points:[floor.points[0]!]}}).routes).toEqual([]);});
  it('refuse doublons, trop de données et points non finis',()=>{expect(()=>inspect({...value,layout:{...layout,zones:[layout.zones[0]!,layout.zones[0]!]}})).toThrow('dupliqués');expect(()=>planPathLength([{x:0,y:0},{x:NaN,y:1}])).toThrow('finies');expect(()=>inspect({...value,layout:{...layout,routes:Array.from({length:61},()=>layout.routes[0]!)}})).toThrow('maximum');});
});

describe('Référentiel choisi pour le générateur', () => {
  it('conserve la série 2024 déclarée sans modifier les tables ni valider les prescriptions', async () => {
    const { generatorReport } = await import('@/lib/calc/generator');
    const { EMPTY_GENERATOR, generatorInputSchema } = await import('@/lib/generator-input');
    const input={...EMPTY_GENERATOR,rooms:[{id:'r',name:'Bureau',usage:'Bureau',surface:20}]};
    const report=generatorReport(input);
    expect(report.hypotheses[0]).toContain('Série NF C 15-100 révisée 2024');
    expect(report.hypotheses[0]).toContain('tables existantes inchangées');
    expect(generatorInputSchema.parse({...input,standardReference:'Contrat particulier'}).standardReference).toBe('Contrat particulier');
    const {standardReference: _unused,...legacy}=input;
    expect(generatorReport(legacy).hypotheses[0]).toContain('non renseigné');
  });
});

describe('Précision architecturale', () => {
  it('conserve une longueur de cinq mètres pour un mur de trois par quatre mètres', async () => {
    const { wallLength } = await import('@/lib/architecture/plan');
    expect(wallLength({ id: 'M1', name: '', a: { x: 0, y: 0 }, b: { x: 3, y: 4 }, thickness: 0.2, height: 2.8 })).toBe(5);
  });
});
