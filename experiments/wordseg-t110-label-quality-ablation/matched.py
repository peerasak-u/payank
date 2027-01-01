"""Verify exact same text, complete legal position grid, 41 features and historical labels.
Old labels are control only. Only T98 added rows' short targets differ; v9 identical."""
import pathlib,json,os, hashlib,collections
import numpy as np
P=pathlib.Path.cwd(); W=P.parent; R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
load=lambda p:[json.loads(l)for l in open(p)]
oldrows=load(R/'t23-refine-data/train.jsonl')
# Cache generation uses t23-refine-data; T98 selects quality-t23-refine.
selectrows=load(R/'quality-t23-refine/train.jsonl')
t98=load(W/'payank-t98-diverse-raw/quality-strict-train-private.jsonl')
v9=load(W/'payank-t93-contrast-growth/clean-train-private.jsonl')
v9raw={r['text']for r in v9}
old=np.memmap(W/'payank-t26-cache/train.u32',dtype='<u4',mode='r').reshape(-1,84)
new=np.memmap(P/'candidate-features-private.u32',dtype='<u4',mode='r').reshape(-1,45)
base=np.memmap(W/'payank-t93-contrast-growth/clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
def ranges(x):
 id,start,n=np.unique(x[:,0],return_index=True,return_counts=True)
 return {int(i):(int(s),int(c))for i,s,c in zip(id,start,n)}
oldidx=ranges(old);newidx=ranges(new)
def cuts(ts):
 c=0;a=set()
 for t in ts:c+=len(t.encode('utf-16-le'))//2;a.add(c)
 return a
def shard(x,idx,i):
 s,n=idx[i];z=x[s:s+n];assert np.all(z[:,0]==i);return z
reject=collections.Counter();by=collections.defaultdict(collections.Counter);n=0;differ=0;matched=0;masked=0;t98raw=set()
hfeature=hashlib.sha256();hclean=hashlib.sha256();hweak=hashlib.sha256()
with open(P/'clean-features-private.u32','wb') as a,open(P/'weak-features-private.u32','wb') as b:
 # Both arms hard-short criterion throughout (including v9 base) to avoid short/long mixing confound.
 for i in range(0,len(base),8192):
  z=base[i:i+8192].copy();z[:,1]=z[:,0];a.write(z.tobytes());b.write(z.tobytes());hfeature.update(np.ascontiguousarray(z[:,2:]).tobytes());hclean.update(z[:,0].tobytes());hweak.update(z[:,0].tobytes())
 for r in t98:
  i=r['rowIndex'];src=r['source']
  if not 0<=i<len(oldrows) or i not in oldidx or i not in newidx:reject['missing cache or no legal positions']+=1;continue
  if r['text']!=oldrows[i]['text'] or r['text']!=selectrows[i]['text'] or oldrows[i]['source']!=src or ''.join(oldrows[i]['tokens'])!=r['text']:reject['raw source mismatch']+=1;continue
  if r['text'] in v9raw or r['text'] in t98raw:reject['duplicate raw']+=1;continue
  x=shard(new,newidx,i);y=shard(old,oldidx,i)
  if len(x)!=len(y) or not np.array_equal(x[:,1],y[:,1]) or not np.array_equal(x[:,4:],y[:,3:44]):reject['position/feature grid mismatch']+=1;continue
  c=cuts(r['tokens']);oc=cuts(oldrows[i]['tokens'])
  yy=np.array([int(p in oc)for p in y[:,1]],dtype=np.uint32)
  assert np.array_equal(yy,y[:,2]),'cache label mismatch'
  assert np.array_equal(x[:,2],np.array([int(p in c)for p in x[:,1]],dtype=np.uint32))
  assert np.array_equal(x[:,3],np.array([int(p in set(r['maskPositions']))for p in x[:,1]],dtype=np.uint32))
  m=x[:,3]==0;z=x[m];yy=yy[m];ow=z[:,2];changed=int((ow!=yy).sum())
  if not len(z):reject['all masked']+=1;continue
  ac=np.column_stack([ow,ow,z[:,4:]]).astype('<u4');bc=np.column_stack([yy,yy,z[:,4:]]).astype('<u4')
  assert np.array_equal(ac[:,2:],bc[:,2:])
  a.write(ac.tobytes());b.write(bc.tobytes());matched+=1;n+=len(z);masked+=int((~m).sum());differ+=changed;t98raw.add(r['text'])
  hfeature.update(np.ascontiguousarray(ac[:,2:]).tobytes());hclean.update(ow.tobytes());hweak.update(yy.tobytes())
  v=by[src];v['rows']+=1;v['positions']+=len(z);v['changed']+=changed;v['oldFalseCuts']+=int(((yy==1)&(ow==0)).sum());v['oldMissingCuts']+=int(((yy==0)&(ow==1)).sum())
assert matched and differ and n
out={'scope':'Only T98 reviewed-row short labels differ, old weak control vs own clean. Exact text, full cached and regenerated UTF16 legal grid, first 41 features and original cache old labels verified. Both arms identical v9 base (hard S), row order, positional masks, update count, seed, epochs, b18 architecture. No legacy cache used to generate clean labels.','baseRows':len(v9),'basePositions':len(base),'candidateRows':len(t98),'matchedRows':matched,'matchedSupervisedPositions':n,'maskedPositions':masked,'labelsDiffer':differ,'totalPositions':len(base)+n,'reject':dict(reject),'bySource':by,'matchedFeatureOrderSha256':hfeature.hexdigest(),'cleanTargetSha256':hclean.hexdigest(),'weakTargetSha256':hweak.hexdigest()}
(P/'matched-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
