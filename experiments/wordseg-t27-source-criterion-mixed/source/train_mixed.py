import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,time,math,statistics,hashlib,gc
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
from collections import Counter
OLD=Path('../../arena-student/t23-targeted-b31').resolve(); DEV=Path('../../t11-expanded-data').resolve()
release=json.load(open(OLD/'root-final-ready.json'));P=(OLD/release['pseudoDir']).resolve();D=(OLD/release['hardDir']).resolve()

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
def prepare(n, D, pseudo=False):
    idx=[json.loads(l) for l in open(D/f'{n}.index.jsonl')]
    rr=[json.loads(l) for l in open(D/f'{n}.runs.jsonl')]
    xx=np.fromfile(D/f'{n}.x.bin',dtype='<u2').reshape(-1,6)
    ll=np.fromfile(D/f'{n}.local.bin',dtype='<u2').reshape(-1,12,2)
    yy=None if pseudo else np.fromfile(D/f'{n}.y.bin',dtype=np.uint8).reshape(-1,12)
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
    texts=[];guards=[]
    for line in open(D/('pseudo-texts.jsonl' if pseudo else f'{n}.jsonl')):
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
    if pseudo:
        assert all(r.get('pseudo') and 'gold' not in r for r in rr)
        assert not (D/'train.y.bin').exists()
        assert np.all(np.fromfile(D/'train.length.bin',np.uint8)==255)
        logits=np.fromfile(D/'train.teacher-logits.f16',dtype='<f2').reshape(-1,12)
        legal=np.fromfile(D/'train.legal.bin',dtype=np.uint8).reshape(-1,12)
        hmask=np.fromfile(D/'train.hard.bin',dtype=np.uint8).reshape(-1,12)
        hy=np.fromfile(D/'train.hard-y.bin',dtype=np.uint8).reshape(-1,12)
        assert logits.shape==mm.shape==legal.shape==hmask.shape==hy.shape and np.isfinite(logits).all()
        assert np.all((mm==0)|(mm==1)) and np.all((hmask==0)|(hmask==1)) and np.all((hy==0)|(hy==1))
        assert np.all(hmask<=mm) and np.all(mm<=legal) and np.all(logits[mm==0]==0)
        hard=hmask[row,off]>0
        repair=np.asarray([w.get('repair',False) for w in idx],np.bool_)[win_row[row]]
        assert not np.any(hard&~repair)
        z=logits[row,off].astype(np.float32)
        prob=1/(1+np.exp(-np.clip(z,-30,30)))
        prob[hard]=hy[row,off][hard]
        assert np.array_equal(prob[hard],hy[row,off][hard])
        source=np.asarray([w['source'] for w in idx],dtype=object)[win_row[row]]
        stats={'active':len(prob),'softGates':int((~hard).sum()),'hardOverrides':int(hard.sum()),'hardPositive':int(np.sum(prob[hard])),'repairActive':int(repair.sum()),'genericActive':int((~repair).sum()),'perSource':{}}
        for k in sorted(set(source)):
            a=source==k;stats['perSource'][str(k)]={'active':int(a.sum()),'hardOverrides':int((a&hard).sum()),'repair':bool(np.all(repair[a]))}
        return X,prob,repair,source,stats
    hard=yy[row,off].astype(np.uint8);base=weight[row].astype(np.float32)
    src_names=sorted({r['source'] for r in idx});src_id={k:i for i,k in enumerate(src_names)}
    src=np.array([src_id[r['source']] for r in idx],np.int32)[win_row[row]]
    raw=np.array([r['weight'] for r in idx],np.float32)[win_row[row]]
    active_mass=np.bincount(src,weights=raw,minlength=len(src_names));med=float(np.median(active_mass))
    mult=np.clip((med/active_mass)**.5,.5,2.5).astype(np.float32)
    balanced=raw*mult[src];balanced*=base.sum()/balanced.sum()
    reviewed=np.array([r.get('qualityReviewed',False) for r in rr],np.bool_)[locrun[row]]
    weak=np.isin(src,[src_id[k] for k in ['wiki','tatoeba','talpco-weakword','syntheticNER'] if k in src_id])
    verified=verified_buf[cp]
    eligible=weak&~reviewed&~verified
    uniformFactor=np.ones(len(row),np.float32);uniformFactor[eligible]=.65
    base=balanced*uniformFactor;base*=balanced.sum()/base.sum()
    fullGold=reviewed|np.isin(src,[src_id[k] for k in ['authored-t4-curated','authored-t5-curated','authored-t7-curated'] if k in src_id])
    assert not np.any(fullGold&eligible)
    goldFactor=np.ones(len(row),np.float32);goldFactor[fullGold]=1.5
    final=balanced*uniformFactor*goldFactor;final*=balanced.sum()/final.sum()
    assert np.all(uniformFactor[~eligible]==1) and np.all(goldFactor[~fullGold]==1)
    assert np.isfinite(base).all() and np.isfinite(final).all()
    stats={'active':int(len(row)),'balancedMass':float(balanced.sum()),'reviewedPositions':int(reviewed.sum()),'verifiedPositions':int(verified.sum()),'weakEligible':int(eligible.sum()),'protectedPositions':int((~eligible).sum()),'fullGoldPositions':int(fullGold.sum()),'weakMassFraction':{k:float(w[eligible].sum()/w.sum()) for k,w in [('B31',base),('G19-final',final)]},'goldMassFraction':{k:float(w[fullGold].sum()/w.sum()) for k,w in [('B31',base),('G19-final',final)]},'perSource':{}}
    for i,k in enumerate(src_names):
        a=src==i;stats['perSource'][k]={'active':int(a.sum()),'eligible':int((a&eligible).sum()),'fullGold':int((a&fullGold).sum()),'massFraction':{arm:float(w[a].sum()/w.sum()) for arm,w in [('B31',base),('G19-final',final)]}}
    group=np.full(len(row),-1,np.int8)
    for j,k in enumerate(['wiki','tatoeba','talpco-weakword','syntheticNER']):
        if k in src_id:group[eligible&(src==src_id[k])]=j
    assert np.array_equal(group>=0,eligible)
    return X,hard,{'B31':base,'G19-final':final},stats,group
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
assert all((d/'prepare.ok').exists() for d in [D,DEV])
assert sha(D/'train.jsonl')==release['trainSha']
assert sha(DEV/'dev.jsonl')=='e2feb2a9cc494a05fb28f02f6bd91c7ae1fc702dd375b7600db348cc457029d0'
assert sha(P/'teacher-targets.json')==release['pseudoManifestSha']
rows=[json.loads(l)for l in open(D/'train.jsonl')];assert len(rows)==release['rows'] and sum(bool(r.get('qualityReviewed')) for r in rows)==release['reviewedRows'];del rows
parent=Path('../../t22-targeted-data/train.jsonl');pbytes=parent.read_bytes()
assert sha(parent)=='054d8f9d813c66a05fb09af5735adc26c4cbc4832c53184497969ced1bc88b7c'
with open(D/'train.jsonl','rb') as f:assert f.read(len(pbytes))==pbytes,'T22 exact prefix'
teacher=(OLD/release['teacherPath']).resolve();tm=json.load(open(teacher.with_suffix('.json')))
assert sha(teacher)==release['teacherSha']==tm['targetSha'] and tm['studentTrainSha']==sha(D/'train.jsonl') and tm['studentRunsSha']==sha(D/'train.runs.jsonl')
assert sha(P/'teacher-targets.json')=='69b2a74bdab1964a8d71ebb5296fbcae1bd13c882035f306c6bfed21361ed867'

