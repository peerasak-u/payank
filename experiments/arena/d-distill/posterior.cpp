// Offline structured soft targets. No code or weights deployed.
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
static inline float ladd(float a,float b) {
 if(a < -1e20) return b; if(b < -1e20) return a;
 return max(a,b)+log1pf(expf(-fabsf(a-b)));
}
extern "C" int posterior(int n,const float* z,const float* lp,const unsigned char* legal,
 float alpha,float th,float temp,float* out) {
 vector<float> f(n+1,-1e30f),g(n+1,-1e30f);
 f[0]=0;g[n]=0;
 auto edge=[&](int i,int j) {
  return (alpha*lp[i*25+min(j-i,25)-1]+(i?z[i]-th:0))/temp;
 };
 int maxword=80;
 for(int j=1;j<=n;j++) {
  if(j<n&&!legal[j])continue;
  for(int i=max(0,j-maxword);i<j;i++)if(f[i]>-1e20f)f[j]=ladd(f[j],f[i]+edge(i,j));
 }
 if(f[n]<-1e20f)return 1;
 for(int i=n-1;i>=0;i--) {
  if(i>0&&!legal[i])continue;
  for(int j=i+1;j<=min(i+maxword,n);j++)if(g[j]>-1e20f)g[i]=ladd(g[i],edge(i,j)+g[j]);
 }
 out[0]=8.f;
 for(int i=1;i<n;i++) {
  if(!legal[i]||f[i]<-1e20f||g[i]<-1e20f){out[i]=-8.f;continue;}
  float p=expf(min(0.f,f[i]+g[i]-f[n]));
  p=min(1.f-0.00033535f,max(0.00033535f,p));
  out[i]=logf(p/(1-p));
 }
 return 0;
}
