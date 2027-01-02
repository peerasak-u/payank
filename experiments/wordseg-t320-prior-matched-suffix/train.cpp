#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <numeric>
#include <random>
#include <vector>
#include <string>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
struct Map{int fd;size_t n;void*p;Map(const char*f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
static float sigmoid(float x){x=std::clamp(x,-15.f,15.f);return 1.f/(1.f+expf(-x));}
int main(int argc,char**argv){
 // name input scale sparsePenalty learnScale epochs warmWeightFileOr- warmBias
 if(argc!=14)abort();
 std::string name=argv[1];const std::string warm=argv[7]; Map clean(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4);if(clean.n%(43*4))abort();
 Map targets(argv[10]);if(targets.n!=N*4)abort();const float*soft=(const float*)targets.p;
 constexpr int B=WIDTH,H=1<<B,mask=H-1;const std::array<int8_t,8>levels{-127,-80,-48,-24,0,16,32,64};
 const float initialScale=std::stof(argv[3]),penalty=std::stof(argv[4]);const bool learnScale=std::stoi(argv[5]);const int epochs=std::stoi(argv[6]);
 if(!(initialScale>0)||penalty<0)abort();
 // v is a latent weight in units of initialScale (physical units); q projection depends only on v.
 // Actual per-update forward is integer q value sum * current scale; backward STE sends float
 // gradient to v (scaled by current/initial scale if adaptive). No teacher or unquantized forward.
 float scale=initialScale,bias=-0.8f,ba=.01f,sa=.01f;double logscale=std::log(scale);
 std::vector<float>v(H,0),ada(H,1e-3f);std::vector<uint8_t>q(H,4);
 std::vector<uint32_t>order(N);std::iota(order.begin(),order.end(),0);std::mt19937 rng(std::stoi(argv[9]));
 const float lo=levels[0]*initialScale,hi=levels[7]*initialScale,rate=.08f;
 const auto project=[&](float x){int best=4;float error=x*x;for(int j:{0,1,2,3,5,6,7}){const float d=x-levels[j]*initialScale;const float e=d*d+penalty;if(e<error){error=e;best=j;}}return (uint8_t)best;};
 if(warm!="-")abort();
 auto save=[&](int ep){
  std::string tag=name+"-ep"+std::to_string(ep);std::vector<uint8_t>b(H+8);std::array<int,8>cnt{};
  for(int j=0;j<8;j++)b[j]=(uint8_t)levels[j];
  for(int i=0;i<H;i++){if(q[i]!=project(v[i]))abort();b[8+i]=q[i];cnt[q[i]]++;}
  std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());
  std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";
  std::cout<<"checkpoint "<<tag<<" counts ";for(int c:cnt)std::cout<<c<<" ";std::cout<<"scale "<<scale<<" bias "<<bias<<" updates "<<((uint64_t)N*(ep==5?4:ep)+(ep==5?5000:0))<<"\n";
 };
 save(0);
 for(int ep=1;ep<=epochs;ep++){
  std::shuffle(order.begin(),order.end(),rng);double loss=0;uint64_t correct=0,changed=0;
  for(uint32_t i:order){
   const uint32_t*r=C+43ull*i;const float y=soft[i];const uint32_t*f=r+2;
   int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];
   // Match production quantized arithmetic: integer sum then scale and bias
   float z=sum*scale+bias,p=sigmoid(z),g=p-y;
   correct+=(z>0)==(y>.5);loss+=-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f));
   ba+=g*g;bias-=rate*g/sqrtf(ba);
   const float ratio=scale/initialScale;
   // STE through nearest-code selection; clipping keeps latent values in representable range.
   for(int j=0;j<31;j++){const uint32_t k=f[j]&mask;float dw=g*ratio+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);uint8_t next=project(v[k]);changed+=next!=q[k];q[k]=next;}
   // Optional global scale learning (same one scalar as deployment). Since latent q assignments
   // use fixed initial-scale units, d(log scale) = g * sum * scale. Constrained, train-only.
   if(learnScale){float ds=g*sum*scale;sa+=ds*ds;logscale=std::clamp(logscale-.004*ds/sqrtf(sa),std::log(.004),std::log(.03));scale=(float)std::exp(logscale);}
  }
  std::cout<<name<<" ep "<<ep<<" loss "<<loss/N<<" trainAccuracy "<<double(correct)/N<<" codeChanges "<<changed<<" updates "<<N<<"\n";
  if(ep==1||ep==2||ep==4||ep==8)save(ep);
 }

 // Fixed matched continuation: clone the original optimizer's exact raw state,
 // including quantized entries, latent variables, AdaGrad accumulators, bias,
 // scalar scale bookkeeping and the RNG-derived suffix permutation.
 if(epochs!=4||learnScale||B!=20)abort();
 Map repeat(argv[11]),novel(argv[12]),suffixTargets(argv[13]);
 constexpr size_t K=5000;
 if(repeat.n!=(N+K)*43*sizeof(uint32_t)||novel.n!=repeat.n||suffixTargets.n!=(N+K)*sizeof(float))abort();
 const float* yt=(const float*)suffixTargets.p;

 size_t baseCuts=0,suffixCuts=0;
 for(size_t i=0;i<N;i++){if(soft[i]!=0.f&&soft[i]!=1.f)abort();baseCuts+=soft[i]==1.f;}
 for(size_t i=N;i<N+K;i++){if(yt[i]!=0.f&&yt[i]!=1.f)abort();suffixCuts+=yt[i]==1.f;}
 if(suffixCuts!=K/2)abort();
 const float pcut=float(double(baseCuts)/double(N)),wc=2*pcut,wj=2*(1-pcut);
 std::cout<<"priorMass basePositions "<<N<<" baseCuts "<<baseCuts<<" suffixCuts "<<suffixCuts<<" cutWeight "<<std::setprecision(11)<<wc<<" joinWeight "<<wj<<" meanWeight "<<(wc+wj)/2<<"\n"<<std::setprecision(6);
 for(size_t i=0;i<N;i++)if(yt[i]!=soft[i])abort();
 const auto V=v,A=ada;const auto Q=q;
 const float BA=ba,BI=bias,SC=scale,SA=sa;const double LS=logscale;
 std::vector<uint32_t> suffix(K);std::iota(suffix.begin(),suffix.end(),0);std::shuffle(suffix.begin(),suffix.end(),rng);
 const std::string baseName=name;
 uint64_t check=1469598103934665603ull;for(auto i:suffix){check^=i;check*=1099511628211ull;}
 for(int arm=0;arm<2;arm++){
  v=V;ada=A;q=Q;ba=BA;bias=BI;scale=SC;sa=SA;logscale=LS;
  name=(arm?"new-":"repeat-")+baseName.substr(5);
  const uint32_t* C2=(const uint32_t*)(arm?novel.p:repeat.p);
  constexpr float rate2=.02f;
  double loss=0;uint64_t correct=0,changed=0;
  for(uint32_t j:suffix){const size_t i=N+j;const uint32_t*r=C2+43*i;const float y=yt[i];const uint32_t*f=r+2;
   if(y!=r[0])abort();
   int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];
   float z=sum*scale+bias,p=sigmoid(z),g=p-y;g*=y>0.5f?wc:wj;
   correct+=(z>0)==(y>.5);loss+=-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f));
   ba+=g*g;bias-=rate2*g/sqrtf(ba);
   const float ratio=scale/initialScale;
   for(int j=0;j<31;j++){const uint32_t k=f[j]&mask;float dw=g*ratio+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate2*dw/sqrtf(ada[k]),lo,hi);uint8_t next=project(v[k]);changed+=next!=q[k];q[k]=next;}
  }
  uint64_t diff=0;for(int j=0;j<H;j++)diff+=q[j]!=Q[j];
  std::cout<<name<<" suffix "<<K<<" rate "<<rate2<<" orderFNV64 "<<check<<" loss "<<loss/K<<" trainAccuracy "<<double(correct)/K<<" codeChanges "<<changed<<" finalDiffVsBase "<<diff<<" exactTotalUpdates "<<N*4+K<<"\n";
  save(5);
 }
}
