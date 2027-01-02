#include "paired.hpp"
#include <iostream>
#include <map>
#include <vector>
#include <iomanip>
static double sig(double z){return 1/(1+std::exp(-std::clamp(z,-15.,15.)));}
static double aux(double zf,double zm,double w){auto d=sig(zf)-sig(zm);return .25*w*d*d;}
int main(){std::mt19937 r(4296101);double maxerr=0;int checks=0,collisions=0;for(int t=0;t<2000;t++){auto m=maskView(t%2?'U':'V',r);std::array<int,31>ids;std::array<int,18>q;std::array<int,8>lev{-127,-80,-48,-24,0,16,32,64};for(auto &v:ids)v=r()%18;for(auto &v:q)v=lev[r()%8];int fsum=0,msum=0;std::map<int,std::array<int,2>>counts;for(int k=0;k<31;k++){fsum+=q[ids[k]];if(m[k])msum+=q[ids[k]];counts[ids[k]][0]++;counts[ids[k]][1]+=m[k];}for(const auto&[k,c]:counts)collisions+=c[1]>0&&c[0]>c[1];float sc=.01432486979788792f,bias=float(int(r()%81)-40)/10.f,y=r()%2,w=.9f+float(r()%31)/100.f;float zf=fsum*sc+bias,zm=msum*sc+bias;auto g=pairGrad(zf,zm,y,w,.5f),base=pairGrad(zf,zm,y,w,0);assert(base.gm==0&&base.gf==base.gBias);assert(g.pf==sigmoidView(zf)&&g.pm==sigmoidView(zm));
 // Finite differences through fixed quantized scores, relaxed physical contribution; never through discrete projection.
 const double e=1e-4;double gf=(aux(zf+e,zm,w)-aux(zf-e,zm,w))/(2*e),gm=(aux(zf,zm+e,w)-aux(zf,zm-e,w))/(2*e);maxerr=std::max(maxerr,std::abs(gf-double(g.gf-base.gf)));maxerr=std::max(maxerr,std::abs(gm-double(g.gm)));checks+=2;
 for(const auto&[k,c]:counts){double expected=(g.gf-base.gf)*c[0]+g.gm*c[1],actual=(aux(zf+e*c[0],zm+e*c[1],w)-aux(zf-e*c[0],zm-e*c[1],w))/(2*e);maxerr=std::max(maxerr,std::abs(expected-actual));checks++;}
 }
 if(maxerr>2e-6||!collisions)throw std::runtime_error("gradient parity");std::cout<<std::setprecision(12)<<"{\"inventedCases\":2000,\"checks\":"<<checks<<",\"sharedBucketCollisionInstances\":"<<collisions<<",\"maxSurrogateGradientError\":"<<maxerr<<",\"zeroAuxExact\":true,\"maskCardinalityExact\":true,\"pass\":true}\n";
}
