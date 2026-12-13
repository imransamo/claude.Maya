// ─────────────────────────────────────────────────────────────────────────────
// server.js — the whole backend in one file.
// ─────────────────────────────────────────────────────────────────────────────
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { Store } from './store.js';
import { generateReply, sendWhatsApp } from './engine.js';
import { INDUSTRY_ORDER, TEMPLATES } from './templates.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(cookieParser());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const COOKIE = 'maya_session';
const sign = (u) => jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '30d' });

// ── auth middleware ──────────────────────────────────────────────────────────
function auth(req, res, next) {
  const tok = req.cookies[COOKIE];
  if (!tok) return res.status(401).json({ error: 'Not logged in' });
  try {
    const { id } = jwt.verify(tok, JWT_SECRET);
    const u = Store.getUser(id);
    if (!u) return res.status(401).json({ error: 'Session expired' });
    req.user = u; next();
  } catch { return res.status(401).json({ error: 'Bad session' }); }
}
// ensure the requested agentId belongs to the logged-in user
function ownAgent(req, res, next) {
  const agentId = req.query.agentId || req.body.agentId || req.params.agentId;
  if (!agentId || !Store.ownsAgent(req.user.id, agentId))
    return res.status(404).json({ error: 'Agent not found' });
  req.agentId = agentId; next();
}

