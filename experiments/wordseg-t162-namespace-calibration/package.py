from pathlib import Path
import shutil,json,re
P=Path(__file__).resolve().parent;W=P.parent
src=W/'payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2'
dest=P/'candidate'
shutil.copytree(src,dest,dirs_exist_ok=True)
cfg=json.loads((dest/'result.json').read_text())
factors=json.loads((P/'training-aggregate.json').read_text())['factorsQ6']
cfg['factorsQ6']=factors
(dest/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
p=dest/'base/runtime.mjs';s=p.read_text()
old='const w=i=>c[(a[i>>>2]>>>((i&3)<<1))&3];'
new='const tab=Int16Array.from(model.factorsQ6.flatMap(f=>Array.from(c,v=>f*v)));const w=(i,j)=>tab[(j<<2)+((a[i>>>2]>>>((i&3)<<1))&3)];'
assert old in s
s=s.replace(old,new)
# transform w(h(...)) into w(h(...), ns) using balanced brackets; h has simple expression args.
s,n=re.subn(r'w\(h\(([^,]+),([^,()]+)(?:,p)?\)\)',r'w(h(\1,\2),\2)',s) if False else (s,0)
# Explicitly parse each call, capture h() arguments by top-level commas.
out='';pos=0
while True:
 i=s.find('w(h(',pos)
 if i<0:out+=s[pos:];break
 out+=s[pos:i]
 j=i+4;depth=0;pieces=[];start=j
 while True:
  ch=s[j]
  if ch=='(':depth+=1
  elif ch==')':
   if depth==0:pieces.append(s[start:j]);break
   depth-=1
  elif ch==',' and depth==0:pieces.append(s[start:j]);start=j+1
  j+=1
 assert s[j+1]==')' and len(pieces)>=2
 out+=s[i:j+1]+','+pieces[1]+')'
 pos=j+2;n+=1
assert n==18,n
out=out.replace('z*model.scale+model.bias','z*(model.scale/64)+model.bias')
p.write_text(out)
size=lambda d:sum(x.stat().st_size for x in d.rglob('*') if x.is_file())
print('base',size(src),'calibrated',size(dest))
assert size(dest)<=60219
