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
 const std::string name=argv[1],warm=argv[7]; Map clean(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4);if(clean.n%(43*4))abort();
 Map targets(argv[10]);if(targets.n!=N*4)abort();const float*soft=(const float*)targets.p; Map weights(argv[11]); if(weights.n!=N*4)abort(); const float*weight=(const float*)weights.p; for(size_t i=0;i<N;i++)if(!std::isfinite(weight[i])||weight[i]<=0)abort();
 std::ifstream inSpan(argv[12],std::ios::binary);if(!inSpan)abort();std::vector<std::vector<uint32_t>>spans;uint32_t len;
 while(inSpan.read((char*)&len,4)){if(!len||len>N)abort();std::vector<uint32_t>ix(len);if(!inSpan.read((char*)ix.data(),4ull*len))abort();for(auto j:ix)if(j>=N)abort();spans.push_back(std::move(ix));}
 std::ifstream inNeg(argv[13],std::ios::binary);if(!inNeg)abort();std::vector<std::vector<uint32_t>>neg;
 for(size_t si=0;si<spans.size();si++){uint32_t n;if(!inNeg.read((char*)&n,4)||n>N)abort();std::vector<uint32_t>ix(n);if(n&&!inNeg.read((char*)ix.data(),4ull*n))abort();for(auto j:ix)if((j>>1)>=N)abort();neg.push_back(std::move(ix));}
 char trailing;if(inNeg.read(&trailing,1)||!inNeg.eof())abort();
 if(!inSpan.eof())abort();std::vector<uint32_t>spanOrder(spans.size());std::iota(spanOrder.begin(),spanOrder.end(),0);std::mt19937 spanRng(std::stoi(argv[9])+28801);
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
   int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];
   // Match production quantized arithmetic: integer sum then scale and bias
   float z=sum*scale+bias,p=sigmoid(z),g=(p-y)*weight[i];
   correct+=(z>0)==(y>.5);loss+=weight[i]*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));
   ba+=g*g;bias-=rate*g/sqrtf(ba);
   const float ratio=scale/initialScale;
   // STE through nearest-code selection; clipping keeps latent values in representable range.
   for(int j=0;j<31;j++){const uint32_t k=f[j]&mask;float dw=g*ratio+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);uint8_t next=project(v[k]);changed+=next!=q[k];q[k]=next;}
   // Optional global scale learning (same one scalar as deployment). Since latent q assignments
   // use fixed initial-scale units, d(log scale) = g * sum * scale. Constrained, train-only.
   if(learnScale){float ds=g*sum*scale;sa+=ds*ds;logscale=std::clamp(logscale-.004*ds/sqrtf(sa),std::log(.004),std::log(.03));scale=(float)std::exp(logscale);}
  }
  // Fixed temperature exact gold span probability. All gaps evaluated simultaneously.
  std::shuffle(spanOrder.begin(),spanOrder.end(),spanRng);double spanLoss=0;size_t allOK=0;std::vector<double>ps;
  std::vector<std::pair<uint32_t,double>>grads;
  for(uint32_t si:spanOrder){
    const auto&ix=spans[si];ps.clear();grads.clear();double logQ=0;bool ok=true;
    const double temperature=std::sqrt(double(ix.size()));
    for(uint32_t j:ix){const uint32_t*r=C+43ull*j;if(r[0]>1)abort();unsigned y=r[0];int zs=0;for(int t=0;t<31;t++)zs+=levels[q[r[2+t]&mask]];
      double z=zs*scale+bias+.3;double p=1./(1.+std::exp(-z));ps.push_back(p);ok&=(z>0)==bool(y);
      double signedMargin=(1-2.0*y)*z;logQ-=std::max(0.,signedMargin)+std::log1p(std::exp(-std::abs(signedMargin)));}
    allOK+=ok;double Q=std::exp(logQ/temperature),bg=0,coef=neg[si].empty()?.5:.25;spanLoss+=coef*(1-Q);
    for(size_t a=0;a<ix.size();a++){const uint32_t*r=C+43ull*ix[a];double g=coef*Q*(ps[a]-r[0])/temperature;bg+=g;for(int t=0;t<31;t++)grads.push_back({r[2+t]&mask,g});}
    if(!neg[si].empty()){
      const auto&ni=neg[si];ps.clear();double ln=0;const double temp=std::sqrt(double(ni.size()));
      for(uint32_t code:ni){const uint32_t*r=C+43ull*(code>>1);unsigned y=code&1;int zs=0;for(int t=0;t<31;t++)zs+=levels[q[r[2+t]&mask]];
        double z=zs*scale+bias+.3,p=1./(1.+std::exp(-z));ps.push_back(p);double sm=(1-2.0*y)*z;ln-=std::max(0.,sm)+std::log1p(std::exp(-std::abs(sm)));}
      double nq=std::exp(ln/temp);spanLoss+=.25*nq;
      for(size_t a=0;a<ni.size();a++){uint32_t code=ni[a];const uint32_t*r=C+43ull*(code>>1);double g=-.25*nq*(ps[a]-(code&1))/temp;bg+=g;for(int t=0;t<31;t++)grads.push_back({r[2+t]&mask,g});}
    }
    // Aggregate from one frozen quantized forward pass, avoiding extra repeated feature updates.
    float gb=bg;ba+=gb*gb;bias-=rate*gb/sqrtf(ba);std::sort(grads.begin(),grads.end(),[](auto a,auto b){return a.first<b.first;});
    const float ratio=scale/initialScale;
    for(size_t i=0;i<grads.size();){const uint32_t k=grads[i].first;size_t j=i+1;double dg=grads[i].second;while(j<grads.size()&&grads[j].first==k)dg+=grads[j++].second;
     float dw=dg*ratio;ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);q[k]=project(v[k]);i=j;
    }
  }
  std::cout<<name<<" span ep "<<ep<<" count "<<spanOrder.size()<<" intact "<<allOK<<" loss "<<spanLoss<<"\n";
  std::cout<<name<<" ep "<<ep<<" loss "<<loss/N<<" trainAccuracy "<<double(correct)/N<<" codeChanges "<<changed<<" updates "<<N<<"\n";
  if(ep==1||ep==2||ep==4||ep==8)save(ep);
 }
}
