"""Create physically separate private dev and sentinel files after blind gate; never train."""
import json,pathlib,hashlib,re,unicodedata
P=pathlib.Path.cwd();W=P.parent
global_text=set()
for d in ['payank-t143-natural-reserve','payank-t144-fresh-reserve']:
 q=W/d;rows=[json.loads(l)for l in open(q/'dataset-final-private.jsonl')if l.strip()];part=[json.loads(l)for l in open(q/'diagnostic-partial-private.jsonl')if l.strip()]
 assert all(r['partition']in ['fit','held'] and r.get('family') and r.get('id') and ''.join(r['tokens'])==r['text'] for r in rows+part)
 assert len({r['id']for r in rows+part})==len(rows+part)
 assert set(r['family']for r in rows+part if r['partition']=='fit').isdisjoint(r['family']for r in rows+part if r['partition']=='held')
 for r in rows+part:
  n=re.sub(r'\s+','',unicodedata.normalize('NFC',r['text']));assert n not in global_text;global_text.add(n)
 out={}
 for split,name in [('fit','dev'),('held','sentinel')]:
  for rs,key in [(rows,'strict'),(part,'partial')]:
   a=[r for r in rs if r['partition']==split];f=q/f'{name}-{key}-private.jsonl';f.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in a));out[f'{name}-{key}']={'rows':len(a),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
 (q/'reserve-freeze-aggregate.json').write_text(json.dumps({'scope':'Validation-only; strict triple consensus and separate partial stable-boundary diagnostic; dev/sentinel frozen, all rows excluded from training.','files':out},indent=2)+'\n')
 print(d,out)
