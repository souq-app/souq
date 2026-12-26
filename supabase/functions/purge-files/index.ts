// purge-files — deletes from storage the photos and voice files nothing has used for 90 days.
// The server's daily job (supabase/015_files_90_days.sql) calls it with a one-time ticket. The list of files
// comes only from the database (files_due), never from the caller, so a call without a ticket does nothing.
// Deploy with «Verify JWT» off: the ticket is the check.
const URL_ = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const { ticket } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(ticket || ''))) return json({ error: 'ticket' }, 401);
  const r = await fetch(`${URL_}/rest/v1/rpc/files_due`, { method: 'POST', headers: H, body: JSON.stringify({ p_ticket: ticket }) });
  if (!r.ok) return json({ error: 'due', status: r.status }, 401);
  const paths: string[] = await r.json();
  let deleted = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const d = await fetch(`${URL_}/storage/v1/object/photos`, { method: 'DELETE', headers: H, body: JSON.stringify({ prefixes: paths.slice(i, i + 100) }) });
    if (!d.ok) return json({ error: 'storage', status: d.status, deleted }, 500);
    deleted += (await d.json()).length;
  }
  return json({ due: paths.length, deleted });
});
