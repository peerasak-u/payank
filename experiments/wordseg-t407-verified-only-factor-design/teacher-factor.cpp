#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <numeric>
#include <random>
#include <vector>
#include <string>
#include <stdexcept>
static constexpr int B=18,H=1<<B,mask=H-1;static constexpr float scale=.01432486979788792f,rate=.08f;
static constexpr std::array<int8_t,4> levels{-127,-32,0,33};
static float sigmoid(float x){x=std::clamp(x,-15.f,15.f);return 1.f/(1.f+expf(-x));}
static uint8_t project(float x){int best=2;float error=x*x;for(int j:{0,1,3}){float d=x-levels[j]*scale,e=d*d;if(e<error){best=j;error=e;}}return best;}
struct Head{
 std::vector<float>v=std::vector<float>(H,0),ada=std::vector<float>(H,1e-3f);std::vector<uint8_t>q=std::vector<uint8_t>(H,2);float bias=-.8f,ba=.01f;
 float logit(const uint32_t*f)const{int sum=0;for(int j=0;j<31;j++)sum+=levels[q[f[j]&mask]];return sum*scale+bias;}
 void update(const uint32_t*f,float g){ba+=g*g;bias-=rate*g/sqrtf(ba);for(int j=0;j<31;j++){uint32_t k=f[j]&mask;float dw=g+.00002f*v[k];ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),levels[0]*scale,levels[3]*scale);q[k]=project(v[k]);}}
 void save(const std::string&tag){std::vector<uint8_t>b(H/4+5);for(int j=0;j<4;j++)b[j]=(uint8_t)levels[j];for(int i=0;i<H;i++){if(q[i]!=project(v[i]))throw std::runtime_error("quantization");b[4+(i>>2)]|=q[i]<<((i&3)*2);}std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";}
};
struct Grad{double gl,gq,loss;bool ul,uq;};
double bce(double p,double y){p=std::clamp(p,1e-9,1.-1e-9);return -y*log(p)-(1-y)*log1p(-p);}
Grad grad(bool factor,double l,double q,int s,int L,bool sk,bool lk){
 if(!factor)return {lk?l-L:0,sk?q-s:0,(lk?bce(l,L):0)+(sk?bce(q,s):0),lk,sk};
 if(lk){if(sk&&L>s)throw std::runtime_error("non nested");return {l-L,sk&&!L?q-s:0,bce(l,L)+(sk&&!L?bce(q,s):0),true,sk&&!L};}
 if(sk){double p=std::clamp(l+(1-l)*q,1e-9,1.-1e-9),g=(p-s)/(p*(1-p));return{g*(1-q)*l*(1-l),g*(1-l)*q*(1-q),bce(p,s),true,true};}
 return {0,0,0,false,false};
}
static double ds(double z){return 1/(1+exp(-z));}
int main(int argc,char**argv){
 if(argc==2&&std::string(argv[1])=="--fixture"){
  int n=0;for(bool factor:{false,true})for(int sk:{0,1})for(int lk:{0,1})for(int s:{0,1})for(int L:{0,1})for(double z:{-2.,-.3,1.5})for(double w:{-1.2,.2,2.}){
   if(sk&&lk&&L>s)continue;
   auto a=grad(factor,ds(z),ds(w),s,L,sk,lk);
   double dl=(grad(factor,ds(z+1e-5),ds(w),s,L,sk,lk).loss-grad(factor,ds(z-1e-5),ds(w),s,L,sk,lk).loss)/(2e-5);
   double dq=(grad(factor,ds(z),ds(w+1e-5),s,L,sk,lk).loss-grad(factor,ds(z),ds(w-1e-5),s,L,sk,lk).loss)/(2e-5);
   if(std::abs(dl-a.gl)>1e-7||std::abs(dq-a.gq)>1e-7)throw std::runtime_error("gradient");n++;
  }std::cout<<"fixture gradients "<<n<<" passed\n";return 0;
 }
 if(argc!=4)return 1;
 const bool factor=std::string(argv[1])=="factor";if(!factor&&std::string(argv[1])!="independent")return 1;
 const std::string name=argv[3];std::ifstream in(argv[2],std::ios::binary|std::ios::ate);size_t bytes=in.tellg();if(!bytes||bytes%(45*4))throw std::runtime_error("matrix");in.seekg(0);std::vector<uint32_t>M(bytes/4);in.read((char*)M.data(),bytes);size_t N=M.size()/45,slots=0;
 for(size_t i=0;i<N;i++){auto*r=M.data()+45*i;slots+=r[2]+r[3];if(r[0]>1||r[1]>1||r[2]>1||r[3]>1||(!r[2]&&!r[3]))throw std::runtime_error("label/mask");}
 const float norm=float(N)/slots;Head l,q;std::vector<uint32_t>ord(N);std::iota(ord.begin(),ord.end(),0);std::mt19937 rng(6101);
 l.save(name+"-L-ep0");q.save(name+"-Q-ep0");
 for(int ep=1;ep<=2;ep++){
  std::shuffle(ord.begin(),ord.end(),rng);double loss=0;size_t nl=0,nq=0;
  for(uint32_t i:ord){auto*r=M.data()+45ull*i;const auto*f=r+4;float pl=sigmoid(l.logit(f)),pq=sigmoid(q.logit(f));auto g=grad(factor,pl,pq,r[0],r[1],r[2],r[3]);loss+=g.loss;if(g.ul){l.update(f,norm*g.gl);nl++;}if(g.uq){q.update(f,norm*g.gq);nq++;}}
  l.save(name+"-L-ep"+std::to_string(ep));q.save(name+"-Q-ep"+std::to_string(ep));std::cout<<name<<" ep "<<ep<<" lossPerKnownCriterion "<<loss/slots<<" Lupdates "<<nl<<" Qupdates "<<nq<<" examples "<<N<<" knownSlots "<<slots<<"\n";
 }
}
