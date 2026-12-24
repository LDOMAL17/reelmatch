// Inlines the catalog into template.html -> index.html (single file, no server needed).
const fs = require('fs');
const cat = require('../server/catalog.js').map((m) => ({ ...m, poster: fs.existsSync(`${__dirname}/posters/${m.id}.jpg`) ? `posters/${m.id}.jpg` : null }));
fs.writeFileSync(__dirname + '/index.html', fs.readFileSync(__dirname + '/template.html', 'utf8').replace('/*CATALOG*/', JSON.stringify(cat)));
