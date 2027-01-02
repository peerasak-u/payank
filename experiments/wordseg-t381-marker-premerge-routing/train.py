import json,struct
from fit import fit
assert json.load(open('prepare-aggregate.json'))['gate']
for k in range(3):
 rows=[json.loads(x)for x in open(f'fold{k}-train-private.jsonl')]
 q,scale,bias=fit(rows)
 open(f'fold{k}-gate-private.bin','wb').write(q.tobytes()+struct.pack('<ff',scale,bias))
 print(k,len(q),scale,bias)
