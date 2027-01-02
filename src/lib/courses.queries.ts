import { queryOptions } from '@tanstack/react-query';
import { notFound } from '@tanstack/react-router';
import { normalizeCourseFilters } from '@/lib/courses';
import { getCourse, listCourses } from '@/lib/courses.functions';
export const coursesQuery = (filters: ReturnType<typeof normalizeCourseFilters>) => queryOptions({
  queryKey: ['courses', filters], queryFn: () => listCourses({ data: filters }), staleTime: 60000,
});
export const courseQuery = (slug: string) => queryOptions({
  queryKey: ['course', slug], queryFn: async () => {
    const course = await getCourse({ data: { slug } });
    if (!course) throw notFound();
    return course;
  }, staleTime: 60000,
});
export const courseExercisesQuery = (filters: ReturnType<typeof normalizeCourseFilters>) => queryOptions({
  queryKey: ['course-exercises', filters],
  queryFn: async () => {
    const page = await listCourses({ data: filters });
    // Only the current page's lessons, never the entire growing catalog.
    const courses = await Promise.all(page.items.map(item => getCourse({ data: { slug: item.slug } })));
    if (courses.some(course => !course)) throw new Error('Les exercices n’ont pas pu être chargés. Réessayez.');
    return { items: courses.filter(course => course !== null), total: page.total };
  },
  staleTime: 60000,
});
