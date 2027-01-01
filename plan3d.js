// 3D planning view for the Hole tab. Borrows the course from scene.js, draws the plan on the real ground,
// and turns touches into the same planning actions the flat map uses.
{
const $=i=>document.getElementById(i),E=ENG,C=COURSE,HO=C.holes,{D,dir,go,RAD}=E,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),box=$('m3'),MV=$('mv'),FOV=42;
let K=null,T,on=false,want=false,W=0,H=0,c=null,q=null,sc=null,plan=null,stat=null,lines=[],dirty=0,desc=null,vel=null,ease=9,fadeT=null,quiet=0,last=0,ofs=0,busy=false,leaving=null,busyCam=false,fk=null,slow=16,late=0;
// ---------- lines of constant width that follow the ground, with a faint pass where something is in front ----------
const VS=`attribute vec3 b;attribute vec2 e;attribute vec2 s;uniform vec2 res;uniform float w;uniform float pull;varying float vs;varying float ve;
void main(){vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(b,1.);if(p.z>-.6&&q.z>-.6){gl_Position=vec4(0.,0.,2.,1.);return;}
if(p.z>-.6)p=mix(p,q,(-.6-p.z)/(q.z-p.z));if(q.z>-.6)q=mix(q,p,(-.6-q.z)/(p.z-q.z));
float lp=length(p.xyz),lq=length(q.xyz);p.xyz*=1.-min(pull/lp,.12);q.xyz*=1.-min(pull/lq,.12);
vec4 P=projectionMatrix*p,Q=projectionMatrix*q;vec2 a=P.xy/P.w*res,c=Q.xy/Q.w*res,d=c-a;float l=length(d);d=l<1e-4?vec2(1.,0.):d/l;vec4 v=e.y<.5?P:Q;vec2 o=vec2(-d.y,d.x)*e.x*(w*.5+.75)+d*(e.y<.5?-1.:1.)*min(w*.2,1.);v.xy+=o/res*v.w;gl_Position=v;vs=e.y<.5?s.x:s.y;ve=e.x*(w*.5+.75);}`;
const FS=`uniform vec3 col;uniform float op;uniform float w;uniform vec2 dash;varying float vs;varying float ve;void main(){if(dash.y>0.&&mod(vs,dash.x+dash.y)>dash.x)discard;float a=1.-smoothstep(w*.5-.5,w*.5+.75,abs(ve));if(a<.02)discard;gl_FragColor=vec4(col,a*op);
#include <colorspace_fragment>
}`;
const RES={value:null};
function fat(segs,o){const n=segs.length;if(!n)return null;const p=new Float32Array(n*12),b=new Float32Array(n*12),e=new Float32Array(n*8),s=new Float32Array(n*8),ix=new Uint32Array(n*6);segs.forEach(([u,v,l0,l1],i)=>{for(let k=0;k<4;k++){p.set(u,(i*4+k)*3);b.set(v,(i*4+k)*3);e[(i*4+k)*2]=k%2?1:-1;e[(i*4+k)*2+1]=k>1?1:0;s[(i*4+k)*2]=l0;s[(i*4+k)*2+1]=l1}ix.set([i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3],i*6)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('b',new T.BufferAttribute(b,3));g.setAttribute('e',new T.BufferAttribute(e,2));g.setAttribute('s',new T.BufferAttribute(s,2));g.setIndex(new T.BufferAttribute(ix,1));
 const mk=(col,w,op,far,ro)=>{const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{res:RES,w:{value:w},pull:{value:o.pull??1.5},col:{value:new T.Color(col)},op:{value:op},dash:{value:new T.Vector2(...(o.dash||[1,0]))}},transparent:true,depthWrite:false,depthFunc:far?T.GreaterDepth:T.LessEqualDepth,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=ro;return m};
 const G=new T.Group(),z=o.z||4;if(o.under)G.add(mk(o.under,o.w+(o.uw??3),(o.uo??.5),false,z));G.add(mk(o.c,o.w,o.op??1,false,z+.5));if(o.thru)G.add(mk(o.c,o.w,o.thru,true,z+.4));return G}
// break a map line into short pieces so it hugs the ground
const onGround=(P,h=.25,step=3)=>{const o=[];let l=0;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],d=D(a,b),n=Math.max(1,Math.ceil(d/step));for(let k=0;k<n;k++){const f=k/n,g=(k+1)/n,x0=a[0]+(b[0]-a[0])*f,y0=a[1]+(b[1]-a[1])*f,x1=a[0]+(b[0]-a[0])*g,y1=a[1]+(b[1]-a[1])*g;o.push([[x0,E.gz(x0,y0)+h,-y0],[x1,E.gz(x1,y1)+h,-y1],l+d*f,l+d*g])}l+=d}return o};
const inAir=(P,h=.3)=>{const o=[];let l=0;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],d=Math.max(.01,D(a,b));o.push([[a[0],E.gz(a[0],a[1])+a[2]+h,-a[1]],[b[0],E.gz(b[0],b[1])+b[2]+h,-b[1]],l,l+=d])}return o};
const drop=g=>{if(!g)return;K.sc.remove(g);g.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.()})};
const mat=(col,op,ro)=>new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,side:T.DoubleSide});
function add(G,segs,o){const m=fat(segs,o);if(m)G.add(m)}
// lines that only change with the hole or the layer
let sk='';function fixed(){K.clean(!!desc.look);const S=APP.S,h=S.h,k=[h,!!desc.look,S.view,S.pts,S.tre,S.tee,S.pin[h],JSON.stringify(S.ball[h]||0)].join();if(k==sk&&stat)return;sk=k;drop(stat);stat=new T.Group();for(const l of desc.fixed)add(stat,onGround(l.P,.22),l);K.sc.add(stat);K.style(desc.look&&S.view=='both'?'photo':S.view,h,{pts:S.pts,tre:S.tre!==false});K.flag.position.copy(K.vg(...E.pin(h)));tint()}
// the plan itself: ground line, flight, landing zone, marks
function moving(){drop(plan);plan=new T.Group();for(const l of desc.move)add(plan,onGround(l.P,.3,l.step||3),{thru:.3,...l});if(desc.lite)desc.L.forEach((l,i)=>{const A=i==desc.active,P=K.path(l),o={w:A?2:1.5,op:A?.95:.7,thru:A?.5:.35,pull:1,z:8};
  // a shot that meets a tree is red from that tree on
  let k=l.ti&&l.ti.gap<0?P.findIndex(p=>D(l.a,p)>=l.ti.d):-1;if(k<1)k=l.ti&&l.ti.gap<0?1:P.length-1;add(plan,inAir(P.slice(0,k+1)),{c:'#ffffff',...o});if(k<P.length-1)add(plan,inAir(P.slice(k)),{c:'#ff5236',...o,w:o.w+.8})});
 if(desc.look){K.sc.add(plan);return}
 for(const z of desc.zones){const m=K.drape(z.x,z.y,z.a,z.b,z.r,mat(z.c,z.o),.2,5,44);m.renderOrder=3;plan.add(m)}
 desc.L.forEach((l,i)=>{const P=K.path(l),A=i==desc.active,col=l.ti&&l.ti.gap<0?'#ff4a2e':'#ffffff';add(plan,inAir(P),{c:col,w:A?4.5:3.2,under:'#0b2a18',uo:A?.5:.35,uw:2.5,thru:.45,pull:1,z:8});
  // a faint curtain under the flight shows how high it is
  const v=[],ix=[];P.forEach((p,k)=>{const g=E.gz(p[0],p[1]);v.push(p[0],g+p[2]+.3,-p[1],p[0],g+.2,-p[1]);if(k)ix.push(k*2-2,k*2-1,k*2,k*2,k*2-1,k*2+1)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:A?.13:.07,depthWrite:false,side:T.DoubleSide}));m.renderOrder=2;m.frustumCulled=false;plan.add(m)});
 if(desc.dots){const g=new T.BufferGeometry(),v=[],k=[],cc=new T.Color();for(const[x,y,col]of desc.dots){v.push(x,E.gz(x,y)+.5,-y);cc.set(col);k.push(cc.r,cc.g,cc.b)}g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(k,3));const m=new T.Points(g,new T.PointsMaterial({size:6*K.rn.getPixelRatio(),sizeAttenuation:false,vertexColors:true}));m.frustumCulled=false;m.renderOrder=7;plan.add(m)}
 K.sc.add(plan)}
