import { neon } from '@neondatabase/serverless';
import { createHash } from 'node:crypto';

// The bot's brain: forwards a Gemini request using the server's free key.
// Only families that already sync here may use it, so strangers can't burn the free quota.
const sql = neon(process.env.DATABASE_URL);
const ORIGIN = 'https://ranmaman1-beep.github.io';
const FALLBACK = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
// thinkingLevel שייך למודל הראשי, ובמודל אחר הוא עלול להחזיר שגיאה
const withoutThinking = body => { const c = Object.assign({}, body.generationConfig); delete c.thinkingConfig; return Object.assign({}, body, { generationConfig: c }); };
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
    // המודל הראשי עמוס / נגמרה המכסה / איטי: עוברים למודל הגיבוי (מכסה נפרדת, מהיר יותר)
    const chain = [model, ...FALLBACK.filter(m => m !== model)];
    let r, text;
    for (let i = 0; i < chain.length; i++) {
      const body = chain[i] === model ? b.body : withoutThinking(b.body);
      try {
        r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + chain[i] + ':generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(i < chain.length - 1 ? 14000 : 20000)
        });
        text = await r.text();
      } catch (e) { console.error('gemini', chain[i], e.name); r = null; continue; }
      if (r.ok) break;
      console.error('gemini', chain[i], r.status, text.slice(0, 300));
      if (![429, 500, 503, 504].includes(r.status)) break;
    }
    if (!r) return res.status(504).json({ error: 'slow' });
    res.setHeader('Content-Type', 'application/json');
    return res.status(r.status === 400 || r.status === 403 || r.status === 503 ? 502 : r.status).send(text);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'brain' });
  }
}
