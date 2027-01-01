"""Training-only candidate selection, blind packet construction. No label changes."""
import json,gzip,hashlib,collections,unicodedata,re,pathlib
P=pathlib.Path(__file__).resolve().parent; W=P.parent
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
grams=lambda t:{t[i:i+5] for i in range(len(t)-4)}
rows={r['id']:r for r in map(json.loads,gzip.open(W/'payank-clean-v13-10698-private.jsonl.gz','rt')) if r.get('partition')=='train'}
registry=json.loads((W/'payank-validation-reserve-registry-private.json').read_text())
refs=[]
for reserve in registry['reserves']:
 p=W/reserve['map']; assert hashlib.sha256(p.read_bytes()).hexdigest()==reserve['sha256']
 refs += [(reserve['id'],norm(r['text'])) for r in json.loads(p.read_text()).values()]
assert len(refs)==sum(r['rows'] for r in registry['reserves'])
refgrams=[(rid,t,grams(t)) for rid,t in refs]
def exclusion(t):
 s=norm(t); g=grams(s)
 for rid,q,h in refgrams:
  if s==q:return ('exact',rid)
  n=len(g&h); den=len(g|h)
  if den and n/den>=.80:return ('near_jaccard',rid)
  if min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.60:return ('near_containment',rid)
  # Additional conservative exact containment regardless of ratio, provided nontrivial length.
  if min(len(s),len(q))>=12 and (s in q or q in s):return ('literal_containment',rid)
 return None
candidates=collections.defaultdict(list)
groupmap={}
def cutset(ts):
 n=0; c=set()
 for t in ts[:-1]: n+=len(t);c.add(n)
 return c
for criterion,field,mask in [('S','tokens','shortMaskPositions'),('L','longTokens','longMaskPositions')]:
 inp=json.loads((W/'payank-t148-training-audit'/f'{field}-context8-private.json').read_text())
 for j,g in enumerate(inp,1):
  ctx=g['context'];a,b=ctx.split('|'); group=f'{criterion}{j:03d}'; groupmap[group]={'criterion':criterion,'context':ctx,'members':[]}
  assert len(a)==len(b)==8
  for side,expected in [('noCut',0),('cut',1)]:
   counts=collections.Counter(i for i,_ in g[side])
   for i,count in counts.items():
    r=rows[i]; t=r['text']; cuts=cutset(r[field]); found=[]
    for at in range(8,len(t)-7):
     if t[at-8:at]==a and t[at:at+8]==b and at not in r.get(mask,[]) and int(at in cuts)==expected:found.append(at)
    assert len(found)==count,(i,group,count,found)
    for at in found:
     candidates[i].append({'groupId':group,'criterion':criterion,'position':at,'oldCut':expected})
     groupmap[group]['members'].append({'rowId':i,'position':at,'oldCut':expected})
excluded={i:exclusion(rows[i]['text']) for i in candidates}
excluded={i:r for i,r in excluded.items() if r}
keep=set(candidates)-set(excluded)
# connected components identify related conflict families privately; reviewers see neither group nor position.
parent={i:i for i in keep}
def root(i):
 while parent[i]!=i:
  parent[i]=parent[parent[i]]; i=parent[i]
 return i
for group,meta in groupmap.items():
 ms=sorted({m['rowId'] for m in meta['members']} & keep,key=str)
 for i in ms[1:]:parent[root(i)]=root(ms[0])
fam=collections.defaultdict(list)
for i in keep:fam[root(i)].append(i)
families={i:f'F{j:03d}' for j,co in enumerate(sorted((sorted(v,key=str) for v in fam.values()),key=lambda v:str(v[0])),1) for i in co}
order=sorted(keep,key=lambda i:H('T150-blind-v1:'+str(i)+':'+rows[i]['text']))
rawmap={};groups=[[] for _ in range(5)]
for j,i in enumerate(order):
 rid=f'T{j+1:04d}';r=rows[i]
 rawmap[rid]={'originalRowId':i,'conflictFamilyId':families[i],'candidates':candidates[i],'original':r}
 groups[j%5].append({'reviewId':rid,'text':r['text']})
for i,g in enumerate(groups,1):
 (P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in g))
(P/'raw-map-private.json').write_text(json.dumps(rawmap,ensure_ascii=False))
(P/'conflict-groups-private.json').write_text(json.dumps(groupmap,ensure_ascii=False))
(P/'excluded-private.json').write_text(json.dumps({i:{'reason':r[0],'reserve':r[1]} for i,r in excluded.items()}))
ag={'scope':'v13 TRAIN-only, union of exact plus/minus 8-char opposing unmasked S and L context groups, raw blind review. Reserve maps read raw text only for registered exact and conservative near/containment exclusions. Original row IDs, labels and conflict positions private. Freeze before independent review.',
'trainRows':len(rows),'candidateRows':len(candidates),'excludeCount':len(excluded),'exclusions':dict(collections.Counter(r[0] for r in excluded.values())),'keptRows':len(keep),'candidateGroups':len(groupmap),'retainedGroups':sum(bool({m['rowId'] for m in x['members']}&keep) for x in groupmap.values()),'retainedOpposingGroups':sum(len({m['oldCut'] for m in x['members'] if m['rowId'] in keep})==2 for x in groupmap.values()),'familyComponents':len(fam),'largestFamily':max(map(len,fam.values())),'batches':[len(g) for g in groups],'reserveRefs':len(refs),'sources':dict(collections.Counter(rows[i].get('contextSource') for i in keep)),'batchSha256':[hashlib.sha256((P/f'raw-batch-{i}.jsonl').read_bytes()).hexdigest() for i in range(1,6)],'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
assert len({x['reviewId'] for g in groups for x in g})==len(keep)
assert len({norm(x['text']) for g in groups for x in g})==len(keep)
assert all(set(x)=={'reviewId','text'} for g in groups for x in g)
(P/'aggregate.json').write_text(json.dumps(ag,indent=2)+'\n')
print(json.dumps(ag,indent=2))
