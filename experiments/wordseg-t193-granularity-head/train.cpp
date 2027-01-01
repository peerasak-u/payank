#include <cmath>
#include <algorithm>
#include <cstdint>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <random>
#include <vector>
int main(int argc,char**argv){
 if(argc!=3)return 1; const int H=atoi(argv[1]),mask=H-1;std::ifstream f(argv[2],std::ios::binary);
 f.clear();f.seekg(0,std::ios::end);size_t bytes=f.tellg();f.seekg(0);std::vector<uint32_t>m(bytes/4);f.read((char*)m.data(),bytes);std::vector<uint32_t>rows;
 int pos=0;for(uint32_t i=0;i<m.size()/43;i++)if(m[43*i]){rows.push_back(i);pos+=m[43*i+1];}
 double bias=log(double(pos)/(rows.size()-pos)),ba=.01;std::vector<double>w(H,0),a(H,.001);std::mt19937 g(19301);
 for(int ep=0;ep<4;ep++){std::shuffle(rows.begin(),rows.end(),g);double loss=0;for(auto i:rows){auto p=&m[43*i];double z=bias;for(int j=0;j<31;j++)z+=w[p[2+j]&mask];double y=p[1],pr=1/(1+exp(-std::clamp(z,-30.,30.))),d=pr-y;loss+=std::max(0.,z)+log1p(exp(-fabs(z)))-y*z;ba+=d*d;bias-=.03*d/sqrt(ba);for(int j=0;j<31;j++){int k=p[2+j]&mask;double dw=d+.0001*w[k];a[k]+=dw*dw;w[k]-=.03*dw/sqrt(a[k]);}}
 std::cout<<ep+1<<" "<<loss/rows.size()<<"\n";}
 double scale=0;for(double x:w)scale=std::max(scale,fabs(x)/127.);std::vector<int8_t>q(H);for(int i=0;i<H;i++)q[i]=std::clamp((int)lround(w[i]/scale),-127,127);
 std::string name="head"+std::to_string(H);std::ofstream o(name+".bin",std::ios::binary);o.write((char*)q.data(),H);std::ofstream cfg(name+".json");cfg<<std::setprecision(17)<<"{\"width\":"<<H<<",\"scale\":"<<scale<<",\"bias\":"<<bias<<",\"positions\":"<<rows.size()<<",\"positive\":"<<pos<<"}\n";
}
