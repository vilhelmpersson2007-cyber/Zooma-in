# Bygger public/photos/*.jpg och public/objects.json från val.json + answers.json
import json, subprocess, os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
val = json.load(open(os.path.join(here, 'val.json'))); ans = json.load(open(os.path.join(here, 'answers.json')))
FOCUS = {"agg":[0.45,0.42],"ananas":[0.3,0.62],"apelsin":[0.5,0.55],"armbandsur":[0.6,0.4],"banan":[0.22,0.2],
 "citron":[0.62,0.5],"datormus":[0.42,0.5],"dragkedja":[0.6,0.35],"fjarrkontroll":[0.32,0.3],"fotboll":[0.32,0.55],
 "gaffel":[0.25,0.4],"gem":[0.5,0.45],"glasogon":[0.35,0.7],"glodlampa":[0.55,0.45],"hammare":[0.4,0.55],
 "hanglas":[0.6,0.45],"horlurar":[0.25,0.65],"jordgubbe":[0.5,0.6],"kam":[0.5,0.55],"kladnypa":[0.45,0.45],
 "mugg":[0.62,0.34],"nyckel":[0.55,0.6],"paraply":[0.45,0.3],"penna":[0.6,0.65],"sakerhetsnal":[0.55,0.25],
 "sax":[0.5,0.6],"sneaker":[0.32,0.4],"tandsticka":[0.75,0.85],"tangentbord":[0.45,0.5],"tarning":[0.55,0.65]}
os.makedirs(os.path.join(root, 'public', 'photos'), exist_ok=True)
out = []
for k, focus in FOCUS.items():
    c = val[k]; answer, accept = ans[k]
    dst = os.path.join(root, 'public', 'photos', k + '.jpg')
    subprocess.run(['convert', os.path.join(here, 'orig', k + '.jpg'), '-auto-orient', '-strip', '-colorspace', 'sRGB',
                    '-filter', 'Lanczos', '-resize', '2048x2048', '-unsharp', '0x1.2+0.6+0.02', '-quality', '86', dst], check=True)
    creator = (c['creator'] or 'okänd').strip()
    out.append({'id': k, 'answer': answer, 'accept': accept, 'image': 'photos/' + k + '.jpg', 'focus': focus,
                'credit': f"{creator}, {c['license']}",
                'source': {'creator': creator, 'license': c['license'], 'licenseUrl': c['licurl'], 'page': c['page'],
                           'title': c.get('title') or '', 'changes': 'Förstorad och skärpt för TV-visning.'}})
json.dump(out, open(os.path.join(root, 'public', 'objects.json'), 'w'), indent=2, ensure_ascii=False)
print(len(out), 'föremål')
