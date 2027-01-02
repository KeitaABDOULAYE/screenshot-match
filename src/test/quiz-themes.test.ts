import { describe,expect,it } from 'vitest';
import { courseQuizTheme, normalizeQuizFilters, quizPickSchema, quizSelectionCount } from '@/lib/quiz-themes';
import { quizResource } from '@/lib/quiz';
describe('Quiz par thème',()=>{
  it('combine niveau et thème sans élargir la sélection',()=>{
    const counts=[{theme:'bases',level:'debutant',count:15},{theme:'bases',level:'intermediaire',count:5},{theme:'industrie',level:'intermediaire',count:13}];
    expect(quizSelectionCount(counts,{theme:'bases',level:'intermediaire'})).toBe(5);
    expect(quizSelectionCount(counts,{theme:'bases',level:''})).toBe(20);
    expect(quizSelectionCount(counts,{theme:'',level:'intermediaire'})).toBe(18);
    expect(quizSelectionCount(counts,{theme:'',level:''})).toBe(33);
  });
  it('refuse un thème inconnu au serveur et garde les anciens appels compatibles',()=>{
    expect(quizPickSchema.safeParse({excluded:[],level:'',theme:'inconnu'}).success).toBe(false);
    expect(quizPickSchema.parse({excluded:[],level:'debutant'}).theme).toBe('');
  });
  it('normalise les filtres inconnus et reconnaît les quatre niveaux gratuits',()=>{
    expect(normalizeQuizFilters({theme:'inconnu',niveau:'inconnu'})).toEqual({theme:'',level:''});
    expect(normalizeQuizFilters({theme:'industrie',niveau:'professionnel'})).toEqual({theme:'industrie',level:'professionnel'});
    expect(quizPickSchema.safeParse({excluded:[],level:'avance',theme:'dimensionnement'}).success).toBe(true);
    expect(normalizeQuizFilters({theme:'industrie',niveau:'intermediaire'})).toEqual({theme:'industrie',level:'intermediaire'});
  });
  it('associe les cours fondamentaux aux bases',()=>{
    for(const slug of ['grandeurs-loi-ohm','puissances-alternatif','lois-kirchhoff','energie-electrique']) expect(courseQuizTheme(slug)).toBe('bases');
  });
  it('associe les nouveaux fondamentaux aux bases et la plaque moteur à la commande',()=>{
    for(const slug of ['circuits-serie-parallele','alternatif-sinusoidal','reseau-triphase-equilibre','facteur-puissance','mesures-electriques-principes']) expect(courseQuizTheme(slug)).toBe('bases');
    expect(courseQuizTheme('lecture-plaque-moteur')).toBe('industrie');
  });
  it('associe câbles, terre, protections, bilan et éclairage au dimensionnement',()=>{
    for(const slug of ['chute-de-tension','section-cable','protection-circuits','mise-a-la-terre','bilan-puissance','eclairage-methodologie']) expect(courseQuizTheme(slug)).toBe('dimensionnement');
  });
  it('associe les trois cours moteur à la commande sans supprimer les modèles',()=>{
    for(const slug of ['commande-demarrage-direct','commande-etoile-triangle','variateur-principes']) expect(courseQuizTheme(slug)).toBe('industrie');
    expect(quizResource('etoile')).toEqual({course:'commande-etoile-triangle',tool:'/schemas-etoile-triangle'});
    expect(quizResource('variateur')).toEqual({course:'variateur-principes',tool:'/schemas-variateur'});
  });
  it('renvoie aux nouveaux cours dans les corrections, jamais vers un lien inconnu',()=>{
    expect(quizResource('lois-kirchhoff')).toEqual({course:'lois-kirchhoff'});
    expect(quizResource('bilan-puissance')).toEqual({course:'bilan-puissance'});
    expect(courseQuizTheme('cours-inconnu')).toBe('');
  });
});
