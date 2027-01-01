import pathlib,shutil,json
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for a in sorted((P/'arms').iterdir()):
 for f in sorted(a.glob('student-*-ep*.bin')):
  d=P/'student-packages'/(a.name+'-'+f.stem)
  shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;');p.write_text(s)
  cfg=json.loads((a/'b18-base.json').read_text());cfg.pop('bits');cfg['bias']+=float(f.with_suffix('.bias').read_text())*cfg['scale'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')
