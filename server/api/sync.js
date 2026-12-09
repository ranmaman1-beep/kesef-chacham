import { neon } from '@neondatabase/serverless';
import { createHash } from 'node:crypto';

const sql = neon(process.env.DATABASE_URL);
const ORIGIN = 'https://ranmaman1-beep.github.io';
// the family code itself is never stored, only its hash; it travels only in POST bodies, never in URLs
const hid = h => createHash('sha256').update(h).digest('hex');
const okKey = k => typeof k === 'string' && /^[a-z0-9\/-]{1,40}$/i.test(k);

// POST {h} -> {docs:[{k,json}]}   POST {h, docs:[{k,json}]} -> upsert
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body || {};
  if (typeof b.h !== 'string' || !/^[0-9a-f]{32,128}$/.test(b.h)) return res.status(400).json({ error: 'bad code' });
  const id = hid(b.h);
  try {
    if (b.docs === undefined) {
      const rows = await sql`select k, json from docs where household = ${id}`;
      return res.status(200).json({ docs: rows });
    }
    const docs = b.docs;
    if (!Array.isArray(docs) || docs.length > 100 || !docs.every(d => d && okKey(d.k) && typeof d.json === 'string'))
      return res.status(400).json({ error: 'bad docs' });
    for (const d of docs)
      await sql`insert into docs (household, k, json) values (${id}, ${d.k}, ${d.json})
                on conflict (household, k) do update set json = excluded.json, updated_at = now()`;
    return res.status(200).json({ ok: true, n: docs.length });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'db' });
  }
}
