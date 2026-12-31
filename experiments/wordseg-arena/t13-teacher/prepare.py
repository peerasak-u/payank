"""Exact T12 hard labels/active masks projected onto immutable T2 char features."""
import json,hashlib,pathlib,collections,re,shutil,numpy as np
H=pathlib.Path(__file__).resolve().parent; B=H.parent.parent; D=H/'data'; T=B/'t12-data'; P=B/'t2-clean/data'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:[json.loads(l) for l in p.open()]
rows=read(T/'train.jsonl'); old=read(P/'train.jsonl')
assert len(rows)==len(old)==35911
assert all((a['text'],a['source'])==(b['text'],b['source']) for a,b in zip(rows,old))
assert sha(T/'train.jsonl')==json.load(open(B/'quality-t12/summary.json'))['sha256']
rs=read(T/'train.runs.jsonl'); pr=read(P/'train.runs.jsonl'); assert len(rs)==len(pr)
assert all((a['runKey'],a['n'],a['source'])==(b['runKey'],b['n'],b['source']) for a,b in zip(rs,pr))
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+');mark=set('ัิีึืฺุู็่้๊๋์ํ๎');lead=set('เแโใไ');u16=lambda s:len(s.encode('utf-16-le'))//2
legal=[];hard=[];weights=[];ri=0
curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'}
for r in rows:
 for m in thai.finditer(r['text']):
  s=m.group()
  if len(s)<2:continue
  a=u16(r['text'][:m.start()]);b=u16(r['text'][:m.end()]);key=hashlib.sha256(json.dumps([r['source'],r['text'],a,b,s],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
  assert rs[ri]['runKey']==key and rs[ri]['n']==len(s)
  l=np.array([False]+[s[i] not in mark and s[i-1] not in lead for i in range(1,len(s))],bool);legal.append(l)
  h=np.full(len(s),bool(r.get('qualityReviewed')) or r['source'] in curated)
  for k in r.get('verifiedCuts',[]):
   if a<k<b:h[k-a]=True
  hard.append(h);weights.append(r['weight']);ri+=1
assert ri==len(rs)
sm=np.memmap(T/'train.mask.bin','r',dtype='uint8').reshape(-1,12) if False else np.memmap(T/'train.mask.bin',mode='r',dtype='uint8').reshape(-1,12)
sy=np.memmap(T/'train.y.bin',mode='r',dtype='uint8').reshape(-1,12)
ms=[np.zeros(r['n'],np.uint8) for r in rs];ys=[np.zeros(r['n'],np.uint8) for r in rs];seen=[np.zeros(r['n'],np.uint8) for r in rs]
si=read(T/'train.index.jsonl')
for w in si:
 i=w['runId'];r=rs[i];o=w['offset']
 for j in range(w['lo'],w['hi']):
  a,b=r['sy'][j];q=o+j-w['start'];ms[i][a:b]=sm[q,:b-a];ys[i][a:b]=sy[q,:b-a];seen[i][a:b]+=1
assert all(np.all(s==1) for s in seen)
assert sum(m.sum() for m in ms)==int(sm.sum())
span=[];mass=collections.defaultdict(float);stats=collections.Counter()
for i,r in enumerate(rs):
 n=r['n'];l=legal[i];m=ms[i];y=ys[i];g=r['gold']; assert not np.any(m[~l]);assert set(np.flatnonzero(y[1:])+1)==set(g[1:-1]); h=hard[i]&l
 assert np.all(m[h]), (i,'verified legal cut masked')
 v=np.full(n,255,np.uint8)
 for a,b in zip(g,g[1:]):
  # Fully observed legal interior AND both positive endpoint conditions.
  if (a==0 or m[a]) and (b==n or m[b]) and np.all(m[a+1:b][l[a+1:b]]):v[a]=min(25,b-a)-1
 span.append(v); mass[r['source']]+=float(m.sum())*weights[i];stats['spanStarts']+=int((v!=255).sum());stats['active']+=int(m.sum());stats['hardActive']+=int(h.sum())
ix=read(P/'train.index.jsonl'); N=sum(w['length'] for w in ix)
y=np.zeros(N,np.uint8);m=np.zeros(N,np.uint8);lt=np.full(N,255,np.uint8);hw=np.zeros(N,np.uint8); coverage=[np.zeros(r['n'],np.uint8) for r in rs]
for w in ix:
 i=w['runId']; start=w['start']; end=start+w['length']; a=w['offset']; lo=w['lo']; hi=w['hi']; j=a+lo-start;k=a+hi-start
 assert w['source']==rs[i]['source'] and end<=rs[i]['n']
 w['weight']=weights[i]
 y[j:k]=ys[i][lo:hi];m[j:k]=ms[i][lo:hi];hw[j:k]=hard[i][lo:hi]&legal[i][lo:hi]
 # segment must also fit the actual window, except truncated 25+ category still needs actual endpoint inside context
 ends={a:b for a,b in zip(rs[i]['gold'],rs[i]['gold'][1:])}
 for pos in range(lo,hi):
  if span[i][pos]!=255 and ends[pos]<=end:lt[a+pos-start]=span[i][pos]
 coverage[i][lo:hi]+=1
assert all(np.all(c==1) for c in coverage) and int(m.sum())==stats['active']
assert P.joinpath('train.x.bin').stat().st_size==N*12
shutil.copyfile(P/'train.x.bin',D/'train.x.bin')
for arr,name in [(y,'y'),(m,'mask'),(lt,'length'),(hw,'hard')]:arr.tofile(D/f'train.{name}.bin')
with (D/'train.index.jsonl').open('w') as f:
 for w in ix:f.write(json.dumps(w,separators=(',',':'))+'\n')
with (D/'train.runs.jsonl').open('w') as f:
 for r in rs:f.write(json.dumps({'runKey':r['runKey'],'source':r['source'],'n':r['n'],'gold':r['gold'],'qualityReviewed':r.get('qualityReviewed',False)},separators=(',',':'))+'\n')
median=float(np.median(list(mass.values())));mu={s:max(.6,min(2.,(median/v)**.35)) for s,v in mass.items()}; norm=sum(mass.values())/sum(v*mu[s] for s,v in mass.items());mu={s:v*norm for s,v in mu.items()}
meta={'trainSourceSha':sha(T/'train.jsonl'),'studentRunsSha':sha(T/'train.runs.jsonl'),'studentMaskSha':sha(T/'train.mask.bin'),'oldCharFeatureSha':sha(P/'train.x.bin'),'files':{p.name:sha(p) for p in D.glob('train.*')},'rows':len(rows),'runs':len(rs),'windows':len(ix),'charInstances':N,'counts':dict(stats),'actualSpanLabels':int((lt!=255).sum()),'multipliers':mu,'weighting':'active-boundary mass, reviewed/verified legal active positions +1.5x', 'note':'Same source/text identities T2->T12; T12 legal observed targets fully projected; no official inputs or held labels in training.'}
(H/'prepared.json').write_text(json.dumps(meta,indent=2)); print(json.dumps(meta),flush=True)
