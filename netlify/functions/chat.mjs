// Netlify handler (Functions v2). Same behaviour as api/chat.js, served at /api/chat.
import { BASE, MODEL, HOST, retrieve, isLive, cleanMessages, callModel, limited } from '../../lib/chat-core.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async (req) => {
  if (req.method === 'GET') { const live = await isLive(); return json({ live, model: live ? MODEL : null, host: live ? HOST : null }); }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const ip = req.headers.get('x-nf-client-connection-ip') || (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
  const body = await req.json().catch(() => ({}));
  const clean = cleanMessages(body.messages);
  const last = clean.filter((m) => m.role === 'user').pop();
  if (!last) return json({ error: 'no question' }, 400);
  if (limited(ip)) return json({ answer: 'Too many questions in a minute. Try again shortly, or read /llms-full.txt.' }, 429);
  if (!BASE) return json({ answer: retrieve(last.content) });
  try {
    const up = await callModel(clean);
    if (!up.ok || !up.body) throw new Error(`upstream ${up.status}`);
    return new Response(up.body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
  } catch {
    return json({ answer: retrieve(last.content) });
  }
};

export const config = { path: '/api/chat' };
