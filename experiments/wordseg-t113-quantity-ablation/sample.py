"""Freeze nested stratified supervised-position learning-curve samples before fit evaluation.
The exact existing v9 matrix is the prefix of v10, verified byte-for-byte. No text or labels outside clean train.
"""
import numpy as np,json,pathlib,hashlib,collections
P=pathlib.Path.cwd();W=P.parent
basefile=W/'payank-t93-contrast-growth/clean-features-private.u32'
fullfile=W/'payank-t101-diverse-growth/clean-features-private.u32'
base=np.memmap(basefile,dtype='<u4',mode='r').reshape(-1,43)
full=np.memmap(fullfile,dtype='<u4',mode='r').reshape(-1,43)
assert len(base)==250481 and len(full)==282579 and np.array_equal(base,full[:len(base)])
extra=full[len(base):];n=len(extra)
rowmeta=json.loads((P/'row-counts-private.json').read_text());assert sum(r['n'] for r in rowmeta)==n
strata=collections.defaultdict(list)
for row in rowmeta:
 s=row['source'];b=row['band']
 for i in range(row['start'],row['start']+row['n']):
  strata[(s,b,int(extra[i,0]),int(extra[i,1]))].append(i)
rng=np.random.default_rng(11301)
# Round-robin stratified rank positions by normalized within-stratum rank; exact nested counts.
order=[]
for k,ix in sorted(strata.items()):
 a=np.array(ix,dtype=np.int64);rng.shuffle(a)
 for rank,x in enumerate(a):
  order.append(((rank+.5)/len(a),int(x)))
order=np.array([i for _,i in sorted(order)],dtype=np.int64)
assert len(set(order.tolist()))==n
subsets={'p000':np.array([],dtype=np.int64),'p025':np.sort(order[:n//4]),'p050':np.sort(order[:n//2]),'p100':np.arange(n,dtype=np.int64)}
subsets['p025rep']=np.tile(subsets['p025'],(n+len(subsets['p025'])-1)//len(subsets['p025']))[:n]
assert set(subsets['p025']).issubset(subsets['p050'])
report={'scope':'Nested deterministic position-level sample from identical T98 supervised features tail; stratified by source, text-length band and S/L target class. Common v9 features exact prefix of v10, no legacy labels. p025rep repeats identical p025 positions to match p100 total epoch updates and distill exposures; not independent new information. Repeated rows reweight added sample; no added diversity. All arms same initial seed/optimizer/epochs/architecture and fit rules. Single sampling seed; no population inference.','samplingSeed':11301,'basePositions':len(base),'availableAddedPositions':n,'prefixIdentical':True,'arms':{}}
for key,ids in subsets.items():
 d=P/'arms'/key;d.mkdir(parents=True,exist_ok=True)
 if key=='p100':
  # private original clean artifact linked read-only by convention; never modify it.
  (d/'features-private.u32').symlink_to(fullfile.resolve())
 elif key=='p000':(d/'features-private.u32').symlink_to(basefile.resolve())
 else:
  with (d/'features-private.u32').open('wb') as f:
   base.tofile(f);extra[ids].tofile(f)
 cnt=collections.Counter(ids.tolist())
 meta={}
 for (s,b,y,z),ix in strata.items():
  k=s+':'+b
  v=meta.setdefault(k,{'unique':0,'exposures':0,'shortPositive':0,'longPositive':0})
  for i in ix:
   c=cnt.get(i,0)
   if c:v['unique']+=1;v['exposures']+=c;v['shortPositive']+=y*c;v['longPositive']+=z*c
 report['arms'][key]={'addedUniquePositions':len(cnt),'addedExposuresPerEpoch':len(ids),'totalExposuresPerEpoch':len(base)+len(ids),'totalFloatUpdates8epochs':8*(len(base)+len(ids)),'addedShortPositive':int(extra[ids,0].sum()),'addedLongPositive':int(extra[ids,1].sum()),'indexHash':hashlib.sha256(ids.astype('<u8').tobytes()).hexdigest(),'strata':meta}
(P/'sampling-aggregate.json').write_text(json.dumps(report,indent=2)+'\n')
for k,a in report['arms'].items():print(k,a['addedUniquePositions'],a['addedExposuresPerEpoch'],a['totalExposuresPerEpoch'])
