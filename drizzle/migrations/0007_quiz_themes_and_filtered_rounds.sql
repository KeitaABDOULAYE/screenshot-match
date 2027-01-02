ALTER TABLE public.quiz_questions ADD COLUMN theme text NOT NULL DEFAULT 'bases';
UPDATE public.quiz_questions SET theme = CASE WHEN resource IN ('grandeurs-loi-ohm','puissances-alternatif','mesure') THEN 'bases' WHEN resource IN ('contacteur','demarrage','etoile','inversion','moteur','relais','variateur','transformateur') THEN 'industrie' ELSE 'dimensionnement' END;
ALTER TABLE public.quiz_questions ADD CONSTRAINT quiz_questions_theme_check CHECK(theme IN ('bases','dimensionnement','industrie'));
CREATE INDEX quiz_questions_theme_level ON public.quiz_questions(published,theme,level,id);
CREATE FUNCTION public.quiz_pick_theme(_excluded text[] DEFAULT '{}', _level text DEFAULT '', _theme text DEFAULT '') RETURNS SETOF public.quiz_questions LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path=public AS $$
 SELECT * FROM public.quiz_questions WHERE published AND (_level='' OR level=_level) AND (_theme='' OR theme=_theme)
 ORDER BY CASE WHEN id=ANY(_excluded[1:10]) THEN 2 WHEN id=ANY(_excluded) THEN 1 ELSE 0 END, random() LIMIT 10
$$;
REVOKE ALL ON FUNCTION public.quiz_pick_theme(text[],text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.quiz_pick_theme(text[],text,text) TO anon,authenticated,service_role;
CREATE FUNCTION public.quiz_theme_counts() RETURNS TABLE(theme text,level text,question_count bigint) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$ SELECT q.theme,q.level,count(*) FROM public.quiz_questions q WHERE q.published GROUP BY q.theme,q.level ORDER BY q.theme,q.level $$;
REVOKE ALL ON FUNCTION public.quiz_theme_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.quiz_theme_counts() TO anon,authenticated,service_role;