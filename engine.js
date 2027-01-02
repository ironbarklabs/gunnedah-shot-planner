// Shot engine: hazards, ball flight, risk, planning and simulation. No page code in here.
(()=>{
const C=window.COURSE,HO=C.holes,RAD=Math.PI/180,E=window.ENG={};
let S=null;
const GW=600,GH=1120,R=new Uint8Array(GW*GH),TH=new Float32Array(GW*GH),TB=new Float32Array(GW*GH);
const idx=(x,y)=>{x=Math.round(x)+300;y=Math.round(y)+560;return x<0||y<0||x>=GW||y>=GH?-1:y*GW+x};
const inP=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
// R: 0 clear, 1 building, 2 water, 3 out, 4 sand
for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const X=x-300,Y=y-560;R[y*GW+x]=!inP(C.edge,X,Y)?3:C.dams.some(p=>inP(p,X,Y))?2:0}
for(const p of C.buildings){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);for(let Y=Math.floor(Math.min(...ys));Y<=Math.ceil(Math.max(...ys));Y++)for(let X=Math.floor(Math.min(...xs));X<=Math.ceil(Math.max(...xs));X++){const k=idx(X,Y);if(k>=0&&!R[k]&&inP(p,X,Y))R[k]=1}}
for(const[x,y,a,b]of C.bunkers)for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++)if((i/a)**2+(j/b)**2<=1)R[idx(x+i,y+j)]=4;
// TH canopy top, TB canopy underside, both in metres.
E.treeH=i=>S?.th?.[i]??C.trees[i][3];
// Both come from the laser survey, metre by metre. Changing a tree's height scales its own patch of canopy.
const CN=C.canopy(GW,GH);
E.rebuild=()=>{const f=C.trees.map((t,i)=>E.treeH(i)/t[3]);for(let k=0;k<TH.length;k++){const i=CN.id[k];if(!i||!f[i-1]){TH[k]=TB[k]=0;continue}TH[k]=CN.top[k]*f[i-1];TB[k]=CN.und[k]*f[i-1]}};
// How solid the trees are. MU: chance per metre of crown that a ball is stopped, taken from the share of laser pulses each tree stopped.
// Trunks: solid posts up to 0.6 of the tree's height. TKR spreads each trunk over a 3 m disc, as a rate per metre, for the quick sums
const MU=new Float32Array(GW*GH),TKR=new Float32Array(GW*GH),TKH=new Float32Array(GW*GH),TKS=[],TKG=new Map();
for(let k=0;k<MU.length;k++){const i=CN.id[k];if(i)MU[k]=(C.mu?.[i-1]??20)/100}
// A "tree" that is really a limb of its neighbour has no trunk of its own. S.tb[i] names the neighbour, or is -1 where you say it is a real tree; C.limb holds the ones the survey shape gives away
E.limb=i=>{const u=S?.tb?.[i];return u!=null?(u<0?null:u):C.limb?.[i]??null};
E.host=i=>{const a=C.trees[i];let b=-1,bd=1e9;for(let j=0;j<C.treeN;j++){if(j==i)continue;const t=C.trees[j];if(E.treeH(j)<.6*E.treeH(i)||E.limb(j)!=null)continue;const d=Math.hypot(a[0]-t[0],a[1]-t[1])-t[2];if(d<bd){bd=d;b=j}}return bd<12?b:-1};
E.tkNear=(x,y,rad)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const L=TKG.get((Math.floor(x/8)+a)*4096+Math.floor(y/8)+b);if(L)for(const t of L)if(Math.hypot(t[0]-x,t[1]-y)<Math.max(rad,t[2]+.2))return t[3]}return-1};
E.tk=i=>{let j=E.limb(i);const q0=C.trunks[i]||[0,0];for(let n=0;n<4&&j!=null&&E.limb(j)!=null;n++)j=E.limb(j);if(j==null||j==i||!C.trees[j])return q0;const a=C.trees[i],b=C.trees[j],q=C.trunks[j]||[0,0];let k=0,bd=1e9;for(let e=0;e<q.length;e+=2){const d=Math.hypot(b[0]+q[e]/2-a[0],b[1]+q[e+1]/2-a[1]);if(d<bd){bd=d;k=e}}return[Math.round((b[0]+q[k]/2-a[0])*2)+1,Math.round((b[1]+q[k+1]/2-a[1])*2)]};
const tkB=()=>{TKS.length=0;TKG.clear();TKR.fill(0);TKH.fill(0);C.trees.slice(0,C.treeN).forEach(([x,y,r,h],i)=>{const q=E.limb(i)!=null?[]:C.trunks[i]||[0,0],R0=Math.max(.06,(.0115*h+.018*r)*(q.length>2?.75:1));for(let e=0;e<q.length;e+=2){const t=[x+q[e]/2,y+q[e+1]/2,R0,i];TKS.push(t);const g=Math.floor(t[0]/8)*4096+Math.floor(t[1]/8);TKG.has(g)?TKG.get(g).push(t):TKG.set(g,[t]);for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<=2.6){const k=idx(t[0]+a,t[1]+b);if(k>=0){TKR[k]=Math.min(.5,TKR[k]+2*R0/7.07);TKH[k]=Math.max(TKH[k],h*.6)}}}})};tkB();{const r0=E.rebuild;E.rebuild=()=>{r0();tkB()}}
const trunksNear=(x,y,m)=>{const o=[];for(let b=Math.floor((y-m)/8);b<=Math.floor((y+m)/8);b++)for(let a=Math.floor((x-m)/8);a<=Math.floor((x+m)/8);a++){const g=TKG.get(a*4096+b);if(g)for(const t of g)if(Math.hypot(t[0]-x,t[1]-y)<=m&&E.treeH(t[3])>0)o.push(t)}return o};
// does a ball going from one point to another at height z strike a trunk?
const tkr=(x,y)=>{const k=idx(x,y);return k>=0&&TKR[k]>0};
E.trunk=(ax,ay,bx,by,z)=>{if(!tkr(ax,ay)&&!tkr(bx,by)&&!tkr((ax+bx)/2,(ay+by)/2))return null;const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1e-9;for(const t of trunksNear((ax+bx)/2,(ay+by)/2,Math.sqrt(l)/2+1.2)){if(z>.6*E.treeH(t[3]))continue;const u=Math.max(0,Math.min(1,((t[0]-ax)*dx+(t[1]-ay)*dy)/l));if(Math.hypot(ax+dx*u-t[0],ay+dy*u-t[1])<t[2]+.021)return t}return null};
// the tree whose crown covers a spot, or -1
E.tid=(x,y)=>{const k=idx(x,y);return k<0||!TH[k]?-1:CN.id[k]-1};
const at=(x,y)=>{const k=idx(x,y);return k<0?3:R[k]},th=(x,y)=>{const k=idx(x,y);return k<0?0:TH[k]},tb=(x,y)=>{const k=idx(x,y);return k<0?0:TB[k]};
// ground height in metres above the survey base, smooth (gz) and on the 1 m raster (GZ)
// The survey is accurate to a few centimetres, which is a bumpy green. Each putting surface is smoothed over 2 m and eased back into the survey within 4 m of its edge
const TT=window.TERRAIN;const pd=(P,x,y)=>{let m=1e9,c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),u=a[0]+dx*t-x,v=a[1]+dy*t-y,d=u*u+v*v;if(d<m)m=d;if(a[1]>y!=b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return(c?-1:1)*Math.sqrt(m)};
const SM=[],SI=new Uint8Array(GW*GH);for(const h in C.greenP){const P=C.greenP[h],s=.5,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.floor(Math.min(...xs))-5,y0=Math.floor(Math.min(...ys))-5,nx=(Math.ceil(Math.max(...xs))+5-x0)/s+1,ny=(Math.ceil(Math.max(...ys))+5-y0)/s+1,R=10,k=[];for(let i=-R;i<=R;i++)k.push(Math.exp(-((i*s)**2)/(2*2*2)));const W=nx+2*R,H=ny+2*R,a=new Float32Array(W*H),b=new Float32Array(W*H),z=new Float32Array(nx*ny),ks=k.reduce((p,q)=>p+q);for(let j=0;j<H;j++)for(let i=0;i<W;i++)a[j*W+i]=TT.z(x0+(i-R)*s,y0+(j-R)*s);
 for(let j=0;j<H;j++)for(let i=R;i<W-R;i++){let t=0;for(let q=-R;q<=R;q++)t+=a[j*W+i+q]*k[q+R];b[j*W+i]=t/ks}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let t=0;for(let q=-R;q<=R;q++)t+=b[(j+R+q)*W+i+R]*k[q+R];const x=x0+i*s,y=y0+j*s,u=Math.max(0,Math.min(1,(4-pd(P,x,y))/4)),w=u*u*(3-2*u);z[j*nx+i]=a[(j+R)*W+i+R]*(1-w)+t/ks*w}
 SM.push({x0,y0,nx,ny,z});for(let y=y0;y<y0+(ny-1)*s;y++)for(let x=x0;x<x0+(nx-1)*s;x++)SI[(y+560)*GW+x+300]=SM.length}
