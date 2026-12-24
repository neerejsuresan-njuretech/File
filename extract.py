"""Real roads, buildings, water and place names of Kerala from OpenStreetMap (c) OpenStreetMap contributors, ODbL.
Writes one small file for every 0.04 degree square, an index, a place list for searching and an overview of the main roads."""
import json, math, os, sys, io, collections, urllib.request, concurrent.futures as cf
import osmium, numpy as np
from PIL import Image
S = 0.04; U = 5e-6; K = json.load(open('kerala.json')); OUT = 'out'; os.makedirs(OUT, exist_ok=True)
def inring(r, x, y):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        if (r[i][1] > y) != (r[j][1] > y) and x < (r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0]: c = not c
        j = i
    return c
inside = lambda x, y: any(inring(r, x, y) for r in K['state'])
X0, Y0, X1, Y1 = 74.8, 8.2, 77.5, 12.85; tiles = set()
for i in range(int(X0/S), int(X1/S)+1):
    for j in range(int(Y0/S), int(Y1/S)+1):
        if any(inside((i+a)*S, (j+b)*S) for a in (0,.25,.5,.75,1) for b in (0,.25,.5,.75,1)): tiles.add((i, j))
print('squares', len(tiles))
RC = {'motorway':0,'trunk':0,'primary':1,'secondary':2,'tertiary':3,'unclassified':4,'residential':5,'living_street':6,'service':7,'track':8,'pedestrian':9,'footway':10,'path':10,'steps':11,'cycleway':10}
for k in ('motorway','trunk','primary','secondary','tertiary'): RC[k+'_link'] = RC[k]
KIND = ['place_of_worship','school','college','university','hospital','clinic','doctors','pharmacy','bank','atm','restaurant','cafe','fast_food','fuel','police','fire_station','post_office','library','cinema','theatre','bus_station','marketplace','townhall','community_centre','courthouse','parking','toilets','supermarket','mall','shop','hotel','guest_house','attraction','museum','viewpoint','beach','fort','monument','ruins','memorial','archaeological_site','heritage','station','bus_stop','stadium','pitch','park','temple','mosque','church','factory','office','lighthouse','waterfall','peak','toll','ferry','arts_centre','castle','palace','resort','bakery']
KI = {k: n for n, k in enumerate(KIND)}
T = collections.defaultdict(lambda: {'r': [], 'b': [], 'p': [], 'w': [], 'g': []}); places = []; over = []; count = collections.Counter()
def names(t): return (t.get('name:en') or t.get('name') or ''), (t.get('name:ml') or '')
def poi(t):
    h, a, s, u, l, m, n = (t.get(k) for k in ('historic','amenity','shop','tourism','leisure','man_made','natural'))
    if a == 'place_of_worship' or t.get('building') in ('temple','mosque','church','cathedral','chapel'):
        r = (t.get('religion') or t.get('building') or ''); return 'temple' if r in ('hindu','temple') else 'mosque' if r in ('muslim','mosque') else 'church' if r in ('christian','church','cathedral','chapel') else 'place_of_worship'
    if h: return h if h in KI else 'heritage'
    if t.get('heritage'): return 'heritage'
    if a in KI: return a
    if a == 'ferry_terminal': return 'ferry'
    if s: return s if s in ('supermarket','mall','bakery') else 'shop'
    if u in KI: return u
    if u in ('guest_house','hostel','homestay'): return 'guest_house'
    if l in ('stadium','pitch','park','resort'): return l
    if m == 'lighthouse': return m
    if n == 'beach': return n
    if n == 'peak': return n
    if t.get('waterway') == 'waterfall': return 'waterfall'
    if t.get('railway') in ('station','halt'): return 'station'
    if t.get('highway') == 'bus_stop': return 'bus_stop'
    if t.get('office'): return 'office'
def key(x, y): return (int(math.floor(x/S)), int(math.floor(y/S)))
def enc(P, k):
    ox, oy = k[0]*S, k[1]*S; q = []; px = py = 0
    for x, y in P:
        a, b = round((x-ox)/U), round((y-oy)/U); q += [a-px, b-py]; px, py = a, b
    return q
def simplify(P, e):
    if len(P) < 3: return P
    keep = [False]*len(P); keep[0] = keep[-1] = True; st = [(0, len(P)-1)]
    while st:
        a, b = st.pop(); ax, ay = P[a]; bx, by = P[b]; dx, dy = bx-ax, by-ay; L = math.hypot(dx, dy) or 1e-12; m = 0; mi = -1
        for i in range(a+1, b):
            d = abs((P[i][0]-ax)*dy-(P[i][1]-ay)*dx)/L if L > 1e-11 else math.hypot(P[i][0]-ax, P[i][1]-ay)
            if d > m: m, mi = d, i
        if m > e and mi > 0: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(P, keep) if k]