// crowns: red when a shot hits them, amber when picked, pink when only one photo shows them
let tk='';function tint(){const S=APP.S,hit=desc.hit,k=JSON.stringify([hit,desc.sel,S.view=='both',K.trees.uuid]);if(k==tk)return;tk=k;const c=new T.Color();for(const im of K.trees.children){im.instanceColor.array.set(im.org);im.Bl.forEach((b,i)=>{const t=b[6];if(hit.includes(t))im.setColorAt(i,c.set('#e8432a'));else if(t===desc.sel)im.setColorAt(i,c.set('#ff9b1a'));});im.instanceColor.needsUpdate=true}}
// ---------- camera ----------
const eye=v=>{const s=Math.sin(v.p),g=v.z;return[v.x-Math.sin(v.h)*s*v.r,v.y-Math.cos(v.h)*s*v.r,g+Math.cos(v.p)*v.r]};
const zAt=(x,y)=>E.gz(x,y);
function setCam(v){const cam=K.cam,e=eye(v),low=zAt(e[0],e[1])+1.7;let z=e[2];if(z<low)z=low;cam.position.set(e[0],z,-e[1]);cam.up.set(Math.sin(v.h)*Math.cos(v.p),Math.sin(v.p)+.001,-Math.cos(v.h)*Math.cos(v.p));cam.lookAt(v.x,v.z,-v.y);cam.near=clamp(v.r*.012,.3,5);cam.fov=FOV;cam.aspect=W/H;cam.updateProjectionMatrix();cam.updateMatrixWorld();K.sc.fog.near=420+v.r*1.2;K.sc.fog.far=3000+v.r*2;K.TU.grow.value=clamp(v.p/.62,.02,1)}
const tmp=()=>tmp.v??=new T.Vector3();
const scr=(x,y,h=0)=>{const v=tmp().set(x,E.gz(x,y)+h,-y).project(K.cam);if(v.z>1||v.z<-1)return null;return[(v.x+1)*W/2,(1-v.y)*H/2]};
// is the ground itself in the way?
const hid=(x,y,h)=>{const a=K.cam.position,z=E.gz(x,y)+h+.4,d=Math.hypot(a.x-x,-a.z-y);for(let i=1;i<14;i++){const u=i/14;if(d*u<4)continue;const X=x+(a.x-x)*u,Y=y+(-a.z-y)*u;if(E.gz(X,Y)>z+(a.y-z)*u+.5)return true}return false};
const proj=(x,y,h=0)=>{const p=scr(x,y,h);if(p&&hid(x,y,h))p[2]=true;return p};
function ray(X,Y){const v=new T.Vector3(X/W*2-1,1-Y/H*2,.5).unproject(K.cam).sub(K.cam.position).normalize();return{o:K.cam.position,d:v}}
function pick(X,Y){const{o,d}=ray(X,Y);let t=0,z=0;const f=t=>o.y+d.y*t-E.gz(o.x+d.x*t,-(o.z+d.z*t));for(let i=0;i<260;i++){const g=f(t);if(g<=0){let a=z,b=t;for(let k=0;k<14;k++){const m=(a+b)/2;f(m)>0?a=m:b=m}t=(a+b)/2;return[o.x+d.x*t,-(o.z+d.z*t)]}z=t;t+=Math.max(.4,g*.75);if(t>2600||d.y>0&&g>90)return null}return null}
function pickTree(X,Y,full){const{o,d}=ray(X,Y);let best=null;C.trees.forEach((t,i)=>{const h=E.treeH(i);if(!h)return;const a=Math.max(2,t[2]+1),b=h*.55+1,cx=o.x-t[0],cy=o.y-(E.gz(t[0],t[1])+h*.55),cz=o.z+t[1],A=(d.x*d.x+d.z*d.z)/a/a+d.y*d.y/b/b,B=2*((cx*d.x+cz*d.z)/a/a+cy*d.y/b/b),Q=(cx*cx+cz*cz)/a/a+cy*cy/b/b-1,q=B*B-4*A*Q;if(q<0)return;const s=(-B-Math.sqrt(q))/2/A;if(s>0&&(!best||s<best[0]))best=[s,i]});return full?best:best&&best[1]}
// frame a set of ground points between the buttons
function fit(P,h,p,m=[APP.lite()?92+APP.inset():innerWidth<900?128:88,66,APP.lite()?40:126,46]){m=[Math.min(m[0],H*.24),m[1],Math.min(Math.max(m[2],($('fmb').offsetHeight||0)+48),H*.3),m[3]];const v={x:0,y:0,h,p,r:200,z:0};v.x=P.reduce((a,q)=>a+q[0],0)/P.length;v.y=P.reduce((a,q)=>a+q[1],0)/P.length;v.r=Math.max(60,...P.map(a=>D(a,[v.x,v.y])*4));const U=[Math.sin(h),Math.cos(h)],R=[U[1],-U[0]];const save=[K.TU.grow.value];
 for(let i=0;i<90;i++){v.z=zAt(v.x,v.y);setCam(v);const q=P.map(a=>{const w=tmp().set(a[0],E.gz(a[0],a[1])+(a[2]||0),-a[1]).applyMatrix4(K.cam.matrixWorldInverse),dz=Math.max(1,-w.z),f=H/2/Math.tan(FOV*RAD/2);return[W/2+w.x/dz*f,H/2-w.y/dz*f]}),x0=Math.min(...q.map(a=>a[0])),x1=Math.max(...q.map(a=>a[0])),y0=Math.min(...q.map(a=>a[1])),y1=Math.max(...q.map(a=>a[1]));const mpp=v.r*Math.tan(FOV*RAD/2)*2/H;
  const cx=(m[3]+W-m[1])/2,cy=(m[0]+H-m[2])/2,ex=(x0+x1)/2-cx,ey=(y0+y1)/2-cy,ku=clamp(1/Math.max(.25,Math.cos(p)),1,3);const mv=(a,l)=>clamp(a,-l,l),A=mv(ex*mpp*.7,v.r*.2),B=mv(ey*ku*mpp*.5,v.r*.2);v.x+=R[0]*A-U[0]*B;v.y+=R[1]*A-U[1]*B;const s=Math.max((x1-x0)/(W-m[1]-m[3]),(y1-y0)/(H-m[0]-m[2]));v.r=clamp(v.r*clamp(Math.pow(s,.6),.75,1.3),22,1400)}
 v.z=zAt(v.x,v.y);if(c)setCam(c);K.TU.grow.value=save[0];return v}
