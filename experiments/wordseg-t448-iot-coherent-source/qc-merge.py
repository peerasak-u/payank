import json,collections,hashlib
rows=[json.loads(l)for l in open('candidate-provenance-private.jsonl')];byid={r['id']:r for r in rows}
before={json.loads(l)['id']for l in open('selector-passed-private.jsonl')}
ds={}
for i in range(4):
 a=[json.loads(l)for l in open(f'qc-in-{i}-private.jsonl')];b=[json.loads(l)for l in open(f'qc-out-{i}-private.jsonl')]
 bm={d['id']:d for d in b};assert len(a)==len(b)==len(bm) and set(bm)=={r['id']for r in a}
 for r in b:
  assert set(r)=={'id','accept','reason'} and type(r['accept'])is bool and isinstance(r['reason'],str) and r['reason'];assert r['id']not in ds;ds[r['id']]=r
assert before==set(ds)
out=[r for r in rows if r['id']in before and ds[r['id']]['accept']]
roots=collections.Counter(r['root']for r in out);cats=collections.Counter(r['category']for r in out)
pa=len(out)>=150 and len(roots)>=50 and len(cats)>=4 and max(cats.values(),default=0)/max(1,len(out))<=.4 and max(roots.values(),default=0)<=3
receipt={'selected':len(before),'secondAccepted':len(out),'vetoed':len(before)-len(out),'roots':len(roots),'categoryCounts':dict(cats),'pass':pa}
json.dump(receipt,open('qc-aggregate.json','x'),indent=2)
if pa:
 with open('manual-passed-raw-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({'id':r['id'],'text':r['text']},ensure_ascii=False)+'\n')
print(receipt)
