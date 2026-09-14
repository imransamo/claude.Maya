// ─────────────────────────────────────────────────────────────────────────────
// store.js — runtime state. In-memory (fast, zero-config, works on one Railway
// instance). For durability across redeploys, wire Supabase at the marked points
// (schema in supabase-schema.sql). The shape returned by snapshot() is exactly
// what the frontend renders, so the UI never has to know where data came from.
// ─────────────────────────────────────────────────────────────────────────────
import crypto from 'crypto';
import { TEMPLATES, TAG_TO_COL } from './templates.js';

const COLORS = ['#E0A94E', '#54BE93', '#7C9CF0', '#E96B52', '#C792E0'];

// Display-only defaults for a newly created agent. Set these per brand in the
// environment; never hardcode a real number here.
const AGENT_NUMBER = process.env.AGENT_NUMBER || '';
const MANAGER_PHONE = process.env.MANAGER_PHONE || '';
const uid = () => crypto.randomBytes(8).toString('hex');
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');

// users: id -> {id,name,email,passHash, agentIds:[]}
// agents: id -> agent object (see makeAgent)
const users = new Map();
const agents = new Map();

function makeAgent(ownerId, industry, overrides = {}) {
  const t = TEMPLATES[industry];
  if (!t) throw new Error('unknown industry: ' + industry);
  const id = uid();
  // Build conversations from the template seed
  const conversations = t.seedConvos.map((c, i) => ({
    id: uid(),
    name: c.name,
    phone: '+92 3' + (10 + i) + ' ' + (1000000 + i * 137).toString().slice(0, 7),
    color: COLORS[i % COLORS.length],
    tag: c.tag,
    needsHuman: !!c.needsHuman,
    takenOver: false,
    last: c.last,
    suggest: c.suggest || '',
    pipelineCol: c.col,
    amt: c.amt, desc: c.desc,
    messages: c.msgs.map(([s, m]) => ({
      sender: s === 'them' ? 'them' : 'us',
      byAI: s === 'ai',
      text: m,
      ts: Date.now()
    }))
  }));
  // Extra pipeline-only cards (no live conversation thread)
  const extraCards = (t.extraCards || []).map(([col, who, amt, desc]) => ({
    col, who, amt, desc, src: 'WhatsApp'
  }));
  const agent = {
    id, ownerId, industry,
    name: overrides.name || t.name,
    number: overrides.number || AGENT_NUMBER,
    // live editable knowledge (deep copy)
    knowledge: JSON.parse(JSON.stringify(t.knowledge)),
    system: t.system,
    settings: {
      managerPhone: MANAGER_PHONE,
      hourlySummary: true,
      escalateAngry: true,
      voiceInbound: false,
      voiceOutbound: false
    },
    conversations,
    extraCards
  };
  agents.set(id, agent);
  return agent;
}

// ── snapshot(agentId): the render-ready object the frontend consumes ──────────
function snapshot(agentId) {
  const a = agents.get(agentId);
  if (!a) return null;
  const t = TEMPLATES[a.industry];

  const list = a.conversations.map(c => ({
    id: c.id, n: c.name, c: c.color, t: 'now', p: c.last,
    tag: c.needsHuman ? 'human' : (c.tag === 'LEAD' ? 'lead' : 'ai'),
    tt: c.needsHuman ? 'NEEDS YOU' : (c.tag === 'LEAD' ? 'LEAD' : 'AI')
  }));

  // pipeline columns with cards
  const cols = t.cols.map((nm, ci) => ({ n: nm, items: [] }));
  a.conversations.forEach(c => {
    const ci = c.pipelineCol ?? (TAG_TO_COL[c.tag] ?? 0);
    if (cols[ci]) cols[ci].items.push({ w: c.name, a: c.amt || '', d: c.desc || c.last, src: 'WhatsApp' });
  });
  a.extraCards.forEach(ec => {
    const ci = t.cols.indexOf(ec.col);
    if (ci >= 0) cols[ci].items.push({ w: ec.who, a: ec.amt, d: ec.desc, src: ec.src });
  });

  const first = a.conversations[0];
  return {
    id: a.id, name: a.name, ico: t.ico, cap: t.cap, num: a.number,
    pipeWord: t.pipeWord, navPipe: t.navPipe, funnelTitle: t.funnelTitle,
    chartSub: t.chartSub, peakHour: t.peakHour,
    convos: t.kpis[0][1], auto: t.kpis[1] ? '91%' : '90%',
    list,
    // first conversation pre-opened
    thread: first ? first.messages.map(m => ({ s: m.sender === 'them' ? 'them' : 'us', ai: m.byAI ? 1 : 0, m: m.text, t: 'now' })) : [],
    suggest: first ? first.suggest : '',
    cols,
    kpis: t.kpis, funnel: t.funnel, seg: t.seg,
    knowledge: a.knowledge,
    settings: a.settings
  };
}

