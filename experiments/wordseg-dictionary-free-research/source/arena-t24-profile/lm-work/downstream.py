import pathlib,json,numpy as np,torch,warnings
from torch.nn import functional as F
from sklearn.neural_network import MLPClassifier
from sklearn.linear_model import LogisticRegression
from pretrain import LM, W, V
warnings.filterwarnings('ignore')
torch.set_num_threads(4)
def read(p):return [json.loads(l) for l in open(p)]
def thai(c):return 0xe01<=c<=0xe2e or 0xe30<=c<=0xe3a or 0xe40<=c<=0xe4e
def contexts(profile,rows):
 L=np.zeros((len(profile),W),np.uint8);R=L.copy();yl=np.zeros(len(L),np.uint8);yr=yl.copy();last=-1
 for i,f in enumerate(profile):
  if f['row']!=last:last=f['row'];s=np.frombuffer(rows[last]['text'].encode('utf-16-le'),dtype='<u2')
  t=f['t'];assert thai(s[t-1]) and thai(s[t]);yl[i]=s[t]-0xe00+1;yr[i]=s[t-1]-0xe00+1
  for j in range(W):
   a=t-1-j;b=t+j
   if a>=0 and thai(s[a]):L[i,W-1-j]=s[a]-0xe00+1
   else:break
  for j in range(W):
   b=t+j
   if b<len(s) and thai(s[b]):R[i,W-1-j]=s[b]-0xe00+1
   else:break
 return L,R,yl,yr
def aug(m,ctx):
 outs=[]
 with torch.inference_mode():
  for d,(X,y) in enumerate([(ctx[0],ctx[2]),(ctx[1],ctx[3])]):
   a=[]
   for k in range(0,len(y),4096):
    xx=torch.tensor(X[k:k+4096],dtype=torch.long);yy=torch.tensor(y[k:k+4096],dtype=torch.long);z,h=m(xx,torch.full((len(xx),),d,dtype=torch.long),True);lp=F.log_softmax(z,dim=1);p=lp.exp();sp=lp.gather(1,yy[:,None]);mx=lp.max(1).values[:,None];ent=-(p*lp).sum(1)[:,None]
    a.append(torch.cat((sp.clamp(-12,0)/12,mx.clamp(-12,0)/12,(sp-mx).clamp(-12,0)/12,ent/5,h),1).numpy())
   outs.append(np.concatenate(a,0))
 return np.concatenate(outs,1)
tr=read('../train-profile.jsonl');de=read('../dev-profile.jsonl')
trainrows=read('../../quality-t22-targeted/train.jsonl');devrows=read('../../t18-repair-data/dev.jsonl');T=contexts(tr,trainrows);D=contexts(de,devrows)
X=np.asarray([r['x'] for r in tr],dtype=np.float32);DX=np.asarray([r['x'] for r in de],dtype=np.float32);y=np.asarray([r['y'] for r in tr]);tag=np.asarray([r['tag'] for r in tr])
p=LM();p.load_state_dict(torch.load('lm.pt',weights_only=True));p.eval();torch.manual_seed(2425);r=LM().eval()
out={}
for prefix,m in [('pretrained',p),('random',r)]:
 A=np.concatenate((X,aug(m,T)),1);B=np.concatenate((DX,aug(m,D)),1);print(prefix,A.shape,flush=True)
 for name,target,model in [('binary32',y,MLPClassifier(hidden_layer_sizes=(32,),alpha=.002,max_iter=12,batch_size=512,random_state=241,learning_rate_init=.002)),('length32',tag,MLPClassifier(hidden_layer_sizes=(32,),alpha=.002,max_iter=12,batch_size=512,random_state=241,learning_rate_init=.002))]:
  model.fit(A,target);prob=model.predict_proba(B);cut=prob[:,1] if name=='binary32' else prob[:,3:].sum(1);z=np.log(np.clip(cut,1e-7,1-1e-7)/np.clip(1-cut,1e-7,1));out[prefix+'-'+name]=z.tolist()
  json.dump({'weights':[m.tolist() for m in model.coefs_],'biases':[m.tolist() for m in model.intercepts_]},open(prefix+'-'+name+'.json','w'),separators=(',',':'))
  print(prefix,name,'trained',flush=True)
json.dump(out,open('predictions.json','w'),separators=(',',':'))
