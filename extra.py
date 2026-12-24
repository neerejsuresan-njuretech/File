"""Airports, stations, metro and railway lines, cameras, signals, crossings, towers of Kerala from OpenStreetMap (c) contributors, ODbL."""
import json, math, sys, collections, osmium
K = json.load(open('kerala.json'))
def inring(r, x, y):
    c = False; j = len(r)-1
    for i in range(len(r)):
        if (r[i][1] > y) != (r[j][1] > y) and x < (r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0]: c = not c
        j = i
    return c
inside = lambda x, y: any(inring(r, x, y) for r in K['state'])
O = collections.defaultdict(list); R = lambda P: [[round(a, 6), round(b, 6)] for a, b in P]
nm = lambda t: [t.get('name:en') or t.get('name') or '', t.get('name:ml') or '']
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
def metro(t): return t.get('station') in ('subway', 'light_rail') or t.get('subway') == 'yes' or 'metro' in ((t.get('network') or '')+(t.get('operator') or '')).lower()
def point(t, x, y):
    r, h, m = t.get('railway'), t.get('highway'), t.get('man_made')
    if r in ('station', 'halt'): O['stations'].append(nm(t)+[round(x, 5), round(y, 5), 1 if metro(t) else 0, t.get('ref') or ''])
    elif r == 'level_crossing': O['gates'].append([round(x, 6), round(y, 6)])
    if h == 'speed_camera' or t.get('enforcement') or (m == 'surveillance' and 'traffic' in (t.get('surveillance') or '')+(t.get('surveillance:zone') or '')): O['cameras'].append([round(x, 6), round(y, 6)])
    elif m == 'surveillance': O['cctv'].append([round(x, 6), round(y, 6)])
    if h == 'traffic_signals': O['signals'].append([round(x, 6), round(y, 6)])
    if m in ('water_tower', 'communications_tower', 'mast', 'tower', 'lighthouse', 'chimney', 'crane') or t.get('power') == 'tower' and False: O['towers'].append([m, round(x, 6), round(y, 6)])
    if t.get('generator:source') == 'wind': O['wind'].append([round(x, 6), round(y, 6)])
    if t.get('amenity') == 'fire_station': O['fire'].append(nm(t)+[round(x, 6), round(y, 6)])
    if t.get('amenity') == 'police': O['police'].append(nm(t)+[round(x, 6), round(y, 6)])
    if t.get('barrier') == 'toll_booth': O['toll'].append([round(x, 6), round(y, 6)])
class H(osmium.SimpleHandler):
    def node(s, n):
        if n.tags and n.location.valid() and inside(n.location.lon, n.location.lat): point(n.tags, n.location.lon, n.location.lat)
    def way(s, w):
        t = w.tags; a, r = t.get('aeroway'), t.get('railway')
        if not (a or r or t.get('waterway') == 'dam' or t.get('man_made') in ('bridge', 'pier')): return
        try: P = [(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(P) < 2 or not inside(*P[len(P)//2]): return
        Q = R(simplify(P, 5e-6))
        if a in ('runway', 'taxiway', 'taxilane'): O['aero'].append([a, t.get('ref') or '', float((t.get('width') or '0').split()[0].replace('m', '') or 0), Q])
        elif a in ('apron', 'terminal', 'hangar', 'helipad'): O['aero'].append([a, t.get('name') or '', 0, Q])
        elif a == 'aerodrome': O['airports'].append(nm(t)+[t.get('iata') or '', Q])
        elif r in ('subway', 'light_rail') or (r in ('rail', 'monorail') and 'metro' in (t.get('name') or '').lower()): O['metro'].append([1 if t.get('bridge') else 0, t.get('service') or '', Q])
        elif r == 'platform': O['platforms'].append([t.get('ref') or '', Q])
        elif t.get('waterway') == 'dam': O['dams'].append([t.get('name') or '', Q])
        elif t.get('man_made') == 'pier': O['piers'].append(Q)
    def area(s, a):
        t = a.tags
        if not (t.get('railway') in ('station', 'halt') or t.get('amenity') in ('police', 'fire_station') or t.get('aeroway') == 'aerodrome' and not a.from_way()): return
        for o in a.outer_rings():
            P = [(n.lon, n.lat) for n in o if n.location.valid()]
            if not P: continue
            x = sum(p[0] for p in P)/len(P); y = sum(p[1] for p in P)/len(P)
            if not inside(x, y): continue
            if t.get('aeroway') == 'aerodrome': O['airports'].append(nm(t)+[t.get('iata') or '', R(simplify(P, 2e-5))])
            else: point(t, x, y)
            break
H().apply_file(sys.argv[1], locations=True)
print({k: len(v) for k, v in O.items()}); json.dump(O, open('extra.json', 'w'), ensure_ascii=False, separators=(',', ':'))
