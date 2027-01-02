import { describe, expect, it } from 'vitest';
import { generatorForAccess } from '@/lib/generator.server';
import { EMPTY_GENERATOR } from '@/lib/generator-input';
describe('Générateur réservé au PRO', () => {
  it('ne renvoie aucune proposition sans droit PRO exact, même avec des données invalides', () => {
    for (const right of [false, null, undefined, 'true', 1]) expect(generatorForAccess(right, EMPTY_GENERATOR)).toEqual({ allowed: false });
  });
  it('génère uniquement après un droit vérifié', () => {
    const result = generatorForAccess(true, { ...EMPTY_GENERATOR, rooms: [{ id: 'r', name: 'Bureau', usage: '', surface: null }] });
    expect(result.allowed).toBe(true);
    if (!result.allowed) throw new Error('Proposition attendue');
    expect(result.schema.values).toBeNull();
    expect(result.coffret.values).toBeNull();
    expect(result.quote.values).toBeNull();
    expect(result.report.checks.find(c => c.label === 'Schéma prévisionnel')?.detail).toContain('Renseignez la distribution');
  });
});
