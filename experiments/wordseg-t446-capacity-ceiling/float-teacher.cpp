#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
#include <stdexcept>
#include <ctime>
constexpr uint32_t H=1u<<20, P=1u<<22, NPAIR=31*30/2;
constexpr float rate=.08f, lambda=.00002f, ps=.2581988897471611f;
uint32_t pair_id(uint32_t a,uint32_t b,uint32_t i,uint32_t j){
 uint32_t z=a^((b+1u)*2654435769u)^((i*31u+j+1u)*668265261u);
 z=(z^(z>>16))*2146121005u;z=(z^(z>>15))*2221713035u;return (z^(z>>16))&(P-1);
}
template<class T>std::vector<T> load(const std::string &name){
 std::ifstream f(name,std::ios::binary|std::ios::ate);if(!f)throw std::runtime_error(name);auto b=f.tellg();if(b<0||b%sizeof(T))throw std::runtime_error("size");std::vector<T> v(size_t(b)/sizeof(T));f.seekg(0);f.read((char*)v.data(),b);if(!f)throw std::runtime_error("read");return v;
}
template<class T>void save(const std::string&name,const std::vector<T>&v){
 std::ofstream f(name,std::ios::binary);f.write((const char*)v.data(), v.size()*sizeof(T));if(!f)throw std::runtime_error("write");
}
float sig(float z){return 1.f/(1.f+expf(-std::clamp(z,-15.f,15.f)));}
int main(int argc,char**argv){
 if(argc!=7)throw std::runtime_error("name matrix targets weights seed pair");
 const std::string name=argv[1];const auto x=load<uint32_t>(argv[2]);const auto y=load<float>(argv[3]),w=load<float>(argv[4]);const size_t n=y.size();if(!n||x.size()!=43*n||w.size()!=n)throw std::runtime_error("geometry");
 bool pair=std::stoi(argv[6]);std::vector<uint32_t> pairs(pair?n*NPAIR:0);if(pair)for(size_t k=0;k<n;k++){const auto*f=x.data()+43*k+2;uint32_t q=0;for(uint32_t i=0;i<31;i++)for(uint32_t j=i+1;j<31;j++)pairs[k*NPAIR+q++]=pair_id(f[i],f[j],i,j);if(q!=NPAIR)throw std::runtime_error("pairs");}
 std::vector<float> u(H,0),a(H,1e-3f),v(pair?P:0,0),b(pair?P:0,1e-3f);
 float bias=-.8f,ba=.01f;std::vector<uint32_t> order(n);std::iota(order.begin(),order.end(),0);std::mt19937 rng(std::stoi(argv[5]));
 auto predict=[&](uint32_t k){const auto*f=x.data()+43ull*k+2;float z=0,s=0;for(uint32_t i=0;i<31;i++)z+=u[f[i]&(H-1)];if(pair)for(uint32_t i=0;i<NPAIR;i++)s+=v[pairs[k*NPAIR+i]];return z+ps*s+bias;};
 auto snapshot=[&](int ep){std::string t=name+"-ep"+std::to_string(ep); save(t+"-linear-private.f32",u);if(pair)save(t+"-pair-private.f32",v);std::ofstream f(t+".json");f<<std::setprecision(11)<<"{\"bias\":"<<bias<<",\"threshold\":-0.3,\"pair\":"<<(pair?"true":"false")<<",\"params\":"<<(u.size()+v.size()+1)<<",\"pairScale\":"<<ps<<",\"updates\":"<<(uint64_t)n*ep<<"}\n";std::vector<float> z(std::min(n,size_t(256)));for(uint32_t k=0;k<z.size();k++)z[k]=predict(k);save(t+"-fixture-private.f32",z);};
 for(int ep=1;ep<=16;ep++){
  std::shuffle(order.begin(),order.end(),rng);double loss=0;uint64_t correct=0;
  for(uint32_t k:order){const auto*f=x.data()+43ull*k+2;float z=predict(k),p=sig(z),g=(p-y[k])*w[k];correct+=(z>0)==(y[k]>.5f);loss+=w[k]*(-y[k]*logf(std::max(p,1e-7f))-(1-y[k])*logf(std::max(1-p,1e-7f)));ba+=g*g;bias-=rate*g/sqrtf(ba);
   for(uint32_t j=0;j<31;j++){uint32_t i=f[j]&(H-1);float d=g+lambda*u[i];a[i]+=d*d;u[i]-=rate*d/sqrtf(a[i]);}
   if(pair)for(uint32_t j=0;j<NPAIR;j++){uint32_t i=pairs[k*NPAIR+j];float d=g*ps+lambda*v[i];b[i]+=d*d;v[i]-=rate*d/sqrtf(b[i]);}
  }
  if(!std::isfinite(loss)||!std::isfinite(bias))throw std::runtime_error("nonfinite");
  std::cout<<ep<<" loss "<<loss/n<<" acc "<<double(correct)/n<<" n "<<n<<std::endl;
  if((!pair&&ep==4)||ep==16)snapshot(ep);
 }
}
