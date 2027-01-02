#include "chain.hpp"
#include <random>
#include <iostream>
#include <algorithm>
#include <cassert>
Result brute(const std::vector<V4>&v,const std::vector<int>&m){
 int n=v.size();double z=0;std::vector<V4> counts(n,{0,0,0,0});
 for(int k=0;k<(1<<(n-1));k++){std::vector<int> c(n+1,1);bool ok=true;for(int i=1;i<n;i++){c[i]=(k>>(i-1))&1;if(m[i]!=2&&m[i]!=c[i])ok=false;}if(!ok)continue;
 double s=0;for(int i=0;i<n;i++)s+=v[i][2*c[i]+c[i+1]];double w=std::exp(s);z+=w;for(int i=0;i<n;i++)counts[i][2*c[i]+c[i+1]]+=w;}
 for(auto &a:counts)for(auto &x:a)x/=z;return {std::log(z),counts};}
int main(){std::mt19937 rng(41301);std::uniform_real_distribution<double>U(-3,3);double zp=0,pp=0,adj=0,fd=0,ind=0,lossErr=0;size_t gradChecks=0;
 for(int t=0;t<1000;t++){int n=1+rng()%10;std::vector<int>all(n+1,2),m(n+1,2);all.front()=all.back()=m.front()=m.back()=1;int known=0;for(int i=1;i<n;i++){m[i]=rng()%3;known+=m[i]!=2;}std::vector<V4>h(n);for(auto&a:h)for(auto&x:a)x=U(rng);
 for(bool joint:{false,true}){std::vector<V4>v;for(auto&a:h)v.push_back(potential(a,joint));auto a=chain(v,all),b=chain(v,m),e=brute(v,all),f=brute(v,m);
 zp=std::max({zp,std::abs(a.Z-e.Z),std::abs(b.Z-f.Z)});for(int i=0;i<n;i++)for(int j=0;j<4;j++)pp=std::max({pp,std::abs(a.pair[i][j]-e.pair[i][j]),std::abs(b.pair[i][j]-f.pair[i][j])});
 double bce=0;for(int i=1;i<n;i++){double left=a.pair[i-1][1]+a.pair[i-1][3],right=a.pair[i][2]+a.pair[i][3];adj=std::max(adj,std::abs(left-right));if(!joint){double p=1/(1+std::exp(-(h[i-1][3]-h[i-1][2]+h[i][1]-h[i][0])));ind=std::max(ind,std::abs(p-left));if(m[i]!=2)bce-=std::log(m[i]?p:1-p);}}
 if(!joint)lossErr=std::max(lossErr,std::abs((a.Z-b.Z)-bce));
 if(known)for(int i=0;i<n;i++)for(int j=0;j<4;j++){V4 d;for(int k=0;k<4;k++)d[k]=(a.pair[i][k]-b.pair[i][k])/known;const double eps=1e-5;auto plus=h[i],minus=h[i];plus[j]+=eps;minus[j]-=eps;auto old=v[i];v[i]=potential(plus,joint);double p=(chain(v,all).Z-chain(v,m).Z)/known;v[i]=potential(minus,joint);double q=(chain(v,all).Z-chain(v,m).Z)/known;v[i]=old;fd=std::max(fd,std::abs((p-q)/(2*eps)-headgrad(d,joint)[j]));gradChecks++;}
 }}
 bool rejected=false;try{chain({V4{0,0,0,0}},{0,1});}catch(...){rejected=true;}assert(rejected);
 for(int n=1;n<=10;n++){std::vector<V4>v(n,{0,0,0,0});std::vector<int>m(n+1,2);m.front()=m.back()=1;auto a=chain(v,m);for(int i=1;i<n;i++)assert(std::abs(a.pair[i-1][1]+a.pair[i-1][3]-.5)<1e-12);}
 std::cout<<"{\"cases\":2000,\"gradChecks\":"<<gradChecks<<",\"partitionMax\":"<<zp<<",\"posteriorMax\":"<<pp<<",\"adjacentMax\":"<<adj<<",\"gradientMax\":"<<fd<<",\"factorizedMarginalMax\":"<<ind<<",\"factorizedBCEMax\":"<<lossErr<<",\"zeroInit\":true,\"invalidMaskRejected\":true}\n";
 assert(zp<1e-9&&pp<1e-9&&adj<1e-10&&fd<1e-6&&ind<1e-10&&lossErr<1e-9);
}
