import json,struct
from fit import fit
for k in range(3):
 for arm,w in [('sep',1024),('attach',1024),('control',2048)]:
  rows=[json.loads(x)for x in open(f'{arm}-f{k}-train-private.jsonl')]
  if arm=='attach':assert min(sum(r['y']==a for r in rows)for a in [0,1])>=20
  q,s,b=fit(rows,w);open(f'{arm}-f{k}-gate-private.bin','wb').write(q.tobytes()+struct.pack('<ff',s,b))
  print(arm,k,len(q),s,b)
