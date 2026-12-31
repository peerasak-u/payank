"""Reserve lexical signatures and held text; mine paired cut/join metadata from reviewed corpus rows."""
import json,hashlib,re,unicodedata,collections,random
from pathlib import Path
read=lambda p:[json.loads(l)for l in open(p)]
hardp=Path('../t23-refine-data/train.jsonl')
assert hashlib.sha256(hardp.read_bytes()).hexdigest()=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
hard=read(hardp);ext=read('../t18-repair-data/dev.jsonl')
contexts=read('../arena-t32-same-surface/data-private.jsonl')
norm=lambda x:re.sub(r'\s+','',unicodedata.normalize('NFC',x))
u16=lambda s:len(s.encode('utf-16-le'))//2
sig=lambda s:{s} if len(s)<5 else {s[i:i+5]for i in range(len(s)-4)}
probe=Path('../arena-t31-same-surface-probe/probe-private.mjs').read_text()
probe_words=re.findall(r"\{word:'([^']+)'",probe)
assert len(probe_words)==8
prior_keys=set().union(*(sig(s)for s in probe_words))
prior_held={norm(r['text'])for r in read('../arena-t31-criterion-experts/new-held-private.jsonl')}
extnorm={norm(r['text'])for r in ext}
prior_long=[s for s in prior_held if len(s)>=32];ext_long=[s for s in extnorm if len(s)>=32]
def contained(t,group):return any(s in t or (len(t)>=32 and t in s)for s in group)
# Convert original corpus codepoint offsets to JS UTF-16. Verify focal labels and endpoints against same reviewed gold.
V=[];rejected=collections.Counter()
for ci,c in enumerate(contexts):
 if not isinstance(c.get('rowIndex'),int):
  if c['split']!='held':rejected['authored focal train/fit excluded']+=1;continue
  text=c['text'];a,b=c['a'],c['b'];word=c['family'];rel=sorted(c['cuts'])
  if text[a:b]!=word or not all(0<x<len(word)for x in rel):
   rejected['authored focal invalid offset']+=1;continue
  if norm(text) in prior_held|extnorm or sig(word)&prior_keys:
   rejected['prior challenge or independent overlap']+=1;continue
  V.append({'row':-1-ci,'text':text,'source':'authored-focal','a':u16(text[:a]),'b':u16(text[:b]),'family':word,'familyGroup':c.get('familyGroup',word),'cuts':rel,'split':'held','kind':'authored'})
  continue
 r=hard[c['rowIndex']]
 if r['text']!=c['text'] or ''.join(r['tokens'])!=r['text']:
  rejected['row/text mismatch']+=1;continue
 a,b=c['a'],c['b'];word=c['family']
 if r['text'][a:b]!=word:rejected['offset/family mismatch']+=1;continue
 cuts={0};p=0
 for w in r['tokens']:p+=len(w);cuts.add(p)
 rel=sorted(x-a for x in cuts if a<x<b)
 if rel!=sorted(c['cuts']) or a not in cuts or b not in cuts:
  rejected['focal label or endpoint mismatch']+=1;continue
 if norm(r['text']) in prior_held|extnorm or sig(word)&prior_keys:
  rejected['prior challenge or independent overlap']+=1;continue
 V.append({'row':c['rowIndex'],'text':r['text'],'source':r['source'],'a':u16(r['text'][:a]),'b':u16(r['text'][:b]),'family':word,'familyGroup':c.get('familyGroup',word),'cuts':rel,'split':c['split'],'kind':'mined'})
# Enforce related-family group disjointness as well as five-gram signatures.
assert all(len({c['split']for c in V if c['familyGroup']==g})==1 for g in {c['familyGroup']for c in V})
# Enforce family-disjoint five-gram signatures between train/fit/held.
held_keys=set().union(*(sig(c['family'])for c in V if c['split']=='held'))
fit_fams={c['family']for c in V if c['split']=='fit' and not sig(c['family'])&held_keys}
fit_keys=set().union(*(sig(f)for f in fit_fams))
V=[c for c in V if c['split']=='held' or (c['split']=='fit' and c['family']in fit_fams) or (c['split']=='train' and not sig(c['family'])&(fit_keys|held_keys))]
reserve=prior_keys|held_keys|fit_keys
bylen=collections.defaultdict(set)
for k in reserve:bylen[len(k)].add(k)
def hits(s):return any(any(s[i:i+n]in keys for i in range(len(s)-n+1))for n,keys in bylen.items())
pool=[]
removed=collections.Counter()
for i,r in enumerate(hard):
 t=r['text'];nt=norm(t)
 if nt in prior_held:removed['prior held exact normalized']+=1;continue
 if nt in extnorm:removed['independent exact normalized']+=1;continue
 if contained(nt,prior_long):removed['prior held contained either direction >=32']+=1;continue
 if contained(nt,ext_long):removed['independent contained either direction >=32']+=1;continue
 if hits(t):removed['held/fit/probe surface signatures']+=1;continue
 pool.append(i)
