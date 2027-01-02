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
 if(argc!=13)abort();const bool head=std::stoi(argv[12]);
 const std::string name=argv[1],warm=argv[7]; Map clean(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4);if(clean.n%(43*4))abort();
 Map targets(argv[10]);if(targets.n!=N*4)abort();const float*soft=(const float*)targets.p; Map weights(argv[11]); if(weights.n!=N*4)abort(); const float*weight=(const float*)weights.p; for(size_t i=0;i<N;i++)if(!std::isfinite(weight[i])||weight[i]<=0)abort();
 constexpr int B=WIDTH,H=1<<B,mask=H-1;const std::array<int8_t,8>levels{-127,-80,-48,-24,0,16,32,64};
 const float initialScale=std::stof(argv[3]),penalty=std::stof(argv[4]);const bool learnScale=std::stoi(argv[5]);const int epochs=std::stoi(argv[6]);
 if(!(initialScale>0)||penalty<0||learnScale)abort();
 // v is a latent weight in units of initialScale (physical units); q projection depends only on v.
 // Actual per-update forward is integer q value sum * current scale; backward STE sends float
 // gradient to v (scaled by current/initial scale if adaptive). No teacher or unquantized forward.
 float scale=initialScale,bias=-0.8f,ba=.01f,sa=.01f;double logscale=std::log(scale);
 std::vector<float>v(H,0),ada(H,1e-3f);std::vector<uint8_t>q(H,4);
 std::vector<uint32_t>order(N);std::iota(order.begin(),order.end(),0);std::mt19937 rng(std::stoi(argv[9]));
 const float lo=levels[0]*initialScale,hi=levels[7]*initialScale,rate=.08f;
 const auto project=[&](float x){int best=4;float error=x*x;for(int j:{0,1,2,3,5,6,7}){const float d=x-levels[j]*initialScale;const float e=d*d+penalty;if(e<error){error=e;best=j;}}return (uint8_t)best;};
 if(warm!="-")abort();
 // Shared sparse table, seven normalized slot groups, tiny jointly trained head.
 const std::array<int,31> group{0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,4,4,4,5,6,5,6,5,6,5,6,5,6};
 const std::array<double,7> norm{1/std::sqrt(2.),.5,.5,.5,1/std::sqrt(7.),1/std::sqrt(5.),1/std::sqrt(5.)};
 std::array<float,73> hw{},ha{};ha.fill(.01f);
 std::mt19937 hrng(std::stoi(argv[9])+35501);std::uniform_real_distribution<float> init(-.1f,.1f);
 if(head){for(int j=0;j<56;j++)hw[j]=init(hrng);for(int j=56;j<64;j++)hw[j]=.05f;}
 auto saveHead=[&](const std::string&tag){std::ofstream g(tag+"-head.json");g<<std::setprecision(11)<<"[";for(size_t j=0;j<hw.size();j++){if(j)g<<",";g<<hw[j];}g<<"]\n";};
 auto save=[&](int ep){
  std::string tag=name+"-ep"+std::to_string(ep);std::vector<uint8_t>b(H+8);std::array<int,8>cnt{};
  for(int j=0;j<8;j++)b[j]=(uint8_t)levels[j];
  for(int i=0;i<H;i++){if(q[i]!=project(v[i]))abort();b[8+i]=q[i];cnt[q[i]]++;}
  std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());
  std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";
  if(head)saveHead(tag);
  std::cout<<"checkpoint "<<tag<<" counts ";for(int c:cnt)std::cout<<c<<" ";std::cout<<"scale "<<scale<<" bias "<<bias<<" updates "<<(uint64_t)N*ep<<"\n";
 };
 save(0);
 for(int ep=1;ep<=epochs;ep++){
  std::shuffle(order.begin(),order.end(),rng);double loss=0;uint64_t correct=0,changed=0;
  for(uint32_t i:order){
   const uint32_t*r=C+43ull*i;const float y=soft[i];const uint32_t*f=r+2;
   int sum=0;std::array<int,7>gs{};for(int j=0;j<31;j++){const int vj=levels[q[f[j]&mask]];sum+=vj;if(head)gs[group[j]]+=vj;}
   // Integer QAT forward, old baseline update unchanged when head disabled.
   float z=sum*scale+bias;double base=double(sum)*scale+bias;double final=base;
   std::array<double,7>x{},dx{};std::array<double,8>hidden{};std::array<double,73>dh{};
   double gate=0,tanhOut=0,dbase=1,du=0;
   if(head){
    const double margin=base+.3;gate=std::max(0.,1-std::abs(margin)/2);
    if(gate>0){
     for(int k=0;k<7;k++)x[k]=gs[k]*double(scale)*norm[k];
     for(int j=0;j<8;j++){double t=hw[56+j];for(int k=0;k<7;k++)t+=hw[7*j+k]*x[k];hidden[j]=std::max(0.,t);}
     double u=hw[72];for(int j=0;j<8;j++)u+=hw[64+j]*hidden[j];tanhOut=std::tanh(u);
     final=base+.75*gate*tanhOut;
     dbase+=.75*tanhOut*(margin>0?-.5:margin<0?.5:0.);
     du=.75*gate*(1-tanhOut*tanhOut);
     for(int j=0;j<8;j++){dh[64+j]=du*hidden[j];if(hidden[j]>0){double back=du*hw[64+j];dh[56+j]=back;for(int k=0;k<7;k++){dh[7*j+k]=back*x[k];dx[k]+=back*hw[7*j+k];}}}
     dh[72]=du;
    }
    z=float(final);
   }
   float p=sigmoid(z),g=(p-y)*weight[i];
   correct+=(z>0)==(y>.5);loss+=weight[i]*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));
   float gb=head?float(g*dbase):g;ba+=gb*gb;bias-=rate*gb/sqrtf(ba);
   const float ratio=scale/initialScale;
   for(int j=0;j<31;j++){const uint32_t k=f[j]&mask;float gj=head?float(g*(dbase+dx[group[j]]*norm[group[j]])):g;float dw=gj*ratio+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);uint8_t next=project(v[k]);changed+=next!=q[k];q[k]=next;}
   if(head&&gate>0)for(int j=0;j<73;j++){float dg=float(g*dh[j]);ha[j]+=dg*dg;hw[j]=std::clamp(hw[j]-.01f*dg/sqrtf(ha[j]),-2.f,2.f);}
   // Optional global scale learning (same one scalar as deployment). Since latent q assignments
   // use fixed initial-scale units, d(log scale) = g * sum * scale. Constrained, train-only.
   if(learnScale){float ds=g*sum*scale;sa+=ds*ds;logscale=std::clamp(logscale-.004*ds/sqrtf(sa),std::log(.004),std::log(.03));scale=(float)std::exp(logscale);}
  }
  std::cout<<name<<" ep "<<ep<<" loss "<<loss/N<<" trainAccuracy "<<double(correct)/N<<" codeChanges "<<changed<<" updates "<<N<<"\n";
  if(ep==1||ep==2||ep==4||ep==8)save(ep);
 }
}
