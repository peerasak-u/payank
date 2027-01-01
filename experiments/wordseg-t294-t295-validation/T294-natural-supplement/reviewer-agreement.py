import sys,pathlib,json,numpy as np
sys.path.insert(0,str(pathlib.Path('../official-eval-only').resolve()))
from thaiws import align,word_counts,boundary_counts,f1
def load(f):return [json.loads(l) for l in pathlib.Path(f).read_text().strip('\n').split('\n') if l]
name=sys.argv[1];raw=load(f'raw-{name}.jsonl');a={r['id']:r for r in load(f'review-{name}-a-private.jsonl')};b={r['id']:r for r in load(f'review-{name}-b-private.jsonl')};receipt=json.loads(pathlib.Path(f'annotation-{name}-freeze-private.json').read_text());valid={r['id'] for r in receipt['ids'] if r['valid']}
out={'register':name,'docs':len(valid)}
for key in ('shortTokens','longTokens'):
 g=[];p=[]
 for r in raw:
  if r['id'] not in valid:continue
  at=a[r['id']][key];bt=b[r['id']][key];assert ''.join(at)==''.join(bt)==r['text'];g.append({'id':r['id'],'text':r['text'],'gold':align(r['text'],at)});p.append({'id':r['id'],'tokens':bt})
 wc=word_counts(g,p).sum(0);bc=boundary_counts(g,p).sum(0)
 out[key]={'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'wordCounts':wc.tolist(),'boundaryCounts':bc.tolist()}
pathlib.Path(f'agreement-{name}-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
