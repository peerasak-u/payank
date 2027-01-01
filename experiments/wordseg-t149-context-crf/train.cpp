#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
struct Rec {float z; uint8_t u,k,y,pad;}; static_assert(sizeof(Rec)==8);
constexpr int D=42,U=18;
using V=array<double,D>;
double lse(double a,double b){double m=max(a,b);return m+log1p(exp(-abs(a-b)));}
int main(int argc,char**argv){
 if(argc!=4)return 1;bool pair=string(argv[1])=="pair";int seed=stoi(argv[2]);
 ifstream f("train-sequences-private.bin",ios::binary);vector<vector<Rec>> seqs;array<int,D> count{};uint32_t n;uint64_t N=0;
 while(f.read((char*)&n,4)){vector<Rec>v(n);if(!f.read((char*)v.data(),n*8))return 2;for(int i=0;i<n;i++){count[v[i].u]++;if(i)count[U+v[i].k]++;}N+=n;seqs.push_back(move(v));}
 V w{},m{},v{},q{},grad{};mt19937 rng(seed);uniform_real_distribution<double>ud(-.01,.01);
 for(int j=0;j<D;j++)if(count[j]>=100&&(pair||j<U))w[j]=ud(rng);
 vector<array<double,2>> a,b;double nll=0;
 for(int step=1;step<=200;step++){
  for(int j=0;j<D;j++)q[j]=round(w[j]*16)/16;
  grad.fill(0);nll=0;
  for(auto&s:seqs){size_t n=s.size();a.resize(n);b.resize(n);double gold=s[0].y*(s[0].z+q[s[0].u]);a[0]={0,s[0].z+q[s[0].u]};
   for(size_t i=1;i<n;i++){auto&r=s[i];double e=r.z+q[r.u],c=q[U+r.k];a[i]={lse(a[i-1][0],a[i-1][1]),e+lse(a[i-1][0],a[i-1][1]+c)};gold+=r.y*(e+s[i-1].y*c);}
   double Z=lse(a[n-1][0],a[n-1][1]);nll+=Z-gold;
   b[n-1]={0,0};for(size_t i=n-1;i>0;i--){auto&r=s[i];double e=r.z+q[r.u],c=q[U+r.k];b[i-1]={lse(b[i][0],e+b[i][1]),lse(b[i][0],e+c+b[i][1])};}
   for(size_t i=0;i<n;i++){auto&r=s[i];grad[r.u]+=exp(a[i][1]+b[i][1]-Z)-r.y;if(i)grad[U+r.k]+=exp(a[i-1][1]+r.z+q[r.u]+q[U+r.k]+b[i][1]-Z)-r.y*s[i-1].y;}
  }
  for(int j=0;j<D;j++)if(count[j]>=100&&(pair||j<U)){double g=grad[j]/N+.002*w[j];m[j]=.9*m[j]+.1*g;v[j]=.999*v[j]+.001*g*g;w[j]=clamp(w[j]-.03*(m[j]/(1-pow(.9,step)))/(sqrt(v[j]/(1-pow(.999,step)))+1e-8),-2.,2.);}
  if(step==1||step==50||step==100||step==200)cerr<<step<<" "<<nll/N<<"\n";
 }
 ofstream o(argv[3],ios::binary);for(double a:w){int8_t c=round(a*16);o.write((char*)&c,1);}
 cout<<"positions "<<N<<" sequences "<<seqs.size()<<" last_nll "<<nll/N<<" weights";for(double a:w)cout<<" "<<round(a*16);cout<<"\n";
}
