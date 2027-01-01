import os,pathlib,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T40_WORKDIR']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
for f in sorted(P.glob('blockcoord-*-ep*.bin')):
 m=re.match(r'blockcoord-(\d+)-(\d+)-(.*)-ep(\d+)',f.stem);bit,shift,method,ep=m.groups();name=f.stem;d=P/'packages'/name;shutil.copytree(T/'packages'/f'block-{bit}-{shift}-0',d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'base/weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));base['bias']+=b*base['scale'];(d/'base/result.json').write_text(json.dumps(base,indent=2)+'\n');cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 meta={'id':name,'bits':[int(bit),3,3],'blockSize':1<<int(shift),'epoch':int(ep),'target':method,'biasCorrectionUnits':b,'rawBytes':sum(p.stat().st_size for p in d.rglob('*')if p.is_file())}
 (P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
