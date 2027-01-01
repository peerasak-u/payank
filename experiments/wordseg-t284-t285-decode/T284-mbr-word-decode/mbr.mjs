// Fixed bounded minimum-Bayes-risk-style word decoder.
// The probabilities are heuristic independent marginals, not calibrated joint probabilities.
export function mbrCuts(z,threshold){
 const x=[0],p=[1];
 for(let i=1;i<z.length;i++)if(Number.isFinite(z[i])){
   x.push(i);p.push(1/(1+Math.exp(-(z[i]-threshold))));
 }
 x.push(z.length);p.push(1);
 const N=x.length,dp=new Float64Array(N),prev=new Int32Array(N);dp.fill(-Infinity);dp[0]=0;
 for(let i=1;i<N;++i){
   let interior=1;
   for(let j=i-1;j>=0&&i-j<=24;--j){
     const score=dp[j]+2*p[j]*p[i]*interior-0.9;
     if(score>dp[i]){dp[i]=score;prev[i]=j}
     interior*=1-p[j];
   }
 }
 const out=[];for(let i=N-1;i>0;i=prev[i])out.push(x[i]);return out.reverse();
}
