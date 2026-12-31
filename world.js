// The things on and around the course: clubhouse, houses, tee markers, seats, bins, signs, carts, water, reeds and birds.
// The models were built with Sculta (MIT) and packed in props.js. Houses are roofs fitted to the laser survey and coloured from the photo.
(function(){
const RAD=Math.PI/180,W=window.WORLD,C=COURSE,E=ENG,{D,dir}=E,rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)},cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let T,sc,gz,vg,U,G=null,wm=null,birds=[],own=null,rip=[0,0,0,0],shT=null;
const by=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a},lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const GE={};function geo(n){if(GE[n])return GE[n];const w=W.props[n],p=new Int16Array(by(w.p).buffer),q=by(w.q),g=new T.BufferGeometry(),P=new Float32Array(p.length),N=new Float32Array(p.length),K=new Float32Array(p.length),A=new Float32Array(w.n);for(let i=0;i<p.length;i++)P[i]=p[i]*w.s;
 for(let i=0;i<w.n;i++){for(let e=0;e<3;e++){N[i*3+e]=((q[i*7+e]<<24)>>24)/127;K[i*3+e]=lin(q[i*7+3+e])}A[i]=q[i*7+6]}g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(K,3));g.setAttribute('aPart',new T.BufferAttribute(A,1));g.setIndex(new T.BufferAttribute(new Uint16Array(by(w.i).buffer),1));return GE[n]=g}
// lit by the same sun and sky as everything else, held under white so pale paint keeps its shape
const lamb=o=>new T.MeshLambertMaterial(Object.assign({vertexColors:true,color:0xb4b4b4},o));
// a flat shadow: the same shape pressed onto the ground along the sun. Drawn once per pixel, so overlapping parts do not go darker
const shMat=()=>{if(shT)return shT;shT=new T.ShaderMaterial({uniforms:{uSun:U.uSun,uTS:U.uTS},transparent:true,depthFunc:T.LessDepth,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
 vertexShader:'uniform vec3 uSun;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float h=max(0.,p.y-o.y);p.xz-=uSun.xz/max(.2,uSun.y)*h;p.y=o.y+.025;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform float uTS;void main(){gl_FragColor=vec4(0.,.01,0.,.42*uTS);}'});return shT};
let shB=null;const shBird=()=>{if(shB)return shB;const m=shMat();shB=m.clone();shB.uniforms.uSun=U.uSun;shB.uniforms.uTS=U.uTS;shB.vertexShader=m.vertexShader.replace('uniform vec3 uSun;','uniform vec3 uSun;attribute vec4 aB;').replace(/}$/,'if(aB.x>.5||aB.y<0.)gl_Position=vec4(0.,0.,2.,1.);}');return shB};
const M4=()=>new T.Matrix4(),tmpE={};
function inst(n,L,o={}){const m=new T.InstancedMesh(geo(n),o.mat||lamb(),L.length),x=M4(),q=new T.Quaternion(),s=new T.Vector3(),c=new T.Color();L.forEach((l,i)=>{q.setFromAxisAngle(new T.Vector3(0,1,0),l.r||0);s.setScalar(l.s||1);x.compose(vg(l.p[0],l.p[1],l.up||0),q,s);m.setMatrixAt(i,x);if(l.c!=null)m.setColorAt(i,c.set(l.c))});m.frustumCulled=false;G.add(m);if(o.sh!==false){const z=new T.InstancedMesh(geo(n),shMat(),L.length);z.instanceMatrix=m.instanceMatrix;z.frustumCulled=false;z.renderOrder=1;G.add(z);m.sh=z}return m}
const idx=E._.idx,open=(x,y,r=1.2)=>{for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const k=idx(x+a,y+b);if(k<0)return false;const t=E.at(x+a,y+b);if(t==1||t==2)return false;if(E._.TH[k]>1&&E._.TB[k]<2)return false}return!C.trees.some((t,i)=>E.trunksNear?false:Math.hypot(t[0]-x,t[1]-y)<1.2)};
// ---------- tees ----------
const TCOL=[0x1f5fd0,0xf2f2ec,0xd0201c];
function tees(){const mk=[],be=[],bi=[],wa=[],si=[];const aim=h=>{const H=C.holes[h];return H.m||H.g};
 for(let h=1;h<19;h++){const R=C.tees[h],A=aim(h);R.forEach((b,k)=>{const t=dir(b,A);for(const s of[-1,1])mk.push({p:E.pt(b,t,.45,s*(b[2]-.35)),c:TCOL[k]})});
  // the furniture stands beside the back half of the tee block, on whichever side is clear, and never on the block itself
  const b=R[0],w=R[1],t=dir(b,A),seat=W.seats[h],find=(f,off)=>{for(const o of[off,off+1.6,off+3.2])for(const g of[0,2.5,-2.5,5,-5])for(const s of[-1,1]){const p=E.pt(b,t,f+g,s*(b[2]+o));if(open(p[0],p[1],.9)&&!used.some(q=>D(p,q)<1.1)&&!R.some(q=>{const d=dir(q,p)-t,l=D(q,p);return Math.abs(l*Math.sin(d))<q[2]+.4&&Math.abs(l*Math.cos(d))<4}))return p}return null},used=[];
  const s=seat&&!(E.at(seat[0],seat[1])==1)?seat:find(-2,2.2);if(s){used.push(s);const f=dir(s,E.pt(b,t,3,0));be.push({p:s,r:Math.PI-f});const n=E.pt(s,f,0,1.75);bi.push({p:n,r:Math.PI-f+.1});used.push(n)}
  const g=find(1.5,1.5);if(g){used.push(g);si.push({p:g,r:-(t+Math.PI),h});const q=E.pt(g,t,0,D(E.pt(g,t,0,.95),b)>D(g,b)?.95:-.95);wa.push({p:q,r:-t})}}
 inst('marker',mk);inst('bench',be);inst('bin',bi);inst('washer',wa);inst('sign',si);boards(si);G.seats=be;
 inst('rake',C.bunkers.flatMap(([x,y,a,b],i)=>[{p:[x+a+.7,y+.4],r:rnd(i)*6}]))}
