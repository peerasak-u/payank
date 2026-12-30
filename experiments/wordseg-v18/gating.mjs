// Fixed deterministic confidence gate; no benchmark information.
export function gate(x,y,mode){
 if(mode==='fixed')return .5;
 return Float32Array.from(x,(a,i)=>{const b=y[i],same=(a>=0)===(b>=0);
 if(mode==='consensus')return same?.75:.25;
 if(mode==='mild')return same?.65:.35;
 if(mode==='confidence')return !same?.25:Math.min(Math.abs(a),Math.abs(b))>=1?.75:.5;
 if(mode==='distance'){const d=Math.abs(a-b);return d<=1?.75:d>=2.5?.25:.5;}
 throw Error('unknown gate '+mode);
 });
}
