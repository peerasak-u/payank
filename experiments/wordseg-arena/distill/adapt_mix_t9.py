"""Adapt frozen aligned train-only T8 teacher mixture to T9 relabeling.
No inference, no official data, no hidden reserve, no active model modifications.
Exact immutable text/source/run/window/feature mapping; only verified hard cuts and fully reviewed rows updated.
"""
import json,hashlib,pathlib,re,numpy as np,collections
HERE=pathlib.Path(__file__).resolve().parent;BASE=HERE.parent.parent
T8=BASE/'t8-data';T9=BASE/'t9-data';P8=HERE/'teacher-mix-t8.f16'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
source=json.load(open(P8.with_suffix('.json')))
assert source['targetSha']==sha(P8) and source['studentTrainSha']==sha(T8/'train.jsonl') and source['studentRunsSha']==sha(T8/'train.runs.jsonl')
expected=json.load(open(BASE/'quality-t9'/'summary.json'))['sha256'];assert sha(T9/'train.jsonl')==expected
r8=[json.loads(l) for l in open(T8/'train.jsonl')];r9=[json.loads(l) for l in open(T9/'train.jsonl')]
assert len(r8)==len(r9)==35911
assert all((a['text'],a['source'])==(b['text'],b['source']) for a,b in zip(r8,r9))
runs8=[json.loads(l) for l in open(T8/'train.runs.jsonl')];runs9=[json.loads(l) for l in open(T9/'train.runs.jsonl')]
assert len(runs8)==len(runs9)==source['runs']
keys=('runId','runKey','n','source','sy')
for a,b in zip(runs8,runs9):assert all(a[k]==b[k] for k in keys)
i8=[json.loads(l) for l in open(T8/'train.index.jsonl')];i9=[json.loads(l) for l in open(T9/'train.index.jsonl')]
assert len(i8)==len(i9)
coords=('runId','offset','start','length','pad','lo','hi','source')
for a,b in zip(i8,i9):assert all(a[k]==b[k] for k in coords)
assert sha(T8/'train.x.bin')==sha(T9/'train.x.bin') and sha(T8/'train.local.bin')==sha(T9/'train.local.bin')
arr8=np.fromfile(P8,'<f2').reshape(-1,12);arr=arr8.copy()
y8=np.fromfile(T8/'train.y.bin',np.uint8).reshape(-1,12);y9=np.fromfile(T9/'train.y.bin',np.uint8).reshape(-1,12)
assert arr.shape==y8.shape==y9.shape and list(arr.shape)==source['shape']
assert (T9/'train.mask.bin').stat().st_size==arr.size
assert sum(r['length'] for r in i9)==len(arr)
thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+');u16=lambda s:len(s.encode('utf-16-le'))//2
full8=set();full9=set();verified8={};verified9={};rr=0
for a,b in zip(r8,r9):
 text=b['text'];src=b['source'];ca=set(a.get('verifiedCuts',[]));cb=set(b.get('verifiedCuts',[]))
 for m in thai.finditer(text):
  if len(m.group())<2:continue
  lo=u16(text[:m.start()]);hi=u16(text[:m.end()]);rk=hashlib.sha256(json.dumps([src,text,lo,hi,m.group()],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
  assert rk==runs9[rr]['runKey']
  if a.get('qualityReviewed'):full8.add(rr)
  if b.get('qualityReviewed'):full9.add(rr)
  va={c-lo for c in ca if lo<c<hi};vb={c-lo for c in cb if lo<c<hi}
  if va:verified8[rr]=va
  if vb:verified9[rr]=vb
  rr+=1
assert rr==len(runs9) and full8<=full9
curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'}
stats=collections.Counter();opts=collections.Counter();changedmask=np.zeros(arr.shape,bool)
for w in i9:
 ri=w['runId'];run=runs9[ri];sy=run['sy'];o=w['offset'];st=w['start'];n=w['length'];g9=set(run['gold']);g8=set(runs8[ri]['gold']);diff=g8^g9
 if run['source'] in curated:
  assert not diff and np.array_equal(arr[o:o+n],np.where(y9[o:o+n]>0,6.,-6.))
  stats['curatedHard']+=1;continue
 if ri in full9:
  desired=np.where(y9[o:o+n]>0,6.,-6.)
  stats['existingReviewedHard' if ri in full8 else 'newReviewedHard']+=1
  changedmask[o:o+n]=True;arr[o:o+n]=desired
  opts['hardWindowLabelChanges']+=int(np.count_nonzero(y8[o:o+n]!=y9[o:o+n]))
  continue
 hard=diff|verified9.get(ri,set())
 # Re-assert all existing and newly verified exact cut positions, no other logits changed.
 for j in range(n):
  a,b=sy[st+j];assert 0<=a<b<=run['n'] and b-a<=12
  for k in hard:
   if a<=k<b:
    row=o+j;slot=k-a;desired=np.float16(6 if k in g9 else -6)
    if arr[row,slot]!=desired:opts['selectiveTargetChanges']+=1
    arr[row,slot]=desired;changedmask[row,slot]=True
    opts['verifiedOffsets']+=1;opts['changedCuts']+=int(k in diff)
    opts['newVerifiedOffsets']+=int(k not in verified8.get(ri,set()) and k in verified9.get(ri,set()))
 stats['mixed']+=1
assert np.array_equal(arr[~changedmask],arr8[~changedmask]) and np.isfinite(arr).all()
opts['allDifferentFloat16Values']=int(np.count_nonzero(arr!=arr8))
p=HERE/'teacher-mix-t9.f16';arr.tofile(p)
meta=source|{'parentTargetSha':source['targetSha'],'parentStudentTrainSha':source['studentTrainSha'],'parentStudentRunsSha':source['studentRunsSha'],'studentTrainSha':sha(T9/'train.jsonl'),'studentRunsSha':sha(T9/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(arr.shape),'qualityReviewedRuns':len(full9),'qualityReviewedRows':sum(bool(x.get('qualityReviewed')) for x in r9),'previousQualityReviewedRuns':len(full8),'newQualityReviewedRuns':len(full9-full8),'windows':dict(stats),'correctedOffsets':dict(opts),'note':'T9 relabel adaptation of immutable T8 train-only fresh T1+T2 .5/.5-.5 mixture. Exact row/run/window and byte-identical x/local features; all quality-reviewed and curated windows hard ±6; every T8→T9 changed or explicitly verified cut hard ±6. Other logits bit preserved. No official or hidden reserve.'}
p.with_suffix('.json').write_text(json.dumps(meta,indent=2))
print(json.dumps({k:meta[k] for k in ['targetSha','shape','qualityReviewedRows','qualityReviewedRuns','newQualityReviewedRuns','windows','correctedOffsets']},indent=2))