const gz=(x,y)=>{const i=Math.floor(x)+300,j=Math.floor(y)+560,q=i<0||j<0||i>=GW||j>=GH?0:SI[j*GW+i];if(!q)return TT.z(x,y);const S=SM[q-1],u=Math.min(S.nx-1.001,(x-S.x0)*2),v=Math.min(S.ny-1.001,(y-S.y0)*2),a=u|0,b=v|0,f=u-a,g=v-b,k=b*S.nx+a,Z=S.z;return(Z[k]*(1-f)+Z[k+1]*f)*(1-g)+(Z[k+S.nx]*(1-f)+Z[k+S.nx+1]*f)*g},GZ=new Float32Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)GZ[y*GW+x]=gz(x-300,y-560);
const D=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),dir=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),go=(a,t,d)=>[a[0]+Math.sin(t)*d,a[1]+Math.cos(t)*d];
const gr=(x,y)=>{const k=idx(x,y);return k<0?gz(x,y):GZ[k]},rise=(a,b)=>gz(b[0],b[1])-gz(a[0],a[1]);
Object.assign(E,{at,th,tb,D,dir,go,RAD,gz,rise});E._={TH,TB,R,GW,GH,GZ,inP,idx,MU,TKR,TKH,trunksNear};E.firm=()=>S.firm||1;E.S=()=>S;
E.bind=s=>{S=s;E.rebuild();E.clear()};
let cache={};E.clear=()=>{cache={};E.warm&&E.warm()};
// Spread for a 5, 10 or 15 handicap. Long tee shots: Broadie 2008, direction error 5.4 degrees for scores 70 to 83 and 6.4 for 84 to 97, read
// off at 80, 85 and 90. Mid-irons: his miss distances from 100 to 150 yards, 8.7% and 12% of the shot. Clubs between are in between.
// What a handicap does to a golfer's game, from published averages (Shot Scope, Arccos): d0 is the length in metres that sets how putts drop off, tp how fast three putts
// come, ch the size of a chip's leave, ck how often one is duffed, pm how often a full shot is badly mishit
const SK={5: [5.6, 4.05, 0.07], 10: [6, 4.55, 0.08], 15: [6.4, 5.05, 0.09]},HG={0: {d0: 2.25, tp: 0.013, ch: 0.95, ck: 0.01, pm: 0.015}, 5: {d0: 2.02, tp: 0.018, ch: 1.05, ck: 0.025, pm: 0.035}, 10: {d0: 1.9, tp: 0.021, ch: 1.22, ck: 0.05, pm: 0.1}, 15: {d0: 1.75, tp: 0.03, ch: 1.42, ck: 0.09, pm: 0.175}, 25: {d0: 1.5, tp: 0.045, ch: 1.9, ck: 0.18, pm: 0.32}};
let gk=null,gv=null;E.game=()=>{const h=Math.max(0,Math.min(25,+(S.sk||S.hcp||10)));if(gk===h)return gv;gk=h;const K=[0,5,10,15,25];let i=0;while(i<3&&h>K[i+1])i++;const f=(h-K[i])/(K[i+1]-K[i]),a=HG[K[i]],b=HG[K[i+1]],o={};for(const k in a)o[k]=a[k]+(b[k]-a[k])*f;return gv=o};
// chance of a bad mishit: long clubs and poor lies make it likelier
E.pmis=(c,lf=1)=>Math.min(.4,E.game().pm*(c.i==0?1:c.c>150?1.15:c.c<115?.75:1)*(lf>1?1+(lf-1)*1.2:1));
const skill=B=>{const k=SK[S.sk];if(!k||!B.length)return B;const top=Math.max(...B.map(c=>c.c));for(const c of B){const q=Math.max(0,Math.min(1,(c.c/top-.6)/.4));c.sp=+(k[1]+(k[0]-k[1])*q).toFixed(2);c.sd=Math.max(3,c.c*k[2])}return B};
E.bag=()=>skill(S.bag.map((c,i)=>({n:c[0],c:+c[1]||0,r:+c[2]||0,sp:+c[3]||5,sd:+c[4]||8,ap:+c[5]||28,de:+c[6]||47,la:+c[7]||18,sn:+c[8]||0,i})).filter(c=>c.c>0).sort((a,b)=>b.c-a.c));
E.tee0=h=>{const b=C.tees?.[h]?.[S.tee];if(b)return[b[0],b[1]];const H=HO[h],a=H.m||H.g,rest=H.m?D(H.m,H.g):0;return go(a,dir(a,H.t),H.l[S.tee]-rest)};
// the tee can be moved by hand, hole by hole
E.tee=h=>S.tp?.[h]||E.tee0(h);
// signed distance to a green's edge, negative on the putting surface
E.pd=pd;E.gsd=(h,x,y)=>pd(E.greenPts(h),x,y);
// front, middle or back, never closer than 2 m to the edge
let pnk={};// The flag. S.pin[h] is [metres towards the back, metres to the right] of the green's centre as you play the hole (a bare number means back or front only); it is pulled in until it sits 3 m inside the edge
E.pin=h=>{const H=HO[h],P=E.greenPts(h),v=S.pin[h],o=Array.isArray(v)?v:[+(v||0),0],c=pnk[h];if(c&&c.P===P&&c.o[0]==o[0]&&c.o[1]==o[1])return c.p;const t=dir(H.m||H.t,H.g);let p=H.g;if(o[0]||o[1])for(let f=1;f>=0;f-=.1){p=pt(H.g,t,o[0]*f,o[1]*f);if(pd(P,p[0],p[1])<-3)break}pnk[h]={P,o,p};return p};
// nine places a greenkeeper cuts the hole, and a sheet that spreads them round the course: six front, six middle, six back, and the same left to right
E.ZONES=[[0,0,'middle'],[-1,-1,'front left'],[-1,0,'front'],[-1,1,'front right'],[0,-1,'left'],[0,1,'right'],[1,-1,'back left'],[1,0,'back'],[1,1,'back right']];
E.gext=h=>{const H=HO[h],t=dir(H.m||H.t,H.g),s=Math.sin(t),c=Math.cos(t);let a0=0,a1=0,c0=0,c1=0;for(const p of E.greenPts(h)){const dx=p[0]-H.g[0],dy=p[1]-H.g[1],al=dx*s+dy*c,ac=dx*c-dy*s;a0=Math.min(a0,al);a1=Math.max(a1,al);c0=Math.min(c0,ac);c1=Math.max(c1,ac)}return[a0,a1,c0,c1]};
E.pinAt=(h,z,n=5)=>{const[a0,a1,c0,c1]=E.gext(h),[za,zc]=E.ZONES[z],r=v=>Math.round(v*10)/10;return z?[r(za<0?Math.min(-1.5,a0+n):za>0?Math.max(1.5,a1-n):0),r(zc<0?Math.min(-1.5,c0+n):zc>0?Math.max(1.5,c1-n):0)]:0};
E.pinZone=h=>{const v=S.pin[h],o=Array.isArray(v)?v:[+(v||0),0],a=o[0]<-1?-1:o[0]>1?1:0,c=o[1]<-1?-1:o[1]>1?1:0;return E.ZONES.findIndex(z=>z[0]==a&&z[1]==c)};
E.pinFrom=(h,p)=>{if(!E.onG(h,p))return null;const H=HO[h],t=dir(H.m||H.t,H.g),dx=p[0]-H.g[0],dy=p[1]-H.g[1],r=v=>Math.round(v*10)/10;return[r(dx*Math.sin(t)+dy*Math.cos(t)),r(dx*Math.cos(t)-dy*Math.sin(t))]};
E.pinName=h=>{const p=E.pin(h);return`${E.ZONES[E.pinZone(h)][2]}, ${Math.max(3,Math.round(-pd(E.greenPts(h),p[0],p[1])))} m from the edge`};
E.sheet=seed=>{let z=seed|0||1;const rn=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},dep=sh([-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,1,1,1,1,1,1]),sid=sh([-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,1,1,1,1,1,1]),o={};for(let h=1;h<=18;h++){const k=E.ZONES.findIndex(q=>q[0]==dep[h-1]&&q[1]==sid[h-1]),v=E.pinAt(h,k,[4.5,6.5,9][Math.floor(rn()*3)]);if(v)o[h]=v}return o};
// How hard to go at a flag, the way a tour yardage book marks it. The shot pattern is the club's own measured sideways spread, scaled to the distance (more on a wild day):
// green when the flag has that much green round it, amber at a bit over half, red inside that. The aim is the plan's own where it worked one out
E.aimNote=(h,l)=>{const pin=E.pin(h);if(!l.fin)return{lt:'',text:`Leaves ${Math.round(D(l.b,pin))} m in`};
 const P=E.greenPts(h),edge=Math.max(0,-pd(P,pin[0],pin[1])),sp=Math.max(3,(l.c.sd?l.c.sd*Math.min(1.15,l.d/Math.max(40,l.c.c)):.08*l.d)*(S.spr||1)),lt=edge>=sp?'green':edge>=sp*.55?'amber':'red',t=dir(l.a,pin),g=HO[h].g,k=lt=='green'?0:lt=='amber'?.5:1;
 const aim=l.aim||[pin[0]+(g[0]-pin[0])*k,pin[1]+(g[1]-pin[1])*k],dx=aim[0]-pin[0],dy=aim[1]-pin[1],al=dx*Math.sin(t)+dy*Math.cos(t),ac=dx*Math.cos(t)-dy*Math.sin(t),q=[];
 if(Math.abs(ac)>=1.5)q.push(`${Math.round(Math.abs(ac))} m ${ac>0?'right':'left'}`);if(Math.abs(al)>=1.5)q.push(`${Math.round(Math.abs(al))} m ${al>0?'long':'short'}`);
 return{lt,edge,aim,text:`${lt=='green'?'Green light':lt=='amber'?'Amber':'Red'}: ${q.length?`aim ${q.join(' and ')} of the flag`:lt=='green'?'go at the flag':'the flag is the aim, nothing nearer the middle is safer'}`}};
