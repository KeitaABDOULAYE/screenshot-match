import { describe, expect, it } from 'vitest';
import { agendaRange, eventOverlaps, eventSchema } from '@/lib/agenda';

const event = { title: 'Intervention', kind: 'intervention', description: '', projectId: null, startsAt: '2027-01-02T09:00:00Z', endsAt: '2027-01-02T10:00:00Z' };
describe('Agenda personnel', () => {
  it('accepte un événement sans projet et garde la date et l’heure explicites', () => { expect(eventSchema.parse(event).projectId).toBeNull(); expect(eventSchema.parse(event).startsAt).toBe(event.startsAt); });
  it('refuse fin antérieure ou identique, titre vide et projet invalide', () => { for (const patch of [{ endsAt: event.startsAt }, { endsAt: '2027-01-02T08:00:00Z' }, { title: ' ' }, { projectId: 'invalide' }]) expect(() => eventSchema.parse({ ...event, ...patch })).toThrow(); });
  it('borne la durée et refuse les heures sans fuseau', () => { expect(() => eventSchema.parse({ ...event, endsAt: '2029-01-02T10:00:00Z' })).toThrow('366 jours'); expect(() => eventSchema.parse({ ...event, startsAt: '2027-01-02T09:00:00' })).toThrow(); });
  it('commence la semaine le lundi et termine le mois au premier jour suivant', () => { const date = new Date(2027, 0, 2, 15); const week = agendaRange(date, 'week'); expect(week.start.getDay()).toBe(1); expect(week.start.getHours()).toBe(0); expect(week.end.getTime() - week.start.getTime()).toBe(7 * 86400000); const month = agendaRange(date, 'month'); expect(month.start.getDate()).toBe(1); expect(month.end.getMonth()).toBe(1); });
  it('inclut les chevauchements et exclut les événements finissant au début de la période', () => { const start = new Date('2027-01-02T00:00:00Z'), end = new Date('2027-01-03T00:00:00Z'); expect(eventOverlaps('2027-01-01T23:00:00Z', '2027-01-02T01:00:00Z', start, end)).toBe(true); expect(eventOverlaps('2027-01-01T23:00:00Z', start.toISOString(), start, end)).toBe(false); expect(eventOverlaps(end.toISOString(), '2027-01-03T01:00:00Z', start, end)).toBe(false); });
});