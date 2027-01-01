import pathlib,json,re,shutil
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for f in P.glob('clean-b18-*-ep*.bin'):
 name=f.stem.split('-')[2];d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;');p.write_text(s)
 cfg=json.loads((P/f'{name}-base.json').read_text());cfg.pop('bits');cfg['bias']+=float(f.with_suffix('.bias').read_text())*cfg['scale'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')
