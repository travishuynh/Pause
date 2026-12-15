// Called by Shortcuts every night, or to load a past day.
import { handler, send, update } from '../lib/server.js';
import { roll, sync } from '../public/core.js';

export default handler(['POST'], async ({ res, data }) => {
  const { result } = await update(s => { const now = Date.now(); roll(s, now); return sync(s, data.activity, data.date, now); });
  send(res, result.error ? 400 : 200, result);
});
