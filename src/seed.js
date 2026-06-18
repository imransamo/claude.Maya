// seed.js — creates demo@letsmaya.com / demo1234 with one agent per industry.
import { Store } from './store.js';
import { INDUSTRY_ORDER, TEMPLATES } from './templates.js';

export function seed() {
  const r = Store.createUser('Demo Owner', 'demo@letsmaya.com', 'demo1234');
  if (r.error) return; // already seeded
  const u = r.user;
  // the createUser call already added a cafe agent; add the rest
  INDUSTRY_ORDER.filter(k => k !== 'cafe').forEach(k =>
    Store.addAgent(u.id, k, TEMPLATES[k].name));
  console.log('🌱 Seeded demo@letsmaya.com / demo1234 with', INDUSTRY_ORDER.length, 'agents');
}

// allow `npm run seed` as a standalone (no-op against persistent store here)
if (process.argv[1] && process.argv[1].endsWith('seed.js')) seed();
