import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,time,math,statistics,hashlib,gc
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
from collections import Counter
import scipy.sparse as sp
import re, unicodedata
H=2**20
NFEAT=41
S=int(os.getenv("PILOT_SEED","20261231"))
FOLD=-1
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
def split_groups(rows):
    """Fold whole normalized text and known family/document/session components."""
    parents=list(range(len(rows)))
    def find(i):
        while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
        return i
    def union(a,b):
        a,b=find(a),find(b)
        if a!=b:parents[max(a,b)]=min(a,b)
    owner={};normhash=[]
    for i,r in enumerate(rows):
        norm=re.sub(r'\s+', '',unicodedata.normalize('NFC',r['text']))
        nh=hashlib.sha256(norm.encode()).hexdigest()
        normhash.append(nh);keys=[('text',nh)]
        for k in ['family','familyId','sourceDocSha256','sessionGroup','wikiDocId']:
            if r.get(k) not in (None,''):keys.append((k,str(r[k])))
        for k in keys:
            if k in owner:union(i,owner[k])
            else:owner[k]=i
    comps={}
    for i,h in enumerate(normhash):
        g=find(i);comps[g]=min(comps.get(g,h),h)
    f=np.array([int(comps[find(i)][:8],16)%2 for i in range(len(rows))],np.int8)
    # prove group isolation by normalized-text/family keys, not just row IDs
    for i,r in enumerate(rows):
        keys=[('text',normhash[i])]
        for k in ['family','familyId','sourceDocSha256','sessionGroup','wikiDocId']:
            if r.get(k) not in (None,''):keys.append((k,str(r[k])))
        assert all(f[i]==f[owner[k]] for k in keys)
    return f,{'rows':len(rows),'componentCount':len(comps),'foldRows':[int((f==v).sum()) for v in (0,1)],'normalizedTextGroups':len(set(normhash)), 'foldGroupSha256':hashlib.sha256(f.tobytes()).hexdigest(), 'groupKeys':'normalized NFC whitespace-free source text, family, familyId, sourceDocSha256, sessionGroup, wikiDocId (union-find transitive components)'}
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
    texts=[];guards=[];runfold=[]
    records=[json.loads(l) for l in open(D/f'{n}.jsonl')]
    fold,foldstats=split_groups(records)
    for j,rec in enumerate(records):
        txt=rec['text'];verified=set(rec.get('verifiedCuts',[]))
        for m in re.finditer(r'[ก-ฮะ-ฺเ-๎]+',txt):
            t=m.group()
            if len(t)<2:continue
            start16=len(txt[:m.start()].encode('utf-16-le'))//2
            assert rr[len(texts)]['source']==rec['source']
            texts.append(t);guards.append([v-start16 for v in verified if start16<=v<start16+len(t)]);runfold.append(fold[j])
    assert len(texts)==len(rr)
    posfold=np.asarray(runfold,np.int8)[locrun[row]]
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
    foldstats['foldPositions']=[int((posfold==v).sum()) for v in (0,1)]
    foldstats['foldWeakPositions']=[int(((posfold==v)&(g>=0)).sum()) for v in (0,1)]
    return X,hard,balanced,g,stats,posfold,src,raw,foldstats

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert sha(D/'train.jsonl')=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
assert sha(DEV/'dev.jsonl')=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0'
train_texts={json.loads(l)['text'] for l in open(D/'train.jsonl')}
assert not train_texts&{json.loads(l)['text'] for l in open(DEV/'dev.jsonl')}
del train_texts
E=8;R=32768;MARGIN=3.0
t0=time.time()
X,y,w,g,stats,fold,src,raw,foldstats=prepare('train',D)
print('prepared',X.shape,foldstats,flush=True)
out={'trainSha256':sha(D/'train.jsonl'),'devSha256':sha(DEV/'dev.jsonl'),'split':foldstats,'featureConfig':{'size':H,'features':NFEAT,'sourceHeads':4,'headDim':R,'headAmplitude':.65,'epochs':E,'seed':S,'margin':MARGIN,'direction':'weak wiki/tatoeba/talpco cut->join only; syntheticNER join->cut only','objective':'hard high-margin crossfit correction on weak positions only; protected untouched; no source heads in student'},'stats':stats,'teachers':[],'corrections':{},'arms':{}}
sel=np.array([0,1,2,3,4,5,6,7,8,11,12,21,22,23,24,25,26,27,28,29,30,34,37,40],np.int32)
def hint(Xf,gf):
    m=np.flatnonzero(gf>=0)
    ids=Xf.indices.reshape(-1,NFEAT)[m[:,None],sel]
    rem=((ids.astype(np.uint32)*np.uint32(2654435761)) & (R-1)).astype(np.int32)
    extra_ids=(gf[m,None].astype(np.int32)*R+rem).ravel()
    lens=np.where(gf>=0,len(sel),0).astype(np.int32)
    private=sp.csr_matrix((np.full(len(extra_ids),.65,np.float32),extra_ids,np.concatenate(([0],np.cumsum(lens,dtype=np.int32))).astype(np.int32)),shape=(len(gf),4*R))
    return sp.hstack([Xf,private],format='csr',dtype=np.float32)
