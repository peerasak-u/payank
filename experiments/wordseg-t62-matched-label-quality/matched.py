"""Same raw training rows, same legal positions, same features, only label source differs."""
import pathlib,json,numpy as np,collections,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;C=W/'payank-t26-cache';X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);ids,starts,counts=np.unique(X[:,0],return_index=True,return_counts=True);ranges={int(i):(int(a),int(n))for i,a,n in zip(ids,starts,counts)}
def cuts(tokens):
 n=0;s=set()
 for t in tokens:n+=len(t.encode('utf-16-le'))//2;s.add(n)
 return s
seen=set();n=0;diff=0;rows=0
with open(P/'clean-features-private.u32','wb')as a,open(P/'weak-features-private.u32','wb')as b:
 for name in ['payank-t58-label-repair','payank-t59-scaled-repair']:
  for r in map(json.loads,(W/name/'repairs-private.jsonl').read_text().splitlines()):
   i=r['rowIndex'];assert i not in seen;seen.add(i);rows+=1
   start,count=ranges[i];arr=X[start:start+count];m=np.isin(arr[:,1],r['maskedPositions'],invert=True);z=arr[m];s=cuts(r['tokens']);y=np.array([p in s for p in z[:,1]],dtype=np.uint32);old=z[:,2]
   # Both arms hard short labels only; identical positional mask and features.
   clean=np.column_stack([y,y,z[:,3:44]]).astype('<u4');weak=np.column_stack([old,old,z[:,3:44]]).astype('<u4');a.write(clean.tobytes());b.write(weak.tobytes());n+=len(z);diff+=int((old!=y).sum())
o={'scope':'Exact matched original existing train rows and legal positions, excludes dual-review disagreement mask in both arms. Clean consensus short labels vs old weak short labels only; same examples, same features, same SGD schedule and zero initialization. No fresh dataset in either arm.','rows':rows,'positions':n,'labelsDiffer':diff}
(P/'matched-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
