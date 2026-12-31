import fs from 'node:fs';
const I=x=>'(local.get $'+x+')',C=x=>'(i32.const '+x+')',A=(a,b)=>'(i32.add '+a+' '+b+')',M=(a,b)=>'(i32.mul '+a+' '+b+')',S=(a,b)=>'(i32.sub '+a+' '+b+')';
const loadpair=(p)=>'(v128.load '+p+')';

const set=(v,x)=>'(local.set $'+v+' '+x+')';
const inc=(v,n=1)=>set(v,A(I(v),C(n)));
const ptr=(base,idx)=>A(I(base),M(idx,C(4)));
function make(name,ck=false,block=16){
const accumulators=Array.from({length:block/4},(_,i)=>i);
const init=accumulators.map(i=>set('a'+i,loadpair(ptr('bias',A(I('o'),C(i*4)))))).join('\n');
const inner=(validCheck)=> {
 const sum=accumulators.map(i=>set('a'+i,'(f32x4.add '+I('a'+i)+' (f32x4.mul '+I('x')+' '+loadpair(A(I('wptr'),C(i*16)))+'))')).join('\n');
 const core= set('x','(f32x4.splat (f32.load '+ptr('inp',A(M(I('j'),I('ci')),I('c')))+'))')+'\n'+set('wptr',ptr('weight',A(M(A(M(I('k'),I('ci')),I('c')),I('co')),I('o'))))+'\n'+sum;
 return validCheck?'(if (i32.and (i32.ge_s '+I('j')+' '+C(0)+') (i32.lt_s '+I('j')+' '+I('n')+')) (then '+core+'))':core;
};
const jcalc=set('j',A(I('t'),M(S(I('k'),I('pad')),I('d'))));
const loop=ck?
'(local.set $c (i32.const 0)) (block $cdone (loop $cloop (br_if $cdone (i32.ge_u '+I('c')+' '+I('ci')+')) (local.set $k (i32.const 0)) (block $kdone (loop $kloop (br_if $kdone (i32.ge_u '+I('k')+' '+I('K')+')) '+jcalc+' '+inner(true)+' '+inc('k')+' (br $kloop))) '+inc('c')+' (br $cloop)))':
'(local.set $k (i32.const 0)) (block $kdone (loop $kloop (br_if $kdone (i32.ge_u '+I('k')+' '+I('K')+')) '+jcalc+' (if (i32.and (i32.ge_s '+I('j')+' '+C(0)+') (i32.lt_s '+I('j')+' '+I('n')+')) (then (local.set $c (i32.const 0)) (block $cdone (loop $cloop (br_if $cdone (i32.ge_u '+I('c')+' '+I('ci')+')) '+inner(false)+' '+inc('c')+' (br $cloop))))) '+inc('k')+' (br $kloop)))';
const storeout=accumulators.map(i=>'(v128.store '+ptr('out',A(A(M(I('t'),I('outDim')),I('shift')),A(I('o'),C(i*4))))+' (f32x4.max '+I('a'+i)+' (f32x4.splat (f32.const 0))))').join('\n');
return '(func (export "'+name+'") (param $inp i32)(param $weight i32)(param $bias i32)(param $out i32)(param $n i32)(param $ci i32)(param $co i32)(param $K i32)(param $d i32)(param $outDim i32)(param $shift i32) (local $t i32)(local $o i32)(local $k i32)(local $c i32)(local $j i32)(local $pad i32)(local $wptr i32)(local $x v128)'+accumulators.map(i=>'(local $a'+i+' v128)').join('')+' '+set('pad','(i32.shr_u '+S(I('K'),C(1))+' '+C(1)+')')+' (block $tdone (loop $tloop (br_if $tdone (i32.ge_u '+I('t')+' '+I('n')+')) (local.set $o (i32.const 0)) (block $odone (loop $oloop (br_if $odone (i32.ge_u '+I('o')+' '+I('co')+')) '+init+' '+loop+' '+storeout+' '+inc('o',block)+' (br $oloop))) '+inc('t')+' (br $tloop))))'
}

