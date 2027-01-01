import os,pathlib,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T44_PACKAGE']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
for f in sorted(P.glob('distill-*-ep*.bin')):
 m=re.match(r'distill-(.*)-ep(\d+)',f.stem);method,ep=m.groups();name=f.stem;d=P/'packages'/name;shutil.copytree(T,d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'base/weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));base['bias']+=b*base['scale'];(d/'base/result.json').write_text(json.dumps(base,indent=2)+'\n');cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 if method=='noexpert':
  p=d/'runtime.mjs';s=p.read_text();start=s.index(' const E=reader(');end=s.index(' function tokenize(',start);s=s[:start]+""" const base=createModel(baseCfg,bw);
 function boundary(text){const z=base.boundary(text);return{z,delta:new Float32Array(z.length)}}
"""+s[end:];s=s.replace("import{localFeatures,H,R}from'./features.mjs';","").replace("import{reader}from'./packed.mjs';\n","");p.write_text(s);(d/'experts.bin').write_bytes(b'');(d/'features.mjs').unlink()
 meta={'id':name,'bits':[2,3 if method=='folded'else 0,0],'epoch':int(ep),'target':method,'biasCorrectionUnits':b,'rawBytes':sum(p.stat().st_size for p in d.rglob('*')if p.is_file())};(P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
