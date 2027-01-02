import numpy as np,json
from sklearn.linear_model import LogisticRegression
a=json.load(open('fit-data-aggregate.json'));cfg=json.load(open('prereg.json'));out=[]
for j,s in enumerate(a['seeds']):
 ff=[]
 for k,q in enumerate(a['stats'][j]):
  M=np.fromfile(f'fit-{s}-outer{k}-private.f32',dtype='<f4').reshape(-1,a['dimension']+1)
  y=M[:,0];X=M[:,1:];assert len(y)==q['arcs'] and y.sum()==q['positive'] and q['byScoredFold'][k]==0==q['byFitFold'][k]
  model=LogisticRegression(C=cfg['logisticC'],solver='lbfgs',max_iter=500,tol=1e-6,random_state=s)
  model.fit(X,y);assert model.n_iter_[0]<500
  w=model.coef_[0].astype('<f4');bias=model.intercept_.astype('<f4')[0];p=1/(1+np.exp(-np.clip(X@w+bias,-30,30)))
  ff.append({'outerFold':k,'weights':w.tolist(),'bias':float(bias),'iterations':int(model.n_iter_[0]),'coeffBytes':w.nbytes+bias.nbytes,'nArcs':len(y),'trainPositive':int(y.sum()),'trainBCE':float((np.logaddexp(0,X@w+bias)-y*(X@w+bias)).mean()),'trainBrier':float(((p-y)**2).mean()),'meanProbability':float(p.mean())})
 out.append(ff)
open('arc-model-aggregate.json','w').write(json.dumps({'seeds':a['seeds'],'fit':out},indent=2)+'\n');print([(s,[(m['nArcs'],m['trainBCE']) for m in a])for s,a in zip(a['seeds'],out)])