def cut(P):
    """pieces of a line per square, each piece keeps the point beyond the edge so that neighbours join up"""
    out = collections.defaultdict(list); cur = {}
    for i in range(len(P)-1):
        (x0, y0), (x1, y1) = P[i], P[i+1]; a, b = key(x0, y0), key(x1, y1); ks = {(p, q) for p in range(min(a[0], b[0]), max(a[0], b[0])+1) for q in range(min(a[1], b[1]), max(a[1], b[1])+1)}
        new = {}
        for k in ks:
            L = cur.get(k)
            if L is None: L = [P[i]]; out[k].append(L)
            L.append(P[i+1]); new[k] = L
        cur = new
    return out
class H(osmium.SimpleHandler):
    def node(s, n):
        if not n.tags or not n.location.valid(): return
        x, y = n.location.lon, n.location.lat
        if not (X0 < x < X1 and Y0 < y < Y1): return
        k = key(x, y)
        if k not in tiles: return
        t = n.tags; en, ml = names(t); pl = t.get('place')
        if pl in ('city','town','village','suburb','hamlet','locality','neighbourhood','quarter','island') and en: places.append([en, ml, round(x, 5), round(y, 5), ['city','town','village','suburb','hamlet','locality','neighbourhood','quarter','island'].index(pl)])
        q = poi(t)
        if q and (en or q in ('bus_stop','temple','mosque','church','fuel','atm','viewpoint')): T[k]['p'].append([KI[q], en, ml] + enc([(x, y)], k)); count[q] += 1
    def way(s, w):
        try: P = [(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(P) < 2: return
        x, y = P[0]
        if not (X0-.1 < x < X1+.1 and Y0-.1 < y < Y1+.1): return
        t = w.tags; hw = t.get('highway'); en, ml = names(t)
        if hw in RC and t.get('area') != 'yes':
            c = RC[hw]; Q = simplify(P, 4e-6); fl = (1 if t.get('oneway') in ('yes','1','true') or t.get('junction') == 'roundabout' else 0) | (2 if t.get('bridge') and t.get('bridge') != 'no' else 0) | (4 if t.get('tunnel') and t.get('tunnel') != 'no' else 0) | (8 if t.get('surface') in ('unpaved','ground','dirt','gravel','earth','mud','sand') else 0)
            try: ln = int(t.get('lanes', '0'))
            except ValueError: ln = 0
            ref = t.get('ref') or ''
            for k, L in cut(Q).items():
                if k in tiles:
                    for p in L: T[k]['r'].append([c, en or ref, ml, fl, ln] + enc(p, k))
            count['road'] += 1; count['road %d' % c] += 1
            if c <= 2 and any(key(*p) in tiles for p in (P[0], P[-1])): over.append([c, [[round(a, 4), round(b, 4)] for a, b in simplify(P, 1.2e-3 if c < 2 else 2e-3)]])
            return
        rail = t.get('railway') in ('rail','subway','light_rail','monorail')
        if rail:
            for k, L in cut(simplify(P, 4e-6)).items():
                if k in tiles:
                    for p in L: T[k]['w'].append([3, en, 2 if t.get('bridge') else 0] + enc(p, k))
            return
        ww = t.get('waterway')
        if ww in ('river','canal','stream') or t.get('natural') == 'coastline':
            ty = 4 if t.get('natural') == 'coastline' else {'river': 0, 'canal': 1, 'stream': 2}[ww]
            for k, L in cut(simplify(P, 1.2e-5)).items():
                if k in tiles:
                    for p in L: T[k]['w'].append([ty, en, 0] + enc(p, k))
    def area(s, a):
        t = a.tags; b = t.get('building'); wat = t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('landuse') == 'reservoir'; gr = {'forest': 1, 'orchard': 2, 'farmland': 3, 'grass': 4, 'cemetery': 5, 'residential': 0, 'commercial': 0, 'retail': 0}.get(t.get('landuse')) or {'wood': 1, 'scrub': 4, 'beach': 6, 'sand': 6, 'wetland': 3}.get(t.get('natural')) or {'park': 4, 'pitch': 7, 'garden': 4}.get(t.get('leisure')); q = poi(t)
        if not (b or wat or gr or q): return
        for o in a.outer_rings():
            try: P = [(n.lon, n.lat) for n in o]
            except osmium.InvalidLocationError: return
            if len(P) < 4: return
            x = sum(p[0] for p in P)/len(P); y = sum(p[1] for p in P)/len(P)
            if not (X0-.1 < x < X1+.1 and Y0-.1 < y < Y1+.1): return
            en, ml = names(t); k = key(x, y); small = simplify(P, 6e-6 if b else 2e-5)
            if b and k in tiles and b != 'no' and len(small) > 3:
                try: lv = int(float(t.get('building:levels') or 0))
                except ValueError: lv = 0
                T[k]['b'].append([lv, KI[q] if q else -1, en, ml] + enc(small[:-1], k)); count['building'] += 1
            elif q and k in tiles and (en or q in ('temple','mosque','church')): T[k]['p'].append([KI[q], en, ml] + enc([(x, y)], k)); count[q] += 1
            if (wat or gr) and len(small) > 3:
                ks = {key(*p) for p in small}; a0 = min(i for i, _ in ks); a1 = max(i for i, _ in ks); b0 = min(j for _, j in ks); b1 = max(j for _, j in ks)
                if (a1-a0+1)*(b1-b0+1) > 400: continue
                for i in range(a0, a1+1):
                    for j in range(b0, b1+1):
                        if (i, j) not in tiles: continue
                        C = clip(small[:-1], i*S-S*.02, j*S-S*.02, (i+1)*S+S*.02, (j+1)*S+S*.02)
                        if len(C) > 2: T[(i, j)]['g'].append([9 if wat else gr] + enc(C, (i, j)))
def clip(P, x0, y0, x1, y1):
    for ax, v, sg in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        out = []
        for i in range(len(P)):
            a, b = P[i-1], P[i]; ia, ib = (a[ax]-v)*sg >= 0, (b[ax]-v)*sg >= 0
            if ia != ib:
                f = (v-a[ax])/(b[ax]-a[ax]); out.append((a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f))
            if ib: out.append(b)
        P = out
        if not P: return []
    return P
H().apply_file(sys.argv[1], locations=True, idx='flex_mem'); print(count.most_common(70)); print('places', len(places), 'overview', len(over))
# heights in metres, 17 x 17 for each square, from the open Terrain Tiles
Z = 11; tc = {}
def tile(xy):
    for _ in range(4):
        try:
            d = urllib.request.urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % (Z, *xy), timeout=30).read(); a = np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(np.float32); return xy, a[..., 0]*256+a[..., 1]+a[..., 2]/256-32768
        except Exception as e: err = e
    print('height', xy, err); return xy, None
def merc(x, y): n = 2**Z*256; r = math.radians(y); return (x+180)/360*n, (1-math.asinh(math.tan(r))/math.pi)/2*n
need = {(int(a//256), int(b//256)) for i, j in tiles for a, b in (merc((i+u)*S, (j+v)*S) for u in (0, .5, 1) for v in (0, .5, 1))}
with cf.ThreadPoolExecutor(16) as ex: tc = dict(ex.map(tile, need))
def height(x, y):
    a, b = merc(x, y); a -= .5; b -= .5; i, j = int(a), int(b); u, v = a-i, b-j
    def g(p, q): t = tc.get((p//256, q//256)); return 0. if t is None else float(t[q % 256, p % 256])
    return (g(i, j)*(1-u)+g(i+1, j)*u)*(1-v)+(g(i, j+1)*(1-u)+g(i+1, j+1)*u)*v
tot = 0; idx = []
for k in sorted(tiles):
    t = T[k]; t['h'] = [max(-2, round(height((k[0]+a/16)*S, (k[1]+b/16)*S))) for b in range(17) for a in range(17)]; s = json.dumps(t, ensure_ascii=False, separators=(',', ':')); open('%s/%d_%d.json' % (OUT, *k), 'w').write(s); tot += len(s.encode()); idx.append([*k, len(t['r'])])
json.dump({'s': S, 'u': U, 'kinds': KIND, 't': idx, 'at': os.environ.get('DATE', '')}, open(OUT+'/index.json', 'w'), separators=(',', ':'))
json.dump(places, open(OUT+'/places.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(over, open(OUT+'/overview.json', 'w'), separators=(',', ':'))
print('total MB', tot/1e6, 'biggest', sorted(((os.path.getsize(OUT+'/'+f), f) for f in os.listdir(OUT)), reverse=True)[:8]); print('sums', sum(len(t['r']) for t in T.values()), sum(len(t['b']) for t in T.values()))