// one line a hole for the whole round: club off the tee, what it leaves, and how to play the flag
E.book=h=>{const L=E.legs(h),f=L[L.length-1],n=E.aimNote(h,f);return{tee:L[0].c.n,leave:Math.round(f.d),ap:f.c.n,lt:n.lt,text:n.text,pin:E.pinName(h)}};
// A camera path along a line of points that keeps out of the trees. Every 6 m it may step up to 21 m sideways into open sky, and where there is
// none it climbs over the crown with 2.5 m to spare. Heights are above the ground: low behind the start, up to a cruise, down again at the end
E.flyNeed=(x,y,r=3)=>{let m=0;for(let b=-r;b<=r;b+=1.5)for(let a=-r;a<=r;a+=1.5){const k=idx(x+a,y+b);if(k<0)continue;if(TH[k]>m)m=TH[k];if(m<7&&at(x+a,y+b)==1)m=7}return m};
// is a point h metres up in among leaves: under the crown's top and above its underside
E.inLeaf=(x,y,h,r=1.5)=>{for(let b=-r;b<=r;b+=.75)for(let a=-r;a<=r;a+=.75){const k=idx(x+a,y+b);if(k>=0&&TH[k]&&h<TH[k]+1&&h>TB[k]-.6)return true}return E.tkNear?E.tkNear(x,y,.9)>=0:false};
E.flyRoute=(P,o={})=>{const ds=6,Q=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(D(a,b)/ds)),t=dir(a,b);for(let k=0;k<n;k++)Q.push({p:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],t})}Q.push({p:P[P.length-1],t:Q[Q.length-1].t});
 const n=Q.length,h0=o.h0??2.3,h1=o.h1??6,cr=o.cruise??11,Ln=(n-1)*ds,e=x=>x*x*(3-2*x),hT=k=>{const s=k*ds;return Math.min(h0+(cr-h0)*e(Math.min(1,s/50)),h1+(cr-h1)*e(Math.min(1,(Ln-s)/60)))},O=[];for(let v=-21;v<=21;v+=3)O.push(v);
 const need=Q.map(q=>O.map(v=>{const w=pt(q.p,q.t,0,v);return E.flyNeed(w[0],w[1])})),cost=[],from=[];
 for(let k=0;k<n;k++){cost.push([]);from.push([]);const ht=hT(k),lock=k<2||k>=n-2;for(let j=0;j<O.length;j++){const nd=need[k][j];let c=Math.abs(O[j]-(o.side||0))*.12+(!lock&&nd&&nd+2.5>ht?5+(nd+2.5-ht)*.7:0);if(lock){const w=pt(Q[k].p,Q[k].t,0,O[j]);c=Math.abs(O[j])*1.2+(E.inLeaf(w[0],w[1],ht)?60:0)}if(k){let b=1e18,bi=0;for(let i=0;i<O.length;i++){const v=cost[k-1][i]+((O[j]-O[i])/3)**2*.9;if(v<b){b=v;bi=i}}c+=b;from[k][j]=bi}cost[k][j]=c}}
 let j=cost[n-1].indexOf(Math.min(...cost[n-1]));const pick=[];for(let k=n-1;k>=0;k--){pick[k]=j;if(k)j=from[k][j]}
 const out=Q.map((q,k)=>{const w=pt(q.p,q.t,0,O[pick[k]]),nd=need[k][pick[k]],lock=k<2||k>=n-2;return[w[0],w[1],Math.max(hT(k),!lock&&nd?nd+2.5:0)]});
 for(let k=n-3;k>=2;k--)out[k][2]=Math.max(out[k][2],out[k+1][2]-ds*.55);for(let k=3;k<n-2;k++)out[k][2]=Math.max(out[k][2],out[k-1][2]-ds*.55);
 // last check, span by span: where the path would still brush leaves, do the climbing a span earlier, over open ground
 for(let it=0;it<5;it++){let ch=false;for(let k=0;k<n-1;k++){const a=out[k],b=out[k+1];for(let f=0;f<=1;f+=.25)if(E.inLeaf(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,.8)){const m=Math.max(a[2],b[2]);if(a[2]<m)a[2]=m;else if(b[2]<m)b[2]=m;else a[2]=b[2]=m+2.5;ch=true;break}}if(!ch)break}
 return out};
