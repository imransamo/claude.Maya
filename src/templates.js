// ─────────────────────────────────────────────────────────────────────────────
// templates.js — one object per vertical. Adding a new industry = adding an
// entry here. Nothing else in the codebase needs to change. This is what makes
// onboarding a new client take minutes instead of a deploy.
// ─────────────────────────────────────────────────────────────────────────────

export const INDUSTRY_ORDER = ['cafe', 'dental', 'realestate', 'plumber', 'clinic', 'bank'];

// "tags" = the labels the AI engine emits per message; they map a conversation
// to a pipeline column. "cols" = the pipeline stages (relabeled per vertical).
export const TEMPLATES = {
  cafe: {
    name: 'Matka Chai', ico: '☕', cap: 'CAFÉ',
    pipeWord: 'order', navPipe: 'Orders', funnelTitle: 'Order funnel',
    chartSub: "Late-night peak — your agent never sleeps through the 11 PM rush", peakHour: 11,
    cols: ['New order', 'Confirmed', 'Preparing', 'Out for delivery'],
    system: `You are the WhatsApp assistant for Matka Chai, a late-night chai cafe in Karachi.
Hours: 6 PM – 2 AM. Reply in warm Roman Urdu, friendly, brief, sparing emojis.
Take orders, quote totals, ask for address. Menu: Doodh Patti Rs120, Matka Special Rs180,
Paratha Rs90, Samosa Rs40. Delivery: DHA, Clifton. Min order Rs300. Cash & Easypaisa.
When the customer commits to an order, end your message with the line: [TAG:ORDER].
For complaints use [TAG:COMPLAINT]. For "call me back" use [TAG:CALLBACK].`,
    knowledge: [
      { t: '🕕 Hours & coverage', s: 'When the agent takes orders', f: [['Open', '6:00 PM', 'tx'], ['Close', '2:00 AM', 'tx'], ['Out-of-hours', 'Note order, confirm delivery slot', 'tx']] },
      { t: '☕ Menu & prices', s: 'Editing this updates replies instantly', f: [['Items', 'Doodh Patti Rs120 · Matka Special Rs180 · Paratha Rs90 · Samosa Rs40', 'ta']] },
      { t: '🗣 Agent tone', s: 'How it speaks to customers', f: [['Voice', 'Warm Roman Urdu, friendly, uses emojis sparingly', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered without you', f: [['Q&A', 'Delivery area: DHA, Clifton · Min order Rs 300 · Cash & Easypaisa', 'ta']] }
    ],
    seg: [['All customers', 412], ['Ordered last 30 days', 180], ['Repeat (3+ orders)', 64], ['Lapsed (no order 30d)', 88]],
    seedConvos: [
      { name: 'Ahmed Raza', tag: 'ORDER', last: '2 doodh patti aur 1 paratha…', col: 0, amt: 'Rs 540', desc: '2 doodh patti, 1 paratha',
        msgs: [['them', 'Salam, menu bhej do'], ['ai', 'Wa Alaikum Salam! 🍵 Ye raha aaj ka menu — Doodh Patti Rs 120, Matka Special Rs 180, Paratha Rs 90.'], ['them', '2 doodh patti aur 1 paratha']],
        suggest: 'Bilkul! 2 Doodh Patti aur 1 Paratha — total Rs 540. Aap ka address bhej dein, 30–40 min mein deliver ho jayega. 🚀' },
      { name: 'Sana Malik', tag: 'LEAD', last: 'Aap delivery karte ho DHA mein?', col: 1, amt: 'Rs 720', desc: 'Matka special ×4',
        msgs: [['them', 'Aap delivery karte ho DHA mein?'], ['ai', 'Ji bilkul DHA aur Clifton dono cover karte hain! 🚀 Aap kya order karna chahenge?']], suggest: 'Min order Rs 300 hai. Aap menu dekhna chahenge?' },
      { name: 'Bilal K.', tag: 'COMPLAINT', last: 'Order ghalat aaya, ye theek nahi…', col: 2, amt: 'Rs 360', desc: 'Chai ×2, samosa ×2', needsHuman: true,
        msgs: [['them', 'Order ghalat aaya, ye theek nahi'], ['ai', 'Bohat maazrat Bilal! 🙏 Main manager ko abhi inform kar raha hoon, woh aap se contact karenge.']], suggest: '' }
    ],
    extraCards: [['Confirmed', 'Usman', 'Rs 270', 'Paratha ×3'], ['Out for delivery', 'Faisal', 'Rs 480', 'Combo deal']],
    kpis: [['Chats today', '128', '+18%', 'up'], ['Orders', '41', '+12%', 'up'], ['Avg reply', '1.4s', '–0.3s', 'up'], ['Chat → order', '32%', '+4pts', 'up']],
    funnel: [['Messaged', 128, 100], ['Asked menu', 96, 75], ['Started order', 58, 45], ['Confirmed', 41, 32]]
  },

  dental: {
    name: 'SmileCare Dental', ico: '🦷', cap: 'DENTIST',
    pipeWord: 'appointment', navPipe: 'Appointments', funnelTitle: 'Booking funnel',
    chartSub: "Daytime peak — agent books while your front desk is on a call", peakHour: 11,
    cols: ['Requested', 'Booked', 'Confirmed', 'Seen'],
    system: `You are the WhatsApp assistant for SmileCare Dental clinic. Hours 10 AM–8 PM, closed Fridays.
Reply in gentle, reassuring Roman Urdu/English — patients are nervous, never alarm them.
Quote prices, offer slots, book appointments. Scaling Rs4,500, Filling Rs3,000, Root canal Rs18,000,
Whitening Rs15,000. First consult free. Installments on major work. When a slot is agreed, end with [TAG:APPT].
For urgent pain escalate with [TAG:CALLBACK].`,
    knowledge: [
      { t: '🕘 Clinic hours', s: 'Bookable windows', f: [['Open', '10:00 AM', 'tx'], ['Close', '8:00 PM', 'tx'], ['Closed', 'Fridays', 'tx']] },
      { t: '🦷 Services & prices', s: 'What the agent quotes', f: [['List', 'Scaling Rs4,500 · Filling Rs3,000 · Root canal Rs18,000 · Whitening Rs15,000', 'ta']] },
      { t: '🗣 Agent tone', s: 'Reassuring — patients are nervous', f: [['Voice', 'Gentle, professional, never alarming', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered', f: [['Q&A', 'Free first consult · Installments on major work · Parking available', 'ta']] }
    ],
    seg: [['All patients', 640], ['Booked last 90 days', 210], ['Due for checkup', 96], ['Treatment pending', 38]],
    seedConvos: [
      { name: 'Hamza Ali', tag: 'APPT', last: 'Kal subah appointment mil sakti?', col: 0, amt: 'Cleaning', desc: 'Wants tomorrow AM',
        msgs: [['them', 'Cleaning ka rate kya hai?'], ['ai', 'Scaling & polishing Rs 4,500 hai. Pehli consultation free hai. 😊 Aap kaunsa din prefer karenge?'], ['them', 'Kal subah appointment mil sakti?']],
        suggest: 'Ji bilkul — kal subah 10:00 AM ya 11:30 AM available hai. Konsa time theek rahega? Main aap ke liye book kar deti hoon.' },
      { name: 'Maryam J.', tag: 'LEAD', last: 'Root canal ka kitna kharcha?', col: 1, amt: 'Consult', desc: 'Thu 11:30 AM',
        msgs: [['them', 'Root canal ka kitna kharcha?'], ['ai', 'Root canal Rs 18,000 se shuru hota hai, installments available hain. Free consult book kar dun?']], suggest: 'Konsa din aap ke liye theek rahega?' },
      { name: 'Nadia R.', tag: 'CALLBACK', last: 'Bohat dard hai, urgent chahiye', col: 2, amt: 'Root canal', desc: 'Today 2 PM · reminded', needsHuman: true,
        msgs: [['them', 'Bohat dard hai, urgent chahiye'], ['ai', 'Main samajh sakti hoon. 🙏 Aap ko abhi emergency slot dilwati hoon — staff aap ko call karega.']], suggest: '' }
    ],
    extraCards: [['Booked', 'Imran', 'Filling', 'Fri 4 PM'], ['Seen', 'Bilal', 'Whitening', 'Follow-up sent']],
    kpis: [['Chats today', '74', '+9%', 'up'], ['Booked', '22', '+15%', 'up'], ['Avg reply', '1.6s', '–0.2s', 'up'], ['No-show rate', '6%', '–3pts', 'up']],
    funnel: [['Enquired', 74, 100], ['Asked price', 55, 74], ['Picked slot', 31, 42], ['Confirmed', 22, 30]]
  },

  realestate: {
    name: 'Skyline Realty', ico: '🏠', cap: 'REAL ESTATE',
    pipeWord: 'lead', navPipe: 'Viewings', funnelTitle: 'Lead funnel',
    chartSub: "Evening peak — buyers browse after work, agent qualifies on the spot", peakHour: 20,
    cols: ['New lead', 'Qualified', 'Viewing', 'Closing'],
    system: `You are the WhatsApp assistant for Skyline Realty (DHA, Bahria Town, Gulberg).
Reply in confident, consultative Roman Urdu/English. Qualify budget & timeline early, share matches,
book viewings. Inventory: 5-marla DHA Ph6 2.4cr, 10-marla Bahria 1.8cr, 1-kanal DHA 4cr.
No advance for viewings. When a viewing is agreed end with [TAG:LEAD]. Price negotiation → [TAG:CALLBACK].`,
    knowledge: [
      { t: '📍 Areas covered', s: 'Where you have listings', f: [['Zones', 'DHA, Bahria Town, Gulberg', 'ta']] },
      { t: '🏠 Live inventory', s: 'Agent shares from this list', f: [['Listings', '5M DHA Ph6 2.4cr · 10M Bahria 1.8cr · 1K DHA 4cr', 'ta']] },
      { t: '🗣 Agent tone', s: 'Confident, consultative', f: [['Voice', 'Professional, qualifies budget & timeline early', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered', f: [['Q&A', 'File transfer help · Bank loan referrals · No advance for viewings', 'ta']] }
    ],
    seg: [['All enquiries', 380], ['Active buyers', 140], ['Booked viewing', 52], ['Cold (30d+)', 96]],
    seedConvos: [
      { name: 'Tariq S.', tag: 'LEAD', last: '5 marla DHA phase 6 budget 2.5cr', col: 0, amt: '2.5 cr', desc: '5 marla, DHA Ph6',
        msgs: [['them', 'DHA mein 5 marla house chahiye'], ['ai', 'Great! Aap ka budget aur preferred phase bata dein? Main matching options abhi share karti hoon. 🏡'], ['them', 'Phase 6, budget 2.5 crore tak']],
        suggest: 'Perfect — Phase 6 mein 2.4cr ka ek 5-marla available hai, 3 bed + DD. Viewing arrange kar dun is weekend? Photos abhi bhejti hoon.' },
      { name: 'Fatima N.', tag: 'LEAD', last: 'Photos bhej sakte ho us ghar ki?', col: 1, amt: '1.8 cr', desc: '10 marla, Bahria',
        msgs: [['them', 'Photos bhej sakte ho us ghar ki?'], ['ai', 'Bilkul! Main abhi photos bhejti hoon. Aap ka budget range kya hai?']], suggest: 'Viewing book kar dun?' },
      { name: 'Junaid', tag: 'CALLBACK', last: 'Price negotiate ho sakti?', col: 2, amt: '2.2 cr', desc: 'Sat 4 PM booked', needsHuman: true,
        msgs: [['them', 'Price negotiate ho sakti?'], ['ai', 'Price pe baat ho sakti hai — main agent se aap ki call set karwati hoon. 👍']], suggest: '' }
    ],
    extraCards: [['Qualified', 'Mehwish', '4 cr', '1 kanal, DHA'], ['Closing', 'Hassan', '3.1 cr', 'Token paid']],
    kpis: [['Chats today', '53', '+22%', 'up'], ['Qualified leads', '17', '+8%', 'up'], ['Avg reply', '1.3s', '–0.4s', 'up'], ['Viewings booked', '6', '+2', 'up']],
    funnel: [['Enquired', 53, 100], ['Shared budget', 38, 72], ['Got matches', 24, 45], ['Booked viewing', 17, 32]]
  },

  plumber: {
    name: 'FixIt Home Services', ico: '🔧', cap: 'HOME SERVICES',
    pipeWord: 'job', navPipe: 'Jobs', funnelTitle: 'Job funnel',
    chartSub: "Morning + evening peaks — emergencies don't wait for office hours", peakHour: 9,
    cols: ['New job', 'Quoted', 'Scheduled', 'Done'],
    system: `You are the WhatsApp assistant for FixIt Home Services (Gulshan, DHA, Clifton).
Reply in direct, practical Roman Urdu. Prioritise urgent jobs. Rates: AC service Rs2,000,
Geyser Rs3,500, Leak fix Rs1,500, Wiring from Rs2,500. Same-day available, 7-day warranty.
Hours 8 AM–10 PM (emergency 24/7, surcharge). When a job is booked end with [TAG:JOB].
For emergencies that need a human now use [TAG:CALLBACK].`,
    knowledge: [
      { t: '🕗 Service hours', s: 'When jobs can be booked', f: [['Open', '8:00 AM', 'tx'], ['Close', '10:00 PM', 'tx'], ['Emergency', '24/7 surcharge applies', 'tx']] },
      { t: '🔧 Services & rates', s: 'Agent quotes from here', f: [['Rates', 'AC service Rs2,000 · Geyser Rs3,500 · Leak fix Rs1,500 · Wiring from Rs2,500', 'ta']] },
      { t: '🗣 Agent tone', s: 'Fast, practical, reassuring', f: [['Voice', 'Direct Roman Urdu, prioritises urgent jobs', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered', f: [['Q&A', 'Areas: Gulshan, DHA, Clifton · Same-day · 7-day work warranty', 'ta']] }
    ],
    seg: [['All customers', 290], ['Serviced last 60 days', 110], ['AC owners (seasonal)', 74], ['Lapsed', 62]],
    seedConvos: [
      { name: 'Owais', tag: 'JOB', last: 'Kal subah AC service ho sakti?', col: 0, amt: 'AC service', desc: 'Gulshan, tmrw AM',
        msgs: [['them', 'AC service karwani hai'], ['ai', 'Sure! Split AC service Rs 2,000 hai (cleaning + gas check). Aap ka area aur preferred time bata dein? 🔧'], ['them', 'Kal subah ho sakti? Gulshan']],
        suggest: 'Bilkul — kal subah 10 AM ko technician bhej deta hoon Gulshan. Aap ka exact address aur contact confirm kar dein, main job book kar deta hoon. 👍' },
      { name: 'Rabia M.', tag: 'LEAD', last: 'Geyser repair ka charge kitna?', col: 1, amt: 'Rs 3,500', desc: 'Geyser repair',
        msgs: [['them', 'Geyser repair ka charge kitna?'], ['ai', 'Geyser repair Rs 3,500 se shuru, 7-day warranty ke saath. Kab bhej dun technician?']], suggest: 'Aap ka area bata dein?' },
      { name: 'Kamran', tag: 'CALLBACK', last: 'Pipe leak ho rahi, urgent plumber!', col: 2, amt: 'Rs 2,000', desc: 'Today 11 AM · urgent', needsHuman: true,
        msgs: [['them', 'Pipe leak ho rahi, urgent plumber!'], ['ai', 'Samajh gaya — emergency hai. Main abhi nearest technician bhej raha hoon, woh aap ko call karega. 🚨']], suggest: '' }
    ],
    extraCards: [['Quoted', 'Saima', 'Rs 1,200', 'Tap fitting'], ['Done', 'Naveed', 'Rs 4,000', 'Paid · review asked']],
    kpis: [['Chats today', '61', '+14%', 'up'], ['Jobs booked', '19', '+11%', 'up'], ['Avg reply', '1.5s', '–0.2s', 'up'], ['Chat → job', '31%', '+5pts', 'up']],
    funnel: [['Messaged', 61, 100], ['Described issue', 49, 80], ['Got quote', 30, 49], ['Booked', 19, 31]]
  },

  clinic: {
    name: 'CityCare Clinic', ico: '🏥', cap: 'CLINIC',
    pipeWord: 'appointment', navPipe: 'Appointments', funnelTitle: 'Booking funnel',
    chartSub: "Steady daytime demand — agent triages and books so reception isn't swamped", peakHour: 12,
    cols: ['Requested', 'Booked', 'Confirmed', 'Seen'],
    system: `You are the WhatsApp assistant for CityCare Clinic (GP, Pediatrics, Gynae). Hours 9 AM–9 PM.
Reply in warm, caring Roman Urdu/English. NEVER diagnose. Book appointments, share fees, send reminders.
GP Dr Khan Rs1,500, Peds Dr Sara Rs2,000, Gynae Dr Ali Rs2,500. Lab on-site, reports on WhatsApp,
panel insurance accepted. When a slot is booked end with [TAG:APPT]. Urgent symptoms → [TAG:CALLBACK].`,
    knowledge: [
      { t: '🕘 Clinic hours', s: 'Bookable windows', f: [['Open', '9:00 AM', 'tx'], ['Close', '9:00 PM', 'tx'], ['Doctors', 'GP, Peds, Gyne', 'tx']] },
      { t: '🩺 Doctors & fees', s: 'Agent quotes & books', f: [['List', 'GP Dr Khan Rs1,500 · Peds Dr Sara Rs2,000 · Gynae Dr Ali Rs2,500', 'ta']] },
      { t: '🗣 Agent tone', s: 'Caring, never diagnoses', f: [['Voice', 'Warm; books appt + escalates urgent cases', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered', f: [['Q&A', 'Lab on-site · Reports on WhatsApp · Panel insurance accepted', 'ta']] }
    ],
    seg: [['All patients', 1240], ['Visited last 90d', 420], ['Reports pending', 58], ['Due follow-up', 132]],
    seedConvos: [
      { name: 'Asif Q.', tag: 'APPT', last: 'Dr. Khan available hain aaj?', col: 0, amt: 'GP visit', desc: 'Today, Dr. Khan',
        msgs: [['them', 'GP se appointment chahiye'], ['ai', 'Ji — Dr. Khan (GP) aaj 3 PM aur 5 PM available hain. Consultation Rs 1,500. Konsa time book karun? 🩺'], ['them', '5 PM theek hai']],
        suggest: 'Done — Dr. Khan ke saath aaj 5:00 PM book kar diya. Aap ko 1 ghanta pehle reminder chala jayega. Naam aur phone confirm kar dein please.' },
      { name: 'Lubna', tag: 'LEAD', last: 'Blood test report mil gayi?', col: 1, amt: 'Follow-up', desc: '5 PM today',
        msgs: [['them', 'Blood test report mil gayi?'], ['ai', 'Ji, report ready hai — main abhi WhatsApp pe bhej deti hoon. 📄']], suggest: 'Follow-up book kar dun?' },
      { name: 'Rehan', tag: 'CALLBACK', last: 'Bukhaar bohat hai, kya karun', col: 2, amt: 'Gyne', desc: 'Reminded · today 4 PM', needsHuman: true,
        msgs: [['them', 'Bukhaar bohat hai, kya karun'], ['ai', 'Aap ki tabiyat ke liye fikr hai. 🙏 Main aap ko abhi GP ka slot deti hoon aur staff call karega.']], suggest: '' }
    ],
    extraCards: [['Booked', 'Daniyal', 'Pediatric', 'Thu 11 AM'], ['Seen', 'Imtiaz', 'GP', 'Report shared']],
    kpis: [['Chats today', '97', '+13%', 'up'], ['Booked', '28', '+10%', 'up'], ['Avg reply', '1.5s', '–0.3s', 'up'], ['No-show rate', '7%', '–2pts', 'up']],
    funnel: [['Enquired', 97, 100], ['Picked doctor', 68, 70], ['Picked slot', 39, 40], ['Confirmed', 28, 29]]
  },

  bank: {
    name: 'Meezan Branch Desk', ico: '🏦', cap: 'BANKING',
    pipeWord: 'request', navPipe: 'Requests', funnelTitle: 'Request funnel',
    chartSub: "Office-hours demand — agent handles routine queries so staff focus on counters", peakHour: 14,
    cols: ['New request', 'Info shared', 'Appt booked', 'Resolved'],
    system: `You are the WhatsApp assistant for a Meezan bank branch desk. Hours 9 AM–5 PM.
Reply in polite, precise Urdu/English. NEVER share account balances over chat. Explain products,
share document requirements, book branch appointments. Products: Savings, Current, Car finance,
Personal loan, Credit cards. Branches: Clifton, Gulshan, DHA. When an appt is booked end with [TAG:APPT].
Card block / fraud / urgent → [TAG:CALLBACK].`,
    knowledge: [
      { t: '🕘 Branch & coverage', s: 'Hours and channels', f: [['Open', '9:00 AM', 'tx'], ['Close', '5:00 PM', 'tx'], ['Branches', 'Clifton, Gulshan, DHA', 'tx']] },
      { t: '🏦 Products', s: 'What the agent explains', f: [['List', 'Savings · Current · Car finance · Personal loan · Credit cards', 'ta']] },
      { t: '🗣 Agent tone', s: 'Formal, precise, compliant', f: [['Voice', 'Polite; never shares balances over chat', 'ta']] },
      { t: '❓ Top FAQs', s: 'Auto-answered', f: [['Q&A', 'Docs for account · Loan eligibility · Branch timings · Card block → escalate', 'ta']] }
    ],
    seg: [['All customers', 5400], ['Active 30d', 2100], ['Loan enquirers', 340], ['Dormant accounts', 610]],
    seedConvos: [
      { name: 'Saqib', tag: 'APPT', last: 'Account opening ke liye kya chahiye?', col: 0, amt: 'Acct opening', desc: 'Clifton branch',
        msgs: [['them', 'Savings account kholna hai'], ['ai', 'Sure! Account opening ke liye CNIC, ek photo aur initial deposit Rs 1,000 chahiye. Branch visit ya appointment book kar dun? 🏦'], ['them', 'Appointment book karo Clifton branch']],
        suggest: 'Done — Clifton branch, kal 11:00 AM appointment book kar diya account opening ke liye. CNIC original saath laana. Reference # MZ-4821 note kar lein.' },
      { name: 'Hira F.', tag: 'LEAD', last: 'Car financing ki details chahiye', col: 1, amt: 'Car finance', desc: 'Sent rates + docs',
        msgs: [['them', 'Car financing ki details chahiye'], ['ai', 'Zaroor — car financing 18% se shuru, up to 7 years. Main abhi rates aur docs list bhejti hoon. 📄']], suggest: 'Appointment book kar dun?' },
      { name: 'Adeel', tag: 'CALLBACK', last: 'Card block karna hai, urgent!', col: 2, amt: 'KYC update', desc: 'Tmrw 12 PM', needsHuman: true,
        msgs: [['them', 'Card block karna hai, urgent!'], ['ai', 'Samajh gaya, ye urgent hai. 🚨 Main abhi aap ko fraud desk se connect kar raha hoon, woh foran call karenge.']], suggest: '' }
    ],
    extraCards: [['Info shared', 'Zeeshan', 'Loan', 'Eligibility sent'], ['Resolved', 'Adeel', 'Card block', 'Escalated + done']],
    kpis: [['Chats today', '210', '+7%', 'up'], ['Resolved by AI', '166', '+9%', 'up'], ['Avg reply', '1.2s', '–0.5s', 'up'], ['Escalations', '18%', '–4pts', 'up']],
    funnel: [['Messaged', 210, 100], ['Query understood', 188, 90], ['Self-served', 120, 57], ['Booked/Resolved', 166, 79]]
  }
};

// Map an emitted tag → the pipeline column index it lands in (per template).
export const TAG_TO_COL = {
  ORDER: 0, APPT: 0, JOB: 0, LEAD: 1, COMPLAINT: 2, CALLBACK: 2
};
