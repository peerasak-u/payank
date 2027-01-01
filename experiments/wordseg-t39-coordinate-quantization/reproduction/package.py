import os,pathlib,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T38_WORKDIR']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
for f in sorted(P.glob('coord-*-ep*.bin')):
 m=re.match(r'coord-(\d+)-r([0-9.]+)-ep(\d+)',f.stem);bit,reg,ep=m.groups();bit=int(bit);ref=T/'packages'/('q2-sqrt-x0'if bit==2 else 'q3-uniform-x0');name=f.stem;d=P/'packages'/name;shutil.copytree(ref,d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'base/weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));base['bias']+=b*base['scale'];(d/'base/result.json').write_text(json.dumps(base,indent=2)+'\n');cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 meta={'id':name,'bits':[bit,3,3],'epoch':int(ep),'priorRegularization':float(reg),'biasCorrectionUnits':b,'rawBytes':sum(p.stat().st_size for p in d.rglob('*')if p.is_file())}
 (P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
