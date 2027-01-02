import { describe, expect, it } from 'vitest';
import { COURSE_PAGE_SIZE, normalizeCourseFilters, courseSchema } from '@/lib/courses';
describe('Catalogue de cours', () => {
  it('combine catégorie, niveau et recherche pour une même page', () => {
    expect(normalizeCourseFilters({q:'  moteur  ', cat:'industrie',niveau:'Intermédiaire',page:2})).toEqual({q:'moteur',cat:'industrie',niveau:'Intermédiaire',page:2});
  });
  it('reconnaît le niveau professionnel sans accorder un accès au contenu', () => {
    expect(normalizeCourseFilters({cat:'inconnu',niveau:'Professionnel',page:-2})).toEqual({q:'',cat:'',niveau:'Professionnel',page:1});
  });
  it('borne la recherche et la pagination et conserve six éléments par page', () => {
    expect(normalizeCourseFilters({q:'x'.repeat(200),page:999999}).q).toHaveLength(120);
    expect(normalizeCourseFilters({page:999999}).page).toBe(10000);
    expect(normalizeCourseFilters({page:NaN}).page).toBe(1);
    expect(COURSE_PAGE_SIZE).toBe(6);
  });
  it('n’accepte pas un lien outil externe dans le contenu de cours', () => {
    const valid = {slug:'essai',title:'Cours',level:'Bases',category:'generale',minutes:10,summary:'Résumé',sections:[],exercises:[],limits:[],references:[]};
    expect(courseSchema.safeParse({...valid,tool:{label:'Outil',path:'/calculatrices'}}).success).toBe(true);
    expect(courseSchema.safeParse({...valid,tool:{label:'Outil',path:'https://externe.example'}}).success).toBe(false);
  });
});