// one picture holds all 18 signs: number, par, index and the three distances from the card
function boards(L){const c=document.createElement('canvas'),w=300,h=216,x=c.getContext('2d');c.width=w*6;c.height=h*3;const v=[],n=[],u=[],ix=[];L.forEach((s,i)=>{const X=i%6*w,Y=Math.floor(i/6)*h,H=C.holes[s.h];x.fillStyle='#0f3a24';x.fillRect(X,Y,w,h);x.strokeStyle='#d9c98a';x.lineWidth=4;x.strokeRect(X+7,Y+7,w-14,h-14);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='left';x.font='800 98px system-ui,sans-serif';x.fillText(s.h,X+22,Y+66);x.textAlign='right';x.font='700 34px system-ui,sans-serif';x.fillText('Par '+H.p,X+w-22,Y+44);x.font='500 26px system-ui,sans-serif';x.fillStyle='#d9c98a';x.fillText('Index '+H.s,X+w-22,Y+82);
   H.l.forEach((m,k)=>{x.fillStyle=['#2f6fe0','#f4f4ee','#d8302a'][k];x.fillRect(X+22+k*88,Y+128,80,62);x.fillStyle=k==1?'#123':'#fff';x.textAlign='center';x.font='800 36px system-ui,sans-serif';x.fillText(m,X+62+k*88,Y+161)});
   const o=vg(s.p[0],s.p[1]),co=Math.cos(s.r),si=Math.sin(s.r),k=v.length/3;for(const[a,b]of[[.49,.8],[-.49,.8],[-.49,1.48],[.49,1.48]]){const lx=a,lz=-.068;v.push(o.x+lx*co+lz*si,o.y+b,o.z-lx*si+lz*co);n.push(-si,0,-co);u.push((X+(a<0?w:0))/c.width,1-(Y+(b<1?h:0))/c.height)}ix.push(k,k+1,k+2,k,k+2,k+3)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(g,new T.MeshLambertMaterial({map:t,side:T.DoubleSide,color:0xc4c4c4}));m.frustumCulled=false;G.add(m)}
// ---------- buildings ----------
const HB=new Map();   // building heights a metre at a time, so roofs throw shade on the ground too
const markB=(X,Y,a,w,d,h)=>{const c=Math.cos(a),s=Math.sin(a),R=Math.hypot(w,d);for(let y=Math.floor(Y-R);y<=Y+R;y++)for(let x=Math.floor(X-R);x<=X+R;x++){const u=(x-X)*c+(y-Y)*s,v=-(x-X)*s+(y-Y)*c;if(Math.abs(u)>w||Math.abs(v)>d)continue;const k=idx(x,y);if(k>=0)HB.set(k,Math.max(HB.get(k)||0,h))}};
const WALL=[[.66,.52,.42],[.80,.77,.70],[.72,.68,.60],[.58,.38,.30],[.78,.74,.64],[.62,.63,.60],[.84,.82,.78]];
function houses(){const v=[],n=[],c=[],f=[],K=new T.Color(),tri=(a,b,d,uv,k)=>{const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=d[0]-a[0],y2=d[1]-a[1],z2=d[2]-a[2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const l=Math.hypot(nx,ny,nz)||1;[a,b,d].forEach((p,i)=>{v.push(...p);n.push(nx/l,ny/l,nz/l);c.push(K.r,K.g,K.b);f.push(uv?uv[i][0]:0,uv?uv[i][1]:0,k||0)})};
 W.houses.forEach(([X,Y,a,w,d,ev,rg,t,cr,cg,cb,wl],i)=>{const co=Math.cos(a),si=Math.sin(a),at=(u,q,z)=>[X+u*co-q*si,z,-(Y+u*si+q*co)],Z=Math.min(...[[-w,-d],[w,-d],[w,d],[-w,d],[0,0]].map(([u,q])=>gz(X+u*co-q*si,Y+u*si+q*co))),e=Z+ev,r=Z+rg,quad=(P,uv,k)=>{tri(P[0],P[1],P[2],uv&&[uv[0],uv[1],uv[2]],k);if(P.length>3)tri(P[0],P[2],P[3],uv&&[uv[0],uv[2],uv[3]],k)};
  markB(X,Y,a,w,d,(ev+rg)/2);
  // walls
  K.setRGB(...WALL[wl],T.SRGBColorSpace);const cn=[[-w,-d],[w,-d],[w,d],[-w,d]];cn.forEach((p,k)=>{const q=cn[(k+1)%4];quad([at(p[0],p[1],Z-.6),at(q[0],q[1],Z-.6),at(q[0],q[1],e),at(p[0],p[1],e)])});
  // windows and a door, only on homes
  if(t==0||t==1&&w*d>30)cn.forEach((p,k)=>{const q=cn[(k+1)%4],L=Math.hypot(q[0]-p[0],q[1]-p[1]),m=Math.floor((L-1.5)/3.4),ox=(q[1]-p[1])/L*.05,oy=-(q[0]-p[0])/L*.05,P=(s,z,o)=>{const g=s/L;return at(p[0]+(q[0]-p[0])*g+ox*o,p[1]+(q[1]-p[1])*g+oy*o,Z+z)};for(let j=0;j<m;j++){const s=(j+.5)*L/m+(rnd(i*3.1+k+j*.7)-.5)*.8,hw=.55+.45*rnd(i+j*1.7+k),dr=k==(i&3)&&j==(m>>1),lo=dr?0:.9,h2=dr?.45:hw,hi=Math.min(ev-.25,2.1);K.setRGB(.86,.86,.82,T.SRGBColorSpace);quad([P(s-h2-.08,lo-.06,1),P(s+h2+.08,lo-.06,1),P(s+h2+.08,hi+.08,1),P(s-h2-.08,hi+.08,1)]);if(dr)K.setRGB(...[[.35,.16,.12],[.18,.28,.22],[.3,.32,.36]][i%3],T.SRGBColorSpace);else K.setRGB(.13,.17,.2,T.SRGBColorSpace);quad([P(s-h2,lo,2),P(s+h2,lo,2),P(s+h2,hi,2),P(s-h2,hi,2)])}});
  // roof: eaves run out past the wall and the pitch carries on down with them
  const o=t==2?.25:.5,sl=(rg-ev)/d,y=e-(t==2?0:sl*o)+.02,A=w+o,B=d+o,metal=t>0||Math.max(cr,cg,cb)-Math.min(cr,cg,cb)<22,kind=metal?2:1;K.setRGB(cr/255,cg/255,cb/255,T.SRGBColorSpace);const kk=K.clone(),lum=kk.r*.3+kk.g*.59+kk.b*.11;K.copy(kk);if(lum>.55)K.multiplyScalar(.55/lum);
  if(t==2){quad([at(-A,-B,y),at(A,-B,y),at(A,B,y+.12),at(-A,B,y+.12)],[[-A,0],[A,0],[A,2*B],[-A,2*B]],2)}
  else{const h=t==0?Math.max(0,w-d):A,rr=t==0&&w<=d?0:h;quad([at(-A,-B,y),at(A,-B,y),at(rr,0,r),at(-rr,0,r)],[[-A,0],[A,0],[rr,B],[-rr,B]],kind);quad([at(A,B,y),at(-A,B,y),at(-rr,0,r),at(rr,0,r)],[[A,0],[-A,0],[-rr,B],[rr,B]],kind);
   if(t==0){quad([at(A,-B,y),at(A,B,y),at(rr,0,r)],[[-B,0],[B,0],[0,A-rr]],kind);quad([at(-A,B,y),at(-A,-B,y),at(-rr,0,r)],[[B,0],[-B,0],[0,A-rr]],kind)}
   else{K.setRGB(...WALL[wl],T.SRGBColorSpace);for(const s of[-1,1])quad([at(s*w,-d,e),at(s*w,d,e),at(s*w,0,r-.05)])}}
  K.setRGB(.8,.8,.77,T.SRGBColorSpace);const g=[[-A,-B],[A,-B],[A,B],[-A,B]];g.forEach((p,k)=>{if(t==1&&k%2)return;const q=g[(k+1)%4];quad([at(p[0],p[1],y-.16),at(q[0],q[1],y-.16),at(q[0],q[1],y+.02),at(p[0],p[1],y+.02)])})});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('aRf',new T.Float32BufferAttribute(f,3));
 const m=lamb({side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aRf;varying vec3 vRf;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRf=aRf;');
  // courses of tiles, or the ribs of a steel roof, only while they are wide enough on screen to see
  s.fragmentShader='varying vec3 vRf;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(vRf.z>.5){vec2 p=vRf.z<1.5?vRf.yx/vec2(.32,.3):vec2(vRf.x/.19,vRf.y/6.);vec2 w=fwidth(p);float a=1.-smoothstep(.25,.7,w.x);float s=vRf.z<1.5?.72+.42*fract(p.x):.9+.16*sin(p.x*6.2832);if(vRf.z<1.5)s*=mix(1.,.94+.1*step(.5,fract(p.y+.5*step(1.,mod(floor(p.x),2.)))),1.-smoothstep(.2,.6,w.y));diffuseColor.rgb*=mix(1.,s,a);}`)};
 const me=new T.Mesh(g,m);me.frustumCulled=false;G.add(me)}
function club(){const a=-46.5*RAD,O=[200,425],co=Math.cos(a),si=Math.sin(a),at=(u,v)=>[O[0]+u*co-v*si,O[1]+u*si+v*co];let z=0,n=0;for(let u=-36;u<=32;u+=6)for(let v=-12;v<=18;v+=6){z+=gz(...at(u,v));n++}z/=n;const m=new T.Mesh(geo('club'),lamb({side:T.DoubleSide}));m.rotation.y=a;m.position.set(O[0],z+.12,-O[1]);m.frustumCulled=false;G.add(m);
 for(const[u0,u1,v0,v1,h]of[[-37,-1,8.4,18.6,5.6],[-7.4,3.6,1,18.6,5.4],[-7,21.7,-4.2,5.6,5.2],[-17,-7.5,-11.4,7.6,4.4],[-7.5,5,-11.4,-4,3.9],[5,12,-12.5,-4,3.7],[12,22.4,-13.6,-4,4],[22.4,30,-14.1,3.4,3.5],[30,32.7,-8,3.4,3.3],[22,27.6,3.4,9.7,3.5],[4,11.4,5.6,14.9,3.9],[11.4,22,5.4,9.9,3.6],[-10,4,18,21,3.3],[-25.2,-19.4,-8.2,-2.4,2.8]]){const c=at((u0+u1)/2,(v0+v1)/2);markB(...c,a,(u1-u0)/2,(v1-v0)/2,h)}
 const CC=[0xe8e8e6,0xffffff,0xb9bcc0,0x8d1a16,0x26303c,0xd9dad8,0x6f7a86,0xffffff,0x1d1f22,0xc9c4b4];
 inst('car',W.cars.map(([x,y,b],i)=>({p:[x,y],r:b*RAD+(rnd(i*2.3)>.5?Math.PI:0),c:CC[Math.floor(rnd(i*5.1)*10)]})));
 inst('tank',[{p:W.tank}]);markB(W.tank[0],W.tank[1],0,3.6,3.6,2.8);
 // a row of club carts by the bowling-green end of the clubhouse, and one of yours that follows you round
 inst('cart',[0,1,2,3].map(i=>({p:at(-34+i*2.2,-13),r:a+Math.PI/2+.05*i})));own=inst('cart',[{p:[0,0]}])}
// your cart parks near the tee you are playing, off to the side and clear of the line
function cart(h){if(!own)return;const H=C.holes[h],b=C.tees[h][APP.S.tee]||C.tees[h][1],t=dir(b,H.m||H.g);for(const f of[-4,-7,0,-10])for(const o of[4.5,6.5,9])for(const s of[1,-1]){const p=E.pt(b,t,f,s*(b[2]+o));if(!open(p[0],p[1],1.6)||(G.seats||[]).some(q=>D(q.p,p)<3))continue;const m=M4();m.compose(vg(p[0],p[1],0),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2-t+s*.25),new T.Vector3(1,1,1));own.setMatrixAt(0,m);own.instanceMatrix.needsUpdate=true;return}}
// ---------- streets, footpaths, the boundary fence, poles, street signs and the big golf ball ----------
// Street lines are OpenStreetMap's, moved onto the bitumen in the air photo. The fence is the black chain-wire one seen from the street on all four sides
const solid=(g,c)=>{const n=g.attributes.position.count,K=new Float32Array(n*3);for(let i=0;i<n;i++)K.set(c,i*3);g.setAttribute('color',new T.BufferAttribute(K,3));return g};
function streets(){const X=window.STREETS;if(!X)return;
 const seg=(P,st)=>{const o=[];for(let i=0;i+3<P.length;i+=2){const ax=P[i],ay=P[i+1],bx=P[i+2],by=P[i+3],n=Math.max(1,Math.round(Math.hypot(bx-ax,by-ay)/st));for(let k=0;k<n;k++)o.push([ax+(bx-ax)*k/n,ay+(by-ay)*k/n])}o.push([P[P.length-2],P[P.length-1]]);return o};
 const nrm=Q=>Q.map((q,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/L,(b[0]-a[0])/L]});
 const dP=(p,P)=>{let b=1e9;for(let i=0;i+3<P.length;i+=2){const ax=P[i],ay=P[i+1],vx=P[i+2]-ax,vy=P[i+3]-ay,t=cl(((p[0]-ax)*vx+(p[1]-ay)*vy)/(vx*vx+vy*vy||1),0,1);b=Math.min(b,Math.hypot(p[0]-ax-vx*t,p[1]-ay-vy*t))}return b};
 const onRoad=(p,skip)=>X.roads.some(r=>r!==skip&&dP(p,r.p)<r.w/2-.1);
 const v=[],c=[],ix=[],P3=(x,y,h)=>[x,gz(x,y)+h,-y];
 const quad=(a,b,d,e,col)=>{const k=v.length/3;for(const p of[a,b,d,e]){v.push(p[0],p[1],p[2]);c.push(col[0],col[1],col[2])}ix.push(k,k+1,k+2,k,k+2,k+3)};
 const at=(q,n,o)=>[q[0]+n[0]*o,q[1]+n[1]*o];
 const strip=(Q,N,o0,o1,h,col,test)=>{for(let i=0;i<Q.length-1;i++){if(test&&!test(i))continue;const a0=at(Q[i],N[i],o0),b0=at(Q[i+1],N[i+1],o0),b1=at(Q[i+1],N[i+1],o1),a1=at(Q[i],N[i],o1);quad(P3(...a0,h),P3(...b0,h),P3(...b1,h),P3(...a1,h),typeof col=='function'?col(i):col)}};
 const AS=[.062,.063,.068],CO=[.42,.41,.38],KB=[.36,.355,.34],PT=[.62,.62,.6];
 X.roads.forEach((r,ri)=>{const Q=seg(r.p,2.5),N=nrm(Q),w=r.w/2,mid=(i,o)=>at([(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2],N[i],o);strip(Q,N,-w,w,.05,AS);
  if(r.k)for(const s of[-1,1]){const ok=i=>!onRoad(mid(i,s*(w+.1)),r);strip(Q,N,s*w,s*(w+.24),.17,KB,ok);for(let i=0;i<Q.length-1;i++)if(ok(i)){const a=at(Q[i],N[i],s*w),b=at(Q[i+1],N[i+1],s*w);quad(P3(...a,.03),P3(...b,.03),P3(...b,.17),P3(...a,.17),KB.map(q=>q*.8))}}
  if(r.c){const Q2=seg(r.p,3),N2=nrm(Q2);strip(Q2,N2,-.07,.07,.062,PT,i=>i%4<2&&!onRoad([(Q2[i][0]+Q2[i+1][0])/2,(Q2[i][1]+Q2[i+1][1])/2],r))}});
 X.paths.forEach(p=>{const Q=seg(p.p,1.6),N=nrm(Q);strip(Q,N,-p.w/2,p.w/2,.065,i=>CO.map(q=>q*(i%2?1:.94)))});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(v.length).map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);
 const m=lamb({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});m.extensions={derivatives:true};m.onBeforeCompile=s=>{s.uniforms.uSM=U.uSM;s.uniforms.uTS=U.uTS;s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
  // grit in the bitumen up close, and the trees' shade from the same sun map the grass uses
  s.fragmentShader='varying vec3 vWp;uniform sampler2D uSM;uniform float uTS;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float gr=fract(sin(dot(floor(vWp.xz*11.),vec2(12.9898,78.233)))*43758.5453),a=clamp(1.-length(fwidth(vWp.xz))*8.,0.,1.);diffuseColor.rgb*=1.+(gr-.5)*.3*a;vec2 su=vec2((vWp.x+300.5)/600.,(560.5-vWp.z)/1120.);if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.)diffuseColor.rgb*=1.-.5*texture2D(uSM,su).r*uTS;}`)};
 const me=new T.Mesh(g,m);me.frustumCulled=false;G.add(me);
 // the fence: a post every 3 m and mesh between, following the ground
 {const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');x.strokeStyle='#000';x.lineWidth=3;for(const o of[-32,0,32]){x.beginPath();x.moveTo(o,0);x.lineTo(o+32,32);x.moveTo(o+32,0);x.lineTo(o,32);x.stroke()}const tx=new T.CanvasTexture(cv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;
  const fv=[],fu=[],fi=[],posts=[],rl=[];for(const f of X.fence){const Q=seg(f.p,3);let d=0;Q.forEach((q,i)=>{posts.push({p:q});if(!i)return;const a=Q[i-1],L=Math.hypot(q[0]-a[0],q[1]-a[1]),k=fv.length/3,za=gz(a[0],a[1]),zb=gz(q[0],q[1]);fv.push(a[0],za+.04,-a[1],q[0],zb+.04,-q[1],q[0],zb+1.8,-q[1],a[0],za+1.8,-a[1]);fu.push(d/.12,0,(d+L)/.12,0,(d+L)/.12,15,d/.12,15);rl.push(a[0],za+1.8,-a[1],q[0],zb+1.8,-q[1],a[0],za+.06,-a[1],q[0],zb+.06,-q[1]);fi.push(k,k+1,k+2,k,k+2,k+3);d+=L})}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fv,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setIndex(fi);const fm=new T.Mesh(fg,new T.MeshBasicMaterial({map:tx,color:0x1d211d,transparent:true,side:T.DoubleSide,depthWrite:false}));fm.frustumCulled=false;fm.renderOrder=2;G.add(fm);{const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(rl,3));const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:0x101310}));ln.frustumCulled=false;G.add(ln)}
  GE.fpost=solid(new T.CylinderGeometry(.032,.032,1.86,6).translate(0,.93,0),[.012,.014,.012]);inst('fpost',posts,{sh:false})}
 // power poles where the laser survey found them
 GE.pole=solid(new T.CylinderGeometry(.1,.15,9,8).translate(0,4.5,0),[.11,.085,.06]);GE.xarm=solid(new T.BoxGeometry(2.2,.1,.12).translate(0,8.45,0),[.1,.08,.06]);const pl=X.poles.map(([x,y,h],i)=>({p:[x,y],s:h/9,r:rnd(i)*.4}));inst('pole',pl);inst('xarm',pl,{sh:false});
 // street names
 {GE.spost=solid(new T.CylinderGeometry(.03,.03,2.8,6).translate(0,1.4,0),[.3,.31,.32]);inst('spost',X.signs.map(s=>({p:[s[0],s[1]]})));const names=[...new Set(X.signs.flatMap(s=>[s[3],s[5]]))],cv=document.createElement('canvas'),ch=64;cv.width=512;cv.height=ch*names.length;const x=cv.getContext('2d');names.forEach((n,i)=>{x.fillStyle='#f4f4ef';x.fillRect(0,i*ch,512,ch);x.fillStyle='#111';x.font='800 40px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,256,i*ch+ch/2+2,490)});
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const sv=[],su=[],si=[],bl=(p,a,h,n)=>{const d=[Math.sin(a),0,-Math.cos(a)],k0=names.indexOf(n),v0=1-(k0+1)/names.length,v1=1-k0/names.length,o=vg(p[0],p[1]);for(const s of[1,-1]){const k=sv.length/3;for(const[e,t]of[[-s,0],[s,0],[s,1],[-s,1]])sv.push(o.x+d[0]*e*.45,o.y+h+t*.17,o.z+d[2]*e*.45);su.push(0,v0,1,v0,1,v1,0,v1);si.push(k,k+1,k+2,k,k+2,k+3)}};X.signs.forEach(s=>{bl(s,s[2],2.58,s[3]);bl(s,s[4],2.38,s[5])});
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sv,3));sg.setAttribute('uv',new T.Float32BufferAttribute(su,2));sg.setIndex(si);sg.computeVertexNormals();const sm=new T.Mesh(sg,new T.MeshLambertMaterial({map:tx,color:0xc8c8c8}));sm.frustumCulled=false;G.add(sm)}
 // the big golf ball on its pole at the Links Road and George Street corner, with the club's two signs beside it
 if(X.ball){const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');x.fillStyle='#ecece6';x.fillRect(0,0,512,256);const rows=11,rh=256/rows;for(let r=rows;r>=-1;r--){const n=18,w=512/n,cy=r*rh;for(let i=-1;i<=n;i++){const cx=(i+(r%2?.5:0))*w,gr=x.createRadialGradient(cx,cy,2,cx,cy,w*.62);gr.addColorStop(0,'#fbfbf7');gr.addColorStop(.8,'#eeeee8');gr.addColorStop(1,'#bdbdb4');x.fillStyle=gr;x.beginPath();x.ellipse(cx,cy,w*.56,rh*.98,0,0,Math.PI*2);x.fill();x.strokeStyle='#8f8f86';x.lineWidth=1.4;x.beginPath();x.ellipse(cx,cy,w*.56,rh*.98,0,.12,Math.PI-.12);x.stroke()}}
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=T.RepeatWrapping;tx.anisotropy=8;GE.gball=new T.SphereGeometry(.56,32,20);inst('gball',[{p:X.ball,up:3.2}],{mat:new T.MeshLambertMaterial({map:tx,color:0xd6d6d6})});
  GE.gpole=solid(new T.CylinderGeometry(.06,.085,2.62,10).translate(0,1.31,0),[.06,.075,.07]);GE.gcup=solid(new T.CylinderGeometry(.3,.07,.36,16).translate(0,2.72,0),[.06,.075,.07]);inst('gpole',[{p:X.ball}]);inst('gcup',[{p:X.ball}],{sh:false});
  const board=(key,w,h,lines,fs,p,up,ty=.5)=>{const cv=document.createElement('canvas');cv.width=512;cv.height=Math.round(512*h/w);const x=cv.getContext('2d');x.fillStyle='#8792a0';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${fs}px system-ui,sans-serif`;lines.forEach((l,i)=>x.fillText(l,256,cv.height*ty+(i-(lines.length-1)/2)*fs*1.22,470));const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;GE[key]=new T.BoxGeometry(w,h,.12);inst(key,[{p:[p[0],p[1]],r:p[2],up}],{mat:new T.MeshLambertMaterial({map:t,color:0xc4c4c4})})};
  board('bd1',1.7,1.15,['GOLF CLUB','RESTAURANT &','FUNCTION CENTRE'],64,X.board,3.5);board('bd2',1.15,1.78,['GUNNEDAH','GOLF','CLUB'],92,X.club,3.94,.66);
  GE.wpost=solid(new T.CylinderGeometry(.05,.05,4.1,8).translate(0,2.05,0),[.75,.75,.72]);inst('wpost',[{p:[X.board[0],X.board[1]]},{p:[X.club[0],X.club[1]],s:1.18}])}}
// ---------- water ----------
// The surface is worked out per pixel: ripples that run with the wind, the sky and real tree line reflected in them (the reflected ray is stepped
// through the laser canopy, so the trees you see upside down are the ones behind the dam), brown shallows, and rings where a ball or duck breaks it
const DB=[];function shore(){const Wd=600,H=1120,d=new Uint8Array(Wd*H);for(const P of C.dams){const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),b=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];DB.push({P,b});for(let y=Math.floor(b[2]);y<=b[3];y++)for(let x=Math.floor(b[0]);x<=b[1];x++)if(E._.inP(P,x,y)){const k=(y+560)*Wd+x+300;d[k]=Math.min(255,Math.abs(E.pd(P,x,y))*16)}}const t=new T.DataTexture(d,Wd,H,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
function water(){const GZ=E._.GZ,ht=new T.DataTexture(GZ,E._.GW,E._.GH,T.RedFormat,T.FloatType);ht.magFilter=ht.minFilter=T.NearestFilter;ht.needsUpdate=true;
 wm=new T.ShaderMaterial({uniforms:Object.assign({uSh:{value:shore()},uGH:{value:ht},uRip:{value:Array.from({length:6},()=>new T.Vector4(0,0,-99,0))},fogColor:{value:new T.Color()},uFog:{value:new T.Vector2(420,3000)}},U),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,extensions:{derivatives:true},
  vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 vP;uniform sampler2D uSh,uGH;uniform vec3 uSun,uSunC,uWind,uLit,fogColor;uniform float uT,uDay;uniform vec2 uFog;uniform vec4 uRip[6];
${window.FX.NOISE}${window.FX.SKYFN}
float gh(vec2 w){vec2 q=vec2(w.x+300.,560.-w.y);return texelFetch(uGH,ivec2(clamp(q,vec2(0.),vec2(599.,1119.))),0).r;}
float rn(vec2 p){return texture2D(uCT,p).r;}
void main(){vec2 w=vP.xz,uv=vec2((w.x+300.5)/600.,(560.5-w.y)/1120.);float sh=texture2D(uSh,uv).r*16.;vec3 V=cameraPosition-vP;float d=length(V);V/=d;
 float ws=min(uWind.y,9.);vec2 wd=uWind.xz/max(uWind.y,.1),dr=wd*uT*(.12+.05*ws);
 vec2 e=vec2(.0035,0.),a=(w-dr*3.)/9.,b=(mat2(.8,-.6,.6,.8)*w-dr*1.7)/3.1;
 vec2 g=(vec2(rn(a+e)-rn(a-e),rn(a+e.yx)-rn(a-e.yx))+.7*vec2(rn(b+e)-rn(b-e),rn(b+e.yx)-rn(b-e.yx))*mat2(.8,.6,-.6,.8));
 float gust=.45+.9*texture2D(uCT,w/70.-dr/20.).g;g*=(.16+.16*ws)*gust*smoothstep(0.,1.6,sh)/(1.+d*.012);
 // wind ripples as trains of small waves running downwind. A train is kept only where a pixel can still resolve it. What a pixel cannot resolve
 // roughens the surface instead, in bands that drift with the gusts, so from a tee 60 m off the water shows moving ruffled streaks and not a still mirror
 vec2 wn=length(wd)>.5?normalize(wd):vec2(.8,.6),pw=vec2(-wn.y,wn.x);float amp=(.03+.018*ws)*smoothstep(0.,1.2,sh),rgh=0.;
 float gst=.2+.8*smoothstep(.3,.7,texture2D(uCT,vec2(dot(w,wn),dot(w,pw)*2.4)/38.-vec2(uT*(.8+.22*ws)/38.,0.)).g);
 for(int i=0;i<5;i++){float fi=float(i),lam=.3*pow(1.6,fi),an=(fi-2.)*.38+sin(fi*12.9)*.2;vec2 dv=wn*cos(an)+pw*sin(an);float k=6.2832/lam,ph=dot(w,dv)*k-uT*sqrt(9.81*k)*.55+fi*2.1,keep=1.-smoothstep(.9,2.4,fwidth(dot(w,dv))*k),A=amp*gst*(1.-.12*fi);g+=dv*cos(ph)*A*keep;rgh+=A*(1.-keep);}
 for(int i=0;i<6;i++){vec4 r=uRip[i];float t=uT-r.z;if(t<0.||t>7.||r.w<=0.)continue;vec2 q=w-r.xy;float l=length(q)+.001,f=t*1.1,k=exp(-pow((l-f)*1.6,2.))*exp(-t*.55)*r.w;g+=q/l*sin((l-f)*9.)*k*.28;}
 vec3 N=normalize(vec3(-g.x,1.,-g.y)),R=reflect(-V,N);R.y=abs(R.y)+.004;R=normalize(R);
 vec3 rc=waterSky(R,vP);float hit=0.;
 {float hl=length(R.xz);if(hl>.02){vec2 rd=R.xz/hl;float up=R.y/hl,s=1.2,pv=0.;for(int i=0;i<30;i++){vec2 p=w+rd*s;if(p.x<-299.||p.x>299.||p.y<-559.||p.y>559.)break;float y=vP.y+up*s,g0=gh(p);vec4 c=texture2D(uCan,vec2((p.x+300.5)/600.,(560.5-p.y)/1120.));float th=c.r*63.75,tb=c.g*63.75;
   if(y<g0+.15){rc=mix(rc,vec3(.13,.17,.07)*uLit,1.);hit=1.;break;}
   if(th>1.5&&y<g0+th&&y>g0+tb*.8){float n=texture2D(uCT,vec2(p.x+p.y,y)/14.).g,dn=smoothstep(0.,1.6,g0+th-y);vec3 tc=vec3(.055,.085,.035)*(.45+1.3*n)*mix(.7,1.35,clamp((y-g0)/th,0.,1.))*uLit;rc=mix(rc,tc,dn*.93);hit=dn;if(dn>.6)break;}
   s+=max(1.1,s*.13);if(up*s>32.)break;}}}
 {float rg=clamp(rgh*3.2,0.,.8);rc=mix(rc,mix(rc,waterSky(normalize(vec3(R.x,R.y+.45,R.z)),vP),.8),rg);hit*=1.-rg*.6;}
 float fr=.025+.975*pow(1.-max(dot(N,V),0.),5.);vec3 body=mix(vec3(.17,.135,.075),vec3(.035,.05,.035),smoothstep(.2,3.2,sh))*uLit*(.75+.25*cloudS(w+uSun.xz*900.)*-1.+.25);
 vec3 c=mix(body,rc,clamp(fr*1.25,0.,1.));c+=uSunC*(1.-hit)*uDay*(pow(max(dot(R,uSun),0.),700.)*5.+pow(max(dot(R,uSun),0.),90.)*.22);
 float fg=smoothstep(uFog.x,uFog.y,d);gl_FragColor=vec4(mix(c,fogColor,fg),smoothstep(.02,.5,sh));
 #include <colorspace_fragment>
}`});
 C.dams.forEach((d,i)=>{const s=new T.Shape(d.map(p=>new T.Vector2(p[0],p[1]))),m=new T.Mesh(new T.ShapeGeometry(s),wm);m.rotation.x=-Math.PI/2;m.position.y=TERRAIN.water[i]+.05;m.renderOrder=0;G.water.add(m)});reeds()}
