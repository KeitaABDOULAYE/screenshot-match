REVOKE ALL ON public.quiz_questions FROM anon, authenticated;
GRANT SELECT ON public.quiz_questions TO anon, authenticated;
REVOKE ALL ON public.quiz_attempts FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.quiz_attempts TO authenticated;