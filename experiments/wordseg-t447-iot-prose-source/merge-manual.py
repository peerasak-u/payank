import json,collections,hashlib,pathlib
P=pathlib.Path('.');rows=[json.loads(l)for l in open('candidate-provenance-private.jsonl')]
byid={r['id']:r for r in rows};assert len(byid)==len(rows)==227
decisions={};counts=collections.Counter()
for i in range(4):
 a=[json.loads(l)for l in open(f'manual-in-{i}-private.jsonl')]
 b=[json.loads(l)for l in open(f'manual-out-{i}-private.jsonl')]
 assert len(a)==len(b) and set(x['id']for x in a)==set(x['id']for x in b) and len(set(x['id']for x in b))==len(b)
 for r in b:
  assert set(r)=={'id','accept','reason'} and type(r['accept'])is bool and isinstance(r['reason'],str) and len(r['reason'])>0
  assert r['id']not in decisions;decisions[r['id']]=r
  counts['accepted' if r['accept'] else 'vetoed']+=1
assert set(decisions)==set(byid)
out=[r for r in rows if decisions[r['id']]['accept']]
roots=collections.Counter(r['root']for r in out);cats=collections.Counter(r['category']for r in out)
pass_=len(out)>=150 and len(roots)>=50 and len(cats)>=4 and max(cats.values(),default=0)/max(1,len(out))<=.4 and max(roots.values(),default=0)<=3
receipt={'candidates':len(rows),'accepted':len(out),'vetoed':len(rows)-len(out),'roots':len(roots),'categories':dict(cats),'pass':pass_}
json.dump(receipt,open('manual-aggregate.json','x'),indent=2)
if pass_:
 with open('manual-passed-raw-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({'id':r['id'],'text':r['text']},ensure_ascii=False)+'\n')
print(receipt)
