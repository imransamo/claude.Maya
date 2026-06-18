# Maya Console

A multi-vertical WhatsApp AI-agent console. One product that sells to cafés,
dentists, real-estate agents, plumbers, clinics, and banks — the whole dashboard
relabels itself per industry (Orders → Appointments → Viewings → Jobs → Requests).

Runs **fully out of the box in demo mode** — no API keys, no database. Add keys to
go live. See `DEPLOY.md` for the 3-stage deploy.

## Run it

```bash
npm install
npm start        # http://localhost:3000
```

Log in with **demo@maya.app / demo1234** (or sign up). The demo account comes
with one agent per industry.

## What's inside

| View | What it does |
|------|--------------|
| **Inbox** | Live conversations, AI/needs-you/lead tags, **Take over** to pause the AI, agent's suggested reply. The bottom "Simulate a customer message" box fakes an inbound WhatsApp so you can demo the live agent without a connected number. |
| **Pipeline** | Kanban whose columns relabel per industry, fed by the tags the agent emits. |
| **Insights** | Money-mapped KPIs, conversations-by-hour chart, conversion funnel. |
| **Knowledge** | Self-serve editor — change hours/prices/tone and the agent updates instantly, no redeploy. |
| **Broadcast** | Compose a template campaign to a segment, with a live phone preview. |
| **Settings** | Channels (incl. the WhatsApp voice-calls beta toggle), handoff rules, alerts. |

## Structure

```
src/
  server.js      Express: auth, tenant-scoped API, Meta webhook, /api/simulate
  store.js       Runtime state (in-memory; Supabase swap point documented inside)
  engine.js      Claude reply + tag detection (canned replies when no API key)
  templates.js   The 6 verticals — add an industry here, nothing else changes
  seed.js        Seeds the demo account
public/
  index.html     The whole dashboard frontend (no build step)
supabase-schema.sql   Optional durable storage
.env.example          All config; app runs without any of it
DEPLOY.md             Step-by-step Railway + Claude + Meta
```

## Going live (short version)

1. Deploy to Railway, set `JWT_SECRET`. → live in demo mode.
2. Add `ANTHROPIC_API_KEY`. → real AI replies.
3. Add `META_*` vars + point Meta's webhook at `/webhook`. → real WhatsApp.

Full instructions in `DEPLOY.md`.
