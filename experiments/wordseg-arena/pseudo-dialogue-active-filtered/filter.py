"""Remove all newly hard-reviewed T15 rows from immutable combined gated pseudo branch."""
import pathlib,json,hashlib,numpy as np
H=pathlib.Path(__file__).resolve().parent;B=H.parent.parent;P=H.parent/'pseudo-dialogue-combined';R=B/'arena-corpus-new/dialogue-active/review-gold.jsonl'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(R)=='a030c89a40e806041ab5c4d87f4b1049a126b48b8e08748abf7a956e5c1bee13'
m=json.load(open(P/'teacher-targets.json'));assert m['targetSha']==sha(P/'train.teacher-logits.f16') and m['maskSha']==sha(P/'train.mask.bin') and m['studentTrainSha']==sha(P/'pseudo-texts.jsonl')
exclude={(source,str(id)):h for source,id,h,c in map(json.loads,R.open())};assert len(exclude)==150
rows=[];rowmap={};removed=0
for i,r in enumerate(map(json.loads,(P/'pseudo-texts.jsonl').open())):
 k=(r['source'],str(r.get('tatoebaId',r.get('massiveId'))))
 if k in exclude:assert exclude[k]==r['textSha256'];removed+=1;continue
 rowmap[i]=len(rows);rows.append(r)
assert removed==150 and len(rows)==1713
runs=[];runmap={}
for r in map(json.loads,(P/'train.runs.jsonl').open()):
 if r['rowId'] not in rowmap:continue
 runmap[r['runId']]=len(runs);runs.append(r|{'runId':len(runs),'rowId':rowmap[r['rowId']]})
dtype={'train.x.bin':('<u2',6),'train.local.bin':('<u2',24),'train.legal.bin':('uint8',12),'train.length.bin':('uint8',1),'train.mask.bin':('uint8',12),'train.teacher-logits.f16':('<f2',12)}
arr={n:np.memmap(P/n,mode='r',dtype=d).reshape(-1,k) for n,(d,k) in dtype.items()};fs={n:(H/n).open('wb') for n in arr}
idx=[];off=0
for w in map(json.loads,(P/'train.index.jsonl').open()):
 if w['runId'] not in runmap:continue
 a=w['offset'];n=w['length'];idx.append(w|{'runId':runmap[w['runId']],'offset':off})
 for name,v in arr.items():fs[name].write(v[a:a+n].tobytes())
 off+=n
for f in fs.values():f.close()
for name,r in [('pseudo-texts.jsonl',rows),('train.runs.jsonl',runs),('train.index.jsonl',idx)]:(H/name).write_text(''.join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n' for x in r))
mask=np.memmap(H/'train.mask.bin',mode='r',dtype=np.uint8);z=np.memmap(H/'train.teacher-logits.f16',mode='r',dtype='<f2');legal=np.memmap(H/'train.legal.bin',mode='r',dtype=np.uint8);pos=int(((z>0)&(mask>0)).sum());neg=int(((z<0)&(mask>0)).sum());assert pos+neg==mask.sum() and len(mask)==off*12
meta={'parentManifestSha':sha(P/'teacher-targets.json'),'excludedReviewManifestSha':sha(R),'excludedRows':150,'studentTrainSha':sha(H/'pseudo-texts.jsonl'),'studentRunsSha':sha(H/'train.runs.jsonl'),'targetSha':sha(H/'train.teacher-logits.f16'),'maskSha':sha(H/'train.mask.bin'),'shape':[off,12],'rows':len(rows),'runs':len(runs),'legalPositions':int(legal.sum()),'positiveGate':pos,'negativeGate':neg,'gateCoverage':float(mask.sum()/legal.sum()),'teacherMix':m['teacherMix'],'gate':m['gate'],'note':'Only remove 150 now independently blind-labeled hard gold rows; all retained masks and soft values bit-identical, no newly inferred labels.'}
(H/'teacher-targets.json').write_text(json.dumps(meta,indent=2));print(meta)
