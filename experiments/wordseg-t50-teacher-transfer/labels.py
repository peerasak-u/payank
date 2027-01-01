"""Offline teacher-only labels for the pinned training partition. No official or held text is opened."""
import os,pathlib,json,hashlib,time
import numpy as np
from openthai_latte_wordseg_lite import Segmenter
from openthai_latte_wordseg_lite._runtime import _codes,_batches,_windows,NO_START,LEADING,ASSETS
R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE'])
P=pathlib.Path(__file__).resolve().parent
part=json.load(open(R/'arena-t26-lexical-dropout/partition-private.json'))
corpus=R/'quality-t23-refine/train.jsonl';assert hashlib.sha256(corpus.read_bytes()).hexdigest()=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
rows=[json.loads(l)for l in corpus.open()]
X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84)
ids,starts,counts=np.unique(X[:,0],return_index=True,return_counts=True);assert set(ids).issubset(part['train']);assert np.all(X[1:,0]>=X[:-1,0]);bounds={int(i):(int(a),int(a+c))for i,a,c in zip(ids,starts,counts)}
out=np.memmap(P/'latte-logits-private.f32',dtype='<f4',mode='w+',shape=(len(X),3));out[:]=np.nan
model=Segmenter(threads=2,batch_chars=4096);assert model.units==['long','short','minimal']
manifest=json.load(open(ASSETS/'manifest.json'));assert hashlib.sha256((ASSETS/manifest['model']['file']).read_bytes()).hexdigest()==manifest['model']['sha256']
n=0;t0=time.time()
for start in range(0,len(part['train']),512):
 jobs=[];owners=[];maps=[]
 for rowid in part['train'][start:start+512]:
  txt=rows[rowid]['text'];off=0;letters=[];pos=[]
  for ch in txt:
   if ch=='\n':
    if letters:jobs.append(''.join(letters));maps.append(np.asarray(pos,np.uint32));owners.append(rowid);letters=[];pos=[]
   elif not ch.isspace():letters.append(ch);pos.append(off)
   off+=2 if ord(ch)>0xffff else 1
  if letters:jobs.append(''.join(letters));maps.append(np.asarray(pos,np.uint32));owners.append(rowid)
 windows=[(i,*w)for i,t in enumerate(jobs)for w in _windows(len(t))];lengths=[b-a for _,a,b,_,_ in windows]
 for group in _batches(lengths,model.batch_chars):
  width=max(lengths[r]for r in group)
  if not width:continue
  codes=np.zeros((len(group),width),np.uint32)
  for g,r in enumerate(group):
   i,a,b,_,_=windows[r];codes[g,:lengths[r]]=_codes(jobs[i][a:b])
  lens=np.array([lengths[r]for r in group],np.int64)
  feed={'ids':np.where(np.arange(width)[None,:]<lens[:,None],model._ids[codes],0).astype(np.int64),'lengths':lens.astype(np.int32)}
  if model._uses_bits:feed['bits']=model.lexicon.bits(codes,lens)
  logits=model.session.run(['logits'],feed)[0].astype(np.float32);assert logits.ndim==3 and logits.shape[-1]==3
  logits[:,:,1]=np.maximum(logits[:,:,0],logits[:,:,1])
  allowed=~np.isin(codes,NO_START);allowed[:,1:]&=~np.isin(codes[:,:-1],LEADING)
  logits[~allowed]=np.minimum(logits[~allowed],-6.)
  for g,r in enumerate(group):
   i,a,b,keepfrom,keepto=windows[r];rowid=owners[i];m=maps[i][keepfrom:keepto];lo,hi=bounds.get(rowid,(0,0))
   if hi==lo:continue
   p=X[lo:hi,1];k=np.searchsorted(m,p);valid=(k<len(m));idx=np.flatnonzero(valid);idx=idx[m[k[idx]]==p[idx]]
   if len(idx):out[lo+idx]=logits[g,keepfrom-a:keepto-a][k[idx]];n+=len(idx)
 if start%4096==0:print('rows',start,len(part['train']),'positions',n,'sec',round(time.time()-t0,1),flush=True)
assert n==len(X) and np.isfinite(out).all(),(n,len(X))
out.flush();a=np.asarray(out)
summary={'teacher':'OpenThai2.0-LATTE-WordSeg-Lite 0.1.2','modelSha256':manifest['model']['sha256'],'units':model.units,'positions':len(X),'trainRows':len(part['train']),'meanLogit':a.mean(0).tolist(),'quantiles':np.quantile(a,[.01,.1,.5,.9,.99],axis=0).tolist(),'scope':'Teacher inference on pinned nonbenchmark train rows only. Teacher training lineage includes disclosed near-duplicates in official ORCHID/khammoon; any external-teacher result is separate from strictly independent comparison. Derived weights private pending licensing decision.'}
(P/'teacher-aggregate.json').write_text(json.dumps(summary,indent=2));print(summary,flush=True)
