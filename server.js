// MM Store Share - servidor de sinalização + arquivos estáticos
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PUB = path.join(__dirname, 'public');
const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css' };

const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0];
  if (p === '/') p = '/index.html';
  const f = path.join(PUB, path.normalize(p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(d);
  });
});

const wss = new WebSocketServer({ server: srv, maxPayload: 64 * 1024 });
const rooms = new Map();
let n = 0;
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const others = (ws) => [...(rooms.get(ws.room) || [])].filter(c => c !== ws);
const info = c => ({ id: c.id, name: c.name, live: !!c.live });

wss.on('connection', ws => {
  ws.alive = true;
  ws.on('pong', () => ws.alive = true);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'join' && !ws.room) {
      if (!/^[A-Za-z0-9-]{3,20}$/.test(m.room || '')) return ws.close();
      const set = rooms.get(m.room) || new Set();
      if (set.size >= 50) { send(ws, { t: 'full' }); return ws.close(); }
      ws.room = m.room; ws.name = String(m.name || 'Anônimo').slice(0, 20);
      ws.id = 'u' + (++n) + Math.random().toString(36).slice(2, 6);
      rooms.set(m.room, set);
      const list = [...set].map(info);
      set.add(ws);
      send(ws, { t: 'welcome', id: ws.id, peers: list });
      others(ws).forEach(c => send(c, { t: 'peer', ...info(ws) }));
    } else if (!ws.room) return;
    else if (m.t === 'live') {
      ws.live = !!m.live;
      others(ws).forEach(c => send(c, { t: 'live', id: ws.id, live: ws.live }));
    } else if (m.t === 'sig') {
      const to = others(ws).find(c => c.id === m.to);
      if (to) send(to, { t: 'sig', from: ws.id, data: m.data });
    }
  });
  ws.on('close', () => {
    if (!ws.room) return;
    const set = rooms.get(ws.room);
    set.delete(ws);
    if (!set.size) rooms.delete(ws.room);
    else set.forEach(c => send(c, { t: 'left', id: ws.id }));
  });
});

setInterval(() => wss.clients.forEach(ws => {
  if (!ws.alive) return ws.terminate();
  ws.alive = false; ws.ping();
}), 30000);

const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => console.log('MM Store Share rodando na porta ' + PORT));