function view(n){const S=APP.S,h=S.h,L=desc.L,a=L[0].a,g=E.pin(h),i=Math.min(desc.active,L.length-1),l=L[i];
 if(n==1){const t=dir(a,L[0].b),k=go(a,t,46);return{x:k[0],y:k[1],h:t+.1,p:1.42,r:64,z:zAt(...a)+1.5}}
 if(n==2&&!L[0].fin){const b=(l.fin?L[0]:l).b,t=(l.fin?L[0]:l).t;return{x:b[0],y:b[1],h:t,p:.86,r:135,z:zAt(...b)}}
 if(n==3){const t=dir(L[L.length-1].a,g);return{x:g[0],y:g[1],h:t,p:.98,r:82,z:zAt(...g)}}
 const P=[[...a,0],[...g,5],...L.map(l=>[...l.b,0]),...(HO[h].m&&!S.ball[h]?[[...HO[h].m,0]]:[])];const v=fit(P,dir(a,g),D(a,g)<170?.93:1.02);far0=across(v);whole=P;return v}
let whole=null;
// ---------- the landing spot up close ----------
// How much of the course fits across the short side of the screen, in metres, decides how much is drawn. Far out it is a line and two
// distances. Within reach of a landing spot the arcs, your spread and the strokes-lost colours come up, whoever moved the camera there
const across=v=>2*v.r*Math.tan(FOV*RAD/2)*Math.min(W,H)/H,wide=()=>{const l=desc.L[Math.max(0,near1>=0?near1:desc.active)]||desc.L[0];return Math.min(far0*.83,Math.max(W<H?66:104,2*l.d*Math.tan(l.c.sp*APP.S.spr*RAD)+(W<H?26:60)))};let far0=300,near1=-1,fz=0;
// the card at the bottom covers part of the screen, so the spot sits a little above the middle
const lift=v=>(Math.max(150,$('fmb').offsetHeight||0)*.5-18)*v.r*2*Math.tan(FOV*RAD/2)/H/Math.max(.4,Math.cos(v.p));let held=-1;
function landView(i,keep){const l=desc.L[Math.min(i,desc.L.length-1)],b=l.b,k=Math.min(W,H)/H,t=2*Math.tan(FOV*RAD/2),v=keep?{...(keep===true?c:keep)}:{x:0,y:0,h:l.t,p:.92,r:wide()/(t*k),z:0},up=lift(v);v.x=b[0]-Math.sin(v.h)*up;v.y=b[1]-Math.cos(v.h)*up;v.z=zAt(...b);return v}
function level(){if(!desc.lite){if(fz)K.glow(APP.S.h,fz=0,[0,0],1);near1=-1;return}// the landing spot nearest the middle of the screen is the one you are looking at
 let j=0,m=9;desc.L.forEach((l,i)=>{const s=scr(...l.b),d=(s?Math.max(Math.abs(s[0]-W/2)/W,Math.abs(s[1]-H*.45)/H/.9)*2:9)-(i==held?.7:0);if(d<m){m=d;j=i}});if(j==held)m+=.7;
 const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},w=across(c),lo=Math.min(wide()*1.35,far0*.84),hi=Math.min(wide()*2.1,far0*.97),f=(1-ss(lo,hi,w))*(1-ss(.82,1.05,m)),on=near1>=0?f>.3:f>.6,n=on?j:-1;
 if(n!=near1){near1=n;setTimeout(()=>APP.near(n),0)}
 const l=desc.L[j],g=APP.S.view!='both'&&APP.S.view!='photo'||APP.hush?0:f;const lc=g>.01?APP.loc(l,j):null;if(Math.abs(g-fz)>.004||g>0&&(Math.abs(l.b[0]-lb[0])+Math.abs(l.b[1]-lb[1])>.3||(lc?.k||'')!=lk)){fz=g;lk=lc?.k||'';lb=l.b.slice();K.glow(APP.S.h,g,l.b,92,lc);dirty=Math.max(dirty,2)}}