const ripple=(x,z,a=1)=>{if(!wm)return;const r=wm.uniforms.uRip.value[rip[0]=(rip[0]+1)%6];r.set(x,z,U.uT.value,a)};
// rushes in clumps along the waterline, thickest where nobody mows
function reeds(){const v=[],n=[],c=[];for(let i=0;i<11;i++){const a=rnd(i)*6.28,r=.05+.3*rnd(i+.4),h=.55+.6*rnd(i+.7),x=Math.cos(a)*r,z=Math.sin(a)*r,b=rnd(i+.2)*6.28,w=.016,ln=.16+.2*rnd(i+.9),t=i%4?0:.12;v.push(x-Math.cos(b)*w,-.15,z-Math.sin(b)*w,x+Math.cos(b)*w,-.15,z+Math.sin(b)*w,x+Math.cos(a)*ln,h,z+Math.sin(a)*ln);for(let k=0;k<3;k++){n.push(0,1,0);c.push(...(k<2?[.07,.10,.03]:t?[.34,.24,.10]:[.24,.29,.09]))}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));GE.reed=g;
 const L=[];C.dams.forEach((P,k)=>{let q=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=D(a,b);for(let s=0;s<l;s+=.55){q++;const u=Math.sin(q*.045+k*2)+Math.sin(q*.017+k)*.8+(rnd(q+k*99)-.5)*.9;if(u<.55)continue;const o=(rnd(q*1.3+k)-.45)*1.1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;L.push({p:[a[0]+(b[0]-a[0])*s/l+nx*o,a[1]+(b[1]-a[1])*s/l+ny*o],r:rnd(q)*6.28,s:.7+.7*rnd(q*2.1)})}})});
 inst('reed',L,{mat:lamb({side:T.DoubleSide}),sh:false})}