def text_hashes(f,key='text'):
    return {hashlib.sha256(json.loads(l)[key].encode()).hexdigest() for l in open(f)}
def validate_pseudo(P,D):
    m=json.load(open(P/'teacher-targets.json'))
    for k,f in [('targetSha','train.teacher-logits.f16'),('maskSha','train.mask.bin'),('studentTrainSha','pseudo-texts.jsonl'),('studentRunsSha','train.runs.jsonl'),('hardMaskSha','train.hard.bin'),('hardYSha','train.hard-y.bin')]:
        assert m[k]==sha(P/f),(k,sha(P/f))
    assert m['parentManifestSha']==sha(P.parent/'t20-pseudo-combined'/'teacher-targets.json')
    assert m['shape'][0]*m['shape'][1]==(P/'train.mask.bin').stat().st_size
    ps=text_hashes(P/'pseudo-texts.jsonl');assert len(ps)==m['rows']
    assert not ps&text_hashes(D/'train.jsonl') and not ps&text_hashes(DEV/'dev.jsonl')
    assert not text_hashes(D/'train.jsonl')&text_hashes(DEV/'dev.jsonl')
    return m
manifest=validate_pseudo(P,D)
assert manifest['rows']==release['pseudoRows'] and manifest['hardOverrides']==release['hardOverrides'] and manifest['targetSha']==release['targetSha']
start=time.time()
tr,y,arms,rs,group=prepare('train',D)
px,prob,repair,src,ps=prepare('train',P,True)
assert px.shape[0]==manifest['positiveGate']+manifest['negativeGate']
assert ps['hardOverrides']==manifest['hardOverrides']
# Exact same pseudo sample weights and paired rows as frozen stage2 control.
basew=arms['B31'];cap=np.zeros(len(prob),np.float32)
for mask,limit in [(~repair,.3),(repair,.5)]:
    n=int(mask.sum())
    if n:cap[mask]=min(limit,limit*float(basew.sum())/n)
