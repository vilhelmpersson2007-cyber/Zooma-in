# Kontaktark: python3 fsheet.py key1,key2 ut.png
import json,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor
UA='ZoomaInQuiz/1.0 (party quiz game; image picker)'
f=json.load(open('flickr.json'));keys=sys.argv[1].split(',')
T='/tmp/claude-0/s/475587078771/scratchpad/th';os.makedirs(T,exist_ok=True)
def get(a):
    fn,u=a
    if not os.path.exists(fn): subprocess.run(['curl','-s','--max-time','30','-A',UA,'-o',fn,u])
jobs=[(f'{T}/{k}_{i}.jpg',c['thumb']) for k in keys for i,c in enumerate(f[k])]
with ThreadPoolExecutor(4) as ex: list(ex.map(get,jobs))
rows=[]
for k in keys:
    tiles=[]
    for i,c in enumerate(f[k]):
        fn=f'{T}/{k}_{i}.jpg'
        if os.path.exists(fn) and os.path.getsize(fn)>1000:
            subprocess.run(['convert',fn,'-resize','190x140','-background','#222','-gravity','center','-extent','190x140','-gravity','northwest','-fill','yellow','-undercolor','#000c','-pointsize','20','-annotate','+2+2',f'{i}',fn+'.s.png'])
            tiles.append(fn+'.s.png')
    subprocess.run(['montage',*tiles,'-tile','9x','-geometry','+2+2','-background','#222','-title',k,'-fill','white',f'{T}/row_{k}.png']);rows.append(f'{T}/row_{k}.png')
subprocess.run(['convert',*rows,'-background','#222','-append',sys.argv[2]])
