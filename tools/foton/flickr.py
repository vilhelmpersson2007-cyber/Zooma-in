# Hämtar fritt licensierade kandidatfoton från Flickrs söksida (ingen API-nyckel behövs).
# Användning: python3 flickr.py nyckel1,nyckel2 ...  -> skriver flickr.json (sammanslaget)
import json, re, sys, time, os, urllib.parse, subprocess
UA = 'ZoomaInQuiz/1.0 (party quiz game; image picker)'
LIC = {4: ('CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'),
       5: ('CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/'),
       9: ('CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'),
       10: ('Public Domain Mark 1.0', 'https://creativecommons.org/publicdomain/mark/1.0/'),
       11: ('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
       12: ('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/')}
here = os.path.dirname(os.path.abspath(__file__))
out_file = os.path.join(here, 'flickr.json')
out = json.load(open(out_file)) if os.path.exists(out_file) else {}

def walk(o, acc):
    if isinstance(o, dict):
        if o.get('_flickrModelRegistry') == 'photo-lite-models': acc.append(o)
        for v in o.values(): walk(v, acc)
    elif isinstance(o, list):
        for v in o: walk(v, acc)

def search(q, sort='relevance'):
    url = 'https://www.flickr.com/search/?' + urllib.parse.urlencode({'text': q, 'license': '4,5,9,10,11,12', 'media': 'photos', 'sort': sort, 'dimension_search_mode': 'min', 'height': '1024', 'width': '1024'})
    html = subprocess.run(['curl', '-s', '--max-time', '40', '-A', 'Mozilla/5.0 (X11; Linux x86_64) ' + UA, url], capture_output=True, text=True).stdout
    i = html.find('modelExport: ')
    if i < 0: return []
    data, _ = json.JSONDecoder().raw_decode(html[i + len('modelExport: '):])
    acc = []; walk(data, acc); res = []
    for p in acc:
        sizes = p.get('sizes', {}).get('data', {})
        best = None
        for k in ['k', 'h', 'l', 'c', 'b']:
            if k in sizes: best = sizes[k]['data']; break
        lic = p.get('license')
        if not best or lic not in LIC: continue
        u = best['url']; u = 'https:' + u if u.startswith('//') else u
        th = sizes.get('n', sizes.get('m', sizes.get('s', {}))).get('data', {}).get('url', '')
        res.append({'id': p.get('id'), 'title': p.get('title'), 'creator': p.get('realname') or p.get('username'),
                    'owner': p.get('ownerNsid'), 'license': LIC[lic][0], 'licurl': LIC[lic][1],
                    'url': u, 'w': best['width'], 'h': best['height'], 'thumb': ('https:' + th) if th.startswith('//') else th,
                    'page': f"https://www.flickr.com/photos/{p.get('pathAlias') or p.get('ownerNsid')}/{p.get('id')}/"})
    return res

for arg in sys.argv[1:]:
    key, q = arg.split('=', 1)
    seen = {c['id'] for c in out.get(key, [])}
    got = [c for c in search(q) if c['id'] not in seen]
    out[key] = out.get(key, []) + got
    print(key, q, len(got), flush=True)
    json.dump(out, open(out_file, 'w'), indent=1, ensure_ascii=False)
    time.sleep(3)
