#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <numeric>
#include <random>
#include <vector>
using namespace std;
constexpr int H=32768,R=4096,NF=20,K=4;
struct Row{float base;uint32_t y;int32_t cat;float weight;uint16_t f[NF];};static_assert(sizeof(Row)==56);
int main(){ifstream in("train.bin",ios::binary);uint32_t n;in.read((char*)&n,4);vector<Row> rows(n);in.read((char*)rows.data(),n*sizeof(Row));if(!in)return 2;
 vector<float>w(K*H),g(K*R),wa(K*H),ga(K*R);vector<int> order(n);iota(order.begin(),order.end(),0);mt19937 rng(20270123);
 for(int ep=0;ep<6;ep++){shuffle(order.begin(),order.end(),rng);double loss=0;
 for(int i:order){auto&r=rows[i];float d[K]={},a[K]={},p[K],sum=0;
 for(int k=0;k<K;k++)for(auto f:r.f){d[k]+=w[k*H+f];a[k]+=g[k*R+(f&(R-1))];}
 float maxa=*max_element(a,a+K);for(int k=0;k<K;k++){p[k]=exp(a[k]-maxa);sum+=p[k];}
 float delta=0;for(int k=0;k<K;k++){p[k]/=sum;delta+=p[k]*d[k];}
 float logit=r.base+delta,pr=1/(1+exp(-clamp(logit,-25.f,25.f))),err=(pr-r.y)*r.weight;
 loss+=-log(max(1e-8f,r.y?pr:1-pr));
 for(int k=0;k<K;k++){float eg=err*p[k],target=r.cat<0?.25f:(r.cat==k?1.f:0.f),aux=r.cat<0?.03f:.1f,rg=err*p[k]*(d[k]-delta)+aux*(p[k]-target);
  for(auto f:r.f){float &u=w[k*H+f],&v=g[k*R+(f&(R-1))];u=clamp(u*.9998f-.04f*eg,-2.f,2.f);v=clamp(v*.9998f-.015f*rg,-2.f,2.f);}
 }
 }
 cerr<<"epoch "<<ep+1<<" loss "<<loss/n<<"\n";for(int i=0;i<K*H;i++)wa[i]+=w[i]/6;for(int i=0;i<K*R;i++)ga[i]+=g[i]/6;
 }
 auto quant=[](vector<float>&v,string name){vector<float> m(v.size());transform(v.begin(),v.end(),m.begin(),[](float x){return abs(x);});size_t idx=(m.size()-1)*.99995;nth_element(m.begin(),m.begin()+idx,m.end());float scale=max(m[idx]/127,1e-9f);vector<int8_t>q(v.size());for(size_t i=0;i<v.size();i++)q[i]=int8_t(clamp((int)round(v[i]/scale),-127,127));ofstream out(name+".bin",ios::binary);out.write((char*)q.data(),q.size());return scale;};
 float ws=quant(wa,"experts"),gs=quant(ga,"router");ofstream m("model.json");m<<"{\"expertScale\":"<<ws<<",\"routerScale\":"<<gs<<"}\n";
}