// the least room the path leaves above the trees, for checking
E.flyIn=R=>{let n=0;for(let k=0;k<R.length-1;k++)for(let f=0;f<1;f+=.25){const a=R[k],b=R[k+1];if(E.inLeaf(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,.8))n++}return n};
E.flyGap=R=>{let m=99;for(let k=2;k<R.length-3;k++)for(let f=0;f<1;f+=.34){const a=R[k],b=R[k+1],x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,h=a[2]+(b[2]-a[2])*f,nd=E.flyNeed(x,y,2);if(nd)m=Math.min(m,h-nd)}return m};
// the putting surface as traced, or the old oval where there is no trace
// sixteen points round the edge that can be dragged; the edge is a smooth curve through them
E.greenCtl=h=>{if(S.gp?.[h])return S.gp[h];const P=E.greenPts0(h),Q=[];for(let i=0;i<16;i++)Q.push(P[Math.round(i*P.length/16)%P.length].slice());return Q};
let gpk={};E.greenPts=h=>{const c=S.gp?.[h];if(!c)return E.greenPts0(h);const k=JSON.stringify(c);if(gpk[h]?.k!=k){const n=c.length,Q=[];for(let i=0;i<n;i++){const a=c[(i+n-1)%n],b=c[i],d=c[(i+1)%n],e=c[(i+2)%n];for(let j=0;j<3;j++){const t=j/3,t2=t*t,t3=t2*t;Q.push([0,1].map(q=>.5*(2*b[q]+(d[q]-a[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t2+(3*b[q]-3*d[q]+e[q]-a[q])*t3)))}}gpk[h]={k,Q}}return gpk[h].Q};
E.greenPts0=h=>{if(C.greenP?.[h])return C.greenP[h];const g=HO[h].g,[a,b]=C.greens[h],Q=[];for(let q=0;q<40;q++)Q.push([g[0]+a*Math.cos(q*.15708),g[1]+b*Math.sin(q*.15708)]);return Q};
E.onG=(h,p)=>inP(E.greenPts(h),p[0],p[1]);
// metres from a point to the front, middle and back of the green, along the line through its middle
E.gfb=(h,a)=>{const g=HO[h].g,d=D(a,g)||1,ux=(g[0]-a[0])/d,uy=(g[1]-a[1])/d,P=E.greenPts(h);let lo=1e9,hi=-1e9;P.forEach((p,i)=>{const q=P[(i+1)%P.length],ex=q[0]-p[0],ey=q[1]-p[1],den=ux*ey-uy*ex;if(Math.abs(den)<1e-9)return;const t=((p[0]-a[0])*ey-(p[1]-a[1])*ex)/den,s=((p[0]-a[0])*uy-(p[1]-a[1])*ux)/den;if(s>=0&&s<=1){lo=Math.min(lo,t);hi=Math.max(hi,t)}});return lo>hi?[d,d,d]:[Math.max(0,lo),d,hi]};
E.start=h=>S.ball[h]||E.tee(h);
const segD=(p,a,b)=>{const l=D(a,b)**2||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));return D(p,[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])};
// playable corridor: how far it is open left and right of the centre line, up to 26 m
E.corr=h=>{const H=HO[h];if(H.p==3)return null;const T=E.tee(h),n=H.m||H.g,L=[[T,n]];if(H.m)L.push([H.m,H.g]);const W=[];let d0=0;for(const[a,b]of L){const t=dir(a,b),d=D(a,b);for(let s=d0?0:55;s<=d;s+=6){const p=go(a,t,s),w=[-1,1].map(g=>{let x=3;for(;x<26;x+=1){const q=pt(a,t,s,g*x),k=at(q[0],q[1]);if(k==2||k==3||th(q[0],q[1])>0)break}return x});W.push([p,t,w])}d0=1}
 const sm=i=>[0,1].map(g=>{let v=0,n=0;for(let k=-3;k<=3;k++){const z=W[i+k];if(z){v+=z[2][g];n++}}return v/n});const A=[],B=[];W.forEach(([p,t],i)=>{const[w0,w1]=sm(i);A.push(pt(p,t,0,-w0));B.push(pt(p,t,0,w1))});return[...A,...B.reverse()]};
