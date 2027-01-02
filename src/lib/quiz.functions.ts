import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { standardsPublicClient } from '@/lib/standards.server';
import { gradeQuiz, quizAnswerSchema, quizQuestionSchema, quizSubmissionSchema, QUIZ_SIZE } from '@/lib/quiz';

export const getQuizCounts = createServerFn({ method: 'GET' }).handler(async () => {
  const client = standardsPublicClient();
  const counts = await Promise.all(['debutant', 'intermediaire'].map(async level => {
    const { count, error } = await client.from('quiz_questions').select('id', { count: 'exact', head: true }).eq('published', true).eq('level', level);
    if (error) throw new Error('La banque de questions est indisponible.');
    return { level, count: count ?? 0 };
  }));
  return counts;
});
export const pickQuizRound = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ excluded: z.array(z.string().max(80)).max(200), level: z.enum(['','debutant','intermediaire']) }))
  .handler(async ({ data }) => {
    const { data: rows, error } = await standardsPublicClient().rpc('quiz_pick', { _excluded: data.excluded, _level: data.level });
    if (error || rows?.length !== QUIZ_SIZE) throw new Error('Dix questions sont nécessaires pour commencer une partie.');
    return { questions: rows.map(row => quizQuestionSchema.parse(row)), repeated: rows.filter(row => data.excluded.includes(row.id)).length };
  });
export const correctQuizRound = createServerFn({ method: 'POST' }).inputValidator(quizSubmissionSchema)
  .handler(async ({ data }) => {
    const { data: rows, error } = await standardsPublicClient().from('quiz_questions').select('id,question,choices,answer,why,level,kind,resource').eq('published', true).in('id', data.questionIds);
    if (error) throw new Error('La correction est indisponible.');
    return gradeQuiz((rows ?? []).map(row => quizAnswerSchema.parse(row)), data);
  });
export const saveQuizRound = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(quizSubmissionSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('quiz_attempts').insert({ id: data.id, user_id: context.userId, question_ids: data.questionIds, answers: data.answers });
    if (error && error.code !== '23505') throw new Error('Le résultat n’a pas pu être enregistré.');
    const { data: result, error: readError } = await context.supabase.from('quiz_attempts').select('id,score,corrections,question_ids,answers').eq('id', data.id).eq('user_id', context.userId).single();
    if (readError || !result || JSON.stringify(result.question_ids) !== JSON.stringify(data.questionIds) || JSON.stringify(result.answers) !== JSON.stringify(data.answers)) throw new Error('Ce résultat n’a pas pu être confirmé.');
    return { id: result.id, score: result.score };
  });
export const getQuizHistory = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ page: z.number().int().min(1).max(10000) }))
  .handler(async ({ data, context }) => {
    const start = (data.page - 1) * 10;
    const { data: rows, count, error } = await context.supabase.from('quiz_attempts').select('id,created_at,score,question_ids', { count: 'exact' }).eq('user_id', context.userId).order('created_at', { ascending: false }).order('id').range(start, start + 9);
    if (error && error.code !== 'PGRST103') throw new Error('Votre historique n’a pas pu être chargé.');
    return { items: rows ?? [], total: count ?? 0 };
  });
export const getQuizAttempt = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from('quiz_attempts').select('id,score,corrections').eq('id', data.id).eq('user_id', context.userId).maybeSingle();
    if (error) throw new Error('La correction enregistrée n’a pas pu être chargée.');
    return row;
  });
