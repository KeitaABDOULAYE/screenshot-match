import { describe, expect, it } from 'vitest';
import { courseSchema } from '@/lib/courses';
import { quizAnswerSchema, quizResource, gradeQuiz } from '@/lib/quiz';
import { courseQuizTheme } from '@/lib/quiz-themes';
import courses from '../../.lovable/seed/closure-courses.json';
import questions from '../../.lovable/seed/closure-quiz.json';
import coverage from '../../.lovable/reviews/closure-reading-coverage.json';
const url = process.env['SUPABASE_URL'], key = process.env['SUPABASE_PUBLISHABLE_KEY'];
describe('Derniers ouvrages et compléments pédagogiques', () => {
  it('relève toutes les pages des trois ouvrages sans omission', () => {
    for (const book of [coverage.broust, coverage.foudre, coverage.reseaux]) {
      expect(book.pages.map(p => p.page)).toEqual(Array.from({length:book.total},(_,i)=>i+1));
      for (const p of book.pages) {
        expect(p.textSha256).toMatch(/^[a-f0-9]{64}$/);
        expect(p.topic.length).toBeGreaterThan(0);
        if (p.page>50) expect(p.visualOverview).toBe(true);
      }
    }
  });
  it('conserve seize slugs distincts et trente-deux exercices', () => {
    expect(new Set(courses.map(c=>c.slug)).size).toBe(16);
    expect(courses.flatMap(c=>c.exercises)).toHaveLength(32);
  });
  it.each(courses)('valide $slug et ses corrections liées au quiz', lesson => {
    const c=courseSchema.parse(lesson);
    expect(c.access).toBe('FREE');
    expect(c.sections).toHaveLength(4);
    expect(c.exercises).toHaveLength(2);
    for (const e of c.exercises) expect(e.solution.length).toBeGreaterThanOrEqual(2);
    const qs=questions.filter(q=>q.resource==='cours:'+c.slug);
    expect(qs).toHaveLength(2);
    for (const q of qs) {
      const parsed=quizAnswerSchema.parse(q);
      expect(parsed.choices[parsed.answer]).toBeDefined();
      expect(parsed.why.length).toBeGreaterThan(20);
      expect(quizResource(q.resource)).toEqual({course:c.slug});
      expect(q.theme).toBe(courseQuizTheme(c.slug,c.category));
    }
  });
  it('note les dix réponses exactes et refuse le crédit d’une réponse différente', () => {
    const rows=questions.slice(0,10).map(q=>quizAnswerSchema.parse(q));
    const submission={id:'123e4567-e89b-42d3-a456-426614174000',questionIds:rows.map(q=>q.id),answers:rows.map(q=>q.answer)};
    expect(gradeQuiz(rows,submission).score).toBe(10);
    const first=rows[0];if (!first) throw new Error('Question attendue');
    expect(gradeQuiz(rows,{...submission,answers:submission.answers.map((a,i)=>i===0?(a+1)%first.choices.length:a)}).score).toBe(9);
  });
});
describe.skipIf(!url||!key)('Compléments publiés dans Lovable Cloud',()=>{
  it.each(courses)('publie $slug sans restriction PRO',async c=>{
    const r=await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${c.slug}&published=eq.true`,{headers:{apikey:key??''}});
    expect(r.ok).toBe(true);const rows=await r.json() as {access:string;content:unknown}[];
    expect(rows).toHaveLength(1);expect(rows[0]?.access).toBe('FREE');expect(courseSchema.parse(rows[0]?.content)).toEqual(courseSchema.parse(c));
  });
  it('publie les trente-deux questions avec les mêmes corrections',async()=>{
    const r=await fetch(`${url}/rest/v1/quiz_questions?select=*&id=like.cloture-*&published=eq.true&order=id&limit=100`,{headers:{apikey:key??''}});
    expect(r.ok).toBe(true);const rows=await r.json() as {id:string}[];
    expect(rows).toHaveLength(32);
    for(const q of questions) expect(quizAnswerSchema.parse(rows.find(row=>row.id===q.id))).toEqual(quizAnswerSchema.parse(q));
  });
});
