import json,subprocess,time,urllib.parse,re,html,os
UA='ZoomaInQuiz/1.0 (party quiz game; image picker)'
def get(params):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(params,format='json',maxlag=5))
    for a in range(6):
        r=subprocess.run(['curl','-s','--max-time','40','-A',UA,u],capture_output=True,text=True)
        try:
            d=json.loads(r.stdout)
            if 'error' not in d: time.sleep(4); return d
            print('  api error',d['error'].get('code'),flush=True)
        except Exception: print('  non-json',r.stdout[:80].replace('\n',' '),flush=True)
        time.sleep(30*(a+1))
    return {}
q=json.load(open('q.json'))
out=json.load(open('found.json')) if os.path.exists('found.json') else {}
OK=re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|CC BY(-SA)?)$',re.I)
for k,term in q.items():
    if len(out.get(k,[]))>=6: continue
    res=[]
    for s in [f'{term} incategory:"Quality_images"', term+' isolated', term]:
        d=get(dict(action='query',generator='search',gsrsearch=s+' filetype:bitmap',gsrnamespace=6,gsrlimit=14,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist'))
        pages=sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p.get('index',0))
        for p in pages:
            ii=p['imageinfo'][0];em=ii.get('extmetadata',{})
            lic=em.get('LicenseShortName',{}).get('value','').strip()
            if ii['width']<1800 or ii['height']<1200 or not OK.match(lic): continue
            if any(x['title']==p['title'] for x in res): continue
            artist=re.sub(r'\s+',' ',re.sub('<[^>]+>','',html.unescape(em.get('Artist',{}).get('value','okänd')))).strip()
            res.append(dict(title=p['title'],url=ii['url'],thumb=ii['thumburl'],w=ii['width'],h=ii['height'],license=lic,licurl=em.get('LicenseUrl',{}).get('value',''),creator=artist[:80],landing=ii['descriptionurl']))
        if len(res)>=10: break
    out[k]=res[:12];print(k,len(out[k]),flush=True)
    json.dump(out,open('found.json','w'),indent=1)
print('DONE')
