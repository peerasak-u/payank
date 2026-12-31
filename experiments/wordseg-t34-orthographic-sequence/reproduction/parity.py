"""Independent JS/Python count-table scoring parity, private abstract spans kept local."""
import json,sys,subprocess,pathlib,numpy as np
from grammar import load_grammar
Q=[json.loads(l)[2]for l in open(pathlib.Path(sys.argv[1])/'abstract-spans-private.jsonl')]
# Deterministic evenly spaced 256 abstract candidate spans; no raw text or model selection.
ids=np.linspace(0,len(Q)-1,256,dtype=int);seq=[Q[i]for i in ids]
models=['origin-sourceheld-grammar.json','origin-boundary-grammar.json','binary-wordness-grammar.json']
out={}
for p in models:
 g=load_grammar(p);r=subprocess.run(['node','parity.mjs',p],input=json.dumps(seq),text=True,capture_output=True,check=True)
 z=np.asarray(json.loads(r.stdout),float);ref=np.asarray([g.scores(seq,o)for o in [0,1,2]])
 delta=np.max(np.abs(z-ref));assert delta<1e-10,(p,delta)
 out[p]={'spans':len(seq),'orders':3,'classes':len(g.classes),'streams':4,'scalarScoresCompared':int(z.size),'maxAbsoluteDifference':float(delta),'allWithinTolerance1e-10':True}
open('parity-aggregate.json','w').write(json.dumps(out,indent=2));print(json.dumps(out))
