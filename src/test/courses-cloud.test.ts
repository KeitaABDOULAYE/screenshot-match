import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { courseSchema } from '@/lib/courses';
import { courseQuizTheme } from '@/lib/quiz-themes';

const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
const rowSchema = z.object({ slug: z.string(), title: z.string(), level: z.string(), category: z.string(), summary: z.string(), content: courseSchema });
const additions = [
  ['circuits-serie-parallele', 'bases'],
  ['alternatif-sinusoidal', 'bases'],
  ['reseau-triphase-equilibre', 'bases'],
  ['facteur-puissance', 'bases'],
  ['lecture-plaque-moteur', 'industrie'],
  ['mesures-electriques-principes', 'bases'],
] as const;

/** Read only, one lesson per request: no visitor or personal data is changed. */
describe.skipIf(!url || !key)('Cours fondamentaux en Lovable Cloud', () => {
  const read = async (slug: string) => {
    const response = await fetch(`${url}/rest/v1/course_library?select=slug,title,level,category,summary,content&slug=eq.${encodeURIComponent(slug)}&published=eq.true&limit=1`, { headers: { apikey: key ?? '' } });
    expect(response.ok).toBe(true);
    const rows = z.array(rowSchema).parse(await response.json());
    expect(rows).toHaveLength(1);
    const row = rows[0];
    if (!row) throw new Error('Cours publié absent');
    return row;
  };
  it.each(additions)('publie %s avec deux exercices et le thème %s', async (slug, theme) => {
    const row = await read(slug);
    expect(row.content.slug).toBe(row.slug);
    expect(row.content.title).toBe(row.title);
    expect(row.content.summary).toBe(row.summary);
    expect(row.content.level).toBe(row.level);
    expect(row.content.category).toBe(row.category);
    expect(row.content.sections).toHaveLength(3);
    expect(row.content.exercises).toHaveLength(2);
    expect(row.content.exercises.every(e => e.solution.length >= 3)).toBe(true);
    expect(row.content.limits.length).toBeGreaterThanOrEqual(3);
    expect(row.content.references.length).toBeGreaterThan(0);
    expect(courseQuizTheme(slug)).toBe(theme);
  });
  it('conserve les treize liens de cours antérieurs', async () => {
    const originals = ['grandeurs-loi-ohm', 'puissances-alternatif', 'lois-kirchhoff', 'energie-electrique', 'chute-de-tension', 'section-cable', 'protection-circuits', 'mise-a-la-terre', 'bilan-puissance', 'eclairage-methodologie', 'commande-demarrage-direct', 'commande-etoile-triangle', 'variateur-principes'];
    for (const slug of originals) expect((await read(slug)).slug).toBe(slug);
  });
});