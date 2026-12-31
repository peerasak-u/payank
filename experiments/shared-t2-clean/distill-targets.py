"""Fresh T2 offline teacher inference on the cleaned training corpus ONLY; no official benchmarks."""
import train as t,json,pathlib,numpy as np,torch
from checkpoint import sha,atom_json
root=pathlib.Path(__file__).resolve().parent.parent;sd=root/'s12/data';M=root/'s12/models'
done=json.load(open(t.M/'done.json'));assert done['bestWeightsSha']==sha(t.M/'best.pt');m=t.Segmenter();m.load_state_dict(torch.load(t.M/'best.pt',map_location='cpu',weights_only=True));m.eval();tr=t.Dataset('train',{});offs=np.cumsum([0]+[r['n'] for r in tr.runs]);z=np.zeros(offs[-1],np.float32);seen=np.zeros(offs[-1],np.uint8)
with torch.inference_mode():
 for step,(x,y,mask,l,w,idx) in enumerate(tr.batches(t.SEED,False)):
  logits=m(x).numpy()
  for j,i in enumerate(idx):
   r=tr.idx[i];lo,hi,st,ri=r['lo'],r['hi'],r['start'],r['runId'];z[offs[ri]+lo:offs[ri]+hi]=logits[j,lo-st:hi-st];seen[offs[ri]+lo:offs[ri]+hi]+=1
  if step%200==0:print('teacher logits',step,flush=True)
assert (seen==1).all()
runs=[json.loads(l) for l in open(sd/'train.runs.jsonl')];idx=[json.loads(l) for l in open(sd/'train.index.jsonl')];total=sum(r['length'] for r in idx);out=np.zeros((total,12),np.float16)
assert len(runs)==len(tr.runs) and sha(t.D/'train.jsonl')==sha(sd/'train.jsonl')
for a,b in zip(runs,tr.runs):assert a['n']==b['n'] and a['gold']==b['gold'] and a['source']==b['source'] and a['runKey']==b['runKey']
# Preserve explicit high-confidence correction targets and original assistant-reviewed labels from the same clean data.
# Build exact run-relative verified cut positions in source order with UTF16 offsets.
# Use previously materialized S11 run-key gold to identify only corrected vs original S3 gold; T7/T5/T4 curated direct labels.
old={r['runKey']:set(r['gold']) for r in map(json.loads,open(root/'s3/data/train.runs.jsonl'))}
curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'};y=np.fromfile(sd/'train.y.bin',dtype=np.uint8).reshape(-1,12);corrected=0;quality=0
for r in idx:
 ri=r['runId'];run=runs[ri];sy=run['sy'];off=r['offset'];st=r['start'];n=r['length']
 if run['source'] in curated:
  out[off:off+n]=np.where(y[off:off+n]>0,6.,-6.);quality+=1;continue
 changed=old[run['runKey']]^set(run['gold'])
 for j in range(n):
  a,b=sy[st+j];out[off+j,:b-a]=z[offs[ri]+a:offs[ri]+b]
  for c in changed:
   if a<=c<b:out[off+j,c-a]=6. if c in run['gold'] else -6.;corrected+=1
p=M/'teacher-train-logits.f16';out.tofile(p);atom_json(p.with_suffix('.json'),{'teacherBestSha':sha(t.M/'best.pt'),'teacherTrainSha':sha(t.D/'train.jsonl'),'studentTrainSha':sha(sd/'train.jsonl'),'studentRunsSha':sha(sd/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(out.shape),'teacherDoneSha':sha(t.M/'done.json'),'curatedWindows':quality,'correctedOffsets':corrected});print('fresh T2 targets',out.shape,quality,corrected,flush=True)