E.lane=(h,p)=>{const H=HO[h],T=E.tee(h);return H.m?Math.min(segD(p,T,H.m),segD(p,H.m,H.g)):segD(p,T,H.g)};
// ---- wind ----
E.when=h=>S.tt+(h-1)*S.pace;
E.wx=(date,min)=>{const w=C.wx,d=Math.round((Date.parse(date)-Date.parse(w.from))/864e5),D0=w.d[d];if(!D0)return null;const f=Math.max(0,Math.min(15,min/60-w.h0)),i=Math.floor(f),j=Math.min(15,i+1),q=f-i,a=D0[i],b=D0[j];
 const vx=a[0]*Math.sin(a[1]*RAD)*(1-q)+b[0]*Math.sin(b[1]*RAD)*q,vy=a[0]*Math.cos(a[1]*RAD)*(1-q)+b[0]*Math.cos(b[1]*RAD)*q,m=k=>a[k]*(1-q)+b[k]*q;return{dir:(Math.atan2(vx,vy)/RAD+360)%360,kmh:Math.hypot(vx,vy),gust:m(2),temp:m(3),rain:m(4)}};
E.wind=h=>{if(S.wm=='f'){const w=E.wx(S.date,E.when(h));if(w)return w}return S.wd===''?null:{dir:+S.wd,kmh:+S.ws,gust:0}};
const TRW={l:.65,s:1,h:1.3,p:.3};E.wk=(head,tr='s')=>1+(head>0?.0043+.00014*head:.0046+.00006*Math.max(-45,head))*head*TRW[tr];
E.eff=(h,t,tr='s')=>{const w=E.wind(h);if(!w)return{k:1,head:0,cross:0};const a=w.dir*RAD-t,head=Math.cos(a)*w.kmh,cross=Math.sin(a)*w.kmh;return{k:1+(head>0?.0043+.00014*head:.0046+.00006*Math.max(-45,head))*head*TRW[tr],head,cross}};   // fitted to the ball physics over the whole bag: into the wind hurts more the harder it blows, behind helps less
// ---- flight ----
const TR={l:{c:.92,r:2.2,a:.5,la:.62,de:.68},s:{c:1,r:1,a:1,la:1,de:1},h:{c:.96,r:.5,a:1.22,la:1.22,de:1.06},p:{c:.62,r:1,a:.1,la:.5,de:.25}};
// a punch out of the trees: launched at 9 degrees, most of it along the ground. Fitted to the ball physics from 35 to 140 m
const PF=E.PF=L=>Math.min(.6,.15+.0028*L),PL=Cd=>(-.15+Math.sqrt(.0225+.0112*Cd))/.0056;
E.TR=TR;E.carry=(c,tr='s')=>c.c*TR[tr].c;E.roll=(c,tr='s')=>c.r*TR[tr].r*S.firm;
const TD=(c,tr='s')=>Math.tan(Math.min(70,c.de*TR[tr].de)*RAD);
// metres of extra club for a target dz higher (negative: less club). A shallow driver gains more from a drop than a wedge.
const adj=E.adj=(c,dz,tr='s')=>tr=='p'?dz*2:dz/TD(c,tr);
const FL=(c,Cd,tr='s',dz=0)=>{if(tr=='p'){const L=PL(Cd),A=Math.max(.25,L*(.008+.00014*L)),x=.55*Cd;return{A,x,Cd,C0:Cd,td:.18,p:Math.max(1.15,x*.158/A),q:Math.max(1.2,(Cd-x)*.18/A)}}const T=TR[tr],td=TD(c,tr),mk=C0=>{const q=Math.min(1,C0/c.c),A=c.ap*T.a*q,x=.62*C0,la=c.la*T.la*RAD;return{A,x,Cd,C0,td,p:Math.max(1.15,x*Math.tan(la)/A),q:Math.max(1.2,(C0-x)*td/A)}};
 let C0=Math.max(4,Cd+dz/td),f=mk(C0);if(dz>0)for(let i=0;i<2;i++){C0=Math.min(Cd*1.6+12,C0+Math.max(0,dz-hgt(f,Cd))/td);f=mk(C0)}return f};
// height above where the ball was struck. Past the flat carry it keeps falling at the landing angle
const hgt=(f,s)=>s<=0?0:s<f.x?f.A*(1-Math.pow((f.x-s)/f.x,f.p)):s<f.C0?f.A*(1-Math.pow((s-f.x)/(f.C0-f.x),f.q)):(f.C0-s)*f.td;
// ground slope over the first 14 m of roll: running uphill dies, downhill chases
const rk=E.rk=(p,t)=>{const g=(gr(p[0]+Math.sin(t)*14,p[1]+Math.cos(t)*14)-gr(p[0],p[1]))/14;return Math.max(.55,Math.min(1.6,1/Math.max(.3,1+g*6)))};
const RL=E.RL=(c,tr,a,b,d=D(a,b))=>{if(tr=='p')return d*(1-PF(d));const t=dir(a,b),r=E.roll(c,tr);return Math.min(r*rk(go(a,t,Math.max(5,d-r)),t),d*.2)};
// ground covered by a strike that would carry F on the flat
E.land=(a,t,F,c,tr='s')=>{const z=gz(a[0],a[1]);let q=F;for(let i=0;i<4;i++){const p=go(a,t,q);q=Math.max(3,F-adj(c,gz(p[0],p[1])-z,tr))}return q};
const bend=(o,Cd,s)=>{if(!o.sh||o.sh=='s')return 0;const u=s/Cd;return(o.sh=='d'?1:-1)*(S.hand=='l'?-1:1)*.15*Cd*u*(1-u)};
const pt=(a,t,s,l)=>[a[0]+Math.sin(t)*s+Math.cos(t)*l,a[1]+Math.cos(t)*s-Math.sin(t)*l];
Object.assign(E,{FL,hgt,bend,pt});
const hit=(a,t,f,o)=>{let n=0;const za=gz(a[0],a[1]);for(let s=6;s<f.Cd;s+=2){const p=pt(a,t,s,bend(o,f.Cd,s)),k=idx(p[0],p[1]);if(k<0)return 0;const T=TH[k];if(T){const z=hgt(f,s)+za-GZ[k];n=z<T&&z>TB[k]?n+1:0;if(n>1)return s}else n=0}return 0};
// tightest canopy on the centre line. gap over the top, or under the skirt when that is the bigger margin
E.tight=(a,t,f,o)=>{let m=null;const za=gz(a[0],a[1]);for(let s=6;s<f.Cd-12;s+=2){const p=pt(a,t,s,bend(o,f.Cd,s)),k=idx(p[0],p[1]);if(k<0||!TH[k])continue;const z=hgt(f,s)+za-GZ[k],over=z-TH[k],un=TB[k]-z,gap=Math.max(over,un);if(!m||gap<m.gap)m={d:s,T:TH[k],gap,under:un>over,p}}return m};
// chance that trees stop a ball flown exactly down a line
E.stop=(a,t,f,o={},end=f.Cd)=>{let O=0;const za=gz(a[0],a[1]);for(let s=1;s<end;s++){const p=pt(a,t,s,bend(o,f.Cd,s)),k=idx(p[0],p[1]);if(k<0)break;const z=hgt(f,s)+za-GZ[k];if(s>3&&TH[k]&&z<TH[k]&&z>TB[k])O+=MU[k];if(z<TKH[k])O+=TKR[k]}return 1-Math.exp(-O)};
const near=(a,b,len)=>{let n=0,t=dir(a,b);for(let d=6;d<len;d+=2){const p=go(a,t,d);n=th(p[0],p[1])>3&&tb(p[0],p[1])<4?n+1:0;if(n>1)return true}return false};E.near=near;
const EX=d=>d<20?2.2+.02*d:d<100?2.6+.0045*(d-20):2.96+.0078*(d-100);
const Q=[-1.7,-1.05,-.67,-.32,0,.32,.67,1.05,1.7],QV=[-1.3,-.5,0,.5,1.3];
const ST={safe:{p:1.8,d:.8},smart:{p:1,d:1},go:{p:.5,d:1.35}};
E.risk=(h,a,b,pin,c,fin,o={},st='smart',lie=1)=>{const W=ST[st],d=D(a,b),t=dir(a,b),tr=o.tr||'s',sl=d*Math.tan(c.sp*S.spr*lie*(o.sh&&o.sh!='s'?1.12:1)*RAD),sd=Math.min(c.sd,d*.09)*S.spr,rl=RL(c,tr,a,b,d),dz=rise(a,b);let n=0,T=0,wa=0,ob=0,sa=0,gr=0,cost=0;const ex=q=>2.2+(EX(q)-2.2)*W.d;
 for(const u of Q)for(const v of QV){n++;const L=d+v*sd,Cd=Math.max(5,L-(fin?rl/2:rl)),tt=t+Math.atan2(u*sl,d),f=FL(c,Cd,tr,dz),x=hit(a,tt,f,o),e0=ex(D(b,pin));
  if(x){T+=.75;const p=pt(a,tt,x,bend(o,Cd,x));cost+=.25*e0+.75*(at(p[0],p[1])==3?W.p+ex(D(a,pin)):.5*W.p+ex(D(p,pin)));continue}
  const l=go(a,tt,Cd),p=go(a,tt,fin?Cd+rl:L),k=at(l[0],l[1])==2?2:at(p[0],p[1]),e=ex(D(p,pin));
  if(k==3){ob++;cost+=W.p+ex(D(a,pin))}else if(k==2){wa++;cost+=1.1*W.p+e}else if(k==1||th(p[0],p[1])>3){T++;cost+=.4*W.p+e}else{if(k==4)sa++;if(fin&&E.onG(h,p))gr++;cost+=e+(k==4?.3*W.p:0)+(E.lane(h,p)>20?.12*W.p:0)+(D(p,pin)>25&&near(p,pin,40)?.4*W.p:0)}}
 if(D(b,pin)>30&&near(b,pin,40))cost+=.3*n*W.p;
 return{tr:T/n,wa:wa/n,ob:ob/n,sa:sa/n,gr:gr/n,bad:(T+wa+ob)/n,cost:cost/n}};
