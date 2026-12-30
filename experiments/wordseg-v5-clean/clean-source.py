"""Remove entire implicated independent source based only on post-freeze overlap counts.
Do not read benchmark text or inspect individual overlapping rows.
"""
from pathlib import Path
import json,sys,hashlib,collections
src=Path(sys.argv[1]); dst=Path(sys.argv[2]); excluded=set(sys.argv[3:])
assert excluded=={'wiki-new'},'use only audit-identified whole-source rejection'
dst.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
summary={'excludedEntireSources':sorted(excluded),'reason':'Post-freeze exact NFC/whitespace-normalized overlap audit: one TUD training overlap in independent wiki-new source; no official scores or individual test rows inspected. Entire source excluded from both train and dev.','splits':{}}
for split in ('train','dev'):
 a=src/(split+'.jsonl');b=dst/(split+'.jsonl');kept=collections.Counter();removed=collections.Counter();chars=0
 with a.open('rb') as f,b.open('wb') as o:
  for l in f:
   r=json.loads(l);s=r['source']
   if s in excluded:removed[s]+=1;continue
   kept[s]+=1;chars+=len(r['text']);o.write(l)
 summary['splits'][split]={'originalSha256':sha(a),'cleanSha256':sha(b),'kept':dict(kept),'removed':dict(removed),'characters':chars}
(dst/'clean-source.json').write_text(json.dumps(summary,indent=2))
(dst/'lineage.json').write_text(json.dumps({'originalLineage':json.loads((src/'lineage.json').read_text()),'wholeSourceRejection':summary},indent=2))
print(json.dumps(summary,indent=2))
