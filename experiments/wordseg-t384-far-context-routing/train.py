import json,struct
from fit import fit
assert json.load(open('prepare-aggregate.json'))['gate']
for k in range(3):
 arms={mode:[json.loads(x)for x in open(f'{mode}-f{k}-train-private.jsonl')]for mode in ['local','wider']}
 assert [{k:v for k,v in r.items()if k!='features'}for r in arms['local']]==[{k:v for k,v in r.items()if k!='features'}for r in arms['wider']]
 for mode,r in arms.items():
  q,scale,bias=fit(r);open(f'{mode}-f{k}-gate-private.bin','wb').write(q.tobytes()+struct.pack('<ff',scale,bias));print(mode,k,len(q),scale,bias)
