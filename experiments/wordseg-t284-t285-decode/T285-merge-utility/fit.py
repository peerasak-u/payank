import json, numpy as np
from sklearn.tree import DecisionTreeRegressor
for k in range(3):
    data=[json.loads(s) for s in open(f'outer{k}-features-private.jsonl')]
    X=np.asarray([r[0] for r in data]);y=np.asarray([r[1] for r in data])
    assert X.shape[1]==22 and np.isfinite(X).all() and np.isfinite(y).all()
    est=DecisionTreeRegressor(max_depth=4,min_samples_leaf=150,random_state=28501).fit(X,y)
    t=est.tree_;o=dict(left=t.children_left.tolist(),right=t.children_right.tolist(),feature=t.feature.tolist(),threshold=t.threshold.tolist(),value=t.value[:,0,0].tolist())
    open(f'outer{k}-tree.json','w').write(json.dumps(o,separators=(',',':'))+'\n')
    print(k,t.node_count,len(data),np.mean(y),np.mean(est.predict(X)>0))
