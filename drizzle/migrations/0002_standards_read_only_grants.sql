REVOKE ALL ON public.standards_library FROM anon, authenticated, PUBLIC;
GRANT SELECT ON public.standards_library TO anon, authenticated;
GRANT ALL ON public.standards_library TO service_role;