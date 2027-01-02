import { describe, expect, it } from 'vitest';

const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url || !key)('Confidentialité des plans architecturaux en Cloud', () => {
  it('ne permet pas à un visiteur anonyme de lire les plans personnels', async () => {
    const response = await fetch(`${url}/rest/v1/architectural_plans?select=id&limit=1`, { headers: { apikey: key ?? '' } });
    expect([401, 403]).toContain(response.status);
  });
  it('ne permet pas à un visiteur anonyme de lire les événements personnels', async () => {
    const response = await fetch(`${url}/rest/v1/agenda_events?select=id&limit=1`, { headers: { apikey: key ?? '' } });
    expect([401, 403]).toContain(response.status);
  });
});