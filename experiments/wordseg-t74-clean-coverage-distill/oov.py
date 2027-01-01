"""Post-freeze strict unseen-word spans for targeted held data; text exclusion only, no fit selection."""
import json,pathlib,os,re,collections
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
rows=[r for r in map(json.loads,(W/'payank-t71-coverage-repair/dataset-final-private.jsonl').read_text().splitlines())if r['partition']=='held']
train=[];tokens=set();norm=lambda x:re.sub(r'\s+','',x)
for p in [R/'quality-t23-refine/train.jsonl',W/'payank-t73-clean-coverage-growth/clean-train-private.jsonl']:
 for l in p.open():
  r=json.loads(l);train.append(norm(r['text']));tokens.update(r['tokens'])
out=[]
for r in rows:
 i=0
 for t in r['tokens']:
  n=len(t.encode('utf-16-le'))//2
  if len(t)>=4 and re.search('[ก-ฮ]',t)and t not in tokens and not any(norm(t)in s for s in train):out.append({'textSha256':r['textSha256'],'start':i,'end':i+n,'category':r['source'],'long':len(t)>=13})
  i+=n
(P/'oov-held-private.jsonl').write_text(''.join(json.dumps(r)+'\n'for r in out));o={'scope':'Strict unseen spans >=4 Thai-containing chars on T71 held only, absent as token and normalized substring from both original 33k and current clean training. Descriptive diagnostic, no fit selection.','spans':len(out),'longSpans':sum(r['long']for r in out),'byCategory':dict(collections.Counter(r['category']for r in out))};(P/'oov-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
