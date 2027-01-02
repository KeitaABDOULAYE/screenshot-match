import { z } from 'zod';
export const QUIZ_SIZE = 10;
export const quizDiagramSchema=z.object({caption:z.string().max(200),nodes:z.array(z.object({id:z.string().max(40),label:z.string().max(80),x:z.number().min(0).max(600),y:z.number().min(0).max(220)})).max(10),edges:z.array(z.object({fromId:z.string().max(40),toId:z.string().max(40),label:z.string().max(80)})).max(20)});
export const quizQuestionSchema = z.object({ id: z.string(), question: z.string(), choices: z.array(z.string()).min(2).max(4), level: z.enum(['debutant', 'intermediaire', 'avance', 'professionnel']), kind: z.string(), resource: z.string(),multiple:z.boolean().optional(),diagram:quizDiagramSchema.nullable().optional() });
export const quizAnswerSchema = quizQuestionSchema.extend({ answer: z.number().int().min(0), answer_mask:z.number().int().min(1).max(15).nullable().optional(), why: z.string() });
export const quizCorrectionSchema = quizAnswerSchema.extend({ selected: z.number().int().min(0), correct: z.boolean() });
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizAnswer = z.infer<typeof quizAnswerSchema>;
export type QuizCorrection = z.infer<typeof quizCorrectionSchema>;
export const quizSubmissionSchema = z.object({
  id: z.string().uuid(), questionIds: z.array(z.string().min(1).max(80)).length(QUIZ_SIZE), answers: z.array(z.number().int().min(0).max(15)).length(QUIZ_SIZE),
}).refine(v => new Set(v.questionIds).size === QUIZ_SIZE, 'Dix questions distinctes sont nécessaires.');
export type QuizSubmission = z.infer<typeof quizSubmissionSchema>;
export function gradeQuiz(rows: QuizAnswer[], submission: QuizSubmission) {
  quizSubmissionSchema.parse(submission);
  const corrections = submission.questionIds.map((id, i): QuizCorrection => {
    const q = rows.find(row => row.id === id);
    const selected = submission.answers[i];
    if (!q || selected === undefined || (q.answer_mask!=null ? selected<=0 || selected>=(1<<q.choices.length) : !q.choices[selected])) throw new Error('Question ou réponse invalide.');
    return { ...q, multiple:q.answer_mask!=null, selected, correct: (q.answer_mask??q.answer) === selected };
  });
  return { score: corrections.filter(q => q.correct).length, corrections };
}
/** Recent IDs are an exclusion preference, not a guarantee once a bank has been exhausted. */
export function quizExclusions(rounds: string[][]): string[] {
  return [...new Set(rounds.flat())].slice(0, 200);
}
export function quizResource(resource: string): { course?: string; tool?: '/schemas-industriels' | '/schemas-inversion' | '/schemas-etoile-triangle' | '/schemas-variateur' | '/coffrets' | '/dimensionnement/eclairage'; q?: string } {
  // Explicit course references from the public bank, never arbitrary URLs.
  if (/^cours:[a-z0-9][a-z0-9-]{0,119}$/.test(resource)) return { course: resource.slice(6) };
  if (['grandeurs-loi-ohm','puissances-alternatif','chute-de-tension','section-cable','protection-circuits','mise-a-la-terre','lois-kirchhoff','energie-electrique','bilan-puissance','eclairage-methodologie','commande-demarrage-direct','commande-etoile-triangle','variateur-principes'].includes(resource)) return { course: resource };
  const tools = { demarrage: '/schemas-industriels', inversion: '/schemas-inversion', etoile: '/schemas-etoile-triangle', variateur: '/schemas-variateur', coffret: '/coffrets', eclairage: '/dimensionnement/eclairage' } as const;
  if (resource in tools) {
    const related:Record<string,string> = {demarrage:'commande-demarrage-direct',etoile:'commande-etoile-triangle',variateur:'variateur-principes',eclairage:'eclairage-methodologie'};
    const course = related[resource];
    return { tool:tools[resource as keyof typeof tools], ...(course ? {course} : {}) };
  }
  return { q: ({ moteur: 'moteur', contacteur: 'contacteur', mesure: 'mesure', relais: 'thermique', parafoudre: 'parafoudre', transformateur: 'transformateur' } as Record<string,string>)[resource] ?? '' };
}

export function quizChoiceLabels(choices:string[],selected:number,multiple:boolean){return multiple?choices.filter((_,i)=>(selected&(1<<i))!==0).join(' ; '):choices[selected]??'Réponse absente';}
export function toggleQuizChoice(selected:number|undefined,index:number){if(!Number.isInteger(index)||index<0||index>3)throw new Error('Choix invalide.');return (selected??0)^(1<<index);}
