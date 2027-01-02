CREATE TABLE public.architectural_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
 document jsonb NOT NULL CHECK (jsonb_typeof(document)='object' AND document->>'formatVersion'='1' AND octet_length(document::text)<=500000),
 revision integer NOT NULL DEFAULT 1 CHECK (revision>0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.architectural_plans TO authenticated;
GRANT ALL ON public.architectural_plans TO service_role;
REVOKE ALL ON public.architectural_plans FROM anon;
ALTER TABLE public.architectural_plans ENABLE ROW LEVEL SECURITY;
CREATE INDEX architectural_plans_project_idx ON public.architectural_plans(project_id);
CREATE INDEX architectural_plans_owner_idx ON public.architectural_plans(user_id,id);
CREATE POLICY plans_read_owner ON public.architectural_plans FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY plans_insert_pro_owner ON public.architectural_plans FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id AND public.is_pro(auth.uid()) AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.user_id=auth.uid()));
CREATE POLICY plans_update_pro_owner ON public.architectural_plans FOR UPDATE TO authenticated USING (auth.uid()=user_id) WITH CHECK (auth.uid()=user_id AND public.is_pro(auth.uid()) AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.user_id=auth.uid()));
CREATE POLICY plans_delete_owner ON public.architectural_plans FOR DELETE TO authenticated USING (auth.uid()=user_id);
CREATE FUNCTION public.architectural_plan_revision() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.project_id<>OLD.project_id OR NEW.created_at<>OLD.created_at THEN RAISE EXCEPTION 'Plan identity cannot change'; END IF; IF NEW.revision<>OLD.revision+1 THEN RAISE EXCEPTION 'Invalid plan revision'; END IF; NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER architectural_plan_revision BEFORE UPDATE ON public.architectural_plans FOR EACH ROW EXECUTE FUNCTION public.architectural_plan_revision();
REVOKE ALL ON FUNCTION public.architectural_plan_revision() FROM PUBLIC,anon,authenticated;