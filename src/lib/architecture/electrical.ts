import { z } from 'zod';

export const DEVICE_KINDS = ['light', 'switch', 'two-way', 'socket', 'special-socket', 'junction', 'panel', 'supply', 'other'] as const;
export type DeviceKind = typeof DEVICE_KINDS[number];
export const DEVICE_LIBRARY: { kind: DeviceKind; name: string; mark: string; description: string }[] = [
  { kind: 'light', name: 'Point lumineux', mark: 'L', description: 'Cercle croisé : point lumineux fonctionnel.' },
  { kind: 'switch', name: 'Interrupteur simple', mark: 'S', description: 'Contact ouvert simplifié : commande manuelle.' },
  { kind: 'two-way', name: 'Interrupteur va-et-vient', mark: 'VV', description: 'Contact à deux directions : commande va-et-vient.' },
  { kind: 'socket', name: 'Prise de courant', mark: 'PC', description: 'Deux contacts dans un cercle : prise générique.' },
  { kind: 'special-socket', name: 'Prise spécialisée', mark: 'PS', description: 'Prise avec repère S : usage dédié à préciser.' },
  { kind: 'junction', name: 'Boîte de dérivation', mark: 'BD', description: 'Carré avec jonction : boîte déclarée, sans raccordement interne déduit.' },
  { kind: 'panel', name: 'Tableau électrique', mark: 'TD', description: 'Rectangle compartimenté : tableau générique.' },
  { kind: 'supply', name: 'Point d’alimentation', mark: 'AL', description: 'Triangle : origine d’alimentation déclarée.' },
  { kind: 'other', name: 'Équipement divers', mark: 'EQ', description: 'Rectangle : équipement décrit dans les propriétés.' },
];
export const CIRCUIT_CATEGORIES = ['Éclairage', 'Prises', 'Spécialisé', 'Équipement'] as const;
export const circuitStyle = (category: string) => ({ color: category === 'Éclairage' ? '#176bd1' : category === 'Prises' ? '#088078' : category === 'Spécialisé' ? '#a13369' : '#7b5a19', dash: category === 'Éclairage' ? '' : category === 'Prises' ? '0.16 0.07' : category === 'Spécialisé' ? '0.3 0.1' : '0.05 0.08' });
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/);
const coord = z.number().finite().min(0).max(500);
export const deviceSchema = z.object({ id, kind: z.enum(DEVICE_KINDS), name: z.string().max(80), x: coord, y: coord, elevation: z.number().finite().min(0).max(20), rotation: z.number().finite().min(0).max(359), roomId: id.nullable(), circuitId: id.nullable(), notes: z.string().max(500) });
export const circuitSchema = z.object({ id, name: z.string().trim().min(1).max(80), category: z.enum(CIRCUIT_CATEGORIES), source: z.object({ documentId: z.string().uuid(), circuitId: z.string().min(1).max(40), updatedAt: z.string().datetime({ offset: true }) }).nullable() });
export const connectionSchema = z.object({ id, circuitId: id, from: id, to: id, kind: z.enum(['commande', 'alimentation', 'cheminement']), via: z.array(z.object({ x: coord, y: coord })).max(50), confirmed: z.literal(true) });
export type Device = z.infer<typeof deviceSchema>;
export type PlanCircuit = z.infer<typeof circuitSchema>;
export type Connection = z.infer<typeof connectionSchema>;
export function connectionLength(connection: Connection, devices: Device[]) {
  const from = devices.find(d => d.id === connection.from), to = devices.find(d => d.id === connection.to);
  if (!from || !to) throw new Error('Équipement de liaison absent.');
  const points = [from, ...connection.via, to];
  return points.slice(1).reduce((total, p, i) => { const previous = points[i]; return total + (previous ? Math.hypot(p.x - previous.x, p.y - previous.y) : 0); }, 0);
}