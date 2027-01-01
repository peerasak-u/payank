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
 Map select(argv[1]),clean(argv[2]);const uint32_t*S=(const uint32_t*)select.p,*C=(const uint32_t*)clean.p;size_t N=clean.n/(43*4),Nselect=select.n/(43*4);if(clean.n%(43*4)||select.n%(43*4)||N!=357594||Nselect!=324916)abort();
 constexpr int H=1<<18,M=H-1,K=512;
 constexpr float scale=0.014324869961f,bias=-0.51886427402f;
 std::ifstream f(argv[3],std::ios::binary);std::vector<uint8_t>b((std::istreambuf_iterator<char>(f)),{});if(b.size()!=H/4+5)abort();
 std::vector<int8_t>w(H),r(H,0);
 for(int i=0;i<H;i++)w[i]=(int8_t)b[(b[4+(i>>2)]>>((i&3)*2))&3];
 std::vector<double>g(H,0),h(H,0);std::vector<int> ids(H);std::iota(ids.begin(),ids.end(),0);
 for(size_t i=0;i<Nselect;i++){
 const auto*row=S+43*i;int sum=0;
 for(int j=0;j<31;j++)sum+=w[row[j+2]&M];
 const float p=sigmoid(sum*scale+bias),err=p-row[0],curv=p*(1-p);
 for(int j=0;j<31;j++){int k=row[j+2]&M;g[k]+=err;h[k]+=curv;}
 }
 auto utility=[&](int k){return g[k]*g[k]/(h[k]+10.);};
 std::partial_sort(ids.begin(),ids.begin()+K,ids.end(),[&](int a,int b){double x=utility(a),y=utility(b);return x==y?a<b:x>y;});
 ids.resize(K);std::sort(ids.begin(),ids.end());
 std::vector<uint8_t>selected(H,0);for(int k:ids)selected[k]=1;
 std::vector<float>v(H,0),ada(H,.01f);
 std::vector<uint32_t>order(N);std::iota(order.begin(),order.end(),0);std::mt19937 rng(std::stoi(argv[4]));
 for(int ep=0;ep<4;ep++){
 std::shuffle(order.begin(),order.end(),rng);double loss=0;
 for(size_t i:order){
 const auto*row=C+43*i;int sum=0;
 for(int j=0;j<31;j++){int k=row[j+2]&M;sum+=w[k]+r[k];}
 const float p=sigmoid(sum*scale+bias),err=p-row[0];
 loss+=-(float)row[0]*logf(std::max(p,1e-7f))-(1-row[0])*logf(std::max(1-p,1e-7f));
 for(int j=0;j<31;j++){int k=row[j+2]&M;if(!selected[k])continue;
 float dw=err+.005f*v[k];ada[k]+=dw*dw;
 int lo=std::max(-32,-127-(int)w[k]),hi=std::min(32,127-(int)w[k]);
 v[k]=std::clamp(v[k]-.02f*dw/sqrtf(ada[k]),lo*scale,hi*scale);
 r[k]=std::clamp((int)std::lround(v[k]/scale),lo,hi);
 }
 }
 std::cerr<<"epoch "<<ep+1<<" training loss "<<loss/N<<"\n";
 }
 std::ofstream o(argv[5],std::ios::binary);int nz=0,clip=0;
 for(int k:ids){uint8_t buf[4]={(uint8_t)k,(uint8_t)(k>>8),(uint8_t)(k>>16),(uint8_t)r[k]};o.write((char*)buf,4);nz+=r[k]!=0;clip+=abs(r[k])==32;}
 std::cout<<"{\"positions\":"<<N<<",\"buckets\":"<<K<<",\"nonzero\":"<<nz<<",\"clipped32\":"<<clip<<"}\n";
}
