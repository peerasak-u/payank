import os,pathlib,shutil,json,re
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T38_WORKDIR']);R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))/'arena-t25-nodict-contrast/package'
reader="""export function blockReader(bytes,bits,n,shift){const K=1<<bits,cb=(n>>>shift)*K;if(bytes.length!==cb+Math.ceil(n*bits/8)+1)throw Error('block shape');const c=new Int8Array(bytes.buffer,bytes.byteOffset,cb),a=new Uint8Array(bytes.buffer,bytes.byteOffset+cb,bytes.length-cb);
if(bits===2)return i=>c[((i>>>shift)<<2)+((a[i>>>2]>>>((i&3)<<1))&3)];
return i=>{const b=i*bits,j=b>>>3;return c[((i>>>shift)<<bits)+(((a[j]|(a[j+1]<<8))>>>(b&7))&(K-1))]}}
"""
for f in sorted(P.glob('block-*.bin')):
 m=re.match(r'block-(\d+)-(\d+)-(\d+)',f.stem);bit,shift,method=map(int,m.groups());ref=T/'packages'/'q3-uniform-x0';d=P/'packages'/f.stem;shutil.copytree(ref,d,dirs_exist_ok=True)
 shutil.copyfile(f,d/'base/weights.bin');p=d/'base/runtime.mjs';s=p.read_text().replace("import{reader}from'../packed.mjs';","import{blockReader}from'../block-reader.mjs';").replace('reader(weights,3,MASK+1)',f'blockReader(weights,{bit},MASK+1,{shift})');p.write_text(s);(d/'block-reader.mjs').write_text(reader);cfg=json.load(open(R/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 meta={'id':f.stem,'bits':[bit,3,3],'blockSize':1<<shift,'importance':['uniform','sqrt','near'][method],'rawBytes':sum(x.stat().st_size for x in d.rglob('*')if x.is_file())};(P/(f.stem+'.meta.json')).write_text(json.dumps(meta,indent=2))