// an aim point a golfer would accept: dry, in bounds, out from under trees and on this hole
const okAim=(h,b)=>{if(at(b[0],b[1])||th(b[0],b[1])>0)return false;for(let i=0;i<8;i++){const p=go(b,i*Math.PI/4,9),q=go(b,i*Math.PI/4,3);if(at(p[0],p[1])==2||at(p[0],p[1])==3||th(q[0],q[1])>0)return false}return E.lane(h,b)<=22};
const clear=(h,a,b,c,fin)=>{const d=D(a,b),rl=RL(c,'s',a,b,d),Cd=Math.max(5,d-(fin?rl/2:rl)),z=E.tight(a,dir(a,b),FL(c,Cd,'s',rise(a,b)),{});return!z||z.gap>=0};
E.sane=(h,L)=>L.reduce((n,l)=>n+(l.ti&&l.ti.gap<0?1:0)+(l.fin||okAim(h,l.b)?0:1),0);
E.options=(h,a,pin,mid,tee,st='smart')=>{const ds=[dir(a,pin)];if(mid)ds.push(dir(a,mid));let lo=Math.min(...ds),hi=Math.max(...ds);if(hi-lo>Math.PI)[lo,hi]=[hi,lo+2*Math.PI];const out=[],rem=D(a,pin);
 for(const c of E.bag()){if(!tee&&c.i==0||c.c<100&&out.length)continue;let best=null;const tr=t=>{const L0=(c.c+E.roll(c))/E.eff(h,t).k,L=L0-adj(c,rise(a,go(a,t,L0)));if(L>rem-(tee?15:40))return;const b=go(a,t,L),r=E.risk(h,a,b,pin,c,false,{},st);r.cost+=(okAim(h,b)?0:3)+(clear(h,a,b,c)?0:1.5);if(!best||r.cost<best.r.cost)best={c,b,r,t,left:D(b,pin)}};
  for(let t=lo-.2;t<=hi+.2;t+=.045)tr(t);if(best){const t0=best.t;tr(t0-.015);tr(t0+.015);tr(t0+.03);tr(t0-.03);out.push(best)}}
 return out.sort((x,y)=>x.r.cost-y.r.cost)};
const plays=(h,a,p,tr)=>D(a,p)*E.eff(h,dir(a,p),tr).k;
// how far a shot to p plays: wind along the line, and the climb or drop for a mid-iron
E.playsTo=(h,a,p)=>{const d=plays(h,a,p),B=E.bag().filter(c=>c.i!=0),c=[...B].reverse().find(x=>x.c>=d)||B[0];return d+(c?adj(c,rise(a,p)):0)};
E.reach=(h,a,p)=>{const b=E.bag().find(c=>c.i!=0);return plays(h,a,p)+(b?adj(b,rise(a,p)):0)<=(b?.c||0)+6};
E.pick=(h,a,p,tee,tr='s')=>{const B=E.bag(),pl=plays(h,a,p,tr),dz=rise(a,p),ok=B.filter(x=>E.carry(x,tr)+E.roll(x,tr)/2>=pl+adj(x,dz,tr)-3&&(x.i!=0||tee));return ok[ok.length-1]||B.find(x=>x.i!=0)||B[0]};
E.chain=(h,a,n=3,st=S.st)=>{const pin=E.pin(h),T=[];for(let i=0;i<n;i++){const can=E.reach(h,a,pin);if(can&&D(a,pin)<120)break;const o=E.options(h,a,pin,null,false,st)[0];if(!o||can&&E.risk(h,a,pin,pin,E.pick(h,a,pin),true,{},st).cost<=o.r.cost+.25)break;T.push(o.b);a=o.b}return T};
E.auto=(h,st=S.st,quick)=>{const key=h+st+(quick?'q':'');if(cache[key])return cache[key];const pin=E.pin(h);let a=E.start(h),T=[];const tee=!S.ball[h];
 if(HO[h].p>3||!tee){const can=E.reach(h,a,pin);if(!(can&&D(a,pin)<120)){const o=E.options(h,a,pin,tee?HO[h].m:null,tee,st)[0];if(o&&!(can&&E.risk(h,a,pin,pin,E.pick(h,a,pin),true,{},st).cost<=o.r.cost+.25))T=[o.b,...E.chain(h,o.b,2,st)]}}
 // Smart: play the likely plans many times with the same luck and keep the lowest score
 if(st=='smart'&&T.length&&!quick){const m=HO[h].m,C=[T],add=q=>{if(q.length&&!C.some(z=>z.length==q.length&&D(z[0],q[0])<9))C.push(q)};add(E.auto(h,'safe').t);add(E.auto(h,'go').t);for(const o of E.options(h,a,pin,tee?m:null,tee,'smart').slice(1,4))add([o.b,...E.chain(h,o.b,2,'smart')]);
  if(C.length>1){const keep=Math.random,run=(q,n)=>{let z=7919*h;Math.random=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const L=E.legs(h,{t:q,fc:null,o:[]});const pen=.35*E.sane(h,L);let v=0;for(let i=0;i<n;i++)v+=E.playOnce(h,L);return v/n+pen};
   try{const r=C.map((q,i)=>[run(q,130)-(i?0:.05),q]).sort((x,y)=>x[0]-y[0]).slice(0,2).map(([,q])=>[run(q,500)-(q==C[0]?.04:0),q]).sort((x,y)=>x[0]-y[0]);T=r[0][1]}finally{Math.random=keep}}}
 return cache[key]={t:T,fc:null,o:[]}};
