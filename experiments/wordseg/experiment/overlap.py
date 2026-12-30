"""Post-freeze exact overlap audit. Does not display benchmark text or change models."""
import sys, pathlib, json, re, unicodedata, collections
root=pathlib.Path(__file__).resolve().parent
assert (root/'models/frozen.json').is_file()
def norm(x):return re.sub(r'\s+','',unicodedata.normalize('NFC',x))
train={norm(json.loads(x)['text']) for x in (root/'train.jsonl').open()}
dev={norm(json.loads(x)['text']) for x in (root/'dev.jsonl').open()}
result={}
for setname in sys.argv[1:]:
 c=collections.Counter()
 for l in (root.parent/'benchmark/data'/(setname+'.jsonl')).open():
  x=norm(json.loads(l)['text']);c['rows']+=1
  if x in train:c['train']+=1
  if x in dev:c['dev']+=1
 result[setname]={k:c[k] for k in ('rows','train','dev')}
print(result)
(root/'models/overlap.json').write_text(json.dumps(result,indent=2))
