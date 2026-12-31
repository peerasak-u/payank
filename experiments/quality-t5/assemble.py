"""Dataset-only variant: source curation, explicit boundary corrections and original annotations.
No official inputs. Do not publish raw corpus or raw review excerpts."""
import json,collections,hashlib,unicodedata
from pathlib import Path
P=Path('quality-t5')
base=[json.loads(l) for l in open('s3/data/train.jsonl')];corrected=[json.loads(l) for l in open('curated-t4/corrected-base-train.jsonl')];assert len(base)==len(corrected)
sel=json.loads((P/'quality-selected-rowids.json').read_text());reviews={r['row']:r for r in json.loads((P/'audit-cuts.json').read_text())};rule=json.loads((P/'consistent-rules.json').read_text());merges={tuple(t):''.join(t) for t in rule['merges']};splits=rule['splits']
def cuts(ts):
 p=0;c=set()
 for t in ts:p+=len(t);c.add(p)
 return c-{p}
def tokens(s,edges):
 p=[0]+sorted(edges)+[len(s)];return [s[a:b] for a,b in zip(p,p[1:])]
def u16(s):return len(s.encode('utf-16-le'))//2
def norm(s):return ''.join(c for c in unicodedata.normalize('NFC',s) if not c.isspace())
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def legal(s,i):
 if i<=0 or i>=len(s):return True
 thai=lambda x:'\u0e01'<=x<='\u0e3a' or '\u0e40'<=x<='\u0e4e'
 return not(thai(s[i-1]) and thai(s[i]) and (s[i] in 'ัิีึืฺุู็่้๊๋์ํ๎' or s[i-1] in 'เแโใไ'))
def normalize(ts):
 fixed=[];i=0;c=collections.Counter()
 while i<len(ts):
  a=tuple(ts[i:i+3]);b=tuple(ts[i:i+2])
  if a in merges:fixed.append(merges[a]);c['merge:'+merges[a]]+=1;i+=3
  elif b in merges:fixed.append(merges[b]);c['merge:'+merges[b]]+=1;i+=2
  elif ts[i] in splits:fixed.extend(splits[ts[i]]);c['split:'+ts[i]]+=1;i+=1
  else:fixed.append(ts[i]);i+=1
 return fixed,c
seen={norm(r['text']) for r in map(json.loads,open('s3/data/dev.jsonl'))};diag=set()
for path in ['authored-t2/diagnostic.jsonl','curated-t4/diagnostic.jsonl','quality-t5/diagnostic.jsonl']:
 diag.update(norm(json.loads(s)['text']) for s in open(path))
out=[];stats=collections.defaultdict(collections.Counter);rule_counts=collections.Counter();examples=[]
for i in sel:
 old=base[i];r=corrected[i].copy();t=r['text'];assert t==old['text'];source=old['source'];r['source']=source;c=stats[source];c['considered']+=1
 k=norm(t)
 if k in seen or k in diag:c['duplicateOrSealed']+=1;continue
 seen.add(k)
 basecuts=cuts(old['tokens']);cur=cuts(r['tokens']);known=cur^basecuts
 if i in reviews:
  a=reviews[i];assert a['rowSha']==hashlib.sha256(t.encode()).hexdigest()
  assert a['grade']>0
  # Explicit review is authoritative only for its reviewed changes; preserve previous T3 corrections elsewhere.
  cur=(cur-set(a['removedCuts']))|set(a['addedCuts']);known.update(a['removedCuts']);known.update(a['addedCuts']);c['sampleReviewed']+=1
 # Respect manual-reviewed choices; only apply general rules to unreviewed rows.
 if i not in reviews and corrected[i]['source']!='authored-t3-reviewed-weak':
  nr,counts=normalize(tokens(t,cur));
  for _ in range(2):
   more,cc=normalize(nr);counts.update(cc)
   if more==nr:break
   nr=more
  new=cuts(nr)
  if new!=cur:
   assert ''.join(nr)==t
   known.update(new^cur);rule_counts.update(counts);c['ruleCorrected']+=1
   examples.append(dict(row=i,source=source,rules=dict(counts),before='|'.join(tokens(t,cur)),after='|'.join(nr)))
  cur=new
 # Do not add an impossible orthographic cut.
 assert all(legal(t,j) for j in cur-basecuts),(i,cur-basecuts)
 r['tokens']=tokens(t,cur);assert ''.join(r['tokens'])==t
 changed=basecuts^cur
 if changed:
  c['rowsWithChangedCuts']+=1;c['addedCuts']+=len(cur-basecuts);c['removedCuts']+=len(basecuts-cur)
  r['verifiedCuts']=sorted(u16(t[:j]) for j in changed)
 if i in reviews and reviews[i]['grade']==2:r['weight']=max(r.get('weight',1),1.5)
 if corrected[i]['source']=='authored-t3-reviewed-weak':r['weight']=max(r.get('weight',1),1.4)
 if source=='authored-multiregister-v8':r['weight']=min(r.get('weight',1),.5)
 out.append(r);c['retained']+=1
for path in ['curated-t4/train.jsonl','quality-t5/train.jsonl']:
 for l in open(path):
  r=json.loads(l);k=norm(r['text']);assert k not in seen and k not in diag;seen.add(k);assert ''.join(r['tokens'])==r['text'];assert all(legal(r['text'],j) for j in cuts(r['tokens']))
  out.append(r);stats[r['source']]['retained']+=1
(P/'clean-train.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out))
# Local review-only excerpts. Only aggregates and code are suitable for public branch.
(P/'rule-examples.json').write_text(json.dumps(examples,ensure_ascii=False,indent=2))
report={'sourceStats':stats,'ruleCounts':rule_counts,'originalRows':len(base),'retainedRows':len(out),'quarantinedOriginalRows':len(base)-sum(c['retained'] for s,c in stats.items() if s not in ['authored-t4-curated','authored-t5-curated']),'trainSha256':sha(P/'clean-train.jsonl'),'devSha256':sha('s3/data/dev.jsonl'),'baseSha256':sha('s3/data/train.jsonl'),'curatedT5Sha256':sha(P/'train.jsonl'),'curatedT5DiagnosticSha256':sha(P/'diagnostic.jsonl'),'notes':'Same fixed independent dev; all T2/T4/T5 sealed diagnostics excluded. Explicit corrections preserve source identity and record only verified changed cut offsets. Exact normalized dedup; all added Thai cuts legal. Raw file never publish.'}
(P/'clean-summary.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
