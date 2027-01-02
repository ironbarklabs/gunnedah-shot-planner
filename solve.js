// Best-score strategy. Works back from the hole: the lowest expected score from every 7 m square,
// using the player's own spread, the turf, trees, water, bounds and wind. Extends ENG from engine.js.
(()=>{
const E=window.ENG,C=window.COURSE,HO=C.holes,{RAD,D,dir,go,FL,hgt,gz,rise,adj}=E,{TH,TB,R,GW,GH,GZ,inP,idx,MU,TKR,TKH,trunksNear}=E._,zat=(x,y)=>{const k=idx(x,y);return k<0?gz(x,y):GZ[k]};
// ---- ground: 0 rough, 1 fairway or green surround, 2 bare earth or track ----
const SF=new Uint8Array(GW*GH);
{const fill=(P,v)=>{const X=P.map(p=>p[0]),Y=P.map(p=>p[1]);for(let y=Math.floor(Math.min(...Y));y<=Math.max(...Y);y++)for(let x=Math.floor(Math.min(...X));x<=Math.max(...X);x++)if(inP(P,x,y)){const k=idx(x,y);if(k>=0)SF[k]=v}};
 for(const h in C.fw)fill([...C.fw[h].L,...C.fw[h].R.slice().reverse()],1);
 let n=0,v=0;for(const r of C.bare.split(',')){const q=parseInt(r,36);if(v)for(let i=n;i<n+q;i++){const x=i%300*2,y=Math.floor(i/300)*2;for(const k of[y*GW+x,y*GW+x+1,(y+1)*GW+x,(y+1)*GW+x+1])SF[k]=2}n+=q;v^=1}
 for(let h=1;h<19;h++){const[a,b]=C.greens[h],g=HO[h].g;for(let j=-b-8;j<=b+8;j++)for(let i=-a-8;i<=a+8;i++)if((i/(a+8))**2+(j/(b+8))**2<=1){const k=idx(g[0]+i,g[1]+j);if(k>=0)SF[k]=1}}}
// which green covers each square metre, from the traced edges (and any edge retraced by hand)
const GM=new Uint8Array(GW*GH),GMk={};const greenMask=h=>{const P=E.greenPts(h);if(GMk[h]===P)return;for(let k=0;k<GM.length;k++)if(GM[k]==h)GM[k]=0;GMk[h]=P;const X=P.map(p=>p[0]),Y=P.map(p=>p[1]);for(let y=Math.floor(Math.min(...Y));y<=Math.max(...Y);y++)for(let x=Math.floor(Math.min(...X));x<=Math.max(...X);x++)if(inP(P,x,y)){const k=idx(x,y);if(k>=0)GM[k]=h}};
// lies: 0 fairway, 1 rough, 2 bare, 3 sand, 4 under trees, 5 tee. Spread and distance factors are judgement, not measured.
const LM=[1,1.15,1.1,1.35,1.3,1],LD=[1,.97,.97,.85,.9,1];E.LIES=['fairway','rough','bare ground','sand','under trees','tee'];
const lieK=k=>k<0?1:R[k]==4?3:TH[k]?4:SF[k]==1?0:SF[k]==2?2:1,lieAt=p=>lieK(idx(p[0],p[1]));E.lieAt=lieAt;
// ---- short game and putting, as odds of holing out in k strokes ----
const p1=E.p1,KM=7,QN=[];for(let i=0;i<24;i++){let lo=0,hi=4;const u=(i+.5)/24;for(let j=0;j<30;j++){const m=(lo+hi)/2,t=1/(1+.3275911*m/Math.SQRT2),er=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-m*m/2);er<u?lo=m:hi=m}QN.push((lo+hi)/2)}
let g0=null;const putt=d=>{const a=d<.35?1:p1(d,g0),c=(1-a)*E.p3(d,g0);return[a,1-a-c,c]};
const QL=[.135,.16,.17,.26,.19],NS=5*33,NP=41,NB=620,XT=NS+NP+NB;
const XV=new Float32Array(XT),XW=[...Array(KM+1)].map(()=>new Float32Array(XT));
const put=(i,P)=>{let v=0,c=0;P.forEach((p,n)=>v+=p*n);XV[i]=v;for(let k=0;k<=KM;k++){c+=P[k]||0;XW[k][i]=c}};
// a duffed chip costs the stroke and is played again. The tables are refilled when the handicap changes
let hk='';const fillShort=()=>{g0=E.game();const k=JSON.stringify(g0);if(k==hk)return;hk=k;for(let l=0;l<5;l++)for(let d=0;d<33;d++){const P=[0,0,0,0,0,0],ck=g0.ck*(l==3?2:1);for(const z of QN){const q=putt(z*(QL[l]*d+.95)*g0.ch+.3);for(let i=0;i<3;i++){P[2+i]+=q[i]/24*(1-ck);P[3+i]+=q[i]/24*ck}}put(l*33+d,P)}
for(let i=0;i<NP;i++)put(NS+i,[0,...putt(i/2)]);
for(let i=0;i<NB;i++){const v=EX(i)+.3+(g0.pm-.05)*6;XV[NS+NP+i]=v;for(let k=0;k<=KM;k++)XW[k][NS+NP+i]=k<2?0:cdfN(k+.5-v)}};
const CS=7,EX=d=>d<20?2.2+.02*d:d<100?2.6+.0045*(d-20):2.96+.0078*(d-100),cdfN=z=>1/(1+Math.exp(-1.7*z));
// ---- one swing, as weighted outcomes ----
const ZL=[-2.25,-1.46,-.87,-.39,0,.39,.87,1.46,2.25],WL=[.035,.09,.15,.15,.15,.15,.15,.09,.035],ZD=[-1.22,0,1.22],ZG=[-1.6,-.9,-.42,0,.42,.9,1.6],NO=3e6;
// scratch space for outcomes: a little for one swing, a lot only on the thread that fills whole holes
let OC,OW,OP;const room=n=>{if(OC?.length>=n)return;OC=new Int32Array(n);OW=new Float32Array(n);OP=new Uint8Array(n)};room(2e4);
let hc=new Map();const TRI={l:0,s:1,h:2,p:3};
const heights=(c,Cd,tr)=>{const q=Math.max(1,Math.round(Cd/4)),k=(c.i*4+TRI[tr])*200+q;let a=hc.get(k);if(!a){const f=FL(c,q*4,tr),n=Math.ceil(q*4/3)+12;a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=hgt(f,i*3);hc.set(k,a)}return a};
let no=0,M=null,S=null,wd=null;const st={k:0,fw:0,tr:0,wa:0,gr:0};
const kf=(t,tr='s')=>wd?E.wk(Math.cos(wd.dir*RAD-t)*wd.kmh,tr):1;
const code=(x,y,force)=>{const dx=x-M.pin[0],dy=y-M.pin[1],d=Math.sqrt(dx*dx+dy*dy),k=idx(x,y);if(k>=0&&GM[k]==M.h)return M.n+NS+Math.min(NP-1,Math.round(d*2));if(d<=32.49)return M.n+(force??lieK(k))%5*33+Math.round(d);
 const i=Math.floor((x-M.x0)/CS),j=Math.floor((y-M.y0)/CS),c=i<0||j<0||i>=M.nx||j>=M.ny?-1:M.map[j*M.nx+i];return c>=0?c:M.n+NS+NP+Math.min(NB-1,Math.round(d))};
const add=(c,w,p)=>{OC[no]=c;OW[no]=w;OP[no]=p;no++;st.k+=w*p};
// jit: from a square, each path starts somewhere different inside it, so gaps only one exact spot can use don't count
const JX=[2,-1.5,.8,-2.2,0,1.6,-.6,-2,1.2,0],JY=[-1.5,2,-2,.8,-1,1.8,-.8,0,1.5,0];
// The same swing at two finenesses. Quick, for filling the whole hole: nine directions, 3 m steps, trunks smeared over 3 m.
// Fine, for the shots shown to the player: 21 directions, 1 m steps, trunks where they stand. NT leaves the trees out, to price them
let FINE=false,NT=false;const nq=n=>{const Z=[],W=[];for(let i=0;i<n;i++){let lo=-4,hi=4;const u=(i+.5)/n;for(let j=0;j<32;j++){const m=(lo+hi)/2;1/(1+Math.exp(-1.5976*m-.07056*m*m*m))<u?lo=m:hi=m}Z.push((lo+hi)/2);W.push(1/n)}return[Z,W]},[ZF,WF]=nq(21);
const stops=(px,py,sx,sy,za,H,hs,end,ds,TK,band,out)=>{ // thickness met along one path; out[0] total, out[1] where half of it has been met
 let O=0,n=0;const S1=[],V1=[];for(let q=ds;q<end;q+=ds){const x=px+sx*q,y=py+sy*q,k=idx(x,y);if(k<0)break;let o=0;const u=q/hs,i=Math.floor(u),z=(i+1<H.length?H[i]+(H[i+1]-H[i])*(u-i):H[H.length-1])+za-GZ[k];if(q>=4&&TH[k]&&z<TH[k]&&z>TB[k])o=MU[k]*ds;if(!TK&&q>=2&&TKR[k]&&z<TKH[k])o+=TKR[k]*ds;if(o){O+=o;S1.push(q);V1.push(O)}n=q}
 if(TK)for(const t of TK){const al=(t[0]-px)*sx+(t[1]-py)*sy;if(al<.5||al>=end)continue;const la=(t[0]-px)*sy-(t[1]-py)*sx,w=Math.max(.08,al*band),ov=Math.max(0,Math.min(la+w/2,t[2]+.02)-Math.max(la-w/2,-t[2]-.02))/w;if(ov<=0)continue;const k=idx(t[0],t[1]),u=al/hs,i=Math.floor(u),z=(i+1<H.length?H[i]+(H[i+1]-H[i])*(u-i):H[H.length-1])+za-(k<0?za:GZ[k]);if(z>.6*E.treeH(t[3]))continue;const o=-Math.log(Math.max(.001,1-ov));O+=o;S1.push(al);V1.push(O)}
 out[0]=O;out[1]=0;if(O>0){for(let i=0;i<S1.length;i++)if(V1[i]>=O/2){out[1]=S1[i];break}}};
const so=[0,0];
function swing(qx,qy,self,lie,t,d,c,fin,tr,jit=0){st.k=0;st.fw=st.tr=st.wa=st.gr=0;const P=tr=='p',m=LM[lie]*S.spr,za=zat(qx,qy),bx=qx+Math.sin(t)*d,by=qy+Math.cos(t)*d,zb=zat(bx,by),r0=E.roll(c,tr),gr=(zb-zat(bx-Math.sin(t)*14,by-Math.cos(t)*14))/14,rl=P?d*(1-E.PF(d)):Math.min(r0*Math.max(.55,Math.min(1.6,1/Math.max(.3,1+gr*6))),d*.2),C0=Math.max(4,d-(fin&&!P?rl/2:rl)),sp=c.sp*m*RAD,sd=(P?d*.1:Math.min(c.sd,d*.09))*m,H=heights(c,P?C0:Math.max(4,C0+adj(c,zb-za,tr)),tr),Z=FINE?ZF:P?[-1.4,-.6,0,.6,1.4]:ZL,W=FINE?WF:P?[.13,.23,.28,.23,.13]:WL,nz=Z.length,pm=P?0:E.pmis(c,LM[lie]),ds=FINE?1:3,ZQ=FINE?ZG:ZD;
 let TK=null;if(FINE&&!NT){TK=trunksNear(qx+Math.sin(t)*d/2,qy+Math.cos(t)*d/2,d/2+6)}
 for(let a=0;a<nz+(pm?1:0);a++){const mis=a==nz,w0=mis?pm:(1-pm)*W[a],tt=t+(mis?0:Z[a]*sp),sx=Math.sin(tt),sy=Math.cos(tt);let w=w0;const px=qx+jit*(JX[a]||0),py=qy+jit*(JY[a]||0);
  const cut=(ps,q)=>{if(ps<.015)return;const b=Math.max(0,q-2);st.tr+=w*ps;st.k+=w*ps*.1;add(code(px+sx*b,py+sy*b,4),w*ps,0);w*=1-ps};
  if(!NT&&!mis){const band=sp*(a==0||a==nz-1?.7:(Z[a+1]-Z[a-1])/2);stops(px,py,sx,sy,za,H,3,C0,ds,TK,band,so);if(so[0]>0)cut(1-Math.exp(-so[0]),so[1])}
  if(P&&!NT){ // along the ground: trunks, and crowns that hang to the turf
   let O=0,h=0;for(let q=C0;q<d;q+=ds){const k=idx(px+sx*q,py+sy*q);if(k<0)break;const o=(TH[k]&&TB[k]<.6?MU[k]:0)*ds+(TKR[k]||0)*ds;if(o){O+=o;h=h||q}}if(O>0)cut(1-Math.exp(-O),h||C0)}
  for(let b=0,nb=mis?3:ZQ.length;b<nb;b++){const Cd=mis?C0*(.53+.12*b):C0+ZQ[b]*sd,wb=w/nb,lx=px+sx*Cd,ly=py+sy*Cd,k=idx(lx,ly);let res=k<0?3:R[k],ex=lx,ey=ly;
   if(res<2||res==4){const r=res==4?rl*.1:rl,e=Cd+r;ex=px+sx*e;ey=py+sy*e;const ke=idx(ex,ey);let wet=false;for(let u=P?.2:.5;u<1;u+=P?.2:.5){const km=idx(px+sx*(Cd+r*u),py+sy*(Cd+r*u));if(km>=0&&R[km]==2)wet=true}res=wet?2:ke<0?3:R[ke]}
   if(res==3){st.wa+=wb;add(self,wb,1)}
   else if(res==2){st.wa+=wb;let q=Cd;for(;q>6;q-=3){const kk=idx(px+sx*q,py+sy*q);if(kk>=0&&R[kk]!=2&&R[kk]!=3)break}add(code(px+sx*q,py+sy*q),wb,1)}
   else{const cd=code(ex,ey),q=cd-M.n;if(q>=NS&&q<NS+NP){st.gr+=wb;st.fw+=wb}else{const l=lieAt([ex,ey]);if(l==0)st.fw+=wb;if(l==4||res==1)st.tr+=wb}add(cd,wb,0)}}}}
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
// candidate shots from a spot. each(t, distance, club, final?, flight)
const punchClub=()=>{const B=M.bag.filter(c=>c.i!=0);return B.reduce((m,c)=>Math.abs(c.c-160)<Math.abs(m.c-160)?c:m,B[0])};
function shots(p,lie,tee,fine,each){const pin=M.pin,d=D(p,pin),tp=dir(p,pin),B=M.bag,first=B.find(c=>c.i!=0)||B[0],kp=kf(tp),q=LD[lie],big=tee?B[0]:first,zp=zat(p[0],p[1]),dzp=zat(pin[0],pin[1])-zp,reach=d*kp+adj(big,dzp)<=(big.c+E.roll(big)/2)*q+6;
 if(reach){const L=fine?[-15,-12,-9,-6,-3,0,3,6,9,12,15]:[-10,-5,0,5,10],Dd=fine?[-12,-8,-4,0,4,8]:[-9,0,6];for(const dd of Dd)for(const l of L){const dt=d+dd,t=tp+Math.atan2(l,d),pl=dt*kp;let c=null;for(let i=B.length-1;i>=0;i--){const x=B[i];if((x.i!=0||tee)&&x.c*q+E.roll(x)/2>=pl+adj(x,dzp)-3){c=x;break}}if(c)each(t,dt/Math.cos(Math.atan2(l,d)),c,true,'s')}}
 if(d>(tee?90:130)&&(!M.p3||!tee)){const m=M.m&&D(p,pin)>D(M.m,pin)+45?dir(p,M.m):tp,e=ang(m-tp),lo=Math.min(0,e)-(fine?.26:.22),hi=Math.max(0,e)+(fine?.26:.22),sp=fine?.03:.085,cl=tee?B:B.filter(c=>c.i!=0).slice(0,fine?9:6);
  for(let a=lo;a<=hi+.001;a+=sp){const t=tp+a,k=kf(t);for(const c of cl){const L0=(c.c*q+E.roll(c))/k,L=L0-adj(c,zat(p[0]+Math.sin(t)*L0,p[1]+Math.cos(t)*L0)-zp);if(c.c<95||L>d-(tee?15:28))continue;each(t,L,c,false,'s')}}}
 // out of the trees: a punch along the ground at any length in any direction, and the club's low flight
 if(lie==4){const pc=punchClub();for(let a=-2.4;a<=2.41;a+=fine?.08:.4)for(const L of fine?[25,40,55,70,85,100,120]:[45,95])if(L<d+8)each(tp+a,L,pc,false,'p');
  for(const c of B.filter(c=>c.i!=0&&c.c>=125).slice(0,fine?7:2))for(let a=-.45;a<=.46;a+=fine?.06:.225){const t=tp+a,L=(E.carry(c,'l')+E.roll(c,'l'))*q/kf(t,'l');if(L<d-28)each(t,L,c,false,'l');else if(L>d-4&&Math.abs(a)<.1)each(t,d,c,true,'l')}}}
const okAim=(h,b)=>{const k=idx(b[0],b[1]);if(k<0||R[k]||TH[k])return false;for(let i=0;i<8;i++){const p=go(b,i*Math.PI/4,9),q=go(b,i*Math.PI/4,3),kp=idx(p[0],p[1]),kq=idx(q[0],q[1]);if(kp<0||R[kp]==2||R[kp]==3||kq<0||TH[kq])return false}return E.lane(h,b)<=26};
// a line is worth considering when trees would stop a perfect strike less than a third of the time; from trouble every line is
const open=(p,t,d,c,fin,tr='s')=>{const b=go(p,t,d),rl=E.RL(c,tr,p,b,d),f=FL(c,Math.max(5,d-(fin?rl/2:rl)),tr,rise(p,b));return E.stop(p,t,f,{},Math.max(5,f.Cd-4))<.34};
// A hole's answers stay good until something they rest on changes: its tee, flag, ball, wind, green edge, the trees or the bag
let cache={},ac={},sg={},dirty=true;const sig=h=>{S=E.S();return JSON.stringify([S.tee,S.ball[h],S.pin[h],E.wind(h),S.bag,S.sk,S.sk?0:S.hcp,S.spr,S.firm,S.hand,S.tp?.[h],S.gp?.[h],S.th])};
const fresh=()=>{if(!dirty)return;dirty=false;for(let h=1;h<19;h++){const k=sig(h);if(sg[h]!==k){sg[h]=k;delete cache[h];for(const t of['safe','smart','go'])delete ac[h+t]}}};
E.solve=h=>{S=E.S();fresh();fillShort();const key=h;greenMask(h);if(cache[key]){M=cache[key];wd=M.wd;return M}room(NO);wd=E.wind(h);
 const H=HO[h],pin=E.pin(h),s0=E.start(h),tee=!S.ball[h],pts=[E.tee(h),s0,pin,H.g,...(H.m?[H.m]:[])],x0=Math.min(...pts.map(p=>p[0]))-52,y0=Math.min(...pts.map(p=>p[1]))-52,nx=Math.ceil((Math.max(...pts.map(p=>p[0]))+52-x0)/CS),ny=Math.ceil((Math.max(...pts.map(p=>p[1]))+52-y0)/CS),map=new Int16Array(nx*ny).fill(-1),far=Math.max(D(s0,pin),D(E.tee(h),pin))+6,X=[];
 M={h,pin,g:H.g,gr:C.greens[h],m:H.m,p3:H.p==3,par:H.p,x0,y0,nx,ny,map,n:0,bag:E.bag(),wd};
 const all=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+(i+.5)*CS,y=y0+(j+.5)*CS,k=idx(x,y);if(k<0||R[k]==2||R[k]==3||R[k]==1)continue;const d=D([x,y],pin);if(d<30||d>far||E.lane(h,[x,y])>46)continue;all.push([d,x,y,j*nx+i,lieK(k)])}
 all.sort((a,b)=>a[0]-b[0]);all.forEach((c,i)=>{map[c[3]]=i;X.push(c)});const n=M.n=X.length,V=M.V=new Float32Array(n+XT);V.set(XV,n);X.forEach((c,i)=>V[i]=EX(c[0])+[0,.12,.1,.25,.4][c[4]]);
 // outcomes of every candidate shot from every square
 no=0;const A0=new Int32Array(n+1),aS=[],aK=[],aM=[];X.forEach((c,i)=>{A0[i]=aS.length;const p=[c[1],c[2]];shots(p,c[4],false,false,(t,d,cl,fin,tr)=>{if(no>NO-60)return;aS.push(no);swing(p[0],p[1],i,c[4],t,d,cl,fin,tr,1.5);aK.push(1+st.k);aM.push([t,d,cl,fin,tr])})});A0[n]=aS.length;aS.push(no);
 const pol=M.pol=new Array(n);for(let sw=0;sw<4;sw++)for(let i=0;i<n;i++){let b=1e9,bi=-1;for(let a=A0[i];a<A0[i+1];a++){let v=aK[a];for(let o=aS[a];o<aS[a+1];o++)v+=OW[o]*V[OC[o]];if(v<b){b=v;bi=a}}if(bi>=0){V[i]=b;if(sw==3)pol[i]=aM[bi]}}
 // odds of being down in k strokes from every square
 const K=Math.min(KM,H.p+2),Wk=M.W=[];for(let k=0;k<=K;k++){const w=new Float32Array(n+XT);w.set(XW[k],n);if(k>1)for(let i=0;i<n;i++){let b=0;for(let a=A0[i];a<A0[i+1];a++){let v=0;for(let o=aS[a];o<aS[a+1];o++){const q=k-1-OP[o];if(q>0)v+=OW[o]*Wk[q][OC[o]]}if(v>b)b=v}w[i]=b}Wk.push(w)}
 M.lie=X.map(c=>c[4]);M.X=X;
 // what each square would be worth with no trees in the way: the middling open lie at the same distance
 {const BN={};X.forEach((c,i)=>{if(c[4]!=4)(BN[Math.round(c[0]/12)]??=[]).push(V[i])});for(const k in BN){BN[k].sort((a,b)=>a-b)}const md=d=>{for(let e=0;e<4;e++)for(const g of[-e,e]){const q=BN[Math.round(d/12)+g];if(q)return q[Math.floor(q.length*.35)]}return EX(d)};const V0=M.V0=V.slice();X.forEach((c,i)=>{V0[i]=Math.min(V[i],md(c[0]))});for(let d=0;d<33;d++)V0[n+4*33+d]=V[n+33+d]}
 return cache[key]=M};
