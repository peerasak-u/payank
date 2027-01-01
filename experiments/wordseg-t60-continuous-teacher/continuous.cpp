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
int main(int argc,char**argv){
 if(argc!=6)abort();Map xfile(argv[1]),tfile(argv[2]),packedfile(argv[3]);const float reg=atof(argv[4]);std::string name=argv[5];const uint32_t*x=(const uint32_t*)xfile.p;const float*t=(const float*)tfile.p;int H=1<<20;const int8_t*levels=(const int8_t*)packedfile.p;const uint8_t*packed=(const uint8_t*)packedfile.p+4;size_t n=xfile.n/(84*4);if(tfile.n!=n*8||packedfile.n!=4+H/4+1)abort();
 std::vector<uint32_t>offset(H+1,0),ix(n*41),perm(H);std::vector<float>res(n),wt(n),w(H),orig(H);
 for(int k=0;k<H;k++)w[k]=orig[k]=levels[(packed[k>>2]>>((k&3)*2))&3];
 for(size_t i=0;i<n;i++){const uint32_t*r=x+84*i;float sum=0;for(int j=0;j<41;j++){uint32_t k=r[3+j];offset[k+1]++;sum+=w[k];}wt[i]=t[2*i+1];res[i]=sum-t[2*i];}
 for(int k=0;k<H;k++)offset[k+1]+=offset[k];auto pos=offset;for(uint32_t i=0;i<n;i++)for(int j=0;j<41;j++)ix[pos[x[size_t(i)*84+3+j]]++]=i;
 std::iota(perm.begin(),perm.end(),0);std::mt19937 rng(6001);float bias=0;
 auto center=[&](){double a=0,c=0;for(size_t i=0;i<n;i++){a+=wt[i]*res[i];c+=wt[i];}float z=a/c;bias-=z;for(size_t i=0;i<n;i++)res[i]-=z;};
 auto report=[&](int ep){double a=0,c=0;for(size_t i=0;i<n;i++){a+=wt[i]*res[i]*res[i];c+=wt[i];}std::cout<<name<<" ep "<<ep<<" MSE "<<a/c<<" bias "<<bias<<std::endl;};
 auto save=[&](int ep){std::ofstream o(name+"-ep"+std::to_string(ep)+"-teacher-private.f32",std::ios::binary);for(size_t i=0;i<n;i++){float v[2]={t[2*i]+res[i],wt[i]};o.write((char*)v,8);}std::ofstream g(name+"-ep"+std::to_string(ep)+"-weights-private.f32",std::ios::binary);g.write((char*)w.data(),w.size()*4);g.write((char*)&bias,4);};
 center();report(0);
 for(int ep=1;ep<=6;ep++){std::shuffle(perm.begin(),perm.end(),rng);for(uint32_t k:perm){uint32_t lo=offset[k],hi=offset[k+1];if(lo==hi)continue;double g=reg*(w[k]-orig[k]),h=reg;for(uint32_t j=lo;j<hi;){uint32_t i=ix[j],z=j+1;while(z<hi&&ix[z]==i)z++;int count=z-j;g+=wt[i]*res[i]*count;h+=wt[i]*count*count;j=z;}float d=std::clamp(float(-g/std::max(h,1e-9)), -5.f,5.f);if(std::abs(d)<1e-6)continue;w[k]+=d;for(uint32_t j=lo;j<hi;j++)res[ix[j]]+=d;}center();report(ep);if(ep==3||ep==6)save(ep);}
}
