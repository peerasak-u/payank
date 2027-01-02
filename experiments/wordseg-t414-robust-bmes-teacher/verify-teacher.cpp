#include "chain.hpp"
#include <fstream>
#include <iostream>
#include <iomanip>
#include <vector>
#include <array>
#include <iterator>
#include <cstdint>
#include <string>
int main(int argc,char**argv){if(argc!=4)return 2;std::string mode=argv[1];bool joint=mode=="joint";
 std::ifstream f(argv[2],std::ios::binary);std::vector<uint8_t>w((std::istreambuf_iterator<char>(f)),{});if(w.size()!=262148)return 2;
 // receive exact serialized config scale/bias and fixture IDs as stdin.
 double scale;V4 bias;std::cin>>scale;for(double &b:bias)std::cin>>b;int n;std::cin>>n;
 std::vector<V4>v(n);for(int i=0;i<n;i++){int c;std::cin>>c;std::vector<int>ids(c);for(int &k:ids)std::cin>>k;V4 h;for(int j=0;j<4;j++){int sum=0;for(int k:ids)sum+=int(int8_t(w[(w[4+j*65536+(k>>2)]>>((k&3)*2))&3]));h[j]=double(sum)*scale+bias[j];}v[i]=potential(h,joint);}
 std::vector<int>m(n+1,2);m.front()=m.back()=1;auto a=chain(v,m);std::cout<<std::setprecision(17)<<a.Z;for(int i=1;i<n;i++){double p=a.pair[i-1][1]+a.pair[i-1][3];std::cout<<" "<<p;}std::cout<<"\n";
}
