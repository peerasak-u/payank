import sys, pathlib, hashlib, json
sys.path.insert(0,str(pathlib.Path('../../official-eval-only').resolve()))
from thaiws import load_set, read_jsonl, word_counts, boundary_counts, f1
from statistics import mean
sets={'tud':363,'pud':1000,'ws160':160,'vistec':10000,'bestdd':13072,'orchidndd':1747,'khm':13731}
root=pathlib.Path('../../official-eval-only')
checks=json.loads((root/'checksums.json').read_text())
manifest=pathlib.Path('../model-manifest.json')
digest=hashlib.sha256(manifest.read_bytes()).hexdigest()
assert digest=='5678b1bb7a100e9856fef014e741c3c377f414e69293bbf9d66741ae7532702e'
r={'model':'T465 full eligible FIT + accepted T456 U16 seed6101','modelManifestSha256':digest,'modelPackageSource':'private frozen artifact (single requested diagnostic)','benchmarkRevision':'08fb0d91d870da6ed3acb7bf2a5f676e88697ea0','scope':'official-seven-set-eval-only','unit':'fixed short, no tuning','sets':{}}
for s,n in sets.items():
 assert hashlib.sha256((root/'data'/f'{s}.jsonl').read_bytes()).hexdigest()==checks[f'{s}.jsonl']
 rows=load_set(s); pred=read_jsonl(pathlib.Path(f'{s}.pred-private.jsonl'))
 assert len(rows)==len(pred)==n and all(a['id']==b['id'] and ''.join(b['tokens'])==a['text'] for a,b in zip(rows,pred))
 wc=word_counts(rows,pred).sum(0);bc=boundary_counts(rows,pred).sum(0)
 r['sets'][s]={'rows':n,'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'wordCounts':wc.tolist(),'boundaryCounts':bc.tolist()}
 print(s,r['sets'][s],flush=True)
r['wordF1']=mean(v['wordF1'] for v in r['sets'].values());r['boundaryF1']=mean(v['boundaryF1'] for v in r['sets'].values())
with open('evaluation-receipt.json','x') as f:json.dump(r,f,indent=2);f.write('\n')
print('Macro average:',r['wordF1'],r['boundaryF1'])
