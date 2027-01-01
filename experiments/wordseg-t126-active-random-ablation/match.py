"""Exact whole-row matching on trusted legal positions count within source/length strata.
Selection uses only arm, measured legal count and length, never labels/outcome.
All random rows retained if feasible. Deterministic count match, release greedy equal pairs
until exact subset-sum solution if needed."""
import pathlib,json,collections as C,hashlib,shutil,numpy as np,itertools
P=pathlib.Path.cwd();W=P.parent
D=json.load(open(P/'candidate-metadata-private.json'));base=W/'payank-t114-granularity-ablation/trusted-features-private.u32';bm=json.load(open(W/'payank-t114-granularity-ablation/feature-aggregate.json'))
assert base.stat().st_size==bm['positions']*43*4
# T114 frozen trusted matrix integrity.
h=hashlib.sha256()
with base.open('rb')as f:
 for s in iter(lambda:f.read(1<<20),b''):h.update(s)
assert h.hexdigest()==bm['featureSha256']
H=lambda s:hashlib.sha256(('T126:'+s).encode()).hexdigest()
groups=C.defaultdict(lambda:C.defaultdict(list))
for r in D:
 assert r['positions']>0
 groups[(r['source'],r['band'])][r['arm']].append(r)
# Bitset dynamic programming with provenance snapshots, O(n*k) big int ops.
def subset(pool,k,target):
 if k==0:return [] if target==0 else None
 if k>len(pool) or target<0:return None
 cap=(1<<(target+1))-1
 dp=[1]+[0]*k;hist=[tuple(dp)]
 for i,r in enumerate(pool,1):
  v=r['positions']
  for j in range(min(k,i),0,-1):dp[j]|=(dp[j-1]<<v)&cap
  hist.append(tuple(dp))
  if (dp[k]>>target)&1:break
 if not (dp[k]>>target)&1:return None
 chosen=[];j=k;s=target
 for i in range(len(hist)-1,0,-1):
  if (hist[i-1][j]>>s)&1:continue
  r=pool[i-1];v=r['positions'];assert j and s>=v and (hist[i-1][j-1]>>(s-v))&1
  chosen.append(r);j-=1;s-=v
  if not j:break
 assert not (j or s)
 return chosen
matches=[];report={}
for key,g in sorted(groups.items()):
 R=sorted(g['random'],key=lambda r:H(r['id']));A=sorted(g['active-extra'],key=lambda r:H(r['id']))
 left=A.copy();pairs=[];remaining=[]
 for r in R:
  a=[x for x in left if x['positions']==r['positions']]
  if a:
   v=min(a,key=lambda x:(abs(x['chars']-r['chars']),H(x['id'])));left.remove(v);pairs.append((r,v))
  else:remaining.append(r)
 # Preserve exact per-document pairs when possible; release pairs until residual exact solution.
 released=0
 while True:
  remtarget=sum(x['positions']for x in remaining)
  choice=subset(left,len(remaining),remtarget)
  if choice is not None:break
  if not pairs:raise RuntimeError('No exact whole-row match for '+str(key))
  a,b=pairs.pop();remaining.append(a);left.append(b);left.sort(key=lambda x:H(x['id']));released+=1
 rest=sorted(remaining,key=lambda r:(r['positions'],H(r['id'])));chosen=sorted(choice,key=lambda r:(r['positions'],H(r['id'])))
 paired=pairs+list(zip(rest,chosen));assert len(paired)==len(R)
 assert len({a['id']for r,a in paired})==len(R) and sum(a['positions']for r,a in paired)==sum(r['positions']for r,a in paired)
 matches+=paired
 report[f'{key[0]}:{key[1]}']={'randomRows':len(R),'activePoolRows':len(A),'matchedRows':len(paired),'randomPositions':sum(r['positions']for r,a in paired),'activePositions':sum(a['positions']for r,a in paired),'exactPositionCountPairs':sum(a['positions']==r['positions']for r,a in paired),'releasedGreedyPairs':released,'randomChars':sum(r['chars']for r,a in paired),'activeChars':sum(a['chars']for r,a in paired),'sumAbsPositionDifference':sum(abs(r['positions']-a['positions'])for r,a in paired),'randomSpositive':sum(r['Spositive']for r,a in paired),'activeSpositive':sum(a['Spositive']for r,a in paired),'randomLpositive':sum(r['Lpositive']for r,a in paired),'activeLpositive':sum(a['Lpositive']for r,a in paired)}
# Pair ordering deterministic random-row hash, no outcome-based selection.
matches.sort(key=lambda pair:H(pair[0]['id']))
X=np.memmap(P/'candidates-private.u32',dtype='<u4',mode='r').reshape(-1,43)
totals={}
for name,idx in [('active',1),('random',0)]:
 selected=[q[idx]for q in matches];n=sum(r['positions']for r in selected)
 with (P/f'{name}-features-private.u32').open('wb')as f,base.open('rb')as b:
  shutil.copyfileobj(b,f)
  for r in selected:
   z=X[r['offset']:r['offset']+r['positions']];assert len(z)==r['positions'];f.write(z.tobytes())
 assert (P/f'{name}-features-private.u32').stat().st_size==(bm['positions']+n)*43*4
 totals[name]={'addedRows':len(selected),'addedPositions':n,'totalRows':bm['rows']+len(selected),'totalPositions':bm['positions']+n,'addedSpositive':sum(r['Spositive']for r in selected),'addedLpositive':sum(r['Lpositive']for r in selected),'addedChars':sum(r['chars']for r in selected)}
assert totals['active']['addedPositions']==totals['random']['addedPositions'] and totals['active']['addedRows']==totals['random']['addedRows']
(P/'match-private.json').write_text(json.dumps([{'random':r['id'],'active':a['id']}for r,a in matches]))
o={'scope':'T126 strict clean T116 active-extra vs random. Same v11 trusted S/L base (verified frozen T114 hash), all 148 random accepted rows and equally many deterministically matched active rows. Exact trusted legal position total in each source/length stratum, whole rows, matching only counts/length (no labels/outcomes). T114 hard-S trainer. No historical weak labels read. Active/random not randomized treatment: a selected matched subset; composition differences within stratum can remain, no universal causal claim.','baseRows':bm['rows'],'baseTrustedPositions':bm['positions'],'baseSHA256':bm['featureSha256'],'byStratum':report,'totals':totals,'pairsExactPositions':sum(r['positions']==a['positions']for r,a in matches)}
(P/'match-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(json.dumps(o))
