import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { planSchema } from '@/lib/architecture/plan';
import type { Json } from '@/integrations/supabase/types';

export const planProjects = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ after: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    let query = context.supabase.from('projects').select('id,name').order('id').limit(20);
    if (data.after) query = query.gt('id', data.after);
    const { data: rows, error } = await query;
    if (error) throw new Error('Impossible de charger les projets.');
    return rows ?? [];
  });
export const listPlans = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ projectId: z.string().uuid(), after: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    let query = context.supabase.from('architectural_plans').select('id,name,revision,updated_at').eq('project_id', data.projectId).order('id').limit(20);
    if (data.after) query = query.gt('id', data.after);
    const { data: rows, error } = await query;
    if (error) throw new Error('Impossible de charger les plans.');
    return rows ?? [];
  });
export const getPlan = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from('architectural_plans').select('id,project_id,name,revision,document').eq('id', data.id).maybeSingle();
    if (error || !row) throw new Error('Plan introuvable ou accès non autorisé.');
    return { ...row, document: planSchema.parse(row.document) };
  });
export const savePlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid().optional(), revision: z.number().int().min(1).optional(), projectId: z.string().uuid(), name: z.string().trim().min(1).max(120), document: planSchema }))
  .handler(async ({ data, context }) => {
    const { data: active, error: accessError } = await context.supabase.rpc('is_pro', { _user_id: context.userId });
    if (accessError || active !== true) throw new Error('La sauvegarde nécessite un accès PRO actif.');
    const document = data.document as unknown as NonNullable<Json>;
    if (JSON.stringify(document).length > 400000) throw new Error('Le plan dépasse la taille autorisée.');
    if (data.id) {
      if (!data.revision) throw new Error('Version de sauvegarde manquante.');
      const { data: row, error } = await context.supabase.from('architectural_plans').update({ name: data.name, document, revision: data.revision + 1 }).eq('id', data.id).eq('project_id', data.projectId).eq('revision', data.revision).select('id,revision').maybeSingle();
      if (error || !row) throw new Error('Sauvegarde refusée : plan modifié ailleurs, accès expiré ou plan absent. Rechargez le plan avant de réessayer.');
      return row;
    }
    const { data: row, error } = await context.supabase.from('architectural_plans').insert({ project_id: data.projectId, user_id: context.userId, name: data.name, document }).select('id,revision').single();
    if (error || !row) throw new Error('Le plan n’a pas été enregistré. Vérifiez le projet et votre accès PRO.');
    return row;
  });
export const deletePlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), revision: z.number().int().min(1) }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from('architectural_plans').delete().eq('id', data.id).eq('revision', data.revision).select('id').maybeSingle();
    if (error || !row) throw new Error('Suppression non confirmée. Le plan a peut-être changé.');
    return { id: row.id };
  });