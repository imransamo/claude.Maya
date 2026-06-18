# Deploying Maya Console

Three stages. Stage 1 gets it live on the internet in ~10 minutes (demo mode).
Stage 2 connects Claude so replies are real. Stage 3 connects WhatsApp.

---

## Stage 1 — Get it live on Railway (10 min)

1. Push this folder to a new **GitHub** repo (or drag-drop into Railway).
2. Go to **railway.app → New Project → Deploy from GitHub repo** and pick it.
3. Railway auto-detects Node. It runs `npm install` then `npm start`. No build config needed.
4. Under **Variables**, add:
   - `JWT_SECRET` = any long random string (mash the keyboard, 40+ chars).
5. Open the generated URL. You'll see the login screen.
   - Log in with **demo@maya.app / demo1234**, or sign up fresh.
6. It works end-to-end right now in **demo mode** — the inbox, pipeline, insights,
   knowledge editor, and the **"Simulate a customer message"** box at the bottom of
   the inbox all function. Use that simulate box to demo the live agent to clients
   without WhatsApp connected.

> ⚠️ Demo-mode data lives in memory and resets when Railway redeploys. That's fine
> for demos. For permanent data, do the Supabase step at the bottom.

---

## Stage 2 — Real AI replies (Claude)

1. Get a key at **console.anthropic.com → API Keys**.
2. In Railway Variables, add:
   - `ANTHROPIC_API_KEY` = your `sk-ant-...` key
   - `CLAUDE_MODEL` = `claude-haiku-4-5-20251001` (cheapest/fastest; right for this)
3. Redeploy. The header status flips from *demo* to *live Claude*. Now the simulate
   box and the WhatsApp webhook generate genuine replies using each agent's
   Knowledge tab as context.

---

## Stage 3 — Connect WhatsApp (Meta Cloud API)

You already did this for your existing agent, so this is familiar.

1. In your **Meta Developer app → WhatsApp → API Setup**, copy:
   - **Phone number ID** → Railway var `META_PHONE_NUMBER_ID`
   - **Access token** (use a permanent System User token for production) → `META_ACCESS_TOKEN`
2. Add `META_VERIFY_TOKEN` = any string you choose (e.g. `maya-verify`).
3. In Meta → **Configuration → Webhook**:
   - Callback URL: `https://YOUR-RAILWAY-URL/webhook`
   - Verify token: the same string as `META_VERIFY_TOKEN`
   - Subscribe to the **messages** field.
4. Message your WhatsApp number. The reply appears in the **Inbox**, the card
   lands in the **Pipeline**, and tags (ORDER/LEAD/etc.) route automatically.

> **Routing note:** the webhook routes by Meta `phone_number_id`. With one number
> this just works. For multiple clients, store each client's `phone_number_id`
> against their agent (the `meta_phone_id` column in the Supabase schema) so each
> number hits the right agent.

---

## Optional — Durable storage (Supabase)

The app runs without it. When you want data to survive redeploys:

1. Supabase → **SQL Editor** → paste `supabase-schema.sql` → Run.
2. Wire the functions in `src/store.js` (createUser, addAgent, appendMessage, etc.)
   to read/write those tables instead of the in-memory Maps. `store.js` is the only
   file you touch — the API and UI don't change because `snapshot()` returns the
   same shape either way.

---

## Adding the calling channel (beta)

The **Settings → WhatsApp voice calls** toggle is wired in the UI and saved per
agent. Turning it on does not by itself place calls — Meta's **WhatsApp Business
Calling API** is rolled out in stages and availability depends on your number's
region and your BSP/Meta partnership. Before building the voice pipeline:

1. Confirm eligibility for your number with a BSP (respond.io, Twilio, Voximplant)
   or your Meta account manager — **Pakistan eligibility is the open question.**
2. Once eligible, the voice path reuses everything here: call audio →
   speech-to-text (Whisper) → the SAME agent `system` + `knowledge` already in this
   app → text-to-speech (ElevenLabs for Urdu) → back into the call. The agent's
   "brain" is shared between chat and voice, so you don't rebuild it.

---

## Local development

```bash
npm install
npm start          # http://localhost:3000  (demo mode, demo@maya.app / demo1234)
```
Set the same env vars in a local `.env` to test live AI / WhatsApp.
