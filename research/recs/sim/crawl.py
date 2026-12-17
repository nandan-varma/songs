import json, os, collections
from world import World, prefetch, stats, WORK
from personas import PERSONAS

w = World()
out = {}
for name, (langs, queries) in PERSONAS.items():
    pids = []
    for q in queries:
        for pid, lang in w.search_playlists(q, 6):
            if lang in langs and pid not in pids: pids.append(pid)
    prefetch([('/api/playlists', dict(id=p, page=0, limit=100)) for p in pids])
    songs = []
    for p in pids:
        songs += w.playlist(p)
    songs = [s for s in dict.fromkeys(songs) if w.songs[s]['lang'] in langs]
    out[name] = dict(langs=langs, playlists=pids, songs=songs)
    lang_mix = collections.Counter(w.songs[s]['lang'] for s in songs).most_common(3)
    print(f'{name}: {len(pids)} playlists, {len(songs)} songs, {lang_mix}', flush=True)

all_songs = sorted({s for p in out.values() for s in p['songs']})
langs = sorted({l for p in out.values() for l in p['langs']})
prefetch([('/api/trending/songs', dict(language=l)) for l in langs])
prefetch([(f'/api/songs/{s}/suggestions', dict(limit=20)) for s in all_songs])
artists = collections.Counter(a for s in all_songs for a in w.songs[s]['artist_ids'][:1])
top = [a for a, c in artists.most_common() if c >= 2]
prefetch([(f'/api/artists/{a}', {}) for a in top])
json.dump(dict(personas=out, songs=w.songs), open(os.path.join(WORK, 'catalog.json'), 'w'))
print('songs', len(all_songs), 'artists', len(top), stats)