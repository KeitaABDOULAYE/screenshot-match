REVOKE ALL ON public.course_content_pro FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.course_content_pro TO authenticated;
GRANT ALL ON public.course_content_pro TO service_role;