let lb=[0,0],lk='';
// what the flat map is showing, seen from straight above
const flat=V=>{const x=V.u*V.R[0]+(V.v+V.oy/V.k)*V.U[0],y=V.u*V.R[1]+(V.v+V.oy/V.k)*V.U[1];return{x,y,h:Math.atan2(V.U[0],V.U[1]),p:0,r:H/2/(V.k*Math.tan(FOV*RAD/2)),z:zAt(x,y)}};
const near=(a,b)=>{while(b.h-a.h>Math.PI)b.h-=2*Math.PI;while(b.h-a.h<-Math.PI)b.h+=2*Math.PI;return b};
const goTo=(v,e=6)=>{q=near(c||v,{...v});if(!c)c={...q};ease=matchMedia('(prefers-reduced-motion:reduce)').matches?60:e;vel=null;dirty=2};
// ---------- see-through trees ----------
// A tree only goes see-through when it hides the ball, a landing spot or the flag, and only once the view has stopped moving, so nothing
// flickers while you pan or zoom. A see-through tree keeps its trunk, limbs and a third of its leaf, and its crown is outlined on the ground.
let fadeK='',ghost=null,ghK='',calm=0;
function thin(now,force){const tr=K.trees,n=C.trees.length;tr.fd??=new Float32Array(n).fill(1);tr.fg??=new Float32Array(n).fill(1);const F=tr.fd,G=tr.fg;
 if(pts.size||vel||busyCam)calm=now;const key=[c.x,c.y,c.r,c.h,c.p].map(v=>v.toFixed(2)).join()+desc.L.map(l=>l.b.map(v=>v.toFixed(1))).join()+desc.active+near1+desc.hit+tr.uuid+APP.S.tre+(APP.S.view=='heat')+!!desc.look;
 if(force||now-calm>160&&key!=fadeK){fadeK=key;G.fill(1);const o=K.cam.position,ex=o.x,ey=-o.z,ez=o.y,P=[];if(c.p>.35&&(!desc.look||near1>=0)){const L=desc.L,up=(p,h)=>[p[0],p[1],E.gz(p[0],p[1])+h];P.push(up(L[0].a,.6),up(E.pin(APP.S.h),1.2));for(const l of L)if(!l.fin)P.push(up(l.b,.6))}
  C.trees.forEach((t,i)=>{const h=E.treeH(i);if(!h)return;const g=E.gz(t[0],t[1]),r=t[2]*.9+.6,near=Math.hypot(t[0]-ex,t[1]-ey);if(near<t[2]+7&&ez<g+h+2){G[i]=.14;return}
   for(const p of P){const dx=p[0]-ex,dy=p[1]-ey,L2=dx*dx+dy*dy,u=((t[0]-ex)*dx+(t[1]-ey)*dy)/L2;if(u<=0||u>=1)continue;const px=ex+dx*u-t[0],py=ey+dy*u-t[1];if(px*px+py*py>r*r)continue;const z=ez+(p[2]-ez)*u;if(z<g+h+.5&&z>g+t[6]*.5){G[i]=desc.hit.includes(i)?.8:.32;break}}});
  // outline every see-through crown on the ground
  const ids=[];if(APP.S.tre!==false)for(let i=0;i<C.treeN;i++)if(G[i]<1&&C.crowns[i]?.length>5)ids.push(i);const k=ids.join();if(k!=ghK){ghK=k;drop(ghost);ghost=new T.Group();for(const i of ids){const t=C.trees[i],O=C.crowns[i],Q=[];for(let q=0;q<=O.length;q+=2)Q.push([t[0]+O[q%O.length]/2,t[1]+O[(q+1)%O.length]/2]);add(ghost,onGround(Q,.28,2.5),{c:desc.hit.includes(i)?'#ff5a3c':'#ffffff',w:desc.lite?1.1:2.2,dash:[1.5,1.1],under:'#0b2a18',uo:desc.lite?.15:.45,uw:2,thru:.55,op:desc.lite?.6:1,z:6})}K.sc.add(ghost)}
  // the colours are on the ground, so the leaf thins out to let them through
  if(APP.S.view=='heat')for(let i=0;i<n;i++)G[i]=Math.min(G[i],.22)}
 let ch=false;for(let i=0;i<n;i++){const d=G[i]-F[i];if(Math.abs(d)>.004){F[i]+=Math.abs(d)<.03?d:d*.16;ch=true}}
 if(ch||force){for(const im of tr.children){const A=im.geometry.attributes.aFade,a=A.array;let up=false;im.Bl.forEach((b,i)=>{const v=F[b[6]];if(Math.abs(a[i]-v)>1e-4){a[i]=v;up=true}});if(up)A.needsUpdate=true}}return ch||now-calm<=200||key!=fadeK}
