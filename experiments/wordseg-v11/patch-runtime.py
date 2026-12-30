from pathlib import Path
import sys
p=Path(sys.argv[1])/'runtime.mjs';s=p.read_text();needle="else throw Error('unknown tensor type');"
assert needle in s
s=s.replace(needle,"else if(t.type==='q4g64')for(let i=0;i<t.n;i++){const b=view.getUint8(t.offset+(i>>1)),q=((b>>((i&1)*4))&15)-8;out[i]=q*view.getFloat32(t.scaleOffset+4*Math.floor(i/t.group),true)}\n "+needle)
p.write_text(s)
