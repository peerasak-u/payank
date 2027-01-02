import numpy as np,itertools,json
rng=np.random.default_rng(39900)
def proxy(z,spans,short,hard,constants):
 p=1/(1+np.exp(-z));T,P,S,M=constants;P+=p.sum();M+=np.sum(hard*(1-p));dT=np.zeros(len(z));dS=np.zeros(len(z))
 for s,sh in zip(spans,short):
  q=np.exp(sum(-np.logaddexp(0.,-(2*y-1)*z[j]) for j,y in s))
  T+=q;S+=q*sh
  for j,y in s:dT[j]+=q*(y-p[j]);dS[j]+=q*sh*(y-p[j])
 G=len(spans)+3;Gshort=sum(short)+2;Gcut=len(z)+4;D=P+G
 out=np.array([2*T/D,S/Gshort,M/Gcut]);grad=np.stack([2*(D*dT-T*p*(1-p))/D**2,dS/Gshort,-hard*p*(1-p)/Gcut])
 return out,grad
max_fd=0.;max_enum=0.;diff=0.
for k in range(100):
 n=int(rng.integers(1,11));z=rng.uniform(-7,7,n);hard=rng.integers(0,2,n);cut=[-1,*np.flatnonzero(hard),n];spans=[]
 for a,b in zip(cut,cut[1:]):spans.append([(j,int(j==a or j==b))for j in range(max(0,a),min(n-1,b)+1)])
 short=[int(rng.random()<.6)for _ in spans];constants=(2,3,1,1)
 v,g=proxy(z,spans,short,hard,constants);p=1/(1+np.exp(-z));num=np.zeros(4);ef=0
 for bits in itertools.product((0,1),repeat=n):
  prob=np.prod([p[j]if b else 1-p[j]for j,b in enumerate(bits)])
  q=[all(bits[j]==y for j,y in s)for s in spans]
  T=constants[0]+sum(q);P=constants[1]+sum(bits);S=constants[2]+sum(sh*ok for sh,ok in zip(short,q));M=constants[3]+sum(int(hard[j])*(1-b)for j,b in enumerate(bits))
  num+=prob*np.array([T,P,S,M]);ef+=prob*2*T/(P+len(spans)+3)
 brute=np.array([2*num[0]/(num[1]+len(spans)+3),num[2]/(sum(short)+2),num[3]/(n+4)])
 max_enum=max(max_enum,np.max(np.abs(brute-v)));diff=max(diff,abs(ef-v[0]))
 eps=1e-5
 for j in range(n):
  dz=np.zeros(n);dz[j]=eps
  fd=(proxy(z+dz,spans,short,hard,constants)[0]-proxy(z-dz,spans,short,hard,constants)[0])/(2*eps)
  max_fd=max(max_fd,np.max(np.abs(fd-g[:,j])))
 # Collision-aware STE surrogate: duplicate arbitrary feature index occurrences.
 fi=rng.integers(0,8,size=(n,5));latent=rng.uniform(-1,1,8);score=np.sum(latent[fi],axis=1)
 v,g=proxy(score,spans,short,hard,constants)
 for ss,mm in [(1.,-1.),(-1.,1.)]:
  # active signs chosen to test both constraint gradient branches
  gs=v[1]- (v[1]-ss*.05);gm=(v[2]+mm*.05)-v[2]
  lam_s,lam_m=.7,.9;rho=100.;dz=-.5*g[0]-(lam_s-rho*min(0,gs))*g[1]+(lam_m-rho*min(0,gm))*g[2]
  expected=np.zeros(8)
  for row,gradient in zip(fi,dz):
   for j in row:expected[j]+=gradient
  refS=v[1]-gs;refM=v[2]+gm
  def loss(w):
   F,S,M=proxy(np.sum(w[fi],axis=1),spans,short,hard,constants)[0];a=S-refS;b=refM-M
   return .5*(1-F)-lam_s*a-lam_m*b+.5*rho*(min(0,a)**2+min(0,b)**2)
  for j in range(8):
   d=np.zeros(8);d[j]=eps;fd=(loss(latent+d)-loss(latent-d))/(2*eps);max_fd=max(max_fd,abs(fd-expected[j]))
assert max_fd<1e-6 and max_enum<1e-10
out={'syntheticRuns':100,'maxFiniteDifferenceAbs':float(max_fd),'maxEnumerationAbs':float(max_enum),'maxRatioOfExpectationsVsExpectedRatioDifference':float(diff),'sharedHashSTESurrogateBothConstraintSigns':True,'maskAndFixedAccounting':'Verified in separate extractor; fixed constants included in synthetic tests.'}
json.dump(out,open('test-aggregate.json','w'),indent=2);print(out)
