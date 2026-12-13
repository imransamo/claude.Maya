// ─────────────────────────────────────────────────────────────────────────────
// engine.js — turns an inbound message into a reply + a tag.
// Uses Claude when ANTHROPIC_API_KEY is set; otherwise returns a contextual
// canned reply so the product demos fully offline.
// ─────────────────────────────────────────────────────────────────────────────
const MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-4-5-20251001';
const KEY = process.env.ANTHROPIC_API_KEY || '';

const chatBursts = new Map();
function allowChat(botId, customer) {
  const now = Date.now();
  for (const [key, bucket] of chatBursts) {
    if (bucket.expires <= now) chatBursts.delete(key);
  }
  const keys = [`bot:${botId}`, `chat:${botId}:${customer}`];
  const buckets = keys.map(key => chatBursts.get(key) || { count: 0, expires: now + 60000 });
  if (buckets[0].count >= 20 || buckets[1].count >= 5) return false;
  keys.forEach((key, i) => {
    buckets[i].count++;
    chatBursts.set(key, buckets[i]);
  });
  return true;
}
function boundedChat(system, history, incoming) {
  if (typeof incoming !== 'string' || Buffer.byteLength(incoming) > 6000) return null;
  let remaining = 24000 - Buffer.byteLength(system) - Buffer.byteLength(incoming) - 128;
  if (remaining < 0) return null;
  const messages = [{ role: 'user', content: incoming }];
  for (const message of history.slice(-15).reverse()) {
    if (typeof message.content !== 'string') break;
    remaining -= Buffer.byteLength(message.content) + 64;
    if (remaining < 0) break;
    messages.unshift(message);
  }
  return messages;
}

const TAGS = ['ORDER', 'APPT', 'JOB', 'LEAD', 'COMPLAINT', 'CALLBACK'];

function extractTag(text) {
  const m = text.match(/\[TAG:([A-Z]+)\]/);
  if (m && TAGS.includes(m[1])) return m[1];
  return null;
}
function stripTag(text) {
  return text.replace(/\[TAG:[A-Z]+\]/g, '').trim();
}

// knowledge array -> a compact text block appended to the system prompt
function knowledgeBlock(knowledge) {
  if (!Array.isArray(knowledge)) return '';
  return knowledge.map(k =>
    `${k.t}\n` + (k.f || []).map(f => `  ${f[0]}: ${f[1]}`).join('\n')
  ).join('\n');
}

export async function generateReply({ system, knowledge, history, incoming, botId, customer }) {
  if (typeof incoming !== "string" || !incoming.trim() || Buffer.byteLength(incoming) > 6000) {
    return { reply: "Please send a short text message so I can help.", tag: null, demo: !KEY };
  }
  if (!allowChat(botId, customer)) return { reply: "", tag: null, throttled: true };
  const fullSystem = `${system}\n\n--- BUSINESS KNOWLEDGE (always honour this) ---\n${knowledgeBlock(knowledge)}`;

  if (!KEY) {
    // ── DEMO MODE ──────────────────────────────────────────────────────────
    const lower = incoming.toLowerCase();
    let reply, tag = null;
    if (/menu|rate|price|charge|kitna|kharcha/.test(lower)) {
      reply = 'Zaroor! Main aap ko abhi details bhejta hoon. Aap kya order/book karna chahenge?';
      tag = 'LEAD';
    } else if (/order|book|chahiye|karwani|appointment/.test(lower)) {
      reply = 'Bilkul — main ye aap ke liye confirm kar deta hoon. Aap ka naam aur address/time bata dein please. 👍';
      tag = 'ORDER';
    } else if (/ghalat|complaint|kharab|bura|refund/.test(lower)) {
      reply = 'Bohat maazrat. 🙏 Main manager ko abhi inform kar raha hoon, woh aap se contact karenge.';
      tag = 'COMPLAINT';
    } else if (/call|baat|urgent|emergency/.test(lower)) {
      reply = 'Samajh gaya — main aap ki call set karwata hoon, staff foran contact karega. 📞';
      tag = 'CALLBACK';
    } else {
      reply = 'Assalam o Alaikum! 😊 Main aap ki kaise madad kar sakta hoon?';
    }
    return { reply, tag, demo: true };
  }

  // ── LIVE CLAUDE ──────────────────────────────────────────────────────────
  const messages = boundedChat(fullSystem,
    history.slice(-15).map(m => ({ role: m.sender === 'them' ? 'user' : 'assistant', content: m.text })),
    incoming);
  if (!messages) return { reply: 'Please send a shorter text message so I can help.', tag: null, demo: false };
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
      headers: {
        'content-type': 'application/json',
        'x-api-key': KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, system: fullSystem, messages })
    });
    const data = await r.json();
    const raw = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim()
      || 'Maaf kijiye, main abhi reply nahi de paya. Dobara koshish karein.';
    return { reply: stripTag(raw), tag: extractTag(raw), demo: false };
  } catch (e) {
    console.error('Claude error:', e.message);
    return { reply: 'Maaf kijiye, technical issue. Thori dair baad try karein.', tag: null, demo: false };
  }
}

// Send a WhatsApp message via Meta Cloud API (no-op if not configured)
export async function sendWhatsApp(toPhone, text) {
  const PHONE_ID = process.env.META_PHONE_NUMBER_ID;
  const TOKEN = process.env.META_ACCESS_TOKEN;
  const VER = process.env.META_API_VERSION || 'v21.0';
  if (!PHONE_ID || !TOKEN) { console.log(`[demo send → ${toPhone}] ${text}`); return; }
  try {
    await fetch(`https://graph.facebook.com/${VER}/${PHONE_ID}/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: toPhone.replace(/\D/g, ''), text: { body: text } })
    });
  } catch (e) { console.error('Meta send error:', e.message); }
}
