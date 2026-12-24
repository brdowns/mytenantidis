// POST /api/lead — records a "Fix This For Me" request as a WiseTrack
// (HighLevel) contact so the buyer's name, email and domain are not lost.
//
// Secrets (Cloudflare Pages → Settings → Variables and secrets):
//   WISETRACK_API_TOKEN    Private Integration token (contacts write scope)
//   WISETRACK_LOCATION_ID  sub-account (location) id
// Until both are set this returns 503 and the site carries on to payment.

const BASE = 'https://services.leadconnectorhq.com';
const VERSION = '2021-07-28';
const TAG = 'mytenantidis-fix-request';
const ALLOWED = /^https:\/\/((www\.)?mytenantidis\.com|([a-z0-9-]+\.)?mytenantidis\.pages\.dev)$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOMAIN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const ISSUES = new Set(['SPF', 'DMARC', 'DKIM']);

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');

async function wt(env, method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Authorization: `Bearer ${env.WISETRACK_API_TOKEN}`,
      Version: VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`WiseTrack ${method} ${path.split('?')[0]} failed (${res.status})`);
  return res.json();
}

export async function onRequestPost({ request, env }) {
  if (!ALLOWED.test(request.headers.get('Origin') || '')) return json(403, { ok: false });

  const raw = await request.text();
  if (raw.length > 4000) return json(413, { ok: false });
  let data;
  try { data = JSON.parse(raw); } catch { return json(400, { ok: false }); }
  if (!data || typeof data !== 'object') return json(400, { ok: false });

  // Honeypot: real visitors never see or fill this field.
  if (clean(data.company, 200)) return json(200, { ok: true });

  const name = clean(data.name, 120);
  const email = clean(data.email, 200).toLowerCase();
  const phone = clean(data.phone, 40);
  const domain = clean(data.domain, 253).toLowerCase();
  const issue = clean(data.issue, 10).toUpperCase();
  if (!name || !EMAIL.test(email) || !DOMAIN.test(domain) || !ISSUES.has(issue)) {
    return json(400, { ok: false });
  }

  if (!env.WISETRACK_API_TOKEN || !env.WISETRACK_LOCATION_ID) return json(503, { ok: false });

  try {
    const loc = env.WISETRACK_LOCATION_ID;

    // Never let a public form rewrite a contact we already know: look first,
    // and only send the typed name and phone when the contact is new.
    let contactId = null;
    let lookedUp = true;
    try {
      const found = await wt(env, 'GET',
        `/contacts/search/duplicate?locationId=${encodeURIComponent(loc)}&email=${encodeURIComponent(email)}`);
      contactId = found?.contact?.id || null;
    } catch { lookedUp = false; }

    if (!contactId) {
      const payload = { locationId: loc, email, source: 'mytenantidis.com' };
      if (lookedUp) {
        const [firstName, ...rest] = name.split(/\s+/);
        payload.firstName = firstName;
        if (rest.length) payload.lastName = rest.join(' ');
        if (phone) payload.phone = phone;
      }
      const res = await wt(env, 'POST', '/contacts/upsert', payload);
      contactId = res?.contact?.id;
      if (!contactId) throw new Error('WiseTrack upsert returned no contact id');
    }

    const note = [
      'mytenantidis.com — "Fix This For Me" ($99) request',
      `Domain: ${domain}`,
      `Issue: ${issue}`,
      `Name given: ${name}`,
      `Email: ${email}`,
      `Phone given: ${phone || '—'}`,
      'They were sent on to Whop checkout. Payment is NOT confirmed by this note: match the Whop receipt by email.',
    ].join('\n');
    await wt(env, 'POST', `/contacts/${contactId}/notes`, { body: note });
    await wt(env, 'POST', `/contacts/${contactId}/tags`, { tags: [TAG] });
    return json(200, { ok: true });
  } catch (err) {
    console.error(err.message);
    return json(502, { ok: false });
  }
}
