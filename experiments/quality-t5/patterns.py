"""Train-only pattern-family inventory and deterministic curation. No test data."""
import ast,re,collections,hashlib,json,math,random,unicodedata
from pathlib import Path
P=Path('quality-t5'); root=Path('repo/experiments')
def literal(file,var):
 tree=ast.parse(file.read_text())
 for node in tree.body:
  if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id==var for t in node.targets):return ast.literal_eval(node.value)
 raise ValueError(var)
v6=literal(root/'wordseg-v6-clean/synthesize.py','templates')
v2=literal(root/'wordseg-v2/create_data.py','templates')
v3=literal(root/'wordseg-v3/authored.py','templates')
frames=literal(root/'wordseg-v8/generate.py','frames')
formats=literal(root/'wordseg-v8/generate.py','formats')
def template_regex(s):
 # placeholders in v2/v3 are single lexemes or phrases with explicit boundaries.
 return re.compile('^'+''.join(r'[^|]+(?:\|[^|]+){0,3}?' if t.startswith('{') else re.escape(t) for t in re.split(r'(\{\w+\})',s))+'$')
known={s:[template_regex(t) for t in ts] for s,ts in [('authored-v2',v2),('authored-v3',v3)]}
v6rs=[re.compile('^'+re.escape(t).replace('X',r'[^|]+')+'$') for ts in v6.values() for t in ts]
def frame_regex(f,fmt):
 keys=dict(zip('SVOM',f))
 return re.compile('^'+''.join('(?P<'+x[1]+'>'+ '|'.join(re.escape(t) for t in keys[x[1]].split('/'))+')' if x.startswith('{') else re.escape(x) for x in re.split(r'(\{[SVOM]\})',fmt))+'$')
v8rs=[(fi,ti,frame_regex(f,t)) for fi,f in enumerate(frames) for ti,t in enumerate(formats)]
base=[json.loads(l) for l in open('s3/data/train.jsonl')];corrected=[json.loads(l) for l in open('curated-t4/corrected-base-train.jsonl')];assert len(base)==len(corrected)
review={x['row']:x for x in json.loads((P/'audit-cuts.json').read_text())}
freq=collections.defaultdict(collections.Counter)
for r in base:
 if r['source'] not in ('authored-v2','authored-v3','authored-multiregister-v8','dual-original','contrast-v4','authored-contrast-v8'):continue
 t=r['tokens'];freq[r['source']].update(set(tuple(t[i:i+3]) for i in range(len(t)-2)))
def generic(r):
 t=r['tokens'];f=freq[r['source']];anchors=sorted(((f[g],g) for g in set(tuple(t[i:i+3]) for i in range(len(t)-2)) if f[g]>=20),reverse=True)
 return 'anchors:'+hashlib.sha256(repr([g for _,g in anchors[:2]]).encode()).hexdigest()[:16] if len(anchors)>=2 else None
groups=collections.defaultdict(list);stats=collections.defaultdict(collections.Counter)
for i,r in enumerate(base):
 s=r['source'];t='|'.join(r['tokens']);g=None;variant=None
 if s=='authored-lexical-v6':
  matches=[i for i,p in enumerate(v6rs) if p.fullmatch(t)];g='lexical:'+str(matches[0]) if matches else 'lexical:unmatched'
 elif s in known:
  matches=[i for i,p in enumerate(known[s]) if p.fullmatch(t)]
  g='template:'+str(matches[0]) if matches else generic(r)
 elif s=='authored-multiregister-v8':
  for fi,ti,p in v8rs:
   m=p.fullmatch(t)
   if m:
    # Drop subject and modifier variants; keep two distinct grammatical frames for same predicate-object relation.
    g='frame:'+str(fi)+':'+hashlib.sha256((m['V']+'\x00'+m['O']).encode()).hexdigest()[:12];variant=ti;break
  if g is None:g=generic(r)
 elif s in ('dual-original','contrast-v4','authored-contrast-v8'):g=generic(r)
 if g is not None:groups[(s,g)].append((i,variant));stats[s]['grouped']+=1
 else:stats[s]['ungrouped']+=1;groups[(s,'unique:'+str(i))].append((i,None))
 stats[s]['original']+=1
# Corpus-only authentic character trigram naturalness rank; short templates never dominate by raw frequency.
grams=collections.Counter(); contexts=collections.Counter()
for r in base:
 if r['source'] not in {'wiki','tatoeba','talpco-weakword'}:continue
 t='^^'+r['text']+'$'
 for i in range(len(t)-2):grams[t[i:i+3]]+=1;contexts[t[i:i+2]]+=1
def rank(i):
 t='^^'+base[i]['text']+'$';p=sum(math.log((grams[t[j:j+3]]+0.5)/(contexts[t[j:j+2]]+40.0)) for j in range(len(t)-2))/max(1,len(t)-2)
 # Reviewed natural rows receive priority; explicit rejects removed.
 a=review.get(i);return (100 if a and a['grade']==2 else 0)+p
selected=set(); family_counts=collections.defaultdict(collections.Counter)
for (s,g),members in groups.items():
 family_counts[s]['families']+=1;family_counts[s]['largestFamily']=max(family_counts[s]['largestFamily'],len(members))
 if s in {'authored-lexical-v6','contrast-v4'}:continue # quarantine repetitive lexical substitution and contrived names
 members=[(i,v) for i,v in members if not (i in review and review[i]['grade']==0)]
 if not members:continue
 if s in {'authored-v2','authored-v3','dual-original','authored-contrast-v8','authored-multiregister-v8'} and not g.startswith('unique:'):
  cap=2 if s=='authored-multiregister-v8' and g.startswith('frame:') else 12 if g.startswith('template:') else 4
  # More diverse grammar modes first, deterministic naturalness ranking within family.
  m=sorted(members,key=lambda x:(rank(x[0]),-x[0]),reverse=True);used=set();keep=[]
  for i,v in m:
   if v is not None and v in used:continue
   if v is not None:used.add(v)
   keep.append(i)
   if len(keep)==cap:break
  selected.update(keep)
 else:selected.update(i for i,_ in members)
# All independently manually corrected raw rows remain, except explicit grade0.
for i,r in enumerate(corrected):
 if r['source']=='authored-t3-reviewed-weak' and (i not in review or review[i]['grade']!=0):selected.add(i)
for i,a in review.items():
 if a['grade']==2 and base[i]['source'] not in {'authored-lexical-v6','contrast-v4'}:selected.add(i)
for i in selected:stats[base[i]['source']]['retained']+=1
for s,c in stats.items():c.update(family_counts[s]);c['quarantined']=c['original']-c['retained']
report={'sourceCounts':stats,'v6KnownTemplates':len(v6rs),'v2KnownTemplates':len(v2),'v3KnownTemplates':len(v3),'v8Frames':len(frames),'v8Formats':len(formats),'selectedRows':len(selected),'quarantinedRows':len(base)-len(selected),'note':'No official benchmark. Exact source generator patterns where matched; repeated anchors otherwise. Quarantined rows preserved in original immutable base, not used in T5 quality corpus. Character trigram naturalness only rank within caps using independent authentic training text; subjective sample explicit reject. Preserve multiple grammatical formats per relation, not duplicate lexical variants.'}
(P/'pattern-inventory.json').write_text(json.dumps(report,indent=2));(P/'selected-rowids.json').write_text(json.dumps(sorted(selected)))
for s,c in stats.items():print(s,dict(c))
print('TOTAL',len(base),'->',len(selected),'quarantined',len(base)-len(selected))
