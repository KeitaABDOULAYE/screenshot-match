import { wallLength, type Plan, type Wall } from './plan';

export interface WallSolid { offset: number; width: number; base: number; height: number }
/** Partition a wall around actual apertures, with no second architectural document. */
export function wallSolids(plan: Plan, wall: Wall): WallSolid[] {
  const solids: WallSolid[] = [];
  const openings = plan.openings.filter(o => o.wallId === wall.id).sort((a, b) => a.offset - b.offset);
  let cursor = 0;
  for (const opening of openings) {
    if (opening.offset > cursor) solids.push({ offset: cursor, width: opening.offset - cursor, base: 0, height: wall.height });
    if (opening.sill > 0) solids.push({ offset: opening.offset, width: opening.width, base: 0, height: opening.sill });
    const lintel = wall.height - opening.sill - opening.height;
    if (lintel > 1e-8) solids.push({ offset: opening.offset, width: opening.width, base: opening.sill + opening.height, height: lintel });
    cursor = opening.offset + opening.width;
  }
  const remaining = wallLength(wall) - cursor;
  if (remaining > 1e-8) solids.push({ offset: cursor, width: remaining, base: 0, height: wall.height });
  return solids;
}