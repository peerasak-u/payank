/**
 * Independent, fail-closed T116 post-adjudication gate.
 * Usage (from payank-t77-wiki-focus):
 *   PAYANK_WORKDIR=/path/to/payank node strict-post-gate.mjs
 * Optional: STRICT_OUTPUT_PREFIX=quality-strict
 * Reads dataset-final-private.jsonl + independent A/B/C reviews and third-map.
 * Never reads old labels, benchmark, model outputs, or the ordinary adjudicated
 * dataset; reconstructs final labels itself. Writes PREFIX-train-private.jsonl,
 * PREFIX-quarantine-private.jsonl and PREFIX-aggregate.json. Input files unchanged.
 * Publication: only aggregate output; private outputs contain raw train text.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const base = process.env.PAYANK_WORKDIR || '<PAYANK_WORKDIR>';
const {runs,legal} = await import(pathToFileURL(path.join(base,'arena-t25-nodict-contrast/package/base/syllable-features.mjs')));
const pre = process.env.STRICT_OUTPUT_PREFIX || 'quality-strict';
const read = p => fs.readFileSync(p,'utf8');
const json = p => JSON.parse(read(p));
const lines = p => read(p).split(/\r?\n/).filter(Boolean).map(JSON.parse);
const assert=(x,m)=>{if(!x) throw new Error(m)};
const union=(a,b)=>new Set([...a,...b]);
const xor=(a,b)=>new Set([...a].filter(x=>!b.has(x)).concat([...b].filter(x=>!a.has(x))));
const subset=(a,b)=>[...a].every(x=>b.has(x));
const eq=(a,b)=>a.size===b.size&&subset(a,b);
const sorted=s=>[...s].sort((a,b)=>a-b);
const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const common=(a,b)=>new Set([...a].filter(x=>b.has(x)));
const counters={};
const count=(k,n=1)=>{counters[k]=(counters[k]||0)+n};
const cutTokens = (text,cuts)=>{
  let p=0;
  const out=[];
  for(const q of sorted(cuts)){assert(Number.isInteger(q)&&q>p&&q<=text.length,'invalid cut');out.push(text.slice(p,q));p=q}
  assert(p===text.length,'missing final cut');
  return out;
};
function parse(s,text) {
  assert(typeof s==='string','missing annotation');
  const ts=s.split('|');
  assert(ts.length&&ts.every(Boolean),'empty token');
  assert(ts.join('')===text,'reconstruction mismatch');
  assert(ts.every(x=>!(/\p{White_Space}/u.test(x)&&/\P{White_Space}/u.test(x))),'mixed whitespace');
  let p=0;const cuts=new Set;
  for(const x of ts){p+=x.length; cuts.add(p)}
  // Do not permit splitting a surrogate pair or whitespace run.
  for(const q of cuts) {
    if(q===text.length)continue;
    const a=text.charCodeAt(q-1),b=text.charCodeAt(q);
    assert(!(a>=0xD800&&a<=0xDBFF&&b>=0xDC00&&b<=0xDFFF),'split surrogate');
    assert(!(/\p{White_Space}/u.test(text[q-1])&&/\p{White_Space}/u.test(text[q])),'split whitespace run');
    // Orthographic Thai legality is handled below, not by a general grapheme
    // heuristic. For all other scripts, a following combining mark cannot be
    // a separate independent token.
    assert(!/\p{M}/u.test(text.slice(q,q+2).match(/^./u)?.[0]??''),'split combining mark');
  }
  return {ts,cuts};
}
function annotation(v,text,prohibited) {
  assert(v&&['high','uncertain'].includes(v.confidence),'missing/bad review confidence');
  const s=parse(v.short,text),l=parse(v.long,text);
  assert(subset(l.cuts,s.cuts),'not nested');
  assert([...union(s.cuts,l.cuts)].every(x=>!prohibited.has(x)),'illegal orthographic cut');
  return {s:s.cuts,l:l.cuts,confidence:v.confidence};
}
function grammar(text){
  const grapheme=new Intl.Segmenter('und',{granularity:'grapheme'});const egc=new Set([...grapheme.segment(text)].map(x=>x.index));egc.add(text.length);
  const prohibited=new Set, positions=new Set;
  for(const r of runs(text)) {
    if(!r.thai)continue;
    for(let i=1;i<r.text.length;i++){
      (legal(r.text,i)&&egc.has(r.start+i)?positions:prohibited).add(r.start+i);
    }
  }
  for(let i=1;i<text.length;i++)if(!egc.has(i))prohibited.add(i);
  return {positions,prohibited};
}
function loadSide(side) {
  const m=new Map;
  for(let i=1;i<=6;i++)for(const r of lines('review-'+side+i+'.jsonl')){
    assert(r.reviewId&&!m.has(r.reviewId),'duplicate reviewer id');m.set(r.reviewId,r);
  }
  return m;
}
const a=loadSide('a'),b=loadSide('b');
const thirdMap={...json('third-map-private.json'),...json('random-audit-map-private.json'),...json('long-third-map-private.json')};
const c=new Map;
for(const f of fs.readdirSync('.').filter(f=>/^(?:third-review-.*|long-third-review-.*|random-audit-review)\.jsonl$/.test(f))) {
  for(const r of lines(f)){
    assert(hasOwn(thirdMap,r.reviewId),'unmapped third review');
    const target=thirdMap[r.reviewId];
    assert(!c.has(target),'duplicate third review');c.set(target,r);
  }
}
assert(c.size===Object.keys(thirdMap).length,'missing third reviews');
const rows=lines('dataset-final-private.jsonl');
const seen=new Set, out=[], rejected=[];
for(const r of rows){
  assert(typeof r.id==='string'&&!seen.has(r.id),'duplicate/missing dataset id');seen.add(r.id);
  count('candidateRows');
  try {
    assert(r.partition==='train','non-training row');
    assert(typeof r.text==='string'&&r.text.length>0,'missing text');assert(crypto.createHash('sha256').update(r.text).digest('hex')===r.textSha256,'raw hash mismatch');
    const {positions,prohibited}=grammar(r.text), n=positions.size;
    const ar=annotation(a.get(r.id),r.text,prohibited);
    const br=annotation(b.get(r.id),r.text,prohibited);
    assert(ar.confidence==='high'&&br.confidence==='high','uncertain A/B');
    let s=ar.s,l=ar.l,sm=xor(ar.s,br.s),lm=xor(ar.l,br.l);
    // Baseline mask validation, including differences in non-Thai runs.
    for(const p of union(sm,lm))assert(Number.isInteger(p)&&p>0&&p<r.text.length&&!prohibited.has(p),'illegal mask');
    if(c.has(r.id)){
      count('thirdRows');
      const cr=annotation(c.get(r.id),r.text,prohibited);
      assert(cr.confidence==='high','third uncertain');
      // Resolve only if C independently endorses the entire nested S/L pair.
      // A mixed pair, even if each criterion is independently plausible,
      // cannot establish the same complete contextual reading.
      const agreesA=eq(cr.s,ar.s)&&eq(cr.l,ar.l);
      const agreesB=eq(cr.s,br.s)&&eq(cr.l,br.l);
      if(agreesA||agreesB)count('thirdExactPair');else count('thirdNonExactPair');
      // Exact pair agreement alone does not demonstrate identical interpretation.
      // Preserve every disputed cut from any independent review; no majority clearing.
      sm=union(sm,xor(ar.s,cr.s));lm=union(lm,xor(ar.l,cr.l));

    } else if(sm.size||lm.size) count('disagreementWithoutThird');
    // Detect every possible cross-criterion violation from alternative
    // boundaries: e.g. a stable L cut with competing S no-cut, or a stable S
    // no-cut with competing L cut. Mask both tasks, not only the offending L.
    const smBefore=new Set(sm), lmBefore=new Set(lm);
    for(const p of union(smBefore,lmBefore)){
      const sCanBeNo=!s.has(p)||smBefore.has(p);
      const lCanBeYes=l.has(p)||lmBefore.has(p);
      if(sCanBeNo&&lCanBeYes){sm.add(p);lm.add(p)}
    }
    assert(subset(l,s),'unresolved nested contradiction');
    for(const p of union(sm,lm))assert(!prohibited.has(p)&&p>0&&p<r.text.length,'illegal final mask');
    const sn=common(sm,positions).size,ln=common(lm,positions).size;
    // 85% stable legal Thai positions; no broad interpretation of the tiny
    // exception. For n<=10, permit <=2 uncertain legal positions, but never
    // retain a task that has no legal supervised position.
    function enough(m){return n>0&&n-m>0&&((n-m)/n>=.85||(n<=10&&m<=2))}
    // Drop the whole row if either task falls below the threshold (more
    // conservative than maintaining a separately unsupervised task).
    assert(enough(sn)&&enough(ln),'insufficient legal supervision');
    const tokens=cutTokens(r.text,s),longTokens=cutTokens(r.text,l);
    annotation({short:tokens.join('|'),long:longTokens.join('|'),confidence:'high'},r.text,prohibited);
    const status=sm.size||lm.size?'partial':'exact';
    out.push({...r,tokens,longTokens,short:tokens.join('|'),long:longTokens.join('|'),
      maskPositions:sorted(sm),shortMaskPositions:sorted(sm),longMaskPositions:sorted(lm),
      legalPositions:n,reviewStatus:status});
    count('accepted');count(status);count('shortMaskLegal',sn);count('longMaskLegal',ln);
    count('shortMaskAll',sm.size);count('longMaskAll',lm.size);count('nonThaiMaskPositions',[...union(sm,lm)].filter(p=>!positions.has(p)).length);
  } catch(e) {
    rejected.push({id:r.id,reason:e.message});
    count('quarantined');count('reject:'+e.message);
  }
}
assert(out.length+rejected.length===rows.length,'accounting mismatch');
const result={scope:'Independent strict T116 gate: no majority-clearing of A/B/C disagreement; EGC/Thai legal cuts, exact raw hash and per-task legal mask budgets. Training only.',counts:counters,accepted:out.length,quarantined:rejected.length};
const writeLines=(name,rs)=>fs.writeFileSync(name,rs.map(r=>JSON.stringify(r)).join('\n')+(rs.length?'\n':''));
writeLines(pre+'-train-private.jsonl',out);
writeLines(pre+'-quarantine-private.jsonl',rejected);
fs.writeFileSync(pre+'-aggregate.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
