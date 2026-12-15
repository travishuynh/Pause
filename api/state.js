// GET loads everything the app shows. POST makes one change and returns the result.
import { handler, send, update } from '../lib/server.js';
import { apply } from '../public/core.js';

export default handler(['GET', 'POST'], async ({ req, res, data }) => {
  const action = req.method === 'GET' ? { type: 'refresh' } : data;
  if (typeof action.type !== 'string') return send(res, 400, { error: 'Missing action type.' });
  const { state } = await update(s => apply(s, action, Date.now()));
  send(res, 200, state);
});
