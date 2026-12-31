// The golfer. A real body mesh (Microsoft Rocketbox, MIT) moved by a captured golf swing (CMU motion capture), fitted to the club in bake.py.
// Local axes: the ball sits at 0,0,0, y is up, the golfer faces -z and the target is towards -x. A left-hander is the mirror image.
window.GOLFER=(T,H=1.87,base='')=>{
const D=BODY.h,raw=Uint8Array.from(atob(BODY.b),c=>c.charCodeAt(0)),TA={uint16:Uint16Array,int8:Int8Array,uint8:Uint8Array,int16:Int16Array},buf=n=>{const[o,l,t]=D.buf[n];return new TA[t](raw.buffer,o,l)};BODY.b=null;
const g=new T.Group(),k=H/1.8237,V=(x,y,z)=>new T.Vector3(x,y,z),RAD=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},mix=(a,b,f)=>a+(b-a)*f;
// skin
const geo=new T.BufferGeometry(),pq=buf('pos'),n=pq.length/3,P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=D.lo[i%3]+pq[i]/65535*D.sz[i%3];
geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(buf('nor'),3,true));geo.setAttribute('uv',new T.BufferAttribute(buf('uv'),2,true));geo.setAttribute('skinIndex',new T.BufferAttribute(buf('si'),4));geo.setAttribute('skinWeight',new T.BufferAttribute(buf('sw'),4,true));geo.setIndex(new T.BufferAttribute(buf('ix'),1));D.gr.forEach((q,i)=>geo.addGroup(q[0],q[1],i));
const TL=new T.TextureLoader(),tx=(f,c)=>{const t=TL.load(base+f,()=>{api.fresh=true});if(c)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t},std=o=>new T.MeshStandardMaterial({roughness:.82,metalness:0,...o});
const mat=[std({map:tx('body.webp',1),normalMap:tx('bodyn.webp')}),std({map:tx('head.webp',1),normalMap:tx('headn.webp'),roughness:.7}),std({map:tx('hair.webp',1),alphaTest:.45,side:T.DoubleSide}),std({color:0xf6f6f2,roughness:.65})];
const bones=D.bones.map(b=>{const o=new T.Bone();o.name=b[0];return o}),ix={};D.bones.forEach((b,i)=>{ix[b[0]]=i;const p=b[1];if(p<0)bones[i].position.set(b[2],b[3],b[4]);else{const q=D.bones[p];bones[i].position.set(b[2]-q[2],b[3]-q[3],b[4]-q[4]);bones[p].add(bones[i])}});
const body=new T.SkinnedMesh(geo,mat);body.frustumCulled=false;g.add(body);body.add(bones[0]);body.updateMatrixWorld(true);const sk=new T.Skeleton(bones);body.bind(sk,new T.Matrix4());
// cap, worn on the head
const M=(c,r=.8,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});{const c=new T.Group(),cm=M(0xd8430b),hb=D.bones[ix.Head];cm.side=T.DoubleSide;const pr=[[0,.098],[.03,.096],[.058,.087],[.081,.07],[.098,.045],[.105,.018],[.106,-.004]].map(p=>new T.Vector2(p[0],p[1])),dome=new T.Mesh(new T.LatheGeometry(new T.SplineCurve(pr).getPoints(16),36),cm);dome.scale.set(.93,1,1.09);c.add(dome);
 // peak: a curved sheet that wraps the front of the crown and bends down at the sides
 const bg=new T.PlaneGeometry(1,1,28,8),bp=bg.attributes.position;for(let i=0;i<bp.count;i++){const a=bp.getX(i)*1.02*Math.PI*.86,r=bp.getY(i)+.5,s=Math.sin(a),q=Math.cos(a);const x0=s*.0985,z0=q*.114,x1=s*.092,z1=.114+.074*Math.pow(Math.max(0,q),.55)*1.0-(1-Math.max(0,q))*.09;const x=x0+(x1-x0)*r,z=z0+(z1-z0)*r;bp.setXYZ(i,x,-.002-r*.02-x*x*2.6*r,z)}bg.computeVertexNormals();c.add(new T.Mesh(bg,cm));const bt=new T.Mesh(new T.SphereGeometry(.008,10,8),cm);bt.position.y=.098;c.add(bt);
 c.position.set(0,1.732-hb[3],.02-hb[4]);c.rotation.x=-.07;bones[ix.Head].add(c)}
