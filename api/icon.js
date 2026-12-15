// Passes an app's icon from Apple to the phone, so the app only ever loads from its own address.
import { handler, send } from '../lib/server.js';
import { fetchArt } from '../lib/store.js';

export default handler(['GET'], async ({ res, query }) => {
  const art = await fetchArt(query.get('u'));
  if (!art) return send(res, 404, { error: 'No icon there.' });
  res.statusCode = 200;
  res.setHeader('Content-Type', art.type);
  res.setHeader('Cache-Control', 'private, max-age=2592000, immutable');
  res.end(art.data);
});
