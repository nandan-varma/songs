import os, json, hashlib, html, time, urllib.request, urllib.parse, threading
import numpy as np, regex
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, '..', '.work', 'sim')
HTTP = os.path.join(WORK, 'http')
os.makedirs(HTTP, exist_ok=True)
BASE = 'https://saavn-api.nandanvarma.com'
RES = os.path.join(HERE, '..', '..', '..', 'apps', 'ios', 'Modes', 'Resources')
HASH_DIM = 1 << 15
DENSE = 64
DIM = HASH_DIM + DENSE

_lock = threading.Lock()
stats = dict(hit=0, miss=0, fail=0)


def get(path, **q):
    url = BASE + path + ('?' + urllib.parse.urlencode(q) if q else '')
    key = os.path.join(HTTP, hashlib.sha1(url.encode()).hexdigest() + '.json')
    if os.path.exists(key):
        stats['hit'] += 1
        with open(key) as f:
            return json.load(f)
    data = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'songs-research'})
            with urllib.request.urlopen(req, timeout=20) as r:
                body = json.load(r)
            data = body.get('data') if body.get('success') else None
            break
        except urllib.error.HTTPError as e:
            if e.code in (400, 404):
                break
            time.sleep(1 + attempt)
        except Exception:
            time.sleep(1 + attempt)
    stats['miss'] += 1
    if data is None:
        stats['fail'] += 1
    tmp = f'{key}.{os.getpid()}.{threading.get_ident()}.tmp'
    with open(tmp, 'w') as f:
        json.dump(data, f)
    os.replace(tmp, key)
    return data


def prefetch(calls, workers=8):
    with ThreadPoolExecutor(workers) as ex:
        list(ex.map(lambda c: get(c[0], **c[1]), calls))


def words(title):
    return [w for w in regex.split(r'[^\p{L}\p{M}\p{N}]+', title.lower()) if len(regex.findall(r'\X', w)) >= 2]


def norm(p):
    if not p or not p.get('downloadUrl'):
        return None
    arts = p.get('artists') or {}
    primary, featured, every = arts.get('primary') or [], arts.get('featured') or [], arts.get('all') or []
    credited = primary or featured or [a for a in every if 'singer' in (a.get('role') or '')]
    line = ', '.join(html.unescape(a.get('name') or '') for a in credited[:2])
    try:
        year = int(p.get('year') or 0)
    except ValueError:
        year = 0
    album = p.get('album') or {}
    return dict(id=p['id'], title=html.unescape(p.get('name') or ''), artist=line,
                album=html.unescape(album.get('name') or ''), album_id=album.get('id') or '',
                label=p.get('label') or '', lang=(p.get('language') or '').lower(), year=year,
                explicit=bool(p.get('explicitContent')), plays=int(p.get('playCount') or 0),
                duration=float(p.get('duration') or 0) or 210.0,
                artist_ids=[a.get('id') for a in (primary or every) if a.get('id')])


def artist_names(s):
    return [n.strip(' \t').lower() for n in regex.split(r'[,&]', s['artist']) if n.strip(' \t')]


def tokens(s):
    names = artist_names(s)
    t = [('a|' + n, 0.5) for n in names]
    if s['album']: t.append(('al|' + s['album'].lower(), 1.0))
    if s['label']: t.append(('lb|' + s['label'].lower(), 0.5))
    if s['lang']: t.append(('lg|' + s['lang'], 0.5))
    if s['year'] > 0:
        t.append(('y|%d' % s['year'], 0.25)); t.append(('d|%d' % (s['year'] // 5 * 5), 0.5))
    if names and s['lang']: t.append(('x|%s|%s' % (names[0], s['lang']), 0.5))
    for w in words(s['title']): t.append(('w|' + w, 0.5))
    if s['explicit']: t.append(('e|explicit', 0.1))
    return t


def fnv(token):
    h = 0xcbf29ce484222325
    for b in token.encode():
        h = ((h ^ b) * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return h


class Encoder:
    def __init__(self):
        self.table = np.fromfile(os.path.join(RES, 'table_fp16.bin'), dtype='<f2').astype(np.float32).reshape(-1, DENSE)
        vocab = json.load(open(os.path.join(RES, 'vocab.json')))['tokens']
        self.index = {t: i for i, t in enumerate(vocab)}
        self.cache = {}

    def dense(self, s):
        total, acc = 0.0, np.zeros(DENSE, np.float32)
        for t, w in tokens(s):
            i = self.index.get(t)
            if i is not None:
                acc += w * self.table[i]; total += w
        if total <= 0: return acc
        acc /= total
        n = np.linalg.norm(acc)
        return acc / n * 0.5 if n > 1e-12 else np.zeros(DENSE, np.float32)

    def features(self, s):
        hit = self.cache.get(s['id'])
        if hit is not None: return hit
        vals = {}
        for t, w in tokens(s):
            h = fnv(t)
            b = h & 0x7fff
            vals[b] = vals.get(b, 0.0) + w * (1.0 if (h >> 32) & 1 == 0 else -1.0)
        idx = np.array(sorted(vals), np.int64)
        v = np.array([vals[i] for i in idx], np.float32)
        n = np.sqrt((v * v).sum())
        if n > 0: v /= n
        d = self.dense(s)
        nz = np.nonzero(d)[0]
        out = (np.concatenate([idx, HASH_DIM + nz]), np.concatenate([v, d[nz]]), d)
        self.cache[s['id']] = out
        return out


class World:
    def __init__(self):
        self.songs = {}
        self.enc = Encoder()

    def add(self, payloads):
        out = []
        for p in payloads or []:
            s = norm(p)
            if s:
                self.songs.setdefault(s['id'], s)
                out.append(s['id'])
        return out

    def suggestions(self, sid):
        return self.add(get(f'/api/songs/{sid}/suggestions', limit=20))

    def trending(self, lang):
        return self.add(get('/api/trending/songs', language=lang))

    def artist_top(self, aid):
        data = get(f'/api/artists/{aid}')
        return self.add((data or {}).get('topSongs'))

    def playlist(self, pid):
        data = get('/api/playlists', id=pid, page=0, limit=100)
        return self.add((data or {}).get('songs'))

    def search_playlists(self, q, n):
        data = get('/api/search/playlists', query=q, page=0, limit=n)
        return [(r['id'], (r.get('language') or '').lower()) for r in ((data or {}).get('results') or [])[:n]]