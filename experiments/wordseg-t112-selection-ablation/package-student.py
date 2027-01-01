import pathlib,json,re,shutil
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for f in P.glob('*-student-*-ep*.bin'):
 bits=int(re.search(r'-b(\d+)-',f.stem).group(1));d=P/'student-packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;',f'const MASK=(1<<{bits})-1;');p.write_text(s)
 cfg=json.loads((P/f'{f.stem.split(chr(45))[0]}-b{bits}-base.json').read_text());cfg.pop('bits');cfg['bias']+=float(f.with_suffix('.bias').read_text())*cfg['scale'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')