// expected shots to hole out through one shot, struck from an exact spot. nt: the same shot with the trees gone
const val=(p,lie,t,d,c,fin,tr,fine,nt)=>{const self=M.n+NS+NP,V=nt?M.V0:M.V;FINE=!!fine;NT=!!nt;no=0;swing(p[0],p[1],self,lie,t,d,c,fin,tr);FINE=NT=false;let v=1+st.k,q=0;for(let o=0;o<no;o++){if(OC[o]==self&&OP[o]){q+=OW[o];continue}v+=OW[o]*V[OC[o]]}return q>.6?99:v/(1-q)};
// one shot in full: shots to hole out, and what the trees take out of it
E.shotVal=(h,p,lie,t,d,c,fin,tr='s')=>{E.solve(h);const v=val(p,lie,t,d,c,fin,tr,true),z={...st},o=val(p,lie,t,d,c,fin,tr,true,true);return{v,trees:Math.max(0,v-o),tr:z.tr,wa:z.wa,fw:z.fw,gr:z.gr}};
E.legVal=(h,l,i)=>{const lie=i||S.ball[h]?lieAt(l.a):5,b=l.aim||l.b;return E.shotVal(h,l.a,lie,dir(l.a,b),D(l.a,b),l.c,l.fin,l.tr||'s')};
// every sensible shot from one exact spot, scored
function rate(h,p,lie,tee,K){E.solve(h);const out=[],V=M.V,self=M.n+NS+NP;shots(p,lie,tee,true,(t,d,c,fin,tr)=>{const b=go(p,t,d);if(tr=='p'){if(lieAt(b)==4||R[idx(b[0],b[1])])return}else if(!fin&&!okAim(h,b))return;if(lie!=4&&(fin?D(p,M.pin)>45:true)&&!open(p,t,d,c,fin))return;
  no=0;swing(p[0],p[1],self,lie,t,d,c,fin,tr);let v=1+st.k,q=0,lo=0,hi=0;for(let o=0;o<no;o++){if(OC[o]==self&&OP[o]){q+=OW[o];continue}v+=OW[o]*V[OC[o]];const a=K-2-OP[o],z=K-OP[o];if(a>0)lo+=OW[o]*M.W[Math.min(a,M.W.length-1)][OC[o]];if(z>0)hi+=OW[o]*M.W[Math.min(z,M.W.length-1)][OC[o]]}
  out.push({c,t,d,b,fin,tr2:tr,v:v/(1-q),bird:lo,ok:hi,fw:st.fw,tr:st.tr,wa:st.wa,gr:st.gr,left:D(b,M.pin)})});return out}
