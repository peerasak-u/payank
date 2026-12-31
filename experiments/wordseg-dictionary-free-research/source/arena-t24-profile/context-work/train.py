import json,numpy as np,warnings
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
warnings.filterwarnings('ignore')
H=131072;S=2426
def read(p):return [json.loads(l) for l in open(p)]
t=read('train.jsonl');d=read('dev.jsonl');y=np.array([v['y'] for v in t]);rw=np.array([v['weight'] for v in t],np.float32);al=np.array([v['a'] for v in t],np.int32);ad=np.array([v['a'] for v in d],np.int32)
def csr(a):return csr_matrix((np.ones(a.size,np.float32),a.ravel(),np.arange(0,a.size+1,a.shape[1],dtype=np.int32)),shape=(len(a),H))
out={}
for name,N,wt in [('shape',20,np.ones(len(t))),('context',40,np.ones(len(t))),('context-rare',40,rw)]:
 X=csr(np.ascontiguousarray(al[:,:N]));D=csr(np.ascontiguousarray(ad[:,:N]));m=SGDClassifier(loss='log_loss',alpha=1e-5,max_iter=14,tol=None,average=True,random_state=S);m.fit(X,y,sample_weight=wt)
 w=m.coef_[0];scale=np.max(np.abs(w))/127;qw=np.round(w/scale).clip(-127,127).astype(np.int8);qw.tofile(name+'.bin');b=float(m.intercept_[0]);out[name]=(D@qw.astype(np.float32)*scale+b).tolist();json.dump({'scale':float(scale),'bias':b,'features':N,'bytes':len(qw)},open(name+'.json','w'));print(name,N,len(qw),'weight',float(np.max(np.abs(w))),flush=True)
json.dump(out,open('predictions.json','w'),separators=(',',':'))
