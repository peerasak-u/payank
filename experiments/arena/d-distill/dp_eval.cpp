#include <cstdio>
#include <vector>
#include <algorithm>
#include <cmath>
using namespace std;
int main(){
 FILE* f=fopen("dpinput.bin","rb");int nr,N;fread(&nr,4,1,f);fread(&N,4,1,f);
 vector<int> off(nr+1),grp(nr),fold(nr);fread(off.data(),4,nr+1,f);fread(grp.data(),4,nr,f);fread(fold.data(),4,nr,f);
 vector<unsigned char> mask(N),gold(N);fread(mask.data(),1,N,f);fread(gold.data(),1,N,f);
 vector<float> z1(N),z2(N),l1(N*25),l2(N*25);fread(z1.data(),4,N,f);fread(z2.data(),4,N,f);fread(l1.data(),4,N*25,f);fread(l2.data(),4,N*25,f);fclose(f);
 const float wvals[]={0,.75,1};
 const float avals[]={0,.1,.25,.5,1.0};
 const float bvals[]={-2,-1.5,-1,-.5,0,.5};
 for(float w:wvals) for(float alpha:avals) for(float th:bvals){
  long tp[2][8]={},pr[2][8]={},gt[2][8]={};
  for(int r=0;r<nr;r++){
   int a=off[r],n=off[r+1]-a,fld=fold[r],g=grp[r];
   vector<float> dp(n+1,-1e30);vector<int> prev(n+1,-1);
   dp[0]=0;
   for(int j=1;j<=n;j++){
    if(j<n && !mask[a+j])continue;
    float best=-1e30;int chosen=-1;
    for(int i=max(0,j-80);i<j;i++){
     if(dp[i]<-1e20)continue;
     int cl=min(j-i,25)-1, p=a+i, k=p*25+cl;
     float s=dp[i]+alpha*(w*l1[k]+(1-w)*l2[k])+(i? w*z1[p]+(1-w)*z2[p]-th:0);
     if(s>best){best=s;chosen=i;}
    }
    dp[j]=best;prev[j]=chosen;
   }
   if(prev[n]<0){fprintf(stderr,"bad path %d %d\n",r,n);return 2;}
   vector<int> pred,gd;
   pred.push_back(n);
   for(int pos=n;pos>0;){pos=prev[pos];pred.push_back(pos);}
   reverse(pred.begin(),pred.end());
   for(int k=0;k<n;k++) if(gold[a+k])gd.push_back(k);gd.push_back(n);
   pr[fld][g]+=pred.size()-1;gt[fld][g]+=gd.size()-1;
   for(int i=0,j=0;i+1<(int)pred.size()&&j+1<(int)gd.size();){
    if(pred[i]==gd[j]&&pred[i+1]==gd[j+1]){tp[fld][g]++;i++;j++;}
    else if(pred[i]<gd[j])i++;else if(pred[i]>gd[j])j++;else {i++;j++;}
   }
  }
  printf("%.3f %.3f %.3f",w,alpha,th);
  for(int f=0;f<2;f++)for(int g=0;g<8;g++)printf(" %.7f",2.0*tp[f][g]/(pr[f][g]+gt[f][g]));
  puts("");
 }
}
