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
 if(argc!=6)abort();
 Map clean(argv[1]),group(argv[2]);const uint32_t*C=(const uint32_t*)clean.p;size_t N=clean.n/172;if(clean.n%172||group.n!=N)abort();const uint8_t*G=(const uint8_t*)group.p;
 int held=std::stoi(argv[3]),seed=std::stoi(argv[4]);bool dro=std::stoi(argv[5]);constexpr int B=18,H=1<<B,mask=H-1;const std::array<int8_t,4>levels{-127,-32,0,33};
 constexpr double initScale=.01432486979788792,penalty=.03;const float scale=initScale,lo=levels[0]*scale,hi=levels[3]*scale,rate=.08f;
 std::vector<float>v(H,0),ada(H,1e-3f);std::vector<uint8_t>q(H,2);
 float bias=-.8f,ba=.01f;std::mt19937 rng(seed);std::vector<uint32_t>order,testing;
 size_t nGroup=*std::max_element(G,G+N)+1;
 std::vector<double>n(nGroup),pos(nGroup),entropy(nGroup),gw(nGroup,1);
 for(size_t i=0;i<N;i++){if(G[i]==held){testing.push_back(i);continue;}order.push_back(i);n[G[i]]++;pos[G[i]]+=C[i*43];}
 if(testing.empty()||order.empty())abort();
 for(size_t j=0;j<nGroup;j++)if(n[j]){double p=std::clamp(pos[j]/n[j],.001,.999);entropy[j]=-p*log(p)-(1-p)*log(1-p);}
 auto project=[&](float x){int best=2;float error=x*x;for(int j:{0,1,3}){float d=x-levels[j]*scale,e=d*d+penalty;if(e<error){error=e;best=j;}}return(uint8_t)best;};
 for(int ep=1;ep<=4;ep++){
  std::shuffle(order.begin(),order.end(),rng);std::vector<double>loss(nGroup);
  for(auto i:order){const uint32_t*r=C+43ull*i;float y=r[0];const uint32_t*f=r+2;int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];float z=sum*scale+bias,p=sigmoid(z),g=(p-y)*(dro?gw[G[i]]:1.f);
   loss[G[i]]+=-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f));ba+=g*g;bias-=rate*g/sqrtf(ba);
   for(int j=0;j<31;j++){uint32_t k=f[j]&mask;float dw=g+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);q[k]=project(v[k]);}
  }
  // Adaptive group multiplier: average entropy-normalized train loss; weights fixed during epoch.
  // Iterative normalization by weighted group size before clipping (no held stats).
  if(dro&&ep<4){
   double avg=0;for(size_t j=0;j<nGroup;j++)if(n[j])avg+=loss[j]/entropy[j];avg/=order.size();
   for(size_t j=0;j<nGroup;j++)if(n[j])gw[j]=std::clamp(gw[j]*exp((loss[j]/n[j]/entropy[j])-avg),.5,2.);
   double mean=0;for(size_t j=0;j<nGroup;j++)mean+=n[j]*gw[j];mean/=order.size();
   for(size_t j=0;j<nGroup;j++)if(n[j])gw[j]=std::clamp(gw[j]/mean,.5,2.);
  }
 }
 uint64_t tp=0,pred=0,gold=0,exact=0;double loss=0;
 for(auto i:testing){const uint32_t*r=C+43ull*i;float y=r[0];int sum=0;for(int j=0;j<31;j++)sum+=levels[q[r[j+2]&mask]];float z=sum*scale+bias,p=sigmoid(z);bool b=z>0;tp+=b&&y;pred+=b;gold+=y;exact+=b==bool(y);loss+=-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f));}
 std::array<int,4>freq{};for(auto x:q)freq[x]++;double ent=0;for(auto c:freq)if(c)ent-=(double)c/H*log2((double)c/H);
 std::cout<<std::setprecision(12)<<"{\"heldGroup\":"<<held<<",\"seed\":"<<seed<<",\"dro\":"<<dro<<",\"nTrain\":"<<order.size()<<",\"nHeld\":"<<testing.size()<<",\"tp\":"<<tp<<",\"pred\":"<<pred<<",\"gold\":"<<gold<<",\"boundaryF1\":"<<2.*tp/(pred+gold)<<",\"accuracy\":"<<double(exact)/testing.size()<<",\"loss\":"<<loss/testing.size()<<",\"estimatedWeightEntropyBytes\":"<<ent*H/8<<",\"codeCounts\":["<<freq[0]<<","<<freq[1]<<","<<freq[2]<<","<<freq[3]<<"],\"groupWeights\":[";
 for(size_t j=0;j<nGroup;j++){if(j)std::cout<<",";std::cout<<gw[j];}std::cout<<"]}\n";
}
