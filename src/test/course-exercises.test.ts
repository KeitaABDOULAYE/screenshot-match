import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { courseExercisesQuery } from '@/lib/courses.queries';
import { normalizeCourseFilters } from '@/lib/courses';
import { EXERCISES } from '@/lib/data/courses';
const mocks = vi.hoisted(() => ({ list: vi.fn(), get: vi.fn() }));
vi.mock('@/lib/courses.functions', () => ({ listCourses: mocks.list, getCourse: mocks.get }));
describe('Catalogue des exercices par cours', () => {
  beforeEach(() => { mocks.list.mockReset(); mocks.get.mockReset(); });
  it('ne charge que les cours de la page filtrée et conserve le total', async () => {
    const filters = normalizeCourseFilters({ cat:'industrie', niveau:'Intermédiaire', page:2, q:'moteur' });
    mocks.list.mockResolvedValue({items:[{slug:'cours-a'},{slug:'cours-b'}],total:19});
    mocks.get.mockImplementation(async ({data}:{data:{slug:string}}) => ({slug:data.slug,exercises:[]}));
    const query = courseExercisesQuery(filters);
    const result = await new QueryClient().fetchQuery(query);
    expect(mocks.list).toHaveBeenCalledWith({data:filters});
    expect(mocks.get).toHaveBeenCalledTimes(2);
    expect(result.items.map(c=>c.slug)).toEqual(['cours-a','cours-b']);
    expect(result.total).toBe(19);
  });
  it('garde un total non nul sur une page hors plage sans charger de cours', async () => {
    mocks.list.mockResolvedValue({items:[],total:19});
    const query = courseExercisesQuery(normalizeCourseFilters({page:999}));
    expect(await new QueryClient().fetchQuery(query)).toEqual({items:[],total:19});
    expect(mocks.get).not.toHaveBeenCalled();
  });
  it('signale un cours devenu indisponible sans afficher une page partielle', async () => {
    mocks.list.mockResolvedValue({items:[{slug:'absent'}],total:1});
    mocks.get.mockResolvedValue(null);
    const query = courseExercisesQuery(normalizeCourseFilters({}));
    await expect(new QueryClient().fetchQuery({...query,retry:false})).rejects.toThrow('Les exercices n’ont pas pu être chargés');
  });
  it('conserve les cinq sujets initiaux', () => {
    expect(EXERCISES.map(e=>e.title)).toEqual(["Courant d'un chauffe-eau", "Chute de tension d'une ligne de prises", "Intensité d'un moteur", "Prise de terre", "Éclairage d'un bureau"]);
  });
});