// clubs: local y runs up the shaft from the hands, x towards the target
const club=new T.Group();g.add(club);const steel=M(0xc9ced2,.32,.75),dark=M(0x1d2226,.28,.45),rub=M(0x17191b,.95),cyl=(a,b,l,m,y)=>{const o=new T.Mesh(new T.CylinderGeometry(a,b,l,14,1),m);o.position.y=y;return o};
club.add(cyl(.0148,.0118,.27,rub,-.055));const shaft=cyl(.0062,.0045,1,steel,0);club.add(shaft);const hb=new T.Group();club.add(hb);
const heads={wood:(()=>{const q=new T.Group(),a=new T.Mesh(new T.SphereGeometry(.055,26,16),dark);a.scale.set(1.02,.56,1.08);a.position.set(-.028,.031,.042);const f=new T.Mesh(new T.CircleGeometry(.03,24),steel);f.scale.set(1.5,.8,1);f.rotation.y=Math.PI/2;f.position.set(.0285,.031,.042);q.add(a,f);return q})(),
 iron:(()=>{const s=new T.Shape();s.moveTo(-.006,.002);s.lineTo(.062,0);s.quadraticCurveTo(.078,.004,.078,.028);s.quadraticCurveTo(.076,.056,.066,.056);s.lineTo(.004,.032);s.lineTo(-.006,.034);const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.009,bevelEnabled:true,bevelSize:.0018,bevelThickness:.0018,bevelSegments:2}),steel);o.rotation.y=-Math.PI/2;const q=new T.Group();o.position.x=.005;q.add(o);q.rotation.z=-.42;const w=new T.Group();w.add(q);return w})(),
 putt:(()=>{const q=new T.Group(),a=new T.Mesh(new T.BoxGeometry(.024,.024,.108),steel);a.position.set(-.006,.013,.035);const b=new T.Mesh(new T.BoxGeometry(.03,.011,.05),dark);b.position.set(-.03,.007,.035);q.add(a,b);return q})()};for(const q in heads)hb.add(heads[q]);
