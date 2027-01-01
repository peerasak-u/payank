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
int main(int argc,char**argv){if(argc!=9)abort();Map xfile(argv[1]),tfile(argv[2]),origfile(argv[3]),packedfile(argv[4]);int bit=atoi(argv[5]),K=1<<bit,H=1<<20;float reg=atof(argv[6]);std::string name=argv[7];int shift=atoi(argv[8]),CB=(H>>shift)*K;const uint32_t*x=(const uint32_t*)xfile.p;const float*t=(const float*)tfile.p;const int8_t*orig=(const int8_t*)origfile.p;const int8_t*levels=(const int8_t*)packedfile.p;size_t n=xfile.n/(84*4);if(tfile.n!=8*n||origfile.n!=H||packedfile.n!=CB+(size_t(H)*bit+7)/8+1)abort();
std::vector<uint32_t>offset(H+1,0),ix(n*41),perm(H);std::vector<float>res(n),wt(n);std::vector<uint8_t>code(H);
const uint8_t*packed=(const uint8_t*)packedfile.p+CB;for(int k=0;k<H;k++){size_t at=size_t(k)*bit;code[k]=((packed[at/8]|(packed[at/8+1]<<8))>>(at%8))&(K-1);}
for(size_t i=0;i<n;i++){const uint32_t*r=x+84*i;int diff=0;for(int j=0;j<41;j++){uint32_t k=r[3+j];offset[k+1]++;diff+=int(levels[((k>>shift)*K)+code[k]]);}wt[i]=t[2*i+1];res[i]=diff-t[2*i];}
for(int k=0;k<H;k++)offset[k+1]+=offset[k];auto pos=offset;for(uint32_t i=0;i<n;i++)for(int j=0;j<41;j++)ix[pos[x[size_t(i)*84+3+j]]++]=i;
std::iota(perm.begin(),perm.end(),0);std::mt19937 rng(3901);float b=0;
auto center=[&](){double a=0,c=0;for(size_t i=0;i<n;i++){a+=wt[i]*res[i];c+=wt[i];}float z=a/c;b-=z;for(size_t i=0;i<n;i++)res[i]-=z;};
auto report=[&](int ep,int changed){double a=0,c=0;for(size_t i=0;i<n;i++){a+=wt[i]*res[i]*res[i];c+=wt[i];}std::cout<<name<<" ep "<<ep<<" weightedMSE "<<a/c<<" biasInUnits "<<b<<" changed "<<changed<<std::endl;};
auto save=[&](int ep){std::vector<uint8_t>blob(CB+(size_t(H)*bit+7)/8+1);for(int j=0;j<CB;j++)blob[j]=(uint8_t)levels[j];for(int k=0;k<H;k++){size_t at=size_t(k)*bit;uint16_t v=uint16_t(code[k])<<(at%8);blob[CB+at/8]|=v&255;blob[CB+at/8+1]|=v>>8;}std::ofstream f(name+"-ep"+std::to_string(ep)+".bin",std::ios::binary);f.write((char*)blob.data(),blob.size());std::ofstream g(name+"-ep"+std::to_string(ep)+".bias");g.precision(10);g<<b;};
center();report(0,0);save(0);
for(int ep=1;ep<=4;ep++){std::shuffle(perm.begin(),perm.end(),rng);int changed=0;for(uint32_t k:perm){uint32_t lo=offset[k],hi=offset[k+1];if(lo==hi)continue;double g=reg*(int(levels[((k>>shift)*K)+code[k]])-orig[k]),h=reg;for(uint32_t j=lo;j<hi;){uint32_t i=ix[j],a=j+1;while(a<hi&&ix[a]==i)a++;int count=a-j;g+=wt[i]*res[i]*count;h+=wt[i]*count*count;j=a;}int c=code[k],best=c;double min=0;for(int j=0;j<K;j++){int d=int(levels[((k>>shift)*K)+j])-levels[((k>>shift)*K)+c];double v=2*g*d+h*d*d;if(v<min-1e-6){min=v;best=j;}}if(best!=c){int d=int(levels[((k>>shift)*K)+best])-levels[((k>>shift)*K)+c];code[k]=best;changed++;for(uint32_t j=lo;j<hi;j++)res[ix[j]]+=d;}}center();report(ep,changed);if(ep==1||ep==2||ep==4)save(ep);}
}
