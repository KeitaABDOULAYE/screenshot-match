import { z } from 'zod';

const coordinate = z.number().finite().min(0).max(500);
const pointSchema = z.object({ x: coordinate, y: coordinate });
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/);
const wallSchema = z.object({ id, name: z.string().max(80), a: pointSchema, b: pointSchema, thickness: z.number().min(0.05).max(1), height: z.number().min(0.5).max(20) });
const roomSchema = z.object({ id, name: z.string().max(80), x: coordinate, y: coordinate, width: z.number().min(0.1).max(500), depth: z.number().min(0.1).max(500) });
const openingSchema = z.object({ id, wallId: id, kind: z.enum(['door', 'window']), offset: coordinate, width: z.number().min(0.1).max(20), height: z.number().min(0.1).max(20), sill: z.number().min(0).max(20), hinge: z.enum(['left', 'right']) });

/** Metres are the sole stored unit; the display unit never changes geometry. */
export const planSchema = z.object({
  formatVersion: z.literal(1), width: z.number().min(1).max(500), depth: z.number().min(1).max(500),
  reference: z.string().max(300), unit: z.enum(['m', 'cm']), grid: z.number().min(0.01).max(2), snap: z.boolean(), dimensions: z.boolean(),
  walls: z.array(wallSchema).max(200), rooms: z.array(roomSchema).max(100), openings: z.array(openingSchema).max(200),
}).superRefine((plan, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const ids = [...plan.walls, ...plan.rooms, ...plan.openings].map(e => e.id);
  if (new Set(ids).size !== ids.length) fail('Identifiants dupliqués.');
  const inside = (p: Point) => p.x <= plan.width && p.y <= plan.depth;
  for (const wall of plan.walls) {
    if (!inside(wall.a) || !inside(wall.b)) fail(`${wall.id} : mur hors du plan.`);
    if (wallLength(wall) < 0.1) fail(`${wall.id} : longueur minimale 10 cm.`);
  }
  for (const room of plan.rooms) if (room.x + room.width > plan.width + 1e-8 || room.y + room.depth > plan.depth + 1e-8) fail(`${room.id} : pièce hors du plan.`);
  for (const opening of plan.openings) {
    const wall = plan.walls.find(w => w.id === opening.wallId);
    if (!wall) { fail(`${opening.id} : mur absent.`); continue; }
    if (opening.offset + opening.width > wallLength(wall) + 1e-8) fail(`${opening.id} : ouverture dépassant le mur.`);
    if (opening.sill + opening.height > wall.height + 1e-8) fail(`${opening.id} : ouverture dépassant la hauteur du mur.`);
    if (opening.kind === 'door' && opening.sill !== 0) fail(`${opening.id} : une porte commence au sol.`);
    for (const other of plan.openings) if (other.id > opening.id && other.wallId === opening.wallId && opening.offset < other.offset + other.width - 1e-8 && other.offset < opening.offset + opening.width - 1e-8) fail(`${opening.id} / ${other.id} : ouvertures superposées.`);
  }
});
export type Plan = z.infer<typeof planSchema>;
export type Wall = z.infer<typeof wallSchema>;
export type Room = z.infer<typeof roomSchema>;
export type Opening = z.infer<typeof openingSchema>;
export type Point = z.infer<typeof pointSchema>;
export const EMPTY_PLAN: Plan = { formatVersion: 1, width: 20, depth: 15, reference: '', unit: 'm', grid: 0.1, snap: true, dimensions: true, walls: [], rooms: [], openings: [] };
export const wallLength = (wall: Wall) => Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y);
export function wallPoint(wall: Wall, offset: number): Point {
  const ratio = offset / wallLength(wall);
  return { x: wall.a.x + (wall.b.x - wall.a.x) * ratio, y: wall.a.y + (wall.b.y - wall.a.y) * ratio };
}
export function snapPoint(plan: Plan, p: Point): Point {
  const snap = (n: number, max: number) => Math.min(max, Math.max(0, Number((plan.snap ? Math.round(n / plan.grid) * plan.grid : n).toFixed(4))));
  return { x: snap(p.x, plan.width), y: snap(p.y, plan.depth) };
}
export function removeElement(plan: Plan, elementId: string): Plan {
  return planSchema.parse({ ...plan, walls: plan.walls.filter(w => w.id !== elementId), rooms: plan.rooms.filter(r => r.id !== elementId), openings: plan.openings.filter(o => o.id !== elementId && o.wallId !== elementId) });
}
export function moveElement(plan: Plan, elementId: string, dx: number, dy: number): Plan {
  // Refuse out-of-bounds movement instead of clamping endpoints and distorting a wall.
  return planSchema.parse({ ...plan, walls: plan.walls.map(w => w.id === elementId ? { ...w, a: { x: w.a.x + dx, y: w.a.y + dy }, b: { x: w.b.x + dx, y: w.b.y + dy } } : w), rooms: plan.rooms.map(r => r.id === elementId ? { ...r, x: r.x + dx, y: r.y + dy } : r) });
}
export function nextId(plan: Plan, prefix: string) {
  const ids = new Set([...plan.walls, ...plan.rooms, ...plan.openings].map(e => e.id));
  let n = 1; while (ids.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}
export const measure = (plan: Plan, metres: number) => `${(metres * (plan.unit === 'cm' ? 100 : 1)).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${plan.unit}`;
export interface PlanHistory { past: Plan[]; present: Plan; future: Plan[] }
export function recordPlan(h: PlanHistory, next: Plan): PlanHistory {
  const valid = planSchema.parse(next);
  if (JSON.stringify(valid) === JSON.stringify(h.present)) return h;
  return { past: [...h.past, h.present].slice(-100), present: valid, future: [] };
}
export function undoPlan(h: PlanHistory): PlanHistory {
  const previous = h.past.at(-1);
  return previous ? { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] } : h;
}
export function redoPlan(h: PlanHistory): PlanHistory {
  const next = h.future[0];
  return next ? { past: [...h.past, h.present].slice(-100), present: next, future: h.future.slice(1) } : h;
}