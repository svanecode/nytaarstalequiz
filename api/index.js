// Vercel-indgang. Lokalt bruges server/local.js.
import pg from 'pg';
import { createApi } from '../server/api.js';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000 });
db.on('error', e => console.error('db', e.message));
export const config = { api: { bodyParser: false } };
export default createApi({ db, pin: process.env.HOST_PIN, lockAt: process.env.LOCK_AT || undefined,
  stt: { key: process.env.ELEVENLABS_API_KEY }, kontakt: process.env.KONTAKT ?? '',
  baseUrl: req => `https://${req.headers['x-forwarded-host'] ?? req.headers.host}` });
