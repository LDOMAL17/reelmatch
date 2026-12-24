const assert = require('assert');
const { buildDeck, findMatches, recommend } = require('./logic');

const deck = buildDeck({ platform: 'netflix', type: 'movie', watched: [7] });
assert(deck.length > 0 && deck.every((m) => m.type === 'movie' && m.platforms.includes('netflix')));
assert(!deck.some((m) => m.id === 7), 'watched titles are excluded');

const likes = { a: new Set([1, 2]), b: new Set([2, 4]) };
assert.deepStrictEqual(findMatches(deck, likes).map((m) => m.id), [2]);
assert.deepStrictEqual(findMatches(deck, {}), []);

const recs = recommend(deck, likes).map((m) => m.id);
assert(!recs.includes(2), 'matches are not repeated as recommendations');
assert(recs.length > 0);
console.log('ok');
