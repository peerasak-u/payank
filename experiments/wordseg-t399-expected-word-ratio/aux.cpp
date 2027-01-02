#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <numeric>
#include <vector>
#include <string>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
struct Map{int fd;size_t n;void*p;Map(const char*f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
static float sigmoid(float x){x=std::clamp(x,-15.f,15.f);return 1.f/(1.f+expf(-x));}
static double pd(double x){return x>=0?1/(1+std::exp(-x)):std::exp(x)/(1+std::exp(x));}
static double logSig(double x){return x>=0?-std::log1p(std::exp(-x)):x-std::log1p(std::exp(x));}
int main(int argc,char**argv){
 // name state fullmatrix soft weights idx spans meta mode
 if(argc!=10)abort();std::string name=argv[1],mode=argv[9];bool ratio=(mode=="ratio"||mode=="constrained"),con=(mode=="constrained");
 if(!ratio&&mode!="bce"&&mode!="disabled-ratio"&&mode!="disabled-constrained")abort();
 constexpr int B=20,H=1<<B,mask=H-1;const std::array<int8_t,8>levels{-127,-80,-48,-24,0,16,32,64};
 Map Cmap(argv[3]),ymap(argv[4]),wmap(argv[5]),imap(argv[6]),smap(argv[7]);const uint32_t*C=(uint32_t*)Cmap.p,*ids=(uint32_t*)imap.p,*sp=(uint32_t*)smap.p;const float*soft=(float*)ymap.p,*weight=(float*)wmap.p;
 size_t full=Cmap.n/(43*4),N=imap.n/4; if(Cmap.n!=full*43*4||ymap.n!=full*4||wmap.n!=full*4||!N||imap.n!=N*4||smap.n%4)abort();
 size_t nmeta,nspan;double fixedTP,fixedShort,fixedPred,fixedMiss,G,Gshort,Gcut;std::ifstream mf(argv[8]);mf>>nmeta>>nspan>>fixedTP>>fixedShort>>fixedPred>>fixedMiss>>G>>Gshort>>Gcut;if(!mf||nmeta!=N||!nspan||G<=0||Gshort<=0||Gcut<=0)abort();
 std::vector<size_t>offset;size_t si=0;for(size_t k=0;k<nspan;k++){offset.push_back(si);if(si+2>smap.n/4||sp[si]==0||sp[si+1]>1||si+2+sp[si]>smap.n/4)abort();for(size_t j=0;j<sp[si];j++)if((sp[si+2+j]>>1)>=N)abort();si+=2+sp[si];}if(si!=smap.n/4)abort();
 std::vector<float>v(H),ada(H);std::vector<uint8_t>q(H);float scale,bias,ba;std::ifstream state(argv[2],std::ios::binary);state.read((char*)&scale,4);state.read((char*)&bias,4);state.read((char*)&ba,4);state.read((char*)v.data(),H*4);state.read((char*)ada.data(),H*4);state.read((char*)q.data(),H);if(!state||state.peek()!=EOF||scale!=std::stof(".01432486979788792"))abort();
 const float penalty=.06f,rate=.08f,lo=levels[0]*scale,hi=levels[7]*scale;
 auto project=[&](float x){int best=4;float error=x*x;for(int j:{0,1,2,3,5,6,7}){float d=x-levels[j]*scale,e=d*d+penalty;if(e<error){error=e;best=j;}}return (uint8_t)best;};
 for(int i=0;i<H;i++)if(q[i]!=project(v[i])||!std::isfinite(ada[i])||ada[i]<=0)abort();
 std::vector<uint32_t>occ(H,0),features(N*31);std::vector<uint8_t>hard(N);double W=0;
 for(size_t j=0;j<N;j++){size_t i=ids[j];if(i>=full||(j&&i<=ids[j-1])||!(weight[i]>0)||C[43*i]>1)abort();hard[j]=C[43*i];W+=weight[i];for(int k=0;k<31;k++){uint32_t a=C[43*i+2+k]&mask;features[j*31+k]=a;occ[a]++;}}
 for(size_t k=0;k<nspan;k++){size_t a=offset[k];for(size_t j=0;j<sp[a];j++){uint32_t x=sp[a+2+j];if((x&1)!=hard[x>>1])abort();}}
 std::vector<double>p(N),m(N),dT(N),dS(N),grad(H);std::vector<float>rawP(N);double refShort=0,refMiss=0,lambdaS=0,lambdaM=0;
 struct Metric{double T,P,F,S,M,B;};
 auto eval=[&](bool deriv){
  double T=fixedTP,P=fixedPred,S=fixedShort,M=fixedMiss,bce=0;if(deriv){std::fill(dT.begin(),dT.end(),0);std::fill(dS.begin(),dS.end(),0);}
  for(size_t j=0;j<N;j++){int sum=0;const uint32_t*f=&features[j*31];for(int k=0;k<31;k++)sum+=levels[q[f[k]]];float z=sum*scale+bias;rawP[j]=sigmoid(z);m[j]=(double)z+.3;p[j]=pd(m[j]);P+=p[j];M+=hard[j]*(1-p[j]);size_t i=ids[j];float y=soft[i],pr=rawP[j];bce+=weight[i]*(-y*logf(std::max(pr,1e-7f))-(1-y)*logf(std::max(1-pr,1e-7f)));}
  for(size_t k=0;k<nspan;k++){size_t a=offset[k];uint32_t n=sp[a],sh=sp[a+1];double lq=0;for(uint32_t j=0;j<n;j++){uint32_t x=sp[a+2+j];lq+=logSig((x&1)?m[x>>1]:-m[x>>1]);}double Q=std::exp(lq);T+=Q;S+=sh*Q;
   if(deriv)for(uint32_t j=0;j<n;j++){uint32_t x=sp[a+2+j],i=x>>1;double d=Q*((x&1)-p[i]);dT[i]+=d;if(sh)dS[i]+=d;}
  }
  Metric out{T,P,2*T/(P+G),S/Gshort,M/Gcut,bce/W};if(!std::isfinite(out.F)||!std::isfinite(out.S)||!std::isfinite(out.M)||!std::isfinite(out.B))abort();return out;
 };
 auto save=[&](int step){std::string tag=name+"-step"+std::to_string(step);std::vector<uint8_t>b(H+8);for(int i=0;i<8;i++)b[i]=(uint8_t)levels[i];for(int i=0;i<H;i++){if(q[i]!=project(v[i]))abort();b[8+i]=q[i];}std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";};
 auto base=eval(false);refShort=base.S;refMiss=base.M;save(0);std::cout<<std::setprecision(17)<<"{\"step\":0,\"F\":"<<base.F<<",\"short\":"<<base.S<<",\"miss\":"<<base.M<<",\"BCE\":"<<base.B<<",\"gS\":0,\"gM\":0,\"lambdaS\":0,\"lambdaM\":0,\"positions\":"<<N<<",\"spans\":"<<nspan<<"}\n";
 for(int step=1;step<=32;step++){
  auto met=eval(ratio);double D=met.P+G,gS=met.S-refShort,gM=refMiss-met.M,cs=con?lambdaS-100*std::min(0.,gS):0,cm=con?lambdaM-100*std::min(0.,gM):0;std::fill(grad.begin(),grad.end(),0);double bg=0;
  for(size_t j=0;j<N;j++){size_t i=ids[j];double pp=p[j]*(1-p[j]),g=(rawP[j]-soft[i])*weight[i]/W;
   if(ratio)g-=.5*2*(D*dT[j]-met.T*pp)/(D*D);
   if(con)g-=cs*dS[j]/Gshort+cm*hard[j]*pp/Gcut;
   g*=N;if(!std::isfinite(g))abort();bg+=g;const uint32_t*f=&features[j*31];for(int k=0;k<31;k++)grad[f[k]]+=g;
  }
  float gb=(float)bg;ba+=gb*gb;bias-=rate*gb/sqrtf(ba);if(!std::isfinite(bias)||!std::isfinite(ba))abort();
  for(int k=0;k<H;k++)if(occ[k]){float dw=(float)(grad[k]+(double).00002f*v[k]*occ[k]);ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);q[k]=project(v[k]);if(!std::isfinite(ada[k])||!std::isfinite(v[k]))abort();}
  if(step%4==0){auto post=eval(false);double gs=post.S-refShort,gm=refMiss-post.M;if(con){lambdaS=std::clamp(lambdaS-100*gs,0.,10.);lambdaM=std::clamp(lambdaM-100*gm,0.,10.);}save(step);std::cout<<"{\"step\":"<<step<<",\"F\":"<<post.F<<",\"short\":"<<post.S<<",\"miss\":"<<post.M<<",\"BCE\":"<<post.B<<",\"gS\":"<<gs<<",\"gM\":"<<gm<<",\"lambdaS\":"<<lambdaS<<",\"lambdaM\":"<<lambdaM<<"}\n";}
 }
}
