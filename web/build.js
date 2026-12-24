// Inlines the catalog into template.html -> index.html (single file, no server needed).
const fs = require('fs');
const cat = require('../server/catalog.js');
fs.writeFileSync(__dirname + '/index.html', fs.readFileSync(__dirname + '/template.html', 'utf8').replace('/*CATALOG*/', JSON.stringify(cat)));
