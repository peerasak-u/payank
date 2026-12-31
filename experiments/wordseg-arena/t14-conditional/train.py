import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,time,math,statistics,hashlib,gc
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
from collections import Counter
D=Path('../../t14-fresh-data'); DEV=Path('../../t11-expanded-data')
H=2**20
NFEAT=41
S=20270123
def hashed(v,namespace,p=0):
    # uint32 avalanche identical to JS imul
    k=np.asarray(v,np.uint32)^np.uint32((namespace*0x9e3779b9)&0xffffffff)^np.asarray(p,np.uint32)*np.uint32(0x27d4eb2d)
    k=(k^(k>>16))*np.uint32(0x7feb352d)
    k=(k^(k>>15))*np.uint32(0x846ca68b)
    k=k^(k>>16)
    return k&(H-1)
def prepare(n, D):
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
    # Direct raw Thai legal offsets, independently computed from source chars.
    # Neither arm receives an advantage from a different candidate boundary set.
    legal_cp=[]
    MARK=set('ัิีึืฺุู็่้๊๋์ํ๎');LEAD=set('เแโใไ')
    for t,b in zip(texts,starts):
        legal_cp.extend(b+j for j in range(1,len(t)) if t[j] not in MARK and t[j-1] not in LEAD)
    legal_cp=np.asarray(legal_cp,np.int32)
    starts=np.asarray(starts,np.int32)
    cp=np.zeros(len(xx),np.int32)
    for rec in idx:
        r=rr[rec['runId']];a=rec['offset'];l=rec['length']
        cp[a:a+l]=starts[rec['runId']]+np.array([r['sy'][rec['start']+j][0] for j in range(l)],np.int32)
    cp=cp[row]+off
    assert len(np.unique(cp))==len(cp) and not np.setdiff1d(cp,legal_cp).size
    assert all(r['sy'][0][0]==0 and r['sy'][-1][1]==r['n'] and all(a[1]==b[0] for a,b in zip(r['sy'],r['sy'][1:])) for r in rr)
    print('common active legal positions',n,len(cp),'direct legal total',len(legal_cp),'legal but masked/abstained',len(legal_cp)-len(cp),flush=True)
    L=[];R=[];lv=np.zeros(len(cp),np.uint32);rv=lv.copy()
    for j in range(1,6):
        lv=lv*np.uint32(16777619)+buf[cp-j];rv=rv*np.uint32(16777619)+buf[cp+j-1]
        L.append(lv.copy());R.append(rv.copy())
        f.append(hashed(lv,21+(j-1)*2));f.append(hashed(rv,22+(j-1)*2))
    for k,(i,j) in enumerate([(0,0),(1,0),(0,1),(1,1),(2,1),(1,2),(2,2),(3,1),(1,3),(3,3)]):
        f.append(hashed(L[i]*np.uint32(31)+R[j],31+k))
    assert len(f)==NFEAT
    rawinds=np.stack([f[8]]+f[21:],axis=1).view(np.int32).ravel()
    inds=np.stack(f,axis=1).view(np.int32).ravel();del f;gc.collect()
    rawX=csr_matrix((np.ones(len(rawinds),dtype=np.float32),rawinds,np.arange(0,len(rawinds)+1,21,dtype=np.int32)),shape=(len(row),H))
    X=csr_matrix((np.ones(len(inds),dtype=np.float32),inds,np.arange(0,len(inds)+1,NFEAT,dtype=np.int32)),shape=(len(row),H))
    # exact map to full dev positions
    if n=='dev':
        abspos=np.zeros(len(xx),np.int32)
        offsets=np.cumsum([0]+[r['n'] for r in rr])
        for rec in idx:
            for j in range(rec['length']):abspos[rec['offset']+j]=offsets[rec['runId']]+rr[rec['runId']]['sy'][rec['start']+j][0]
        split=np.array([int(r['rowGroup'][:2],16)%2 for r in rr],dtype=np.uint8)
        return (X,rawX),yy[row,off],weight[row],rr,abspos[row]+off,offsets,split
    hard=yy[row,off].astype(np.uint8);base=weight[row].astype(np.float32)
    src_names=sorted({r['source'] for r in idx});src_id={k:i for i,k in enumerate(src_names)}
    src=np.array([src_id[r['source']] for r in idx],np.int32)[win_row[row]]
    raw=np.array([r['weight'] for r in idx],np.float32)[win_row[row]]
    active_mass=np.bincount(src,weights=raw,minlength=len(src_names));med=float(np.median(active_mass))
    mult=np.clip((med/active_mass)**.5,.5,2.5).astype(np.float32)
    balanced=raw*mult[src];balanced*=base.sum()/balanced.sum()
    stats={'active':int(len(row)),'balancedMass':float(balanced.sum()),'perSource':{}}
    for i,k in enumerate(src_names):
        a=src==i;stats['perSource'][k]={'active':int(a.sum()),'balancedMassFraction':float(balanced[a].sum()/balanced.sum())}
    Path('training-exposure.json').write_text(json.dumps(stats,indent=2))
    return (X,rawX),hard,balanced
