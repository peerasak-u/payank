import json,unicodedata,hashlib,collections,pathlib
import numpy as np
from scipy.sparse import csr_matrix
paths=['../payank-t121-active-growth/clean-train-private.jsonl','../payank-t157-natural-train/train-new-private.jsonl']
rows=[];uids=[];norm=[];grams=[];families={};docs={}
for si,p in enumerate(paths):
 for i,l in enumerate(open(p)):
  r=json.loads(l);assert r['partition']=='train';rows.append(r);uids.append(f'{si}:{i}')
  s=''.join(c for c in unicodedata.normalize('NFC',r['text']).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
  norm.append(s);grams.append({s[j:j+3] for j in range(len(s)-2)})
N=len(rows);p=list(range(N))
def find(a):
 while p[a]!=a:p[a]=p[p[a]];a=p[a]
 return a
def union(a,b):
 a,b=find(a),find(b)
 if a!=b:p[max(a,b)]=min(a,b);return 1
 return 0
exact={};familyN=exactN=nearN=nearPairs=0
for i,r in enumerate(rows):
 if r.get('family'):
  f=(r.get('contextSource') or r.get('source'),r['family']);familyN+=union(i,families.setdefault(f,i))
 exactN+=union(i,exact.setdefault(norm[i],i))
# All pairs exact sparse intersection, no approximate pruning.
vocab={};cols=[];ptr=[0]
for gs in grams:
 cols.extend(sorted(vocab.setdefault(g,len(vocab)) for g in gs));ptr.append(len(cols))
A=csr_matrix((np.ones(len(cols),dtype=np.int32),cols,ptr),shape=(N,len(vocab)));A.sort_indices()
length=np.diff(A.indptr);B=A.T.tocsc()
for start in range(0,N,128):
 c=(A[start:start+128]@B).tocoo();r=c.row+start;j=c.col;x=c.data
 keep=(r<j)&(x*5>=4*(length[r]+length[j]-x))
 for a,b in zip(r[keep],j[keep]):nearPairs+=1;nearN+=union(int(a),int(b))
roots=[find(i) for i in range(N)];assign={r:int(hashlib.sha256(('T184:'+uids[r]).encode()).hexdigest(),16)%3 for r in set(roots)}
folds=[assign[r] for r in roots];sizes=collections.Counter(roots)
assert all(folds[i]==folds[roots[i]] for i in range(N))
out={'rows':N,'sourceRows':[sum(1 for uid in uids if uid.startswith(str(i)+':')) for i in range(2)],'familyKeys':len(families),'familyUnions':familyN,'exactUnions':exactN,'nearPairs':nearPairs,'nearUnions':nearN,'groups':len(sizes),'largestGroup':max(sizes.values()),'foldRows':dict(collections.Counter(folds)),'foldGroups':dict(collections.Counter(assign.values()))}
pathlib.Path('row-folds-private.json').write_text(json.dumps(folds));pathlib.Path('group-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
