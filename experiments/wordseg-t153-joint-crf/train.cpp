#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <random>
#include <string>
#include <vector>
#include <numeric>
#include <cassert>
using namespace std;
constexpr int H=1<<18,M=H-1,K=24,F=31;
constexpr double SC=.014324869961,TH=-.3,LR=.035;
const array<int,4>levels{-127,-32,0,33};
struct Rec{float m;uint8_t u,k,y,pad;};static_assert(sizeof(Rec)==8);
struct Seq{int at,n;};
static double lse(double a,double b){double m=max(a,b);return m+log1p(exp(-abs(a-b)));}
static double sig(double x){return 1/(1+exp(-x));}
double lossGrad(const vector<double>&z,const vector<double>&c,const vector<uint8_t>&y,vector<double>&g,vector<double>&pg){
 int n=z.size();vector<array<double,2>>a(n),b(n);a[0]={0,z[0]};double gold=y[0]*z[0];
 for(int i=1;i<n;i++){a[i]={lse(a[i-1][0],a[i-1][1]),z[i]+lse(a[i-1][0],a[i-1][1]+c[i])};gold+=y[i]*(z[i]+y[i-1]*c[i]);}
 double Z=lse(a[n-1][0],a[n-1][1]);b[n-1]={0,0};
 for(int i=n-1;i>0;i--)b[i-1]={lse(b[i][0],z[i]+b[i][1]),lse(b[i][0],z[i]+c[i]+b[i][1])};
 g.resize(n);pg.assign(n,0);
 for(int i=0;i<n;i++){g[i]=exp(a[i][1]+b[i][1]-Z)-y[i];if(i)pg[i]=exp(a[i-1][1]+z[i]+c[i]+b[i][1]-Z)-y[i]*y[i-1];}return Z-gold;
}
void gradcheck(){
 mt19937 rng(42);uniform_real_distribution<double>v(-2,2);double maxerr=0,zeroerr=0;int checks=0;
 for(int t=0;t<80;t++){int n=2+t%8;vector<double>z(n),c(n),g,pg,tmp,tmpp;vector<uint8_t>y(n);for(int i=0;i<n;i++){z[i]=v(rng);c[i]=i?v(rng):0;y[i]=rng()%2;}
 lossGrad(z,c,y,g,pg);for(int i=0;i<n;i++){auto p=z;p[i]+=1e-5;double a=lossGrad(p,c,y,tmp,tmpp);p[i]-=2e-5;double b=lossGrad(p,c,y,tmp,tmpp);maxerr=max(maxerr,abs((a-b)/2e-5-g[i]));checks++;if(i){auto q=c;q[i]+=1e-5;a=lossGrad(z,q,y,tmp,tmpp);q[i]-=2e-5;b=lossGrad(z,q,y,tmp,tmpp);maxerr=max(maxerr,abs((a-b)/2e-5-pg[i]));checks++;}}
 fill(c.begin(),c.end(),0);double L=lossGrad(z,c,y,g,pg),B=0;for(int i=0;i<n;i++){B+=lse(0,z[i])-y[i]*z[i];zeroerr=max(zeroerr,abs(g[i]-(sig(z[i])-y[i])));}zeroerr=max(zeroerr,abs(L-B));
 }
 cout<<"gradient finite-diff checks "<<checks<<" maxerr "<<maxerr<<" zero-transition BCE maxerr "<<zeroerr<<"\n";assert(maxerr<1e-7&&zeroerr<1e-10);
}
uint8_t project(double x){int best=2;double err=x*x;for(int j:{0,1,3}){double d=x-SC*levels[j];if(d*d<err){err=d*d;best=j;}}return best;}
int main(int argc,char**argv){
 gradcheck();if(argc==1)return 0;if(argc!=3)return 1;bool pair=string(argv[1])=="crf";int seed=stoi(argv[2]);string id=string(argv[1])+"-"+argv[2];
 ifstream mat("../payank-t122-active-distill/trusted-features-private.u32",ios::binary);vector<uint32_t>X(324916*43);mat.read((char*)X.data(),X.size()*4);assert(mat.gcount()==X.size()*4);
 ifstream fs("../payank-t149-context-crf/train-sequences-private.bin",ios::binary);vector<Rec>r;vector<Seq>s;uint32_t n;while(fs.read((char*)&n,4)){int a=r.size();r.resize(a+n);fs.read((char*)(r.data()+a),n*8);assert(fs.gcount()==n*8);s.push_back({a,(int)n});}
 assert(r.size()==324916);for(int i=0;i<r.size();i++)assert(r[i].y==X[i*43]);
 ifstream warm("warm.bin",ios::binary);vector<uint8_t>raw((istreambuf_iterator<char>(warm)),{});assert(raw.size()==H/4+5);
 vector<double>w(H),acc(H,.001),delta(H);vector<uint8_t>q(H);vector<int>touch;vector<uint8_t>seen(H);array<double,K>pw{},pa{};pa.fill(.001);
 for(int j=0;j<H;j++){q[j]=(raw[4+(j>>2)]>>((j&3)*2))&3;w[j]=SC*levels[q[j]];}
 double bias=-.54807513952,ba=.001;
 double err=0;
 for(int i=0;i<r.size();i++){int sum=0;for(int j=0;j<F;j++)sum+=levels[q[X[i*43+2+j]&M]];double m=(double)(float)(sum*SC+bias)-TH;err=max(err,abs(m-r[i].m));}
 assert(err<1e-5);cout<<"warm score parity max error "<<err<<"\n";
 vector<int>o(s.size());iota(o.begin(),o.end(),0);mt19937 rng(seed);
 for(int ep=0;ep<2;ep++){shuffle(o.begin(),o.end(),rng);double loss=0;long changes=0;
 for(int ix:o){auto [a,n]=s[ix];vector<double>z(n),c(n),g,pg;vector<uint8_t>y(n);vector<int>k(n);
 for(int i=0;i<n;i++){int sum=0;for(int j=0;j<F;j++)sum+=levels[q[X[(i+a)*43+2+j]&M]];z[i]=(double)(float)(sum*SC+bias)-TH;y[i]=r[a+i].y;if(i){k[i]=(r[a+i].k/8)*8+((z[i-1]>0?2:0)+(z[i]>0?1:0))*2+(r[a+i].k%2);if(pair)c[i]=round(pw[k[i]]*16)/16;}}
 if(pair)loss+=lossGrad(z,c,y,g,pg);else{g.resize(n);pg.assign(n,0);for(int i=0;i<n;i++){g[i]=sig(z[i])-y[i];loss+=lse(0,z[i])-y[i]*z[i];}}
 double bg=0;array<double,K>pd{};
 for(int i=0;i<n;i++){double d=g[i]/n;bg+=d;if(i&&pair)pd[k[i]]+=pg[i]/n;
 for(int j=0;j<F;j++){int f=X[(i+a)*43+2+j]&M;if(!seen[f]){seen[f]=1;touch.push_back(f);}delta[f]+=d;}}
 ba+=bg*bg;bias-=LR*bg/sqrt(ba);
 for(int f:touch){double d=delta[f]+.00002*w[f];acc[f]+=d*d;w[f]=clamp(w[f]-LR*d/sqrt(acc[f]),SC*levels[0],SC*levels[3]);uint8_t v=project(w[f]);changes+=v!=q[f];q[f]=v;delta[f]=0;seen[f]=0;}touch.clear();
 if(pair)for(int j=0;j<K;j++)if(pd[j]!=0){double d=pd[j]+.00002*pw[j];pa[j]+=d*d;pw[j]=clamp(pw[j]-LR*d/sqrt(pa[j]),-2.,2.);}
 }
 cout<<id<<" ep "<<ep+1<<" nll "<<loss/r.size()<<" code_changes "<<changes<<" bias "<<bias<<"\n";
 }
 vector<uint8_t>b(H/4+5);for(int j=0;j<4;j++)b[j]=(uint8_t)levels[j];for(int i=0;i<H;i++)b[4+(i>>2)]|=q[i]<<((i&3)*2);ofstream f(id+".bin",ios::binary);f.write((char*)b.data(),b.size());
 ofstream g(id+".json");g<<setprecision(14)<<"{\"scale\":"<<SC<<",\"bias\":"<<bias<<",\"threshold\":"<<TH<<"}\n";ofstream h(id+".crf",ios::binary);for(int j=0;j<18;j++)h.put(0);for(double x:pw)h.put((int8_t)round(x*16));
 cout<<"pair values ";for(double x:pw)cout<<round(x*16)<<" ";cout<<"\n";
}
