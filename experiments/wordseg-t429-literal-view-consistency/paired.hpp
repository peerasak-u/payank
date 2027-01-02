#pragma once
#include <array>
#include <algorithm>
#include <random>
#include <cmath>
#include <cstdint>
#include <cassert>
using Mask=std::array<bool,31>;
inline uint32_t unbiased(std::mt19937&r,uint32_t bound){const uint64_t lim=(uint64_t(1)<<32)/bound*bound;uint32_t x;do{x=r();}while(uint64_t(x)>=lim);return x%bound;}
inline Mask maskView(char mode,std::mt19937&rng){Mask m;m.fill(true);if(mode=='V'){for(int k:{1,2,3,4,5,14,15,21,22,23,24,25,26,27,28,29,30})m[k]=false;}else if(mode=='U'){std::array<int,29>a;int p=0;for(int k=0;k<31;k++)if(k!=0&&k!=6)a[p++]=k;for(int j=0;j<17;j++){int q=j+unbiased(rng,29-j);std::swap(a[j],a[q]);m[a[j]]=false;}}else assert(false);assert(m[0]&&m[6]&&std::count(m.begin(),m.end(),false)==17);return m;}
inline float sigmoidView(float x){x=std::clamp(x,-15.f,15.f);return 1.f/(1.f+expf(-x));}
struct ViewGrad{float gf,gm,gBias,aux,pf,pm;};
inline ViewGrad pairGrad(float zf,float zm,float y,float w,float lambda){const float pf=sigmoidView(zf),pm=sigmoidView(zm),base=(pf-y)*w;if(lambda==0)return{base,0,base,0,pf,pm};const float d=pf-pm,pfd=zf>=-15&&zf<=15?pf*(1-pf):0,pmd=zm>=-15&&zm<=15?pm*(1-pm):0,gf=base+w*lambda*d*pfd,gm=-w*lambda*d*pmd;return{gf,gm,gf+gm,w*lambda*.5f*d*d,pf,pm};}
