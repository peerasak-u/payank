#pragma once
#include <array>
#include <vector>
#include <cmath>
#include <limits>
#include <stdexcept>
using V4=std::array<double,4>;using V2=std::array<double,2>;
constexpr double NEG=-std::numeric_limits<double>::infinity();
inline double logadd(double a,double b){if(a==NEG)return b;if(b==NEG)return a;double m=std::max(a,b);return m+std::log1p(std::exp(-std::abs(a-b)));}
struct Result{double Z;std::vector<V4> pair;};
inline Result chain(const std::vector<V4>& v,const std::vector<int>& mask){
 int n=v.size();if(n<1||mask.size()!=size_t(n+1)||mask.front()!=1||mask.back()!=1)throw std::runtime_error("mask endpoints");
 for(int x:mask)if(x<0||x>2)throw std::runtime_error("illegal mask");
 auto allow=[&](int i,int a){return mask[i]==2||mask[i]==a;};
 std::vector<V2>A(n+1,{NEG,NEG}),B(n+1,{NEG,NEG});A[0][1]=0;B[n][1]=0;
 for(int i=0;i<n;i++)for(int a=0;a<2;a++)if(allow(i,a))for(int b=0;b<2;b++)if(allow(i+1,b))A[i+1][b]=logadd(A[i+1][b],A[i][a]+v[i][2*a+b]);
 for(int i=n-1;i>=0;i--)for(int a=0;a<2;a++)if(allow(i,a))for(int b=0;b<2;b++)if(allow(i+1,b))B[i][a]=logadd(B[i][a],v[i][2*a+b]+B[i+1][b]);
 double Z=A[n][1];if(!std::isfinite(Z))throw std::runtime_error("nonfinite partition");
 Result r{Z,std::vector<V4>(n,{0,0,0,0})};
 for(int i=0;i<n;i++)for(int a=0;a<2;a++)for(int b=0;b<2;b++)if(allow(i,a)&&allow(i+1,b))r.pair[i][2*a+b]=std::exp(A[i][a]+v[i][2*a+b]+B[i+1][b]-Z);
 return r;
}
inline V4 potential(const V4& h,bool joint){return joint?h:V4{h[0]+h[2],h[0]+h[3],h[1]+h[2],h[1]+h[3]};}
inline V4 headgrad(const V4& d,bool joint){return joint?d:V4{d[0]+d[1],d[2]+d[3],d[0]+d[2],d[1]+d[3]};}
