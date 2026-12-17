import json, os, sys, collections
import numpy as np
from world import WORK

rows = json.load(open(os.path.join(WORK, sys.argv[1] if len(sys.argv) > 1 else 'main.json')))
order = ['reco_chain', 'current', '+signals', '+rerank', '+retrieval', '+session', '+cooldown', '+cooldown_short', 'proposed', 'proposed_4d',
         'alpha=0.1', 'alpha=0.6', 'alpha=1.0', '+session_thompson', 'current_rerank_retrieval', 'full_no_learner']
systems = [s for s in order if any(r['system'] == s for r in rows)]
personas = list(dict.fromkeys(r['persona'] for r in rows))
U = collections.defaultdict(lambda: collections.defaultdict(list))
for r in rows: U[r['system']][(r['persona'], r['rep'])].append(r)


def rate(rs, key, den='plays'):
    d = sum(r.get(den, 0) for r in rs)
    return sum(r.get(key, 0) for r in rs) / d if d else 0.0


def unit(s, key, sel=lambda r: True, den='plays'):
    return {u: rate([r for r in rs if sel(r)], key, den) for u, rs in U[s].items()}


def paired(s, key, base='current', **kw):
    a, b = unit(s, key, **kw), unit(base, key, **kw)
    d = np.array([a[u] - b[u] for u in a if u in b])
    return d.mean(), d.std(ddof=1) / np.sqrt(len(d))


def mean(s, key, **kw):
    return np.mean(list(unit(s, key, **kw).values()))


late = lambda r: r['session'] >= 10
print(f"{len(personas)} personas x 3 reps, 10 days x 2 sessions x 25 autoplay songs. Δ = paired vs current ± s.e.")
hdr = f"{'system':26} {'like':>6} {'Δlike':>14} {'like d6+':>8} {'Δd6+':>14} {'early':>6} {'Δearly':>14} {'liked&new/play':>14} {'Δ':>14} {'new':>5} {'starved':>7}"
print(hdr)
for s in systems:
    dl = paired(s, 'like'); dd = paired(s, 'like', sel=late); de = paired(s, 'early'); dn = paired(s, 'new_like')
    starved = sum(r.get('starved', 0) for rs in U[s].values() for r in rs)
    print(f"{s:26} {mean(s,'like'):6.3f} {dl[0]:+.3f}±{dl[1]:.3f} {mean(s,'like',sel=late):8.3f} {dd[0]:+.3f}±{dd[1]:.3f} "
          f"{mean(s,'early'):6.3f} {de[0]:+.3f}±{de[1]:.3f} {mean(s,'new_like'):14.3f} {dn[0]:+.3f}±{dn[1]:.3f} {mean(s,'new'):5.2f} {starved:7d}")

print('\nLike rate by persona')
print(f"{'persona':18} " + ' '.join(f'{s[:9]:>9}' for s in systems))
for p in personas:
    print(f'{p:18} ' + ' '.join(f"{rate([r for (pp, _), rs in U[s].items() if pp == p for r in rs], 'like'):9.3f}" for s in systems))