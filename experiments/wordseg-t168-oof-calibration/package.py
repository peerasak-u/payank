import pathlib,json,shutil
P=pathlib.Path.cwd();W=P.parent;src=W/'payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2'
cal=json.load(open(P/'calibration-aggregate.json'))['models']
block="""const g0=w(h(p,0))+w(h(x[k],1,p));
let g1=0;for(let j=1;j<5;j++)g1+=w(h(x[k+j],j+1,p));
const g2=w(h(x[k+5],6,p))+w(h(a,7))+w(h(b,8))+w(h(b,9,p));
const g3=w(h(a+(shape<<13),10))+w(h(b+(shape<<14),11))+w(h(b+(u<<14),12))+w(h(a+(u<<13),13));
const g4=w(h(prev,14,p))+w(h(next,15,p))+w(h(a+(l<<13),16))+w(h(a+(rr<<13),17))+w(h(b+(l<<14),18))+w(h(b+(rr<<14),19))+w(h(b+(bl<<14),20));
let lv=0,rv=0,g5=0,g6=0;
for(let j=1;j<=5;j++){
lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;
rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;
g5+=w(h(lv,21+(j-1)*2));g6+=w(h(rv,22+(j-1)*2));
}
let z=(g0+g1+g2+g3+g4+g5+g6)*model.scale+model.bias;
if(Math.abs(z-model.threshold)<=1.2)z+=residual([g0*model.scale/Math.sqrt(2),g1*model.scale/2,g2*model.scale/2,g3*model.scale/2,g4*model.scale/Math.sqrt(7),g5*model.scale/Math.sqrt(5),g6*model.scale/Math.sqrt(5)]);
out[t]=z;"""
for kind in ['zero','linear','mlp']:
 d=P/'packages'/kind;shutil.copytree(src,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text();i=s.index('let z=w(h(p,0));');j=s.index('out[t]=z*model.scale+model.bias;',i)+len('out[t]=z*model.scale+model.bias;')
 if kind=='zero':fn='const residual=x=>0;\n'
 elif kind=='linear':
  r=cal[kind];w=r['w'];fn='const rw='+json.dumps(w['codes'],separators=(',',':'))+'.map(v=>v*'+str(w['scale'])+');\nconst residual=x=>.8*Math.tanh(x.reduce((s,v,i)=>s+v*rw[i],'+str(r['b'][0])+'));\n'
 else:
  r=cal[kind];a,b=r['w1'],r['w2'];fn='const rw1='+json.dumps(a['codes'],separators=(',',':'))+'.map(r=>r.map(v=>v*'+str(a['scale'])+'));\nconst rw2='+json.dumps(b['codes'],separators=(',',':'))+'.map(v=>v*'+str(b['scale'])+');\nconst rb1='+json.dumps(r['b1'],separators=(',',':'))+';\nconst residual=x=>{let z='+str(r['b2'][0])+';for(let j=0;j<8;j++){let h=rb1[j];for(let i=0;i<7;i++)h+=x[i]*rw1[i][j];z+=Math.max(h,0)*rw2[j]}return .8*Math.tanh(z)};\n'
 s=s[:i]+block+s[j:];p.write_text(fn+s)
