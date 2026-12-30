import {load,manifest,verify} from './model.mjs';
const args=process.argv.slice(2),id=args.find(x=>x.startsWith('--model='))?.slice(8)||manifest.dev.selected,text=args.filter(x=>!x.startsWith('--model=')).join(' ');
verify();const m=load(id),tokens=m.predict(text);let off=0;const ranges=tokens.map(text=>{let start=off;off+=text.length;return {text,start,end:off}});if(tokens.join('')!==text)throw Error('non-lossless');
console.log(JSON.stringify({model:id,tokens,ranges},null,2))
