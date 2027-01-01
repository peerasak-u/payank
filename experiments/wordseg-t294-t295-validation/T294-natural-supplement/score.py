import sys,json,pathlib,numpy as np
# Metric implementation only, never loads official corpus or scores.
sys.path.insert(0,str(pathlib.Path('../official-eval-only').resolve()))
from thaiws import word_counts,boundary_counts,align,f1,bootstrap_weights
P=pathlib.Path('.');name=sys.argv[1];models=['T131','T280','T292']
def load(p):return [json.loads(l) for l in (P/p).read_text().strip('\n').split('\n') if l]
receipt=json.loads((P/f'annotation-{name}-freeze-private.json').read_text());valid={q['id'] for q in receipt['ids'] if q['valid']};strict={q['id'] for q in receipt['ids'] if q['valid'] and q['strict']}
raw=load(f'raw-{name}.jsonl');pred={p['id']:p for p in load(f'pred-{name}-private.jsonl')}
review=[{r['id']:r for r in load(f'review-{name}-{r}-private.jsonl')} for r in ['a','b']]
def score(ids,annot,seed):
    rows=[];pr=[[] for _ in models]
    for r in raw:
        if r['id'] not in ids:continue
        text=r['text'];t=annot[r['id']]['shortTokens'];assert ''.join(t)==text
        rows.append({'id':r['id'],'text':text,'gold':align(text,t)})
        for i,m in enumerate(models):
            out=pred[r['id']][m];assert ''.join(out)==text;pr[i].append({'id':r['id'],'tokens':out})
    if not rows:return None
    W=bootstrap_weights(len(rows),seed,10000);wc=np.array([word_counts(rows,p) for p in pr]);bc=np.array([boundary_counts(rows,p) for p in pr])
    rec={'docs':len(rows),'models':{m:{'wordF1':float(f1(wc[i].sum(0))),'boundaryF1':float(f1(bc[i].sum(0))),'wordCounts':wc[i].sum(0).tolist(),'boundaryCounts':bc[i].sum(0).tolist()} for i,m in enumerate(models)}}
    rec['T292Deltas']={m:{'wordPP':float(f1(wc[2].sum(0))-f1(wc[i].sum(0))),'paired95CI':np.quantile(f1(W@wc[2])-f1(W@wc[i]),[.025,.975]).tolist()} for i,m in enumerate(models[:2])}
    return rec
out={'scope':'Pre-freeze natural supplemental source-specific, no external historical independence beyond provenance and raw overlap checks; both SHORT independent references reported, no official accuracy.', 'register':name,'docsSubmitted':len(raw),'docsValid':len(valid),'strictAgreedDocs':len(strict),'reviewerA':score(valid,review[0],29401),'reviewerB':score(valid,review[1],29402),'strictAgreedSensitivity':score(strict,review[0],29403) if len(strict)>=5 else None}
(P/f'score-{name}-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