E.rate=rate;E.auto0=E.auto;E.LM=LM;
const GOAL={smart:o=>o.v,safe:o=>o.v*.12-o.ok,go:o=>o.v*.04-o.bird};
const pickBest=(L,st)=>{const g=GOAL[st]||GOAL.smart;return L.reduce((m,o)=>!m||g(o)<g(m)?o:m,null)};
const auto0=E.auto;const clear0=E.clear;E.clear=()=>{dirty=true;bc={};hc=new Map();clear0()};
// follow the best shot from each landing spot until the green is in reach
const chain=(h,b,K,st)=>{const T=[],O=[];let aim=null,fc=null;for(let i=0;b&&i<4;i++){if(b.fin){aim=b.b;fc=b.c.i;O.push({c:b.c.i,tr:b.tr2});break}T.push(b.b);O.push({c:b.c.i,tr:b.tr2});if(b.left<=32)break;const l=lieAt(b.b);b=pickBest(rate(h,b.b,l==4?0:l,false,Math.max(1,K-1-i)),st)}return{t:T,fc,o:O.map(o=>o.tr&&o.tr!='s'?o:{}),aim,auto:true}};
const seeded=(h,f)=>{const keep=Math.random;let z=7919*h;Math.random=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};try{return f()}finally{Math.random=keep}};
E.sync=0;E.auto=(h,st)=>{S=E.S();fresh();st??=S.st;const key=h+st;if(ac[key])return ac[key];E.sync++;const tee=!S.ball[h],p=E.start(h);if(D(p,E.pin(h))<=32)return ac[key]={t:[],fc:null,o:[],auto:true};
 let K=HO[h].p;if(!tee)K=Math.max(2,Math.min(6,Math.round(E.worth(h,p))));const g=GOAL[st]||GOAL.smart,by=new Map();for(const o of rate(h,p,tee?5:lieAt(p),tee,K)){const k=o.c.i+(o.fin?'f':'')+(o.tr2||''),m=by.get(k);if(!m||g(o)<g(m))by.set(k,o)}
 const L=[...by.values()].sort((a,b)=>g(a)-g(b)).slice(0,7);if(!L.length)return ac[key]=auto0(h,st);
 // the leading clubs, and the older plan, then play the hole 900 times each with the same luck
 const cand=L.map(b=>({b,P:chain(h,b,K,st)}));const P0=auto0(h,st,true);if(P0.t.length)cand.push({P:{...P0,aim:null,auto:true}});
 // the two longest clubs straight down the middle always get a turn as well
 if(tee&&HO[h].p>3)for(const c of E.bag().slice(0,2)){const t0=dir(p,HO[h].m||E.pin(h));for(const a of [0,.02,-.02,.04,-.04,.06,-.06,.09,-.09]){const t=t0+a,L0=(c.c+E.roll(c))/kf(t),b=go(p,t,Math.min(L0-adj(c,rise(p,go(p,t,L0))),D(p,E.pin(h))-28));if(okAim(h,b)&&open(p,t,D(p,b),c,false)){cand.push({P:chain(h,{b,left:D(b,E.pin(h)),c,fin:false},K,st)});cand[cand.length-1].P.o=[{c:c.i}];break}}}
 for(const c of cand){const G=E.legs(h,c.P);let v=0,bi=0,bl=0;seeded(h+50,()=>{for(let i=0;i<900;i++){const k=E.playOnce(h,G);v+=k;if(k<K)bi++;if(k>K+1)bl++}});c.v=v/900;c.x=E.legVal(h,G[0],0).v;c.bi=bi/900;c.bl=bl/900;c.l=G[0];
  c.q=(st=='safe'?.12*c.v+c.bl:st=='go'?.04*c.v-c.bi:(c.v+c.x)/2)+(st=='smart'?.2:.05)*G.filter(l=>l.bk>.5).length}
 cand.sort((a,b)=>a.q-b.q);
 // the closest three play on, so a lucky run doesn't decide it
 for(const c of cand.slice(0,3)){const G=E.legs(h,c.P);let v=0,bi=0,bl=0;seeded(h+950,()=>{for(let i=0;i<1600;i++){const k=E.playOnce(h,G);v+=k;if(k<K)bi++;if(k>K+1)bl++}});const m=(a,b)=>(a*900+b)/2500,q0=c.q-(st=='safe'?.12*c.v+c.bl:st=='go'?.04*c.v-c.bi:(c.v+c.x)/2);c.v=m(c.v,v);c.bi=m(c.bi,bi);c.bl=m(c.bl,bl);c.q=q0+(st=='safe'?.12*c.v+c.bl:st=='go'?.04*c.v-c.bi:(c.v+c.x)/2)}
 cand.sort((a,b)=>a.q-b.q);const best=cand[0];best.P.ex={v:best.v,bird:best.bi,blow:best.bl};best.P.cand=cand;
 return ac[key]=best.P};
