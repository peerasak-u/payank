"""Offline independent train-only structured posterior targets; does NOT run by default.
Usage (from this directory, after independent student data prep):
  OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 THREADS=1 PYTHONPATH=/tmp/payank-next/torchsite python structured_targets.py --student-data /tmp/payank-next/s12/data --out /tmp/payank-next/arena-distill/teacher-structured.f16
Requires posterior.so compiled by g++ -O3 -shared -fPIC -o posterior.so posterior.cpp.
Does not touch current student model. Only train split of t2-clean corpus. No official access.
"""
import argparse,ctypes,pathlib,sys,json,hashlib
import numpy as np
BASE=pathlib.Path('/tmp/payank-next'); HERE=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('--student-data',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True)
args=ap.parse_args()
assert args.out.parent.resolve()==HERE, 'write only in arena dir'
sys.path.insert(0,str(BASE/'t2-clean'));sys.path.insert(0,str(BASE));import train as t
import torch
from checkpoint import sha,atom_json
P=json.load(open(HERE/'posterior-report.json'))['selected']['all']
w=P['wT1'];alpha=P['alpha'];th=P['edgeThreshold'];temp=P['temperature'];margin=P['marginalThreshold']
c=ctypes.CDLL(str(HERE/'posterior.so')).posterior
fp=np.ctypeslib.ndpointer(np.float32,flags='C_CONTIGUOUS');bp=np.ctypeslib.ndpointer(np.uint8,flags='C_CONTIGUOUS')
c.argtypes=[ctypes.c_int,fp,fp,bp,ctypes.c_float,ctypes.c_float,ctypes.c_float,fp];c.restype=ctypes.c_int
student=args.student_data;assert sha(t.D/'train.jsonl')==sha(student/'train.jsonl')
tr=t.Dataset('train',{});off=np.cumsum([0]+[r['n'] for r in tr.runs]);N=int(off[-1])
z=np.zeros(N,np.float32);lp=np.zeros((N,25),np.float32)
char=np.zeros(N,np.uint16);seen=np.zeros(N,np.uint8)
teacher_paths=[]
for name,weight in [('t1',w),('t2-clean',1-w)]:
 if weight==0:continue
 td=BASE/name/'models';done=json.load(open(td/'done.json'));assert done['bestWeightsSha']==sha(td/'best.pt')
 # Selected snapshots must match the evidence, or re-evaluate teacher on same dev split first.
 checked=json.load(open(HERE/'posterior-report.json'))['checkpoints'][0 if name=='t1' else 1]
 assert checked==sha(td/'best.pt'),f'{name} snapshot changed; re-evaluate before selecting'
 m=t.Segmenter();m.load_state_dict(torch.load(td/'best.pt',map_location='cpu',weights_only=True));m.eval()
 teacher_paths.append({'id':name,'weight':weight,'best_sha':sha(td/'best.pt'),'done_sha':sha(td/'done.json')})
 first=not bool(seen.sum())
 with torch.inference_mode():
  for step,(x,y,mask,l,lw,idx) in enumerate(tr.batches(t.SEED,False)):
   b,p=m(x,True);b=b.numpy();p=torch.log_softmax(p,dim=-1).numpy();xx=x.numpy()
   for j,i in enumerate(idx):
    r=tr.idx[i];ri=r['runId'];lo,hi,st=r['lo'],r['hi'],r['start'];offset=off[ri]
    z[offset+lo:offset+hi]+=weight*b[j,lo-st:hi-st]
    lp[offset+lo:offset+hi]+=weight*p[j,lo-st:hi-st]
    if first:char[offset+lo:offset+hi]=xx[j,lo-st:hi-st,0];seen[offset+lo:offset+hi]+=1
   if step%200==0:print('offline train inference',name,step,flush=True)
assert (seen==1).all()
marks=np.array([ord(x)-0x0e00+2 for x in 'ัิีึืฺุู็่้๊๋์ํ๎']);leads=np.array([ord(x)-0x0e00+2 for x in 'เแโใไ'])
out=np.zeros(N,np.float32);fallback=0
for a,b in zip(off[:-1],off[1:]):
 xs=char[a:b];legal=np.ones(b-a,np.uint8)
 legal[1:]=(~np.isin(xs[1:],marks)&~np.isin(xs[:-1],leads)).astype(np.uint8)
 rc=c(b-a,z[a:b],lp[a:b],legal,alpha,th,temp,out[a:b])
 if rc:out[a:b]=z[a:b]-th;fallback+=1
 out[a:b]-=margin
runs=list(map(json.loads,open(student/'train.runs.jsonl')));idx=list(map(json.loads,open(student/'train.index.jsonl')))
assert len(runs)==len(tr.runs)
for a,b in zip(runs,tr.runs):assert a['n']==b['n'] and a['gold']==b['gold'] and a['source']==b['source'] and a['runKey']==b['runKey']
old={r['runKey']:set(r['gold']) for r in map(json.loads,open(BASE/'s3/data/train.runs.jsonl'))}
curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'}
y=np.fromfile(student/'train.y.bin',dtype=np.uint8).reshape(-1,12)
total=sum(r['length'] for r in idx);arr=np.zeros((total,12),np.float16)
corrected=quality=0
for r in idx:
 ri=r['runId'];run=runs[ri];sy=run['sy'];offset=r['offset'];st=r['start'];n=r['length']
 if run['source'] in curated:
  arr[offset:offset+n]=np.where(y[offset:offset+n]>0,6.,-6.);quality+=1;continue
 changed=old[run['runKey']]^set(run['gold'])
 for j in range(n):
  a,b=sy[st+j];arr[offset+j,:b-a]=out[off[ri]+a:off[ri]+b]
  for pos in changed:
   if a<=pos<b:arr[offset+j,pos-a]=6. if pos in run['gold'] else -6.;corrected+=1
arr.tofile(args.out)
atom_json(args.out.with_suffix('.json'),{'teacherModels':teacher_paths,'teacherTrainSha':sha(BASE/'s3/data/train.jsonl') if w==1 else 'mixed-independent','studentTrainSha':sha(student/'train.jsonl'),'studentRunsSha':sha(student/'train.runs.jsonl'),'targetSha':sha(args.out),'shape':list(arr.shape),'selection':P,'fallbackRuns':fallback,'curatedWindows':quality,'correctedOffsets':corrected})
print('done',arr.shape,'corrected',corrected,'curated',quality,'fallback',fallback,sha(args.out),flush=True)
