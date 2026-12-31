"""Second quality gate after pattern ranking; raw examples stay in private corpus."""
import json,ast,collections,hashlib
from pathlib import Path
P=Path('quality-t5');base=[json.loads(l) for l in open('s3/data/train.jsonl')]
sel=set(json.loads((P/'selected-rowids.json').read_text()))
review={r['row']:r for r in json.loads((P/'audit-cuts.json').read_text())}
before=collections.Counter(base[i]['source'] for i in sel)
# Retained random samples still showed extensive semantic nonsense in V2/V3.
# Keep only explicitly reviewed natural sample rows for these sources, quarantine the rest.
for i in list(sel):
 s=base[i]['source']
 if s in {'authored-v2','authored-v3','dual-original'} and (i not in review or review[i]['grade']!=2):sel.discard(i)
# Reduce manually reviewed V8 contrast to base forms only. Keep both contexts for each lexical contrast where available.
t=ast.parse(Path('repo/experiments/wordseg-v8/generate.py').read_text());forms=[]
for node in t.body:
 if isinstance(node,ast.Assign) and any(isinstance(x,ast.Name) and x.id=='contrast' for x in node.targets):forms=ast.literal_eval(node.value)
forms=set(''.join(x.split('|')) for x in forms)
for i in list(sel):
 if base[i]['source']=='authored-contrast-v8' and base[i]['text'] not in forms:sel.discard(i)
after=collections.Counter(base[i]['source'] for i in sel)
(P/'quality-selected-rowids.json').write_text(json.dumps(sorted(sel)))
report={'before':before,'after':after,'removed':dict(before-after),'totalBefore':sum(before.values()),'totalAfter':sum(after.values()),'reason':'Second-pass random retained samples showed semantic implausibility in V2/V3/dual; only explicitly natural-reviewed rows remain. V8 contrast retained actual base contexts not repetitive prefix variants. V8 multi kept bounded predicate-object family diversity. Raw quarantined examples unchanged in original corpus.'}
(P/'quality-filter-summary.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
