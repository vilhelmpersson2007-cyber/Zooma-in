import json,subprocess,os,sys,time
UA='ZoomaInQuiz/1.0 (party quiz game; image picker)'
f=json.load(open('found.json'));keys=sys.argv[1].split(',')
os.makedirs('th',exist_ok=True);rows=[]
for k in keys:
    files=[]
    for i,c in enumerate(f.get(k,[])):
        fn=f'th/{k}_{i}.jpg'
        if not os.path.exists(fn) or os.path.getsize(fn)<1000:
            subprocess.run(['curl','-s','--max-time','30','-A',UA,'-o',fn,c['thumb']]);time.sleep(0.5)
        if os.path.exists(fn) and os.path.getsize(fn)>1000:
            subprocess.run(['convert',fn,'-resize','200x150^','-gravity','center','-extent','200x150','-gravity','south','-fill','yellow','-undercolor','#000a','-pointsize','22','-annotate','+0+2',f'{k} {i}',fn+'.s.png'])
            files.append(fn+'.s.png')
    if files:
        subprocess.run(['convert',*files,'+append',f'th/row_{k}.png']);rows.append(f'th/row_{k}.png')
subprocess.run(['convert',*rows,'-background','#222','-gravity','west','-append',sys.argv[2]])
