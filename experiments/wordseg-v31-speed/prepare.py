from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v31/work';W=D/'work'
(W/'models').mkdir(parents=True,exist_ok=True);(W/'data').mkdir(exist_ok=True)
base=json.load(open(B/'models/frozen.json'));id=base['selection']['id'];P=W/'payload/v31-equivalent-fast';P.mkdir(parents=True,exist_ok=True)
for f in base['size']['files']:
 p=P/f;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(B/'payload'/id/f,p)
for f in ['train.jsonl','dev.jsonl','lineage.json']:shutil.copy2(B/'data'/f,W/'data'/f)
for f in ['audit.py','model.mjs','runtime.mjs','features.mjs']:shutil.copy2(B/f,W/f)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True) # verifier import only; not additional runtime bytes
shutil.copy2(B/'models/frozen.json',W/'models/base-frozen.json');shutil.copy2(B/'models/results-selected-js.json',W/'models/base-exact-js.json')
# Small convolution summation order preserved: c then k, skipping only invalid input padding.
p=P/'runtime-small.mjs';s=p.read_text();a=s.index('function conv(');b=s.index('\nfunction emb',a)
s=s[:a]+"""function conv(x,n,ci,co,k,w,b,d=1){const y=new Float32Array(n*co),pad=(k-1)>>1,step=d*ci;
 for(let t=0;t<n;t++){const lo=Math.max(0,pad-Math.floor(t/d)),hi=Math.min(k-1,pad+Math.floor((n-1-t)/d)),first=(t+(lo-pad)*d)*ci;
  for(let o=0;o<co;o++){let z=b[o];const row=o*ci*k;for(let c=0;c<ci;c++){let u=first+c,v=row+c*k+lo;for(let i=lo;i<=hi;i++,u+=step,v++)z+=x[u]*w[v]}y[t*co+o]=Math.max(0,z);
 }}return y}
"""+s[b:]
s=s.replace("function logits(s){const n=s.length,out=new Float32Array(n);if(!n)return out;const f=featureMatrix(s,true);","function logits(s,features=null){const n=s.length,out=new Float32Array(n);if(!n)return out;const f=features??featureMatrix(s,true);")
p.write_text(s)
# Main summation order remains o,k,c; no zero-valued padding products added.
p=P/'runtime.mjs';s=p.read_text();a=s.index('function conv(');b=s.index('\nfunction lstm',a)
s=s[:a]+"""function conv(input,n,cin,cout,K,weight,bias,out,outDim,shift,dilation=1){
 const pad=(K-1)>>1;
 for(let t=0;t<n;t++){const lo=Math.max(0,pad-Math.floor(t/dilation)),hi=Math.min(K-1,pad+Math.floor((n-1-t)/dilation));
  for(let o=0;o<cout;o++){let v=bias[o],row=o*K*cin;
   for(let k=lo;k<=hi;k++){let a=(t+(k-pad)*dilation)*cin,b=row+k*cin;for(let c=0;c<cin;c++)v+=input[a+c]*weight[b+c]}
   out[t*outDim+shift+o]=Math.max(0,v)
  }
 }
}
"""+s[b:]
s=s.replace("function logits(text){","function logits(text,features=null){").replace("const f=featureMatrix(text,cfg.useSyllable);","const f=features??featureMatrix(text,cfg.useSyllable);")
p.write_text(s)
# Prior's hash generator used only final mixed hash; compute it directly.
p=P/'prior.mjs';s=p.read_text();old="let a,b;for(const z of hashes(s,i,j)){a=z[1];b=z[2]}";new="let a=2166136261,b=0x9e3779b9;for(let k=i;k<j;k++){const c=s.charCodeAt(k);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995)}a=mix(a);b=mix(b);";assert old in s;s=s.replace(old,new);p.write_text(s)
# Share actual same feature array between main and small runtime; no model changes.
p=P/'node-loader.mjs';s=p.read_text().replace("import {runs} from './features.mjs';","import {runs,featureMatrix} from './features.mjs';")
s=s.replace("const s=r.text,q=hy.logits(s),x=models[0].logits(s);","const s=r.text,q=hy.logits(s),features=featureMatrix(s,true),x=models[0].logits(s,features);").replace("const y=models[1].logits(s)","const y=models[1].logits(s,features)")
assert 'features=featureMatrix(s,true)' in s and 'models[1].logits(s,features)' in s;p.write_text(s)
print('Optimized equivalent kernel loops and feature reuse')
