const fs = require('node:fs');
const library = require('../games.js');
const history = require('../games.json');
const steam = library.steam(require('../steam-data.json').games || []);

let live = [];
try {
    const data = require('node:child_process').execFileSync('curl', [
        '-fsS', '--max-time', '15', '--retry', '2',
        'https://api.lanyard.rest/v1/users/896804605151805521'
    ]);
    live = library.discord(JSON.parse(data).data.activities);
} catch (error) {
    console.warn('::warning::Discord unavailable');
}
const games = library.merge(history, steam, live);
fs.writeFileSync('games.json', JSON.stringify(games, null, 2) + '\n');
