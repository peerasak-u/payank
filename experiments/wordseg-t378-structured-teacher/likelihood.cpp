#include <cmath>
#include <vector>
#include <array>
#include <algorithm>
#include <cstdint>
#include <stdexcept>
static inline double lse(double a,double b){double m=std::max(a,b);return m+std::log1p(std::exp(-std::abs(a-b)));}
extern "C" double evaluate(const float* data,size_t length,const double* theta,double* grad){
 for(int j=0;j<24;j++)grad[j]=0;
 size_t p=0,npos=0;double nll=0;
 std::vector<std::array<double,2>> a,b;
 while(p<length){
  size_t n=(size_t)data[p++];int start=(int)data[p++],end=(int)data[p++];const float*x=data+p;
  if(!n||p+3*n>length||start>2||end>2)abort();
  a.resize(n);b.resize(n);
  double gold=0;uint32_t y0=(uint32_t)x[1];
  if(y0>1)abort();
  for(int s=0;s<2;s++)a[0][s]=theta[12+2*start+s]+s*x[0];
  gold=theta[12+2*start+y0]+y0*x[0];grad[12+2*start+y0]-=1;
  for(size_t i=1;i<n;i++){
   int d=(int)x[3*i+2],y=(int)x[3*i+1],prev=(int)x[3*i-2];
   if(d>2||y>1||prev>1)abort();
   for(int s=0;s<2;s++)a[i][s]=s*x[3*i]+lse(a[i-1][0]+theta[4*d+s],a[i-1][1]+theta[4*d+2+s]);
   gold+=y*x[3*i]+theta[4*d+2*prev+y];grad[4*d+2*prev+y]-=1;
  }
  int yn=(int)x[3*n-2];gold+=theta[18+2*end+yn];grad[18+2*end+yn]-=1;
  for(int s=0;s<2;s++)b[n-1][s]=theta[18+2*end+s];
  const double logZ=lse(a[n-1][0]+b[n-1][0],a[n-1][1]+b[n-1][1]);nll+=logZ-gold;
  for(size_t i=n-1;i>0;i--){
   const int d=(int)x[3*i+2];const double z=x[3*i];
   for(int prev=0;prev<2;prev++){
    for(int s=0;s<2;s++)grad[4*d+2*prev+s]+=std::exp(a[i-1][prev]+theta[4*d+2*prev+s]+s*z+b[i][s]-logZ);
    b[i-1][prev]=lse(theta[4*d+2*prev]+b[i][0],theta[4*d+2*prev+1]+z+b[i][1]);
   }
  }
  for(int s=0;s<2;s++){grad[12+2*start+s]+=std::exp(a[0][s]+b[0][s]-logZ);grad[18+2*end+s]+=std::exp(a[n-1][s]+b[n-1][s]-logZ);}
  npos+=n;p+=3*n;
 }
 if(p!=length||!npos)abort();
 nll/=npos;
 for(int j=0;j<24;j++){nll+=.001*theta[j]*theta[j];grad[j]=grad[j]/npos+.002*theta[j];}
 return nll;
}
