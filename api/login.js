import { handler, send, keyMatches, setCookie } from '../lib/server.js';

export default handler(['POST'], async ({ req, res, data }) => {
  if (!keyMatches(data.key)) {
    await new Promise(r => setTimeout(r, 600));
    return send(res, 401, { error: 'That key doesn\'t match. Copy APP_KEY from Vercel and try again.' });
  }
  setCookie(req, res);
  send(res, 200, { ok: true });
}, { open: true });
