import json,pathlib,numpy as np
P=pathlib.Path.cwd();W=P.parent
def mat(d):return np.memmap(W/d/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
a=mat('payank-t127-isolated-active');b=mat('payank-t114-granularity-ablation');c=mat('payank-t122-active-distill')
# combined arm is v11 + T109 + T116, isolated arm v11 + T116.
common=len(b);new=len(a)-common;name=len(c)-len(a)
base=np.array_equal(a[:common],b) and np.array_equal(c[:common],b)
active=np.array_equal(a[common:],c[common+name:])
assert base and active and new>0 and name>0,(base,active,new,name)
r={'scope':'Verify exact shared trusted feature blocks against frozen T114 v11 and T122 combined v13; only T109 feature positions omitted, no old labels.','v11Positions':common,'T116Positions':new,'excludedT109Positions':name,'isolatedPositions':len(a),'combinedPositions':len(c),'baseAndActiveByteIdentical':True}
(P/'feature-parity-aggregate.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
