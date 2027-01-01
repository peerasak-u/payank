import pathlib,os,re,json,shutil
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package';T=pathlib.Path(os.environ['T50_WORKDIR'])
for f in sorted(P.glob('broad-*-ep*.bin')):
 bit,method,ep=re.match(r'broad-(\d+)-(.*)-ep(\d+)',f.stem).groups();bit=int(bit);src=T/'packages'/('latte-2-short-mix-ep4'if bit==2 else 'latte-3-source-aware-ep4');d=P/'packages'/f.stem;shutil.copytree(src,d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));cfg={'threshold':.6,'scale':base['scale'],'bias':base['bias']+b*base['scale'],'tableBits':20,'weightBits':bit,'method':method,'epoch':int(ep)};(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
