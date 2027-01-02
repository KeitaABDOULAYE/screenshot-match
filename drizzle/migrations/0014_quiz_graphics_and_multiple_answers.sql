ALTER TABLE public.quiz_questions ADD COLUMN answer_mask integer CHECK (answer_mask IS NULL OR (answer_mask > 0 AND answer_mask < (1 << jsonb_array_length(choices))));
ALTER TABLE public.quiz_questions ADD COLUMN diagram jsonb CHECK (diagram IS NULL OR jsonb_typeof(diagram)='object');
ALTER TABLE public.quiz_questions DROP CONSTRAINT quiz_questions_kind_check;
ALTER TABLE public.quiz_questions ADD CONSTRAINT quiz_questions_kind_check CHECK (kind IN ('QCM','Vrai ou faux','Calcul','Situation pratique','Lecture graphique','Réponses multiples'));
CREATE OR REPLACE FUNCTION public.quiz_grade_insert() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $function$
DECLARE n integer; computed_score integer; details jsonb;
BEGIN
 IF cardinality(NEW.question_ids)<>10 OR cardinality(NEW.answers)<>10 OR (SELECT count(DISTINCT x) FROM unnest(NEW.question_ids) x)<>10 THEN RAISE EXCEPTION 'Partie de dix questions distinctes requise'; END IF;
 SELECT count(*), count(*) FILTER(WHERE COALESCE(q.answer_mask,q.answer)=a.selected), jsonb_agg(jsonb_build_object('id',q.id,'question',q.question,'choices',q.choices,'answer',q.answer,'answer_mask',q.answer_mask,'multiple',q.answer_mask IS NOT NULL,'diagram',q.diagram,'why',q.why,'level',q.level,'kind',q.kind,'resource',q.resource,'selected',a.selected,'correct',COALESCE(q.answer_mask,q.answer)=a.selected) ORDER BY a.ord) INTO n,computed_score,details FROM unnest(NEW.question_ids,NEW.answers) WITH ORDINALITY AS a(id,selected,ord) JOIN public.quiz_questions q ON q.id=a.id AND q.published WHERE CASE WHEN q.answer_mask IS NOT NULL THEN a.selected>0 AND a.selected<(1 << jsonb_array_length(q.choices)) ELSE a.selected>=0 AND a.selected<jsonb_array_length(q.choices) END;
 IF n<>10 THEN RAISE EXCEPTION 'Questions ou réponses invalides'; END IF;
 NEW.score:=computed_score; NEW.corrections:=details; NEW.created_at:=now(); RETURN NEW;
END $function$;