let wt=0;E.warm=()=>{clearTimeout(wt);let h=1;const f=()=>{if(h<19){E.plan(h++);wt=setTimeout(f,40)}};wt=setTimeout(f,500)};
E.plan=h=>S.plan[h]||E.auto(h);
E.legs=(h,P=E.plan(h))=>{const pin=E.pin(h),pts=[E.start(h),...P.t,pin],B=E.bag(),out=[];
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],fin=i==pts.length-1,o=P.o?.[i-1]||{},tr=o.tr||'s',d=D(a,b),t=dir(a,b),w=E.eff(h,t,tr),dz=rise(a,b),pf=d*w.k,tee=i==1&&!S.ball[h];let c=o.c!=null?B.find(x=>x.i==o.c):fin&&P.fc!=null?B.find(x=>x.i==P.fc):null;
  if(!c)c=fin?E.pick(h,a,b,tee,tr):B.filter(x=>tee||x.i!=0).reduce((m,x)=>Math.abs(E.carry(x,tr)+E.roll(x,tr)-pf-adj(x,dz,tr))<Math.abs(E.carry(m,tr)+E.roll(m,tr)-pf-adj(m,dz,tr))?x:m);
  const rl=RL(c,tr,a,b,d),Cd=Math.max(5,d-(fin?rl/2:rl)),f=FL(c,Cd,tr,dz),sl=adj(c,dz,tr),pl=pf+sl;
  out.push({i:i-1,a,b,aim:fin&&P.auto?P.aim:null,d,t,w,pl,dz,sl,c,fin,o,tr,f,Cd,rl,off:Math.sin(t-dir(a,pin))*d,drift:-w.cross*.0028*d*TRW[tr],r:E.risk(h,a,b,pin,c,fin,o),ti:E.tight(a,t,f,o),bk:E.stop(a,t,f,o,Math.max(5,Cd-4)),full:E.carry(c,tr)})}
 return out};
// ---- one struck ball, with its path in 3D: [x, y, height above the ground there] ----
E.strike=(a,t,Cd,rl,c,o={},curve=0,luck=0)=>{const za=gz(a[0],a[1]),e0=pt(a,t,Cd,curve*Cd),f=FL(c,Cd,o.tr||'s',gz(e0[0],e0[1])-za),P=[[a[0],a[1],0]];let dry=a,lp=a,O=0;const O0=-Math.log(Math.random()||1e-9);   // the thickness of crown this ball will get through before something stops it
 for(let s=2;s<=Cd;s+=2){const u=s/Cd,p=pt(a,t,s,bend(o,Cd,s)+curve*Cd*u*u),k=idx(p[0],p[1]),z=Math.max(0,hgt(f,s)+za-(k<0?gz(p[0],p[1]):GZ[k]));P.push([p[0],p[1],z]);
  if(z<=0&&s>14&&s<Cd-5)break; // flew into a bank
  if(k>=0&&R[k]!=2&&R[k]!=3)dry=p;
  if(s>=4&&k>=0&&TH[k]&&z<TH[k]&&z>TB[k])O+=MU[k]*2;const tk=E.trunk(lp[0],lp[1],p[0],p[1],z);lp=p;
  if(O>O0||tk){const q=pt(p,t,-1-3*Math.random(),(Math.random()-.5)*(tk?9:6));P.push([q[0],q[1],z*.55],[q[0],q[1],0]);return{P,p:q,res:'tree',trunk:!!tk,T:k>=0&&TH[k]||(tk?E.treeH(tk[3]):0),s,dry}}
  if(k>=0&&R[k]==1&&z<6){P.push([p[0],p[1],0]);return{P,p,res:'building',dry}}}
 let p=P[P.length-1];P.push([p[0],p[1],0]);const land=[p[0],p[1]],q=P[Math.max(0,P.length-4)],h2=dir(q,land);let e=land
 if(at(...land)==2)return{P,p:land,land,res:'water',dry};
 if(at(...land)==4)rl*=.1;
 for(let s=1;s<=rl;s++){e=go(land,h2,s);P.push([e[0],e[1],s<rl*.3?.35*Math.abs(Math.sin(s*1.3)):0]);if(at(...e)==2)return{P,p:e,land,res:'water',dry}}
 const k=at(...e);return{P,p:[e[0],e[1]],land,res:k==3?'out':k==4?'sand':k==1?'building':th(...e)>3&&tb(...e)<9?'under':'ok',dry}};
