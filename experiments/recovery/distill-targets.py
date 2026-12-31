"""Export fresh T1 soft boundary logits on independent training runs only. Never accesses official benchmark files."""
import train as t, json, pathlib, numpy as np, torch
from checkpoint import sha,atom_json
from collections import defaultdict
root=pathlib.Path(__file__).resolve().parent.parent
done=json.load(open(t.M/'done.json'));assert done['bestWeightsSha']==sha(t.M/'best.pt');m=t.Segmenter();m.load_state_dict(torch.load(t.M/'best.pt',map_location='cpu',weights_only=True));m.eval();tr=t.Dataset('train',{});offs=np.cumsum([0]+[r['n'] for r in tr.runs]);z=np.zeros(offs[-1],np.float32);seen=np.zeros(offs[-1],np.uint8)
with torch.inference_mode():
 for step,(x,y,mask,l,w,idx) in enumerate(tr.batches(t.SEED,False)):
  logits=m(x).numpy()
  for j,i in enumerate(idx):
   r=tr.idx[i];lo,hi,st,ri=r['lo'],r['hi'],r['start'],r['runId'];z[offs[ri]+lo:offs[ri]+hi]=logits[j,lo-st:hi-st];seen[offs[ri]+lo:offs[ri]+hi]+=1
  if step%200==0:print('teacher logits',step,flush=True)
assert (seen==1).all(),(np.unique(seen,return_counts=True))
s3=root/'s3/data';runs=[json.loads(l) for l in open(s3/'train.runs.jsonl')];idx=[json.loads(l) for l in open(s3/'train.index.jsonl')];total=sum(r['length'] for r in idx);out=np.zeros((total,12),np.float16)
assert len(runs)==len(tr.runs)
for a,b in zip(runs,tr.runs):assert a['n']==b['n'] and a['gold']==b['gold'] and a['source']==b['source'] and a['runKey']==b['runKey']
for r in idx:
 ri=r['runId'];sy=runs[ri]['sy'];off=r['offset'];st=r['start']
 for j in range(r['length']):
  a,b=sy[st+j];out[off+j,:b-a]=z[offs[ri]+a:offs[ri]+b]
p=root/'s4/models/teacher-train-logits.f16';out.tofile(p);atom_json(p.with_suffix('.json'),{'teacherBestSha':sha(t.M/'best.pt'),'teacherTrainSha':sha(t.D/'train.jsonl'),'studentTrainSha':sha(s3/'train.jsonl'),'studentRunsSha':sha(s3/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(out.shape),'teacherDoneSha':sha(t.M/'done.json')});print('DONE',p,out.shape,flush=True)
