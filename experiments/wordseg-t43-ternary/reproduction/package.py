import pathlib,os,json,shutil,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T40_WORKDIR']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
reader="""export function ternaryReader(bytes,n,shift){const cb=(n>>>shift)*3;if(bytes.length!==cb+Math.ceil(n/5))throw Error('ternary size');const c=new Int8Array(bytes.buffer,bytes.byteOffset,cb),a=new Uint8Array(bytes.buffer,bytes.byteOffset+cb,bytes.length-cb);const digits=new Uint8Array(256*5);for(let i=0;i<243;i++){let v=i;for(let j=0;j<5;j++){digits[i*5+j]=v%3;v=Math.floor(v/3)}}return i=>{const x=Math.floor(i/5),p=i-x*5;return c[(i>>>shift)*3+digits[a[x]*5+p]]}}
"""
for f in sorted(P.glob('ternary-*-ep*.bin')):
 m=re.match(r'ternary-(\d+)-(\d+)-ep(\d+)',f.stem);shift,method,ep=m.groups();name=f.stem;d=P/'packages'/name;shutil.copytree(T/'packages'/f'block-2-{shift}-0',d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'base/weights.bin');p=d/'base/runtime.mjs';s=p.read_text().replace("import{blockReader}from'../block-reader.mjs';","import{ternaryReader}from'../ternary-reader.mjs';").replace(f'blockReader(weights,2,MASK+1,{shift})',f'ternaryReader(weights,MASK+1,{shift})');p.write_text(s);(d/'block-reader.mjs').unlink();(d/'ternary-reader.mjs').write_text(reader)
 b=float(f.with_suffix('.bias').read_text());base=json.load(open(R/'base/result.json'));base['bias']+=b*base['scale'];(d/'base/result.json').write_text(json.dumps(base,indent=2)+'\n');cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 meta={'id':name,'bits':[1.6,3,3],'blockSize':1<<int(shift),'epoch':int(ep),'importance':['uniform','sqrt'][int(method)],'biasCorrectionUnits':b,'rawBytes':sum(p.stat().st_size for p in d.rglob('*')if p.is_file())}
 (P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
