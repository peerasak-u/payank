import pathlib,os,json,shutil
P=pathlib.Path(__file__).resolve().parent;T=pathlib.Path(os.environ['T48_PACKAGE'])
runtime="""import fs from'node:fs';import{createNeural}from'./neural-runtime.mjs';import{createModel as primary}from'./base/runtime.mjs';import{runs,syllableFeatures}from'./base/syllable-features.mjs';import{other}from'./base/rules.mjs';import{learnedPost}from'./learned-abbr.mjs';
export function createModel(cfg,bytes,meta,baseCfg=null,baseBytes=null){const net=createNeural(meta,bytes),base=baseBytes?primary(baseCfg,baseBytes):null;
 function scores(text){const sf=syllableFeatures(text),z=net.boundary(text,sf),b=base?base.boundary(text,sf):null;if(b)for(let i=0;i<b.length;i++)b[i]-=baseCfg.threshold;return{z,b}}
 function tokenize(text){const out=[];for(const r of runs(text)){if(!r.thai){out.push(...other(r.text));continue}const{z,b}=scores(r.text);let a=0;for(let i=1;i<z.length;i++){let s=z[i];if(b&&cfg.mix<1)s=Math.abs(b[i])<cfg.gate?(1-cfg.mix)*b[i]+cfg.mix*z[i]:b[i];if(s>cfg.threshold){out.push(r.text.slice(a,i));a=i}}out.push(r.text.slice(a))}return /[.ฯ]/u.test(text)?learnedPost(out):out}return {scores,tokenize}}
let m;export function tokenize(t){if(!m){const read=f=>fs.readFileSync(new URL(f,import.meta.url)),c=JSON.parse(read('result.json'));m=createModel(c,read('neural.bin'),JSON.parse(read('neural.json')),c.mix<1?JSON.parse(read('primary.json')):null,c.mix<1?read('primary.bin'):null)}return m.tokenize(t)}
"""
for f in sorted(P.glob('*-ep*.bin')):
 if not f.with_suffix('.json').exists():continue
 d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);(d/'weights.bin').unlink()
 for n in ['neural-runtime.mjs','neural-features.mjs']:shutil.copyfile(P/n,d/n)
 shutil.copyfile(f,d/'neural.bin');shutil.copyfile(f.with_suffix('.json'),d/'neural.json');(d/'runtime.mjs').write_text(runtime);(d/'result.json').write_text(json.dumps({'threshold':0.,'mix':1.,'gate':8.},separators=(',',':'))+'\n')
