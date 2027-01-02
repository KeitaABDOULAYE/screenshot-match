import { z } from 'zod';
import { addDays, addMonths, startOfDay, startOfMonth, startOfWeek } from 'date-fns';

export const eventSchema = z.object({ title: z.string().trim().min(1).max(120), kind: z.enum(['evenement', 'intervention', 'echeance']), description: z.string().max(2000), projectId: z.string().uuid().nullable(), startsAt: z.string().datetime({ offset: true }), endsAt: z.string().datetime({ offset: true }) }).superRefine((event, ctx) => {
  const start = Date.parse(event.startsAt), end = Date.parse(event.endsAt);
  if (end <= start) ctx.addIssue({ code: 'custom', message: 'La fin doit être après le début.' });
  if (end - start > 366 * 86400000) ctx.addIssue({ code: 'custom', message: 'Un événement ne peut pas dépasser 366 jours.' });
});
export type AgendaView = 'day' | 'week' | 'month';
export function agendaRange(date: Date, view: AgendaView) {
  const start = view === 'month' ? startOfMonth(date) : view === 'week' ? startOfWeek(date, { weekStartsOn: 1 }) : startOfDay(date);
  const end = view === 'month' ? addMonths(start, 1) : addDays(start, view === 'week' ? 7 : 1);
  return { start, end };
}
export function eventOverlaps(start: string, end: string, windowStart: Date, windowEnd: Date) { return Date.parse(start) < windowEnd.getTime() && Date.parse(end) > windowStart.getTime(); }