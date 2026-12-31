import json,numpy as np,warnings
from sklearn.tree import DecisionTreeClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.linear_model import LogisticRegression
warnings.filterwarnings('ignore')
base=[json.loads(l) for l in open('../abbr-train.jsonl')];rows=json.load(open('features-private.json'));dev=[json.loads(l) for l in open('../abbr-dev.jsonl')]
adds=[c for r in rows if r['split']=='train' for c in r['cs'] if c['admitted']]
X=np.asarray([x['x'] for x in base+adds]);y=np.asarray([x['y'] for x in base+adds]);w=np.asarray([1.]*len(base)+[3.]*len(adds));D=np.asarray([c['x'] for r in dev for c in r['cs']]);C=np.asarray([c['x'] for r in rows for c in r['cs']])
print('base',len(base),'contrast candidates',len(adds),'positive',sum(c['y'] for c in adds),flush=True)
out={}
for name,m in [('tree6',DecisionTreeClassifier(max_depth=6,min_samples_leaf=30,random_state=24)),('linear',LogisticRegression(max_iter=100,C=.5)),('mlp16',MLPClassifier(hidden_layer_sizes=(16,),max_iter=30,batch_size=128,random_state=24,alpha=.01))]:
 m.fit(X,y,sample_weight=w);out[name]={'dev':m.predict_proba(D)[:,1].tolist(),'contrast':m.predict_proba(C)[:,1].tolist()}
 if name=='tree6':
  t=m.tree_;model={'kind':'tree','nodes':[{'feature':int(t.feature[i]),'threshold':float(t.threshold[i]),'left':int(t.children_left[i]),'right':int(t.children_right[i]),'prob':float(t.value[i,0,1]/t.value[i,0].sum())} for i in range(t.node_count)]}
 elif name=='linear':model={'kind':'mlp','weights':[m.coef_.T.tolist()],'biases':[m.intercept_.tolist()]}
 else:model={'kind':'mlp','weights':[w.tolist() for w in m.coefs_],'biases':[b.tolist() for b in m.intercepts_]}
 json.dump(model,open(name+'.json','w'),separators=(',',':'));print(name,flush=True)
json.dump(out,open('predictions.json','w'),separators=(',',':'))
