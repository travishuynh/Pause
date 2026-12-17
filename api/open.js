// Called by Shortcuts when an app opens. Replies with exactly PAUSE or GO.
import { handler, send, update } from '../lib/server.js';
import { open, whyGo } from '../public/core.js';

export default handler(['POST'], async ({ res, data }) => {
  if (!data.app) return send(res, 400, { error: 'Send the app name as "app".' });
  let why = '';
  const { result } = await update(s => { const now = Date.now(), r = open(s, data.app, data.activity, now); why = r === 'GO' ? `: ${whyGo(s, data.app, now)}` : ''; return r; });
  if (process.env.VERCEL) console.log(`${result}${why}`);
  send(res, 200, result);
});
