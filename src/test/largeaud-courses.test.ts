import { describe, expect, it } from 'vitest';
import { courseSchema } from '@/lib/courses';
import lessons from '../../.lovable/seed/largeaud-courses.json';
import coverage from '../../.lovable/reviews/largeaud-coverage.json';

const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];

describe('Cours originaux de lecture de schémas', () => {
  it('relève chaque page du livre scanné sans omission', () => {
    expect(coverage.pages.map(p => p.page)).toEqual(Array.from({ length: 447 }, (_, i) => i + 1));
    for (const page of coverage.pages) {
      expect(page.ocrSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(page.topic.length).toBeGreaterThan(0);
      expect(page.visualOverview).toBe(true);
    }
  });
  it('conserve treize identifiants distincts et vingt-six exercices structurés', () => {
    expect(new Set(lessons.map(c => c.slug)).size).toBe(13);
    expect(lessons.flatMap(c => c.exercises)).toHaveLength(26);
  });
  it.each(lessons)('valide la structure complète de $slug', lesson => {
    const course = courseSchema.parse(lesson);
    expect(course.access).toBe('FREE');
    expect(course.sections).toHaveLength(4);
    expect(course.exercises).toHaveLength(2);
    for (const exercise of course.exercises) expect(exercise.solution.length).toBeGreaterThanOrEqual(2);
  });
});

describe.skipIf(!url || !key)('Cours de schémas publiés dans Lovable Cloud', () => {
  it.each(lessons)('rend $slug accessible avec ses corrections', async lesson => {
    const response = await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${encodeURIComponent(lesson.slug)}&published=eq.true`, { headers: { apikey: key ?? '' } });
    expect(response.ok).toBe(true);
    const rows = await response.json() as { access: string; content: unknown }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]?.access).toBe('FREE');
    expect(courseSchema.parse(rows[0]?.content)).toEqual(courseSchema.parse(lesson));
  });
});