import { describe,expect,it } from 'vitest';
import { gradeQuiz,quizExclusions,quizSubmissionSchema,type QuizAnswer,type QuizSubmission } from '@/lib/quiz';
const rows:QuizAnswer[] = Array.from({length:10},(_,i)=>({id:`q${i}`,question:`Question ${i}`,choices:['Bonne','Mauvaise'],answer:0,why:'Explication',level:'debutant',kind:'QCM',resource:'grandeurs-loi-ohm'}));
const submission:QuizSubmission = {id:'00000000-0000-4000-8000-000000000001',questionIds:rows.map(q=>q.id),answers:Array(10).fill(0)};
describe('Séries de dix questions',()=>{
  it('refuse une partie de huit questions',()=>{expect(quizSubmissionSchema.safeParse({...submission,questionIds:submission.questionIds.slice(0,8),answers:submission.answers.slice(0,8)}).success).toBe(false);});
  it('refuse dix questions avec un doublon',()=>{expect(quizSubmissionSchema.safeParse({...submission,questionIds:Array(10).fill('q0')}).success).toBe(false);});
  it('calcule le score et explique chaque réponse',()=>{const result=gradeQuiz(rows,{...submission,answers:[0,1,0,1,0,1,0,1,0,1]});expect(result.score).toBe(5);expect(result.corrections).toHaveLength(10);expect(result.corrections[1]?.correct).toBe(false);expect(result.corrections[1]?.why).toBe('Explication');});
  it('grade dans l’ordre de la partie et non celui de la banque',()=>{expect(gradeQuiz([...rows].reverse(),submission).corrections.map(q=>q.id)).toEqual(submission.questionIds);});
  it('refuse une question inexistante plutôt que de l’omettre',()=>{expect(()=>gradeQuiz(rows.slice(1),submission)).toThrow('Question ou réponse invalide');});
  it('refuse une réponse hors des choix réels',()=>{expect(()=>gradeQuiz(rows,{...submission,answers:[3,...submission.answers.slice(1)]})).toThrow('Question ou réponse invalide');});
  it('réunit les questions récentes sans doublons pour limiter les répétitions',()=>{expect(quizExclusions([['q1','q2'],['q2','q3']])).toEqual(['q1','q2','q3']);});
  it('borne les exclusions à 200 et privilégie les séries récentes',()=>{expect(quizExclusions([Array.from({length:250},(_,i)=>`q${i}`)])).toHaveLength(200);expect(quizExclusions([['récent'],Array.from({length:250},(_,i)=>`q${i}`)])[0]).toBe('récent');});
  it.each(['avance','professionnel'] as const)('corrige dix questions gratuites %s avec le même score',level=>{
    const advanced=rows.map(q=>({...q,level}));
    expect(gradeQuiz(advanced,{...submission,answers:[0,1,0,1,0,1,0,1,0,1]}).score).toBe(5);
    expect(gradeQuiz(advanced,submission).corrections.every(q=>q.level===level)).toBe(true);
  });
});
