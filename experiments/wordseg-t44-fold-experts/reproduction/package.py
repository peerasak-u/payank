import pathlib,os,json,shutil,numpy as np,re
P=pathlib.Path(__file__).resolve().parent;T36=pathlib.Path(os.environ['T36_WORKDIR']);T41=pathlib.Path(os.environ['T41_WORKDIR']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
code=(T36/'pack.py').read_text().split('def quant(a,b):',1)[1].split('\nvariants=',1)[0];exec('def quant(a,b):'+code)
e=np.fromfile(R/'experts.bin',dtype=np.int8).reshape(4,-1).astype(float);w=e.mean(0);a=np.rint(w).astype(np.int8)
for bbit,ref in [('2',T41/'packages'/'full-teacher-unweighted-ep2'),('3',T36/'packages'/'b3-all')]:
 for bit in (2,3,4,8):
  name=f'fold-base{bbit}-expert{bit}';d=P/'packages'/name;shutil.copytree(ref,d,dirs_exist_ok=True)
  blob=a.tobytes()if bit==8 else quant(a,bit)[0];(d/'experts.bin').write_bytes(blob);(d/'router.bin').write_bytes(b'')
  p=d/'runtime.mjs';s=p.read_text();start=s.index(' const E=reader(');end=s.index(' function tokenize(',start)
  s=s[:start]+f""" const E=reader(ew,{bit},H),base=createModel(baseCfg,bw);
 function boundary(text){{
 const feature=syllableFeatures(text),z=base.boundary(text,feature),delta=new Float32Array(z.length);
 for(const x of localFeatures(text,feature)){{let d=0;for(const f of x.f)d+=E(f);delta[x.t]=d*cfg.expertScale}}
 return{{z,delta}}
 }}
"""+s[end:];p.write_text(s)
  cfg=json.load(open(ref/'result.json'));cfg['threshold']=.5;(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
  meta={'id':name,'bits':[int(bbit),bit,0],'rawBytes':sum(f.stat().st_size for f in d.rglob('*')if f.is_file()),'method':'Arithmetic mean of four original expert coefficients, one direct table, eliminate router. Base preserved.'};(P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
