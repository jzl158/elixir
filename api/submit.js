import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const KEY = 'monks_secret_entries';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const entry = req.body;
    entry.timestamp = new Date().toISOString();

    await redis.rpush(KEY, JSON.stringify(entry));

    const all = await redis.lrange(KEY, 0, -1);
    const parsed = all.map(e => typeof e === 'string' ? JSON.parse(e) : e);
    parsed.sort((a, b) => b.score - a.score);

    const rank = parsed.findIndex(e => e.timestamp === entry.timestamp) + 1;

    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json({ success: true, rank, total: parsed.length });
  } catch (err) {
    console.error('Submit error:', err);
    return res.status(500).json({ error: 'Failed to save entry' });
  }
}
