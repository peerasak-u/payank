import fs from'node:fs';import {createHash}from'node:crypto';
import {syllableFeatures,runs,legal} from '../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import {nativeIndicFeatures as old} from './native-indic.mjs';
import {nativeIndicFeatures as fast,prepareNativeIndic} from './native-indic-fast.mjs';
const rows=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse),P=JSON.parse(fs.readFileSync('partition-private.json')),external=fs.readFileSync('../t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const texts=[...P.fit.map(i=>rows[i].text),...P.held.map(i=>rows[i].text),...external.map(x=>x.text)];
let seed=20261238; const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const chars='กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮะัาำิีึืฺุูเแโใไๅ็่้๊๋์ํ๎';
for(let i=0;i<1000;i++){let s='';for(let j=0,L=2+Math.floor(rand()*30);j<L;j++)s+=chars[Math.floor(rand()*chars.length)];texts.push(s)}
let count=0;
for(const text of texts)for(const rr of runs(text)){if(!rr.thai)continue;const {sy}=syllableFeatures(rr.text);let prep=prepareNativeIndic(rr.text,sy);for(let i=0;i<sy.length;i++)for(let t=sy[i].start;t<sy[i].end;t++){if(!t||!legal(rr.text,t))continue;let a=old(rr.text,t,sy,i),b=fast(rr.text,t,sy,i,prep);if(a.some((x,j)=>x!==b[j]))throw Error('feature mismatch');count++}}
const pkgs=[];
for(const arm of ['base41','indic81']){
 const root='./package-'+arm+'/',oldmod=await import(root+'node-loader.mjs'),opt=await import(root+'runtime-fast.mjs');
 for(const t of texts){if(JSON.stringify(oldmod.tokenize(t))!==JSON.stringify(opt.tokenize(t))||opt.tokenize(t).join('')!==t)throw Error('tokenization parity')}
 const files={};for(const f of ['features-fast.mjs','native-indic-fast.mjs','runtime-fast.mjs'])files[f]=createHash('sha256').update(fs.readFileSync(root+f)).digest('hex');
 pkgs.push({arm,exactTokenization:texts.length,files});
}
console.log(JSON.stringify({exactFeaturePositions:count,exactTokenization:texts.length,fuzzTexts:1000,pkgs},null,2))
