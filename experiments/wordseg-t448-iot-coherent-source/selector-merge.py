import json,collections,hashlib
rows=[json.loads(l)for l in open('candidate-provenance-private.jsonl')];byid={r['id']:r for r in rows}
assert len(byid)==len(rows)==420
ds={};shard={};parts=[]
for i in range(4):
 a=[json.loads(l)for l in open(f'select-in-{i}-private.jsonl')];b=[json.loads(l)for l in open(f'select-out-{i}-private.jsonl')]
 bm={r['id']:r for r in b};assert len(bm)==len(a)==len(b) and set(bm)=={r['id']for r in a}
 acc=collections.Counter();part=[]
 for r in a:
  d=bm[r['id']];assert set(d)=={'id','accept','reason'} and type(d['accept'])is bool and isinstance(d['reason'],str) and d['reason']; assert r['id']not in ds
  ds[r['id']]=d;shard[r['id']]=i
  if d['accept']:
   assert acc[r['root']]<3;acc[r['root']]+=1;part.append(r)
  elif acc[r['root']]>=3:assert d['reason']=='cap_after3',d
 parts.append(part)
assert set(ds)==set(byid)
out=[r for r in rows if ds[r['id']]['accept']]
roots=collections.Counter(r['root']for r in out);cats=collections.Counter(r['category']for r in out)
pa=len(out)>=150 and len(roots)>=50 and len(cats)>=4 and max(cats.values(),default=0)/max(1,len(out))<=.4 and max(roots.values(),default=0)<=3
receipt={'candidates':len(rows),'selected':len(out),'roots':len(roots),'categoryCounts':dict(cats),'pass':pa}
json.dump(receipt,open('selector-aggregate.json','x'),indent=2)
if pa:
 for i,part in enumerate(parts):
  # Assign to reviewer (i+1)%4; input contains only previously selected rows and source metadata.
  with open(f'qc-in-{i}-private.jsonl','x')as f:
   for r in part:f.write(json.dumps({k:r[k] for k in ['id','text','title','category','root','paragraphIndex']},ensure_ascii=False)+'\n')
 with open('selector-passed-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({'id':r['id'],'text':r['text']},ensure_ascii=False)+'\n')
print(receipt)
