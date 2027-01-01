import os,pathlib,shutil,numpy as np,json,re
P=pathlib.Path(__file__).resolve().parent;T36=pathlib.Path(os.environ['T36_WORKDIR']);src=pathlib.Path(os.environ['T48_PACKAGE'])
code=(T36/'pack.py').read_text().split('def quant(a,b):',1)[1].split('\nvariants=',1)[0];exec('def quant(a,b):'+code)
for f in sorted(P.glob('factor-*-ep*.f32')):
 m=re.match(r'factor-(\d+)-ep(\d+)',f.stem);bits,ep=map(int,m.groups());a=np.fromfile(f,dtype='<f4');w=a[1:];assert len(w)==2*(1<<bits);s=max(1e-8,float(np.quantile(abs(w),.99995))/127);q=np.clip(np.rint(w/s),-127,127).astype(np.int8)
 for prec in (3,4,8):
  name=f'factor-{bits}-ep{ep}-q{prec}';d=P/'packages'/name;shutil.copytree(src,d,dirs_exist_ok=True);shutil.copyfile(T36/'packages/b4-all/packed.mjs',d/'packed.mjs')
  p=d/'base/runtime.mjs';z=p.read_text();start=z.index('if(weights.length!==');end=z.index('\nfunction boundary',start)
  z=z[:start]+f"""const B=1<<{bits},M=B-1,p=reader(weights,{prec},B*2);
function mix(x){{x^=(x>>>11)^0x9e3779b9;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return (x^(x>>>16))>>>0}}
const w=i=>p(i&M)+p(B+(mix(i)&M));"""+z[end:];z="import{reader}from'../packed.mjs';\n"+z;z=z.replace('for(const win of windows(n))','for(const win of [{lo:0,hi:n,start:0,end:n}])');p.write_text(z)
  (d/'weights.bin').write_bytes(q.tobytes()if prec==8 else quant(q,prec)[0]);cfg={'threshold':0.,'scale':s,'bias':float(a[0]),'tableBits':bits,'weightBits':prec,'epoch':ep,'tables':2};(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
