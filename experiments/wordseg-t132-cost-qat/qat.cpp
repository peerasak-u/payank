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
 if(argc!=11)abort();
 const std::string name=argv[1],warm=argv[7]; Map clean(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4);if(clean.n%(43*4))abort();
 constexpr int B=18,H=1<<B,mask=H-1;const std::array<int8_t,4>levels{-127,-32,0,33};
 const float initialScale=std::stof(argv[3]),penalty=std::stof(argv[4]);const bool learnScale=std::stoi(argv[5]);const int epochs=std::stoi(argv[6]);
 if(!(initialScale>0)||penalty<0)abort();
 // v is a latent weight in units of initialScale (physical units); q projection depends only on v.
 // Actual per-update forward is integer q value sum * current scale; backward STE sends float
 // gradient to v (scaled by current/initial scale if adaptive). No teacher or unquantized forward.
 float scale=initialScale,bias=-0.8f,ba=.01f,sa=.01f;double logscale=std::log(scale);
 std::vector<float>v(H,0),ada(H,1e-3f);std::vector<uint8_t>q(H,2);
 std::vector<uint32_t>order(N);std::iota(order.begin(),order.end(),0);std::mt19937 rng(6101);
 const float lo=levels[0]*initialScale,hi=levels[3]*initialScale,rate=.08f;
 const auto project=[&](float x){int best=2;float error=x*x;for(int j:{0,1,3}){const float d=x-levels[j]*initialScale;const float e=d*d+penalty;if(e<error){error=e;best=j;}}return (uint8_t)best;};
 if(warm!="-"){
  std::ifstream f(warm,std::ios::binary);std::vector<uint8_t>b((std::istreambuf_iterator<char>(f)),{});if(b.size()!=H/4+5)abort();
  for(int j=0;j<4;j++)if((int8_t)b[j]!=levels[j])abort();
  for(int i=0;i<H;i++){q[i]=(b[4+(i>>2)]>>((i&3)*2))&3;v[i]=levels[q[i]]*initialScale;if(project(v[i])!=q[i])abort();}
  bias=std::stof(argv[8]);  // frozen champion threshold absorbed in initial warm bias
 }
 // Normalize mean training sample weight to 1, using train-only class counts.
 const float neg=std::stof(argv[9]),pos=std::stof(argv[10]);size_t positive=0;
 for(size_t i=0;i<N;i++)positive+=C[43ull*i];
 if(positive!=74622||N!=291820)abort();
 const float denom=(neg*(N-positive)+pos*positive)/N;
 const float negNorm=neg/denom,posNorm=pos/denom;
 std::cout<<"class weights "<<negNorm<<" "<<posNorm<<" positives "<<positive<<" positions "<<N<<"\n";
 auto save=[&](int ep){
  std::string tag=name+"-ep"+std::to_string(ep);std::vector<uint8_t>b(H/4+5);std::array<int,4>cnt{};
  for(int j=0;j<4;j++)b[j]=(uint8_t)levels[j];
  for(int i=0;i<H;i++){if(q[i]!=project(v[i]))abort();b[4+(i>>2)]|=q[i]<<((i&3)*2);cnt[q[i]]++;}
  std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());
  std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";
  std::cout<<"checkpoint "<<tag<<" counts "<<cnt[0]<<" "<<cnt[1]<<" "<<cnt[2]<<" "<<cnt[3]<<" scale "<<scale<<" bias "<<bias<<" updates "<<(uint64_t)N*ep<<"\n";
 };
 save(0);
 for(int ep=1;ep<=epochs;ep++){
  std::shuffle(order.begin(),order.end(),rng);double loss=0;uint64_t correct=0,changed=0;
  for(uint32_t i:order){
   const uint32_t*r=C+43ull*i;const float y=r[0];const uint32_t*f=r+2;
   int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];
   // Match production quantized arithmetic: integer sum then scale and bias
   float z=sum*scale+bias,p=sigmoid(z),g=p-y;
   const float sampleWeight=y?posNorm:negNorm; if(sampleWeight!=1.f)g*=sampleWeight;
   correct+=(z>0)==bool(y);loss+=sampleWeight*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));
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
}
