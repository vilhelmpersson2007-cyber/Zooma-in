# Hämtar största tillåtna storlek för valda foton (via fotosidan), sparar orig/<key>.jpg och val.json
import json,re,subprocess,time,os,sys
UA='Mozilla/5.0 (X11; Linux x86_64) ZoomaInQuiz/1.0 (party quiz game; image picker)'
f=json.load(open('flickr.json')); pick=json.load(open('pick.json'))
val=json.load(open('val.json')) if os.path.exists('val.json') else {}
os.makedirs('orig',exist_ok=True)
for k,i in pick.items():
    if k in val and os.path.exists(f'orig/{k}.jpg'): continue
    c=f[k][i]
    html=subprocess.run(['curl','-s','--max-time','40','-A',UA,c['page']],capture_output=True,text=True).stdout
    best=None
    for sz in ['5k','4k','3k','k','h','l','c','b']:
        m=re.search(r'"%s":\{"data":\{"displayUrl":"([^"]+)","width":(\d+),"height":(\d+)'%re.escape(sz),html)
        if m: best=(m.group(1).replace('\\/','/'),int(m.group(2)),int(m.group(3)));break
    if not best: best=(c['url'],c['w'],c['h'])
    u=best[0]; u='https:'+u if u.startswith('//') else u
    subprocess.run(['curl','-s','--max-time','60','-A',UA,'-o',f'orig/{k}.jpg',u])
    val[k]={**c,'url':u,'w':best[1],'h':best[2]}
    print(k,best[1],best[2],flush=True)
    json.dump(val,open('val.json','w'),indent=1,ensure_ascii=False)
    time.sleep(2)
