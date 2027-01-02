#include "dro.hpp"
#include "chain.hpp"
#include <random>
#include <iostream>
#include <cassert>
double obj(const std::vector<double>&p,const std::vector<double>&r,const std::vector<double>&m){double s=0;for(size_t i=0;i<p.size();i++)s+=p[i]*m[i]*(r[i]/LOG2-.5*std::log(m[i]));return s;}
int main(){std::mt19937 rng(41401);std::uniform_real_distribution<double>U(.01,1.),R(0.,10.);double maxMass=0,maxKKT=0,maxGridError=0,maxFD=0;int saturations=0,neutral=0;
 for(int t=0;t<1000;t++){int n=(t%2)?2:3;std::vector<double>p(n),r(n);std::vector<int>s(n,1);if(n==3){s[2]=0;neutral++;}double z=0;for(auto&v:p){v=U(rng);z+=v;}for(auto&v:p)v/=z;for(auto&v:r)v=R(rng);if(t%10==0)r[1]=r[0];auto m=boundedKL(p,r,s);
 double mass=0;for(int g=0;g<n;g++){mass+=p[g]*m[g];assert(m[g]>=.5&&m[g]<=2);if(!s[g])assert(m[g]==1);if(m[g]==.5||m[g]==2)saturations++;}
 maxMass=std::max(maxMass,std::abs(mass-1));double k0=2*r[0]/LOG2-std::log(m[0]),k1=2*r[1]/LOG2-std::log(m[1]); // common lambda for interior; inequality on caps
 if(m[0]>.5&&m[0]<2&&m[1]>.5&&m[1]<2)maxKKT=std::max(maxKKT,std::abs(k0-k1));
 if(m[0]==2&&m[1]>.5)maxKKT=std::max(maxKKT,std::max(0.,k1-k0));
 if(m[1]==2&&m[0]>.5)maxKKT=std::max(maxKKT,std::max(0.,k0-k1));
 if(m[0]==.5&&m[1]<2)maxKKT=std::max(maxKKT,std::max(0.,k0-k1));
 if(m[1]==.5&&m[0]<2)maxKKT=std::max(maxKKT,std::max(0.,k1-k0));
 // independent exhaustive feasible-grid maximization for two adaptable groups
 double low=std::max(.5,1-p[1]/p[0]),high=std::min(2.,1+.5*p[1]/p[0]),best=-1e100;
 for(int k=0;k<=10000;k++){double a=low+(high-low)*k/10000,b=(p[0]+p[1]-p[0]*a)/p[1];auto x=m;x[0]=a;x[1]=b;best=std::max(best,obj(p,r,x));}
 maxGridError=std::max(maxGridError,best-obj(p,r,m));if(t%10==0)assert(m[0]==1&&m[1]==1);
 // exact frozen data-gradient multiplier finite difference
 double mult=m[0];std::vector<V4>v(3);for(auto&a:v)for(auto&x:a)x=U(rng);std::vector<int>all{1,2,2,1},known{1,1,2,1};auto a=chain(v,all),b=chain(v,known);double g=mult*(a.pair[1][2]-b.pair[1][2]);double eps=1e-5;v[1][2]+=eps;double lp=mult*(chain(v,all).Z-chain(v,known).Z);v[1][2]-=2*eps;double lm=mult*(chain(v,all).Z-chain(v,known).Z);maxFD=std::max(maxFD,std::abs((lp-lm)/(2*eps)-g));
 }
 // projection with >=3 supported groups, verify KKT interval jointly
 for(int t=0;t<1000;t++){int n=3+rng()%6;std::vector<double>p(n),r(n);std::vector<int>s(n,1);double z=0;for(auto&x:p){x=U(rng);z+=x;}for(auto&x:p)x/=z;for(auto&x:r)x=R(rng);if(t%2==0)s[n-1]=0;auto m=boundedKL(p,r,s);double low=-1e100,high=1e100,mass=0;for(int g=0;g<n;g++){mass+=p[g]*m[g];if(!s[g])continue;double k=2*r[g]/LOG2-std::log(m[g]);if(m[g]>.5)high=std::min(high,k);if(m[g]<2)low=std::max(low,k);}maxKKT=std::max(maxKKT,std::max(0.,low-high));maxMass=std::max(maxMass,std::abs(mass-1));}
 std::cout<<"{\"gridCases\":1000,\"multiGroupCases\":1000,\"neutralCases\":"<<neutral<<",\"saturations\":"<<saturations<<",\"massMax\":"<<maxMass<<",\"KKTMax\":"<<maxKKT<<",\"gridObjectiveError\":"<<maxGridError<<",\"weightedGradientMax\":"<<maxFD<<"}\n";
 assert(maxMass<=1e-12&&maxKKT<=1e-9&&maxGridError<=1e-9&&maxFD<=1e-6);
}