// ── AUTH ROUTES ────────────────────────────────────────────────────────────
app.post('/api/auth/signup', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const r = Store.createUser(name, email, password);
  if (r.error) return res.status(400).json(r);
  res.cookie(COOKIE, sign(r.user), { httpOnly: true, sameSite: 'lax', maxAge: 2592000000 });
  res.json({ name: r.user.name, email: r.user.email });
});
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const r = Store.login(email, password);
  if (r.error) return res.status(400).json(r);
  res.cookie(COOKIE, sign(r.user), { httpOnly: true, sameSite: 'lax', maxAge: 2592000000 });
  res.json({ name: r.user.name, email: r.user.email });
});
app.post('/api/auth/logout', (req, res) => { res.clearCookie(COOKIE); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json({ name: req.user.name, email: req.user.email }));

// ── AGENTS ─────────────────────────────────────────────────────────────────
app.get('/api/industries', (req, res) =>
  res.json(INDUSTRY_ORDER.map(k => ({ key: k, name: TEMPLATES[k].name, ico: TEMPLATES[k].ico, cap: TEMPLATES[k].cap }))));
app.get('/api/agents', auth, (req, res) => res.json(Store.listAgents(req.user.id)));
app.post('/api/agents', auth, (req, res) => {
  const { industry, name } = req.body;
  if (!TEMPLATES[industry]) return res.status(400).json({ error: 'Unknown industry' });
  res.json(Store.addAgent(req.user.id, industry, name));
});

// ── DASHBOARD DATA (the render-ready snapshot) ───────────────────────────────
app.get('/api/snapshot', auth, ownAgent, (req, res) => {
  const s = Store.snapshot(req.agentId);
  if (!s) return res.status(404).json({ error: 'Not found' });
  res.json(s);
});
app.get('/api/conversation/:id', auth, (req, res) => {
  // find which of the user's agents owns this conversation
  for (const a of Store.listAgents(req.user.id)) {
    const c = Store.conversation(a.id, req.params.id);
    if (c) return res.json(c);
  }
  res.status(404).json({ error: 'Not found' });
});

// ── ACTIONS ──────────────────────────────────────────────────────────────────
app.post('/api/takeover', auth, ownAgent, (req, res) => {
  const v = Store.toggleTakeover(req.agentId, req.body.convId);
  res.json({ takenOver: v });
});
app.post('/api/reply', auth, ownAgent, async (req, res) => {
  const { convId, text } = req.body;
  Store.appendMessage(req.agentId, convId, 'us', text, false);
  const a = Store.getAgentRaw(req.agentId);
  const c = a.conversations.find(x => x.id === convId);
  if (c) await sendWhatsApp(c.phone, text);
  res.json({ ok: true });
});
app.put('/api/knowledge', auth, ownAgent, (req, res) => {
  Store.saveKnowledge(req.agentId, req.body.knowledge);
  res.json({ ok: true });
});
app.put('/api/settings', auth, ownAgent, (req, res) => {
  Store.saveSettings(req.agentId, req.body.settings);
  res.json({ ok: true });
});
app.post('/api/broadcast', auth, ownAgent, (_req, res) => {
  res.status(501).json({ error: 'Automated marketing broadcasts are disabled.' });
});

// ── DEV SIMULATOR — fake an inbound WhatsApp message so you can demo the live
//    inbox + pipeline updating, with no WhatsApp connected. Great for sales.
app.post('/api/simulate', auth, ownAgent, async (req, res) => {
  const { convId, text } = req.body;
  const a = Store.getAgentRaw(req.agentId);
  const c = a.conversations.find(x => x.id === convId) || a.conversations[0];
  if (!c) return res.status(404).json({ error: 'No conversation' });
  Store.appendMessage(req.agentId, c.id, 'them', text, false);
  if (c.takenOver) return res.json({ paused: true }); // human is driving
  const out = await generateReply({
    system: a.system, knowledge: a.knowledge,
    history: c.messages.slice(-8), incoming: text, botId: req.agentId, customer: c.phone
  });
  if (out.throttled) return res.status(429).json({ error: 'Chat limit reached. Try again shortly.' });
  Store.appendMessage(req.agentId, c.id, 'us', out.reply, true);
  if (out.tag) Store.setConversationTag(req.agentId, c.id, out.tag);
  await sendWhatsApp(c.phone, out.reply);
  res.json({ reply: out.reply, tag: out.tag, demo: out.demo });
});

// ── META WHATSAPP WEBHOOK ────────────────────────────────────────────────────
app.get('/webhook', (req, res) => {
  const verify = process.env.META_VERIFY_TOKEN || 'maya-verify';
  if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === verify)
    return res.send(req.query['hub.challenge']);
  res.sendStatus(403);
});
app.post('/webhook', async (req, res) => {
  res.sendStatus(200); // ack fast
  try {
    const entry = req.body?.entry?.[0]?.changes?.[0]?.value;
    const msg = entry?.messages?.[0];
    if (!msg || msg.type !== 'text') return;
    const from = msg.from;                 // customer phone
    const text = msg.text.body;
    const name = entry?.contacts?.[0]?.profile?.name || from;
    const phoneId = entry?.metadata?.phone_number_id;

    // route to the agent whose number matches this phone_number_id
    const agentId = findAgentByPhoneId(phoneId);
    if (!agentId) { console.warn('No agent for phone_number_id', phoneId); return; }

    const c = Store.upsertConversationByPhone(agentId, '+' + from, name);
    Store.appendMessage(agentId, c.id, 'them', text, false);
    if (c.takenOver) return; // human is handling this chat

    const a = Store.getAgentRaw(agentId);
    const out = await generateReply({
      system: a.system, knowledge: a.knowledge,
      history: c.messages.slice(-8), incoming: text, botId: agentId, customer: from
    });
    if (out.throttled) return;
    Store.appendMessage(agentId, c.id, 'us', out.reply, true);
    if (out.tag) Store.setConversationTag(agentId, c.id, out.tag);
    await sendWhatsApp(from, out.reply);
  } catch (e) { console.error('webhook error', e.message); }
});

// map a Meta phone_number_id -> agentId. In production store this per agent in
// Settings; here we attach it to the agent.number for the demo.
const PHONE_MAP = {};
export function registerPhoneId(phoneId, agentId) { PHONE_MAP[phoneId] = agentId; }
function findAgentByPhoneId(phoneId) {
  return PHONE_MAP[phoneId] || Object.values(PHONE_MAP)[0] || null;
}

// ── STATIC ───────────────────────────────────────────────────────────────────
app.use(express.static(join(__dirname, '..', 'public')));
app.get('/health', (req, res) => res.json({ ok: true, mode: process.env.ANTHROPIC_API_KEY ? 'live' : 'demo' }));

const PORT = process.env.PORT || 3000;

// seed a demo account on boot so the dashboard is never empty
import('./seed.js').then(m => m.seed && m.seed()).catch(() => {});

app.listen(PORT, () => console.log(`🚀 Maya console on :${PORT}  (mode: ${process.env.ANTHROPIC_API_KEY ? 'live Claude' : 'demo'})`));
