import numpy as np,json
p=json.load(open('prereg-routing.json'));a=json.load(open('ridge-sufficient-statistics.json'));out=[]
for j,ss in enumerate(a['stats']):
 f=[]
 for k,s in enumerate(ss):
  X=np.asarray(s['xx'],dtype=np.float64);Y=np.asarray(s['xy'],dtype=np.float64)
  # Fixed L2 penalty, excluding intercept. Quantize to FP32 before outer use.
  reg=np.eye(len(Y))*p['ridge'];reg[0,0]=0
  w=np.linalg.solve(X+reg,Y).astype('<f4')
  assert s['scoredFoldCounts'][k]==0 and np.isfinite(w).all()
  f.append({'outerFold':k,'weights':w.tolist(),'candidates':s['n'],'positiveUtility':s['positive'],'negativeUtility':s['negative'],'meanUtility':s['sum']/s['n'],'calibrationScoredFoldCounts':s['scoredFoldCounts'],'coefficientBytes':w.nbytes})
 out.append(f)
open('router-aggregate.json','w').write(json.dumps({'seeds':a['seeds'],'calibrationRows':a['calibrationRows'],'fit':out},indent=2)+'\n');print([(seed,[(r['outerFold'],r['candidates'],r['meanUtility']) for r in ss]) for seed,ss in zip(a['seeds'],out)])
