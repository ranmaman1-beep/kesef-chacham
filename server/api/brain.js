import { neon } from '@neondatabase/serverless';
import { createHash } from 'node:crypto';

// The bot's brain: forwards a Gemini request using the server's free key.
// Only families that already sync here may use it, so strangers can't burn the free quota.
const sql = neon(process.env.DATABASE_URL);
const ORIGIN = 'https://ranmaman1-beep.github.io';
const hid = h => createHash('sha256').update(h).digest('hex');

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body || {};
  if (typeof b.h !== 'string' || !/^[0-9a-f]{32,128}$/.test(b.h)) return res.status(400).json({ error: 'bad code' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'no key' });
  if (!b.body || typeof b.body !== 'object' || JSON.stringify(b.body).length > 300000) return res.status(400).json({ error: 'bad body' });
  const model = typeof b.model === 'string' && /^[a-z0-9.-]{3,60}$/.test(b.model) ? b.model : 'gemini-3.5-flash';
  try {
    const known = await sql`select 1 from docs where household = ${hid(b.h)} limit 1`;
    if (!known.length) return res.status(403).json({ error: 'unknown family' });
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(b.body), signal: AbortSignal.timeout(25000)
    });
    const text = await r.text();
    if (!r.ok) console.error('gemini', r.status, text.slice(0, 300));
    res.setHeader('Content-Type', 'application/json');
    return res.status(r.status === 400 || r.status === 403 ? 502 : r.status).send(text);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'brain' });
  }
}
