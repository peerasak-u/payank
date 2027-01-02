# Separate quarantine-only pre-training integrity gate. Does not expose official labels or text to authors/trainers.
import pathlib,json,hashlib,unicodedata
from collections import defaultdict,Counter
B=pathlib.Path('../official-eval-only');checks=json.loads((B/'checksums.json').read_text())
def norm(x):return ''.join(c for c in unicodedata.normalize('NFC',x).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
def grams(s):return {s[i:i+5] for i in range(max(0,len(s)-4))}
def overlap(s,g,t,h):
 rat=min(len(s),len(t))/max(len(s),len(t)) if t and s else 0;inter=len(g&h);un=len(g|h);mn=min(len(g),len(h))
 return s==t or (rat>=.6 and (s in t or t in s)) or (un and inter/un>=.8) or (rat>=.6 and mn and inter/mn>=.95)
refs=[];counts={}
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 p=B/'data'/f'{n}.jsonl';bb=p.read_bytes();assert hashlib.sha256(bb).hexdigest()==checks[p.name]
 r=[norm(json.loads(l)['text']) for l in bb.decode().split('\n') if l];counts[n]=len(r);refs.extend(r)
assert sum(counts.values())==40073
for p in pathlib.Path('../T294-natural-supplement').glob('raw-*.jsonl'):
 refs.extend(norm(json.loads(l)['text']) for l in p.read_text().split('\n') if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T333-natural-hold-train-source/eval-candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T343-fresh-eval-source/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T347-new-train-source/candidate-raw-private.jsonl').read_text().splitlines() if l)
for p in [pathlib.Path('../rebuild/v13-private.jsonl'),pathlib.Path('../T329-natural-rebuild-scale/candidate-raw-private.jsonl'),pathlib.Path('../T333-natural-hold-train-source/train-candidate-raw-private.jsonl'),pathlib.Path('../T356-newprose/candidate-raw-private.jsonl')]:
 if p.exists():refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T359-structural-contrast-author/raw.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T362-abbr-independent-qa/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T364-novel-initials-eval/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T366-structural-independent-eval/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T367-shape-independent-qa/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T370-marker-training-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T372-wiki-train/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T374-marker-training-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T383-context-range-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T386-real-dotted/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T387-stage-context-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T389-hybrid-context-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T392-factor-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T394-attached-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
for p in [pathlib.Path('../T396-boundary-relocation/raw-private.jsonl'),pathlib.Path('../T396-boundary-relocation/author-b-feasibility/raw-private.jsonl')]:
 if p.exists():refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T397-role-pilot-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
refs.extend(norm(json.loads(l)['text']) for l in pathlib.Path('../T401-blind-consensus/candidate-raw-private.jsonl').read_text().splitlines() if l)
# Explicit additional later frozen candidates, text only.
for p in [pathlib.Path('../T411-annotation-calibration-panel/inventory-raw-private.jsonl'),
          pathlib.Path('../T433-embedded-fragment-coordinator/all-original-raw-private.jsonl'),
          pathlib.Path('../T434-prepartitioned-coordinator/all-original-raw-private.jsonl')]:
 if not p.exists(): raise RuntimeError('missing prior raw veto artifact '+str(p))
 refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
# Disjoint earlier T447 frozen raw candidates, including vetoed.
p=pathlib.Path('../T447-iot-prose-source/candidate-provenance-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
p=pathlib.Path('../T448-iot-coherent-source/candidate-provenance-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
# All the failed T453 raw cases, including any vetoed rows, are forbidden to recycle.
p=pathlib.Path('../T453-original-register-authoring/inventory-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
# Entire T456 raw inventory is prior source, not a new candidate.
p=pathlib.Path('../T456-short-only-authoring/inventory-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
p=pathlib.Path('../T460-open-vocabulary-authoring/inventory-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
p=pathlib.Path('../T473-held-synthetic-safety/inventory-private.jsonl')
refs.extend(norm(json.loads(l)['text']) for l in p.read_text().splitlines() if l)
rg=[];lookup=defaultdict(list)
for j,s in enumerate(refs):
 g=grams(s);rg.append(g)
 for x in g:lookup[x].append(j)
rows=[json.loads(l) for l in pathlib.Path('manual-passed-raw-private.jsonl').read_text().split('\n') if l]
assert 112<=len(rows)<=128
quarantine=[];exact_refs=set(refs);seen=[]
for r in rows:
 t=norm(r['text']);g=grams(t)
 # Exact inverted-count prefilter: common 5-grams determine Jaccard/containment.
 hit=t in exact_refs or any(min(len(t),len(s))>=12 and min(len(t),len(s))/max(len(t),len(s))>=.6 and (t in s or s in t) for s in refs if s and t); common=Counter()
 for x in g:common.update(lookup[x])
 for j,inter in common.items():
  if hit:break
  h=rg[j];u=len(g)+len(h)-inter;mn=min(len(g),len(h));rat=min(len(t),len(refs[j]))/max(len(t),len(refs[j]))
  # Preserve every candidate that could satisfy original exact/near predicate.
  if (u and inter/u>=.8) or (rat>=.6 and mn and inter/mn>=.95):
   if overlap(t,g,refs[j],h):hit=True;break
 if not hit:
  hit=any(overlap(t,g,v,h) for v,h in seen)
 if hit:quarantine.append(r['id'])
 else:seen.append((t,g))
pathlib.Path('overlap-quarantine-private.json').write_text(json.dumps(quarantine))
a={'submitted':len(rows),'quarantined':len(quarantine),'retained':len(rows)-len(quarantine),'officialRawCounts':counts,'scope':'raw-only duplicate quarantine after source freeze; no labels, no model scores, no generation/tuning'}
pathlib.Path('overlap-aggregate.json').write_text(json.dumps(a,indent=2)+'\n')
print(a)
