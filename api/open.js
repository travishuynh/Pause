// Called by Shortcuts when an app opens. Replies with exactly PAUSE or GO.
import { handler, send, update } from '../lib/server.js';
import { open } from '../public/core.js';

export default handler(['POST'], async ({ res, data }) => {
  if (!data.app) return send(res, 400, { error: 'Send the app name as "app".' });
  const { result } = await update(s => open(s, data.app, data.activity, Date.now()));
  send(res, 200, result);
});
