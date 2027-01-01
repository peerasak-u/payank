import pathlib,os,json,shutil,re,numpy as np
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path(os.environ['T45_PACKAGE'])
for mode in ['exact-f64','f32']:
 d=P/'packages'/mode;shutil.copytree(src,d,dirs_exist_ok=True)
 for f in ['experts.bin','router.bin','packed.mjs','base/result.json']:(d/f).unlink()
 shutil.move(d/'base/weights.bin',d/'weights.bin')
 cfg=json.load(open(src/'result.json'));bc=json.load(open(src/'base/result.json'));(d/'result.json').write_text(json.dumps({'threshold':cfg['threshold'],'scale':bc['scale'],'bias':bc['bias']},separators=(',',':'))+'\n')
 p=d/'base/runtime.mjs';s=p.read_text().split('function tokenize(text,threshold=model.threshold)')[0]
 s=s.replace("import{reader}from'../packed.mjs';\n","").replace("import fs from 'node:fs';","").replace("import {other,post} from './rules.mjs';\n","")
 s=s.replace('const w=reader(weights,2,MASK+1);',"""if(weights.length!==4+Math.ceil((MASK+1)/4)+1)throw Error('packed size');const c=new Int8Array(weights.buffer,weights.byteOffset,4),a=new Uint8Array(weights.buffer,weights.byteOffset+4,weights.length-4);const w=i=>c[(a[i>>>2]>>>((i&3)<<1))&3];""")
 assert 'function boundary' in s and 'return out' in s
 p.write_text(s+'return {boundary}\n}\n')
 (d/'runtime.mjs').write_text("""import fs from'node:fs';import{createModel as backbone}from'./base/runtime.mjs';import{runs}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';
export function createModel(cfg,weights){const model=backbone(cfg,weights);function tokenize(text){const out=[];for(const q of runs(text)){if(!q.thai){out.push(...other(q.text));continue}const z=model.boundary(q.text);let a=0;for(let i=1;i<z.length;i++)if(z[i]>cfg.threshold){out.push(q.text.slice(a,i));a=i}out.push(q.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}return{boundary:model.boundary,tokenize}}
let m;export function tokenize(t){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url));m=createModel(JSON.parse(read('result.json')),read('weights.bin'))}return m.tokenize(t)}
""")
 p=d/'base/features.mjs';s=p.read_text();a=s.index('const THAI=');b=s.index('export const MAX=');c=s.index('export function hash(');end=s.index('export function tokenizeOther(');p.write_text(s[a:b]+s[c:end])
 p=d/'base/rules.mjs';s=p.read_text();line=next(x for x in s.splitlines()if x.startswith(' mixed:'));r=line.split('mixed:',1)[1][:-1];p.write_text('const pattern='+r+';\nexport const other=s=>s.match(pattern)||[];\n')
 if mode=='f32':
  p=d/'abbr-model.bin';np.fromfile(p,dtype='<f8').astype('<f4').tofile(p)
  p=d/'learned-abbr.mjs';s=p.read_text().replace('getFloat64(at,true);at+=8','getFloat32(at,true);at+=4');p.write_text(s)
 size=sum(p.stat().st_size for p in d.rglob('*')if p.is_file());print(mode,size)