// shots still to come from a spot, for rating a shot by what it gained
E.worth=(h,p,lie)=>{E.solve(h);return M.V[code(p[0],p[1],lie)]};
E.has=(h,st)=>{fresh();return!!ac[h+(st??E.S().st)]};
// ---- where the work is done ----
// On a second thread when the browser allows one (worker.js fills the same caches), or here, one hole at a time between touches
let BG=null,wt2=0,also=[],wait=[],asks=new Map(),aid=0;E.busy=0;E.bg=()=>!!BG;
E.pack=(h,st)=>{const P=E.auto(h,st),M1=E.solve(h);return{h,st,k:sg[h],P,M:M1}};
E.ways=h=>{const B=E.S().ball[h],L=B?(lieAt(B)>=1&&D(B,E.pin(h))>32.4?[{p:B,lie:lieAt(B),own:1}]:[]):E.misses(h).slice(0,3);return L.map(m=>({...m,T:E.trouble(h,m.p,m.lie).slice(0,5)})).filter(m=>m.T.length)};
const set=h=>E.has(h)&&E.has(h,'smart'),list=()=>{const S=E.S(),q=[],put=(h,t)=>{if(!E.has(h,t)&&!q.some(x=>x[0]==h&&x[1]==t))q.push([h,t])};put(S.h,S.st);put(S.h,'smart');for(const t of also)for(let h=1;h<19;h++)put(h,t);for(let i=1;i<18;i++)put((S.h-1+i)%18+1,S.st);return q};
const tell=()=>{wait=wait.filter(w=>!w())};
const send=()=>{if(!BG)return;const q=list();BG.postMessage({S:JSON.stringify(E.S()),q})};
const drop=()=>{if(!BG)return;try{BG.terminate()}catch(e){}BG=null;for(const f of asks.values())f(null);asks.clear();tell();E.warm()};
E.warm=()=>{clearTimeout(wt2);if(BG){wt2=setTimeout(send,0);return}let i=0;const f=()=>{if(i>17)return;if(Date.now()-E.busy<900){wt2=setTimeout(f,500);return}const h=(E.S().h-1+i++)%18+1;const had=E.has(h);if(!had)E.auto(h);wt2=setTimeout(f,had?5:140)};wt2=setTimeout(f,900)};
// the hole on show is ready to draw. Straight away without a second thread: then it is worked out on the spot, as it always was
E.ready4=()=>!BG||set(E.S().h);
E.need=()=>new Promise(ok=>{const w=()=>{if(!E.ready4())return false;ok();return true};if(!w()){wait.push(w);clearTimeout(wt2);send()}});
E.waysBg=h=>new Promise(ok=>{const id=++aid;for(const[k,f]of asks){f(null);asks.delete(k)}asks.set(id,ok);BG.postMessage({tr:id,h,S:JSON.stringify(E.S())})});
E.planAll=(sts,tick,done)=>{const Q=()=>{const q=[];for(const t of sts)for(let h=1;h<19;h++)if(!E.has(h,t))q.push([h,t]);return q};let q=Q();const n=q.length;if(!n)return void setTimeout(done,0);
 const here=()=>{const f=()=>{if(!q.length)return done();tick(n-q.length+1,n);E.auto(...q.shift());setTimeout(f,0)};setTimeout(f,20)};if(!BG)return here();
 also=sts;tick(1,n);wait.push(()=>{q=Q();if(!BG){here();return true}if(q.length){tick(Math.min(n,n-q.length+1),n);return false}also=[];done();return true});send()};
