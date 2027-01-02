CREATE OR REPLACE FUNCTION public.quiz_pick_theme(_excluded text[] DEFAULT '{}', _level text DEFAULT '', _theme text DEFAULT '') RETURNS SETOF public.quiz_questions LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path=public AS $$
 WITH recent AS (SELECT e.id FROM unnest(_excluded) WITH ORDINALITY e(id,ord) JOIN public.quiz_questions p ON p.id=e.id WHERE p.published AND (_level='' OR p.level=_level) AND (_theme='' OR p.theme=_theme) ORDER BY e.ord LIMIT 10)
 SELECT q.* FROM public.quiz_questions q WHERE q.published AND (_level='' OR q.level=_level) AND (_theme='' OR q.theme=_theme)
 ORDER BY CASE WHEN q.id IN (SELECT r.id FROM recent r) THEN 2 WHEN q.id=ANY(_excluded) THEN 1 ELSE 0 END, random() LIMIT 10
$$;