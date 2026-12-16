import json,subprocess,time,urllib.parse,re,html,os
UA='ZoomaInQuiz/1.0 (party quiz game; image picker)'
def get(params):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(params,format='json',maxlag=5))
    for a in range(5):
        r=subprocess.run(['curl','-s','--max-time','40','-A',UA,u],capture_output=True,text=True)
        try:
            d=json.loads(r.stdout)
            if 'error' not in d: time.sleep(3); return d
            print('  api error',d['error'].get('code'),flush=True)
        except Exception: print('  non-json',flush=True)
        time.sleep(20*(a+1))
    return {}
cats=json.load(open('cats.json'))
out=json.load(open('found.json')) if os.path.exists('found.json') else {}
OK=re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|CC BY(-SA)?)$',re.I)
for k,cl in cats.items():
    if len(out.get(k,[]))>=6 and k not in ('gem','nyckel','glodlampa'): continue
    res=[] if k not in ('gem','nyckel','glodlampa') else []
    for c in cl:
        d=get(dict(action='query',generator='categorymembers',gcmtitle='Category:'+c,gcmtype='file',gcmlimit=40,gcmsort='timestamp',gcmdir='desc',prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist'))
        for p in d.get('query',{}).get('pages',{}).values():
            ii=p['imageinfo'][0];em=ii.get('extmetadata',{})
            lic=em.get('LicenseShortName',{}).get('value','').strip()
            if ii['width']<1800 or ii['height']<1200 or not OK.match(lic) or not re.search(r'\.(jpe?g|png)$',p['title'],re.I): continue
            artist=re.sub(r'\s+',' ',re.sub('<[^>]+>','',html.unescape(em.get('Artist',{}).get('value','okänd')))).strip()
            res.append(dict(title=p['title'],url=ii['url'],thumb=ii['thumburl'],w=ii['width'],h=ii['height'],license=lic,licurl=em.get('LicenseUrl',{}).get('value',''),creator=artist[:80],landing=ii['descriptionurl']))
        if len(res)>=12: break
    if k in ('gem','nyckel','glodlampa'): out[k]=out.get(k,[])+res[:10]
    else: out[k]=res[:12]
    print(k,len(out[k]),flush=True)
    json.dump(out,open('found.json','w'),indent=1)
print('DONE')
