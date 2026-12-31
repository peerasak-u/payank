import json,sys,collections,hashlib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score,accuracy_score
from sklearn.neural_network import MLPClassifier
data={g:[] for g in ('train','fit','held')}
for line in open(sys.argv[1]):
 g,ri,y,x,f=json.loads(line);data[g].append((ri,y,x,f))
def arrays(rows):
 r=np.asarray([v[0] for v in rows]); y=np.asarray([v[1] for v in rows]); X=np.asarray([v[2] for v in rows],dtype=np.float32); f=np.asarray([v[3] for v in rows])
 c=collections.Counter((int(z[0]),int(z[1]),int(k)) for z,k in zip(X,y))
 # Restrict to a common length and syllable-count stratum, weight both labels equally.
 w=np.asarray([min(c[int(z[0]),int(z[1]),0],c[int(z[0]),int(z[1]),1])/c[int(z[0]),int(z[1]),int(k)] for z,k in zip(X,y)],dtype=np.float32)
 return r,y,X,f,w
A={g:arrays(data[g]) for g in data}
_,y,X,_,w=A['train'];mu=np.average(X,axis=0,weights=w);sd=np.sqrt(np.average((X-mu)**2,axis=0,weights=w)).clip(.1)
n=X.shape[1];models={}
for name,cols in [('geometry',np.arange(2)),('orthography',np.arange(37)),('orthography_context',np.arange(n))]:
 clf=LogisticRegression(max_iter=100,random_state=2828)
 clf.fit(((X-mu)/sd)[:,cols],y,sample_weight=w)
 models[name]={'predict':lambda z,c=clf,d=cols:c.predict_proba(((z-mu)/sd)[:,d])[:,1],'serial':{'kind':'logistic','cols':cols.tolist(),'coef':clf.coef_[0].tolist(),'bias':float(clf.intercept_[0])}}
# Same features, small nonlinear wordness scorer, no feature identity / dictionary.
for name,cols in [('mlp_shape',np.arange(37)),('mlp_context',np.arange(n))]:
 clf=MLPClassifier(hidden_layer_sizes=(24,),activation='tanh',random_state=2828,solver='adam',alpha=.01,max_iter=12,batch_size=1024,learning_rate_init=.003)
 clf.fit(((X-mu)/sd)[:,cols],y,sample_weight=w)
 models[name]={'predict':lambda z,c=clf,d=cols:c.predict_proba(((z-mu)/sd)[:,d])[:,1],'serial':{'kind':'mlp','cols':cols.tolist(),'weights':[v.tolist() for v in clf.coefs_],'biases':[v.tolist() for v in clf.intercepts_]}}

def score(pred,A,th):
 r,y,X,f,w=A
 return dict(n=len(y),positives=int(y.sum()),focal=int(f.sum()),balanced_auc=roc_auc_score(y,pred,sample_weight=w),balanced_accuracy=accuracy_score(y,pred>=th,sample_weight=w),raw_auc=roc_auc_score(y,pred),focal_recall=float((pred[f>0]>=th).mean()) if f.sum() else None)
results={}
for name,m in models.items():
 fit=m['predict'](A['fit'][2]);th=max(np.linspace(.2,.8,61),key=lambda t:accuracy_score(A['fit'][1],fit>=t,sample_weight=A['fit'][4]))
 results[name]={'threshold':float(th),'fit':score(fit,A['fit'],th)}
winner=max(results,key=lambda n:results[n]['fit']['balanced_auc'])
serial={'winner':winner,'mean':mu.tolist(),'std':sd.tolist(),'model':models[winner]['serial'],'threshold':results[winner]['threshold'],'scope':'wordness candidate pilot, not standalone segmenter'}
raw=json.dumps(serial,separators=(',',':')).encode();open('frozen-shape-model.json','wb').write(raw)
for name,m in models.items():results[name]['held']=score(m['predict'](A['held'][2]),A['held'],results[name]['threshold'])
out={'winner':winner,'modelBytes':len(raw),'modelSha256':hashlib.sha256(raw).hexdigest(),'results':results,'caveat':'Length/number-of-syllables stratified weighting, no exact surface identity, held is T26 family split reused for diagnostics and does not imply all held candidates unseen; focal positives were family-reserved. Candidate recognition, not tokenization score.'}
open('result-aggregate.json','w').write(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
