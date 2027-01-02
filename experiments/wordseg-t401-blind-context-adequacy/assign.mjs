import crypto from'node:crypto';
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
// Four roles: A/member0, A/member1, B/member0, B/member1.
// Block randomization ensures each reviewer sees each role once per full block.
export function familyAssignments(keys){
 const sorted=[...keys].sort((a,b)=>sha('T401v2-family:'+a).localeCompare(sha('T401v2-family:'+b)));
 const map=new Map();
 for(let i=0;i<sorted.length;i++){
  const block=Math.floor(i/4),rotation=i%4;
  const perm=[0,1,2,3].sort((a,b)=>sha('T401v2-block:'+block+':'+a).localeCompare(sha('T401v2-block:'+block+':'+b)));
  map.set(sorted[i],[0,1,2,3].map(cell=>perm[(cell+rotation)%4]));
 }
 return map;
}
export function memberOrder(q){return q.slice().sort((a,b)=>sha('T401v2-member:'+a.id).localeCompare(sha('T401v2-member:'+b.id)))}