// ---------- frame loop ----------
function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h||w==W&&h==H)return;const f=W&&Math.abs(w/h-W/H)>.12;W=w;H=h;K.cam.clearViewOffset();K.rn.setSize(w,h,false);RES.value=new T.Vector2(w/2,h/2);dirty=2;if(f&&c&&desc)goTo(view(0),6)}
function tick(now){const dt=Math.min(.05,(now-last)/1000||.016);{const d=now-last;if(!P3.lock&&dirty>0&&d<400){slow=slow*.92+d*.08;if(slow>34&&++late>30&&K.rn.getPixelRatio()>1.05){K.rn.setPixelRatio(Math.max(1,K.rn.getPixelRatio()*.8));W=0;late=0;slow=20}}else if(d>=400)slow=20}last=now;if(!on||!desc)return;size();if(K.wake()){dirty=2;tint();if(!K.trees.fd)thin(now,true)}
 if(vel&&!pts.size){q.x+=vel[0]*dt;q.y+=vel[1]*dt;c.x+=vel[0]*dt;c.y+=vel[1]*dt;const k=Math.exp(-dt*4.2);vel=[vel[0]*k,vel[1]*k];if(Math.hypot(...vel)<1.5)vel=null;keep();dirty=2}
 let m=0;const k=1-Math.exp(-dt*ease);for(const a of['x','y','h','p','r','z']){const d=q[a]-c[a];m=Math.max(m,Math.abs(d)/(a=='h'||a=='p'?.002:a=='r'?c.r*.001:.05));c[a]+=Math.abs(d)<1e-5?d:d*k}busyCam=m>1;if(m>1)dirty=2;
 if(leaving&&m<9){const f=leaving;leaving=null;f();return}
 if(dirty<=0&&FX.tick(now))dirty=1;   // the breeze: clouds, trees and leaves keep moving while you look
 if(dirty<=0&&!K.trees.fbusy)return;dirty--;setCam(c);level();MV.style.setProperty('--tilt',clamp(Math.cos(c.p),.34,1).toFixed(3));K.trees.fbusy=thin(now);const s=clamp(c.r/75,1,4.5);K.flag.scale.set(s,s,s);K.flag.rotation.y=FX.fy(Math.atan2(K.cam.position.x-K.flag.position.x,K.cam.position.z-K.flag.position.z));FX.fly=false;FX.render(K.rn,K.sc,K.cam);{const f=APP.fine();if(f!=fk&&!grab){fk=f;if(m<=1||!q)setTimeout(APP.live,0);else fk=null}}MK.draw(proj,W,H,MK.boxOf([$('gdr'),$('cpl'),$('bx'),$('bp'),$('wnd'),$('fab'),$('fmb'),$('dimw'),$('cps'),$('pop')]));$('cps').style.setProperty('--n',-c.h+'rad')}
