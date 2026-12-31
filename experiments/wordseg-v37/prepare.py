from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v36/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','runtime-small.mjs','runtime-narrow.mjs','features.mjs','features-narrow.mjs','train.py','train-small.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v23-q4','small-i8','v9cascade-q4','v16-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for f in ['prior.bin','v24-frozen.json','v25-frozen.json','v31-frozen.json','v19-frozen.json','small-i8-training.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v36-frozen.json')
p=W/'hybrid-v3/q4.mjs';s=p.read_text()
pos=s.index(' function tokenize(text)')
mbr=""" function decodeMBR(q,z,alpha,threshold,bias=0,lex=null,lexWeight=0,spanMultiplier=1,prune=m.prune,prior=null,priorWeight=0,temp=1){
 const out=q.out.slice();for(let i=1;i<q.s.length;i++)if(legal(q.s,i)){const a=typeof alpha==='number'?alpha:alpha[i];out[i]=(1-a)*out[i]+a*z[i]-threshold;}
 const c=gapCandidates({...q,out},prune),n=c.length,last=n-1,edges=Array.from({length:n},()=>[]),f=new Float64Array(n).fill(-Infinity),b=new Float64Array(n).fill(-Infinity);f[0]=0;b[last]=0;
 const add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(Math.exp(-Math.abs(a-b)));
 const cache=q.spanCache??=new Map(),lc=q.lexCache??=new Map(),pc=q.priorCache??=new Map();
 for(let j=1;j<n;j++)for(let i=j-1;i>=0;i--){if(c[j]-c[i]>24&&i<j-1)break;const edge=j===last?0:out[c[j]]+m.bias+bias,key=c[i]*(q.s.length+1)+c[j];let span=cache.get(key);if(span===undefined){span=featuresScore(gapSpanFeatures(q,c[i],c[j],stats),m.spanWeights)*m.spanScale;cache.set(key,span)}let lx=0;if(lex&&lexWeight){lx=lc.get(key);if(lx===undefined){lx=lex(q.s,c[i],c[j]);lc.set(key,lx)}}let lp=0;if(prior&&priorWeight){lp=pc.get(key);if(lp===undefined){lp=prior(q.s,c[i],c[j]);pc.set(key,lp)}}const w=(edge+span*m.lambda*spanMultiplier+lexWeight*lx+priorWeight*lp)/temp;edges[j].push({i,w,p:0});f[j]=add(f[j],f[i]+w)}
 for(let j=last;j>0;j--)for(const e of edges[j])b[e.i]=add(b[e.i],e.w+b[j]);
 const Z=f[last];let eg=0;for(let j=1;j<n;j++)for(const e of edges[j]){e.p=Math.exp(Math.min(0,f[e.i]+e.w+b[j]-Z));eg+=e.p}
 let r=0,back=null;for(let it=0;it<6;it++){const v=new Float64Array(n).fill(-Infinity),prev=new Int32Array(n).fill(-1),tp=new Float64Array(n),count=new Int32Array(n);v[0]=0;
  for(let j=1;j<n;j++)for(const e of edges[j]){const val=v[e.i]+e.p-r/2;if(val>v[j]){v[j]=val;prev[j]=e.i;tp[j]=tp[e.i]+e.p;count[j]=count[e.i]+1}}
  const next=2*tp[last]/Math.max(1e-12,count[last]+eg);back=prev;if(Math.abs(next-r)<1e-8)break;r=next;
 }
 const tok=[];for(let j=last;j>0;){let i=back[j];if(i<0)throw Error('MBR disconnected');tok.push(q.s.slice(c[i],c[j]));j=i}return tok.reverse();
 }
"""
s=s[:pos]+mbr+s[pos:];s=s.replace('return {logits,decodeWith,tokenize}','return {logits,decodeWith,decodeMBR,tokenize}');p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace('hy.decodeWith(q,z,a,v.threshold,0,lx,v.lexWeight||0,v.spanMultiplier,v.prune,prior,v.priorWeight)','(v.decoder===\'mbr\'?hy.decodeMBR:hy.decodeWith)(q,z,a,v.threshold,0,lx,v.lexWeight||0,v.spanMultiplier,v.prune,prior,v.priorWeight,v.temp)')
assert 'hy.decodeMBR' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V37']={'decoder':'MBR expected word F1 on same scored lattice, no weight changes, independent dev only'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V37 fixed MBR decoder prepared')
