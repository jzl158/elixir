import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const KEY = 'monks_secret_entries';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const all = await redis.lrange(KEY, 0, -1);
    const parsed = all.map(e => typeof e === 'string' ? JSON.parse(e) : e);
    parsed.sort((a, b) => b.score - a.score);

    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(parsed.slice(0, 20));
  } catch (err) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
}
