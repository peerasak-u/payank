"""Post-annotation diagnostic only, old train labels compared to new consensus. No legacy labels fed to clean training."""
import pathlib,json,numpy as np,collections
P=pathlib.Path.cwd();W=P.parent;X=np.memmap(W/'payank-t26-cache/train.u32',dtype='<u4',mode='r').reshape(-1,84);ids,first,n=np.unique(X[:,0],return_index=True,return_counts=True);ranges={int(i):(int(a),int(c))for i,a,c in zip(ids,first,n)};by=collections.defaultdict(collections.Counter)
def cuts(tokens):
 i=0;s=set()
 for t in tokens:i+=len(t.encode('utf-16-le'))//2;s.add(i)
 return s
for r in map(json.loads,(P/'quality-strict-train-private.jsonl').read_text().splitlines()):
 q=by[r['arm']];q['rows']+=1
 if r['rowIndex']not in ranges:q['noCachedThaiPositions']+=1;continue
 a,c=ranges[r['rowIndex']];mask=set(r['shortMaskPositions']);s=cuts(r['tokens'])
 for z in X[a:a+c]:
  p=int(z[1]);old=int(z[2])
  if p in mask:continue
  new=int(p in s);q['positions']+=1;q['disagreements']+=old!=new;q['extraOldCuts']+=old and not new;q['missingOldCuts']+=new and not old
o={'scope':'Post-annotation comparison of targeted active-correction raw old train against own newly reviewed short consensus; not a population estimate across all 33k or human gold. Old weak labels excluded from all clean training.','by_arm':{k:{**v,'disagreementRate':v['disagreements']/max(1,v['positions'])}for k,v in by.items()}}
(P/'legacy-strict-audit-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
