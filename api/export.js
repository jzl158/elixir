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

    let csv = 'Name,Score,Poll Answer,Quiz 1 Answer,Quiz 1 Correct,Quiz 2 Answer,Quiz 2 Correct,Quiz 3 Answer,Quiz 3 Correct,Timestamp\n';
    parsed.forEach(d => {
      const q = d.quiz_answers || [];
      csv += `"${d.name || ''}",${d.score || 0},"${d.poll_answer || ''}","${q[0]?.selected || ''}",${q[0]?.correct || false},"${q[1]?.selected || ''}",${q[1]?.correct || false},"${q[2]?.selected || ''}",${q[2]?.correct || false},"${d.timestamp}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=chartreuse-results.csv');
    return res.status(200).send(csv);
  } catch (err) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Failed to export data' });
  }
}