const keep=()=>{const m=C.edge,x=clamp(q.x,-320,310),y=clamp(q.y,-560,570);if(x!=q.x||y!=q.y){q.x=x;q.y=y;vel=null}q.z=zAt(q.x,q.y);q.r=clamp(q.r,16,900)};
// ---------- touch: one finger moves, two fingers zoom, turn and tilt ----------
const pts=new Map();let g0=null,moved=0,grab=null,hist=[];const loc=e=>{const b=MV.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
const plane=(X,Y,z)=>{const{o,d}=ray(X,Y);if(d.y>-.02)return null;const t=(z-o.y)/d.y;if(t<0||t>c.r*6)return null;return[o.x+d.x*t,-(o.z+d.z*t)]};
function begin(){const a=[...pts.values()];g0={a:a.map(p=>p.slice()),c:{...c},w:a.length==1?pick(...a[0]):null,mode:null};if(g0.w)g0.wz=E.gz(...g0.w)}
MV.addEventListener('pointerdown',e=>{if(!on||e.target.closest('button,#pop,input'))return;try{MV.setPointerCapture(e.pointerId)}catch(x){}q={...c};held=-1;ease=30;vel=null;hist=[];pts.set(e.pointerId,loc(e));if(pts.size==1){moved=0;const t=e.target.closest('[data-t]');grab=null;if(t&&!APP.mode){const i=+t.dataset.t,P=APP.grab(i);if(P){const s=scr(...P),l=loc(e);grab={i,dx:s?s[0]-l[0]:0,dy:s?s[1]-l[1]:0}}}g0c=e.target.closest('[data-act]')}else{moved=99;if(grab){APP.drop(false);grab=null}}begin();if(e.button==2||e.ctrlKey)g0.mode='orbit'});
let g0c=null;
MV.addEventListener('pointermove',e=>{if(!on||!pts.has(e.pointerId))return;const p=loc(e),o=pts.get(e.pointerId);moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);pts.set(e.pointerId,p);if(moved<6)return;whole=null;
 if(grab){const w=pick(p[0]+grab.dx,p[1]+grab.dy);if(w)APP.drag(grab.i,w);return}
 const a=[...pts.values()],A=g0.a;
 if(a.length==1&&g0.c.p>1.18&&g0.mode!='orbit'){setCam(c);const A=ray(...o).d.clone(),B=ray(...p).d,be=v=>Math.atan2(v.x,-v.z),E0=K.cam.position.clone(),h=c.h+be(A)-be(B),pp=clamp(c.p+Math.asin(A.y)-Math.asin(B.y),.6,1.85),s=Math.sin(pp)*c.r;c.h=q.h=h;c.p=q.p=pp;c.x=q.x=E0.x+Math.sin(h)*s;c.y=q.y=-E0.z+Math.cos(h)*s;c.z=q.z=E0.y-Math.cos(pp)*c.r;q.r=c.r;hist=[];dirty=2;return}
 if(a.length==1){if(g0.mode=='orbit'){q.h=g0.c.h+(a[0][0]-A[0][0])*.006;q.p=clamp(g0.c.p-(a[0][1]-A[0][1])*.005,.02,1.5);dirty=2;return}
  // the ground you touched stays under your finger
  setCam(c);const z=g0.wz??c.z,u=plane(...a[0],z),v=plane(...o,z);let dx,dy;if(u&&v&&g0.w){dx=v[0]-u[0];dy=v[1]-u[1];const l=Math.hypot(dx,dy),mx=c.r*.25;if(l>mx){dx*=mx/l;dy*=mx/l}}else{const s=c.r*.0022,X=p[0]-o[0],Y=p[1]-o[1];dx=(-Math.cos(c.h)*X+Math.sin(c.h)*Y)*s;dy=(Math.sin(c.h)*X+Math.cos(c.h)*Y)*s}
  q.x+=dx;q.y+=dy;keep();c.x=q.x;c.y=q.y;c.z=q.z=c.z+(q.z-c.z)*.2;hist.push([e.timeStamp,dx,dy]);if(hist.length>6)hist.shift();dirty=2;return}
 if(a.length>=2&&A.length>=2){const d0=Math.hypot(A[1][0]-A[0][0],A[1][1]-A[0][1]),d1=Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1]),t0=Math.atan2(A[1][1]-A[0][1],A[1][0]-A[0][0]),t1=Math.atan2(a[1][1]-a[0][1],a[1][0]-a[0][0]),tw=Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0)),mx=(a[0][0]+a[1][0]-A[0][0]-A[1][0])/2,my=(a[0][1]+a[1][1]-A[0][1]-A[1][1])/2,y0=a[0][1]-A[0][1],y1=a[1][1]-A[1][1];
  if(!g0.mode){if(y0*y1>0&&Math.min(Math.abs(y0),Math.abs(y1))>9&&Math.abs(d1-d0)<Math.abs(my)*.6&&Math.abs(tw)<.12)g0.mode='tilt';else if(Math.abs(d1-d0)>12||Math.abs(tw)>.09||Math.hypot(mx,my)>16)g0.mode='zoom';else return}
  if(g0.mode=='tilt'){q.p=clamp(g0.c.p-my*.0055,.02,1.5);dirty=2;return}
  const s=clamp(d0/Math.max(20,d1),.1,10),r=clamp(g0.c.r*s,16,900);q.r=r;q.h=g0.c.h-(Math.abs(tw)>.06?tw-Math.sign(tw)*.06:0);
  // zoom about the fingers, and let them carry the map along
  const cx=(A[0][0]+A[1][0])/2,cy=(A[0][1]+A[1][1])/2,mpp=2*Math.tan(FOV*RAD/2)/H,k=1/Math.max(.35,Math.cos(g0.c.p)),off=(X,Y,h,R)=>{const u=(X-W/2)*mpp*R,v=-(Y-H/2)*mpp*R*k;return[Math.cos(h)*u+Math.sin(h)*v,-Math.sin(h)*u+Math.cos(h)*v]},f0=off(cx,cy,g0.c.h,g0.c.r),f1=off(cx+mx,cy+my,q.h,q.r);q.x=g0.c.x+f0[0]-f1[0];q.y=g0.c.y+f0[1]-f1[1];keep();dirty=2}});
