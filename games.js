const GameLibrary = (() => {
    function key(name) {
        const value = name.normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200d]+/g, ' ').trim();
        if (/^osu!?( lazer|\(lazer\))?$/.test(value)) return 'osu!';
        if (value === 'dota2') return 'dota 2';
        return value;
    }

    function merge(...sources) {
        const games = new Map();
        for (const source of sources) {
            if (!Array.isArray(source)) continue;
            for (const item of source) {
                if (typeof item?.name !== 'string') continue;
                const id = key(item.name);
                if (!id || id === 'custom status') continue;
                const old = games.get(id);
                const date = Number(item.lastPlayed || item.discoveredAt) || 0;
                const recent = date >= (old?.lastPlayed || 0);
                let icon = item.icon;
                if (!/^https:\/\//.test(icon) || (id !== 'dota 2' && icon.includes('/apps/570/'))) icon = '';
                games.set(id, {
                    name: recent ? item.name.trim() : old.name,
                    icon: (recent && icon) || old?.icon || icon,
                    lastPlayed: Math.max(date, old?.lastPlayed || 0)
                });
            }
        }
        return [...games.values()].sort((a,b) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name));
    }

    function discord(activities) {
        return activities.filter(a => a.type === 0 && a.name).map(a => {
            const asset = a.assets?.large_image || a.assets?.small_image;
            let icon = '';
            if (asset?.startsWith('mp:')) icon = 'https://media.discordapp.net/' + asset.slice(3);
            else if (asset && a.application_id) icon = `https://cdn.discordapp.com/app-assets/${a.application_id}/${asset}.png`;
            return {name:a.name, icon, lastPlayed:a.timestamps?.start || a.created_at || Math.floor(Date.now()/86400000)*86400000};
        });
    }

    function steam(games) {
        return games.filter(g => g.playtime_forever > 0).map(g => ({
            name:g.name, lastPlayed:(g.rtime_last_played || 0)*1000,
            icon:g.img_icon_url ? `https://media.steampowered.com/steamcommunity/public/images/apps/${g.appid}/${g.img_icon_url}.jpg` : ''
        }));
    }
    return {key, merge, discord, steam};
})();
if (typeof module !== 'undefined') module.exports = GameLibrary;