function conversation(agentId, convId) {
  const a = agents.get(agentId); if (!a) return null;
  const c = a.conversations.find(x => x.id === convId); if (!c) return null;
  return {
    id: c.id, name: c.name, phone: c.phone, color: c.color,
    takenOver: c.takenOver, suggest: c.suggest,
    thread: c.messages.map(m => ({ s: m.sender === 'them' ? 'them' : 'us', ai: m.byAI ? 1 : 0, m: m.text, t: 'now' }))
  };
}

export const Store = {
  hash, uid, COLORS,
  // auth
  createUser(name, email, password) {
    email = email.toLowerCase().trim();
    if ([...users.values()].some(u => u.email === email)) return { error: 'Email already registered' };
    const id = uid();
    const u = { id, name, email, passHash: hash(password), agentIds: [] };
    users.set(id, u);
    // every new account gets one starter agent (cafe) so the dashboard is never empty
    const a = makeAgent(id, 'cafe');
    u.agentIds.push(a.id);
    return { user: u };
  },
  login(email, password) {
    email = email.toLowerCase().trim();
    const u = [...users.values()].find(x => x.email === email);
    if (!u || u.passHash !== hash(password)) return { error: 'Wrong email or password' };
    return { user: u };
  },
  getUser: (id) => users.get(id),

  // agents
  listAgents(userId) {
    const u = users.get(userId); if (!u) return [];
    return u.agentIds.map(id => {
      const a = agents.get(id); const t = TEMPLATES[a.industry];
      return { id: a.id, name: a.name, industry: a.industry, ico: t.ico, cap: t.cap };
    });
  },
  addAgent(userId, industry, name) {
    const u = users.get(userId); if (!u) return null;
    const a = makeAgent(userId, industry, { name });
    u.agentIds.push(a.id);
    return { id: a.id, name: a.name, industry };
  },
  ownsAgent(userId, agentId) {
    const a = agents.get(agentId); return a && a.ownerId === userId;
  },

  snapshot, conversation,

  // edit knowledge → instantly changes agent behaviour
  saveKnowledge(agentId, knowledge) {
    const a = agents.get(agentId); if (!a) return false;
    a.knowledge = knowledge; return true;
  },
  saveSettings(agentId, settings) {
    const a = agents.get(agentId); if (!a) return false;
    a.settings = { ...a.settings, ...settings }; return true;
  },

  // human takeover toggle
  toggleTakeover(agentId, convId) {
    const a = agents.get(agentId); if (!a) return null;
    const c = a.conversations.find(x => x.id === convId); if (!c) return null;
    c.takenOver = !c.takenOver; return c.takenOver;
  },

  // append a message (used by webhook + manual reply + simulator)
  appendMessage(agentId, convId, sender, text, byAI = false) {
    const a = agents.get(agentId); if (!a) return null;
    let c = a.conversations.find(x => x.id === convId);
    if (!c) return null;
    c.messages.push({ sender, byAI, text, ts: Date.now() });
    if (sender === 'them') c.last = text;
    return c;
  },

  // create or fetch a conversation by phone (webhook entry point)
  upsertConversationByPhone(agentId, phone, name) {
    const a = agents.get(agentId); if (!a) return null;
    let c = a.conversations.find(x => x.phone === phone);
    if (!c) {
      c = {
        id: uid(), name: name || phone, phone, color: COLORS[a.conversations.length % COLORS.length],
        tag: 'AI', needsHuman: false, takenOver: false, last: '', suggest: '',
        pipelineCol: 0, amt: '', desc: '', messages: []
      };
      a.conversations.unshift(c);
    }
    return c;
  },

  setConversationTag(agentId, convId, tag) {
    const a = agents.get(agentId); if (!a) return;
    const c = a.conversations.find(x => x.id === convId); if (!c) return;
    c.tag = tag;
    c.needsHuman = (tag === 'COMPLAINT' || tag === 'CALLBACK');
    c.pipelineCol = TAG_TO_COL[tag] ?? 0;
  },

  getAgentRaw: (id) => agents.get(id),
  templateOf: (id) => { const a = agents.get(id); return a ? TEMPLATES[a.industry] : null; }
};
