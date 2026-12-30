import {load,manifest,verify} from './model.mjs';
const args=process.argv.slice(2),id=args.find(x=>x.startsWith('--model='))?.slice(8)||manifest.selected,text=args.filter(x=>!x.startsWith('--model=')).join(' ');
verify();const model=load(id),tokens=model.tokenize(text);if(tokens.join('')!==text)throw Error('nonlossless');console.log(JSON.stringify({model:id,tokens,ranges:model.segment(text)},null,2))