def fit(Xf,yf,wf,seed):
    clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=seed,fit_intercept=True)
    for ep in range(E):clf.partial_fit(Xf,yf,classes=[0,1],sample_weight=wf)
    return clf
def foldw(train):
    rf=raw[train];gf=g[train];sf=src[train]
    mass=np.bincount(sf,weights=rf,minlength=int(src.max())+1);med=float(np.median(mass[mass>0]))
    mult=np.clip((med/np.maximum(mass,1))**.5,.5,2.5).astype(np.float32)
    z=rf*mult[sf]*np.where(gf>=0,.65,1).astype(np.float32)
    z*=len(rf)/z.sum()
    return z
scores=np.full(len(y),np.nan,np.float32)
seen=np.zeros(len(y),np.uint8)
for held in (0,1):
    start=time.time();tr=fold!=held;te=fold==held
    assert not np.any(tr&te) and tr.sum()+te.sum()==len(y)
    xf=X[tr];xt=hint(xf,g[tr]);del xf;gc.collect()
    clf=fit(xt,y[tr],foldw(tr),S+held)
    co=clf.coef_.ravel()[:H].astype(np.float32)
    # Canonical shared score ONLY, never private source hints.
    scores[te]=X[te].dot(co)+float(clf.intercept_[0])
    seen[te]+=1
    out['teachers'].append({'heldFold':held,'trainPositions':int(tr.sum()),'predictedHeldPositions':int(te.sum()),'teacherSharedWeightSHA256':hashlib.sha256(co.tobytes()).hexdigest(),'seconds':time.time()-start})
    del clf,xt,co;gc.collect();print('teacher held fold',held,out['teachers'][-1],flush=True)
assert np.isfinite(scores).all() and np.all(seen==1)
corrected=y.copy()
drop=(g>=0)&(g!=3)&(y==1)&(scores<=-MARGIN)
add=(g==3)&(y==0)&(scores>=MARGIN)
corrected[drop]=0;corrected[add]=1
assert np.array_equal(corrected[g<0],y[g<0]);assert np.array_equal(corrected!=y,drop|add)
for k,v in [('wiki',0),('tatoeba',1),('talpco-weakword',2),('syntheticNER',3)]:
    a=g==v;c=(corrected!=y)&a;n=int(a.sum())
    out['corrections'][k]={'weakPositions':n,'originalCut':int(y[a].sum()),'cutToJoin':int((drop&a).sum()),'joinToCut':int((add&a).sum()),'totalChanged':int(c.sum()),'fractionChanged':float(c.sum()/n) if n else 0,'lossWeightChanged':float(w[c].sum())}
out['corrections']['protectedChanged']=int(np.sum((g<0)&(corrected!=y)))
out['corrections']['totalChanged']=int((corrected!=y).sum())
out['corrections']['targetSha256']=hashlib.sha256(corrected.tobytes()).hexdigest()
out['corrections']['outOfFoldScoreSha256']=hashlib.sha256(scores.tobytes()).hexdigest()
print('corrections',out['corrections'],flush=True)
Path('denoise-training-aggregate.json').write_text(json.dumps(out,indent=2))
del scores,seen,drop,add,fold,src,raw;gc.collect()
# Paired canonical student, identical original samples/weights/seed/epochs/feature matrix.
# Only supervised targets differ. The source heads are never in either student.
for name,target in [('control',y),('criterion-head',corrected)]:
    start=time.time();clf=fit(X,target,w,S)
    co=clf.coef_.astype(np.float32).ravel()
    scale=float(np.quantile(abs(co),.99995))/127
    q=np.clip(np.rint(co/scale),-127,127).astype(np.int8)
    q.tofile(name+'.bin');d={'scale':scale,'bias':float(clf.intercept_[0]),'threshold':0,'bytes':len(q),'epoch':E,'arm':name,'trainSeconds':time.time()-start}
    Path(name+'.json').write_text(json.dumps(d,indent=2));out['arms'][name]=d
    del clf,co,q;gc.collect();print('student',name,d,flush=True)
    Path('denoise-training-aggregate.json').write_text(json.dumps(out,indent=2))
old=Path('../arena-t26-criterion/full-control.bin')
out['matchedT26Control']={'new':sha('control.bin'),'original':sha(old),'exactWeightParity':sha('control.bin')==sha(old)}
Path('denoise-training-aggregate.json').write_text(json.dumps(out,indent=2));print('FINISHED',time.time()-t0,out['matchedT26Control'],flush=True)
