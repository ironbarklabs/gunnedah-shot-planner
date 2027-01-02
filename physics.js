// Ball physics. Every way force reaches the ball has one function here, so each can be tested on its own:
// gravity, buoyancy, drag, lift from spin (Magnus), wind that strengthens with height, air density from weather and altitude,
// spin decay in flight, the impact with turf (the turf gives way, the ball rebounds and its spin and the ground trade speed),
// skidding until the ball grips, rolling resistance and the pull of a slope.
// Units: metres, seconds, kilograms, radians. x east, y north, z up.
(function(root){
const P={},G=9.80665,M=.04593,R=.021335,AREA=Math.PI*R*R,VOL=4/3*Math.PI*R**3,RAD=Math.PI/180,MPH=.44704;
// --- 1. the air: density from temperature (C), height above sea level (m) and relative humidity (0 to 1)
P.rho=(t=25,alt=0,rh=.5)=>{const T=t+273.15,p=101325*Math.pow(1-2.25577e-5*alt,5.25588),ps=610.94*Math.exp(17.625*t/(t+243.04)),pv=rh*ps;return(p-pv)/(287.058*T)+pv/(461.495*T)};
// --- 2. wind at height z from the forecast wind, which is measured 10 m up: slower near the ground (log law over grass and scattered trees)
P.windAt=(w10,z,z0=.06)=>z<=z0?0:w10*Math.log(z/z0)/Math.log(10/z0);
// --- 3. drag and 4. lift coefficients. Drag rises with spin ratio (rim speed over air speed) and as the ball slows (the dimples work less well);
// lift rises with spin ratio and levels off. The nine numbers were fitted to TrackMan's PGA Tour table and then tested on its LPGA Tour table
P.K={a0:.1581,a1:.8682,a2:-1,b0:-.034,b1:.7318,b2:.5681,cap:.3633,lowRe:.0076,n:5.9334};
P.cd=(s,re,K=P.K)=>{s=Math.min(s,.46);return Math.min(.5,K.a0+K.a1*s+K.a2*s*s+K.lowRe*Math.pow(1e5/Math.max(re,2e4),K.n))};   
P.cl=(s,K=P.K)=>Math.max(0,Math.min(K.cap,K.b0+K.b1*Math.pow(Math.max(s,1e-4),K.b2)));
// --- 5. spin decay: air friction on the cover takes about 4% a second, faster in denser air
P.spinLoss=(w,rho)=>-.04*w*rho/1.184;
// --- 6. gravity and 7. buoyancy (the air the ball displaces: a tenth of one percent of its weight)
P.gravity=()=>-G;P.buoyancy=rho=>rho*VOL*G/M;
// acceleration from the air on a ball moving at v with spin vector w, in wind u
P.aero=(v,w,u,rho,K)=>{const rx=v[0]-u[0],ry=v[1]-u[1],rz=v[2]-u[2],s=Math.hypot(rx,ry,rz)||1e-6,wm=Math.hypot(w[0],w[1],w[2]),sr=wm*R/s,re=s*2*R/1.5e-5,q=.5*rho*AREA*s/M,cd=P.cd(sr,re,K),cl=wm>1?P.cl(sr,K):0;
 // lift acts along spin x airflow
 let lx=w[1]*rz-w[2]*ry,ly=w[2]*rx-w[0]*rz,lz=w[0]*ry-w[1]*rx;const lm=Math.hypot(lx,ly,lz)||1;return[q*(-cd*rx+cl*s*lx/lm),q*(-cd*ry+cl*s*ly/lm),q*(-cd*rz+cl*s*lz/lm)]};
// spin vector for a ball heading along bearing az: backspin, tilted by `tilt` (positive curves it right)
P.spinVec=(rpm,az,tilt=0)=>{const w=rpm*2*Math.PI/60,c=Math.cos(tilt),s=Math.sin(tilt);return[w*c*Math.cos(az),-w*c*Math.sin(az),-w*s]};
// --- flight: integrate until the ball meets the ground or something in the way. world: {gz(x,y), hit(x,y,zAbove)}
P.fly=(p,v,w,env,world,out,dt=.01)=>{const K=env.K||P.K,rho=env.rho,Z0=[0,0,0],bu=P.buoyancy(rho),wd=env.wdir,W10=env.w10||0,acc=(pp,vv,ww)=>{const U=W10?P.windAt(W10,pp[2]-world.gz(pp[0],pp[1])):0,a=P.aero(vv,ww,U?[U*Math.sin(wd),U*Math.cos(wd),0]:Z0,rho,K);a[2]+=P.gravity()+bu;return a};
 let t=0,apex=p[2],n=0;for(;t<25;t+=dt){
  const a1=acc(p,v,w),p2=[p[0]+v[0]*dt/2,p[1]+v[1]*dt/2,p[2]+v[2]*dt/2],v2=[v[0]+a1[0]*dt/2,v[1]+a1[1]*dt/2,v[2]+a1[2]*dt/2],a2=acc(p2,v2,w),np=[p[0]+v2[0]*dt,p[1]+v2[1]*dt,p[2]+v2[2]*dt],nv=[v[0]+a2[0]*dt,v[1]+a2[1]*dt,v[2]+a2[2]*dt];
  const k=1+P.spinLoss(1,rho)*dt;w=[w[0]*k,w[1]*k,w[2]*k];const g=world.gz(np[0],np[1]);
  if(np[2]<=g){const f=(p[2]-world.gz(p[0],p[1]))/Math.max(1e-6,(p[2]-world.gz(p[0],p[1]))-(np[2]-g));p=[p[0]+(np[0]-p[0])*f,p[1]+(np[1]-p[1])*f,0];p[2]=world.gz(p[0],p[1]);v=nv;out&&out(p,t+dt*f);return{p,v,w,t:t+dt*f,apex,res:'ground'}}
  p=np;v=nv;apex=Math.max(apex,p[2]);if(out&&(++n%4==0))out(p,t);
  if(world.hit){const h=world.hit(p[0],p[1],p[2]-g,v);if(h)return{p,v,w,t,apex,res:h}}}
 return{p,v,w,t,apex,res:'ground'}};
// --- 8. impact with turf (after Penner's model of the run of a golf ball). vt along the ground, vn into it, wb backspin in rad/s
// how much of a sideways spin the surface turns into a kick
P.GRIP={green:.8,fairway:.55,tee:.55,semi:.42,rough:.3,sand:.15,bare:.45,under:.25};
P.SURF={green:{e:1,mu:.4,give:1,rr:.0784},fairway:{e:.8,mu:.4,give:1,rr:.3},semi:{e:.76,mu:.45,give:1.1,rr:.36,k:.9},rough:{e:.68,mu:.5,give:1.2,rr:.5,k:.74},sand:{e:.1,mu:.7,give:2,rr:2.4,k:.34},bare:{e:1.12,mu:.35,give:.6,rr:.15},under:{e:.85,mu:.45,give:.8,rr:.38,k:.78},tee:{e:.8,mu:.4,give:1,rr:.3}};
// k is the share of the rebound the ball keeps after the grass, sand or litter has dragged on it. Mown grass and dirt take nothing beyond Penner's model.
// LUMP: how far a bounce strays on uneven ground, as a share of its speed. Only real shots stray; the planned line never does
P.LUMP={semi:.03,rough:.07,sand:.05,bare:.06,under:.12};
// what each lie takes off a struck ball: [speed kept, spin kept] for a low shot (9 degrees) and a high one (30). Light rough, rough and sand speed follow GSPro's
// own penalties as read from its log. Bare dirt and the bark and leaves under the gums are estimates
P.LIE={semi:[.985,.985,.95,.95],rough:[.91,.97,.66,.81],sand:[.9,.93,.85,1],bare:[.97,.97,.92,.92],under:[.88,.94,.65,.8]};
P.lie=(k,la)=>{const a=P.LIE[k];if(!a)return[1,1];const u=Math.min(1,Math.max(0,(la-9)/21));return[a[0]+(a[1]-a[0])*u,a[2]+(a[3]-a[2])*u]};
// The turf gives way and tilts the surface the ball rebounds from (Penner's fit to Haake's turf tests at 18.6 m/s and 44 degrees). Two limits are mine,
// for landings steeper and harder than those tests: the tilt stops growing past a 50 degree landing, and a deep pitch mark smothers part of the spin.
P.impact=(vt,vn,wb,S,firm=1)=>{const v=Math.hypot(vt,vn),th=Math.min(50,Math.atan2(vn,vt)/RAD),tc=Math.min(30,15.4*(v/18.6)*(th/44.4)*S.give/firm)*RAD,c=Math.cos(tc),s=Math.sin(tc),t1=vt*c-vn*s,n1=vt*s+vn*c;wb=wb/(1+(n1/30)**2);
 const e=Math.min(.9,(n1<=20?.51-.0375*n1+.000903*n1*n1:.12)*S.e*Math.sqrt(firm)),muc=2*(t1+R*wb)/(7*(1+e)*Math.max(n1,1e-6));let t2,w2;
 if(S.mu<muc){t2=t1-S.mu*n1*(1+e);w2=wb-5*S.mu/(2*R)*n1*(1+e)}else{t2=(5*t1-2*R*wb)/7;w2=-t2/R}   // slides right through the impact, or grips and leaves rolling
 const n2=e*n1;const K=S.k||1;return{vt:(t2*c-n2*s)*K,vn:(t2*s+n2*c)*K,wb:w2*(1+K)/2,e,slid:S.mu<muc,tc:tc/RAD}};
// --- 9. skid, 10. rolling resistance, 11. slope. One step along the ground. v is the ball's velocity over the ground,
// s the velocity of its underside relative to its centre (backspin points s forward; a rolling ball has s = -v)
P.rollStep=(v,s,slope,S,dt)=>{const ux=v[0]+s[0],uy=v[1]+s[1],u=Math.hypot(ux,uy),sl=Math.hypot(slope[0],slope[1]);
 if(u>.08){const a=Math.min(S.mu*G*dt,u/3.5)/u;return{v:[v[0]-ux*a-G*slope[0]*dt,v[1]-uy*a-G*slope[1]*dt],s:[s[0]-2.5*ux*a,s[1]-2.5*uy*a],skid:true}}   // the underside is sliding over the grass
 const sp=Math.hypot(v[0],v[1]),k=5/7*G,d=sp>1e-6?[v[0]/sp,v[1]/sp]:[0,0],nv=[v[0]+(-k*slope[0]-k*S.rr*d[0])*dt,v[1]+(-k*slope[1]-k*S.rr*d[1])*dt];
 if(sl<S.rr&&(sp<.1||nv[0]*v[0]+nv[1]*v[1]<=0))return{v:[0,0],s:[0,0],stop:true};return{v:nv,s:[-nv[0],-nv[1]],skid:false}};
// --- the whole shot: flight, every bounce, then the run. world adds surf(x,y) -> name, firm, and optional stop(x,y) -> 'water'|'out'
P.shot=(from,az,L,env,world,opt={})=>{const z0=world.gz(from[0],from[1]),la=L.la*RAD,v0=L.v;let p=[from[0],from[1],z0+.02],v=[v0*Math.cos(la)*Math.sin(az),v0*Math.cos(la)*Math.cos(az),v0*Math.sin(la)],w=P.spinVec(L.spin,az,L.tilt||0);
 let clock=0;const PTS=[[from[0],from[1],0,0]],push=(q,t)=>PTS.push([q[0],q[1],Math.max(0,q[2]-world.gz(q[0],q[1])),clock+(t||0)]),firm=world.firm||1;let res='ok',spinLand=0,carry=null,land=null,apex=0,tf=0,landAng=0,landV=0,nb=0,dry=[from[0],from[1]],T=0,first=null,skips=0;const BN=[];
 for(let b=0;b<12;b++){const f=P.fly(p,v,w,env,world,push);clock+=f.t;apex=Math.max(apex,f.apex-z0);p=f.p;v=f.v;w=f.w;
  if(f.res!='ground'){ // caught by a tree or a wall: most of the pace goes, the ball drops
   res=f.res.k;T=f.res.T||0;if(res=='tree'&&opt.luck&&Math.random()<opt.luck){res='ok';world=Object.assign({},world,{hit:null});continue}const k=res=='tree'?.12:.25;v=[v[0]*k*(res=='tree'?1:-1),v[1]*k*(res=='tree'?1:-1),Math.min(0,v[2])*.3];w=[0,0,0];world=Object.assign({},world,{hit:null});if(carry==null){carry=Math.hypot(p[0]-from[0],p[1]-from[1]);land=[p[0],p[1]]}continue}
  if(carry==null){carry=Math.hypot(p[0]-from[0],p[1]-from[1]);land=[p[0],p[1]];tf=f.t;landV=Math.hypot(v[0],v[1],v[2]);spinLand=Math.hypot(w[0],w[1],w[2])*30/Math.PI;landAng=Math.atan2(-v[2],Math.hypot(v[0],v[1]))/RAD}
  const st=world.stop&&world.stop(p[0],p[1]);if(st=='water'){ // a low, fast ball skips: a sphere skips only below about 18 degrees over the root of its density against water, 17 for a golf ball
   const sp=Math.hypot(v[0],v[1],v[2]),an=Math.atan2(-v[2],Math.hypot(v[0],v[1]))/RAD;if(an<17&&sp>13&&skips<6){skips++;BN.push({t:clock,surf:'water',v0:sp,v1:sp*.7,s0:0,s1:0,skip:true});v=[v[0]*.7,v[1]*.7,-v[2]*.55];w=w.map(q=>q*.55);p=[p[0],p[1],p[2]+.01];continue}
   BN.push({t:clock,surf:'water',v0:sp,v1:0,s0:0,s1:0});res='water';break}if(!st)dry=[p[0],p[1]];
  // split the velocity along and into the slope
  const e=.6,SL=world.slope||((x,y)=>[(world.gz(x+e,y)-world.gz(x-e,y))/(2*e),(world.gz(x,y+e)-world.gz(x,y-e))/(2*e)]),[gx,gy]=SL(p[0],p[1]),nl=Math.hypot(gx,gy,1),n=[-gx/nl,-gy/nl,1/nl],vn=-(v[0]*n[0]+v[1]*n[1]+v[2]*n[2]),tv=[v[0]+vn*n[0],v[1]+vn*n[1],v[2]+vn*n[2]],vt=Math.hypot(tv[0],tv[1],tv[2])||1e-6,td=[tv[0]/vt,tv[1]/vt,tv[2]/vt];
  // backspin is the part of the spin that fights the forward motion: spin about the axis across the direction of travel
  const ax=[td[1]*n[2]-td[2]*n[1],td[2]*n[0]-td[0]*n[2],td[0]*n[1]-td[1]*n[0]],wb=w[0]*ax[0]+w[1]*ax[1]+w[2]*ax[2],S=P.SURF[world.surf(p[0],p[1])]||P.SURF.fairway,I=P.impact(vt,Math.max(0,vn),wb,S,firm);
  // A draw or fade is still turning when it lands. The spin axis was set square to the launch line, so on the ground part of that spin is about the line of travel:
  // the ball grips and kicks the way it was curving, hardest on a soft green with a lofted club, hardly at all with a driver
  const wsd=-w[2]*Math.sin(la),sfn=world.surf(p[0],p[1]),gr=P.GRIP[sfn]??.5,sIn=Math.hypot(v[0],v[1],v[2]),wIn=Math.hypot(w[0],w[1],w[2])*30/Math.PI;let kick=opt.nokick?0:gr*(2/7)*R*wsd*Math.min(1,Math.max(0,vn)/6+.35);w[2]*=1-gr*.6;
  {const J=world.jit&&P.LUMP[sfn]||0;if(J){kick+=(Math.random()+Math.random()-1)*J*Math.abs(I.vt)*1.6;I.vn*=1+(Math.random()-.5)*J*3}}
  BN.push({t:clock,surf:sfn,v0:sIn,v1:Math.hypot(I.vt,I.vn),s0:wIn,s1:I.wb*30/Math.PI,run:I.vn<.75||b==11});
  if(!first)first={e:I.e,slid:I.slid,give:I.tc,surf:world.surf(p[0],p[1]),kick};nb++;
  if(I.vn<.75||b==11){ // too little left to leave the ground: run it out
   const th=Math.hypot(td[0],td[1])||1,hd=[td[0]/th,td[1]/th];let hv=[hd[0]*I.vt+ax[0]*kick,hd[1]*I.vt+ax[1]*kick],sv=[hd[0]*R*I.wb,hd[1]*R*I.wb],q=[p[0],p[1]],n2=0;let tr=0;for(let t=0;t<40;t+=.02){tr=t;const[gx2,gy2]=SL(q[0],q[1]),S2=P.SURF[world.surf(q[0],q[1])]||P.SURF.fairway,r=P.rollStep(hv,sv,[gx2,gy2],S2,.02);hv=r.v;sv=r.s;q=[q[0]+hv[0]*.02,q[1]+hv[1]*.02];
     if(++n2%5==0)PTS.push([q[0],q[1],0,clock+t]);const s2=world.stop&&world.stop(q[0],q[1]);if(s2=='water'){res='water';break}if(!s2)dry=[q[0],q[1]];if(r.stop)break}
   clock+=tr+.02;p=[q[0],q[1],world.gz(q[0],q[1])];break}
  v=[td[0]*I.vt+n[0]*I.vn+ax[0]*kick,td[1]*I.vt+n[1]*I.vn+ax[1]*kick,td[2]*I.vt+n[2]*I.vn];const wm=I.wb,wz=w[2];w=[ax[0]*wm,ax[1]*wm,ax[2]*wm+wz];p=[p[0],p[1],p[2]+.005]}
 PTS.push([p[0],p[1],0,clock+.001]);const end=[p[0],p[1]],so=world.stop&&world.stop(end[0],end[1]);if(res=='ok'||res=='tree'||res=='building'){if(so=='out')res='out'}
 return{P:PTS,time:clock,p:end,land:land||end,res,dry,T,spinLand,carry:carry??0,total:Math.hypot(end[0]-from[0],end[1]-from[1]),apex,tf,landAng,landV,bounces:nb,first,BN,side:(end[0]-from[0])*Math.cos(az)-(end[1]-from[1])*Math.sin(az)}};
// --- launch conditions that give a club its measured carry and peak height at its launch angle, in still air at the course
P.flat={gz:()=>0,surf:()=>'fairway'};
// the same when the spin was measured: only the ball speed is left to find
P.speedFor=(carry,la,spin,env)=>{let lo=8,hi=95;for(let i=0;i<22;i++){const v=(lo+hi)/2,f=P.fly([0,0,.02],[0,v*Math.cos(la*RAD),v*Math.sin(la*RAD)],P.spinVec(spin,0),{rho:env.rho,K:env.K},P.flat,null,.012);f.p[1]<carry?lo=v:hi=v}const v=(lo+hi)/2,f=P.fly([0,0,.02],[0,v*Math.cos(la*RAD),v*Math.sin(la*RAD)],P.spinVec(spin,0),{rho:env.rho,K:env.K},P.flat,null,.012);return{v,spin,la,carry:f.p[1],apex:f.apex,land:Math.atan2(-f.v[2],Math.hypot(f.v[0],f.v[1]))/RAD}};
P.launchFor=(carry,apex,la,env,top=10500)=>{const sim=(v,sp)=>{const f=P.fly([0,0,.02],[0,v*Math.cos(la*RAD),v*Math.sin(la*RAD)],P.spinVec(sp,0),{rho:env.rho,K:env.K},P.flat,null,.012);return[f.p[1],f.apex,Math.atan2(-f.v[2],Math.hypot(f.v[0],f.v[1]))/RAD]};
 const vFor=sp=>{let a=4,b=98;for(let i=0;i<17;i++){const m=(a+b)/2;if(sim(m,sp)[0]<carry)a=m;else b=m}return(a+b)/2};   // carry always grows with speed
 let a=1200,b=top,v=0;for(let i=0;i<13;i++){const m=(a+b)/2;v=vFor(m);if(sim(v,m)[1]<apex)a=m;else b=m}                 // peak height grows with spin
 const sp=(a+b)/2;v=vFor(sp);const o=sim(v,sp);return{v,spin:sp,la,carry:o[0],apex:o[1],land:o[2]}};
// ---- the course as the physics sees it: real ground heights, slopes, surfaces, trees, roofs, wind and air for the day ----
P.course=(E,stimp=9)=>{P.stimp(stimp);const{TH,TB,R:RA,GW,GH,GZ,idx}=E._,cl=(v,a,b)=>v<a?a:v>b?b:v;let SM=null;
 const bil=(A,x,y)=>{x+=300;y+=560;const i=cl(Math.floor(x),0,GW-2),j=cl(Math.floor(y),0,GH-2),u=cl(x-i,0,1),v=cl(y-j,0,1),k=j*GW+i;return(A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+GW]*(1-u)+A[k+GW+1]*u)*v};
 // slopes come from the lidar ground averaged over 5 m, so a 3 cm ripple in the survey does not read as a ridge on a green
 const smooth=()=>{const a=new Float32Array(GW*GH),b=new Float32Array(GW*GH);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let s=0,n=0;for(let d=-2;d<3;d++){const q=i+d;if(q>=0&&q<GW){s+=GZ[j*GW+q];n++}}a[j*GW+i]=s/n}
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let s=0,n=0;for(let d=-2;d<3;d++){const q=j+d;if(q>=0&&q<GH){s+=a[q*GW+i];n++}}b[j*GW+i]=s/n}return b};
 const gz=(x,y)=>bil(GZ,x,y),slope=(x,y)=>{SM=SM||smooth();return[(bil(SM,x+1,y)-bil(SM,x-1,y))/2,(bil(SM,x,y+1)-bil(SM,x,y-1))/2]},SN=['fairway','rough','bare','sand','rough'];
 // what the ball meets at a spot. Grass that is not fairway is the light cut within 16 m of the line of play and rough beyond it
 const surfAt=(h,x,y)=>{if(E.onG(h,[x,y]))return'green';const l=E.lieAt([x,y]);return l==0?'fairway':l==2?'bare':l==3?'sand':l==4?'under':E.lane(h,[x,y])<=16?'semi':'rough'};
 const world=(h,o={})=>{let O=0,lx=null,ly=0;const O0=-Math.log(Math.random()||1e-9);return{gz,slope,firm:E.firm(),jit:!o.clear,surf:(x,y)=>surfAt(h,x,y),
  stop:(x,y)=>{const k=idx(x,y);return k<0?'out':RA[k]==2?'water':RA[k]==3?'out':null},
  hit:o.clear?null:(x,y,z)=>{const k=idx(x,y);if(k<0)return null;if(o.from&&Math.hypot(x-o.from[0],y-o.from[1])<.7){lx=x;ly=y;return null}if(RA[k]==1&&z<6)return{k:'building'};const ds=lx==null?0:Math.hypot(x-lx,y-ly),tk=lx!=null&&E.trunk(lx,ly,x,y,z);if(TH[k]&&z<TH[k]&&z>TB[k]&&!(o.from&&Math.hypot(x-o.from[0],y-o.from[1])<4))O+=E._.MU[k]*ds;lx=x;ly=y;if(tk||O>O0)return{k:'tree',T:TH[k]||(tk?E.treeH(tk[3]):0)};return null}}};
 const ALT=270,env=h=>{const w=E.wind(h),t=w&&w.temp!=null?w.temp:25;return{rho:P.rho(t,ALT,.45),w10:w?w.kmh/3.6:0,wdir:w?(w.dir+180)*RAD:0,temp:t}},still={rho:P.rho(25,ALT,.45),w10:0,wdir:0};
 // what the club has to do to the ball to give its carry, peak height and launch angle from the bag, in still 25 C air at the course
 const LC={},launch=(c,tr='s')=>{const T=E.TR[tr],k=[c.c,c.ap,c.la,c.sn,tr].join();if(LC[k])return LC[k];const L=c.sn?P.speedFor(c.c*T.c,c.la*T.la,c.sn,still):P.launchFor(c.c*T.c,c.ap*T.a,c.la*T.la,still,8500),t=8*RAD,f=P.fly([0,0,.02],[0,L.v*Math.cos(L.la*RAD),L.v*Math.sin(L.la*RAD)],P.spinVec(L.spin,0,t),still,P.flat,null,.012);L.curve=f.p[0]/f.p[1]/t;return LC[k]=L};
 // a putt: rolls over the real slopes until it stops or drops. L is how far it would roll on a flat green, or o.v0 is the speed off a real putter, which skids before it rolls
 const putt=(h,from,az,L,o={})=>{const W=world(h),S0=P.SURF.green,v0=o.v0||Math.sqrt(2*5/7*G*S0.rr*Math.max(.05,L)),H=o.hole,cap=o.cap||.054;let q=[from[0],from[1]],v=[v0*Math.sin(az),v0*Math.cos(az)],sk=o.v0?.15:1,s=[-v[0]*sk,-v[1]*sk],len=0,best=1e9,bl=0,bq=q,inn=false,tt=0;const PTS=[[q[0],q[1],0,0]];
  for(let i=0;i<9000;i++){const sp=Math.hypot(v[0],v[1]),dt=sp>1.2?.006:.004,r=P.rollStep(v,s,slope(q[0],q[1]),P.SURF[W.surf(q[0],q[1])]||S0,dt);v=r.v;s=r.s;q=[q[0]+v[0]*dt,q[1]+v[1]*dt];len+=sp*dt;tt+=dt;if(i%6==0)PTS.push([q[0],q[1],0,tt]);
   if(H){const d=Math.hypot(q[0]-H[0],q[1]-H[1]);if(d<best){best=d;bl=len;bq=q}if(!o.pass&&d<cap&&sp<1.63*Math.sqrt(Math.max(.05,1-(d/cap)**2))){inn=true;q=[H[0],H[1]];break}}if(r.stop||W.stop(q[0],q[1]))break}
  PTS.push([q[0],q[1],0,tt+.001]);return{P:PTS,p:q,inn,len,best,bl,bq}};
 // the caddie's read: the line and pace that die the ball 35 cm past the hole
 const read=(h,from,H)=>{const d0=Math.atan2(H[0]-from[0],H[1]-from[1]),D=Math.hypot(H[0]-from[0],H[1]-from[1]);let az=d0,L=D+.35,r;for(let i=0;i<7;i++){r=putt(h,from,az,L,{hole:H,pass:true});let e=Math.atan2(r.bq[0]-from[0],r.bq[1]-from[1])-d0;e=Math.atan2(Math.sin(e),Math.cos(e));az-=e*.9;L=cl(L*(r.bl+.35)/Math.max(.2,r.len),.3,60)}return{az,L,brk:(az-d0)/RAD,side:Math.tan(az-d0)*D,up:gz(H[0],H[1])-gz(from[0],from[1])}};
 return{gz,slope,surfAt,world,env,still,launch,putt,read}};
// green speed in Stimpmeter feet sets the rolling resistance of the green
P.stimp=ft=>{P.SURF.green.rr=1.83*1.83/(2*ft*.3048)/(5/7*G);return P.SURF.green.rr};
P.G=G;P.R=R;P.MPH=MPH;root.PHY=P;if(typeof module!='undefined')module.exports=P;
})(typeof window!='undefined'?window:globalThis);
