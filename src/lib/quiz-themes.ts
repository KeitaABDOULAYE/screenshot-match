import { z } from 'zod';
export const QUIZ_THEMES = [
  { id:'bases', label:'Bases et mesures' },
  { id:'dimensionnement', label:'Dimensionnement et protections' },
  { id:'industrie', label:'Moteurs et commande' },
] as const;
export type QuizTheme = '' | typeof QUIZ_THEMES[number]['id'];
export const QUIZ_LEVELS = [{id:'',label:'Tous les niveaux'},{id:'debutant',label:'Débutant'},{id:'intermediaire',label:'Intermédiaire'},{id:'avance',label:'Avancé'},{id:'professionnel',label:'Professionnel'}] as const;
export type QuizLevel = typeof QUIZ_LEVELS[number]['id'];
export const quizPickSchema = z.object({
  excluded:z.array(z.string().max(80)).max(200),
  level:z.enum(['','debutant','intermediaire','avance','professionnel']),
  theme:z.enum(['','bases','dimensionnement','industrie']).optional().default(''),
});
export function normalizeQuizFilters(raw:{ niveau?:string | undefined; theme?:string | undefined }) {
  return {
    level:QUIZ_LEVELS.find(l=>l.id===raw.niveau)?.id ?? ('' as const),
    theme:QUIZ_THEMES.find(t=>t.id === raw.theme)?.id ?? ('' as const),
  };
}
export function quizSelectionCount(counts:{theme:string;level:string;count:number}[], filters:{level:QuizLevel;theme:QuizTheme}) {
  return counts.filter(c=>(!filters.level || c.level===filters.level) && (!filters.theme || c.theme===filters.theme)).reduce((n,c)=>n+c.count,0);
}
export function courseQuizTheme(slug:string, category?:string): QuizTheme {
  if (['energie-mesure-pilotage','grandeurs-loi-ohm','puissances-alternatif','lois-kirchhoff','energie-electrique','circuits-serie-parallele','alternatif-sinusoidal','reseau-triphase-equilibre','facteur-puissance','mesures-electriques-principes'].includes(slug)) return 'bases';
  if (['foudre-systeme-protection','reseaux-distribution-architecture','reseaux-plan-protection','qualite-continuite-fourniture','fusibles-categories-emploi','guide-residentiel-lecture','pro-coordination-protections','pro-chute-cumulee','pro-tableaux-etude','pro-regimes-neutre','pro-distribution-tertiaire','chute-de-tension','section-cable','protection-circuits','mise-a-la-terre','bilan-puissance','eclairage-methodologie'].includes(slug)) return 'dimensionnement';
  if (['arc-electrique-coupure','relais-thermiques-bilames','contacteur-electroaimant','pro-maintenance-electrique','pro-automatismes-commande','pro-moteurs-demarrage','commande-demarrage-direct','commande-etoile-triangle','variateur-principes','lecture-plaque-moteur'].includes(slug)) return 'industrie';
  // New lessons inherit their published category without adding a slug to code.
  return category === 'generale' ? 'bases' : category === 'industrie' ? 'industrie' : category === 'installations' || category === 'dimensionnement' ? 'dimensionnement' : '';
}
export function materialQuizTheme(category:string): QuizTheme {
  if (['mesures','energie'].includes(category)) return 'bases';
  if (['contacteurs','relais','transformateurs','moteurs','commande'].includes(category)) return 'industrie';
  if (['cables','disjoncteurs','differentiels','parafoudres','luminaires','tableaux','accessoires','terre-foudre'].includes(category)) return 'dimensionnement';
  return '';
}