const end=e=>{if(!pts.has(e.pointerId))return;const p=loc(e);pts.delete(e.pointerId);if(!on)return;if(grab){const m=moved>=6;grab=null;APP.drop(m);return}
 if(pts.size){begin();return}ease=9;if(moved<6&&e.type=='pointerup'){if(g0c&&!APP.mode){APP.act(g0c.dataset.act);return}if(APP.mode=='tree'){APP.tapTree(pickTree(...p));return}const w=pick(...p);if(desc.look&&!desc.lite&&!APP.mode){const f=scr(...E.pin(APP.S.h),1);if(f&&Math.hypot(f[0]-p[0],f[1]-p[1])<30){APP.range(E.pin(APP.S.h));return}const t=pickTree(p[0],p[1],1),o=K.cam.position;if(t&&(!w||t[0]<Math.hypot(w[0]-o.x,w[1]+o.z,E.gz(...w)-o.y)-1)){APP.range(null,t[1]);return}if(w)APP.range(w);return}if(w)APP.tap(w);return}
 if(g0?.a.length==1&&!g0.mode&&hist.length>2){const t=(hist[hist.length-1][0]-hist[0][0])/1000,sx=hist.slice(1).reduce((a,h)=>a+h[1],0),sy=hist.slice(1).reduce((a,h)=>a+h[2],0);if(t>0&&e.timeStamp-hist[hist.length-1][0]<60){let v=[sx/t,sy/t];const m=Math.hypot(...v),mx=c.r*2.2;if(m>mx)v=v.map(x=>x*mx/m);if(m>c.r*.12&&!matchMedia('(prefers-reduced-motion:reduce)').matches)vel=v}}};
