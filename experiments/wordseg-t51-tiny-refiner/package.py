import pathlib,os,re,json,shutil
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path(os.environ['T48_PACKAGE'])
for f in sorted(P.glob('refine-*-ep*.bin')):
 m=re.match(r'refine-h(\d+)-aux(\d+)-ep(\d+)',f.stem);H,aux,ep=map(int,m.groups());d=P/'packages'/f.stem;shutil.copytree(src,d,dirs_exist_ok=True);shutil.copyfile(f,d/'ref.bin')
 s=(P/'refine-features.mjs').read_text().replace('owner=new Int16Array(n)','owner=new Int32Array(n)');(d/'refine-features.mjs').write_text(s)
 p=d/'runtime.mjs';p.write_text("""import fs from'node:fs';import{createModel as backbone}from'./base/runtime.mjs';import{runs,syllableFeatures}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';import{N,geometry,vector}from'./refine-features.mjs';
export function createModel(cfg,weights,residual){const model=backbone(cfg,weights),H=cfg.hidden,view=new DataView(residual.buffer,residual.byteOffset,residual.byteLength),q=new Float32Array(residual.byteLength/4);
for(let i=0;i<q.length;i++)q[i]=view.getFloat32(i*4,true);if(q.length!==N*H+2*H+1)throw Error('refiner weights');
const hidden=new Float32Array(H),f=new Float32Array(N);function delta(x){for(let k=0;k<H;k++)hidden[k]=q[N*H+k];for(let j=0;j<N;j++){const v=x[j];if(v)for(let k=0;k<H;k++)hidden[k]+=v*q[j*H+k]}let s=q[N*H+2*H];for(let k=0;k<H;k++)s+=Math.max(0,hidden[k])*q[N*H+H+k];return Math.max(-4,Math.min(4,s))}
function tokenize(text){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...other(r.text));continue}const sf=syllableFeatures(r.text),z=model.boundary(r.text,sf);for(let t=0;t<z.length;t++)z[t]-=cfg.threshold;const g=geometry(r.text,z,sf.sy);let a=0;for(let t=1;t<z.length;t++){let score=z[t];if(Number.isFinite(score)&&Math.abs(score)<cfg.gate&&cfg.refLambda>0)score+=cfg.refLambda*delta(vector(r.text,z,sf.sy,g,t,f));if(score>0){out.push(r.text.slice(a,t));a=t}}out.push(r.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}return{boundary:model.boundary,tokenize}}
let m;export function tokenize(t){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url));m=createModel(JSON.parse(read('result.json')),read('weights.bin'),read('ref.bin'))}return m.tokenize(t)}
""")
 cfg=json.load(open(src/'result.json'));cfg.update(hidden=H,aux=aux,epoch=ep,refLambda=1,gate=3);(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
