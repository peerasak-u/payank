#pragma once
#include <vector>
#include <cmath>
#include <algorithm>
#include <stdexcept>
#include <numeric>
constexpr double LOG2=.693147180559945309417232121458176568;
inline std::vector<double> boundedKL(const std::vector<double>&p,const std::vector<double>&r,const std::vector<int>&supported){
 int n=p.size();if(n<1||r.size()!=p.size()||supported.size()!=p.size())throw std::runtime_error("group dimensions");
 double total=0,eligible=0,lo=1e100,hi=-1e100;bool tied=true;double first=0;bool have=false;
 std::vector<double>a(n,0),out(n,1);
 for(int g=0;g<n;g++){if(!(p[g]>0)||!std::isfinite(r[g])||r[g]<-1e-10)throw std::runtime_error("risk or p");total+=p[g];if(!supported[g])continue;eligible+=p[g];a[g]=2*r[g]/LOG2;if(!std::isfinite(a[g]))throw std::runtime_error("exponent");lo=std::min(lo,a[g]-std::log(2.));hi=std::max(hi,a[g]-std::log(.5));if(!have){first=a[g];have=true;}else tied&=a[g]==first;}
 if(std::abs(total-1)>1e-12||eligible<=0)throw std::runtime_error("group mass");if(tied)return out;
 auto mult=[&](int g,double lambda){if(!supported[g])return 1.;double x=a[g]-lambda;if(x>=std::log(2.))return 2.;if(x<=std::log(.5))return .5;return std::exp(x);};
 auto mass=[&](double l){double s=0;for(int g=0;g<n;g++)if(supported[g])s+=p[g]*mult(g,l);return s;};
 if(mass(lo)<eligible-1e-14||mass(hi)>eligible+1e-14)throw std::runtime_error("bracket");
 for(int j=0;j<128;j++){double l=(lo+hi)/2;if(mass(l)>eligible)lo=l;else hi=l;}
 double lambda=(lo+hi)/2,total2=0;for(int g=0;g<n;g++){out[g]=mult(g,lambda);total2+=p[g]*out[g];}
 if(std::abs(total2-1)>1e-12)throw std::runtime_error("projection norm");return out;
}
