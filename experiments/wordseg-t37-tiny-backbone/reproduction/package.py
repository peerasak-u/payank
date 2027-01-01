import os,pathlib,shutil,numpy as np,json,re
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path(os.environ['T36_PACKAGE']);parent=src.parent.parent
# reuse T36 exact histogram-codebook packer (no official or corpus input)
qcode=(parent/'pack.py').read_text().split('def quant(a,b):',1)[1].split('\nvariants=',1)[0];exec('def quant(a,b):'+qcode)
base=(src/'base/runtime.mjs').read_text().split('let final=null;')[0]
wrapper="""import fs from'node:fs';import{createModel as backbone}from'./base/runtime.mjs';import{runs}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';
export function createModel(cfg,b){const m=backbone(cfg,b);function tokenize(text){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...other(r.text,{name:'mixed'}));continue}const z=m.boundary(r.text);let a=0;for(let i=1;i<z.length;i++)if(z[i]>cfg.threshold){out.push(r.text.slice(a,i));a=i}out.push(r.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}return{tokenize,boundary:m.boundary}}
let m;export function tokenize(t){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url));m=createModel(JSON.parse(read('result.json')),read('weights.bin'))}return m.tokenize(t)}
"""
for f in sorted(P.glob('*-ep*.f32')):
 m=re.match(r'(soft|hard)-(\d+)-ep(\d+)',f.stem);assert m;method,bits,ep=m.groups();a=np.fromfile(f,dtype='<f4');w=a[1:];scale=max(1e-8,float(np.quantile(abs(w),.99995))/127);q=np.clip(np.rint(w/scale),-127,127).astype(np.int8)
 for prec in (3,4,8):
  name=f'{method}-{bits}-ep{ep}-q{prec}';d=P/'packages'/name;d.mkdir(parents=True,exist_ok=True)
  for p in ['base/payank','base/features.mjs','base/syllable-features.mjs','base/rules.mjs','abbr-candidates.mjs','abbr-model.bin','learned-abbr.mjs','packed.mjs']:
   s=src/p;t=d/p;t.parent.mkdir(exist_ok=True,parents=True)
   if s.is_dir():shutil.copytree(s,t,dirs_exist_ok=True)
   else:shutil.copyfile(s,t)
  s=base.replace('const MASK=(1<<20)-1;',f'const MASK=(1<<{bits})-1;').replace('reader(weights,4,MASK+1)',f'reader(weights,{prec},MASK+1)').replace('for(const win of windows(n))','for(const win of [{lo:0,hi:n,start:0,end:n}])')
  (d/'base/runtime.mjs').write_text(s)
  (d/'runtime.mjs').write_text(wrapper);(d/'node-loader.mjs').write_text("export{tokenize}from './runtime.mjs';\n")
  if prec==8:blob=q.tobytes()
  else:blob,_=quant(q,prec)
  (d/'weights.bin').write_bytes(blob);cfg={'threshold':0.,'scale':scale,'bias':float(a[0]),'tableBits':int(bits),'weightBits':prec,'epoch':int(ep),'method':method};(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
