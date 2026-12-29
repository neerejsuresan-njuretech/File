"""Finds openly licensed photographs of the same building, taken by the same person on the same day, on Wikimedia Commons, around each town of the
game. Only CC0, public domain, CC BY and CC BY-SA pictures are used, and author, licence and page of every picture are kept for the credits."""
import json, math, os, re, time, html, collections, requests
API = 'https://commons.wikimedia.org/w/api.php'
UA = {'User-Agent': 'TrueCityBuildings/1.0 (https://play.njuregroup.in; building models from openly licensed photos)'}
OPEN = re.compile(r'^(cc0|public domain|pd|cc by(-sa)? [1-4]\.0)', re.I)
S = requests.Session(); S.headers.update(UA); last = [0.0]
def get(url, params=None, gap=1.5, tries=6):
    """one request at a time, never faster than Wikimedia asks for; waits when told to wait"""
    for k in range(tries):
        time.sleep(max(0, last[0] + gap - time.time())); r = S.get(url, params=params, timeout=60); last[0] = time.time()
        if r.status_code == 200: return r
        if r.status_code not in (429, 500, 502, 503, 504): r.raise_for_status()
        w = r.headers.get('Retry-After', ''); time.sleep(min(600, int(w) if w.isdigit() else 20 * 2 ** k))
    raise RuntimeError('Wikimedia is busy. Try again later.')
def row(p):
    i = (p.get('imageinfo') or [{}])[0]; m = i.get('extmetadata') or {}; c = (p.get('coordinates') or [None])[0]; v = lambda k: html.unescape(re.sub('<[^>]+>', '', (m.get(k) or {}).get('value', ''))).strip()
    if not i.get('thumburl') or not c or min(i['width'], i['height']) < 900 or not OPEN.match(v('LicenseShortName')): return None
    return dict(title=p['title'][5:], url=i['thumburl'], page=i['descriptionurl'], by=v('Artist') or 'unknown', lic=v('LicenseShortName'), licurl=v('LicenseUrl'), day=v('DateTimeOriginal')[:10], lat=c['lat'], lon=c['lon'])
def near(lat, lon, r=1500, most=500):
    q = dict(action='query', generator='geosearch', ggscoord=f'{lat}|{lon}', ggsradius=r, ggsnamespace=6, ggslimit=most, prop='imageinfo|coordinates', colimit='max', iiprop='extmetadata|url|size', iiurlwidth=1280, iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist|DateTimeOriginal', format='json', formatversion=2, maxlag=5)
    P, more = {}, {}
    for _ in range(40):
        j = get(API, {**q, **more}).json()
        for p in j.get('query', {}).get('pages', []): P.setdefault(p['pageid'], {}).update({k: v for k, v in p.items() if v})
        if 'continue' not in j: break
        more = j['continue']
    return [x for x in map(row, P.values()) if x]
def metres(a, b): return math.hypot((a['lat'] - b['lat']) * 110574, (a['lon'] - b['lon']) * 109456)
def groups(L, least=6, most=24, reach=70):
    """same photographer, same day, standing around the same spot"""
    out, by = [], collections.defaultdict(list)
    for x in L:
        if x['day']: by[x['by'], x['day']].append(x)
    for g in by.values():
        g = sorted(g, key=lambda x: x['title'])
        while g:
            c = max(g, key=lambda a: sum(metres(a, b) < reach for b in g)); K = [b for b in g if metres(c, b) < reach]; g = [b for b in g if b not in K]
            if len(K) >= least: out.append(K[:most * 3])
    return sorted(out, key=len, reverse=True)
def fetch(K, folder):
    os.makedirs(folder, exist_ok=True)
    for i, x in enumerate(K):
        x['file'] = f'{folder}/{i:03d}.jpg'
        if not os.path.exists(x['file']): open(x['file'], 'wb').write(get(x['url'], gap=.6).content)
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:48] or 'building'
def credit(K): return '; '.join(sorted({f"{x['by']} ({x['lic']})" for x in K})) + ', Wikimedia Commons'
FIRST = dict(name='st-francis-church', lat=9.9659, lon=76.24102, titles=[f'St. Francis Church, situated at Fort Kochi, Kerala {i:02d}.jpg' for i in (6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16)])
def titled(F):
    j = get(API, dict(action='query', titles='|'.join('File:' + t for t in F['titles']), prop='imageinfo|coordinates', iiprop='extmetadata|url|size', iiurlwidth=1280, format='json', formatversion=2)).json()
    for p in j['query']['pages']: p['coordinates'] = [dict(lat=F['lat'], lon=F['lon'])]
    return [x for x in map(row, j['query']['pages']) if x]
