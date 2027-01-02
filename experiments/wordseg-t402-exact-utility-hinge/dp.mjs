function solve(nodes,arcConstant,unary,goldBonus,shortBonus){
 const n=nodes.length,dp=Array(n).fill(0),count=Array(n).fill(0),prev=Array(n).fill(-1);let top=-1,second=-1;
 function better(a,b){return b<0||(a>=0&&(dp[a]>dp[b]||(dp[a]===dp[b]&&(count[a]<count[b]||(count[a]===count[b]&&a<b)))))}
 function add(i){if(better(i,top)){second=top;top=i}else if(better(i,second))second=i}add(0);
 for(let b=1;b<n;b++){
  const special=nodes[b].pred,ord=top===special?second:top;let a=-1,best=0;
  function consider(x,bonus){if(x<0)return;const score=dp[x]+unary[b]+arcConstant+bonus,c=count[x]+ +(b<n-1);
   if(a<0||score>best||score===best&&(c<count[b]||c===count[b]&&x<a)){a=x;best=score;count[b]=c}}
  consider(ord,0);if(special>=0)consider(special,goldBonus+shortBonus*nodes[b].sh);if(a<0)throw Error('dp unreachable');prev[b]=a;dp[b]=best;add(b);
 }
 const y=Array(n).fill(0);for(let b=n-1;b>0;b=prev[b]){if(b<n-1)y[b]=1;if(prev[b]<0||prev[b]>=b)throw Error('backtrack')}return y;
}
export function oracle(nodes,num,den,prot){
 const unary=nodes.map((n,i)=>i>0&&i<nodes.length-1?den*prot*n.y:0);
 return solve(nodes,-num,unary,2*den,prot*den);
}
export function augmented(nodes,margin,f0,prot){
 const u=margin.map((m,i)=>i>0&&i<nodes.length-1?m-prot*nodes[i].y:0);return solve(nodes,f0,u,-2,-prot)
}