MV.addEventListener('pointerup',end);MV.addEventListener('pointercancel',end);MV.addEventListener('contextmenu',e=>{if(on)e.preventDefault()});
MV.addEventListener('wheel',e=>{whole=null;if(!on)return;e.preventDefault();const p=loc(e),w=pick(...p),s=Math.exp(e.deltaY*.0014);q={...q};const r=clamp(q.r*s,16,900),f=1-r/q.r;q.r=r;if(w){q.x+=(w[0]-q.x)*f;q.y+=(w[1]-q.y)*f}ease=14;keep();dirty=2},{passive:false});
// ---------- in and out ----------
window.P3={to(o){goTo({...c,...o},9)},get see(){const g=K?.trees?.fg,o=[];if(g)g.forEach((v,i)=>v<1&&o.push(i));return o},get on(){return on},get want(){return want},get cam(){return c},proj,pick,pickTree,
 // V: the flat map's frame, so the change starts from exactly what was on screen
 async open(V,d,first){want=true;desc=d;if(on||busy)return;busy=true;try{const k=await V3.mount(box,tick,()=>want&&APP.S.tab=='hole');if(!k){busy=false;return}K=k;T=K.T}catch(e){busy=false;want=false;throw e}busy=false;
  box.hidden=false;W=H=0;size();sk=tk='';on=true;leaving=null;c=V?flat(V):null;K.TU.grow.value=.02;fixed();moving();if(!c)c=view(0);setCam(c);if(V)goTo(V.held?{...c,p:.95,r:c.r*.95}:view(0),4.2);dirty=3;box.style.opacity=0;requestAnimationFrame(()=>box.style.opacity=1);MV.classList.add('d3')},
 // tilt back to straight down over the flat frame, then hand over
 close(V,done){want=false;if(!on){done?.();return}const off=()=>{MV.style.removeProperty('--tilt');K.glow(APP.S.h,fz=0,[0,0],1);near1=-1;on=false;leaving=null;V3.unmount();MV.classList.remove('d3');box.hidden=true;drop(plan);drop(stat);drop(ghost);plan=stat=ghost=null;ghK=fadeK='';pts.clear();done?.()};if(!V){off();return}goTo(flat(V),7);leaving=()=>{MV.classList.remove('d3');box.style.opacity=0;done?.();done=null;setTimeout(()=>{if(!want)off()},230)}},
 // new plan or hole: redraw, and only move the camera when the hole changed
 set(d,refit){desc=d;if(!on)return;fixed();moving();tint();if(refit)goTo(view(0),4.5);K.trees.fbusy=true;dirty=3},
 view(n){if(on)goTo(view(n),4.8)},land(i){if(on){whole=null;held=i;goTo(landView(i,near1==i),near1>=0?5:3.6)}},north(){if(!on)return;goTo(near1>=0?landView(near1,false):view(0),6)},
 // the turn pad: sideways turns, up and down tilts, always about what you are looking at
 orbit(h,p){if(!on)return;let v={...q,h,p:clamp(p,.02,whole?1.25:1.38)};if(near1<0&&whole){const P=whole,b=desc.L[Math.min(desc.active,desc.L.length-1)].b,r0=view(0).r,f=fit(P,h,v.p);if(f.r>r0*2){f.r=r0*2;f.x=b[0];f.y=b[1];f.z=zAt(...b)}v=f}goTo(near1>=0?landView(near1,v):v,16)},get aim(){return q},trees(){if(on){tk='';tint();thin(0,true);dirty=3}},poke(){dirty=2}};
}