poolset=set(pool)
V=[c for c in V if c['split']!='train' or c['row']in poolset]
# Build actual pairs: both contexts same exact focal string, observed opposite label at offset.
by=collections.defaultdict(list)
for i,c in enumerate(V):by[c['split'],c['family']].append(i)
rng=random.Random(20270102);pairs=[]
for (fold,fam),ids in sorted(by.items()):
 cand=[]
 for k in range(1,len(fam)):
  plus=[i for i in ids if k in V[i]['cuts']];minus=[i for i in ids if k not in V[i]['cuts']]
  for i in plus:
   for j in minus:
    if V[i]['row']!=V[j]['row'] and norm(V[i]['text'])!=norm(V[j]['text']):cand.append((i,j,k))
 rng.shuffle(cand);cand.sort(key=lambda x: (V[x[0]]['kind']!='mined' or V[x[1]]['kind']!='mined'));seen=set();selected=0
 for i,j,k in cand:
  if (i,j) in seen:continue
  seen.add((i,j));pairs.append({'split':fold,'family':fam,'offset':k,'plus':i,'minus':j,'kind':'mined-only' if V[i]['kind']==V[j]['kind']=='mined' else 'authored-or-mixed'});selected+=1
  if selected==4:break
# Remove any unpaired contexts from the data used by optimizer or diagnostic.
used={i for p in pairs for i in [p['plus'],p['minus']]}
assert all(V[p['plus']]['family']==V[p['minus']]['family'] and V[p['plus']]['split']==V[p['minus']]['split']==p['split'] for p in pairs)
assert all(not hits(hard[i]['text']) for i in pool)
assert all(not hits(V[i]['text']) for i in used if V[i]['split']=='train')
assert all(norm(hard[i]['text']) not in prior_held|extnorm for i in pool)
fit=[i for i,r in enumerate(ext)if int(r['textSha256'][:2],16)%2==0];held=[i for i,r in enumerate(ext)if int(r['textSha256'][:2],16)%2==1]
assert len(fit)==165 and len(held)==174
P={'train':pool,'fit':fit,'held':held,'contexts':V,'pairs':pairs}
Path('partition-private.json').write_text(json.dumps(P,ensure_ascii=False))
groups={f:len({p['family']for p in pairs if p['split']==f})for f in ['train','fit','held']}
pcs=collections.Counter(p['split']for p in pairs)
M={'corpusSha256':hashlib.sha256(hardp.read_bytes()).hexdigest(),'inputContexts':len(contexts),'rejectedContexts':dict(rejected),'remainingHardTrainRows':len(pool),'excludedHardRows':dict(removed),'reservedSignatureCount':len(reserve),'fitSignatureCount':len(fit_keys),'heldSignatureCount':len(held_keys),'priorProbeSignatureCount':len(prior_keys),'signatureOverlapTraining':0,'priorHeldNormalizedOverlapTraining':0,'priorHeldContainedOverlapTrainingMin32':0,'independentContainedOverlapTrainingMin32':0,'pairFamilies':groups,'pairedRelatedGroups':{f:len({V[p['plus']]['familyGroup']for p in pairs if p['split']==f})for f in groups},'pairs':dict(pcs),'pairKinds':dict(collections.Counter(p['split']+':'+p['kind'] for p in pairs)),'pairedContexts':{f:sum(V[i]['split']==f for i in used)for f in groups},'independentFitRows':len(fit),'independentHeldRows':len(held),'heldSignatureCaveat':'Surface-level 5-gram/full short-string reservation only, not complete semantic family exclusion. All exact held/fit family strings absent from hard train.','partitionSHA256':hashlib.sha256(Path('partition-private.json').read_bytes()).hexdigest()}
M['trainEligible']=len(pool)>=25000 and groups['train']>=10 and groups['fit']>=3 and groups['held']>=3
Path('split-aggregate.json').write_text(json.dumps(M,indent=2));print(json.dumps(M))
