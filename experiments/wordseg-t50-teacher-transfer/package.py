import pathlib,os,re,json,shutil
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package';src=pathlib.Path(os.environ['T48_PACKAGE'])
for f in sorted(P.glob('latte-*-ep*.bin')):
 m=re.match(r'latte-(\d+)-(.*)-ep(\d+)',f.stem);bit,method,ep=m.groups();bit=int(bit);d=P/'packages'/f.stem;shutil.copytree(src,d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'weights.bin');b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));cfg={'threshold':.6,'scale':base['scale'],'bias':base['bias']+b*base['scale'],'tableBits':20,'weightBits':bit,'method':method,'epoch':int(ep)};(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 if bit==3:
  p=d/'base/runtime.mjs';s=p.read_text();a=s.index('if(weights.length!==');z=s.index('\nfunction boundary',a);s=s[:a]+"""if(weights.length!==8+Math.ceil((MASK+1)*3/8)+1)throw Error('packed size');const c=new Int8Array(weights.buffer,weights.byteOffset,8),a=new Uint8Array(weights.buffer,weights.byteOffset+8,weights.length-8);const w=i=>{const b=i*3,j=b>>>3;return c[((a[j]|(a[j+1]<<8))>>>(b&7))&7]};"""+s[z:];p.write_text(s)