if(window.BG&&window.document){BG=window.BG;let seen=false;BG.onerror=e=>{e.preventDefault?.();drop()};setTimeout(()=>{if(!seen)drop()},20000);
 BG.onmessage=e=>{const m=e.data;seen=true;if(m.tr){const f=asks.get(m.tr);asks.delete(m.tr);f?.(m.L);return}if(m.bad){drop();return}if(!m.P)return;fresh();if(m.k===sg[m.h]){cache[m.h]??=m.M;ac[m.h+m.st]??=m.P;tell()}}}
E.planFrom=(h,o)=>({t:o.P.t.map(p=>p.slice()),fc:null,o:[{c:o.c.i}]});
// what one planned swing does: share finding fairway, trees, trouble and green
E.odds=(h,l,i)=>{E.solve(h);no=0;const b=l.aim||l.b;swing(l.a[0],l.a[1],0,i||S.ball[h]?lieAt(l.a):5,dir(l.a,b),D(l.a,b),l.c,l.fin,l.tr||'s');return{...st}};
const legs0=E.legs;E.legs=(h,P=E.plan(h))=>{const L=legs0(h,P);L.forEach((l,i)=>{const Z=E.odds(h,l,i);l.r={...l.r,tr:Z.tr,wa:Z.wa,ob:0,gr:Z.gr,fw:Z.fw,bad:Z.tr+Z.wa}});return L};
// what a planned shot is worth against the best shot from the same spot, in strokes
let bc={};const best1=(h,p,lie,tee)=>{const k=h+':'+p.map(v=>v.toFixed(1))+lie;if(bc.h!=h)bc={h};return bc[k]??=(rate(h,p,lie,tee,HO[h].p).reduce((m,o)=>Math.min(m,o.v),99))};
E.cost=(h,l,i)=>{E.solve(h);const tee=!i&&!S.ball[h],lie=tee?5:lieAt(l.a),b=l.aim||l.b,self=M.n+NS+NP;const top=best1(h,l.a,lie,tee);E.solve(h);no=0;swing(l.a[0],l.a[1],self,lie,dir(l.a,b),D(l.a,b),l.c,l.fin,l.tr||'s');let v=1+st.k,q=0;for(let o=0;o<no;o++){if(OC[o]==self&&OP[o]){q+=OW[o];continue}v+=OW[o]*M.V[OC[o]]}return top>90||q>.6?0:v/(1-q)-top};
E.fwWide=(h,p)=>{const F=C.fw[h];if(!F)return 0;let b=0,m=1e9;F.L.forEach((q,i)=>{const r=F.R[i],d=D(p,[(q[0]+r[0])/2,(q[1]+r[1])/2]);if(d<m){m=d;b=D(q,r)}});return m<26?b:0};
E.next=(h,p,lie)=>{if(lie>=3||E.near(p,E.pin(h),40)){const o=E.trouble(h,p,lie)[0];if(o)return o}return pickBest(rate(h,p,lie,false,3),'smart')};
E.worth=(h,p)=>{E.solve(h);return M.V[code(p[0],p[1])]};
// ---- shots from trouble: every way out, priced to the last putt ----
const KIND={green:'Go for the green',adv:'Full shot on',low:'Low under the limbs',high:'Over the top',punch:'Punch it on',safe:'Chip out to safety'};
E.trouble=(h,p,lie=lieAt(p))=>{E.solve(h);const pin=M.pin,d=D(p,pin),out={},put1=(k,o)=>{(out[k]??=[]).push(o)};if(d<=32.4)return[];
 const sh=(t,L,c,fin,tr)=>{const v=val(p,lie,t,L,c,fin,tr),z=st;if(v>20)return;const o={t,d:L,c,fin,tr,v,clear:1-z.tr-z.wa,fw:z.fw};put1(tr=='p'?'punch':fin?'green':tr=='l'?'low':tr=='h'?'high':'adv',o);if(tr=='p'&&L<=100)put1('safe',o)};
 shots(p,lie,false,true,sh);
 if(lie!=4){const pc=punchClub();for(let a=-2.4;a<=2.41;a+=.12)for(const L of[25,40,55,70,85])sh(dir(p,pin)+a,L,pc,false,'p')}
 {const tp=dir(p,pin);for(const c of M.bag.filter(c=>c.i!=0&&c.c<=165))for(let a=-.4;a<=.41;a+=.08){const t=tp+a,L=(E.carry(c,'h')+E.roll(c,'h'))*LD[lie]/kf(t,'h');if(L<d-20)sh(t,L,c,false,'h');else if(Math.abs(a)<.1&&L<d+25)sh(t,d,c,true,'h')}}
 const R1=[];for(const k in out){const g=k=='safe'?o=>o.v-1.6*o.clear-.5*o.fw:o=>o.v;const L=out[k].sort((a,b)=>g(a)-g(b)).slice(0,k=='safe'?3:4).map(o=>{const z=E.shotVal(h,p,lie,o.t,o.d,o.c,o.fin,o.tr);return{...o,...z,fl:o.tr,k,name:KIND[k],b:go(p,o.t,o.d),clear:1-z.tr-z.wa}});if(k=='safe')L.sort((a,b)=>g(a)-g(b));else L.sort((a,b)=>a.v-b.v);if(L[0]&&L[0].v<20)R1.push(L[0])}
 const safe=R1.find(o=>o.k=='safe');let Q=R1.sort((a,b)=>a.v-b.v);
 // the same shot can win two headings: keep it once
 Q=Q.filter((o,i)=>!Q.slice(0,i).some(q=>q.fl==o.fl&&q.fin==o.fin&&D(q.b,o.b)<9));if(safe&&!Q.includes(safe)){const w=Q.find(q=>q.fl==safe.fl&&D(q.b,safe.b)<9);if(w)w.isSafe=true}
 for(const o of Q){if(o.k=='safe'&&o.d>60)o.name='Safe punch';o.sg=safe?safe.v-o.v:0;o.left=o.fin?0:D(o.b,pin);o.to=lieAt(o.b)}return Q};
