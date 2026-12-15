import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const page = readFileSync(new URL('./index.html', import.meta.url));
const interview = [
  {
    id: 'before',
    question: 'What helped before the meeting?',
    answer: 'I used to get an agenda that just said “planning.” Now I get the two decisions we need to make. I can think about them on the train.'
  },
  {
    id: 'during',
    question: 'What helped during the meeting?',
    answer: 'Sometimes I have the answer right away, but I can’t find a break in the conversation. Putting it in the chat works for me.'
  }
];

// One local contributor and one licensed use. Restart to reset.
export function readingRoom() {
  const permissions = new Map([
    ['before', { approved: true, version: 1 }],
    ['during', { approved: false, version: 1 }]
  ]);

  return createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');
    res.setHeader('Cache-Control', 'no-store');
    function json(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    }

    if (req.method === 'GET' && pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page);
    }

    if (req.method === 'GET' && pathname === '/interview') {
      return json(200, interview.map(item => ({ ...item, credit: 'Alex R.' })));
    }

    if (req.method === 'GET' && pathname === '/quotes') {
      if (searchParams.get('client') !== 'fieldwork' || searchParams.get('use') !== 'assistant') {
        return json(403, { error: 'No matching license' });
      }
      const quotes = interview
        .filter(item => permissions.get(item.id)?.approved)
        .map(item => ({
          ...item, credit: 'Alex R.', source: '/#' + item.id,
          consentVersion: permissions.get(item.id).version
        }));
      return json(200, quotes);
    }

    if (req.method === 'GET' && pathname === '/permissions') {
      return json(200, Object.fromEntries(permissions));
    }

    const id = pathname.match(/^\/permissions\/(before|during)$/)?.[1];
    if (req.method === 'PUT' && id) {
      if (req.headers['content-type'] !== 'application/json') return json(415, {});
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 512) return json(413, {});
      }
      let change;
      try { change = JSON.parse(body); } catch { return json(400, {}); }
      if (typeof change?.approved !== 'boolean') return json(400, {});
      const current = permissions.get(id);
      if (change.version !== current.version) return json(409, current);
      const next = { approved: change.approved, version: current.version + 1 };
      permissions.set(id, next);
      return json(200, next);
    }
    return json(404, {});
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  readingRoom().listen(3030, '127.0.0.1', () => console.log('http://127.0.0.1:3030'));
}
