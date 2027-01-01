#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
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
 if(argc!=10)abort(); Map clean(argv[1]),legacy(argv[2]),excluded(argv[3]);int bits=atoi(argv[4]),H=1<<bits,mask=H-1,epochs=atoi(argv[5]);float mix=atof(argv[6]);std::string name=argv[7];const uint32_t*C=(const uint32_t*)clean.p,*L=(const uint32_t*)legacy.p;const uint8_t*E=(const uint8_t*)excluded.p;size_t N=clean.n/(43*4),M=legacy.n/(84*4);
 std::vector<uint32_t>order;order.reserve(N+(mix>0?M:0));for(uint32_t i=0;i<N;i++)order.push_back(i);if(mix>0)for(uint32_t i=0;i<M;i++){if(L[84ull*i]>=excluded.n)abort();if(!E[L[84ull*i]])order.push_back(i+N);}
 // Zero initialization, not pretrained. Same architecture and optimization in both arms.
 std::vector<float>w(H,0),ada(H,1e-3f);float bias=-0.8,ba=.01f;std::mt19937 rng(6101);const float rate=.08f;Map rowW(argv[8]);const float*rw=(const float*)rowW.p;assert(rowW.n==N*4);bool hard=atoi(argv[9]);
 auto save=[&](int ep){const std::string tag=name+"-ep"+std::to_string(ep);std::ofstream f(tag+"-float-private.f32",std::ios::binary);f.write((char*)w.data(),H*4);f.write((char*)&bias,4);
 // Fit 4 centroids on learned weights only, no evaluation statistics.
 float min=*std::min_element(w.begin(),w.end()),max=*std::max_element(w.begin(),w.end());float c[4]={min*.6f,min*.15f,0,max*.5f};
 for(int t=0;t<24;t++){double sums[4]={},count[4]={};for(float x:w){int a=0;for(int j=1;j<4;j++)if(std::abs(x-c[j])<std::abs(x-c[a]))a=j;sums[a]+=x;count[a]++;}for(int j=0;j<4;j++)if(count[j])c[j]=sums[j]/count[j];}
 std::sort(c,c+4);float scale=std::max(std::abs(c[0]),std::abs(c[3]))/127.f;if(scale<1e-8)scale=1;
 int8_t cc[4];for(int j=0;j<4;j++)cc[j]=(int8_t)std::clamp(int(std::round(c[j]/scale)),-127,127);std::vector<uint8_t>b(4+H/4+1);for(int j=0;j<4;j++)b[j]=(uint8_t)cc[j];for(int i=0;i<H;i++){int a=0;for(int j=1;j<4;j++)if(std::abs(w[i]-cc[j]*scale)<std::abs(w[i]-cc[a]*scale))a=j;b[4+(i>>2)]|=a<<((i&3)*2);}std::ofstream o(tag+".bin",std::ios::binary);o.write((char*)b.data(),b.size());std::ofstream g(tag+".json");g.precision(10);g<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<bits<<"}\n";
 };
 for(int ep=1;ep<=epochs;ep++){std::shuffle(order.begin(),order.end(),rng);double loss=0,mass=0;for(uint32_t i:order){bool cl=i<N;const uint32_t*r=cl?C+43ull*i:L+84ull*(i-N);float y,wt;const uint32_t*f;if(cl){y=hard?r[0]:(r[0]?(r[1]?1:.85f):0);wt=rw[i];f=r+2;}else{y=r[2];wt=mix;f=r+3;}float z=bias;for(int j=0;j<41;j++)z+=w[f[j]&mask];float p=sigmoid(z),g=wt*(p-y);loss+=wt*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));mass+=wt;ba+=g*g;bias-=rate*g/sqrtf(ba);for(int j=0;j<41;j++){uint32_t k=f[j]&mask;float v=g+0.00002f*w[k];ada[k]+=v*v;w[k]-=rate*v/sqrtf(ada[k]);}}
 std::cout<<name<<" ep "<<ep<<" loss "<<loss/mass<<" updates "<<order.size()<<std::endl;if(ep==2||ep==4||ep==8)save(ep);}
}