// where this plan's misses really end up: trees, sand and water, gathered into spots
E.misses=h=>{const G=E.legs(h),X=[];seeded(h+77,()=>{G.slice(0,2).forEach((l,i)=>{const lie=i||S.ball[h]?lieAt(l.a):5,b=l.aim||l.b;for(let k=0;k<700;k++){const s=E.swing(h,l.a,b,l.c,l.fin,l.o,LM[lie]),q=s.res=='water'?s.dry:s.p;if(s.res=='out')continue;const e=[q[0],q[1]],y=lieAt(e);if(D(e,E.pin(h))<33)continue;if(y==4||y==3||s.res=='water'||s.res=='tree')X.push({p:e,leg:i,lie:s.res=='tree'?4:y,wet:s.res=='water'})}})});
 const C1=[];for(let r=0;r<4;r++){let b=null;for(const q of X)if(!q.u){let n=0;for(const z of X)if(!z.u&&z.leg==q.leg&&D(z.p,q.p)<13)n++;if(!b||n>b.n)b={q,n}}if(!b||b.n<700*.025)break;const M1=X.filter(z=>!z.u&&z.leg==b.q.leg&&D(z.p,b.q.p)<13);M1.forEach(z=>z.u=1);const cx=M1.reduce((a,z)=>a+z.p[0],0)/M1.length,cy=M1.reduce((a,z)=>a+z.p[1],0)/M1.length,m=M1.reduce((a,z)=>D(z.p,[cx,cy])<D(a.p,[cx,cy])?z:a);
  const l=G[m.leg],t=dir(l.a,l.b),al=(m.p[0]-l.a[0])*Math.sin(t)+(m.p[1]-l.a[1])*Math.cos(t),la=(m.p[0]-l.a[0])*Math.cos(t)-(m.p[1]-l.a[1])*Math.sin(t);C1.push({p:m.p,leg:m.leg,lie:m.lie,wet:m.wet,share:b.n/700,al,la})}return C1};
