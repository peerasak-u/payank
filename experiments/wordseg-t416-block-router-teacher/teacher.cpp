#include "chain.hpp"
#include <algorithm>
#include <cstdint>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <iterator>
#include <cassert>
constexpr int H=1<<18;constexpr float scale=.01432486979788792f,rate=.08f;
constexpr std::array<int,4>levels{-127,-32,0,33};
struct Run{int n,known;std::vector<int>m;std::vector<std::vector<int>>f;};
struct Head{std::vector<float>v,ada;std::vector<uint8_t>q;std::vector<double>g;float bias=0,ba=.01f;Head():v(H,0),ada(H,.001f),q(H,2),g(H,0){}};
uint8_t project(float v){int best=2;float e=v*v;for(int j:{0,1,3}){float d=v-levels[j]*scale,c=d*d;if(c<e){e=c;best=j;}}return best;}
std::vector<Run> load(const std::string&path){std::ifstream f(path,std::ios::binary);if(!f)throw std::runtime_error("file");auto get=[&](){uint32_t x;f.read((char*)&x,4);if(!f)throw std::runtime_error("truncated");return int(x);};std::vector<Run>r;while(f.peek()!=EOF){Run q;q.n=get();q.known=get();if(q.n<2||q.known<1||q.known>=q.n)throw std::runtime_error("run");q.m.push_back(1);int known=0;for(int i=1;i<q.n;i++){int m=get();if(m<0||m>2)throw std::runtime_error("mask");q.m.push_back(m);known+=m!=2;}q.m.push_back(1);if(known!=q.known)throw std::runtime_error("known");for(int i=0;i<q.n;i++){int c=get();if(c!=62&&c!=32)throw std::runtime_error("feature count");q.f.emplace_back();for(int j=0;j<c;j++){int k=get();if(k<0||k>=H)throw std::runtime_error("hash range");q.f.back().push_back(k);}}r.push_back(std::move(q));}return r;}
int main(int argc,char**argv){if(argc!=4)return 2;std::string name=argv[1],mode=argv[2];bool joint=mode=="joint";if(!joint&&mode!="independent")return 2;
 auto runs=load(argv[3]);std::array<Head,4>h;std::vector<int>order(runs.size()),seen(H,0);std::iota(order.begin(),order.end(),0);std::mt19937 rng(6101);
 auto save=[&](int ep){std::string p=name+"-ep"+std::to_string(ep);std::ofstream f(p+".bin",std::ios::binary);for(int x:levels){int8_t t=x;f.write((char*)&t,1);}for(auto &a:h){for(int i=0;i<H;i+=4){uint8_t b=0;for(int j=0;j<4;j++){if(a.q[i+j]!=project(a.v[i+j]))throw std::runtime_error("QAT parity");b|=a.q[i+j]<<(2*j);}f.write((char*)&b,1);}}std::ofstream c(p+".json");c<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":[";for(int j=0;j<4;j++)c<<(j?",":"")<<h[j].bias;c<<"],\"mode\":\""<<mode<<"\",\"bits\":18}\n";if(!f||!c)throw std::runtime_error("checkpoint");};
 save(0);int stamp=0;for(int ep=1;ep<=2;ep++){std::shuffle(order.begin(),order.end(),rng);double loss=0;int64_t known=0,updates=0,features=0,changed=0;for(int no:order){const auto&r=runs[no];std::vector<V4>v(r.n);std::vector<int>touched;stamp++;for(int i=0;i<r.n;i++){V4 z;for(int j=0;j<4;j++){int sum=0;for(int k:r.f[i])sum+=levels[h[j].q[k]];z[j]=double(sum)*double(scale)+double(h[j].bias);}v[i]=potential(z,joint);for(int k:r.f[i])if(seen[k]!=stamp){seen[k]=stamp;touched.push_back(k);}features+=r.f[i].size();}
 std::vector<int>all(r.n+1,2);all.front()=all.back()=1;auto a=chain(v,all),b=chain(v,r.m);loss+=(a.Z-b.Z)/r.known;known+=r.known;V4 bg{0,0,0,0};
 for(int i=0;i<r.n;i++){V4 x;for(int k=0;k<4;k++)x[k]=(a.pair[i][k]-b.pair[i][k])/r.known;auto d=headgrad(x,joint);for(int j=0;j<4;j++){bg[j]+=d[j];for(int k:r.f[i])h[j].g[k]+=d[j];}}
 std::sort(touched.begin(),touched.end());for(int j=0;j<4;j++){auto &w=h[j];float g=float(bg[j]);w.ba+=g*g;w.bias-=rate*g/std::sqrt(w.ba);for(int k:touched){float dw=float(w.g[k])+.00002f*w.v[k];w.ada[k]+=dw*dw;w.v[k]=std::clamp(w.v[k]-rate*dw/std::sqrt(w.ada[k]),levels[0]*scale,levels[3]*scale);auto p=project(w.v[k]);changed+=p!=w.q[k];w.q[k]=p;w.g[k]=0;updates++;}}
 }
 std::cout<<"{\"epoch\":"<<ep<<",\"runs\":"<<runs.size()<<",\"known\":"<<known<<",\"featureOccurrences\":"<<features<<",\"weightUpdates\":"<<updates<<",\"codeChanges\":"<<changed<<",\"meanNLLPerRunKnown\":"<<loss/runs.size()<<"}\n"<<std::flush;save(ep);}
}
