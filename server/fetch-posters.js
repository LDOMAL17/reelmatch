// One-off: finds cover art via Wikipedia page summaries; writes server/posters.json and web/posters/<id>.jpg
const fs = require('fs');
const catalog = require('./catalog');
const UA = { 'User-Agent': 'ReelMatchPrototype/0.1 (personal project)' };
// Wikipedia article titles where the plain title is ambiguous.
const PAGE = { 1: 'The_Matrix', 2: 'Inception', 3: 'Parasite_(2019_film)', 4: 'Spider-Man:_Into_the_Spider-Verse', 5: 'Knives_Out', 6: 'Mad_Max:_Fury_Road', 7: 'Superbad', 8: 'Get_Out', 9: 'Coco_(2017_film)', 10: 'La_La_Land_(film)', 11: 'Breaking_Bad', 12: 'Stranger_Things', 13: 'The_Office_(American_TV_series)', 14: 'Severance_(TV_series)', 15: 'Ted_Lasso', 16: 'The_Mandalorian', 17: 'Succession_(TV_series)', 18: 'The_Bear_(TV_series)', 19: 'Arcane_(TV_series)', 20: 'True_Detective' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const out = {};
  for (const m of catalog) {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${PAGE[m.id]}`, { headers: UA });
    const j = await r.json();
    const src = j.thumbnail?.source;
    if (!src) { console.log('no image', m.title, r.status); continue; }
    await sleep(1500);
    const img = await fetch(src, { headers: UA });
    if (!img.ok) { console.log('download failed', m.title, img.status); continue; }
    fs.writeFileSync(`${__dirname}/../web/posters/${m.id}.jpg`, Buffer.from(await img.arrayBuffer()));
    out[m.id] = src;
    console.log('ok', m.id, m.title);
    await sleep(1500);
  }
  fs.writeFileSync(__dirname + '/posters.json', JSON.stringify(out, null, 1));
})();
