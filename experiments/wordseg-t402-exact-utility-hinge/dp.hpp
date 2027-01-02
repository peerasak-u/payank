#pragma once
#include <vector>
#include <cstdint>
#include <limits>
#include <cmath>
#include <cstdlib>
#include <algorithm>
struct Node402{int pred=-1;int sh=0;int y=0;uint32_t gap=UINT32_MAX;};
template<class T> static std::vector<uint8_t> solve402(const std::vector<Node402>&nodes,T arcConstant,const std::vector<T>&unary,T goldBonus,T shortBonus){
 const size_t n=nodes.size();if(n<2||unary.size()!=n)abort();std::vector<T>dp(n);std::vector<int>count(n),prev(n,-1);
 int top=-1,second=-1;auto better=[&](int a,int b){return b<0||(a>=0&&(dp[a]>dp[b]||(dp[a]==dp[b]&&(count[a]<count[b]||(count[a]==count[b]&&a<b)))));};
 auto add=[&](int i){if(better(i,top)){second=top;top=i;}else if(better(i,second))second=i;};add(0);
 for(int b=1;b<(int)n;b++){
  int special=nodes[b].pred;if(special>=b)abort();int ord=top==special?second:top;int a=-1;T best{};
  auto consider=[&](int x,T bonus){if(x<0)return;T score=dp[x]+unary[b]+arcConstant+bonus;int c=count[x]+(b<(int)n-1);
   if(a<0||score>best||(score==best&&(c<count[b]||(c==count[b]&&x<a)))){a=x;best=score;count[b]=c;}};
  consider(ord,T(0));if(special>=0)consider(special,goldBonus+shortBonus*nodes[b].sh);
  if(a<0)abort();prev[b]=a;dp[b]=best;add(b);
 }
 std::vector<uint8_t>y(n,0);for(int b=n-1;b>0;b=prev[b]){if(b<(int)n-1)y[b]=1;if(prev[b]<0||prev[b]>=b)abort();}return y;
}
static std::vector<uint8_t> oracle402(const std::vector<Node402>&n,int64_t num,int64_t den,int prot){
 std::vector<int64_t>unary(n.size());for(size_t j=1;j+1<n.size();j++)unary[j]=den*prot*n[j].y;
 return solve402(n,-num,unary,2*den,prot*den);
}
static std::vector<uint8_t> aug402(const std::vector<Node402>&n,const std::vector<double>&margin,double f0,int prot){
 std::vector<double>u=margin;for(size_t j=1;j+1<n.size();j++)u[j]-=prot*n[j].y;u.back()=0;
 return solve402(n,f0,u,-2.,-double(prot));
}
