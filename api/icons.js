// Looks up icons and categories for apps that don't have them yet, then saves them.
import { handler, send, update } from '../lib/server.js';
import { findApp } from '../lib/store.js';
import { appName, setInfo } from '../public/core.js';

export default handler(['POST'], async ({ req, res, data }) => {
  const names = [...new Set((Array.isArray(data.names) ? data.names : []).map(appName).filter(Boolean))].slice(0, 12);
  const from = String(req.headers['x-vercel-ip-country'] || ''), country = /^[A-Z]{2}$/.test(from) ? from.toLowerCase() : 'us', found = {};
  const done = await Promise.allSettled(names.map(async n => { found[n] = await findApp(n, country); }));
  const failed = done.filter(x => x.status === 'rejected');
  if (process.env.VERCEL) console.log(`Icons: ${Object.values(found).filter(x => x.icon).length} of ${names.length} found${failed.length ? `, ${failed.length} failed (${failed[0].reason?.message})` : ''}`);
  if (Object.keys(found).length) await update(s => setInfo(s, found, Date.now()));
  send(res, 200, found);
});
