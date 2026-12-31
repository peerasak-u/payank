"""Fixed-order class conditional interpolated Markov grammar over abstract symbol streams."""
import math,collections,json,hashlib
import numpy as np
ALPHA0=.5;BETA=4.
STREAMS=['written_place','written_manner','syllable_role','junction']
class Grammar:
 def __init__(self,seqs,y,weights=None,order=2):
  self.classes=sorted(set(y));self.order=order;self.vocab=[];self.maps=[];self.models=[]
  weights=np.ones(len(seqs))if weights is None else weights
  for k in range(len(STREAMS)):
   v=['<UNK>','<BOS>','<EOS>']+sorted({t for s in seqs for t in s[k] if t not in ('<UNK>','<BOS>','<EOS>')})
   self.vocab.append(v);ids={x:i for i,x in enumerate(v)};self.maps.append(ids);C={}
   for label in self.classes:
    uni=np.zeros(len(v));bi=collections.defaultdict(float);tri=collections.defaultdict(float);bt=collections.defaultdict(float);tt=collections.defaultdict(float)
    for s,l,w in zip(seqs,y,weights):
     if l!=label or w<=0:continue
     a=b=1
     for t in [ids.get(x,0)for x in s[k]]+[2]:
      uni[t]+=w;bi[b,t]+=w;bt[b]+=w
      if order>=2:tri[a,b,t]+=w;tt[a,b]+=w
      a,b=b,t
    C[label]=(uni,dict(bi),dict(tri),dict(bt),dict(tt),float(uni.sum()))
   self.models.append(C)
 def score(self,seq,order=None):
  order=self.order if order is None else order
  out=np.zeros((len(self.classes),len(STREAMS)))
  for k,stream in enumerate(seq):
   v=self.vocab[k];ids=self.maps[k];tokens=[ids.get(t,0)for t in stream]+[2]
   for j,l in enumerate(self.classes):
    u,b,t,bt,tt,total=self.models[k][l];a=i=1;z=0.
    for c in tokens:
     p=(u[c]+ALPHA0)/(total+ALPHA0*len(v))
     if order>=1:p=(b.get((i,c),0)+BETA*p)/(bt.get(i,0)+BETA)
     if order>=2:p=(t.get((a,i,c),0)+BETA*p)/(tt.get((a,i),0)+BETA)
     z+=math.log(p);a,i=i,c
    out[j,k]=z/len(tokens)
  return out
 def scores(self,seqs,order=None):return np.asarray([self.score(s,order)for s in seqs])
 def serial(self):
  # Compact sparse integer IDs, no whole-word, exact-letter or lexical hash key.
  def num(x):return int(x)if float(x).is_integer()else round(float(x),8)
  stream=[]
  for i,C in enumerate(self.models):
   entry={'name':STREAMS[i],'vocab':self.vocab[i],'classes':{}}
   for l,(u,b,t,bt,tt,total) in C.items():
    entry['classes'][str(l)]={'unigram':[num(v)for v in u],'bigram':[[*k,num(v)]for k,v in sorted(b.items())],'trigram':[[*k,num(v)]for k,v in sorted(t.items())]}
   stream.append(entry)
  return {'schema':'payank-abstract-markov-v1','orders':list(range(self.order+1)),'classes':[str(x)for x in self.classes],'alpha0':ALPHA0,'beta':BETA,'streams':stream,'scope':'Fixed smoothing; normalized log probability per abstract stream; uniform class prior. No literal word or lexical substring identities.'}
 def save(self,p):
  b=json.dumps(self.serial(),separators=(',',':'),ensure_ascii=True).encode();open(p,'wb').write(b);return{'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'vocabularySizes':[len(v)for v in self.vocab]}

def load_grammar(p):
 d=json.load(open(p));g=Grammar.__new__(Grammar);g.classes=d['classes'];g.order=max(d['orders']);g.vocab=[];g.maps=[];g.models=[]
 for stream in d['streams']:
  v=stream['vocab'];g.vocab.append(v);g.maps.append({x:i for i,x in enumerate(v)});C={}
  for label,model in stream['classes'].items():
   u=np.asarray(model['unigram'],float);b={(i,j):float(n)for i,j,n in model['bigram']};t={(i,j,k):float(n)for i,j,k,n in model['trigram']};bt=collections.defaultdict(float);tt=collections.defaultdict(float)
   for (i,j),n in b.items():bt[i]+=n
   for (i,j,k),n in t.items():tt[i,j]+=n
   C[label]=(u,b,t,dict(bt),dict(tt),float(u.sum()))
  g.models.append(C)
 return g
