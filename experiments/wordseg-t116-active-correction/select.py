"""Train-only active raw selector. Weak labels + exact cached frozen margins for selection only.
No previous labels, proposed boundaries, margins or source/arm hints in blind batch files.
Random audit sampled before active selection in same source/length quotas.
"""
import sys,os
sys.path[:]=[p for p in sys.path if os.path.abspath(p or os.getcwd())!=os.getcwd()]
import pathlib,json,hashlib,collections as C,re,unicodedata as U,numpy as np,os,subprocess,math
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',U.normalize('NFC',s))
grams=lambda s:{s[i:i+5]for i in range(len(s)-4)}
load=lambda p:[json.loads(l)for l in open(p)]
rawfile=R/'t23-refine-data/train.jsonl'
assert hashlib.sha256(rawfile.read_bytes()).hexdigest()==hashlib.sha256((R/'quality-t23-refine/train.jsonl').read_bytes()).hexdigest(),'cache original and selected raw order differ'
rows=load(rawfile);N=len(rows)
prior=set()
for d in ['payank-t58-label-repair','payank-t59-scaled-repair','payank-t72-broad-reannotation','payank-t77-wiki-focus','payank-t88-nonwiki-quality','payank-t98-diverse-raw']:
 prior.update(v['rowIndex']for v in json.load(open(W/d/'raw-map-private.json')).values())
v11={norm(r['text'])for r in load(W/'payank-t103-long-lexical-growth/clean-train-private.jsonl')}
X=np.memmap(W/'payank-t26-cache/train.u32',dtype='<u4',mode='r').reshape(-1,84)
M=(1<<18)-1
def model(d):
 cfg=json.load(open(d/'result.json'));raw=(d/'weights.bin').read_bytes();assert len(raw)==65541
 levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(raw,dtype='u1',offset=4);ix=np.arange(1<<18,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];return w,cfg['scale'],cfg['bias']-cfg['threshold']
d1=W/'payank-t94-contrast-distill/final/clean-b18-mix-ep4';d2=W/'payank-t102-diverse-distill/final/clean-b18-mix-ep0'
assert (d1/'base/runtime.mjs').read_bytes()==(d2/'base/runtime.mjs').read_bytes()
a=model(d1);b=model(d2)
def margins(z):
 f=z[:,3:44]&M;return a[0][f].sum(1)*a[1]+a[2],b[0][f].sum(1)*b[1]+b[2]
pos=np.zeros(N,np.int64);strong=np.zeros(N,np.int64);extra=np.zeros(N,np.int64);missing=np.zeros(N,np.int64);score=np.zeros(N,np.float64)
for i in range(0,len(X),32768):
 z=X[i:i+32768];ids=z[:,0];old=z[:,2]>0;v,u=margins(z)
 # Margin below the frozen deployed cut threshold for BOTH independently trained clean variants.
 # High confidence = both <= -0.4; prioritize number + minimum margin per position.
 e=old&(v<-.4)&(u<-.4);ex=old&(v<0)&(u<0);mi=(~old)&(v>0)&(u>0)
 pos+=np.bincount(ids,minlength=N);strong+=np.bincount(ids,weights=e,minlength=N).astype('i8');extra+=np.bincount(ids,weights=ex,minlength=N).astype('i8');missing+=np.bincount(ids,weights=mi,minlength=N).astype('i8')
 score+=np.bincount(ids,weights=e*(1+np.minimum(np.maximum(0,np.minimum(-v,-u)),3)),minlength=N)
quota={('wiki',0):200,('wiki',1):200,('wiki',2):250,('tatoeba',0):300,('authored-multiregister-v8',1):50}
exclusions=C.Counter();pools=C.defaultdict(list);seen=set(v11)
# Exact normalized candidate duplicate excluded deterministically by original row order.
for i,r in enumerate(rows):
 t=r['text'];s=norm(t);src=r['source'];band=0 if len(t)<=40 else 1 if len(t)<=79 else 2
 if i in prior:exclusions['previous_row']+=1;continue
 if (src,band) not in quota or r.get('qualityReviewed'):exclusions['stratum_or_reviewed']+=1;continue
 if not 12<=len(t)<=160 or '|'in t or pos[i]<4:exclusions['format_or_uncached']+=1;continue
 if s in seen:exclusions['exact_normalized']+=1;continue
 seen.add(s);pools[(src,band)].append(i)
# Exact inverted-index Jaccard screening against v11 and earlier selections.
index=C.defaultdict(list);gsets=[]
def add(s):
 g=grams(s);j=len(gsets);gsets.append(g)
 for k in g:index[k].append(j)
def near(s):
 g=grams(s);hits=C.Counter(j for k in g for j in index.get(k,()))
 return any(n/(len(g)+len(gsets[j])-n)>=.80 for j,n in hits.items())
