"""Descriptive unseen lexical spans, not used for fit selection. Exclude words occurring in any original training text or new training text."""
import json,pathlib,re,collections,hashlib,os
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
rows=list(map(json.loads,(P/'dataset-final-private.jsonl').read_text().splitlines()))
def norm(t):return re.sub(r'\s+','',t)
train=[];words=set()
for l in (R/'quality-t23-refine/train.jsonl').open():
 r=json.loads(l);train.append(norm(r['text']));words.update(r['tokens'])
for r in rows:
 if r['partition']=='train':train.append(norm(r['text']));words.update(r['tokens'])
out=[]
# UTF-16 JS-compatible offsets (Thai generally BMP; mixed emoji possible).
for r in rows:
 if r['partition']=='train':continue
 i=0
 for t in r['tokens']:
  n=len(t.encode('utf-16-le'))//2
  if len(t)>=4 and any('\u0e01'<=c<='\u0e5b'for c in t) and t not in words and not any(norm(t) in s for s in train):out.append({'textSha256':r['textSha256'],'partition':r['partition'],'start':i,'end':i+n,'domain':r['domain'],'source':r['source']})
  i+=n
(P/'oov-spans-private.jsonl').write_text(''.join(json.dumps(r)+'\n'for r in out));m={'scope':'Gold spans >=4 Thai-containing chars whose surface is absent as a token and a normalized substring in original T23 training+new T54 train. Descriptive OOV recall only; not fit selection.','spans':len(out),'byPartition':dict(collections.Counter(x['partition']for x in out))};(P/'oov-aggregate.json').write_text(json.dumps(m,indent=2)+'\n');print(m)
