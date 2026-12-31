"""Transfer exact T1 independent logits to unchanged runs; corrected/curated teacher annotation overrides only the reviewed/new source rows. No official inputs."""
import pathlib,json,numpy as np
from checkpoint import sha,atom_json
root=pathlib.Path(__file__).resolve().parent.parent;old=root/'s3/data';new=root/'s10/data';td=root/'s4/models';M=root/'s10/models'
read=lambda p:[json.loads(l) for l in open(p)];meta=json.load(open(td/'teacher-train-logits.json'));assert meta['teacherTrainSha']==sha(old/'train.jsonl') and meta['studentRunsSha']==sha(old/'train.runs.jsonl') and meta['targetSha']==sha(td/'teacher-train-logits.f16')
a=read(old/'train.runs.jsonl');b=read(new/'train.runs.jsonl');old_idx=read(old/'train.index.jsonl');new_idx=read(new/'train.index.jsonl');off=np.cumsum([0]+[len(r['sy']) for r in a]);z=np.zeros((off[-1],12),np.float16);seen=np.zeros(off[-1],np.uint8);raw=np.fromfile(td/'teacher-train-logits.f16',dtype='<f2').reshape(-1,12)
for w in old_idx:
 ri=w['runId'];st=w['start'];o=w['offset'];lo=w['lo'];hi=w['hi'];z[off[ri]+lo:off[ri]+hi]=raw[o+lo-st:o+hi-st];seen[off[ri]+lo:off[ri]+hi]+=1
assert (seen==1).all();lookup={r['runKey']:i for i,r in enumerate(a)};assert len(lookup)==len(a);source={'authored-t4-curated','authored-t5-curated'};total=sum(w['length'] for w in new_idx);out=np.zeros((total,12),np.float16);y=np.fromfile(new/'train.y.bin',dtype=np.uint8).reshape(-1,12);counts={'unchangedWindows':0,'qualityWindows':0,'correctedOffsets':0}
for w in new_idx:
 r=b[w['runId']];o,n,st=w['offset'],w['length'],w['start'];
 if r['source'] in source:
  out[o:o+n]=np.where(y[o:o+n]>0,6.,-6.);counts['qualityWindows']+=1
 else:
  ri=lookup[r['runKey']];q=a[ri];assert q['n']==r['n'] and q['sy']==r['sy'];out[o:o+n]=z[off[ri]+st:off[ri]+st+n];counts['unchangedWindows']+=1
  changed=set(q['gold'])^set(r['gold'])
  for j in range(st,st+n):
   x1,x2=r['sy'][j]
   for u in changed:
    if x1<=u<x2:
     out[o+j-st,u-x1]=6. if u in r['gold'] else -6.;counts['correctedOffsets']+=1
p=M/'teacher-train-logits.f16';out.tofile(p);atom_json(p.with_suffix('.json'),{'teacherTrainSha':meta['teacherTrainSha'],'baseTrainSha':sha(old/'train.jsonl'),'teacherBestSha':meta['teacherBestSha'],'sourceTargetSha':meta['targetSha'],'studentTrainSha':sha(new/'train.jsonl'),'studentRunsSha':sha(new/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(out.shape),'reviewCount':counts});print('PASS exact unchanged-run transfer; explicit independent reviewed/curated labels',counts,out.shape)
