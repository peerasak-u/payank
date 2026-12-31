"""Candidate diagnostic, identical T26 source split/sample and geometry-stratum balancing as T33."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[k]='1'
import json,sys,collections,hashlib,time
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score,accuracy_score
from sklearn.neural_network import MLPClassifier
from grammar import Grammar,load_grammar
P=Path(sys.argv[1]);spans=[json.loads(l)for l in open(P/'abstract-spans-private.jsonl')];assert all(i==a[0]for i,a in enumerate(spans))
X=np.asarray([a[1]for a in spans],float);Q=[a[2]for a in spans]
# Candidate shape/Markov scores are derived exclusively from isolated span spelling.
A={g:[]for g in ('train','fit','held')}
for l in open(P/'examples-private.jsonl'):
 g,i,y,k,f=json.loads(l);A[g].append((i,y,k,f))
def arr(rows):
 y=np.asarray([v[1]for v in rows]);ids=np.asarray([v[2]for v in rows]);x=X[ids];f=np.asarray([v[3]for v in rows])
 c=collections.Counter((int(z[0]),int(z[1]),int(k))for z,k in zip(x,y))
 w=np.asarray([min(c[int(z[0]),int(z[1]),0],c[int(z[0]),int(z[1]),1])/c[int(z[0]),int(z[1]),int(k)]for z,k in zip(x,y)],float)
 return ids,x,y,f,w
A={g:arr(v)for g,v in A.items()}
# Fixed source-origin auxiliary Markov grammar, fit only filtered isolated origin examples.
G=load_grammar('origin-boundary-grammar.json')
def origin_feat(z):
 # Equal-stream normalized log scores and normalized class comparison; no exact symbols.
 av=z.mean(2);p=np.exp(av-av.max(1,keepdims=True));p/=p.sum(1,keepdims=True)
 return np.concatenate([z.reshape(len(z),-1),p,av.max(1,keepdims=True)],1)
print('origin scoring start',len(spans),flush=True)
O0=origin_feat(G.scores(Q,0));print('origin unigram scored',flush=True)
O2=origin_feat(G.scores(Q,2));print('origin trigram scored',flush=True)
# Direct wordness grammar: aggregate repeated identical sequences in TRAIN ONLY under the same stratum weights.
ids,x,y,f,w=A['train'];m=collections.defaultdict(float)
for i,l,wt in zip(ids,y,w):
 if wt>0:m[int(i),str(int(l))]+=wt
cand=list(m);B=Grammar([Q[i]for i,k in cand],[k for i,k in cand],[m[k]for k in cand]);binary_meta=B.save('binary-wordness-grammar.json');print('binary weights',binary_meta,flush=True)
# Score frozen model separately; held never used to construct class counts.
B0=B.scores(Q,0);print('binary unigram scored',flush=True)
B2=B.scores(Q,2);print('binary trigram scored',flush=True)
# Direct mean normalized log likelihood ratio under uniform prior.
direct0=(B0[:,1,:]-B0[:,0,:]).mean(1)
direct2=(B2[:,1,:]-B2[:,0,:]).mean(1)
def features(a,mode):
 ids,x,*_=a
 return {'geometry':x[:,:2],'raw_shape':x,'geometry_plus_origin2':np.concatenate([x[:,:2],O2[ids]],1),'raw_shape_plus_origin0':np.concatenate([x,O0[ids]],1),'raw_shape_plus_origin2':np.concatenate([x,O2[ids]],1)}[mode]
models={}
for mode in ['geometry','raw_shape','geometry_plus_origin2','raw_shape_plus_origin0','raw_shape_plus_origin2']:
 Z=features(A['train'],mode);mu=np.average(Z,axis=0,weights=w);sd=np.sqrt(np.average((Z-mu)**2,axis=0,weights=w)).clip(.1);Z=(Z-mu)/sd
 for kind in ['logistic','mlp24']:
  if kind=='mlp24'and mode=='geometry':continue
  if kind=='logistic':clf=LogisticRegression(max_iter=100,C=.5,random_state=3333)
  else:clf=MLPClassifier(hidden_layer_sizes=(24,),activation='tanh',solver='adam',max_iter=12,batch_size=1024,learning_rate_init=.003,alpha=.01,random_state=3333)
  clf.fit(Z,y,sample_weight=w)
  serial={'scalerMean':mu.tolist(),'scalerStd':sd.tolist(),'mode':mode,'kind':kind}
  if kind=='logistic':serial.update(weights=clf.coef_[0].tolist(),bias=float(clf.intercept_[0]))
  else:serial.update(weights=[v.tolist()for v in clf.coefs_],biases=[v.tolist()for v in clf.intercepts_])
  models[mode+'_'+kind]={'predict':lambda a,c=clf,mm=mode,m=mu,s=sd:c.predict_proba((features(a,mm)-m)/s)[:,1],'serial':serial,'thresholdRange':np.linspace(.2,.8,61)}
  print('trained',mode,kind,flush=True)
for name,z in [('binary_markov_unigram',direct0),('binary_markov_order2',direct2)]:
 models[name]={'predict':lambda a,v=z:v[a[0]],'serial':{'mode':name,'kind':'direct log likelihood ratio'},'thresholdRange':np.linspace(np.quantile(z[A['fit'][0]],.05),np.quantile(z[A['fit'][0]],.95),91)}
def metric(a,p,t):
 _,_,y,f,w=a
 return {'n':len(y),'positives':int(y.sum()),'focal':int(f.sum()),'balancedAUC':roc_auc_score(y,p,sample_weight=w),'balancedAccuracy':accuracy_score(y,p>=t,sample_weight=w),'unweightedAUC':roc_auc_score(y,p),'focalRecall':float((p[f>0]>=t).mean())if f.sum()else None}
out={}
for name,m in models.items():
 z=m['predict'](A['fit']);t=max(m['thresholdRange'],key=lambda v:accuracy_score(A['fit'][2],z>=v,sample_weight=A['fit'][4]));out[name]={'threshold':float(t),'fit':metric(A['fit'],z,t)}
winner=max(out,key=lambda k:out[k]['fit']['balancedAUC'])
shape=max((k for k in out if k.startswith('raw_shape_')and'plus_'not in k),key=lambda k:out[k]['fit']['balancedAUC'])
origin=max((k for k in out if 'plus_origin'in k),key=lambda k:out[k]['fit']['balancedAUC'])
# Freeze selection before calling held predictions.
frozen={'fitWinner':winner,'fitBestShape':shape,'fitBestOrigin':origin,'models':{k:m['serial']|{'threshold':out[k]['threshold']}for k,m in models.items()},'originGrammarSHA256':hashlib.sha256(Path('origin-boundary-grammar.json').read_bytes()).hexdigest(),'binaryGrammarSHA256':binary_meta['sha256']}
blob=json.dumps(frozen,separators=(',',':')).encode();Path('candidate-models-frozen.json').write_bytes(blob)
for name,m in models.items():out[name]['held']=metric(A['held'],m['predict'](A['held']),out[name]['threshold'])
r={'fitWinner':winner,'fitBestShape':shape,'fitBestOrigin':origin,'arms':out,'binaryWordnessGrammar':binary_meta,'candidateModelBytes':len(blob),'candidateModelSHA256':hashlib.sha256(blob).hexdigest(),'scope':'Same T33 reviewed hard T26 candidate sample; balanced in exact geometry strata. No context, no exact word identity feature. Direct class grammar counts trained on train candidate labels only; source-origin grammar refit excludes held signatures/independent exact words. No official benchmark. Candidate AUC not tokenizer F1.'}
Path('candidate-aggregate.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
