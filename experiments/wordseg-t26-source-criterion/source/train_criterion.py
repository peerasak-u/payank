import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,time,math,statistics,hashlib,gc
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
from collections import Counter
import scipy.sparse as sp
H=2**20
NFEAT=41
S=int(os.getenv("PILOT_SEED","20261231"))
FOLD=int(os.getenv("WEAK_FOLD","0"))
PREFIX=os.getenv("PILOT_PREFIX","")
assert -1<=FOLD<5
D=Path('../t23-refine-data')
DEV=Path('../t18-repair-data')
def hashed(v,namespace,p=0):
    # uint32 avalanche identical to JS imul
    k=np.asarray(v,np.uint32)^np.uint32((namespace*0x9e3779b9)&0xffffffff)^np.asarray(p,np.uint32)*np.uint32(0x27d4eb2d)
    k=(k^(k>>16))*np.uint32(0x7feb352d)
    k=(k^(k>>15))*np.uint32(0x846ca68b)
    k=k^(k>>16)
    return k&(H-1)
def prepare(n,D):
    idx=[json.loads(l) for l in open(D/f'{n}.index.jsonl')]
    rr=[json.loads(l) for l in open(D/f'{n}.runs.jsonl')]
    xx=np.fromfile(D/f'{n}.x.bin',dtype='<u2').reshape(-1,6)
    ll=np.fromfile(D/f'{n}.local.bin',dtype='<u2').reshape(-1,12,2)
    yy=np.fromfile(D/f'{n}.y.bin',dtype=np.uint8).reshape(-1,12)
    mm=np.fromfile(D/f'{n}.mask.bin',dtype=np.uint8).reshape(-1,12)
    row,off=np.nonzero(mm)
    pos=off.astype(np.uint32)
    prev=np.zeros(len(xx),np.uint16);nxt=prev.copy()
    weight=np.zeros(len(xx),np.float32)
    locrun=np.zeros(len(xx),np.int32)
    win_row=np.zeros(len(xx),np.int32)
    # index windows match original rows; each active char belongs to one center
    masses=Counter()
    for rec in idx:masses[rec['source']]+=rec['length']*rec.get('weight',1.)
    med=statistics.median(masses.values())
    mult={k:max(.6,min(2.,(med/v)**.35)) if n=='train' else 1. for k,v in masses.items()}
    for ri,rec in enumerate(idx):
        p=rec['offset'];end=p+rec['length'];prev[p+1:end]=xx[p:end-1,0];nxt[p:end-1]=xx[p+1:end,0];weight[p:end]=rec.get('weight',1.)*mult[rec['source']]
        locrun[p:end]=rec['runId'];win_row[p:end]=ri
    weakgroup={'wiki':0,'tatoeba':1,'talpco-weakword':2,'syntheticNER':3}
    group=np.array([weakgroup.get(r['source'],-1) if not r.get('qualityReviewed',False) else -1 for r in rr],np.int8)
    # Keep all reviewed/authored; sample weak source by stable train-only whole-run key. No official access.
    if n=='train' and FOLD>=0:
        chosen=np.array([group[i]<0 or int(rec['runKey'][:8],16)%5==FOLD for i,rec in enumerate(rr)])
        keep=chosen[locrun[row]]
        row,off,pos=row[keep],off[keep],pos[keep]
    x=xx[row].astype(np.uint32)
    a=ll[row,off,0].astype(np.uint32)
    b=ll[row,off,1].astype(np.uint32)
    p=pos
    f=[]
    f.append(hashed(p,0))
    for k in range(6):f.append(hashed(x[:,k],k+1,p))
    f.append(hashed(a,7))
    f.append(hashed(b,8))
    f.append(hashed(b,9,p))
    f.append(hashed(a+((x[:,5])<<13),10))
    f.append(hashed(b+((x[:,5])<<14),11))
    f.append(hashed(b+((x[:,0])<<14),12))
    f.append(hashed(a+((x[:,0])<<13),13))
    f.append(hashed(prev[row],14,p))
    f.append(hashed(nxt[row],15,p))
    f.append(hashed(a+((x[:,1])<<13),16))
    f.append(hashed(a+((x[:,2])<<13),17))
    f.append(hashed(b+((x[:,1])<<14),18))
    f.append(hashed(b+((x[:,2])<<14),19))
    f.append(hashed(b+((x[:,3])<<14),20))
    # Exact raw character features: preserve left/right gram identity in larger hash space.
    import re
    texts=[];guards=[]
    for line in open(D/f'{n}.jsonl'):
        rec=json.loads(line);txt=rec['text'];verified=set(rec.get('verifiedCuts',[]))
        for m in re.finditer(r'[ก-ฮะ-ฺเ-๎]+',txt):
            t=m.group()
            if len(t)<2:continue
            start16=len(txt[:m.start()].encode('utf-16-le'))//2
            texts.append(t);guards.append([v-start16 for v in verified if start16<=v<start16+len(t)])
    assert len(texts)==len(rr)
    buf=np.zeros(sum(len(t)+12 for t in texts),np.uint32)
    verified_buf=np.zeros(len(buf),np.bool_)
    starts=[];p0=0
    for t,r,g in zip(texts,rr,guards):
        assert len(t)==r['n'];starts.append(p0+6);buf[p0+6:p0+6+len(t)]=[ord(c) for c in t]
        for gp in g:verified_buf[p0+6+gp]=True
        p0+=len(t)+12
    starts=np.asarray(starts,np.int32)
    cp=np.zeros(len(xx),np.int32)
    for rec in idx:
        r=rr[rec['runId']];a=rec['offset'];l=rec['length']
        cp[a:a+l]=starts[rec['runId']]+np.array([r['sy'][rec['start']+j][0] for j in range(l)],np.int32)
    cp=cp[row]+off
    L=[];R=[];lv=np.zeros(len(cp),np.uint32);rv=lv.copy()
    for j in range(1,6):
        lv=lv*np.uint32(16777619)+buf[cp-j];rv=rv*np.uint32(16777619)+buf[cp+j-1]
        L.append(lv.copy());R.append(rv.copy())
        f.append(hashed(lv,21+(j-1)*2));f.append(hashed(rv,22+(j-1)*2))
    for k,(i,j) in enumerate([(0,0),(1,0),(0,1),(1,1),(2,1),(1,2),(2,2),(3,1),(1,3),(3,3)]):
        f.append(hashed(L[i]*np.uint32(31)+R[j],31+k))
    assert len(f)==NFEAT
    inds=np.stack(f,axis=1).view(np.int32).ravel();del f;gc.collect()
    X=csr_matrix((np.ones(len(inds),dtype=np.float32),inds,np.arange(0,len(inds)+1,NFEAT,dtype=np.int32)),shape=(len(row),H))
    # exact map to full dev positions
    if n=='dev':
        abspos=np.zeros(len(xx),np.int32)
        offsets=np.cumsum([0]+[r['n'] for r in rr])
        for rec in idx:
            for j in range(rec['length']):abspos[rec['offset']+j]=offsets[rec['runId']]+rr[rec['runId']]['sy'][rec['start']+j][0]
        split=np.array([int(r['rowGroup'][:2],16)%2 for r in rr],dtype=np.uint8)
        return X,yy[row,off],weight[row],rr,abspos[row]+off,offsets,split
    hard=yy[row,off].astype(np.uint8)
    g=group[locrun[row]]
    verified=verified_buf[cp]
    g[verified]=-1
    # Preserve source balancing in both arms; apply same sampling and weak-label reduction.
    src_names=sorted({r['source'] for r in idx});src_id={k:i for i,k in enumerate(src_names)}
    src=np.array([src_id[r['source']] for r in idx],np.int32)[win_row[row]]
    raw=np.array([r['weight'] for r in idx],np.float32)[win_row[row]]
    active_mass=np.bincount(src,weights=raw,minlength=len(src_names));med=float(np.median(active_mass))
    mult=np.clip((med/np.maximum(active_mass,1))**.5,.5,2.5).astype(np.float32)
    balanced=raw*mult[src]*(np.where(g>=0,.65,1)).astype(np.float32);balanced*=len(raw)/balanced.sum()
    stats={'active':len(row),'weak':int((g>=0).sum()),'protected':int((g<0).sum()),'weakBySource':{k:int((g==v).sum()) for k,v in weakgroup.items()},'massBySource':{k:float(balanced[src==v].sum()) for k,v in src_id.items()}}
    return X,hard,balanced,g,stats
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert sha(D/'train.jsonl')=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
assert sha(DEV/'dev.jsonl')=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0'
train_texts={json.loads(l)['text'] for l in open(D/'train.jsonl')}
assert not train_texts&{json.loads(l)['text'] for l in open(DEV/'dev.jsonl')}
del train_texts
t0=time.time()
X,y,w,g,stats=prepare('train',D)
print('prepared', X.shape, 'nnz',X.nnz,'sec',time.time()-t0,stats,flush=True)
print('memory-independent source heads, canonical inference shared only',flush=True)
R=32768;E=8
# Low-amplitude, training-only heads model criterion differences among four weak-label sources.
# Keep same source weights/seeds/rows/epochs/base model dimension as control.
# Residual hints are never used by canonical rows/deployed runtime, even when source/domain is known.
out={'inputs':{'trainSha256':sha(D/'train.jsonl'),'devSha256':sha(DEV/'dev.jsonl'),'trainingOnlyHeads':4,'headDimension':R,'sharedTableDimension':H,'sourceHintAmplitude':.65,'seed':S,'epochs':E,'weakSampling':'all hard rows' if FOLD<0 else 'one fifth stable runKey; all non-weak rows','weakFold':FOLD},'stats':stats,'arms':{}}
def run(name,Xuse):
    t=time.time()
    clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
    for ep in range(E):
        clf.partial_fit(Xuse,y,classes=[0,1],sample_weight=w)
        print(name,ep+1,'sec',round(time.time()-t,1),flush=True)
    co=clf.coef_.astype(np.float32).ravel()[:H]
    scale=float(np.quantile(abs(co),.99995))/127
    q=np.clip(np.rint(co/scale),-127,127).astype(np.int8)
    q.tofile(PREFIX+name+'.bin')
    config={'scale':scale,'bias':float(clf.intercept_[0]),'threshold':0,'bytes':len(q),'arm':name,'epoch':E,'trainSeconds':float(time.time()-t)}
    Path(PREFIX+name+'.json').write_text(json.dumps(config,indent=2));out['arms'][name]=config
    if name!='control':out['arms'][name]['privateHeadNonzero']=int(np.count_nonzero(clf.coef_.ravel()[H:]))
    Path(PREFIX+'train-aggregate.json').write_text(json.dumps(out,indent=2))
    del clf;gc.collect()
run('control',X)
# source heads have features for shared grammar shape/boundary/short & long context;
# ids are existing feature indices modulo private hash; no new surface lookup.
sel=np.array([0,1,2,3,4,5,6,7,8,11,12,21,22,23,24,25,26,27,28,29,30,34,37,40],np.int32)
m=np.flatnonzero(g>=0)
ids=X.indices.reshape(-1,NFEAT)[m[:,None],sel]
rem=((ids.astype(np.uint32)*np.uint32(2654435761)) & (R-1)).astype(np.int32)
extra_ids=(g[m,None].astype(np.int32)*R+rem).ravel();del ids,rem
lens=np.where(g>=0,len(sel),0).astype(np.int32)
private=sp.csr_matrix((np.full(len(extra_ids),.65,np.float32),extra_ids,np.concatenate(([0],np.cumsum(lens,dtype=np.int32))).astype(np.int32)),shape=(len(g),4*R))
Xhint=sp.hstack([X,private],format='csr',dtype=np.float32)
del X,private,extra_ids,lens,m;gc.collect()
run('criterion-head',Xhint)
print('FINISHED',round(time.time()-t0,1),flush=True)
