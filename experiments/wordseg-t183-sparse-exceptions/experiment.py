import numpy as np, pathlib as P, json, collections, math, struct, shutil, hashlib
root=P.Path.cwd(); old=root.parent/'payank-t176-eight-level-qat'; mat=root.parent/'payank-t170-social-budget/new-private.u32'
H=1<<18; cap=60219; L=1<<23; M=4096
rows=np.memmap(mat,dtype='<u4',mode='r').reshape(-1,43)
assert rows.shape==(375138,43) and hashlib.sha256(mat.read_bytes()).hexdigest()=='b88551e1546fff3956e0ce5f3811135c2c546baeb0cb23a5fffc29f18148d497'
idx=(rows[:,2:33]& (H-1)).astype(np.int32)
gold=np.asarray(rows[:,0],dtype=bool)
sel=np.arange(len(rows))%10!=0
count=np.bincount(idx[sel].ravel(),minlength=H)
def rans(c):
    count=np.bincount(c,minlength=4); target=count*M/len(c); freq=np.maximum(1,np.floor(target)).astype(int)
    while sum(freq)<M:freq[np.argmax(target-freq)]+=1
    while sum(freq)>M:freq[max((i for i in range(4)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
    cum=np.cumsum(freq)-freq; state=L; z=bytearray()
    fs=list(map(int,freq)); cs=list(map(int,cum))
    for s in reversed(c.tolist()):
        fr=fs[s]; limit=((L>>12)<<8)*fr
        while state>=limit:z.append(state&255);state>>=8
        state=(state//fr)*M+state%fr+cs[s]
    return fs,state,bytes(reversed(z))
def varint(v):
    out=bytearray()
    while v>=128:out.append((v&127)|128);v>>=7
    out.append(v);return out
def margins(w, scale,bias):return (w[idx].sum(axis=1).astype(np.float64)*scale+bias).astype(np.float32)
def metric(z,t):
    dd=z[~sel]-t[~sel]; pred=z[~sel]>-.3; y=gold[~sel]; tp=int(np.sum(pred&y));fp=int(np.sum(pred&~y));fn=int(np.sum(~pred&y))
    return dict(rmse=float(np.sqrt(np.mean(dd*dd))),teacherAgreement=float(np.mean(pred==(t[~sel]>-.3))),boundaryF1=2*tp/(2*tp+fp+fn),tp=tp,fp=fp,fn=fn)
out={};parity={}
for penalty in ['p03','p06']:
 for seed in [6101,7103]:
  for ep in [2,4]:
   tag=f'{penalty}-{seed}-ep{ep}'
   tb=(old/(tag+'.bin')).read_bytes();bb=(old/'control2bit'/(tag+'.bin')).read_bytes()
   tc=json.loads((old/(tag+'.json')).read_text());bc=json.loads((old/'control2bit'/(tag+'.json')).read_text());sc=tc['scale'];assert sc==bc['scale']
   blev=np.frombuffer(bb[:4],dtype=np.int8);tlev=np.frombuffer(tb[:8],dtype=np.int8);ts=np.frombuffer(tb[8:],dtype=np.uint8);braw=np.frombuffer(bb[4:-1],dtype=np.uint8);bs=((braw[:,None]>>np.array([0,2,4,6]))&3).astype(np.uint8).ravel()
   bw=blev[bs];tw=tlev[ts];diff=tw.astype(np.int32)-bw
   order=np.argsort(-(count*diff**2),kind='stable');order=order[(count[order]>0)&(diff[order]!=0)]
   tm=margins(tw,sc,tc['bias']);bm=margins(bw,sc,bc['bias'])
   bsize=sum(f.stat().st_size for f in (old/'packages2'/tag).iterdir());tsize=sum(f.stat().st_size for f in (old/'packages'/tag).iterdir())
   out[tag]={'base':{'bytes':bsize,**metric(bm,tm)},'teacher':{'bytes':tsize,**metric(tm,tm)},'candidates':{}}
   fs,state,ransdata=rans(bs)
   for k in [0,512,2048,8192,16384]:
    selected=np.sort(order[:k]);w=bw.copy();w[selected]=tw[selected];z=margins(w,sc,bc['bias']);bias=bc['bias']+float(np.mean(tm[sel].astype(np.float64)-z[sel]))
    m=margins(w,sc,bias); tail=bytearray();prev=-1
    for i in selected.tolist():tail+=varint(((i-prev)<<3)|int(ts[i]));prev=i
    end=36+len(ransdata);packed=bb[:4]+tb[:8]+struct.pack('<III4HI',H,end,len(selected),*fs,state)+ransdata+tail
    assert len(packed)==end+len(tail)
    d=root/'packages'/f'{tag}-k{k}';shutil.copytree(root/'template',d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed)
    cfg={'scale':sc,'bias':bias,'threshold':-.3};(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
    sz=sum(p.stat().st_size for p in d.iterdir())
    out[tag]['candidates'][str(k)]={'bytes':sz,'underCap':sz<=cap,'exceptions':len(selected),'exceptionBytes':len(tail),'bias':bias,**metric(m,tm)}
    parity[d.name]=hashlib.sha256(w.tobytes()).hexdigest()
   print(tag,[(k,v['bytes'],round(v['boundaryF1']*100,2)) for k,v in out[tag]['candidates'].items()],flush=True)
(root/'aggregate.json').write_text(json.dumps(out,indent=2)+'\n');(root/'expected-parity.json').write_text(json.dumps(parity,indent=2)+'\n')
