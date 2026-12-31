import json, numpy as np, hashlib, warnings
from sklearn.neural_network import MLPClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.exceptions import ConvergenceWarning
warnings.filterwarnings("ignore",category=ConvergenceWarning)
def read(path):
    return [json.loads(l) for l in open(path)]
tr=read("train-profile.jsonl"); de=read("dev-profile.jsonl")
X=np.asarray([v["x"] for v in tr],dtype=np.float32); D=np.asarray([v["x"] for v in de],dtype=np.float32)
y=np.asarray([v["y"] for v in tr]); tag=np.asarray([v["tag"] for v in tr])
out={}
for name,target,model in [
 ("logistic",y,LogisticRegression(C=.5,max_iter=100)),
 ("binary32",y,MLPClassifier(hidden_layer_sizes=(32,),alpha=.002,max_iter=12,batch_size=512,random_state=241,learning_rate_init=.002)),
 ("length32",tag,MLPClassifier(hidden_layer_sizes=(32,),alpha=.002,max_iter=12,batch_size=512,random_state=241,learning_rate_init=.002))]:
    model.fit(X,target)
    prob=model.predict_proba(D)
    cut=prob[:,1] if name!="length32" else prob[:,3:].sum(axis=1)
    z=np.log(np.clip(cut,1e-7,1-1e-7)/np.clip(1-cut,1e-7,1))
    if name=="logistic":
        weights=[model.coef_.T.tolist()]; biases=[model.intercept_.tolist()]
    else:
        weights=[m.tolist() for m in model.coefs_]; biases=[v.tolist() for v in model.intercepts_]
    config={"name":name,"weights":weights,"biases":biases}
    json.dump(config,open(name+".json","w"),separators=(",",":"))
    out[name]=z.tolist()
    print(name, "train", X.shape, "param",sum(np.asarray(w).size for w in weights)+sum(len(v) for v in biases), "classes",model.classes_.tolist(),flush=True)
json.dump(out,open("predictions.json","w"),separators=(",",":"))
