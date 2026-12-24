const { WebSocketServer } = require('ws');
const { buildDeck, findMatches, recommend } = require('./logic');

const lobbies = {}; // code -> { members:{id:{name,watched,likes:Set,done}}, platform, type, deck, started }
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));

function broadcast(code) {
  const l = lobbies[code];
  const likes = Object.fromEntries(Object.entries(l.members).map(([id, m]) => [id, m.likes]));
  const state = {
    type: 'state', code, started: l.started, platform: l.platform, mediaType: l.type, deck: l.deck,
    members: Object.values(l.members).map((m) => ({ name: m.name, done: m.done })),
    allDone: l.started && Object.values(l.members).every((m) => m.done),
    matches: l.started ? findMatches(l.deck, likes) : [],
    recommendations: l.started ? recommend(l.deck, likes).slice(0, 5) : [],
  };
  for (const m of Object.values(l.members)) send(m.ws, state);
}

const wss = new WebSocketServer({ port: process.env.PORT || 8080 });
wss.on('connection', (ws) => {
  let code, id = Math.random().toString(36).slice(2);
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'join') {
      code = (msg.code || Math.random().toString(36).slice(2, 6)).toUpperCase();
      lobbies[code] ||= { members: {}, started: false, deck: [] };
      lobbies[code].members[id] = { ws, name: String(msg.name || 'Guest').slice(0, 20), watched: msg.watched || [], likes: new Set(), done: false };
    } else if (!lobbies[code]) return;
    const l = lobbies[code];
    if (msg.type === 'start') {
      l.platform = msg.platform; l.type = msg.mediaType; l.started = true;
      l.deck = buildDeck({ platform: l.platform, type: l.type, watched: Object.values(l.members).flatMap((m) => m.watched) });
      for (const m of Object.values(l.members)) { m.likes = new Set(); m.done = l.deck.length === 0; }
    } else if (msg.type === 'swipe') {
      const m = l.members[id];
      if (msg.like) m.likes.add(msg.movieId);
      if (msg.last) m.done = true;
    }
    broadcast(code);
  });
  ws.on('close', () => { if (code && lobbies[code]) { delete lobbies[code].members[id]; Object.keys(lobbies[code].members).length ? broadcast(code) : delete lobbies[code]; } });
});
console.log('ReelMatch server on', wss.options.port);
