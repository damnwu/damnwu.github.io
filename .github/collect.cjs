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

function discordData(path) {
    const data = require('node:child_process').execFileSync('curl', [
        '-fsS', '--max-time', '20', 'https://discord.com/api/' + path
    ], {maxBuffer: 32 * 1024 * 1024});
    return JSON.parse(data);
}

const missing = games.filter(game => !game.discordIcon);
if (missing.some(game => !game.applicationId && !game.icon)) {
    try {
        const apps = discordData('v9/applications/detectable');
        const byName = new Map(apps.map(app => [library.key(app.name), app]));
        for (const game of missing) {
            const app = byName.get(library.key(game.name));
            if (!app || (game.applicationId && game.applicationId !== app.id)) continue;
            game.applicationId = app.id;
            if (app.icon_hash) game.discordIcon = discordIcon(app.id, app.icon_hash);
        }
    } catch {
        console.warn('::warning::Discord game catalog unavailable');
    }
}

function discordIcon(id, hash) {
    return 'https://cdn.discordapp.com/app-icons/' + id + '/' + hash + '.png';
}

for (const game of missing) {
    if (game.discordIcon || !/^\d{16,20}$/.test(game.applicationId)) continue;
    try {
        const app = discordData('v10/applications/' + game.applicationId + '/rpc');
        if (app.icon) game.discordIcon = discordIcon(app.id, app.icon);
    } catch {
        console.warn('::warning::Discord application icon unavailable');
    }
}
fs.writeFileSync('games.json', JSON.stringify(games, null, 2) + '\n');