const N=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.28318*Math.random())};E.N=N;
E.swing=(h,a,b,c,fin,o={},lie=1)=>{const d=D(a,b),tr=o.tr||'s',rl=RL(c,tr,a,b,d),mis=Math.random()<E.pmis(c,lie)?.5+.3*Math.random():1,Cd=Math.max(4,(d-(fin?rl/2:rl))*mis+N()*(tr=='p'?d*.1:Math.min(c.sd,d*.09))*S.spr*lie),t=dir(a,b)+N()*c.sp*S.spr*lie*(o.sh&&o.sh!='s'?1.12:1)*RAD;return E.strike(a,t,Cd,rl,c,o,0,.25)};
const p1=(d,g=E.game())=>.975/(1+(d/g.d0)**2.15),p3=(d,g=E.game())=>Math.min(.55,Math.max(.01,(d-2.5)*g.tp)),putts=d=>{const g=E.game();return d<.35||Math.random()<p1(d,g)?1:Math.random()<p3(d,g)?3:2};E.putts=putts;E.p1=p1;E.p3=p3;
// plays one hole following the plan while the ball is on it, then improvises
E.playOnce=(h,L,rec)=>{const pin=E.pin(h);let pos=E.start(h),n=S.ball[h]?0:0,lie='ok',i=0;const B=E.bag();
 while(n<11){const d=D(pos,pin);
  if(E.onG(h,pos))return n+putts(d);
  if(d<32&&lie!='under'){n++;const q=lie=='sand'?.3:.15,lv=Math.abs(N())*(q*d+1.1)+.3;return n+putts(lv)}
  let l=L[i],b,c,fin,o={};const lf=lie=='ok'?1:lie=='sand'?1.3:1.25;
  if(l&&(i==0||D(pos,l.a)<22)){b=l.b;c=l.c;fin=l.fin;o=l.o}
  else{l=null;if(lie=='under'&&near(pos,pin,35)){n++;const t=dir(pos,pin),q=go(pos,t,Math.min(70,d*.5)),H=HO[h],m=H.m&&D(pos,H.m)<d?H.m:H.g;pos=go(q,dir(q,m),8);lie='ok';i=99;continue}
   fin=E.reach(h,pos,pin);if(fin){b=pin;c=E.pick(h,pos,pin,false)}else{c=B.find(x=>x.i!=0);const k=.93*(c.c+c.r);b=go(pos,dir(pos,pin),Math.min(k,d-60))}}
  n++;const s=E.swing(h,pos,b,c,fin,o,lf*(E.lane(h,pos)>20&&n>1?1.15:1));if(rec&&n<=2)rec.push([s.p[0],s.p[1],s.res,n]);
  if(s.res=='out'){n++;continue}
  if(s.res=='water'){n++;pos=[s.dry[0],s.dry[1]];lie='ok';i++;continue}
  pos=s.p;lie=s.res=='tree'?'under':s.res=='building'?'ok':s.res;i=l?i+1:99}
 return n};
E.simHole=(h,n=400,rec)=>{const L=E.legs(h),o=[];for(let k=0;k<n;k++)o.push(E.playOnce(h,L,k<220?rec:null));return o};
E.recv=h=>{const n=+S.hcp||0,s=HO[h].s;return Math.floor(n/18)+(s<=n%18?1:0)};
E.pts=(h,v)=>v?Math.max(0,2+HO[h].p+E.recv(h)-v):0;
// ---- caddie notes worked out from the map ----
E.side=t=>t>0?'right':'left';
E.tips=h=>{const L=E.legs(h),out=[],pin=E.pin(h),l=L[0],H=HO[h];
 const miss=(q,off)=>{const t=dir(q.a,q.b),b=pt(q.a,t,q.d,off);if(E.worth){const k=at(b[0],b[1]);return E.worth(h,b)+(k==2?1:k==3?1.6:0)}return E.risk(h,q.a,b,pin,q.c,q.fin,q.o).cost};
 for(const q of[l,...(L.length>1?[L[L.length-1]]:[])]){const w=q.fin?10:18,a=miss(q,-w),b=miss(q,w),nm=q.fin?'Into the green':'Off the tee';if(Math.abs(a-b)>.07)out.push(`${nm}, miss ${a<b?'left':'right'}. The other side costs about ${Math.abs(a-b).toFixed(1)} of a shot more.`)}
 const big=[];C.trees.forEach(([x,y,r,,g,k],i)=>{const hh=E.treeH(i);if(hh<18)return;for(const q of L){const dx=x-q.a[0],dy=y-q.a[1],al=dx*Math.sin(q.t)+dy*Math.cos(q.t),la=dx*Math.cos(q.t)-dy*Math.sin(q.t);if(al>12&&al<q.d-5&&Math.abs(la)<24+r){const z=hgt(q.f,al)+gz(q.a[0],q.a[1])-gz(x,y);big.push({i,x,y,h:hh,g,k,al,la,leg:q.i,z,edge:Math.max(0,Math.abs(la)-r)});break}}});
 big.sort((a,b)=>a.edge-b.edge);const seen=[];for(const b of big)if(seen.length<4&&seen.every(s=>Math.hypot(s.x-b.x,s.y-b.y)>22))seen.push(b);
 seen.sort((a,b)=>a.leg-b.leg||a.al-b.al);
 for(const p of C.dams){const T=l.a,ds=[];for(let s=10;s<270;s+=3)for(let w=-34;w<=34;w+=4){const q=pt(T,l.t,s,w);if(inP(p,q[0],q[1]))ds.push([s,w])}if(ds.length>6){const s0=Math.min(...ds.map(q=>q[0])),s1=Math.max(...ds.map(q=>q[0])),w=ds.reduce((a,q)=>a+q[1],0)/ds.length;out.push(`Dam ${E.side(w)} of your line from ${s0} to ${s1} m off the tee.`)}}
 {const dz=rise(E.start(h),pin),n=Math.abs(dz);if(n>=1.5&&!S.ball[h])out.unshift(`${dz>0?'Climbs':'Drops'} ${n.toFixed(n<10?1:0)} m from tee to flag.`);const g=E.tilt(h,L[L.length-1].a);if(g.pct>=1.5)out.push(`Green falls about ${g.pct.toFixed(0)} in 100 towards the ${g.to}. ${g.to.includes('front')?'Short of the flag leaves the uphill putt.':g.to.includes('back')?'It runs away from you, so land it short.':`Miss ${g.to} and you putt back uphill.`}`)}
 if(h==18)out.unshift('This is the new green. The photo is older and still shows the old one by the clubhouse.');
 return{tips:out,big:seen}};
// which way a green falls, as seen from where the approach is played
E.tilt=(h,from)=>{const[p,b]=TT.tilt[h],r=((b-dir(from,HO[h].g)/RAD)%360+540)%360-180,a=Math.abs(r),fb=a<67.5?'back':a>112.5?'front':'',lr=a>22.5&&a<157.5?r>0?'right':'left':'';return{pct:p,dir:b,rel:r,to:[fb,lr].filter(Boolean).join(' ')||'front'}};
// can you see it? eye height to ball height, ground only
E.sees=(a,b,eye=1.65,up=.3)=>{const za=gz(a[0],a[1])+eye,zb=gz(b[0],b[1])+up,d=D(a,b),t=dir(a,b);let w=0;for(let s=4;s<d-3;s+=2){const p=go(a,t,s);w=Math.max(w,gz(p[0],p[1])-(za+(zb-za)*s/d))}return w};
E.sun=(dt,lat=-30.992,lon=150.2426)=>{const j=dt/864e5+2440587.5-2451545,g=(357.529+.98560028*j)*RAD,q=280.459+.98564736*j,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),de=Math.asin(Math.sin(e)*Math.sin(L)),gm=(18.697374558+24.06570982441908*j)%24,ha=(gm*15+lon)*RAD-ra;return Math.asin(Math.sin(lat*RAD)*Math.sin(de)+Math.cos(lat*RAD)*Math.cos(de)*Math.cos(ha))/RAD};
})();
