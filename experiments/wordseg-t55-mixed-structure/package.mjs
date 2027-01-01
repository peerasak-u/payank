import fs from 'node:fs';import path from 'node:path';
const P=path.dirname(new URL(import.meta.url).pathname),T=process.env.T48_PACKAGE||path.resolve(P,'../payank-t48-runtime-trim/packages/f32');
const code=fs.readFileSync(P+'/mixed-rules.mjs','utf8').split('export function makeOther')[0];
const options={web:'[web]',numbers:'[versions]',combo:'[web,versions]',file:'[web,versions,file]'};
for(const [v,parts]of Object.entries(options)){const d=P+'/packages/'+v;fs.cpSync(T,d,{recursive:true});fs.writeFileSync(d+'/base/rules.mjs',code+"const pattern=new RegExp([..."+parts+",ordinary].join('|'),'gsu');\nexport const other=s=>s.match(pattern)||[];\n")}
