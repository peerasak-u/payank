import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,time,math,statistics
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
from collections import Counter
D=Path('../../s11/data')
H=2**20
NFEAT=41
S=20270112
def hashed(v,namespace,p=0):
    # uint32 avalanche identical to JS imul
    k=np.asarray(v,np.uint32)^np.uint32((namespace*0x9e3779b9)&0xffffffff)^np.asarray(p,np.uint32)*np.uint32(0x27d4eb2d)
    k=(k^(k>>16))*np.uint32(0x7feb352d)
    k=(k^(k>>15))*np.uint32(0x846ca68b)
    k=k^(k>>16)
    return k&(H-1)
def prepare(n):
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
    # index windows match original rows; each active char belongs to one center
    masses=Counter()
    for rec in idx:masses[rec['source']]+=rec['length']*rec['weight']
    med=statistics.median(masses.values())
    mult={k:max(.6,min(2.,(med/v)**.35)) if n=='train' else 1. for k,v in masses.items()}
    for rec in idx:
        p=rec['offset'];end=p+rec['length'];prev[p+1:end]=xx[p:end-1,0];nxt[p:end-1]=xx[p+1:end,0];weight[p:end]=rec['weight']*mult[rec['source']]
        locrun[p:end]=rec['runId']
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
    texts=[]
    for l in open(D/f'{n}.jsonl'):
        texts.extend(t for t in re.findall(r'[ก-ฮะ-ฺเ-๎]+',json.loads(l)['text']) if len(t)>=2)
    assert len(texts)==len(rr)
    buf=np.zeros(sum(len(t)+12 for t in texts),np.uint32)
    starts=[];p0=0
    for t,r in zip(texts,rr):
        assert len(t)==r['n'];starts.append(p0+6);buf[p0+6:p0+6+len(t)]=[ord(c) for c in t];p0+=len(t)+12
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
    inds=np.stack(f,axis=1).astype(np.int32).ravel()
    X=csr_matrix((np.ones(len(inds),dtype=np.float32),inds,np.arange(0,len(inds)+1,NFEAT,dtype=np.int32)),shape=(len(row),H))
    # exact map to full dev positions
    if n=='dev':
        abspos=np.zeros(len(xx),np.int32)
        offsets=np.cumsum([0]+[r['n'] for r in rr])
        for rec in idx:
            for j in range(rec['length']):abspos[rec['offset']+j]=offsets[rec['runId']]+rr[rec['runId']]['sy'][rec['start']+j][0]
        soft=np.fromfile(Path('../arena-distill/teacher-structured.f16'),dtype='<f2').reshape(-1,12);assert soft.shape==yy.shape;return X,yy[row,off],weight[row],soft[row,off].astype(np.float32),rr,abspos[row]+off,offsets
    soft=np.fromfile(Path('../arena-distill/teacher-structured.f16'),dtype='<f2').reshape(-1,12);assert soft.shape==yy.shape;return X,yy[row,off],weight[row],soft[row,off].astype(np.float32)
def evaluate(scores,rr,pos,offsets):
    z=np.full(offsets[-1],-1e9,dtype=np.float32);z[pos]=scores
    best=None
    for th in np.arange(-1.5,1.51,.25):
        cnt={}
        for i,r in enumerate(rr):
            zz=z[offsets[i]:offsets[i+1]]
            p=[0]+[int(x) for x in np.flatnonzero(zz[1:]>th)+1]+[r['n']]
            ps=set(zip(p[:-1],p[1:]));gs=set(zip(r['gold'][:-1],r['gold'][1:]));c=cnt.setdefault(r['source'],[0,0,0]);c[0]+=len(ps&gs);c[1]+=len(ps);c[2]+=len(gs)
        per={k:2*c[0]/(c[1]+c[2]) for k,c in cnt.items()}
        a=[v for k,v in per.items() if k.startswith(('authored','contrast','dual'))];b=[v for k,v in per.items() if not k.startswith(('authored','contrast','dual'))]
        f=.5*(sum(a)/len(a)+sum(b)/len(b))
        micro=2*sum(c[0] for c in cnt.values())/sum(c[1]+c[2] for c in cnt.values())
        if best is None or f>best['f1']:best={'f1':f,'micro':micro,'threshold':float(th),'sources':per}
    return best
start=time.time();tr,y,w,soft=prepare('train');dv,_,_,rr,pos,offs=prepare('dev');print('prepared',tr.shape,dv.shape,'elapsed',time.time()-start,flush=True)
clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
best=None
for ep in range(6):
    t=time.time();rng=np.random.default_rng(S+ep);prob=.65*y+.35/(1+np.exp(-np.clip(soft,-20,20)));sampled=(rng.random(len(y))<prob).astype(np.uint8);clf.partial_fit(tr,sampled,classes=[0,1],sample_weight=w)
    co=clf.coef_.astype(np.float32).ravel()
    # cap precision outliers; int8
    scale=float(np.quantile(abs(co),.99995))/127
    q=np.clip(np.rint(co/scale),-127,127).astype(np.int8);quant=q.astype(np.float32)*scale
    d=evaluate(dv.dot(quant)+float(clf.intercept_[0]),rr,pos,offs)
    print('epoch',ep+1,'sec',time.time()-t,'dev',json.dumps(d),flush=True)
    if best is None or d['f1']>best['f1']:
        best=d|{'epoch':ep+1,'scale':scale,'bias':float(clf.intercept_[0]),'bytes':len(q)}
        q.tofile('weights.bin');Path('result.json').write_text(json.dumps(best,indent=2))
print('FINISHED',time.time()-start,best,flush=True)
