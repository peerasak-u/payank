import fs from 'node:fs';
const I=x=>'(local.get $'+x+')', C=x=>'(i32.const '+x+')',A=(a,b)=>'(i32.add '+a+' '+b+')',M=(a,b)=>'(i32.mul '+a+' '+b+')', set=(v,x)=>'(local.set $'+v+' '+x+')', inc=(v,n=1)=>set(v,A(I(v),C(n)));
const ptr=(base,idx,bytes=4)=>A(I(base),M(idx,C(bytes)));
const blocks=[0,1,2,3];
const load64=(p)=>'(f64x2.promote_low_f32x4 (v128.load64_zero '+p+'))';
const init=blocks.map(i=>set('a'+i,load64(ptr('bias',A(I('o'),C(2*i)))))).join('\n');
const inner=(name,offset)=>set('x','(f64x2.splat (f64.promote_f32 (f32.load '+ptr(name,A(M(I('t'),I('dim')),I('i')))+')))')+'\n'+set('wp',ptr('weights',A(M(A(I('i'),offset),I('outdim')),I('o'))))+'\n'+blocks.map(i=>set('a'+i,'(f64x2.add '+I('a'+i)+' (f64x2.mul '+I('x')+' '+load64(A(I('wp'),C(i*8)))+'))')).join('\n');
const loop=(name,offset,label)=>'(local.set $i (i32.const 0)) (block $break'+label+' (loop $loop'+label+' (br_if $break'+label+' (i32.ge_u '+I('i')+' '+I('dim')+')) '+inner(name,offset)+' '+inc('i')+' (br $loop'+label+')))';
const output=blocks.map(i=>'(v128.store '+ptr('out',A(A(M(I('t'),I('outdim')),I('o')),C(i*2)),8)+' (f64x2.max '+I('a'+i)+' (f64x2.splat (f64.const 0))))').join('\n');
const wat='(module (memory (export "memory") 32 32) (func (export "head") (param $v i32)(param $h i32)(param $weights i32)(param $bias i32)(param $out i32)(param $n i32)(param $dim i32)(param $outdim i32) (local $t i32)(local $o i32)(local $i i32)(local $wp i32)(local $x v128)'+blocks.map(i=>'(local $a'+i+' v128)').join('')+' (block $td (loop $tl (br_if $td (i32.ge_u '+I('t')+' '+I('n')+')) (local.set $o (i32.const 0)) (block $od (loop $ol (br_if $od (i32.ge_u '+I('o')+' '+I('outdim')+')) '+init+' '+loop('v',C(0),'v')+' '+loop('h',I('dim'),'h')+' '+output+' '+inc('o',8)+' (br $ol))) '+inc('t')+' (br $tl)))))';
const wabt=await (await import('wabt')).default();const mod=wabt.parseWat('head.wat',wat,{simd:true});mod.resolveNames();mod.validate({simd:true});fs.writeFileSync('../v45-head64/head.wasm',mod.toBinary({log:false}).buffer)
