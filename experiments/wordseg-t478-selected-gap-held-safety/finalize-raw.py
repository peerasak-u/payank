import json,collections
rows=[json.loads(l)for l in open('inventory-private.jsonl')];passed={json.loads(l)['id']for l in open('manual-passed-raw-private.jsonl')};q=set(json.load(open('overlap-quarantine-private.json')));assert q<=passed
out=[r for r in rows if r['id']in passed-q]
roots=collections.Counter(r['root']for r in out);regs=collections.Counter(r['register']for r in out)
pa=len(out)>=112 and len(roots)>=112 and len(regs)==4 and min(regs.values(),default=0)>=27 and max(roots.values(),default=0)==1
receipt={'submitted':len(passed),'overlapVetoed':len(q),'retained':len(out),'roots':len(roots),'registers':dict(regs),'pass':pa}
json.dump(receipt,open('raw-final-aggregate.json','x'),indent=2)
if pa:
 with open('frozen-raw-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({k:r[k]for k in ['id','root','register','text','author']},ensure_ascii=False)+'\n')
print(receipt)
