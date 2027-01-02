#include "dp.hpp"
#include <array>
#include <random>
#include <iostream>
#include <cassert>
#include <iomanip>
struct Counts{int T=0,P=0,S=0,J=0;};
static Counts count(const std::vector<Node402>&n,const std::vector<uint8_t>&y){
 Counts c;int a=0;for(int b=1;b<(int)n.size();b++)if(y[b]||b==(int)n.size()-1){c.P++;if(n[b].pred==a){c.T++;c.S+=n[b].sh;}if(b<(int)n.size()-1)c.J+=n[b].y;a=b;}return c;
}
static int64_t U(const Counts&c,int64_t num,int64_t den,int prot){return (2*c.T+prot*(c.S+c.J))*den-c.P*num;}
static double E(const std::vector<double>&m,const std::vector<uint8_t>&y){double s=0;for(size_t j=1;j+1<m.size();j++)if(y[j])s+=m[j];return s;}
int main(){std::mt19937 rng(40200);double maxAug=0,maxFd=0,maxCollision=0;int64_t paths=0;int ntests=0,fdChecks=0;
 for(int k=0;k<1000;k++){int n=2+(rng()%13);std::vector<Node402>nodes(n);std::vector<double>m(n);int last=0;
 for(int j=1;j<n;j++){nodes[j].y=(j<n-1&&rng()%3==0);m[j]=(int(rng()%17)-8)*.25;if(nodes[j].y||j==n-1){if(rng()%4!=0){nodes[j].pred=last;nodes[j].sh=rng()%2;}last=j;}}
 m.back()=0;int64_t den=1000,num=700+(rng()%250);double f0=double(num)/den;
 std::vector<uint8_t>native(n,0);std::vector<double>raw=m;for(int j=1;j<n-1;j++)native[j]=m[j]>0;
 assert(solve402(nodes,0.,raw,0.,0.)==native);
 for(int prot=0;prot<=1;prot++){
  auto o=oracle402(nodes,num,den,prot),aug=aug402(nodes,m,f0,prot);int64_t bestU=INT64_MIN;double bestA=-1e99;int bestOc=999,bestAc=999;
  for(unsigned int b=0;b<(1u<<(n-2));b++){std::vector<uint8_t>y(n,0);int cuts=0;for(int j=1;j<n-1;j++){y[j]=(b>>(j-1))&1;cuts+=y[j];}auto c=count(nodes,y);auto u=U(c,num,den,prot);double a=E(m,y)-double(u)/den;if(u>bestU||u==bestU&&cuts<bestOc){bestU=u;bestOc=cuts;}if(a>bestA+1e-11||fabs(a-bestA)<=1e-11&&cuts<bestAc){bestA=a;bestAc=cuts;}paths++;}
  assert(U(count(nodes,o),num,den,prot)==bestU);
  double err=fabs(E(m,aug)-double(U(count(nodes,aug),num,den,prot))/den-bestA);assert(err<1e-10);maxAug=std::max(maxAug,err);
  auto hinge=[&](const std::vector<double>&x){auto a=aug402(nodes,x,f0,prot);return E(x,a)+double(bestU-U(count(nodes,a),num,den,prot))/den-E(x,o);};
  double h=hinge(m),regret=double(bestU-U(count(nodes,native),num,den,prot))/den;assert(h>=regret-1e-10&&h>=-1e-10);
  for(int j=1;j<n-1;j++){auto plus=m,minus=m;plus[j]+=1e-5;minus[j]-=1e-5;if(aug402(nodes,plus,f0,prot)==aug&&aug402(nodes,minus,f0,prot)==aug){double x=(hinge(plus)-hinge(minus))/2e-5;maxFd=std::max(maxFd,fabs(x-(int(aug[j])-int(o[j]))));fdChecks++;}}
  // Fixed repeated hash features STE local score surrogate; skip argmax ties.
  std::vector<std::array<int,3>>fi(n);std::array<double,5> D{};for(int j=1;j<n-1;j++)for(int t=0;t<3;t++){int k=rng()%5;fi[j][t]=k;D[k]+=int(aug[j])-int(o[j]);}
  for(int k=0;k<5;k++){auto plus=m,minus=m;for(int j=1;j<n-1;j++)for(int t=0;t<3;t++)if(fi[j][t]==k){plus[j]+=1e-5;minus[j]-=1e-5;}
   if(aug402(nodes,plus,f0,prot)==aug&&aug402(nodes,minus,f0,prot)==aug)maxCollision=std::max(maxCollision,fabs((hinge(plus)-hinge(minus))/2e-5-D[k]));}
  ntests++;
 }}
 assert(maxFd<1e-6&&maxCollision<1e-6);
 std::cout<<std::setprecision(17)<<"{\"syntheticCases\":"<<ntests<<",\"enumeratedPaths\":"<<paths<<",\"maxAugmentedScoreError\":"<<maxAug<<",\"offTieFdChecks\":"<<fdChecks<<",\"maxFdError\":"<<maxFd<<",\"maxRepeatedFeatureFdError\":"<<maxCollision<<",\"hingeUpperBoundVerified\":true,\"nativeExact\":true}\n";
}
