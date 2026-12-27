// Vercel handler. Proxies to YOUR self-hosted OpenAI-compatible model, falls back to retrieval.
import { BASE, MODEL, HOST, retrieve, isLive, cleanMessages, callModel, limited } from '../lib/chat-core.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') { const live = await isLive(); return res.status(200).json({ live, model: live ? MODEL : null, host: live ? HOST : null }); }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  const clean = cleanMessages(req.body?.messages);
  const last = clean.filter((m) => m.role === 'user').pop();
  if (!last) return res.status(400).json({ error: 'no question' });
  if (limited(ip)) return res.status(429).json({ answer: 'Too many questions in a minute. Try again shortly, or read /llms-full.txt.' });
  if (!BASE) return res.status(200).json({ answer: retrieve(last.content) });
  try {
    const up = await callModel(clean);
    if (!up.ok || !up.body) throw new Error(`upstream ${up.status}`);
    res.setHeader('Content-Type', 'text/event-stream');
    for await (const c of up.body) res.write(c);
    return res.end();
  } catch {
    if (res.headersSent) return res.end();
    return res.status(200).json({ answer: retrieve(last.content) });
  }
}