// his shadow: the body laid flat along the sun's rays, drawn into a small picture that the ground's own shader lays on the grass
const SW=5.2,rt=new T.WebGLRenderTarget(256,256,{depthBuffer:false}),sU={value:V(0,1,0)},yU={value:0},sm=new T.ShaderMaterial({uniforms:{uS:sU,uY:yU},vertexShader:'uniform vec3 uS;uniform float uY;\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 w=modelMatrix*vec4(transformed,1.);w.xz-=uS.xz/uS.y*max(0.,w.y-uY);w.y=uY;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}',side:T.DoubleSide,depthTest:false,depthWrite:false}),oc=new T.OrthographicCamera(-SW/2,SW/2,SW/2,-SW/2,.1,20),ss2=new T.Scene();
const sh={tex:rt.texture,p:V(0,0,0)};
// clips
const NB=bones.length,C={};for(const c in D.clips)C[c]={...D.clips[c],Q:buf(c+'Q'),X:buf(c+'X'),c};
let c=C.wood,kind='driver',cur=0,LL=1;const qa=new T.Quaternion(),qb=new T.Quaternion(),A0={q:[],x:new Float32Array(6)},B0={q:[],x:new Float32Array(6)};for(let i=0;i<=NB;i++)A0.q.push(new T.Quaternion()),B0.q.push(new T.Quaternion());
const read=(o,f)=>{const m=c.t.length-1;f=clamp(f,0,m);const i=Math.min(m-1,f|0),w=f-i,q=c.Q,s=(NB+1)*4;for(let b=0;b<=NB;b++){const a=i*s+b*4,d=a+s;qa.set(q[a],q[a+1],q[a+2],q[a+3]);qb.set(q[d],q[d+1],q[d+2],q[d+3]);qa.normalize();qb.normalize();o.q[b].slerpQuaternions(qa,qb,w)}for(let j=0;j<6;j++)o.x[j]=mix(c.X[i*6+j],c.X[i*6+6+j],w)/1e4;return o};
const show=o=>{for(let b=0;b<NB;b++)bones[b].quaternion.copy(o.q[b]);bones[0].position.set(o.x[0],o.x[1]+.012,o.x[2]);club.position.set(o.x[3],o.x[4]+.012,o.x[5]);club.quaternion.copy(o.q[NB]);api.fresh=true};
const blend=(a,b,w)=>{for(let i=0;i<=NB;i++)a.q[i].slerp(b.q[i],w);for(let j=0;j<6;j++)a.x[j]=mix(a.x[j],b.x[j],w);return a};
// f: -1 top of the backswing, 0 address and impact, 1 finish
const at=f=>f<=0?c.m[0]+(c.m[1]-c.m[0])*-f:c.m[2]+(c.m[3]-c.m[2])*f;
function pose(f){cur=f;show(read(A0,at(f)))}
let an=null,held=false,t9=0;
// at address: he breathes, and now and then looks up at the target
const eu=new T.Euler(),alive=now=>{const s=Math.sin(now/1500),q=(b,x,y)=>{const B=bones[ix[b]];B.quaternion.copy(A0.q[ix[b]]).multiply(qa.setFromEuler(eu.set(x,y,0,'YXZ')))};const u=(now-t9)%7600/1000,l=kind=='putter'?ss((u-3)/.7)*(1-ss((u-4.6)/.7)):ss((u-2.6)/.7)*(1-ss((u-4.8)/.7));q('Spine2',s*.006,0);q('Neck',-.18*l,.42*l);q('Head',-.5*l,.62*l)};
const api={group:g,sh,mat,pose,fresh:true,get at(){return cur},
 club(n){n=String(n).toLowerCase();kind=/putt/.test(n)?'putter':/driver/.test(n)?'driver':/wood|hyb/.test(n)?'wood':/iron/.test(n)?'iron':'wedge';c=C[{putter:'putt',driver:'wood',wood:'wood',iron:'iron',wedge:'wedge'}[kind]];LL=c.L;shaft.scale.y=LL-.02;shaft.position.y=-LL/2-.01;hb.position.y=-LL;const h=kind=='putter'?'putt':/iron|wedge/.test(kind)?'iron':'wood';for(const q in heads)heads[q].visible=q==h;const s=kind=='driver'?1.18:1;heads.wood.scale.set(s,s,s);
  // sole flat on the grass at address
  read(A0,0);const q=A0.q[NB].clone().invert();hb.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI));if(!an)pose(0)},
 // stands to the ball: p is the ball in scene units, a the bearing of the shot, right or left handed
 stand(p,a,left){an=null;held=false;t9=performance.now();g.position.copy(p);g.rotation.y=left?Math.PI/2-a:-a-Math.PI/2;g.scale.set(left?-k:k,k,k);/* the face stops just behind the ball */g.position.x-=Math.sin(a)*.05;g.position.z+=Math.cos(a)*.05;pose(0)},
 back(f){an=null;held=false;pose(-clamp(f,0,1))},
 // swings from where he is. hit() is called at impact, and he holds the finish. full: 0 to 1
 swing(hit,full=1,quick){const pt=kind=='putter',b=Math.max(Math.min(1,full),pt?.3:.42),from=-cur>b*.6?-cur:quick?b:0;if(quick&&from)pose(-from);const T1=c.t[c.m[2]]-c.t[c.m[1]],T2=c.t[c.m[3]]-c.t[c.m[2]];held=true;an={t0:performance.now(),b:Math.max(b,-cur),from:-cur,up:from?0:pt?520:mix(520,800,b),dn:pt?340:quick?300:380,th:pt?460:T2*1000/1.35,fin:pt?Math.min(1,b*1.05):mix(.42,1,ss(b)),hit}},
 tick(now){if(!an){if(!held&&cur==0)alive(now);return false}let t=now-an.t0;if(t<an.up){pose(-mix(an.from,an.b,ss(t/an.up)));return true}t-=an.up;if(t<an.dn){const u=t/an.dn,pt=kind=='putter';cur=-an.b*(1-u*u);read(A0,at(cur));
   // a full swing comes down the way it was captured, hips first. A short one retraces its own arc
   const w=pt?0:ss((an.b-.55)/.4)*ss(u*2.2);if(w>0)blend(A0,read(B0,mix(c.m[1],c.m[2],mix(u,u*u,.35))),w);show(A0);return true}if(an.hit){const h=an.hit;an.hit=null;pose(0);h()}if(!an)return true;t-=an.dn;const u=Math.min(1,t/an.th);cur=an.fin*(1-(1-u)**1.7);show(read(A0,at(Math.max(1e-4,cur))));if(u>=1)an=null;return true},
 // draws the shadow. s points to the sun, in scene axes
 shade(rn,s){if(!api.fresh||!g.visible||!g.parent)return;api.fresh=false;const y=g.position.y,lim=Math.max(s.y,.42*Math.hypot(s.x,s.z));sU.value.set(s.x,lim,s.z);yU.value=y;const cx=g.position.x-s.x/lim*.75,cz=g.position.z-s.z/lim*.75;const a=g.rotation.y,bx=Math.sin(a)*.6,bz=Math.cos(a)*.6;oc.position.set(cx+bx,y+9,cz+bz);oc.rotation.set(-Math.PI/2,0,0);oc.updateMatrixWorld();g.updateMatrixWorld(true);
  const old=rn.getRenderTarget(),cc=rn.getClearColor(new T.Color()),ca=rn.getClearAlpha(),ac=rn.autoClear;const pm=body.material,par=body.parent;body.material=sm;const kids=club.visible;ss2.matrixAutoUpdate=false;const tmp=new T.Scene();tmp.matrixWorldAutoUpdate=false;tmp.children.push(body);rn.setRenderTarget(rt);rn.setClearColor(0,0);rn.autoClear=true;rn.render(tmp,oc);tmp.children.length=0;body.material=pm;club.visible=kids;rn.setRenderTarget(old);rn.setClearColor(cc,ca);rn.autoClear=ac;sh.p.set(oc.position.x,oc.position.z,SW)},
 show(v){g.visible=v;api.fresh=true;if(!v)sh.p.z=0},get busy(){return!!an}};api.club('driver');return api};
