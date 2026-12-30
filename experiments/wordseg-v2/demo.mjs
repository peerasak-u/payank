import {load,manifest,verify} from './model.mjs';
const args=process.argv.slice(2);
const id=args.find(x=>x.startsWith('--model='))?.slice(8)||manifest.development.selected;
const input=args.filter(x=>!x.startsWith('--model=')).join(' ');if(!input)throw Error('Supply Thai text');
verify();const m=load(id),p=m.predict(input);if(p.join('')!==input)throw Error('not lossless');
let end=0;const ranges=p.map(text=>{let start=end;end+=text.length;return {text,start,end}});
console.log(JSON.stringify({model:id,tokens:p,ranges},null,2));
