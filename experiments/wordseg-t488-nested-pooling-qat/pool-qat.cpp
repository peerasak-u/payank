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
 if(argc!=12)abort();
 const std::string name=argv[1],warm=argv[7];const char arm=name[0];if(arm!='D'&&arm!='R'&&arm!='S')abort(); const int groupsS[2][5]={{21,23,25,27,29},{22,24,26,28,30}},groupsR[2][5]={{21,22,25,26,29},{23,24,27,28,30}};const auto groups=arm=='R'?groupsR:groupsS; Map clean(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4);if(clean.n%(43*4))abort();
 Map targets(argv[10]);if(targets.n!=N*4)abort();const float*soft=(const float*)targets.p; Map weights(argv[11]); if(weights.n!=N*4)abort(); const float*weight=(const float*)weights.p; for(size_t i=0;i<N;i++)if(!std::isfinite(weight[i])||weight[i]<=0)abort();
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
  std::cout<<"checkpoint "<<tag<<" counts ";for(int c:cnt)std::cout<<c<<" ";std::cout<<"scale "<<scale<<" bias "<<bias<<" updates "<<(uint64_t)N*ep<<"\n";
 };
 save(0);
 for(int ep=1;ep<=epochs;ep++){
  std::shuffle(order.begin(),order.end(),rng);double loss=0;uint64_t correct=0,changed=0;
  for(uint32_t i:order){
   const uint32_t*r=C+43ull*i;const float y=soft[i];const uint32_t*f=r+2;
   int sum=0;bool active[31]={};int winners[2][2]={{-1,-1},{-1,-1}};int winningValues[2][2]={{0,0},{0,0}};
   if(arm=='D'){for(int j=0;j<31;j++){sum+=levels[q[f[j]&mask]];active[j]=true;}}
   else {for(int j=0;j<21;j++){sum+=levels[q[f[j]&mask]];active[j]=true;}for(int k=0;k<2;k++){int hi=0,lo=0,hiSlot=-1,loSlot=-1;for(int j:groups[k]){int v=levels[q[f[j]&mask]];if(v>=hi&&(v>hi||hiSlot<0)){hi=v;hiSlot=j;}if(v<=lo&&(v<lo||loSlot<0)){lo=v;loSlot=j;}}sum+=hi+lo;winners[k][0]=hiSlot;winners[k][1]=loSlot;winningValues[k][0]=hi;winningValues[k][1]=lo;}}

   // Match production quantized arithmetic: integer sum then scale and bias
   float z=sum*scale+bias,p=sigmoid(z),g=(p-y)*weight[i];
   if(arm!='D')for(int k=0;k<2;k++){int hi=winners[k][0],lo=winners[k][1];if(hi>=0&&(winningValues[k][0]>0||g<0))active[hi]=true;if(lo>=0&&(winningValues[k][1]<0||g>0))active[lo]=true;}
   correct+=(z>0)==(y>.5);loss+=weight[i]*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));
   ba+=g*g;bias-=rate*g/sqrtf(ba);
   const float ratio=scale/initialScale;
   // STE through nearest-code selection; clipping keeps latent values in representable range.
   for(int j=0;j<31;j++){if(!active[j])continue;const uint32_t k=f[j]&mask;float dw=g*ratio+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);uint8_t next=project(v[k]);changed+=next!=q[k];q[k]=next;}
   // Optional global scale learning (same one scalar as deployment). Since latent q assignments
   // use fixed initial-scale units, d(log scale) = g * sum * scale. Constrained, train-only.
   if(learnScale){float ds=g*sum*scale;sa+=ds*ds;logscale=std::clamp(logscale-.004*ds/sqrtf(sa),std::log(.004),std::log(.03));scale=(float)std::exp(logscale);}
  }
  std::cout<<name<<" ep "<<ep<<" loss "<<loss/N<<" trainAccuracy "<<double(correct)/N<<" codeChanges "<<changed<<" updates "<<N<<"\n";
  if(ep==1||ep==2||ep==4||ep==8||ep==16)save(ep);
 }
}