// clubs side by side, each on its own best line, scored by the same simulated play that picks the plan
E.clubs=h=>{const by=new Map();for(const c of E.auto(h,'smart').cand||[]){const l=c.l,m=by.get(l.c.i),o={c:l.c,v:c.v,q:c.q,x:(c.v+c.x)/2,fw:l.r.fw,tr:l.r.tr,wa:l.r.wa,fin:l.fin,left:l.fin?0:D(l.b,E.pin(h)),P:c.P,l};if(!m||o.q<m.q)by.set(l.c.i,o)}const O=[...by.values()].sort((a,b)=>a.q-b.q);if(O.length){const b=O[0],v0=b.v;for(const o of O)o.v=v0+o.x-b.x}for(const o of O.slice(0,7)){const z=E.legVal(h,o.l,0);o.trees=z.trees;o.tr=z.tr;o.wa=z.wa;o.fw=z.fw}return O};
// how much worse each square is than the best square at the same distance
// the ground round one landing spot, scored from where the shot was struck. gain: strokes gained, where nought is what the best shot from
// there averages. Otherwise strokes lost against the best place the same distance from the flag. Water and out of bounds carry their penalty.
E.base=(h,l,i)=>{const lie=!i&&!S.ball[h]?5:lieAt(l.a),v=best1(h,l.a,lie,lie==5);E.solve(h);return v>90?null:v-1};
const here=(h,x,y,a,b0)=>{const k=idx(x,y);if(k<0)return null;if(R[k]==3)return b0==null?null:b0+2;if(R[k]==2){const d=D(a,[x,y]);for(let q=3;q<d;q+=3){const u=1-q/d,p=[a[0]+(x-a[0])*u,a[1]+(y-a[1])*u],kk=idx(...p);if(kk>=0&&R[kk]!=2&&R[kk]!=3)return 1+M.V[code(...p)]}return b0==null?null:b0+2}const c=code(x,y);return c>=M.n+NS+NP?null:M.V[c]};
E.gain=(h,l,i,p)=>{const b=E.base(h,l,i),v=b==null?null:here(h,p[0],p[1],l.a,b);return v==null?null:b-v};
E.local=(h,l,i,gain,c,rad)=>{const b=E.base(h,l,i),O=[],s=4,B=new Float32Array(200).fill(99);if(b==null)return O;for(let y=Math.ceil((c[1]-rad)/s)*s;y<=c[1]+rad;y+=s)for(let x=Math.ceil((c[0]-rad)/s)*s;x<=c[0]+rad;x+=s){if(D(c,[x,y])>rad)continue;const v=here(h,x,y,l.a,b);if(v==null)continue;if(gain)O.push([x,y,b-v]);else{const dp=D([x,y],M.pin),q=Math.min(199,Math.floor(dp/4));if(dp<20){O.push([x,y,Math.max(0,v-XV[NS+Math.round(dp*2)]),-1]);continue}if(v<B[q])B[q]=v;O.push([x,y,v,q])}}
 if(!gain)for(const o of O)if(o[3]>=0)o[2]-=Math.min(B[o[3]],B[o[3]-1]??99,B[o[3]+1]??99);return O};