pp=np.repeat(np.arange(len(prob),dtype=np.int32),2);px2=px[pp];del px,pp
py=np.tile(np.asarray([1,0],np.uint8),len(prob));pw=np.empty(2*len(prob),np.float32)
pw[0::2]=cap*prob;pw[1::2]=cap*(1-prob)
assert np.allclose(pw[0::2]+pw[1::2],cap,atol=1e-7) and np.all(pw>=0)
for k in ps['perSource']:
    a=src==k;ps['perSource'][k]['lossMass']=float(cap[a].sum())
ps.update({'mass':float(pw.sum()),'genericMass':float(cap[~repair].sum()),'repairMass':float(cap[repair].sum()),'massRelativeToReal':float(pw.sum()/basew.sum()),'optimizerSubsteps':len(py),'manifestSha':sha(P/'teacher-targets.json')})
rs.update({'trainSha':sha(D/'train.jsonl'),'expandedDevSha':sha(DEV/'dev.jsonl'),'seed':S,'epochs':8,'pseudo':ps,'hardMass':{arm:float(w.sum())for arm,w in arms.items()},'arms':{'B31':'robust B weak .65 all 8 epochs','G19':'same first6, final2 reviewed+explicit curated gold ×1.5 then normalize; all rows replayed'}})
Path('training-exposure.json').write_text(json.dumps(rs,indent=2));print('exposure',rs,flush=True)
# Paired arms reproduce the B31 hard/pseudo schedule. The canonical shared table is exactly 1M bytes.
# Pseudo targets remain canonical and get zero hint columns; weak hard rows get source-specific private heads.
import scipy.sparse as sp
R=32768
def train_arm(name,X,PX):
    clf=SGDClassifier(loss='log_loss',alpha=4e-6,learning_rate='constant',eta0=.04,average=True,random_state=S,fit_intercept=True)
    t=time.time()
    for ep in range(8):
        clf.partial_fit(X,y,classes=[0,1],sample_weight=basew)
        clf.partial_fit(PX,py,classes=[0,1],sample_weight=pw)
        print(name,'epoch',ep+1,'sec',round(time.time()-t,2),flush=True)
    co=clf.coef_.astype(np.float32).ravel()[:H]
    scale=float(np.quantile(abs(co),.99995))/127
    q=np.clip(np.rint(co/scale),-127,127).astype(np.int8)
    best={'epoch':8,'scale':scale,'bias':float(clf.intercept_[0]),'bytes':len(q),'arm':name,'trainSeconds':time.time()-t,'threshold':0}
    q.tofile(name+'.bin');Path(name+'.json').write_text(json.dumps(best,indent=2));del clf;gc.collect()
    return best
out={'method':'Identical B31 pinned hard+pseudo data, hard weights, pseudo fractional-label repeated CSR with frozen caps and teacher targets, same seed/optimizer/schedule; only weak hard source heads added; dropped at runtime.', 'trainingExposure':rs,'arms':{}}
out['arms']['control']=train_arm('control',tr,px2)
control_sha=sha('control.bin');orig_sha=sha(OLD/'B31.bin')
out['matchedOriginalB31']={'new':control_sha,'original':orig_sha,'exactWeightParity':control_sha==orig_sha}
print('B31 parity',out['matchedOriginalB31'],flush=True)
Path('mixed-training-aggregate.json').write_text(json.dumps(out,indent=2))
# Same 24 hashed head features and 0.65 amplitude as verified hard-only study.
sel=np.array([0,1,2,3,4,5,6,7,8,11,12,21,22,23,24,25,26,27,28,29,30,34,37,40],np.int32)
m=np.flatnonzero(group>=0);ids=tr.indices.reshape(-1,NFEAT)[m[:,None],sel]
rem=((ids.astype(np.uint32)*np.uint32(2654435761))&(R-1)).astype(np.int32)
extra_ids=(group[m,None].astype(np.int32)*R+rem).ravel();del ids,rem
lens=np.where(group>=0,len(sel),0).astype(np.int32)
private=sp.csr_matrix((np.full(len(extra_ids),.65,np.float32),extra_ids,np.concatenate(([0],np.cumsum(lens,dtype=np.int32))).astype(np.int32)),shape=(len(group),4*R))
Xhint=sp.hstack([tr,private],format='csr',dtype=np.float32)
del tr,private,extra_ids,lens,m;gc.collect()
PH=sp.hstack([px2,sp.csr_matrix((len(py),4*R),dtype=np.float32)],format='csr',dtype=np.float32)
del px2;gc.collect()
out['arms']['criterion-head']=train_arm('criterion-head',Xhint,PH)
Path('mixed-training-aggregate.json').write_text(json.dumps(out,indent=2));print('FINISHED',time.time()-start,flush=True)
