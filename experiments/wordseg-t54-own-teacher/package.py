import pathlib,os,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));T=pathlib.Path(os.environ.get('T48_PACKAGE',str(W/'payank-t48-runtime-trim/packages/f32')));base=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));cfg=json.load(open(R/'arena-t25-nodict-contrast/package/result.json'))
for f in sorted(P.glob('own-*-ep*.bin')):
 d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);shutil.copyfile(f,d/'weights.bin');b=float(f.with_suffix('.bias').read_text());(d/'result.json').write_text(json.dumps({'threshold':cfg['threshold'],'scale':base['scale'],'bias':base['bias']+b*base['scale']},separators=(',',':'))+'\n')
