import json,collections
rows=[json.loads(l)for l in open('inventory-private.jsonl')];raw={r['id']:r for r in rows}
auto=json.load(open('auto-veto-private.json'));all_eligible=set(raw)-set(auto);ds={}
for a in 'ABCD':
 x=[json.loads(l)for l in open(f'qc-in-{a}-private.jsonl')];y=[json.loads(l)for l in open(f'qc-out-{a}-private.jsonl')]
 assert len(x)==len(y)==len({r['id']for r in y}) and {r['id']for r in x}=={r['id']for r in y}
 for r in y:
  assert set(r)=={'id','accept','reason'} and type(r['accept'])is bool and isinstance(r['reason'],str) and r['reason'];assert r['id']not in ds;ds[r['id']]=r
assert set(ds)==all_eligible
out=[r for r in rows if r['id']in ds and ds[r['id']]['accept']]
roots=collections.Counter(r['root']for r in out);regs=collections.Counter(r['register']for r in out)
pa=len(out)>=220 and len(roots)>=75 and len(regs)==12 and min(regs.values(),default=0)>=12 and max(roots.values(),default=0)<=3
receipt={'submitted':len(rows),'autoVetoed':len(auto),'manualVetoed':len(ds)-len(out),'retained':len(out),'roots':len(roots),'registers':dict(regs),'pass':pa}
json.dump(receipt,open('raw-qc-aggregate.json','x'),indent=2)
if pa:
 with open('manual-passed-raw-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({'id':r['id'],'text':r['text']},ensure_ascii=False)+'\n')
print(receipt)
