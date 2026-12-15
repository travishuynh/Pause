// The pause screen's own small endpoint, so it doesn't load your whole history.
import { handler, send, update } from '../lib/server.js';
import { apply, pauseInfo } from '../public/core.js';

export default handler(['GET', 'POST'], async ({ req, res, query, data }) => {
  const app = req.method === 'GET' ? query.get('app') : data.app;
  const { result } = await update(s => {
    const now = Date.now();
    if (req.method === 'POST') apply(s, { type: data.choice === 'continue' ? 'continue' : 'back', app }, now);
    return pauseInfo(s, app, now);
  });
  send(res, 200, result);
});
