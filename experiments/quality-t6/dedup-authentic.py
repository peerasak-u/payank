"""Near-duplicate audit of authentic independent wiki rows, no benchmark use.
Normalize numbers and weekdays; cluster near-identical character n-gram templates with exact similarity verification.
Keep max two representatives per confirmed family, preserve distinct contexts.
"""
import json,re,collections,hashlib,pathlib,unicodedata,zlib
import numpy as np
P=pathlib.Path('quality-t6');src=P/'final-train.jsonl';rows=[json.loads(l) for l in open(src)];wiki=[i for i,r in enumerate(rows) if r['source']=='wiki'];rng=np.random.default_rng(20270114);a=rng.integers(1,2**32,size=32,dtype=np.uint64)|1;b=rng.integers(0,2**32,size=32,dtype=np.uint64)
W=re.compile(r'วัน(?:จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์|เสาร์|อาทิตย์)');N=re.compile(r'[0-9๐-๙]+(?:[.,:/-][0-9๐-๙]+)*')
def normalize(t):return W.sub('<D>',N.sub('<N>',re.sub(r'\s+','',unicodedata.normalize('NFC',t))))
sets={};sigs={};buckets=collections.defaultdict(list);parents={i:i for i in wiki};exact=collections.defaultdict(list)
def root(i):
 while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
 return i
def union(x,y):
 x,y=root(x),root(y)
 if x!=y:parents[max(x,y)]=min(x,y)
comp=0
for i in wiki:
 t=normalize(rows[i]['text']);exact[t].append(i)
 if len(t)<22:continue
 s=set(t[j:j+5] for j in range(len(t)-4));sets[i]=s
 h=np.array([zlib.crc32(g.encode()) for g in s],dtype=np.uint64)
 sig=((h[:,None]*a[None,:]+b[None,:])&np.uint64(0xffffffff)).min(axis=0)
 prior=set()
 for j in range(8):
  k=(j,tuple(sig[4*j:4*j+4]));prior.update(buckets[k]);buckets[k].append(i)
 for v in prior:
  if min(len(s),len(sets[v]))/max(len(s),len(sets[v]))<.86:continue
  comp+=1
  if len(s&sets[v])/len(s|sets[v])>=.88:union(i,v)
for g in exact.values():
 for i in g[1:]:union(g[0],i)
families=collections.defaultdict(list)
for i in wiki:families[root(i)].append(i)
# Confirm no single-link cluster chaining before dedup. Keep up to 2 each, only when a dropped row is directly similar to a kept representative.
removed=set();summary=collections.Counter();examples=[]
def duplicated_typo(i):return bool(re.search(r'(?:เป็นเป็น|และและ|โดยโดย|ซึ่งซึ่ง)',rows[i]['text']))
def quality(i):
 r=rows[i];tok=r['tokens'];frag=sum(len(t)==1 and bool(re.fullmatch('[ก-ฮะ-ฺเ-๎]',t)) and t not in {'ณ','ก็','ๆ'} for t in tok)
 return (duplicated_typo(i),frag,not bool(r.get('verifiedCuts')),len(r['text']),i)
for g in families.values():
 if len(g)<2:continue
 summary['duplicateFamilies']+=1;summary['candidateRows']+=len(g);summary['largestFamily']=max(summary['largestFamily'],len(g))
 keep=[]
 for i in sorted(g,key=quality):
  f=normalize(rows[i]['text']);same=[k for k in keep if normalize(rows[k]['text'])==f or (i in sets and k in sets and len(sets[i]&sets[k])/len(sets[i]|sets[k])>=.88)]
  if len(same)>=2:
   # retain rows with direct manual/boundary corrections, unless same normalized text and already represented.
   if not duplicated_typo(i) and rows[i].get('verifiedCuts') and not any(rows[k].get('verifiedCuts') and normalize(rows[k]['text'])==f for k in same):keep.append(i)
   else:removed.add(i);examples.append({'kept':same[0],'dropped':i,'keptText':rows[same[0]]['text'],'droppedText':rows[i]['text']})
  else:keep.append(i)
out=[r for i,r in enumerate(rows) if i not in removed];p=P/'diverse-train.jsonl';p.write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out))
report={'wikiRows':len(wiki),'comparedPairs':comp,'familyStats':summary,'quarantinedNearDuplicates':len(removed),'allRowsBefore':len(rows),'allRowsAfter':len(out),'trainSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'baseSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'note':'Number/weekday normalization plus minhash candidate search; every dropped row is directly >=0.88 character 5-gram Jaccard or exact normalized duplicate with two kept rows. No benchmark data.'}
(P/'dedup-summary.json').write_text(json.dumps(report,indent=2));(P/'dedup-private-examples.json').write_text(json.dumps(examples,ensure_ascii=False));print(report)
