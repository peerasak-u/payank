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
struct Map {int fd;std::size_t n;void *p; Map(const char *f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
int main(int argc,char**argv){if(argc!=6)abort();Map xfile(argv[1]),yfile(argv[2]);const uint32_t*x=(const uint32_t*)xfile.p;const float*y=(const float*)yfile.p;size_t n=xfile.n/(84*4);if(yfile.n!=n*8)abort();int bits=atoi(argv[3]),H=1<<bits,mask=H-1,hard=atoi(argv[4]);std::string out=argv[5];std::vector<float>w(H,0),acc(H,.25),average(H,0);std::vector<uint32_t>ids(n);std::iota(ids.begin(),ids.end(),0);std::mt19937 rng(3701);float bias=0,ba=.25,ab=0;int averaged=0;
auto save=[&](int ep){std::vector<float>v(H);float b=bias;if(averaged){for(int i=0;i<H;i++)v[i]=average[i]/averaged;b=ab/averaged;}else v=w;std::ofstream f(out+"-ep"+std::to_string(ep)+".f32",std::ios::binary);f.write((char*)&b,4);f.write((char*)v.data(),H*4);};
for(int ep=1;ep<=6;ep++){std::shuffle(ids.begin(),ids.end(),rng);double loss=0;float eta=.18f/(1.f+.12f*(ep-1));for(uint32_t i:ids){const uint32_t*r=x+size_t(i)*84;float z=bias;for(int j=0;j<41;j++)z+=w[r[3+j]&mask];z=std::clamp(z,-18.f,18.f);float p=1.f/(1.f+expf(-z)),t=hard?(float)r[2]:y[2*i],g=(p-t)*std::min(4.f,y[2*i+1]);loss+=-(t*logf(std::max(p,1e-7f))+(1-t)*logf(std::max(1-p,1e-7f)));ba+=g*g;bias-=eta*g/sqrtf(ba);for(int j=0;j<41;j++){uint32_t k=r[3+j]&mask;float a=acc[k]+g*g;acc[k]=a;w[k]-=eta*(g+0.00004f*w[k])/sqrtf(a);}}
if(ep>=3){for(int k=0;k<H;k++)average[k]+=w[k];ab+=bias;averaged++;}
if(ep==2||ep==4||ep==6)save(ep);std::cout<<out<<" epoch "<<ep<<" loss "<<loss/n<<std::endl;}
}
