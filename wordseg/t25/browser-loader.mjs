import{createExpertModel}from'./runtime.mjs';
async function get(file,binary=false){const res=await fetch(new URL(file,import.meta.url));if(!res.ok)throw Error(file+': '+res.status);return binary?new Uint8Array(await res.arrayBuffer()):res.json()}
export async function load(){const [cfg,ew,rw,bc,bw]=await Promise.all([get('result.json'),get('experts.bin',true),get('router.bin',true),get('base/result.json'),get('base/weights.bin',true)]);return createExpertModel(cfg,ew,rw,bc,bw)}
