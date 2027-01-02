import json,collections
rows=[json.loads(l)for l in open('candidate-provenance-private.jsonl')]
passed={json.loads(l)['id'] for l in open('manual-passed-raw-private.jsonl')};q=set(json.load(open('overlap-quarantine-private.json')))
assert q<=passed
out=[r for r in rows if r['id']in passed-q]
roots=collections.Counter(r['root']for r in out);cats=collections.Counter(r['category']for r in out)
pass_=len(out)>=150 and len(roots)>=50 and len(cats)>=4 and max(cats.values(),default=0)/max(1,len(out))<=.4 and max(roots.values(),default=0)<=3
receipt={'submitted':len(passed),'nearVetoed':len(q),'retained':len(out),'roots':len(roots),'categories':dict(cats),'rootCap':max(roots.values(),default=0),'pass':pass_}
json.dump(receipt,open('vet-aggregate.json','x'),indent=2)
if pass_:
 with open('frozen-raw-private.jsonl','x')as f:
  for r in out:f.write(json.dumps({'id':r['id'],'text':r['text'],'root':r['root'],'category':r['category']},ensure_ascii=False)+'\n')
print(receipt)
