import{groups}from'./examples.mjs';
const $=id=>document.getElementById(id), max=12000;
const models=new Map,loaders={t23:()=>import('./t23/browser-loader.mjs'),t25:()=>import('./t25/browser-loader.mjs'),t131:()=>import('./compact/browser-loader.mjs'),t171:()=>import('./compact/browser-loader.mjs')};
const notes={t131:"T131 · ค่าเริ่มต้น · 42,587 B (Node) / 53,194 B (browser assets) · ไม่ใช้รายการตัวย่อคงที่",t171:"T171 · รุ่นเล็ก · 36,777 B (Node) / 47,384 B (browser assets) · ไม่ใช้รายการตัวย่อคงที่",t23:'T23 ใช้ตัวย่อที่กำหนดไว้ 30 รายการ ไม่ใช่ dictionary คำทั่วไป',t25:'T25 ไม่ใช้รายการตัวย่อคงที่ ใช้ classifier จากรูปสะกดแทน'};
let model=null,version=0,timer,composition=false,output=[],lastInput=null,copyTimer;
export async function getModel(id){if(!models.has(id)){const p=loaders[id]().then(m=>m.load(id)).catch(e=>{models.delete(id);throw e});models.set(id,p)}return models.get(id)}
function status(message,kind=''){$('status').textContent=message;$('status').className='status '+kind}
function setButtons(ready){for(const id of ['copy-pipe','copy-json'])$(id).disabled=!ready}
function resetDetails(){$('detail').textContent='แตะคำเพื่อดูตำแหน่งในข้อความต้นฉบับ'}
function render(){const text=$('input').value;$('chars').textContent=text.length.toLocaleString()+' UTF-16 units';
 output=[];lastInput=null;setButtons(false);resetDetails();$('elapsed').textContent='—';$('counts').textContent='';
 if(text.length>max){$('tokens').textContent='ข้อความยาวเกิน 12,000 UTF-16 units กรุณาแบ่งเป็นช่วงสั้นลง (ข้อความต้นฉบับยังอยู่ครบ)';return}
 if(!model){$('tokens').textContent='กำลังเตรียมโมเดล…';return}
 if(!text){$('tokens').textContent='พิมพ์หรือวางข้อความเพื่อเริ่มต้น';return}
 try{const start=performance.now();const tokens=model.tokenize(text);const elapsed=performance.now()-start;if(tokens.join('')!==text)throw Error('roundtrip mismatch');
  let offset=0,words=0,thai=0;const frag=document.createDocumentFragment();
  for(const token of tokens){const from=offset;offset+=token.length;const to=offset;
   if(/^\s+$/u.test(token)){const e=document.createElement('span');e.className='space-token';e.textContent=token;frag.append(e);if(token.includes('\n')){const line=document.createElement('span');line.className='break';frag.append(line)}continue}
   const e=document.createElement('button');e.type='button';const th=/[ก-๙]/u.test(token);e.className='token'+(th?'':' other');e.textContent=token;e.setAttribute('aria-pressed','false');e.dataset.start=from;e.dataset.end=to;
   e.addEventListener('click',()=>{document.querySelectorAll('.token[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed','false'));e.setAttribute('aria-pressed','true');$('detail').textContent=token+' · UTF-16 ['+from+', '+to+') · '+[...token].length+' code points'});
   frag.append(e);words++;thai+=th?1:0;
  }
  $('tokens').replaceChildren(frag);$('elapsed').textContent=elapsed.toFixed(2)+' ms · browser';$('counts').textContent=words+' tokens · '+thai+' Thai · lossless ✓';
  output=tokens;lastInput=text;setButtons(true);status('ประมวลผลบนเครื่อง','ready');
 }catch(e){status('Runtime error','error');$('tokens').textContent='ไม่สามารถตัดคำข้อความนี้ได้: '+String(e.message)}
}
function schedule(){clearTimeout(timer);if(!composition)timer=setTimeout(render,95)}
async function switchModel(){const v=++version,id=$('model').value;model=null;setButtons(false);$('model-note').textContent=notes[id];$('speed-test').disabled=true;$('speed-result').textContent='ใช้ตัวอย่างที่เขียนขึ้นบนหน้านี้ ไม่ใช่ชุด 100 ประโยคด้านบน';status('กำลังโหลด '+id.toUpperCase()+'…');render();
 try{const m=await getModel(id);if(v!==version)return;model=m;status('ประมวลผลบนเครื่อง','ready');$('speed-test').disabled=false;render()}
 catch(e){if(v!==version)return;status('โหลดโมเดลไม่สำเร็จ','error');$('tokens').textContent='ลองโหลดหน้าใหม่: '+e.message}
}
function setText(t){$('input').value=t;render()}
function copyFeedback(s){$('copy-status').textContent=s;clearTimeout(copyTimer);copyTimer=setTimeout(()=>$('copy-status').textContent='',2500)}
async function clipboard(text){try{await navigator.clipboard.writeText(text);copyFeedback('คัดลอกแล้ว ✓')}catch{const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();copyFeedback(ok?'คัดลอกแล้ว ✓':'คัดลอกไม่สำเร็จ')}}
const all=groups.flatMap(g=>g.items);$('example-count').textContent='· '+all.length+' ข้อ';
groups.forEach((g,i)=>{const o=document.createElement('option');o.value=i;o.textContent=g.name+' ('+g.items.length+')';$('group').append(o)});
function examples(){const g=groups[Number($('group').value)];const frag=document.createDocumentFragment();g.items.forEach((text,i)=>{const b=document.createElement('button');b.className='example';b.type='button';const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');b.append(n,document.createTextNode(text));b.addEventListener('click',()=>setText(text));frag.append(b)});$('examples').replaceChildren(frag)}
$('input').addEventListener('compositionstart',()=>{composition=true;clearTimeout(timer)});$('input').addEventListener('compositionend',()=>{composition=false;schedule()});$('input').addEventListener('input',schedule);
$('model').addEventListener('change',switchModel);$('clear').addEventListener('click',()=>{setText('');$('input').focus()});
$('copy-pipe').addEventListener('click',()=>{if(lastInput!==$('input').value)render();if(lastInput===$('input').value)clipboard(output.join('|'))});$('copy-json').addEventListener('click',()=>{if(lastInput!==$('input').value)render();if(lastInput===$('input').value)clipboard(JSON.stringify(output))});$('copy-input').addEventListener('click',()=>clipboard($('input').value));
$('group').addEventListener('change',examples);$('load-group').addEventListener('click',()=>setText(groups[Number($('group').value)].items.join('\n')));$('copy-group').addEventListener('click',()=>clipboard(groups[Number($('group').value)].items.join('\n')));$('copy-all').addEventListener('click',()=>clipboard(all.join('\n')));
$('speed-test').addEventListener('click',async()=>{if(!model)return;const m=model,v=version,id=$('model').value;$('speed-test').disabled=true;$('speed-result').textContent='กำลังวัด…';const sample=Array.from({length:100},(_,i)=>all[i%all.length]);const n=sample.reduce((a,s)=>a+s.length,0);
 await new Promise(r=>setTimeout(r,30));try{for(const s of sample)m.tokenize(s);const times=[];for(let i=0;i<7;i++){const t=performance.now();for(const s of sample)m.tokenize(s);times.push(performance.now()-t);await new Promise(r=>setTimeout(r,0))}if(v!==version)return;times.sort((a,b)=>a-b);$('speed-result').textContent=id.toUpperCase()+' · median '+times[3].toFixed(2)+' ms / 100 ประโยค ('+n.toLocaleString()+' UTF-16 units) · '+Math.round(100000/Math.max(.001,times[3])).toLocaleString()+' ประโยค/วินาที · ไม่รวมโหลดโมเดล'}catch(e){if(v===version)$('speed-result').textContent='ทดสอบไม่สำเร็จ: '+e.message}finally{if(v===version)$('speed-test').disabled=false}});
examples();switchModel();
