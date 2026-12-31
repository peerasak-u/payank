import json,sys,collections,hashlib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score,accuracy_score
from sklearn.neural_network import MLPClassifier
names=json.load(open('feature-names.json'));model=json.load(open('orthographic-class-model.json'))
m=np.array(model['scaleMean']);sd=np.array(model['scaleStd']);co=np.array(model['coef']);bias=np.array(model['bias']);classes=model['classes']
def classfeat(x):
 z=((x-m)/sd)@co.T+bias;z-=z.max(1,keepdims=True);p=np.exp(z);p/=p.sum(1,keepdims=True)
 ent=-(p*np.log(np.maximum(p,1e-12))).sum(1,keepdims=True)
 ds=[]
 for k in classes:
  g=model['shapeDensity'][k];mu=np.array(g['mean']);s=np.array(g['std'])
  # mean normalized squared residual and log scale; diagonal approximation, not actual likelihood
  ds.append(np.clip((-(.5*((x-mu)/s)**2+np.log(s))).mean(1),-50,10))
 ds=np.array(ds).T
 return np.concatenate([p,ent,p.max(1,keepdims=True),ds,ds.max(1,keepdims=True)],1)
A={g:[] for g in ('train','fit','held')}
for l in open(sys.argv[1]):
 g,i,y,x,f=json.loads(l);A[g].append((i,y,x,f))
def arr(rows):
 y=np.asarray([v[1] for v in rows]);X=np.asarray([v[2] for v in rows],dtype=float);f=np.asarray([v[3] for v in rows])
 c=collections.Counter((int(z[0]),int(z[1]),int(k)) for z,k in zip(X,y))
 # Equal positive/negative mass within every geometry stratum.
 w=np.asarray([min(c[int(z[0]),int(z[1]),0],c[int(z[0]),int(z[1]),1])/c[int(z[0]),int(z[1]),int(k)] for z,k in zip(X,y)],dtype=float)
 cfx=classfeat(X)
 return X,cfx,y,f,w
A={g:arr(v) for g,v in A.items()}
def features(a,mode):
 x,p,*_=a
 return {'geometry':x[:,:2],'raw_shape':x,'geometry_plus_type':np.concatenate([x[:,:2],p],1),'raw_shape_plus_type':np.concatenate([x,p],1)}[mode]
# All arms fixed before fit: geometry, raw spelling, posterior/density only, hybrid.
X0,_,y,_,w=A['train'];models={}
for mode in ['geometry','raw_shape','geometry_plus_type','raw_shape_plus_type']:
 X=features(A['train'],mode)
 mu=np.average(X,axis=0,weights=w);std=np.sqrt(np.average((X-mu)**2,axis=0,weights=w)).clip(.1)
 Z=(X-mu)/std
 for kind in ['logistic','mlp24']:
  if kind=='mlp24' and mode=='geometry':continue
  if kind=='logistic':clf=LogisticRegression(max_iter=100,C=.5,random_state=3333)
  else:clf=MLPClassifier(hidden_layer_sizes=(24,),activation='tanh',solver='adam',max_iter=12,batch_size=1024,learning_rate_init=.003,alpha=.01,random_state=3333)
  clf.fit(Z,y,sample_weight=w)
  serial={'scalerMean':mu.tolist(),'scalerStd':std.tolist(),'mode':mode,'kind':kind}
  if kind=='logistic':serial.update(weights=clf.coef_[0].tolist(),bias=float(clf.intercept_[0]))
  else:serial.update(weights=[v.tolist() for v in clf.coefs_],biases=[v.tolist() for v in clf.intercepts_])
  models[mode+'_'+kind]={'predict':lambda a,c=clf,mm=mode,m=mu,s=std:c.predict_proba((features(a,mm)-m)/s)[:,1],'mode':mode,'kind':kind,'serial':serial}
def measure(a,p,t):
 x,_,y,f,w=a
 return {'n':len(y),'positives':int(y.sum()),'focal':int(f.sum()),'balancedAUC':roc_auc_score(y,p,sample_weight=w),'balancedAccuracy':accuracy_score(y,p>=t,sample_weight=w),'unweightedAUC':roc_auc_score(y,p),'focalRecall':float((p[f>0]>=t).mean()) if f.sum() else None}
out={}
for name,m in models.items():
 p=m['predict'](A['fit']);t=max(np.linspace(.2,.8,61),key=lambda v:accuracy_score(A['fit'][2],p>=v,sample_weight=A['fit'][4]))
 out[name]={'threshold':float(t),'fit':measure(A['fit'],p,t)}
winner=max(out,key=lambda k:out[k]['fit']['balancedAUC'])
rawbest=max((n for n in out if n.startswith('raw_shape_') and 'plus_type' not in n),key=lambda k:out[k]['fit']['balancedAUC'])
typebest=max((n for n in out if 'plus_type' in n),key=lambda k:out[k]['fit']['balancedAUC'])
for name,m in models.items():out[name]['held']=measure(A['held'],m['predict'](A['held']),out[name]['threshold'])
r={'fitWinner':winner,'fitBestRawShape':rawbest,'fitBestWithType':typebest,'arms':out,'classModelSha256':hashlib.sha256(open('orthographic-class-model.json','rb').read()).hexdigest(),'scope':'Word-candidate ranking, not tokenizer/Word F1. Isolated spelling only, balanced within exact character-length and Payank syllable-count strata. Positive actual gold token vs negatives concatenated 2–4 gold tokens, reviewed training and T26 family-held fit/held. Type posterior and density learned offline on independently curated isolated types, excluded reserved signatures and independent exact words. No official benchmark.'}
frozen={'raw':models[rawbest]['serial'],'type':models[typebest]['serial'],'fitBestRaw':rawbest,'fitBestType':typebest,'classModelSha256':r['classModelSha256'],'scope':'Frozen shape candidate scorer for diagnostic decoder, no lexical IDs'}
blob=json.dumps(frozen,separators=(',',':')).encode();open('candidate-models-frozen.json','wb').write(blob);r['candidateModelBytes']=len(blob);r['candidateModelSha256']=hashlib.sha256(blob).hexdigest()
open('candidate-aggregate.json','w').write(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