function makePair(){
 const acc=[0,1,2,3],init=acc.map(i=>set('a'+i,loadpair(ptr('bias',A(I('o'),C(i*4)))))+set('b'+i,loadpair(ptr('bias',A(I('o'),C(i*4)))))).join('\n');
 const loc=['a','b'].flatMap(p=>acc.map(i=>'(local $'+p+i+' v128)')).join('');
 const update=(g,p,x)=>set(g+p,'(f32x4.add '+I(g+p)+' (f32x4.mul '+I(x)+' '+I('weightVec')+'))');
 const core=(mode)=>{
 const x0=mode!==2?set('x','(f32x4.splat (f32.load '+ptr('inp',A(M(I('j'),I('ci')),I('c')))+'))'):'';
 const x1=mode!==1?set('y','(f32x4.splat (f32.load '+ptr('inp',A(M(A(I('j'),C(1)),I('ci')),I('c')))+'))'):'';
 const addr=set('wptr',ptr('weight',A(M(A(M(I('k'),I('ci')),I('c')),I('co')),I('o'))));
 const sum=acc.map(i=>set('weightVec',loadpair(A(I('wptr'),C(i*16))))+(mode!==2?update('a',i,'x'):'')+(mode!==1?update('b',i,'y'):'')).join('\n');
 return '(local.set $c (i32.const 0)) (block $cdone'+mode+' (loop $cloop'+mode+' (br_if $cdone'+mode+' (i32.ge_u '+I('c')+' '+I('ci')+')) '+x0+x1+addr+sum+inc('c')+' (br $cloop'+mode+')))';
 };
 const v0='(i32.and (i32.ge_s '+I('j')+' '+C(0)+') (i32.lt_s '+I('j')+' '+I('n')+'))',j2=A(I('j'),C(1)),v1='(i32.and (i32.ge_s '+j2+' '+C(0)+') (i32.lt_s '+j2+' '+I('n')+'))';
 const body='(if '+v0+' (then (if '+v1+' (then '+core(0)+') (else '+core(1)+'))) (else (if '+v1+' (then '+core(2)+'))))';
 const store=(g,t)=>acc.map(i=>'(v128.store '+ptr('out',A(A(M(t,I('outDim')),I('shift')),A(I('o'),C(i*4))))+' (f32x4.max '+I(g+i)+' (f32x4.splat (f32.const 0))))').join('\n');
 return '(func (export "convKCpair") (param $inp i32)(param $weight i32)(param $bias i32)(param $out i32)(param $n i32)(param $ci i32)(param $co i32)(param $K i32)(param $d i32)(param $outDim i32)(param $shift i32) (local $t i32)(local $o i32)(local $k i32)(local $c i32)(local $j i32)(local $pad i32)(local $wptr i32)(local $x v128)(local $y v128)(local $weightVec v128) '+loc+set('pad','(i32.shr_u '+S(I('K'),C(1))+' '+C(1)+')')+' (block $tdone (loop $tloop (br_if $tdone (i32.ge_u '+I('t')+' '+I('n')+')) (local.set $o (i32.const 0)) (block $odone (loop $oloop (br_if $odone (i32.ge_u '+I('o')+' '+I('co')+')) '+init+' (local.set $k (i32.const 0)) (block $kdone (loop $kloop (br_if $kdone (i32.ge_u '+I('k')+' '+I('K')+')) '+set('j',A(I('t'),M(S(I('k'),I('pad')),I('d'))))+body+inc('k')+' (br $kloop))) '+store('a',I('t'))+' (if (i32.lt_u '+A(I('t'),C(1))+' '+I('n')+') (then '+store('b',A(I('t'),C(1)))+')) '+inc('o',16)+' (br $oloop))) '+inc('t',2)+' (br $tloop))))';
}
fs.writeFileSync('kernels.wat','(module (memory (export "memory") 64 64)\n'+make('convKC')+'\n'+make('convCK',true)+'\n'+makePair()+'\n)');
const wabt=(await import('wabt')).default;const w=await wabt();const mod=w.parseWat('kernels.wat',fs.readFileSync('kernels.wat','utf8'),{simd:true});mod.resolveNames();mod.validate({simd:true});const out=mod.toBinary({log:false});fs.writeFileSync('../v44-pairtime/kernels.wasm',out.buffer);console.log(out.buffer.length)