// ---------- birds ----------
// Galahs and cockatoos feeding on the open grass, more cockatoos up in the big gums, wood ducks on the dams and their banks.
// They walk and peck until you or your ball come close, then the whole flock goes up and comes down somewhere quieter
const SPOT=[];function birdMat(){const m=lamb({color:0xd8d8d8});m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uLit=U.uLit;
 // light bounced off the grass, so a galah going over still shows pink
 s.fragmentShader='uniform vec3 uLit;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=max(outgoingLight,diffuseColor.rgb*uLit*.8);\n#include <opaque_fragment>');s.vertexShader='attribute float aPart;attribute vec4 aB;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float sd=sign(position.z);
 if(aPart>2.5&&aPart<4.5){float az=abs(position.z),k=max(0.,az-.055);if(aB.x>.5){float fl=sin(uT*aB.y+aB.w*6.28);transformed.y+=k*fl*.95;transformed.z=sd*(.055+k*(1.-.22*abs(fl)));transformed.x-=k*.12*fl;}else{transformed.z=sd*(.05+k*.075);transformed.x=position.x*.62-k*.62-.02;transformed.y=position.y-k*.1+.012;}}
 if(aPart>.5&&aPart<1.5&&aB.z!=0.){float a=-aB.z;vec2 o=vec2(.07,.13),q=position.xy-o;transformed.xy=o+vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);}
 if(aPart>1.5&&aPart<2.5&&(aB.x>.5||aB.y<0.))transformed.y=.12;`)};return m}
function flocks(){for(let i=0,k=0;i<900&&k<46;i++){const x=-262+rnd(i*1.7)*520,y=-505+rnd(i*2.9)*1025;if(!E._.inP(C.edge,x,y)||!open(x,y,6)||E.lieAt([x,y])>1)continue;let g=0;for(let h=1;h<19;h++)if(E.onG(h,[x,y])||D(C.holes[h].g,[x,y])<18)g=1;if(g||SPOT.some(p=>D(p,[x,y])<45))continue;SPOT.push([x,y]);k++}
 const mk=(kind,L)=>{const m=new T.InstancedMesh(geo(kind).clone(),birdMat(),L.length),a=new T.InstancedBufferAttribute(new Float32Array(L.length*4),4);m.geometry.setAttribute('aB',a);m.frustumCulled=false;G.add(m);const z=new T.InstancedMesh(m.geometry,shBird(),L.length);z.instanceMatrix=m.instanceMatrix;z.frustumCulled=false;z.renderOrder=1;if(kind!='cocky2')G.add(z);birds.push({m,a,L,kind});L.forEach((b,i)=>put(birds[birds.length-1],i));m.instanceMatrix.needsUpdate=true};
 let q=0;const grp=(kind,c,n,r,o={})=>{const F={c:c.slice(),k:kind,st:0,...o};return Array.from({length:n},()=>{q++;const a=rnd(q*1.1)*6.28,d=Math.sqrt(rnd(q*2.7))*r;return{F,x:c[0]+Math.cos(a)*d,y:c[1]+Math.sin(a)*d,z:0,a:rnd(q*3.3)*6.28,pk:0,t:rnd(q*5)*4,mv:0,s:.92+.16*rnd(q*7),fl:0,id:q}})};
 const near=(p,n)=>SPOT.map((s,i)=>[D(s,p),i]).sort((a,b)=>a[0]-b[0])[n]?.[1]??0,use=[near([140,60],1),near([-60,-60],2),near([60,-300],1),near([-170,250],1),near([150,380],1),near([-10,430],3)],use2=[near([60,250],2),near([-60,-330],2)];
 mk('galah',use.flatMap((s,i)=>grp('galah',SPOT[s],8+i%3*3,6.5)));
 // up a tree: the tallest gums, a bird or two out on top
 const big=C.trees.map((t,i)=>[E.treeH(i),i]).filter(a=>a[0]>21&&a[1]<C.treeN).sort((a,b)=>b[0]-a[0]).filter((a,i)=>i%5==0).slice(0,9),tr=big.flatMap(([h,i])=>grp('cocky',[C.trees[i][0],C.trees[i][1]],2,1.6,{perch:h,tr:i}));tr.forEach(b=>{const m=C.trees[b.F.tr];b.z=b.F.perch-.9;b.per=1});
 mk('cocky',[...use2.flatMap(s=>grp('cocky',SPOT[s],7,6)),...tr]);
 const du=[];C.dams.slice(0,3).forEach((P,k)=>{const cx=P.reduce((a,p)=>a+p[0],0)/P.length,cy=P.reduce((a,p)=>a+p[1],0)/P.length,L=grp('duck',[cx,cy],k?5:7,Math.min(9,Math.max(3,Math.sqrt(P.length)*2.4)),{dam:k,wet:1}).filter(b=>E._.inP(P,b.x,b.y));du.push(...L);
  // the rest of the family stands about on the bank
  let e=P[Math.floor(P.length*.3)],b=null;for(let r=2;r<7&&!b;r++)for(let a=0;a<6.28&&!b;a+=.4){const p=[e[0]+Math.cos(a)*r,e[1]+Math.sin(a)*r];if(!C.dams.some(q=>E._.inP(q,...p))&&open(p[0],p[1],1.2))b=p}if(b)du.push(...grp('duck',b,6,2.2,{dam:k}).filter(q=>!E._.inP(P,q.x,q.y)))});mk('duck',du)}
const wetZ=b=>b.F.wet?TERRAIN.water[b.F.dam]-gz(b.x,b.y)-.03:0;
function put(S,i){const b=S.L[i],m=put.m??=M4(),q=put.q??=new T.Quaternion(),e=put.e??=new T.Euler(),s=put.s??=new T.Vector3(),g=b.fl?0:gz(b.x,b.y);e.set(0,Math.PI/2-b.a,b.fl?(b.rl||0):0,'YXZ');q.setFromEuler(e);s.setScalar(b.s);m.compose(new T.Vector3(b.x,b.fl?b.z:g+(b.per?b.z:0)+(b.F.wet?wetZ(b)-.07:0),-b.y),q,s);S.m.setMatrixAt(i,m);const a=S.a.array;a[i*4]=b.fl?1:0;a[i*4+1]=b.fl?(S.kind=='duck'?26:17)+b.id%3:b.F.wet?-1:0;a[i*4+2]=b.fl?.25:b.pk;a[i*4+3]=rnd(b.id)}
function lift(S,F,from){if(F.st)return;F.st=1;let c=null;if(F.k=='duck'){const P=C.dams[F.dam===0?0:F.dam];c=F.wet?F.c:[P.reduce((a,p)=>a+p[0],0)/P.length,P.reduce((a,p)=>a+p[1],0)/P.length];F.nw=1}else{const o=SPOT.filter(p=>D(p,F.c)>55&&D(p,F.c)<230&&D(p,from)>70&&!S.L.some(b=>b.F!=F&&D(b.F.c,p)<30));c=o[Math.floor(Math.random()*o.length)]||F.c}
 const g=C.dams[F.dam]&&E._.inP(C.dams[F.dam],...c);F.n=0;for(const b of S.L)if(b.F==F){b.fl=1;b.dl=Math.random()*.9;b.t0=null;const a=Math.random()*6.28,r=Math.random()*(F.k=='duck'?4:6);b.A=[b.x,b.y,gz(b.x,b.y)+(b.per?b.z:0)+(F.wet?wetZ(b):0)];b.B=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r];b.sw=(Math.random()-.5)*26;b.ap=7+Math.random()*7;F.n++}F.to=c;F.wt=F.k=='duck'&&g}
// one step of bird life. who: where you are; ball: where the ball is, if it is moving
function tick(dt,cam,who,ballP,on){if(!birds.length||!G||!G.visible)return false;const now=U.uT.value;let any=false;for(const S of birds){let up=false;const seen=new Set();for(let i=0;i<S.L.length;i++){const b=S.L[i],F=b.F;const dc=Math.hypot(b.x-cam.x,b.y+cam.z);if(!b.fl&&dc>260)continue;
   if(!b.fl&&!F.st){if(on&&!b.per&&!seen.has(F)){const p=[b.x,b.y];if(who&&D(p,who)<(F.wet?9:11)||ballP&&D(p,ballP)<9&&ballP[2]<6){lift(S,F,who||ballP);seen.add(F);continue}}
    if(b.per){if(Math.random()<dt*.15){b.a+=(Math.random()-.5)*2;up=true;put(S,i)}continue}
    b.t-=dt;if(b.t<0){b.mv=Math.random()<(F.wet?.6:.35)?1:0;b.t=b.mv?.6+Math.random()*2.2:1.2+Math.random()*3.5;b.pt=F.wet||Math.random()<.2?0:1.05+Math.random()*.3;if(b.mv){b.na=D([b.x,b.y],F.c)>(F.wet?6:7)?dir([b.x,b.y],F.c):b.a+(Math.random()-.5)*2;if(F.wet&&dc<60)ripple(b.x,-b.y,.22)}}
    if(b.mv){const v=(F.wet?.28:.32)*dt,x=b.x+Math.sin(b.a)*v,y=b.y+Math.cos(b.a)*v,ok=F.wet?E._.inP(C.dams[F.dam],x+Math.sin(b.a),y+Math.cos(b.a)):!C.dams.some(P=>E._.inP(P,x,y));let d=(b.na??b.a)-b.a;d=Math.atan2(Math.sin(d),Math.cos(d));b.a+=d*Math.min(1,dt*3);if(ok){b.x=x;b.y=y}else b.na=b.a+2;b.pk+=((b.F.wet?0:.1)-b.pk)*Math.min(1,dt*8)}else{const w=b.pt?b.pt*(.62+.38*Math.sin(now*7+b.id)):0;b.pk+=(w-b.pk)*Math.min(1,dt*9)}
    up=true;put(S,i)}
   else if(b.fl){b.t0??=now+b.dl;const L=Math.max(18,D(b.A,b.B)),u=cl((now-b.t0)/(L/10.5+1.5),0,1),e=u*u*(3-2*u)*.35+u*.65,t=dir(b.A,b.B),s=Math.sin(u*Math.PI)*b.sw,x=b.A[0]+(b.B[0]-b.A[0])*e+Math.cos(t)*s,y=b.A[1]+(b.B[1]-b.A[1])*e-Math.sin(t)*s,zb=F.wt?TERRAIN.water[F.dam]:gz(...b.B),zz=b.A[2]+(zb-b.A[2])*e+(ss(0,.22,u)*(1-ss(.72,1,u)))*b.ap;if(u>0&&u<1){const na=Math.atan2(x-b.x,y-b.y);if(Math.hypot(x-b.x,y-b.y)>.01){let d=na-b.a;d=Math.atan2(Math.sin(d),Math.cos(d));b.a+=d*Math.min(1,dt*6)}}b.x=x;b.y=y;b.z=u<=0?b.A[2]:Math.max(zz,zb);if(u>=1){b.fl=0;b.pk=0;b.per=0;if(--F.n==0){F.st=0;F.c=F.to;F.wet=F.wt?1:0;for(const q of S.L)if(q.F==F){q.z=0}}if(F.wt){F.wet=1;ripple(b.x,-b.y,.5)}}up=true;any=true;put(S,i)}
  }if(up){S.m.instanceMatrix.needsUpdate=true;S.a.needsUpdate=true}}return any}
window.WORLD3={build(o){T=o.T;sc=o.sc;gz=o.gz;vg=o.vg;U=window.FX.U;G=new T.Group();G.water=o.water;sc.add(G);try{houses();club();tees()}catch(e){console.warn('world',e)}try{streets()}catch(e){console.warn('streets',e)}try{water()}catch(e){console.warn('water',e);wm=null}try{flocks()}catch(e){console.warn('birds',e)}return G},HB,cart,tick,ripple,get water(){return wm},get birds(){return birds},lift:(i,j=0)=>{const S=birds[i],b=S.L[j];lift(S,b.F,[b.x,b.y])},spots:SPOT};
})();
