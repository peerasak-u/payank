import pathlib,os,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T40_WORKDIR']);F=pathlib.Path(os.environ['T44_PACKAGE']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
for f in sorted(P.glob('foldblock-*-ep*.bin')):
 m=re.match(r'foldblock-(\d+)-ep(\d+)',f.stem);shift,ep=m.groups();name=f.stem;d=P/'packages'/name;shutil.copytree(F,d,dirs_exist_ok=True)
 if shift!='0':
  ref=T/'packages'/('block-3-8-1'if shift=='8'else 'block-3-10-0');shutil.copyfile(ref/'block-reader.mjs',d/'block-reader.mjs');shutil.copyfile(ref/'base/runtime.mjs',d/'base/runtime.mjs')
 shutil.copyfile(f,d/'base/weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));base['bias']+=b*base['scale'];(d/'base/result.json').write_text(json.dumps(base,indent=2)+'\n');cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 meta={'id':name,'bits':[3,3,0],'blockSize':1<<int(shift)if shift!='0'else 'global','epoch':int(ep),'biasCorrectionUnits':b,'rawBytes':sum(p.stat().st_size for p in d.rglob('*')if p.is_file())};(P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
