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
