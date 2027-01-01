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
struct Map{int fd;size_t n;void*p;Map(const char*f){fd=open(f,O_RDONLY);if(fd<0)abort();struct stat s;fstat(fd,&s);n=s.st_size;p=mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);if(p==MAP_FAILED)abort();}~Map(){munmap(p,n);close(fd);}};
static double sigmoid(double x){x=std::clamp(x,-25.,25.);return 1./(1.+exp(-x));}
int main(int argc,char**argv){if(argc!=4)abort();constexpr int H=1<<18,mask=H-1;constexpr double scale=.014324869961,bias=-.51126754284,threshold=-.6,l2=.01;
Map mat(argv[1]);const uint32_t*C=(const uint32_t*)mat.p;size_t N=mat.n/172;if(mat.n%172)abort();std::ifstream f(argv[2],std::ios::binary);std::vector<uint8_t>b((std::istreambuf_iterator<char>(f)),{});if(b.size()!=H/4+5)abort();
std::array<int,4>L;for(int j=0;j<4;j++)L[j]=(int8_t)b[j];std::vector<uint8_t>q(H);for(int i=0;i<H;i++)q[i]=(b[4+(i>>2)]>>((i&3)*2))&3;
std::vector<double>grad(H),hess(H),logit(N);std::vector<std::vector<std::pair<uint32_t,uint8_t>>>occ(H);double oldLoss=0;
for(size_t i=0;i<N;i++){const uint32_t*r=C+43*i;std::array<uint32_t,31>idx;int sum=0;for(int j=0;j<31;j++){idx[j]=r[j+2]&mask;sum+=L[q[idx[j]]];}double z=sum*scale+bias-threshold,p=sigmoid(z),y=r[0],g=p-y,h=p*(1-p);logit[i]=z;oldLoss+=-y*log(std::max(p,1e-10))-(1-y)*log(std::max(1-p,1e-10));
std::sort(idx.begin(),idx.end());for(int j=0;j<31;){int k=j+1;while(k<31&&idx[k]==idx[j])k++;double c=k-j;grad[idx[j]]+=g*c;hess[idx[j]]+=h*c*c;occ[idx[j]].push_back({(uint32_t)i,(uint8_t)(k-j)});j=k;}}
struct Move{double gain;int i,j,a,b;};std::vector<Move>cand;
for(int a=0;a<4;a++)for(int d=a+1;d<4;d++){
 double delta=(L[d]-L[a])*scale;
 std::vector<std::pair<double,int>>u,v;for(int i=0;i<H;i++){if(q[i]==a)u.push_back({-(grad[i]*delta+.5*(hess[i]+l2)*delta*delta),i});else if(q[i]==d)v.push_back({-(-grad[i]*delta+.5*(hess[i]+l2)*delta*delta),i});}
 auto cmp=[](auto&a,auto&b){return a.first>b.first||(a.first==b.first&&a.second<b.second);};std::partial_sort(u.begin(),u.begin()+std::min<size_t>(1024,u.size()),u.end(),cmp);std::partial_sort(v.begin(),v.begin()+std::min<size_t>(1024,v.size()),v.end(),cmp);
 for(size_t k=0;k<std::min({u.size(),v.size(),size_t(1024)});k++){double gain=u[k].first+v[k].first;if(gain<=0)break;cand.push_back({gain,u[k].second,v[k].second,a,d});}
}
std::sort(cand.begin(),cand.end(),[](auto&a,auto&b){return a.gain>b.gain||(a.gain==b.gain&&std::pair(a.i,a.j)<std::pair(b.i,b.j));});
std::vector<uint8_t>used(H),cur=q;std::vector<Move>chosen;std::vector<double>actual;
auto lossOf=[](double z,double y){return std::max(z,0.)+log1p(exp(-std::abs(z)))-y*z;};
int tried=0;for(auto&m:cand){if(used[m.i]||used[m.j])continue;tried++;
 double delta=(L[m.b]-L[m.a])*scale,change=0;
 auto&A=occ[m.i];auto&B=occ[m.j];size_t a=0,b=0;
 std::vector<std::pair<uint32_t,double>>updates;updates.reserve(A.size()+B.size());
 while(a<A.size()||b<B.size()){
  uint32_t i=std::min(a<A.size()?A[a].first:UINT32_MAX,b<B.size()?B[b].first:UINT32_MAX);
  double d=0;if(a<A.size()&&A[a].first==i)d+=delta*A[a++].second;if(b<B.size()&&B[b].first==i)d-=delta*B[b++].second;
  if(d==0)continue;double y=C[43ull*i];change+=lossOf(logit[i]+d,y)-lossOf(logit[i],y);updates.push_back({i,d});
 }
 if(change+l2*delta*delta>=-1e-10)continue;
 for(auto [i,d]:updates)logit[i]+=d;
 used[m.i]=used[m.j]=1;chosen.push_back(m);actual.push_back(-change);
 if(chosen.size()==256)break;
}
auto save=[&](int budget){auto c=q;int n=std::min<int>(budget,chosen.size());double predicted=0,actualGain=0;for(int k=0;k<n;k++){auto&m=chosen[k];std::swap(c[m.i],c[m.j]);predicted+=m.gain;actualGain+=actual[k];}
std::array<int,4>cnt{},cnt0{};for(int i=0;i<H;i++){cnt[c[i]]++;cnt0[q[i]]++;}if(cnt!=cnt0)abort();double loss=0;
for(size_t i=0;i<N;i++){const uint32_t*r=C+43*i;int sum=0;for(int j=0;j<31;j++)sum+=L[c[r[j+2]&mask]];double p=sigmoid(sum*scale+bias-threshold),y=r[0];loss+=-y*log(std::max(p,1e-10))-(1-y)*log(std::max(1-p,1e-10));}
auto out=b;for(int i=0;i<H/4;i++)out[4+i]=c[i*4]|c[i*4+1]<<2|c[i*4+2]<<4|c[i*4+3]<<6;
std::string name=std::string(argv[3])+"-swaps"+std::to_string(budget);std::ofstream o(name+".bin",std::ios::binary);o.write((char*)out.data(),out.size());
std::cout<<std::setprecision(12)<<"{\"id\":\""<<name<<"\",\"positions\":"<<N<<",\"swaps\":"<<n<<",\"changedBuckets\":"<<n*2<<",\"exactAcceptedDecrease\":"<<actualGain<<",\"tried\":"<<tried<<",\"predictedDecrease\":"<<predicted<<",\"oldLoss\":"<<oldLoss/N<<",\"newLoss\":"<<loss/N<<",\"validTrainLoss\":"<<(loss<=oldLoss)<<",\"histogram\":["<<cnt[0]<<","<<cnt[1]<<","<<cnt[2]<<","<<cnt[3]<<"]}\n";
};save(64);save(256);
}