def evaluate(scores,rr,pos,offsets,split):
    z=np.full(offsets[-1],-1e9,dtype=np.float32);z[pos]=scores
    best=None
    for th in np.arange(-1.5,1.51,.25):
        cnt={}
        for i,r in enumerate(rr):
            if split[i]!=0:continue
            zz=z[offsets[i]:offsets[i+1]]
            p=[0]+[int(x) for x in np.flatnonzero(zz[1:]>th)+1]+[r['n']]
            ps=set(zip(p[:-1],p[1:]));gs=set(zip(r['gold'][:-1],r['gold'][1:]));c=cnt.setdefault(r['source'],[0,0,0]);c[0]+=len(ps&gs);c[1]+=len(ps);c[2]+=len(gs)
        per={k:2*c[0]/(c[1]+c[2]) for k,c in cnt.items()}
        f=sum(per.values())/len(per)
        micro=2*sum(c[0] for c in cnt.values())/sum(c[1]+c[2] for c in cnt.values())
        if best is None or f>best['f1']:best={'f1':f,'micro':micro,'threshold':float(th),'sources':per}
    return best

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert (D/'prepare.ok').exists() and (DEV/'prepare.ok').exists()
assert sha(D/'train.jsonl')=='224c0c0d22d7815ea11da684901ace719a3cd420a678bf7e91725e09c3b40a90'
assert sha(DEV/'dev.jsonl')=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0'
trainrows=[json.loads(l) for l in open(D/'train.jsonl')]
assert len(trainrows)==36221 and sum(bool(r.get('qualityReviewed')) for r in trainrows)==943
assert not {r['text'] for r in trainrows}&{json.loads(l)['text'] for l in open(DEV/'dev.jsonl')}
del trainrows;gc.collect()
start=time.time();tr,y,w=prepare('train',D);dv,_,_,rr,pos,offs,split=prepare('dev',DEV)
print('prepared real',tr[0].shape,dv[0].shape,'elapsed',time.time()-start,flush=True)
stats=json.load(open('training-exposure.json'));stats.update({'hardTrainSha':sha(D/'train.jsonl'),'expandedDevSha':sha(DEV/'dev.jsonl'),'epochs':8,'seed':S,'method':'identical T12 hard active-boundary mass balancing; new independent T14 corpus only'})
Path('training-exposure.json').write_text(json.dumps(stats,indent=2));print('exposure',stats,flush=True)
x,rawx=tr;devfull,devraw=dv
# Exact paired 50:50 exposure across every two epochs. Odd row counts differ by one only.
rng=np.random.default_rng(S);perm=rng.permutation(len(y));raw_group=np.zeros(len(y),np.bool_);raw_group[perm[:len(y)//2]]=True
data=x.data.reshape(-1,41)
clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
stats=json.load(open('training-exposure.json'));stats.update({'modeGroupRaw':int(raw_group.sum()),'modeGroupFull':int((~raw_group).sum()),'eachRowRawEpochs':4,'eachRowFullEpochs':4,'seed':S,'optimizerRowsPerEpoch':len(y),'epochs':8,'trainingMode':'balanced deterministic groups alternate each epoch, only grammar feature values zeroed for raw mode'})
Path('training-exposure.json').write_text(json.dumps(stats,indent=2))
for ep in range(8):
    ts=time.time();rawmode=raw_group if ep%2==0 else ~raw_group
    data.fill(1.);data[rawmode,:8]=0;data[rawmode,9:21]=0
    assert int(rawmode.sum()) in [len(y)//2,(len(y)+1)//2]
    clf.partial_fit(x,y,classes=[0,1],sample_weight=w)
    co=clf.coef_.astype(np.float32).ravel();scale=float(np.quantile(abs(co),.99995))/127
    q=np.clip(np.rint(co/scale),-127,127).astype(np.int8);quant=q.astype(np.float32)*scale
    a=evaluate(devfull.dot(quant)+float(clf.intercept_[0]),rr,pos,offs,split)
    b=evaluate(devraw.dot(quant)+float(clf.intercept_[0]),rr,pos,offs,split)
    print('epoch',ep+1,'seconds',round(time.time()-ts,2),'full fit',a,'raw fit',b,flush=True)
    if ep==7:
        q.tofile('weights.bin');Path('model.json').write_text(json.dumps({'epoch':8,'scale':scale,'bias':float(clf.intercept_[0]),'bytes':len(q)},indent=2))
print('FINISHED seconds',time.time()-start,flush=True)
