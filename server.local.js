const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'));
  }

  if (req.method === 'GET' && req.url === '/api/leaderboard') {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    data.sort((a, b) => b.score - a.score);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(data.slice(0, 20)));
  }

  if (req.method === 'POST' && req.url === '/api/submit') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        const entry = JSON.parse(body);
        entry.timestamp = new Date().toISOString();
        data.push(entry);
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        data.sort((a, b) => b.score - a.score);
        const rank = data.findIndex(e => e.timestamp === entry.timestamp) + 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, rank, total: data.length }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid data' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/api/export') {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    let csv = 'Name,Score,Poll Answer,Quiz 1 Answer,Quiz 1 Correct,Quiz 2 Answer,Quiz 2 Correct,Quiz 3 Answer,Quiz 3 Correct,Timestamp\n';
    data.forEach(d => {
      const q = d.quiz_answers || [];
      csv += `"${d.name || ''}",${d.score || 0},"${d.poll_answer || ''}","${q[0]?.selected || ''}",${q[0]?.correct || false},"${q[1]?.selected || ''}",${q[1]?.correct || false},"${q[2]?.selected || ''}",${q[2]?.correct || false},"${d.timestamp}"\n`;
    });
    res.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=chartreuse-results.csv' });
    return res.end(csv);
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type' });
    return res.end();
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log('');
  console.log('  The Monks\' Secret is live');
  console.log('  http://localhost:' + PORT);
  console.log('');
  console.log('  Export CSV: http://localhost:' + PORT + '/api/export');
  console.log('');
});
