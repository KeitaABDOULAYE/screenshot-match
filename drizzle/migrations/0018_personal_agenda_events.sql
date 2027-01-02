CREATE TABLE public.agenda_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120), kind text NOT NULL CHECK (kind IN ('evenement','intervention','echeance')), description text NOT NULL DEFAULT '' CHECK (char_length(description)<=2000),
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL CHECK (ends_at>starts_at AND ends_at<=starts_at+interval '366 days'), revision integer NOT NULL DEFAULT 1 CHECK (revision>0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.agenda_events TO authenticated; GRANT ALL ON public.agenda_events TO service_role; REVOKE ALL ON public.agenda_events FROM anon;
ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX agenda_events_owner_dates_idx ON public.agenda_events(user_id,starts_at,id); CREATE INDEX agenda_events_project_idx ON public.agenda_events(project_id);
CREATE POLICY agenda_read_owner ON public.agenda_events FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE POLICY agenda_insert_owner ON public.agenda_events FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()) AND (project_id IS NULL OR project_id IN (SELECT p.id FROM public.projects p WHERE p.user_id=(select auth.uid()))));
CREATE POLICY agenda_update_owner ON public.agenda_events FOR UPDATE TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()) AND (project_id IS NULL OR project_id IN (SELECT p.id FROM public.projects p WHERE p.user_id=(select auth.uid()))));
CREATE POLICY agenda_delete_owner ON public.agenda_events FOR DELETE TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.agenda_event_revision() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.created_at<>OLD.created_at THEN RAISE EXCEPTION 'Event identity cannot change'; END IF; IF NEW.revision<>OLD.revision+1 THEN IF NEW.project_id IS NULL AND OLD.project_id IS NOT NULL AND NEW.title=OLD.title AND NEW.description=OLD.description AND NEW.kind=OLD.kind AND NEW.starts_at=OLD.starts_at AND NEW.ends_at=OLD.ends_at AND NOT EXISTS(SELECT 1 FROM public.projects p WHERE p.id=OLD.project_id) THEN NEW.revision=OLD.revision+1; ELSE RAISE EXCEPTION 'Invalid event revision'; END IF; END IF; NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER agenda_event_revision BEFORE UPDATE ON public.agenda_events FOR EACH ROW EXECUTE FUNCTION public.agenda_event_revision(); REVOKE ALL ON FUNCTION public.agenda_event_revision() FROM PUBLIC,anon,authenticated;