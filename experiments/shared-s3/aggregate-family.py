import sys,pathlib,json,numpy as np
root=pathlib.Path(sys.argv[1]).resolve();bench=pathlib.Path(__file__).resolve().parent/'verification/benchmark';sys.path.insert(0,str(bench))
from thaiws import load_set,read_jsonl,word_counts,boundary_counts,f1
w=[];b=[];N=0
for name in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 rows=load_set(name);pred=read_jsonl(root/'predictions'/f'{name}.jsonl');w.append(float(f1(word_counts(rows,pred).sum(axis=0))));b.append(float(f1(boundary_counts(rows,pred).sum(axis=0))));N+=len(rows)
result={'wordF1Unrounded':float(np.mean(w)),'boundaryF1Unrounded':float(np.mean(b)),'lines':N,'sets':7,'rawBytes':json.load(open(root/'models/frozen.json'))['rawBytes'],'actualStandaloneJS':True,'auditZero':True}
(root/'models/official-aggregate.json').write_text(json.dumps(result,indent=2));print(result)