E.heat=h=>{const m=E.solve(h),B=new Float32Array(120).fill(99);m.X.forEach((c,i)=>{const b=Math.floor(c[0]/6);if(m.V[i]<B[b])B[b]=m.V[i]});return m.X.map((c,i)=>{const b=Math.floor(c[0]/6);return[c[1],c[2],m.V[i]-Math.min(B[b],B[b-1]??99,B[b+1]??99)]})};
// ---- simulated play: the plan while the ball is on it, the best shot from wherever it ends up otherwise ----
const N=E.N,roll2=d=>{const n=E.putts(d),t=E.tl;if(t){t.pu+=n;t.h++;if(n>2)t.p3++}return n};
E.playOnce=(h,L,rec)=>{const m=E.solve(h),pin=m.pin;let pos=E.start(h),n=0,lie=S.ball[h]?lieAt(pos):5,i=0;
 while(n<11){const d=D(pos,pin);if(E.onG(h,pos)){if(E.tl&&n<=m.par-2)E.tl.gir++;return n+roll2(d)}if(d<=32.4){const g=E.game();n++;let k=0;if(Math.random()<g.ck*(lie==3?2:1)){n++;k=1}const u=roll2(Math.abs(N())*(QL[lie%5]*d+.95)*g.ch+.3);if(E.tl){E.tl.sg++;E.tl.ud+=u==1&&!k}return n+u}
  const l=L[i];let b,c,fin,o={};if(l&&(i==0||D(pos,l.a)<15&&lie!=4)){b=l.aim||l.b;c=l.c;fin=l.fin;o=l.o;i++}
  else{i=99;M=m;const k=code(pos[0],pos[1]),a=k<m.n&&m.pol[k];if(!a){fin=E.reach(h,pos,pin);c=fin?E.pick(h,pos,pin,false):m.bag.find(x=>x.i!=0);b=fin?pin:go(pos,dir(pos,pin),Math.min(.93*(c.c+c.r),d-60))}
   else{const cc=m.X[k];b=go([cc[1],cc[2]],a[0],a[1]);c=a[2];fin=a[3];o=a[4]=='s'?{}:{tr:a[4]}}}
  n++;const s=E.swing(h,pos,b,c,fin,o,LM[lie]);if(rec&&n<=2)rec.push([s.p[0],s.p[1],s.res,n]);
  if(s.res=='out'){n++;i=i==99?99:i-1;continue}if(s.res=='water'){n++;pos=[s.dry[0],s.dry[1]];lie=lieAt(pos);continue}
  pos=[s.p[0],s.p[1]];lie=s.res=='tree'||s.res=='under'?4:lieAt(pos)}
 return n};
})();
