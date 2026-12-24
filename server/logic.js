const catalog = require('./catalog');

// Titles for this lobby's platform + type, minus anything any member already watched.
function buildDeck({ platform, type, watched }) {
  const seen = new Set(watched);
  return catalog.filter((m) => m.type === type && m.platforms.includes(platform) && !seen.has(m.id));
}

// Titles every member liked.
function findMatches(deck, likes) {
  const sets = Object.values(likes);
  return sets.length ? deck.filter((m) => sets.every((s) => s.has(m.id))) : [];
}

// Rank unmatched titles by how many genres they share with each member's likes (min across members, so it suits everyone).
function recommend(deck, likes, byId = (id) => catalog.find((m) => m.id === id)) {
  const taste = Object.values(likes).map((s) => {
    const g = {};
    for (const id of s) for (const x of byId(id)?.genres ?? []) g[x] = (g[x] || 0) + 1;
    return g;
  });
  const score = (m) => Math.min(...taste.map((g) => m.genres.reduce((n, x) => n + (g[x] || 0), 0)));
  const matched = new Set(findMatches(deck, likes).map((m) => m.id));
  return deck
    .filter((m) => !matched.has(m.id))
    .map((m) => ({ m, s: taste.length ? score(m) : 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

module.exports = { buildDeck, findMatches, recommend };
