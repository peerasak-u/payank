#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <numeric>
#include <vector>
#include <string>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
#include "dp.hpp"
struct Map{int fd;size_t n;void*p;Map(const char*f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
static float sigmoid(float x){x=std::clamp(x,-15.f,15.f);return 1.f/(1.f+expf(-x));}
struct Counts{int64_t T=0,P=0,S=0,J=0,M=0;};
static Counts count(const std::vector<Node402>&n,const std::vector<uint8_t>&y){
 Counts c;int a=0;for(int b=1;b<(int)n.size();b++){if(b<(int)n.size()-1&&n[b].y&&!y[b])c.M++;if(y[b]||b==(int)n.size()-1){c.P++;if(n[b].pred==a){c.T++;c.S+=n[b].sh;}if(b<(int)n.size()-1)c.J+=n[b].y;a=b;}}return c;
}
static int64_t U(const Counts&c,int64_t num,int64_t den,int prot){return(2*c.T+prot*(c.S+c.J))*den-c.P*num;}
static double E(const std::vector<double>&m,const std::vector<uint8_t>&y){double s=0;for(size_t j=1;j+1<m.size();j++)if(y[j])s+=m[j];return s;}
int main(int argc,char**argv){
 // name state fullmatrix soft weights idx runs f0 metrics plainOracle protOracle mode
 if(argc!=13)abort();std::string name=argv[1],mode=argv[12];bool hinge=(mode=="plain"||mode=="protected");int prot=(mode=="protected"||mode=="disabled-protected")?1:0;
 if(!hinge&&mode!="bce"&&mode!="disabled-plain"&&mode!="disabled-protected")abort();
 constexpr int B=20,H=1<<B,mask=H-1;const std::array<int8_t,8>levels{-127,-80,-48,-24,0,16,32,64};
 Map Cmap(argv[3]),ymap(argv[4]),wmap(argv[5]),imap(argv[6]),rmap(argv[7]),plain(argv[10]),protm(argv[11]);
 const uint32_t*C=(uint32_t*)Cmap.p,*ids=(uint32_t*)imap.p,*r=(uint32_t*)rmap.p;const float*soft=(const float*)ymap.p,*weight=(const float*)wmap.p;
 size_t full=Cmap.n/(43*4),N=imap.n/4;if(!N||Cmap.n!=full*43*4||ymap.n!=full*4||wmap.n!=full*4||imap.n!=N*4||rmap.n%4||plain.n!=N||protm.n!=N)abort();
 int64_t num,den;std::ifstream f0f(argv[8]);f0f>>num>>den;if(!f0f||num<=0||den<=0)abort();double f0=double(num)/den;
 int64_t baseTP,basePred,G,baseShort,Gshort,baseMiss;std::ifstream mf(argv[9]);mf>>baseTP>>basePred>>G>>baseShort>>Gshort>>baseMiss;if(!mf||2*baseTP!=num||basePred+G!=den||Gshort<=0)abort();
 std::vector<std::vector<Node402>>runs;std::vector<std::vector<uint8_t>>oracle;size_t pos=0,ngap=0;const uint8_t*oracleFile=(const uint8_t*)(prot?protm.p:plain.p);
 while(pos<rmap.n/4){size_t n=r[pos++];if(n<2||pos+4*(n-1)>rmap.n/4)abort();std::vector<Node402>nodes(n);
  for(size_t b=1;b<n;b++){auto g=r[pos++],pr=r[pos++],sh=r[pos++],y=r[pos++];nodes[b].gap=g;nodes[b].pred=pr==UINT32_MAX?-1:int(pr);nodes[b].sh=sh;nodes[b].y=y;if(sh>1||y>1||nodes[b].pred>=int(b))abort();
   if(b+1<n){if(g!=ngap||g>=N)abort();ngap++;}else if(g!=UINT32_MAX||y)abort();
  }
  auto o=oracle402(nodes,num,den,prot);for(size_t b=1;b+1<n;b++)if(o[b]!=oracleFile[nodes[b].gap])abort();
  oracle.push_back(std::move(o));runs.push_back(std::move(nodes));
 }if(pos!=rmap.n/4||ngap!=N)abort();
 std::vector<float>v(H),ada(H);std::vector<uint8_t>q(H);float scale,bias,ba;std::ifstream state(argv[2],std::ios::binary);state.read((char*)&scale,4);state.read((char*)&bias,4);state.read((char*)&ba,4);state.read((char*)v.data(),H*4);state.read((char*)ada.data(),H*4);state.read((char*)q.data(),H);if(!state||state.peek()!=EOF||scale!=std::stof(".01432486979788792"))abort();
 const float penalty=.06f,rate=.08f,lo=levels[0]*scale,hi=levels[7]*scale;
 auto project=[&](float x){int best=4;float error=x*x;for(int j:{0,1,2,3,5,6,7}){float d=x-levels[j]*scale,e=d*d+penalty;if(e<error){error=e;best=j;}}return (uint8_t)best;};
 for(int i=0;i<H;i++)if(q[i]!=project(v[i])||!std::isfinite(ada[i])||ada[i]<=0)abort();
 std::vector<uint32_t>occ(H,0),features(N*31);double W=0;
 for(size_t j=0;j<N;j++){size_t i=ids[j];if(i>=full||(j&&i<=ids[j-1])||!(weight[i]>0)||C[43*i]>1)abort();W+=weight[i];for(int k=0;k<31;k++){uint32_t a=C[43*i+2+k]&mask;features[j*31+k]=a;occ[a]++;}}
 for(auto&nodes:runs)for(size_t b=1;b+1<nodes.size();b++)if(nodes[b].y!=C[43*ids[nodes[b].gap]])abort();
 std::vector<double>margin(N),grad(H),hgrad(N);std::vector<float>rawP(N);
 struct Stat{Counts native;double H=0,B=0;int64_t regret=0;};int64_t fixedTP=0,fixedPred=0,fixedShort=0,fixedMiss=0;
 auto eval=[&](bool derive){
  Stat st;std::fill(hgrad.begin(),hgrad.end(),0);
  for(size_t j=0;j<N;j++){int sum=0;const uint32_t*f=&features[j*31];for(int k=0;k<31;k++)sum+=levels[q[f[k]]];float z=sum*scale+bias;rawP[j]=sigmoid(z);
   float dz=static_cast<float>(double(sum)*double(scale)+double(bias));margin[j]=double(dz)+.3;if((margin[j]>0)!=(double(dz)>-.3))abort();size_t i=ids[j];float y=soft[i],p=rawP[j];st.B+=weight[i]*(-y*logf(std::max(p,1e-7f))-(1-y)*logf(std::max(1-p,1e-7f)));
  }st.B/=W;
  for(size_t k=0;k<runs.size();k++){
   auto&n=runs[k];auto&o=oracle[k];std::vector<double>m(n.size(),0);std::vector<uint8_t>native(n.size(),0);
   for(size_t j=1;j+1<n.size();j++){m[j]=margin[n[j].gap];native[j]=m[j]>0;}
   auto nc=count(n,native),oc=count(n,o);auto aug=aug402(n,m,f0,prot);auto ac=count(n,aug);
   auto regret=U(oc,num,den,prot)-U(nc,num,den,prot);if(regret<0)abort();double lh=E(m,aug)+double(U(oc,num,den,prot)-U(ac,num,den,prot))/den-E(m,o);
   if(lh < -1e-9 || lh+1e-8 < double(regret)/den)abort();st.H+=lh;st.regret+=regret;
   st.native.T+=nc.T;st.native.P+=nc.P;st.native.S+=nc.S;st.native.M+=nc.M;st.native.J+=nc.J;
   if(derive)for(size_t j=1;j+1<n.size();j++)hgrad[n[j].gap]=int(aug[j])-int(o[j]);
  }return st;
 };
 auto init=eval(false);fixedTP=baseTP-init.native.T;fixedPred=basePred-init.native.P;fixedShort=baseShort-init.native.S;fixedMiss=baseMiss-init.native.M;if(std::min({fixedTP,fixedPred,fixedShort,fixedMiss})<0)abort();
 auto save=[&](int step){std::string tag=name+"-step"+std::to_string(step);std::vector<uint8_t>b(H+8);for(int i=0;i<8;i++)b[i]=(uint8_t)levels[i];for(int i=0;i<H;i++){if(q[i]!=project(v[i]))abort();b[8+i]=q[i];}std::ofstream f(tag+".bin",std::ios::binary);f.write((char*)b.data(),b.size());std::ofstream g(tag+".json");g<<std::setprecision(11)<<"{\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"threshold\":0,\"bits\":"<<B<<"}\n";};
 auto log=[&](int step,Stat s){std::cout<<std::setprecision(17)<<"{\"step\":"<<step<<",\"Word\":"<<2.*(s.native.T+fixedTP)/(s.native.P+fixedPred+G)<<",\"short\":"<<double(s.native.S+fixedShort)/Gshort<<",\"miss\":"<<s.native.M+fixedMiss<<",\"BCE\":"<<s.B<<",\"hinge\":"<<s.H/N<<",\"regret\":"<<double(s.regret)/den<<",\"positions\":"<<N<<"}\n";};
 save(0);log(0,init);
 for(int step=1;step<=8;step++){
  auto st=eval(hinge);std::fill(grad.begin(),grad.end(),0);double bg=0;
  for(size_t j=0;j<N;j++){size_t i=ids[j];double g=N*(rawP[j]-soft[i])*weight[i]/W;if(hinge)g+=.5*hgrad[j];if(!std::isfinite(g))abort();bg+=g;const uint32_t*f=&features[j*31];for(int k=0;k<31;k++)grad[f[k]]+=g;}
  float gb=(float)bg;ba+=gb*gb;bias-=rate*gb/sqrtf(ba);if(!std::isfinite(bias)||!std::isfinite(ba))abort();
  for(int k=0;k<H;k++)if(occ[k]){float dw=(float)(grad[k]+(double).00002f*v[k]*occ[k]);ada[k]+=dw*dw;v[k]=std::clamp(v[k]-rate*dw/sqrtf(ada[k]),lo,hi);q[k]=project(v[k]);if(!std::isfinite(ada[k])||!std::isfinite(v[k]))abort();}
  auto post=eval(false);save(step);log(step,post);
 }
}