for s in sorted(v11):add(s)
chosen=set();rejected=set();out=[]
def choose(i,arm,k):
 r=rows[i];s=norm(r['text'])
 if i in chosen or i in rejected:return False
 if near(s):rejected.add(i);return False
 add(s);chosen.add(i);out.append({'rowIndex':i,'source':k[0],'arm':arm,'lengthBand':k[1],'textSha256':H(r['text'])});return True
# Random control before inspecting active ranking; matched planned quotas 1:5 by stratum.
for k,q in quota.items():
 n=0
 for i in sorted(pools[k],key=lambda i:H('T116-random:'+rows[i]['text'])):
  if choose(i,'random',k):n+=1
  if n>=q//5:break
# A small priority bonus for structurally name/compound-like spelling context; no lexical labeling.
rare=set('ฆฌญฎฏฐฑฒณธภฬฤฦศษ')
def rank(i):
 t=rows[i]['text'];motif=bool(set(t)&rare) or 'รร'in t or '์'in t
 nameHint=bool(re.search(r'(นาย|นาง|ชื่อ|ถนน|จังหวัด|อำเภอ|บริษัท|ตำบล|เมือง|สถานี)',t))
 return score[i]/math.sqrt(pos[i])*(1+.10*motif+.10*nameHint)
bystr=C.Counter()
for k,q in quota.items():
 candidates=sorted((i for i in pools[k]if strong[i]>0),key=lambda i:(-rank(i),H('T116-active:'+rows[i]['text'])))
 for i in candidates:
  if choose(i,'active-extra',k):bystr[k]+=1
  if bystr[k]>=q:break
# No substitute from weaker or different source arms. Report deficits.
# Verify all selected cache positions and margins against deployed boundary runtime.
ids,starts,counts=np.unique(X[:,0],return_index=True,return_counts=True);ranges={int(i):(int(s),int(n))for i,s,n in zip(ids,starts,counts)}
validate=[]
for r in out:
 i=r['rowIndex'];s,n=ranges[i];z=X[s:s+n];assert np.all(z[:,0]==i);v,u=margins(z)
 validate.append({'i':i,'text':rows[i]['text'],'positions':[[int(p),int(y),float(x),float(k)]for p,y,x,k in zip(z[:,1],z[:,2],v,u)]})
inp='\n'.join(json.dumps(r,ensure_ascii=False)for r in validate)+'\n'
v=subprocess.run(['node','validate.mjs'],input=inp,text=True,capture_output=True,check=True)
parity=json.loads(v.stdout);assert parity['verifiedRows']==len(out)and parity['signDifferences']==0
out.sort(key=lambda r:H('T116-order:'+r['textSha256']));mapping={};raw=[]
for j,r in enumerate(out,1):
 ident=f'A{j:04d}';mapping[ident]=r;raw.append({'reviewId':ident,'text':rows[r['rowIndex']]['text']})
assert len(chosen)==len(raw)==len({norm(x['text'])for x in raw});assert not v11.intersection(norm(x['text'])for x in raw);assert not chosen.intersection(prior)
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in raw[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False))
by={}
for arm in ['active-extra','random']:
 armrows=[r for r in out if r['arm']==arm];idx=[r['rowIndex']for r in armrows]
 by[arm]={'rows':len(idx),'eligiblePositions':int(pos[idx].sum()),'strongBothOldExtra':int(strong[idx].sum()),'bothOldExtra':int(extra[idx].sum()),'bothOldMissing':int(missing[idx].sum()),'rowsWithStrongExtra':int((strong[idx]>0).sum()),'source':dict(C.Counter(r['source']for r in armrows)),'lengthBand':dict(C.Counter(r['lengthBand']for r in armrows)),'strata':dict(C.Counter(r['source']+':'+str(r['lengthBand'])for r in armrows))}
report={'scope':'Only legacy cached training rows; frozen T94 and T102 boundaries agree with negative margin <-0.4 on historical positive cut. Suspected extra cuts are sampling signals, not labels. Random sampled first via deterministic hash in identical planned source/length strata (1 per 5 active). Near duplicate >=.80 char5gram Jaccard against v11 and within wave; exact NFC whitespace-normalized dedup. No benchmark/evaluation rows or labels. Blind batch carries only reviewId/text. Biased enrichment, no accuracy or causal label claim.','rows':len(raw),'byArm':by,'priorRowIndices':len(prior),'nearRejected':len(rejected),'excluded':dict(exclusions),'groups':[len(raw[i::6])for i in range(6)],'plannedQuotas':{f'{k[0]}:{k[1]}':q for k,q in quota.items()},'activeDeficits':{f'{k[0]}:{k[1]}':q-bystr[k]for k,q in quota.items()if bystr[k]!=q},'parity':parity,'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest(),'chars':sum(len(r['text'])for r in raw),'frozenModelWeightsSHA256':{p.parent.parent.name+":"+p.name:hashlib.sha256((p/'weights.bin').read_bytes()).hexdigest()for p in [d1,d2]}}
(P/'selection-aggregate.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
