import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { eventSchema } from '@/lib/agenda';

const windowSchema = z.object({ start: z.string().datetime({ offset: true }), end: z.string().datetime({ offset: true }), after: z.object({ startsAt: z.string().datetime({ offset: true }), id: z.string().uuid() }).optional() }).refine(d => Date.parse(d.end) > Date.parse(d.start) && Date.parse(d.end) - Date.parse(d.start) <= 32 * 86400000, 'Période de lecture invalide.');
export const listAgendaEvents = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(windowSchema).handler(async ({ data, context }) => {
  let query = context.supabase.from('agenda_events').select('id,title,kind,description,project_id,starts_at,ends_at,revision').lt('starts_at', data.end).gt('ends_at', data.start).order('starts_at').order('id').limit(40);
  if (data.after) query = query.or(`starts_at.gt.${data.after.startsAt},and(starts_at.eq.${data.after.startsAt},id.gt.${data.after.id})`);
  const { data: rows, error } = await query;
  if (error) throw new Error('Impossible de charger les événements.');
  return rows ?? [];
});
export const saveAgendaEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ event: eventSchema, id: z.string().uuid().optional(), revision: z.number().int().min(1).optional() })).handler(async ({ data, context }) => {
  const input = { title: data.event.title, kind: data.event.kind, description: data.event.description, project_id: data.event.projectId, starts_at: data.event.startsAt, ends_at: data.event.endsAt };
  if (data.id) {
    if (!data.revision) throw new Error('Version de l’événement manquante.');
    const { data: row, error } = await context.supabase.from('agenda_events').update({ ...input, revision: data.revision + 1 }).eq('id', data.id).eq('revision', data.revision).select('id,revision').maybeSingle();
    if (error || !row) throw new Error('Modification non confirmée : événement modifié ailleurs ou accès non autorisé. Rechargez l’agenda.');
    return row;
  }
  const { data: row, error } = await context.supabase.from('agenda_events').insert({ ...input, user_id: context.userId }).select('id,revision').single();
  if (error || !row) throw new Error('L’événement n’a pas été enregistré. Vérifiez le projet associé.');
  return row;
});
export const deleteAgendaEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid(), revision: z.number().int().min(1) })).handler(async ({ data, context }) => {
  const { data: row, error } = await context.supabase.from('agenda_events').delete().eq('id', data.id).eq('revision', data.revision).select('id').maybeSingle();
  if (error || !row) throw new Error('Suppression non confirmée : événement absent ou modifié ailleurs.');
  return row;
});