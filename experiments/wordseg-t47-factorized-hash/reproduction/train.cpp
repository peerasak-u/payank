#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
struct Map{int fd;size_t n;void*p;Map(const char*f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
static uint32_t mix(uint32_t x){x^=(x>>11)^0x9e3779b9u;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}
int main(int argc,char**argv){if(argc!=5)abort();Map xf(argv[1]),tf(argv[2]);int bits=atoi(argv[3]),B=1<<bits,H=B*2,mask=B-1;std::string name=argv[4];const uint32_t*x=(const uint32_t*)xf.p,*t=(const uint32_t*)tf.p;size_t n=xf.n/(84*4);if(tf.n!=n*12)abort();std::vector<float>w(H,0),acc(H,.25),avg(H,0),y(n),rw(n);std::vector<uint32_t>m2(1<<20),ids(n);for(int i=0;i<(1<<20);i++)m2[i]=B+(mix(i)&mask);for(size_t i=0;i<n;i++){uint32_t u=t[i*3+2];float s;__builtin_memcpy(&s,&u,4);y[i]=s;float p=1/(1+expf(-s));rw[i]=.2f+4*p*(1-p);}std::iota(ids.begin(),ids.end(),0);std::mt19937 rng(4701);float b=0,ba=.25,ab=0;int averaged=0;
auto save=[&](int ep){std::vector<float>v(H);float z=b;if(averaged){for(int k=0;k<H;k++)v[k]=avg[k]/averaged;z=ab/averaged;}else v=w;std::ofstream f(name+"-ep"+std::to_string(ep)+".f32",std::ios::binary);f.write((char*)&z,4);f.write((char*)v.data(),H*4);};
for(int ep=1;ep<=6;ep++){std::shuffle(ids.begin(),ids.end(),rng);double loss=0,wm=0;float eta=.05f/(1.f+.10f*(ep-1));for(uint32_t i:ids){const uint32_t*r=x+size_t(i)*84;float z=b;uint32_t ix[82];for(int j=0;j<41;j++){uint32_t id=r[3+j];ix[2*j]=id&mask;ix[2*j+1]=m2[id];z+=w[ix[2*j]]+w[ix[2*j+1]];}float e=z-y[i];loss+=rw[i]*e*e;wm+=rw[i];float g=std::clamp(e*rw[i],-12.f,12.f);ba+=g*g;b-=eta*g/sqrtf(ba);for(int j=0;j<82;j++){uint32_t k=ix[j];float a=acc[k]+g*g;acc[k]=a;w[k]-=eta*(g+.00008f*w[k])/sqrtf(a);}}
if(ep>=3){for(int k=0;k<H;k++)avg[k]+=w[k];ab+=b;averaged++;}
if(ep==2||ep==4||ep==6)save(ep);std::cout<<name<<" epoch "<<ep<<" weightedMSE "<<loss/wm<<std::endl;}
}
