"""Generate D3 T8 independent train-only fractional teacher targets.
Fresh raw char inference T1 and final T2 on exactly same T6+T7 texts, not already benchmark-exposed models.
Run with THREADS=1 PYTHONPATH=/tmp/payank-next/torchsite; no external/official input.
"""
import os,json,hashlib,pathlib,sys,re,collections,numpy as np
BASE=pathlib.Path('/tmp/payank-next');HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(BASE/'t2-clean'));sys.path.insert(0,str(BASE))
import train as t,torch
from checkpoint import sha
torch.set_num_threads(1)
T8=BASE/'t8-data';TD=BASE/'t2-clean'/'data'
freeze=json.load(open(HERE/'frozen-fit.json'));sel=freeze['selected']['overall'];assert sel['family']=='mix-boundary' and sel['wT1']==.5 and sel['alpha']==0 and sel['marginalThreshold']==.5
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
u16=lambda s:len(s.encode('utf-16-le'))//2
train=[json.loads(l) for l in open(TD/'train.jsonl')];rows=[json.loads(l) for l in open(T8/'train.jsonl')]
assert len(train)==len(rows)==35911
assert all(a['text']==b['text'] and a['source']==b['source'] for a,b in zip(train,rows))
runs=[json.loads(l) for l in open(TD/'train.runs.jsonl')];r8=[json.loads(l) for l in open(T8/'train.runs.jsonl')]
assert len(runs)==len(r8)
for a,b in zip(runs,r8):assert (a['runKey'],a['n'],a['source'])==(b['runKey'],b['n'],b['source'])
off=np.cumsum([0]+[r['n'] for r in runs]);N=int(off[-1]);z=np.zeros(N,np.float32)
idx=[json.loads(l) for l in open(TD/'train.index.jsonl')];x=np.memmap(TD/'train.x.bin','<u2','r').reshape(-1,6)
groups=collections.defaultdict(list)
for r in idx:groups[r['pad']].append(r)
teacher=[];seed_sha=[freeze['teacher1Sha'],freeze['teacher2Sha']]
for name,ch in zip(['t1','t2-clean'],seed_sha):
 path=BASE/name/'models';done=json.load(open(path/'done.json'));wsha=sha(path/'best.pt');assert wsha==done['bestWeightsSha']==ch
 m=t.Segmenter();m.load_state_dict(torch.load(path/'best.pt',map_location='cpu',weights_only=True));m.eval()
 aout=np.zeros(N,np.float32);seen=np.zeros(N,np.uint8);step=0
 with torch.inference_mode():
  for pad,rs in groups.items():
   for a in range(0,len(rs),256):
    rr=rs[a:a+256];xx=np.zeros((len(rr),pad,6),np.int64)
    for j,r in enumerate(rr):xx[j,:r['length']]=x[r['offset']:r['offset']+r['length']]
    q=m(torch.from_numpy(xx)).numpy()
    for j,r in enumerate(rr):
     i=r['runId'];lo,hi,st=r['lo'],r['hi'],r['start'];aout[off[i]+lo:off[i]+hi]=q[j,lo-st:hi-st]
     seen[off[i]+lo:off[i]+hi]+=1
    step+=1
    if step%100==0:print('teacher',name,'batch',step,flush=True)
 assert (seen==1).all()
 z+=.5*aout;teacher.append({'id':name,'weight':.5,'bestSha':wsha,'doneSha':sha(path/'done.json'),'rawLogitSha':hashlib.sha256(aout.tobytes()).hexdigest()})
 del aout,m,seen
z-=.5
# T8 quality review uses same raw run identities, different hard labels.
quality=set();verified={};rr=0
for row in rows:
 text=row['text'];src=row['source'];cuts=set(row.get('verifiedCuts',[]))
 for ma in thai.finditer(text):
  if len(ma.group())<2:continue
  a=u16(text[:ma.start()]);b=u16(text[:ma.end()]);key=hashlib.sha256(json.dumps([src,text,a,b,ma.group()],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
  assert key==r8[rr]['runKey']
  if row.get('qualityReviewed'):quality.add(rr)
  rel={k-a for k in cuts if a<k<b}
  if rel:verified[rr]=rel
  rr+=1
assert rr==len(r8)
curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'}
old={r['runKey']:set(r['gold']) for r in map(json.loads,open(BASE/'s3/data/train.runs.jsonl'))}
i8=[json.loads(l) for l in open(T8/'train.index.jsonl')]
y=np.fromfile(T8/'train.y.bin',np.uint8).reshape(-1,12)
arr=np.zeros(y.shape,np.float16);windows=collections.Counter();cutstats=collections.Counter()
for w in i8:
 ri=w['runId'];run=r8[ri];sy=run['sy'];o=w['offset'];st=w['start'];n=w['length']
 assert o+n<=len(arr) and st+n<=len(sy)
 if run['source'] in curated:
  arr[o:o+n]=np.where(y[o:o+n]>0,6.,-6.);windows['curatedHard']+=1;continue
 if ri in quality:
  arr[o:o+n]=np.where(y[o:o+n]>0,6.,-6.);windows['qualityReviewedHard']+=1;continue
 g=set(run['gold']);oldg=old[run['runKey']];prev=set(runs[ri]['gold']);hard=(g^oldg)|(g^prev)|verified.get(ri,set())
 windows['mixed']+=1
 for j in range(n):
  a,b=sy[st+j];assert 0<=a<b<=run['n'] and b-a<=12
  arr[o+j,:b-a]=z[off[ri]+a:off[ri]+b]
  for k in hard:
   if a<=k<b:
    arr[o+j,k-a]=6. if k in g else -6.
    cutstats['override']+=1;cutstats['changedFromOld']+=int(k in (g^oldg));cutstats['changedFromT6T7']+=int(k in (g^prev));cutstats['declaredVerified']+=int(k in verified.get(ri,set()))
assert sum(w['length'] for w in i8)==len(y) and np.isfinite(arr).all()
p=HERE/'teacher-mix-t8.f16';arr.tofile(p)
meta={'teacherModels':teacher,'teacherTrainSha':'mixed-independent','studentTrainSha':sha(T8/'train.jsonl'),'studentRunsSha':sha(T8/'train.runs.jsonl'),'sourceTeacherTrainSha':sha(TD/'train.jsonl'),'sourceTeacherRunsSha':sha(TD/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(arr.shape),'selection':sel,'freezeSha':sha(HERE/'frozen-fit.json'),'cleanDevSha':freeze['cleanSha'],'rows':len(rows),'runs':len(r8),'teacherCharCount':N,'qualityReviewedRuns':len(quality),'windows':dict(windows),'correctedOffsets':dict(cutstats),'note':'Fresh train-only teacher logits from independently trained T1 and final T2; exact run identity and 100% char center coverage; all curated/qualityReviewed windows hard and explicit reviewed cuts preserved. No official or hidden reserve.'}
p.with_suffix('.json').write_text(json.dumps(meta,indent=2))
print(json.dumps({k:meta[k] for k in ['targetSha','shape','rows','runs','teacherCharCount','qualityReviewedRuns','windows','correctedOffsets']},indent=2))
