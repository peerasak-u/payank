import fs from'node:fs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const gate=J('annotation-aggregate.json');if(!gate.pass)throw Error('strict/partial cohort gate');
const r=read('short-train-private.jsonl'),old=J('../T446-capacity-ceiling/rows-private.json'),raw=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),oldText=old.map(x=>JSON.parse(raw[x.i]).text.normalize('NFC')).join('\0'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,types=new Set,support=[];
for(const a of ['A','B','C','D']){const te=r.filter(x=>x.author===a&&x.strict),tr=r.filter(x=>x.author!==a),roots=new Set(te.map(x=>x.root)),trRoot=new Set(tr.map(x=>x.root));if([...roots].some(x=>trRoot.has(x)))throw Error('root leak');
 const t=oldText+'\0'+tr.map(x=>x.text.normalize('NFC')).join('\0'),u=new Set;let n=0;
 for(const x of te){if(x.shortTokens.join('')!==x.text)throw Error('strict');for(const p of x.shortTokens)if(p.length>=7&&thai.test(p)&&!t.includes(p.normalize('NFC'))){n++;u.add(p.normalize('NFC'));types.add(p.normalize('NFC'))}}
 support.push({held:a,strictRows:te.length,strictRoots:roots.size,longRawOOV:n,distinctOOVTypes:u.size,newFitTrusted:tr.reduce((n,x)=>n+x.trustedPositions.length,0)});
}
const total=support.reduce((n,x)=>n+x.longRawOOV,0),pass=total>=60&&types.size>=15&&support.every(x=>x.strictRows>=20&&x.strictRoots>=10&&x.longRawOOV>=12);
const result={scope:'synthetic strict support audit only, no prediction; original FIT plus three authors raw substring novelty',support,pooledLongOOV:total,distinctLongTypes:types.size,pass};
fs.writeFileSync('long-oov-support-aggregate.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(result);
