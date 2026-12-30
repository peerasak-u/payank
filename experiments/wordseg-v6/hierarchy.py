"""Add a trainable syllable-sequence context branch to the character CNN.
Same data and independent dev, not a hard syllable boundary constraint.
"""
from pathlib import Path
import sys
w=Path(sys.argv[1])
p=w/'train.py';s=p.read_text()
s=s.replace("if mode in ('dilated','dilated-joint'):","if mode in ('dilated','dilated-joint','dilated-syhier'):",1)
s=s.replace("self.proj=nn.Linear(128,48)","self.proj=nn.Linear(160 if mode=='dilated-syhier' else 128,48)\n   if mode=='dilated-syhier':\n    self.sy_init=nn.Conv1d(16,32,3,padding=1)\n    self.sy_blocks=nn.ModuleList([nn.Conv1d(32,32,3,padding=d,dilation=d) for d in (1,2,4,8)])")
s=s.replace("if self.mode in ('dilated','dilated-joint'):","if self.mode in ('dilated','dilated-joint','dilated-syhier'):")
s=s.replace("u=F.relu(self.proj(torch.cat((v,h),-1)))","""if self.mode=='dilated-syhier':
   valid=x[:,:,0]!=0
   starts=(x[:,:,4]==1)&valid
   starts[:,0]=valid[:,0]
   ix=torch.cumsum(starts.long(),dim=1)-1
   ix=ix.clamp(min=0)
   # One syllable ID per sequence position. Padding never creates a syllable.
   n=int(ix.max().item())+1
   ids=torch.zeros((x.size(0),n),dtype=torch.long,device=x.device)
   ids.scatter_add_(1,ix,torch.where(starts,x[:,:,3],0))
   sh=F.relu(self.sy_init(self.syllable(ids).transpose(1,2).contiguous()))
   exists=torch.arange(n,device=x.device).unsqueeze(0)<=ix.max(1).values.unsqueeze(1)
   sh=sh*exists.unsqueeze(1)
   for layer in self.sy_blocks:sh=(sh+F.relu(layer(sh))*.5)*exists.unsqueeze(1)
   context=sh.transpose(1,2).gather(1,ix.unsqueeze(-1).expand(-1,-1,32))*valid.unsqueeze(-1)
   u=F.relu(self.proj(torch.cat((v,h,context),-1)))
  else:u=F.relu(self.proj(torch.cat((v,h),-1)))""")
p.write_text(s)
p=w/'runtime.mjs';s=p.read_text()
# Reuse cached conv kernels if available. V5 char branch untouched.
needle="function logitsFromFeatures(x,n){"
replacement="""const hier=cfg.mode==='dilated-syhier',syInit=hier?transposeConv(w['sy_init.weight'],32,16,3):null,
 syBlocks=hier?Array.from({length:4},(_,l)=>transposeConv(w['sy_blocks.'+l+'.weight'],32,32,3)):null;
 function syllableContext(x,n){
  const assign=new Int32Array(n).fill(-1),ids=[];let j=-1;
  for(let t=0;t<n;t++){const at=t*FEATURES;if(!x[at])continue;if(t===0||x[at+4]===1||j<0){ids.push(x[at+3]);j++}assign[t]=j}
  const C=ids.length;if(!C)return new Float32Array(n*32);
  const e=new Float32Array(C*16);for(let i=0;i<C;i++)embed(w['syllable.weight'],ids[i],16,e,i*16);
  let h=new Float32Array(C*32);conv(e,C,16,32,3,syInit,w['sy_init.bias'],h,32,0);
  for(let l=0;l<4;l++){const q=new Float32Array(C*32);conv(h,C,32,32,3,syBlocks[l],w['sy_blocks.'+l+'.bias'],q,32,0,2**l);for(let i=0;i<q.length;i++)q[i]=Math.fround(h[i]+.5*q[i]);h=q}
  const out=new Float32Array(n*32);for(let t=0;t<n;t++)if(assign[t]>=0)out.set(h.subarray(assign[t]*32,assign[t]*32+32),t*32);return out;
 }
 function logitsFromFeatures(x,n){"""
assert needle in s;s=s.replace(needle,replacement)
s=s.replace("const out=new Float32Array(n),pr=w['proj.weight']", "const sy=hier?syllableContext(x,n):null,PDIM=64+HOUT+(hier?32:0);\n  const out=new Float32Array(n),pr=w['proj.weight']")
s=s.replace("let a=o*(64+HOUT),s=bias[o];","let a=o*PDIM,s=bias[o];")
s=s.replace("for(let i=0;i<HOUT;i++)s+=pr[a+64+i]*h[ht+i];", "for(let i=0;i<HOUT;i++)s+=pr[a+64+i]*h[ht+i];if(hier)for(let i=0;i<32;i++)s+=pr[a+64+HOUT+i]*sy[t*32+i];")
p.write_text(s)
