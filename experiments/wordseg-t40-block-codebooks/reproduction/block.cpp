#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <limits>
#include <vector>
#include <string>
int main(int argc,char**argv){if(argc!=7)abort();int H=1<<20,b=atoi(argv[3]),K=1<<b,shift=atoi(argv[4]),B=1<<shift,N=H/B,method=atoi(argv[5]);std::vector<int8_t>q(H);std::vector<float>imp(H);std::ifstream f(argv[1],std::ios::binary),g(argv[2],std::ios::binary);f.read((char*)q.data(),H);g.read((char*)imp.data(),H*4);if(!f||!g)abort();std::vector<uint8_t>out(size_t(N)*K+(size_t(H)*b+7)/8+1);auto base=N*K;double loss=0,wm=0;
for(int j=0;j<N;j++){std::array<double,256>hist{};for(int k=0;k<B;k++){int i=j*B+k;double wt=method==0?1:method==1?sqrt(imp[i]+.1):imp[i]+.1;hist[int(q[i])+128]+=wt;}
std::vector<int>v;std::vector<double>w;for(int a=0;a<256;a++)if(hist[a]>0){v.push_back(a-128);w.push_back(hist[a]);}
int n=v.size(),m=std::min(K,n);std::vector<double>W(n+1),S(n+1),Q(n+1);for(int i=0;i<n;i++){W[i+1]=W[i]+w[i];S[i+1]=S[i]+w[i]*v[i];Q[i+1]=Q[i]+w[i]*v[i]*v[i];}
std::vector<double>cost(n*(n+1));std::vector<int>mean(n*(n+1));for(int a=0;a<n;a++)for(int z=a+1;z<=n;z++){double W0=W[z]-W[a],S0=S[z]-S[a];int c=std::nearbyint(S0/W0);mean[a*(n+1)+z]=c;cost[a*(n+1)+z]=Q[z]-Q[a]-2*c*S0+c*c*W0;}
double inf=std::numeric_limits<double>::infinity();std::vector<double>dp(n+1,inf),next(n+1);std::vector<int>parent(m*(n+1));dp[0]=0;
for(int i=1;i<=m;i++){std::fill(next.begin(),next.end(),inf);for(int z=i;z<=n;z++)for(int a=i-1;a<z;a++){double c=dp[a]+cost[a*(n+1)+z];if(c<next[z]){next[z]=c;parent[(i-1)*(n+1)+z]=a;}}dp.swap(next);}
std::vector<int>levels(K,0);int z=n;for(int i=m-1;i>=0;i--){int a=parent[i*(n+1)+z];levels[i]=mean[a*(n+1)+z];z=a;}for(int i=m;i<K;i++)levels[i]=levels[m-1];
for(int i=0;i<K;i++)out[j*K+i]=(uint8_t)(int8_t)levels[i];for(int k=0;k<B;k++){int i=j*B+k,id=0;for(int a=1;a<K;a++)if(abs(int(q[i])-levels[a])<abs(int(q[i])-levels[id]))id=a;int err=int(q[i])-levels[id];double wt=method==0?1:method==1?sqrt(imp[i]+.1):imp[i]+.1;loss+=wt*err*err;wm+=wt;size_t pos=size_t(i)*b;uint16_t val=uint16_t(id)<<(pos%8);out[base+pos/8]|=val&255;out[base+pos/8+1]|=val>>8;}}
std::ofstream o(argv[6],std::ios::binary);o.write((char*)out.data(),out.size());std::cout<<"bits "<<b<<" block "<<B<<" method "<<method<<" bytes "<<out.size()<<" weightedMSE "<<loss/wm<<std::endl;
}
