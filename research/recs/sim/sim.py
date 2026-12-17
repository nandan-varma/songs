import json, os, sys, math, random, hashlib, collections, argparse
import numpy as np
from world import World, WORK, DIM, HASH_DIM, artist_names, stats as http_stats
from personas import COMPOSITE

DAY = 86400
SESSION_PLAYS = 25
SUGGESTION_WEIGHT, SUGGESTION_CAP = 0.15, 0.5


def unit(seed, *parts):
    h = hashlib.blake2b(('|'.join(map(str, (seed,) + parts))).encode(), digest_size=8).digest()
    return int.from_bytes(h, 'little') / 2 ** 64


class Taste:
    def __init__(self, world, truth, langs):
        self.w = world
        self.truth = set(truth)
        self.order = list(truth)
        names = collections.Counter(n for s in truth for n in artist_names(world.songs[s]))
        self.artists = {n for n, c in names.items() if c >= 2}
        lc = collections.Counter(world.songs[s]['lang'] for s in truth)
        self.langs = {l for l, c in lc.items() if c >= 0.1 * len(truth)} & set(langs) or set(langs)
        years = sorted(world.songs[s]['year'] for s in truth if world.songs[s]['year'])
        self.era = (years[len(years) // 10], years[len(years) * 9 // 10]) if years else (0, 9999)

    def p_like(self, sid):
        s = self.w.songs[sid]
        if sid in self.truth: return 0.85
        lang_ok = s['lang'] in self.langs
        if lang_ok and any(n in self.artists for n in artist_names(s)): return 0.5
        if lang_ok and self.era[0] <= s['year'] <= self.era[1]: return 0.12
        if lang_ok: return 0.05
        return 0.01


class Learner:
    def __init__(self):
        self.prec = np.ones(DIM, np.float32); self.info = np.zeros(DIM, np.float32); self.obs = 0

    def observe(self, f, y, wt):
        idx, v, _ = f
        self.prec[idx] += wt * v * v; self.info[idx] += wt * y * v; self.obs += 1

    def scores(self, feats, temp=0.0, rng=None):
        if not feats: return np.zeros(0)
        lens = np.fromiter((len(f[0]) for f in feats), np.int64, len(feats))
        idx = np.concatenate([f[0] for f in feats] + [np.zeros(1, np.int64)])
        v = np.concatenate([f[1] for f in feats] + [np.zeros(1, np.float32)])
        starts = np.concatenate([[0], np.cumsum(lens)[:-1]])
        mean = np.add.reduceat(self.info[idx] / self.prec[idx] * v, starts)
        mean[lens == 0] = 0
        if temp > 0:
            var = np.add.reduceat(v * v / self.prec[idx], starts)
            mean = mean + temp * np.sqrt(np.maximum(var, 0)) * rng.standard_normal(len(mean))
        mean[lens == 0] = 0
        return mean

    def token_weight(self, token):
        from world import fnv
        h = fnv(token); b = h & 0x7fff; sign = 1.0 if (h >> 32) & 1 == 0 else -1.0
        return sign * self.info[b] / self.prec[b]


def bonus(ranks):
    return min(SUGGESTION_CAP, SUGGESTION_WEIGHT * sum(1 / (1 + max(0, r) / 5) for r in ranks))


class System:
    def __init__(self, world, langs, cfg, rng):
        self.w, self.langs, self.cfg, self.rng = world, list(langs), cfg, rng
        self.L = Learner()
        self.recent, self.liked, self.banned = [], [], set()
        self.early_skipped, self.last_done, self.favs_at = set(), {}, {}
        self.completed = []
        self.pool, self.pool_at = [], -1e18
        self.ranks = {}
        self.seed_log = collections.deque(maxlen=10)
        self.up = []
        self.session_vec = np.zeros(64, np.float32)
        self.session_ids = set()
        self.clock = 0.0

    def feat(self, sid): return self.w.enc.features(self.w.songs[sid])

    def learn(self, sid, y, wt):
        if self.cfg.get('learner', True): self.L.observe(self.feat(sid), y, wt)

    # ----- retrieval
    def candidates_cur(self):
        if self.pool and self.clock - self.pool_at < 300: return self.pool
        seeds = []
        for s in list(reversed(self.recent[-3:])) + list(reversed(self.liked[-3:])):
            if s not in seeds: seeds.append(s)
        order, ranks = [], {}
        for l in self.langs[:3]:
            for sid in self.w.trending(l):
                if sid not in ranks: ranks[sid] = []; order.append(sid)
        for seed in seeds[:3]:
            for r, sid in enumerate(self.w.suggestions(seed)):
                if sid not in ranks: ranks[sid] = []; order.append(sid)
                ranks[sid].append(r)
        self.pool = [(sid, ranks[sid]) for sid in order]; self.pool_at = self.clock
        return self.pool

    def absorb(self, seed, ids):
        self.seed_log.append(seed)
        for r, sid in enumerate(ids):
            self.ranks.setdefault(sid, {})[seed] = r

    def refresh_v2(self, current):
        if current is not None and current not in self.seed_log:
            self.absorb(current, self.w.suggestions(current))
        if self.clock - self.pool_at < 300: return
        self.pool_at = self.clock
        seeds = [s for s in reversed(self.completed[-5:])]
        favs = list(self.liked)
        self.rng.shuffle(favs)
        seeds += favs[:5]
        for s in dict.fromkeys(seeds):
            for r, sid in enumerate(self.w.suggestions(s)):
                self.ranks.setdefault(sid, {})
        heard = {}
        for s in self.completed[-60:] + self.liked:
            song = self.w.songs[s]
            names = artist_names(song)
            if names and song['artist_ids']: heard[song['artist_ids'][0]] = names[0]
        top = sorted(heard.items(), key=lambda kv: -self.L.token_weight('a|' + kv[1]))[:3]
        for aid, name in top:
            if self.L.token_weight('a|' + name) > 0:
                for sid in self.w.artist_top(aid): self.ranks.setdefault(sid, {})
        if self.L.obs < 20:
            for l in self.langs[:3]:
                for sid in self.w.trending(l): self.ranks.setdefault(sid, {})
        unplayed = [s for s in self.ranks if s not in self.last_done and s not in self.early_skipped]
        if unplayed and self.L.obs:
            sc = self.L.scores([self.feat(s) for s in unplayed])
            for k in np.argsort(-sc)[:3]:
                for sid in self.w.suggestions(unplayed[k]): self.ranks.setdefault(sid, {})

    def candidates_v2(self):
        live = set(self.seed_log)
        out = [(sid, [r for seed, r in rk.items() if seed in live]) for sid, rk in self.ranks.items()]
        if self.cfg.get('cooldown'):
            for sid in set(self.liked) | set(self.completed):
                if sid not in self.ranks: out.append((sid, []))
        return out

    # ----- ranking
    def blocked(self, sid):
        if sid in self.banned or sid in self.session_ids: return True
        if self.cfg.get('cooldown'):
            if sid in self.early_skipped: return True
            t = self.last_done.get(sid)
            if t is None: return False
            wait = (self.cfg.get('fav_wait', 3) if sid in self.favs_at else self.cfg.get('done_wait', 10)) * DAY
            return self.clock - t < wait
        return sid in set(self.recent[-300:])

    def rank(self, count, excluded, prev_artist, explore, home=False):
        cands = self.candidates_v2() if self.cfg.get('retrieval') == 'v2' else self.candidates_cur()
        recent = set(self.recent[-300:])
        keep = []
        for sid, ranks in cands:
            if sid in excluded or self.blocked(sid): continue
            if not self.cfg.get('cooldown') and sid in recent: continue
            if self.w.songs[sid]['lang'] not in self.langs: continue
            keep.append((sid, ranks))
        if not keep: return []
        feats = [self.feat(s) for s, _ in keep]
        sc = self.L.scores(feats, explore, self.rng) + np.array([bonus(r) for _, r in keep])
        alpha = self.cfg.get('alpha', 0)
        if alpha and not home and np.linalg.norm(self.session_vec) > 0:
            sv = self.session_vec / np.linalg.norm(self.session_vec)
            dense = np.stack([f[2] for f in feats]) * 2
            sc = sc + alpha * dense @ sv
        familiar_cap = max(1, count // 4) if self.cfg.get('cooldown') else 0
        order = np.argsort(-sc, kind='stable')
        out, counts, keys, fam = [], collections.Counter(), set(), 0
        last_artist, last_album = prev_artist, ''
        for k in order:
            if len(out) >= count: break
            sid = keep[k][0]; s = self.w.songs[sid]
            art = s['artist'].split(',')[0].strip().lower(); alb = s['album'].lower()
            if art and art == last_artist: continue
            if alb and alb == last_album: continue
            if counts[art] >= 2: continue
            key = s['title'].lower() + '|' + art
            if key in keys: continue
            familiar = bool(familiar_cap) and sid in self.last_done
            if familiar and fam >= familiar_cap: continue
            fam += familiar
            out.append(sid); counts[art] += 1; keys.add(key); last_artist, last_album = art, alb
        return out

    def prev_artist(self, sid):
        return self.w.songs[sid]['artist'].split(',')[0].strip().lower() if sid else ''

    def fill(self, current, full=False):
        if full: self.up = []
        if len(self.up) >= 5 and not full: return
        tail = self.up[-1] if self.up else current
        ex = set(self.up) | {current}
        self.up += self.rank(6 - len(self.up), ex, self.prev_artist(tail), self.cfg.get('explore', 0.05))

    def home(self):
        if self.cfg.get('retrieval') == 'v2': self.refresh_v2(None)
        explore = 0 if self.L.obs == 0 else (0.02 if self.cfg.get('explore', 0.05) else 0)
        return self.rank(20, set(), '', explore, home=True)

    # ----- events
    def on_start(self, sid):
        if self.cfg.get('retrieval') == 'v2': self.refresh_v2(sid)
        self.fill(sid, full=self.cfg.get('rerank', False))

    def on_close(self, sid, outcome, secs, frac, autoplay):
        v2 = self.cfg.get('signals') == 'v2'
        y = 0.0
        if outcome == 'completed':
            self.learn(sid, 1, 1); y = 1.0
            self.completed.append(sid); self.last_done[sid] = self.clock
        elif outcome == 'skipped':
            if v2:
                if secs < 30: y, wt = -1.0, (1.5 if autoplay else 0.5)
                elif frac < 0.5: y, wt = -0.3, 1.0
                else: y, wt = 0.3, 1.0
                self.learn(sid, y, wt)
                if secs < 30 and autoplay: self.early_skipped.add(sid)
                elif frac >= 0.5: self.last_done[sid] = self.clock
            else:
                y = 2 * frac - 1; self.learn(sid, y, 1)
                if secs < 30 and autoplay: self.early_skipped.add(sid)
        self.recent.append(sid)
        if len(self.recent) > 600: self.recent = self.recent[200:]
        e = self.feat(sid)[2]
        if np.linalg.norm(e) > 0: self.session_vec += y * e / np.linalg.norm(e)

    def favorite(self, sid, current):
        self.learn(sid, 1, 4)
        if sid not in self.liked: self.liked.append(sid)
        self.favs_at[sid] = self.clock
        self.fill(current, full=True)

    def reject(self, sid):
        self.learn(sid, -1, 3); self.banned.add(sid)

    def picked(self, sid):
        self.learn(sid, 1, 2)

    def new_session(self):
        self.session_vec[:] = 0; self.session_ids = set(); self.up = []
        if self.cfg.get('retrieval') == 'v2': self.seed_log.clear()

    def next_song(self, current):
        while self.up:
            sid = self.up.pop(0)
            if sid not in self.session_ids: return sid
        self.fill(current, full=True)
        return self.up.pop(0) if self.up else None


class RecoChain(System):
    def on_start(self, sid): pass
    def home(self):
        return [s for l in self.langs[:3] for s in self.w.trending(l) if not self.blocked(s)][:20]
    def next_song(self, current):
        recent = set(self.recent[-300:])
        for seed in [current] + list(reversed(self.recent[-5:])):
            for sid in self.w.suggestions(seed):
                if sid not in recent and sid not in self.session_ids and self.w.songs[sid]['lang'] in self.langs:
                    return sid
        for s in self.home():
            if s not in recent and s not in self.session_ids: return s
        return None


def run(world, name, truth_sets, langs, switch, cfg, rep, days):
    rng = np.random.default_rng(int(unit('rng', name, rep, cfg['name']) * 2**31))
    sysm = (RecoChain if cfg.get('kind') == 'chain' else System)(world, langs, cfg, rng)
    tastes = [Taste(world, t, langs) for t in truth_sets]
    union = Taste(world, [s for t in truth_sets for s in t], langs) if not switch else None
    played_ever = set()
    rows = []
    for k in range(days * 2):
        taste = tastes[k % 2] if switch else union
        sysm.clock = (k // 2) * DAY + (8 if k % 2 == 0 else 20) * 3600
        sysm.new_session()
        if k % 2 == 0 or switch:
            order = sorted(taste.order, key=lambda s: unit('pick', name, rep, s))
            seed = next((s for s in order[(k * 7) % len(order):] + order if s not in sysm.session_ids and s not in played_ever), order[0])
            sysm.picked(seed)
        else:
            slate = sysm.home()
            seed = slate[0] if slate else sorted(taste.order, key=lambda s: unit('pick', name, rep, s))[0]
        current, autoplay = seed, False
        m = collections.Counter()
        artists = set()
        for step in range(SESSION_PLAYS + 1):
            if current is None: m['starved'] += 1; break
            sysm.session_ids.add(current)
            sysm.on_start(current)
            s = world.songs[current]; dur = s['duration']
            fatigue = 0.5 if current in sysm.last_done and sysm.clock - sysm.last_done[current] < 2 * DAY else 1.0
            p = taste.p_like(current) * fatigue
            like = unit('like', name, current) < p
            u = rng.random()
            if like:
                outcome, secs = ('skipped', dur * rng.uniform(0.6, 0.95)) if u < 0.1 else ('completed', dur)
            else:
                if u < 0.7: outcome, secs = 'skipped', rng.uniform(3, 30)
                elif u < 0.95: outcome, secs = 'skipped', max(31, dur * rng.uniform(0.2, 0.6))
                else: outcome, secs = 'completed', dur
            frac = min(1, secs / dur)
            if autoplay:
                m['plays'] += 1; m['like'] += like; m['early'] += outcome == 'skipped' and secs < 30
                m['complete'] += outcome == 'completed'; m['truth'] += current in taste.truth
                m['new'] += current not in played_ever; m['new_like'] += like and current not in played_ever; artists.add(s['artist'].split(',')[0].strip().lower())
            played_ever.add(current)
            sysm.clock += secs
            if not like and rng.random() < 0.02 and autoplay:
                sysm.reject(current); outcome = 'rejected'
            else:
                sysm.on_close(current, outcome, secs, frac, autoplay)
            if like and outcome == 'completed' and current in taste.truth and unit('fav', name, current) < 0.12 and current not in sysm.liked:
                sysm.favorite(current, current)
            if step == SESSION_PLAYS: break
            current, autoplay = sysm.next_song(current), True
        m['artists'] = len(artists)
        rows.append(dict(m, session=k))
    return rows


SYSTEMS = [
    dict(name='reco_chain', kind='chain'),
    dict(name='current', signals='cur', retrieval='cur', explore=0.05),
    dict(name='+signals', signals='v2', retrieval='cur', explore=0.05),
    dict(name='+rerank', signals='v2', retrieval='cur', explore=0.05, rerank=True),
    dict(name='+retrieval', signals='v2', retrieval='v2', explore=0.0, rerank=True),
    dict(name='+session', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.3),
    dict(name='+cooldown', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.3, cooldown=True),
    dict(name='+cooldown_short', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.3, cooldown=True, fav_wait=1, done_wait=4),
    dict(name='proposed', signals='cur', retrieval='v2', explore=0.0, rerank=True, alpha=0.1, cooldown=True, fav_wait=2, done_wait=7),
    dict(name='proposed_4d', signals='cur', retrieval='v2', explore=0.0, rerank=True, alpha=0.1, cooldown=True, fav_wait=1, done_wait=4),
    dict(name='alpha=0.1', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.1),
    dict(name='alpha=0.6', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.6),
    dict(name='alpha=1.0', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=1.0),
    dict(name='+session_thompson', signals='v2', retrieval='v2', explore=0.05, rerank=True, alpha=0.3),
    dict(name='current_rerank_retrieval', signals='cur', retrieval='v2', explore=0.05, rerank=True),
    dict(name='full_no_learner', signals='v2', retrieval='v2', explore=0.0, rerank=True, alpha=0.3, cooldown=True, learner=False),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reps', type=int, default=3)
    ap.add_argument('--days', type=int, default=10)
    ap.add_argument('--systems', default='')
    ap.add_argument('--personas', default='')
    ap.add_argument('--alpha', default='')
    ap.add_argument('--rep', type=int, default=-1)
    ap.add_argument('--out', default='results.json')
    a = ap.parse_args()
    cat = json.load(open(os.path.join(WORK, 'catalog.json')))
    world = World(); world.songs.update(cat['songs'])
    P = cat['personas']
    personas = {n: ([p['songs']], p['langs'], False) for n, p in P.items()}
    for n, (langs, parts, switch) in COMPOSITE.items():
        personas[n] = ([P[x]['songs'] for x in parts], langs, switch)
    systems = SYSTEMS
    if a.alpha:
        base = dict(SYSTEMS[-2]); systems = []
        for al in a.alpha.split(','):
            systems.append(dict(base, name=f'alpha={al}', alpha=float(al)))
    if a.systems: systems = [s for s in systems if s['name'] in a.systems.split(',')]
    names = a.personas.split(',') if a.personas else list(personas)
    results = []
    for n in names:
        truths, langs, switch = personas[n]
        for cfg in systems:
            for rep in ([a.rep] if a.rep >= 0 else range(a.reps)):
                for row in run(world, n, truths, langs, switch, cfg, rep, a.days):
                    results.append(dict(row, persona=n, system=cfg['name'], rep=rep))
        print('done', n, http_stats, file=sys.stderr, flush=True)
    json.dump(results, open(os.path.join(WORK, a.out), 'w'))


if __name__ == '__main__':
    main()