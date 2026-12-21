/**
 * Cloudflare Worker: gemeinsame Daten der Boule-App (Sync über einen Gruppen-Code)
 * Bindungen (Dashboard → Worker → Settings):
 *   DB              D1-Datenbank „boule-data“ (Schema siehe unten, wird beim ersten Aufruf angelegt)
 *   ALLOWED_ORIGIN  z. B. https://rsab19630401.github.io (mehrere mit Komma)
 * Der Gruppen-Code wird nur als SHA-256-Hash gespeichert. Jeder mit dem Code darf lesen und schreiben.
 * Anfragen (POST, JSON):
 *   { op:'create', code }                 → neue Gruppe anlegen
 *   { op:'sync', code, since, items:[…] } → Änderungen hochladen und alle Änderungen seit „since“ holen
 *     Antwort: items, more/cursor (weitere Seiten), now = nächstes „since“ (10 s Überlappung)
 *     item = { kind, id, del:0|1, data }  – der letzte Schreibzugriff gewinnt
 */
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS groups (grp TEXT PRIMARY KEY, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS items (grp TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0, data TEXT, seq INTEGER NOT NULL, PRIMARY KEY (grp, kind, id))',
  'CREATE INDEX IF NOT EXISTS items_seq ON items (grp, seq)',
];
const KINDS = new Set(['player', 'game', 'training', 'sheet', 'plan', 'quiz', 'bogenEx']);
const MAX_ITEMS = 3000, MAX_DATA = 200000, PAGE = 1500;
let schemaReady = false;

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  return { ok: !allowed.length || allowed.includes(origin), h: {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || '*'),
    'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' } };
}
const json = (o, s, h) => new Response(JSON.stringify(o), { status: s, headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
async function hash(code) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('boule:' + code));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env) {
    const { ok, h } = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    // Wer die Server-Adresse im Browser öffnet, landet in der App
    if (req.method === 'GET' || req.method === 'HEAD') return Response.redirect('https://rsab19630401.github.io/boule/', 302);
    if (req.method !== 'POST') return new Response('Nur POST', { status: 405, headers: h });
    if (!ok) return json({ error: 'Origin nicht erlaubt' }, 403, h);
    if (!env.DB) return json({ error: 'Datenbank nicht verbunden (Bindung DB fehlt)' }, 500, h);
    if (!schemaReady) { await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))); schemaReady = true; }

    let b; try { b = await req.json(); } catch { return json({ error: 'Ungültiges JSON' }, 400, h); }
    const code = String(b.code || '').trim();
    if (code.length < 8 || code.length > 100) return json({ error: 'Der Gruppen-Code muss mindestens 8 Zeichen haben.' }, 400, h);
    const grp = await hash(code);
    const known = await env.DB.prepare('SELECT 1 FROM groups WHERE grp = ?').bind(grp).first();

    if (b.op === 'create') {
      if (known) return json({ error: 'Diese Gruppe gibt es schon – einfach verbinden.' }, 409, h);
      await env.DB.prepare('INSERT INTO groups (grp, created) VALUES (?, ?)').bind(grp, Date.now()).run();
      return json({ ok: true }, 200, h);
    }
    if (b.op !== 'sync') return json({ error: 'Unbekannte Aktion' }, 400, h);
    if (!known) return json({ error: 'Gruppe unbekannt – Code prüfen oder neue Gruppe anlegen.' }, 404, h);

    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length > MAX_ITEMS) return json({ error: 'Zu viele Änderungen auf einmal' }, 413, h);
    const now = Date.now() * 1000; // seq: Mikrosekunden-Raster, je Eintrag eindeutig
    const st = [];
    for (const [n, it] of items.entries()) {
      if (!it || !KINDS.has(it.kind) || typeof it.id !== 'string' || !it.id || it.id.length > 80) continue;
      const data = it.del ? null : JSON.stringify(it.data ?? null);
      if (data && data.length > MAX_DATA) continue;
      st.push(env.DB.prepare('INSERT INTO items (grp, kind, id, del, data, seq) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (grp, kind, id) DO UPDATE SET del = excluded.del, data = excluded.data, seq = excluded.seq')
        .bind(grp, it.kind, it.id, it.del ? 1 : 0, data, now + n));
    }
    for (let i = 0; i < st.length; i += 50) await env.DB.batch(st.slice(i, i + 50));

    const since = Number(b.since) || 0;
    const rows = (await env.DB.prepare('SELECT kind, id, del, data, seq FROM items WHERE grp = ? AND seq > ? ORDER BY seq LIMIT ?').bind(grp, since, PAGE + 1).all()).results || [];
    const more = rows.length > PAGE, page = rows.slice(0, PAGE);
    return json({ now: now - 10000000, more, cursor: more ? page[page.length - 1].seq : null, written: st.length,
      items: page.map(r => ({ kind: r.kind, id: r.id, del: r.del, data: r.del ? null : JSON.parse(r.data) })) }, 200, h);
  },
};
