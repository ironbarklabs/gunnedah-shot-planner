// Sky, sun, clouds, wind and the camera's finish. The scene still draws if any of this fails: every hook falls back to the plain picture.
(function(){
const FX={ok:false,post:true,fly:false},RAD=Math.PI/180,LAT=-30.992,LON=150.2426,BR=[5.8e-6,13.5e-6,33.1e-6],BM=5e-6,HA=8400,cl=(v,a,b)=>v<a?a:v>b?b:v;
let T,rn,sc,light,hemi,dome,rt,ps,pm,pcam,leaves,puffs,grass,perfAt=0,holds=0,pn=0,last=0,gap=33,cost=8,seen=0,beat=16,hold=0,env={wx:0,wz:0,sp:0,rain:0},pf=null,pp=null,V2;
const U=FX.U={uT:{value:0},uWind:{value:null},uSun:{value:null},uSunC:{value:null},uCO:{value:null},uCov:{value:null},uCT:{value:null},uCS:{value:5200},uCH:{value:1400},uCSh:{value:.3},uCan:{value:null},uTS:{value:0},uSM:{value:null},uLit:{value:null},uSea:{value:null},uDay:{value:1},uNK:{value:0},uN0:{value:null},uN1:{value:null},uN2:{value:null},uN3:{value:null},uN4:{value:null}};
// one noise field drives the clouds in the sky and their shadows on the ground, so a shadow sits under its cloud
FX.NOISE=`uniform sampler2D uCT,uCan,uSM;uniform vec2 uCO,uCov;uniform float uCS,uCH,uCSh,uTS;
float cloudD(vec2 xz){return smoothstep(uCov.x,uCov.y,texture2D(uCT,xz/uCS+uCO).r);}
float cloudS(vec2 xz){return smoothstep(uCov.x-.05,uCov.y+.08,texture2D(uCT,xz/uCS+uCO).g);}
`;
// the cloud field is worked out once into a small repeating picture (a 5 km tile), so the sky and the ground each read it with one lookup
const cloudTex=()=>{const N=256,d=new Uint8Array(N*N*4),hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},
 vn=(x,y,P,s)=>{const i=Math.floor(x),k=Math.floor(y),fx=x-i,fy=y-k,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=hash(i%P,k%P,s),b=hash((i+1)%P,k%P,s),c=hash(i%P,(k+1)%P,s),e=hash((i+1)%P,(k+1)%P,s);return(a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v},
 fbm=(x,y,P,s)=>{let a=.5,t=0;for(let o=0;o<4;o++){t+=a*vn(x*P,y*P,P,s+o);P*=2;a*=.5}return t};
 for(let k=0;k<N;k++)for(let i=0;i<N;i++){const f1=fbm(i/N,k/N,4,1),f2=fbm(i/N,k/N,12,9),q=(k*N+i)*4;d[q]=Math.min(255,(f1+.35*f2)/1.35*255);d[q+1]=Math.min(255,(f1+.2)/1.35*255);d[q+3]=255}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};

// where the sun is over Gunnedah at a clock time on a date (NSW time, daylight saving included)
const sunAt=(date,min)=>{const[y,m,d]=date.split('-').map(Number),sun1=(mo)=>{const w=new Date(Date.UTC(y,mo,1)).getUTCDay();return 1+(7-w)%7},md=m*100+d,dst=md>=1000+sun1(9)||md<400+sun1(3),utc=Date.UTC(y,m-1,d)+(min-(dst?660:600))*6e4,n=utc/864e5+2440587.5-2451545,
 L=(280.46+.9856474*n)%360,g=((357.528+.9856003*n)%360)*RAD,lam=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,eps=(23.439-4e-7*n)*RAD,ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)),dec=Math.asin(Math.sin(eps)*Math.sin(lam)),
 ha=((18.697374558+24.06570982441908*n)%24*15+LON)*RAD-ra,la=LAT*RAD,el=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha)),az=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(la)-Math.sin(la)*Math.cos(ha));return{el,az}};
FX.sunAt=sunAt;
const airmass=s=>{s=Math.max(s,0);return 1/(s+.15*Math.pow(93.885-Math.acos(s)/RAD,-1.253))};
// single scattering through a uniform layer of air: the same sum the sky shader does, used here for the haze and light colours
const atmo=(dy,mu,sy)=>{const pr=.0597*(1+mu*mu),g=.76,pmie=.0796*(1-g*g)/Math.pow(1+g*g-2*g*mu,1.5),s=HA*airmass(dy),a=HA*Math.min(airmass(sy),17)*(1-(1-.62)*(1-cl((sy-.04)/.34,0,1)));return BR.map(b=>{const be=b+BM;return 1-Math.exp(-((b*pr+BM*pmie)/be*(1-Math.exp(-be*s))*Math.exp(-be*a)*30)*1.05)})};
// the sky as anything shiny sees it: the same air, without the sun's disc, and one soft layer of cloud
FX.SKYFN=`
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=5e-6;
float am(float c){c=max(c,0.);return 1./(c+.15*pow(93.885-degrees(acos(c)),-1.253));}
float amS(float s,float dy){return min(am(s),17.)*mix(1.,mix(.85,.07,sqrt(clamp(dy*1.15,0.,1.))),1.-smoothstep(.04,.38,s));}
vec3 waterSky(vec3 d,vec3 p){float mu=dot(d,uSun),dy=max(d.y,0.);vec3 be=BR+BM,sT=exp(-be*8400.*amS(uSun.y,dy));float pr=.0597*(1.+mu*mu),g=.76,pm=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
 vec3 c=1.-exp(-((BR*pr+BM*pm)/be*(1.-exp(-be*8400.*am(dy)))*sT*30.)*1.05);if(d.y>.03){float dn=cloudD(p.xz+d.xz*(uCH/d.y));c=mix(c,sT*vec3(.98,.98,.97)*.86,dn*smoothstep(.03,.25,d.y)*.85);}return mix(vec3(.012,.018,.04),c,uDay);}
`;
const SKYF=`uniform vec3 uSun,uCamP;uniform float uDay;varying vec3 vD;
${FX.NOISE}
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=5e-6;
float am(float c){c=max(c,0.);return 1./(c+.15*pow(93.885-degrees(acos(c)),-1.253));}
float amS(float s,float dy){return min(am(s),17.)*mix(1.,mix(.85,.07,sqrt(clamp(dy*1.15,0.,1.))),1.-smoothstep(.04,.38,s));}
void main(){vec3 d=normalize(vD);float mu=dot(d,uSun),dy=max(d.y,0.);vec3 be=BR+BM,ext=exp(-be*8400.*am(dy)),sT=exp(-be*8400.*amS(uSun.y,dy)),sL=exp(-be*8400.*amS(uSun.y,.12)),sD=exp(-be*8400.*min(am(uSun.y),17.));
 float pr=.0597*(1.+mu*mu),g=.76,pm=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
 vec3 c=1.-exp(-((BR*pr+BM*pm)/be*(1.-ext)*sT*30.)*1.05);
 c+=sD*uDay*(smoothstep(.99988,.99996,mu)*6.+pow(max(mu,0.),900.)*.5);
 if(d.y>.015){vec2 xz=uCamP.xz+d.xz*(uCH/d.y);float dn=cloudD(xz);if(dn>.005){float l=cloudD(xz+uSun.xz*260.)+cloudD(xz+uSun.xz*620.),sh=exp(-1.1*l);
   vec3 cc=mix(vec3(.50,.55,.63)*mix(.42,.55+.45*uSun.y,smoothstep(0.,.35,uSun.y)),sL*vec3(1.02,1.,.97),sh)+sL*pow(max(mu,0.),12.)*(1.-dn)*.35;c=mix(c,cc,dn*smoothstep(.015,.2,d.y)*.94);}}
 c=mix(vec3(.012,.018,.04),c,uDay);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const POSTF=`uniform sampler2D tD;uniform vec3 uMB,uTint;uniform float uSat,uCon,uVig;varying vec2 vUv;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(tD,vUv).rgb;
 if(dot(uMB,uMB)>1e-7){vec2 dv=uMB.xy+(vUv-.5)*uMB.z;vec3 a=c;for(int i=1;i<6;i++){a+=texture2D(tD,vUv-dv*float(i)*.2).rgb;}c=a/6.;}   // smear along the way the camera moved this frame
 c=enc(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),uCon)*uTint;vec2 q=vUv-.5;c*=1.-uVig*dot(q,q);c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
// What is drawing this. A games card gets the full picture: sharper than the screen, effects every frame, twice the grass, crisper ground at a low angle.
// If that proves too much the picture is softened first, and only then the extras go
FX.detect=r=>{try{const gl=r.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info'),nm=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):'',pf=window.APP&&APP.S.gfx;FX.gpu=(/(GeForce|Radeon|Arc|Iris|UHD|HD Graphics|Apple|Adreno|Mali)[^,()]*/i.exec(nm)||[nm])[0].replace(/ Direct3D.*| vs_\d.*| OpenGL.*|\/PCIe.*/,'').trim().slice(0,40);const games=/NVIDIA|GeForce|GTX|RTX|Radeon (RX|Pro)|Arc\(TM\) [AB]\d|Apple M\d/i.test(nm)&&!/SwiftShader|llvmpipe|Basic Render/i.test(nm);FX.hi=pf=='high'||pf!='std'&&games&&innerWidth>=900;FX.why=pf=='high'||pf=='std'?'set by you':games?'':'no games card found'}catch(e){FX.hi=false}return FX.hi};
FX.ratio=()=>{const d=Math.min(2,devicePixelRatio||1),px=innerWidth*innerHeight,cap=FX.hi?4.2e6:3.3e6;return FX.soft?Math.max(1,Math.min(d,FX.soft)):FX.hi?Math.max(d>1?1:1,Math.min(Math.max(d,1.5),Math.sqrt(cap/px))):px*d*d>cap?Math.max(1,Math.sqrt(cap/px)):d};
let slowN=0;
FX.init=(T_,rn_,sc_,light_,hemi_)=>{try{T=T_;rn=rn_;sc=sc_;light=light_;hemi=hemi_;V2=new T.Vector2();U.uWind.value=new T.Vector3();U.uSun.value=new T.Vector3(.35,.8,-.48).normalize();U.uSunC.value=new T.Color(1,1,1);U.uLit.value=new T.Vector3(1,1,1);U.uSea.value=new T.Vector3();U.uCO.value=new T.Vector2(3.1,7.7);U.uCov.value=new T.Vector2(.51,.61);U.uCT.value=cloudTex();if(!rn.capabilities.isWebGL2)return;
 // sky dome
 const old=sc.sky;dome=new T.Mesh(new T.SphereGeometry(4000,32,20),new T.ShaderMaterial({uniforms:Object.assign({uCamP:{value:new T.Vector3()}},U),vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYF,side:T.BackSide,depthWrite:false,fog:false}));
 dome.renderOrder=-9;dome.frustumCulled=false;if(old){dome.visible=old.visible;sc.remove(old)}sc.sky=dome;sc.add(dome);
 // leaves on the wind: every leaf's path is worked out on the graphics chip from the clock, nothing is moved by hand
 {const N=460,p=new Float32Array(N*3),a=new Float32Array(N*4);for(let i=0;i<N*3;i++)p[i]=Math.random();for(let i=0;i<N*4;i++)a[i]=Math.random();const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aS',new T.BufferAttribute(a,4));
  leaves=new T.Points(g,new T.ShaderMaterial({uniforms:{uT:U.uT,uWind:U.uWind,uSunC:U.uSunC,uCamP:dome.material.uniforms.uCamP,uPx:{value:600},uAmt:{value:.3}},transparent:true,depthWrite:false,
   vertexShader:`attribute vec4 aS;uniform vec3 uWind,uCamP;uniform float uT,uPx,uAmt;varying float vA,vR,vC;void main(){vec3 B=vec3(70.,24.,70.),p=position*B;float s=.55+aS.x*.8;p.xz+=uWind.xz*uT*s;p.y-=uT*(.35+aS.y*.8);p.x+=sin(uT*(1.+aS.z*2.)+aS.w*6.28)*1.3;p.z+=cos(uT*(.8+aS.x*2.)+aS.y*6.28)*1.3;p=mod(p-uCamP+B*.5,B)-B*.5+uCamP;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;gl_PointSize=clamp(uPx*.075/d,1.5,20.)*(.6+aS.z*.8);vA=step(aS.w,uAmt)*smoothstep(34.,22.,d)*smoothstep(.9,2.6,d);vR=uT*(2.+aS.x*5.)+aS.w*40.;vC=aS.y;}`,
   fragmentShader:`uniform vec3 uSunC;varying float vA,vR,vC;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);float w=.07+.16*abs(cos(vR*.6));if(vA<.5||q.x*q.x/.23+q.y*q.y/(w*w)>1.)discard;gl_FragColor=vec4(mix(vec3(.30,.36,.17),vec3(.47,.36,.2),vC)*(.75+.5*uSunC),1.);\n#include <colorspace_fragment>\n}`}));leaves.frustumCulled=false;leaves.renderOrder=6;sc.add(leaves)}
 // sand, dust, water and turf thrown up where the ball lands
 {const N=180,g=new T.BufferGeometry(),f=(n)=>new T.BufferAttribute(new Float32Array(N*n),n);g.setAttribute('position',f(3));g.setAttribute('aV',f(3));g.setAttribute('aB',f(4));g.setAttribute('aC',f(3));for(let i=0;i<N;i++)g.attributes.aB.setXYZW(i,-99,1,1,1);
  puffs=new T.Points(g,new T.ShaderMaterial({uniforms:{uT:U.uT,uWind:U.uWind,uPx:leaves.material.uniforms.uPx},transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 aV,aC;attribute vec4 aB;uniform vec3 uWind;uniform float uT,uPx;varying vec3 vC;varying float vA;void main(){float t=uT-aB.x,k=t/aB.y;vec3 p=position+aV*t*(1.-.35*k)+vec3(0.,-4.9*t*t*aB.z,0.);p.xz+=uWind.xz*t*(1.-aB.z)*.6;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=(t<0.||k>1.)?vec4(0.,0.,2.,1.):projectionMatrix*mv;gl_PointSize=clamp(uPx*aB.w*(1.+k*(1.-aB.z)*3.)/-mv.z,1.,60.);vA=(1.-k)*(aB.z<.5?.55:1.);vC=aC;}`,
   fragmentShader:`varying vec3 vC;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;gl_FragColor=vec4(vC,vA*(1.-r*r));\n#include <colorspace_fragment>\n}`}));puffs.frustumCulled=false;puffs.renderOrder=7;sc.add(puffs)}
 // the finishing pass: grade, vignette, a touch of blur while the camera chases the ball
 pm=new T.ShaderMaterial({uniforms:{tD:{value:null},uMB:{value:new T.Vector3()},uTint:{value:new T.Vector3(1,1,1)},uSat:{value:1.06},uCon:{value:.12},uVig:{value:.2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:POSTF,depthTest:false,depthWrite:false});
 ps=new T.Scene();const q=new T.Mesh(new T.PlaneGeometry(2,2),pm);q.frustumCulled=false;ps.add(q);pcam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 FX.ok=true;FX.env(1)}catch(e){FX.ok=false;console.warn('fx',e)}};
// wind, sun and cloud for a hole at its tee time
FX.env=h=>{if(!FX.ok)return;try{const S=APP.S,w=ENG.wind(h)||{dir:0,kmh:0},v=w.kmh/3.6,a=(w.dir+180)*RAD;env={wx:Math.sin(a)*v,wz:-Math.cos(a)*v,sp:v,rain:w.rain||0};U.uWind.value.set(env.wx,v,env.wz);
 const date=/^\d{4}-\d\d-\d\d/.test(S.date||'')?S.date.slice(0,10):new Date().toISOString().slice(0,10);// the light you picked, or your own tee time. The planning view always gets good light
 const lt=S.lt,flat=FX.flat,mo=lt&&lt.d||+date.slice(5,7),mn=lt&&lt.m!=null?lt.m:ENG.when(h),dy=lt&&lt.d?`${date.slice(0,4)}-${String(lt.d).padStart(2,'0')}-15`:date;let s=sunAt(dy,mn);if(flat&&!(s.el>25*RAD))s=sunAt(dy,720);if(!lt&&!(s.el>2*RAD))s=sunAt(dy,600);if(s.el<-9*RAD)s.el=-9*RAD;FX.at={date:dy,m:mn,mo};
 const dg=s.el/RAD,sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
 // couch and kikuyu go to straw over winter, more so where nobody waters. A clear winter morning can start white
 const dorm=[0,0,0,0,.06,.28,.62,1,.92,.45,.12,0,0][mo]||0,fr=[0,0,0,0,0,.15,.75,1,.7,.1,0,0,0][mo]*sm(560,430,mn);U.uSea.value.set(flat?0:dorm,flat?0:fr,0);FX.mist=flat?0:fr*.8+.25*sm(7,1,dg)*(mn<720?1:0);
 U.uSun.value.set(Math.sin(s.az)*Math.cos(s.el),Math.sin(s.el),-Math.cos(s.az)*Math.cos(s.el));sunMap();U.uDay.value=sm(-10,1,dg);U.uTS.value=smD?sm(-.5,5,dg):0;const m=airmass(Math.sin(s.el)),tr=BR.map(b=>Math.exp(-(b+BM)*HA*Math.min(m,12))),k=.55+.45*Math.sin(s.el);U.uSunC.value.setRGB(tr[0],tr[1],tr[2]);
 if(light){light.position.copy(U.uSun.value).multiplyScalar(600);light.color.setRGB(tr[0]/tr[0],tr[1]/tr[0],tr[2]/tr[0]);const tR=BR.map(b=>Math.exp(-(b+BM)*HA*1.15)),dk=sm(-1,5,dg)*(.5+.5*Math.min(1,Math.sin(Math.max(0,s.el))/.55)),dl=sm(-8,6,dg),am=[.10,.13,.22].map((n,i)=>(n+(1-n)*dl)*(1+[-.1,0,.14][i]*(1-dk)));light.intensity=2.6*dk;light.color.setRGB(...tr.map((v,i)=>Math.min(1,v/tR[i])));U.uLit.value.set(...tr.map((v,i)=>(.4+.24*(1-dk))*am[i]+.6*dk*Math.min(1.02,v/tR[i])));FX.am=am}
 const hz=[0,1].map(i=>atmo(.035,i?.55:-.35,Math.sin(s.el))),hc=[0,1,2].map(i=>(hz[0][i]+hz[1][i])/2*U.uDay.value+[.012,.018,.04][i]*(1-U.uDay.value));if(sc.fog)sc.fog.color.setRGB(hc[0],hc[1],hc[2]);if(sc.background&&sc.background.isColor)sc.background.setRGB(hc[0],hc[1],hc[2]);
 if(hemi){const z=atmo(1,Math.sin(s.el),Math.sin(s.el));const q=FX.am||[1,1,1];hemi.color.setRGB((.72+z[0]*.5)*q[0],(.76+z[1]*.5)*q[1],(.78+z[2]*.5)*q[2])}FX.lit&&FX.lit(U.uLit.value);
 const cov=cl(.2+env.rain/100*.7,.1,.9),t=.63-(cov-.5)*.42;U.uCov.value.set(t/1.35,(t+.15)/1.35);U.uCSh.value=.24;
 const warm=cl(1-Math.sin(s.el)/.5,0,1);pm.uniforms.uTint.value.set(1+.045*warm,1,1-.07*warm);leaves.material.uniforms.uAmt.value=cl(v/9,.06,1);FX.sun=s}catch(e){console.warn('fx env',e)}};
FX.fy=d=>FX.ok&&env.sp>.4?Math.atan2(-env.wz,env.wx):d;
// the flag: hangs when calm, stands out and ripples down the wind when it blows
FX.flag=g=>{if(!FX.ok||!g.fl)return;const f=g.fl;f.geometry.dispose();f.geometry=new T.PlaneGeometry(1.9,1.2,14,6);f.material.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uWind=U.uWind;s.vertexShader='uniform float uT;uniform vec3 uWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fx=(position.x+.95)/1.9,fa=uWind.y;transformed.z+=sin(fx*7.-uT*(4.+fa*1.3)+position.y*2.)*fx*(.04+.03*min(fa,8.));transformed.y-=fx*fx*max(0.,.95-fa*.24);transformed.x-=fx*max(0.,.5-fa*.13);')};f.material.needsUpdate=true};
// close-up relief for the ground: the normal maps that go with the five detail tiles
FX.maps=done=>{if(!FX.ok||U.uN0.value||FX.mapsOn)return;FX.mapsOn=1;let n=0;for(let i=0;i<1;i++)(async()=>{const b=await(await fetch('gn.jpg')).blob(),im=new Image();im.src=URL.createObjectURL(b);await im.decode();const x=new T.Texture(im);x.wrapS=x.wrapT=T.RepeatWrapping;x.colorSpace=T.NoColorSpace;x.anisotropy=Math.min(4,rn.capabilities.getMaxAnisotropy());x.needsUpdate=true;U['uN'+i].value=x;if(++n==1){U.uNK.value=1;done&&done()}})().catch(()=>{})};
// Hex tiling (Heitz and Neyret, in Mikkelsen's practical form): the ground grain is read three times from randomly shifted copies and blended,
// so a small scanned patch can cover the course without the eye finding the repeat
FX.HEX=`vec2 hx2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec3 hexT(sampler2D t,vec2 uv){vec2 dx=dFdx(uv),dy=dFdy(uv),sk=mat2(1.,0.,-.57735027,1.15470054)*uv*2.2,b=floor(sk),f=fract(sk);float tz=1.-f.x-f.y;vec2 a1,a2,a3;vec3 w;
 if(tz>0.){w=vec3(tz,f.y,f.x);a1=b;a2=b+vec2(0.,1.);a3=b+vec2(1.,0.);}else{w=vec3(-tz,1.-f.y,1.-f.x);a1=b+vec2(1.);a2=b+vec2(1.,0.);a3=b+vec2(0.,1.);}
 w=w*w*w;w/=w.x+w.y+w.z;return (textureGrad(t,uv+hx2(a1),dx,dy).rgb*w.x+textureGrad(t,uv+hx2(a2),dx,dy).rgb*w.y+textureGrad(t,uv+hx2(a3),dx,dy).rgb*w.z-.5)*1.5+.5;}
`;
// ---- things built from the course data: tree shadows and grass ----
// The 2011 photo carries its own shadows. Matching them against the lidar canopy puts that flight at about 11:20 am: sun 61 degrees up, bearing 46.
// So the ground is relit: the old shadow is lifted where the canopy says it fell, and a new one is laid where today's sun puts it.
// The shadow of every crown is laid out once for the sun's position (sunMap), so a pixel only has to look it up.
FX.SHADE=`{float gdS=distance(vGW,cameraPosition);if(uTS>0.&&gdS<900.){vec2 su=vec2((vGW.x+300.5)/600.,(560.5-vGW.z)/1120.);float sn=texture2D(uSM,su).r,so=texture2D(uCan,su).b*(1.-uCK);diffuseColor.rgb*=mix(1.,(1.-mix(.38,.5,uCK)*sn)/(1.-.3*so),(1.-smoothstep(700.,900.,gdS))*uTS);}}`;
let smK='',smD=null;function sunMap(){if(!smD||!U.uSun.value)return;const v=U.uSun.value,h=Math.hypot(v.x,v.z)||1e-4,tn=Math.max(.3,v.y/h),dx=-v.x/h,dy=v.z/h,k=[tn.toFixed(2),dx.toFixed(2),dy.toFixed(2)].join();if(k==smK)return;smK=k;const{TH,TB,GW,GH}=smD,a=new Float32Array(GW*GH),b=new Float32Array(GW*GH);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const q=j*GW+i,t=TH[q];if(t<1.5)continue;const s1=t/tn,s0=Math.min(s1-.5,Math.max(0,(TB[q]-1)/tn));for(let s=s0;s<=s1;s+=1){const x=Math.round(i+dx*s),y=Math.round(j+dy*s);if(x<0||y<0||x>=GW||y>=GH)continue;const w=Math.min(1,(t-s*tn)/2.5+.25),p=y*GW+x;if(w>a[p])a[p]=w}}
 // the sun is not a point: soften the edge
 const K=[.06,.24,.4,.24,.06];for(let j=0;j<GH;j++)for(let i=2;i<GW-2;i++){const q=j*GW+i;b[q]=a[q-2]*K[0]+a[q-1]*K[1]+a[q]*K[2]+a[q+1]*K[3]+a[q+2]*K[4]}const d=new Uint8Array(GW*GH);for(let j=2;j<GH-2;j++)for(let i=0;i<GW;i++){const q=j*GW+i;d[q]=255*(b[q-2*GW]*K[0]+b[q-GW]*K[1]+b[q]*K[2]+b[q+GW]*K[3]+b[q+2*GW]*K[4])}
 const t=new T.DataTexture(d,GW,GH,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.uSM.value?.dispose();U.uSM.value=t}
FX.world=(E,cls,redraw)=>{if(!FX.ok||FX.wd)return;FX.wd=1;try{const{TH,TB,GW,GH,GZ}=E._,d=new Uint8Array(GW*GH*4),el=61*RAD,az=46*RAD,sx=Math.sin(az),sy=Math.cos(az),tn=Math.tan(el),SS=[1.5,3,5,8,12,17,23,31];
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i;let m=0;for(const s of SS){const x=Math.round(i+sx*s),y=Math.round(j+sy*s);if(x<0||y<0||x>=GW||y>=GH)continue;const q=y*GW+x,v=(TH[q]-s*tn)/2.5;if(v>m&&TB[q]<s*tn+1)m=v}d[k*4]=Math.min(255,TH[k]*4);d[k*4+1]=Math.min(255,TB[k]*4);d[k*4+2]=Math.min(1,m)*255;d[k*4+3]=255}
 const ct=new T.DataTexture(d,GW,GH,T.RGBAFormat);ct.magFilter=ct.minFilter=T.LinearFilter;ct.needsUpdate=true;U.uCan.value=ct;{const B=window.WORLD3&&WORLD3.HB;if(B&&B.size){const a=Float32Array.from(TH),b=Float32Array.from(TB);for(const[k,h]of B)if(h>a[k]){a[k]=h;b[k]=0}smD={TH:a,TB:b,GW,GH}}else smD={TH,TB,GW,GH}}smK='';sunMap();U.uTS.value=1;FX.env(APP.S.h);
 const ht=new T.DataTexture(GZ,GW,GH,T.RedFormat,T.FloatType);ht.magFilter=ht.minFilter=T.NearestFilter;ht.needsUpdate=true;
 // Grass near the eye, in three lots: dense tufts at your feet in the rough, a lighter lot out to 14 m, and a short mown pile on fairways and tees.
 // Each lot is a tile of tufts that stays put in the world and wraps round the camera. After the procedural-grass skill (CK42BB, MIT): tapered blades
 // that curve, lean with their clump, are dark at the root and thin enough at the tip to let the sun through. Each takes the colour of the photo under it
 const tufts=(N,TILE,nb,kind,hole)=>{const lawn=kind=='lawn',far=kind=='far',g=new T.InstancedBufferGeometry(),P=[],B=[],I=[];for(let b=0;b<nb;b++){const a=b/nb*6.283+Math.random()*1.2,q=Math.sqrt((b+.3)/nb),k=P.length/3,e=[Math.sin(a)*q,Math.cos(a)*q,(b*.618)%1,Math.random()];if(kind=='near'){P.push(-1,0,0,1,0,0,-.74,.52,0,.74,.52,0,0,1,0);I.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);for(let v=0;v<5;v++)B.push(...e)}else{P.push(-1,0,0,1,0,0,0,1,0);I.push(k,k+1,k+2);for(let v=0;v<3;v++)B.push(...e)}}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aB',new T.Float32BufferAttribute(B,4));g.setIndex(I);const r=new Float32Array(N*4),n=Math.ceil(Math.sqrt(N));for(let i=0;i<N;i++){r[i*4]=((i%n)+Math.random())/n*TILE;r[i*4+1]=(Math.floor(i/n)+Math.random())/n*TILE;r[i*4+2]=Math.random();r[i*4+3]=Math.random()}for(let i=N-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));for(let a=0;a<4;a++){const v=r[i*4+a];r[i*4+a]=r[j*4+a];r[j*4+a]=v}}g.setAttribute('aR',new T.InstancedBufferAttribute(r,4));g.instanceCount=g.full=N;const R=TILE/2;
  const m=new T.ShaderMaterial({uniforms:{uH:{value:ht},uCls:cls,uTint:gTint,uCamP:dome.material.uniforms.uCamP,uWind:U.uWind,uT:U.uT,uSun:U.uSun,uLit:U.uLit,uSea:U.uSea,uSM:U.uSM,uTS:U.uTS},side:T.DoubleSide,
  vertexShader:`uniform sampler2D uH,uCls,uTint,uSM;uniform vec3 uCamP,uWind,uSun,uLit,uSea;uniform float uT,uTS;attribute vec4 aR,aB;varying vec3 vC;
float gh(vec2 w){vec2 f=vec2(w.x+300.,560.-w.y),i=floor(f),t=f-i;ivec2 q=ivec2(clamp(i,vec2(0.),vec2(598.,1118.)));float a=texelFetch(uH,q,0).r,b=texelFetch(uH,q+ivec2(1,0),0).r,c=texelFetch(uH,q+ivec2(0,1),0).r,d=texelFetch(uH,q+ivec2(1,1),0).r;return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 w=uCamP.xz+mod(aR.xy-uCamP.xz+${R.toFixed(1)},${TILE.toFixed(1)})-${R.toFixed(1)};float d=distance(w,uCamP.xz);vec2 uv=vec2((w.x+300.5)/600.,(560.5-w.y)/1120.);vec4 c=texture2D(uCls,uv);
 float on=${lawn?'smoothstep(.45,.9,c.r)*(1.-min(1.,(c.g+c.b+c.a)*3.))':'smoothstep(.25,.8,1.-c.r-c.g-c.b-c.a)'}*smoothstep(${R.toFixed(1)},${(R*.66).toFixed(1)},d)${hole?`*smoothstep(${(hole*.6).toFixed(1)},${hole.toFixed(1)},d)`:''},t=position.y,pt=vn(w*.5),p2=vn(w*2.3+9.);
 float hh=on*${lawn?'(.012+.01*aB.w)*(.85+.3*pt)':'(.045+.13*pt*p2+.045*aR.w)*(.6+.6*aB.w)'};
 float an=(aB.z+aR.z)*6.283,ph=dot(w,vec2(.7,.9))+aR.z*3.;vec2 o=aB.xy*${lawn?'.036':far?'.085':'.05'},fd=normalize(aB.xy+vec2(cos(an),sin(an))*.7),sd=vec2(-fd.y,fd.x);
 float wd=${lawn?'.0026*(1.+d*.32)':far?'.0062*(1.+d*.1)':'.0030*(1.+d*.22)'}*(.8+.4*aB.w);vec3 p=vec3(w.x+o.x,gh(w)-.006,w.y+o.y);p.xz+=sd*position.x*wd;
 float cv=.3+.6*aB.z;vec2 bd=fd*cv+uWind.xz*(.014+.011*sin(uT*2.3+ph))${lawn?'*.4':''}+uWind.y*.012*vec2(sin(uT*7.+ph*3.),cos(uT*6.+ph*2.));p.xz+=bd*hh*t*t;p.y+=hh*t*(1.-.25*cv*t);
 vec3 tc=texture2D(uTint,uv).rgb*vec3(.97,1.1,.73);tc=mix(tc,dot(tc,vec3(.3,.59,.11))*vec3(1.75,1.32,.62),uSea.x*.8);tc=mix(tc,vec3(.72,.80,.86),uSea.y*.75);
 ${lawn?'':'tc=mix(tc,dot(tc,vec3(.33))*vec3(1.6,1.45,.8),step(.86,fract(aB.w*7.+aR.w))*.55*(1.-uSea.y));'}
 vec3 V=normalize(p-uCamP);float bk=pow(max(0.,dot(V,uSun)),3.)*t,sh=1.-.45*texture2D(uSM,uv).r*uTS;
 vC=tc*(mix(${lawn?'.7,1.2':'.5,1.22'},t)+.3*(aB.w-.5)+.14*(aR.z-.5)+${lawn?'.3':'.7'}*bk)*(.88+.26*pt)*sh*1.05*uLit;gl_Position=hh<.004?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\n#include <colorspace_fragment>\n}`});const o=new T.Mesh(g,m);o.frustumCulled=false;return o};
 const gTint={value:null},q=FX.hi?1:innerWidth<900?.28:.5;grass=new T.Group();grass.add(tufts(Math.round(15000*q),9,8,'near'),tufts(Math.round(26000*q),28,7,'far',4.2),tufts(Math.round(30000*q),13,9,'lawn'));grass.visible=false;sc.add(grass);
 (async()=>{const b=await(await fetch('clean.webp')).blob(),im=new Image();im.src=URL.createObjectURL(b);await im.decode();const x=new T.Texture(im);x.colorSpace=T.SRGBColorSpace;x.magFilter=x.minFilter=T.LinearFilter;x.generateMipmaps=false;x.needsUpdate=true;gTint.value=x;grass.ready=1;redraw&&redraw()})().catch(()=>{});redraw&&redraw()}catch(e){console.warn('fx world',e)}};
let thinN=0,gq=1;
const KIND={cup:[28,[1,.86,.32],3.4,1,.05,1.2],sand:[30,[.86,.78,.6],4.6,1,.05,.9],bare:[18,[.62,.5,.38],1.6,.12,.16,1.7],water:[34,[.9,.95,1],5.4,1,.045,1],fairway:[10,[.3,.38,.16],2.4,1,.04,.7],rough:[12,[.33,.38,.18],2.6,1,.045,.7],tee:[8,[.3,.38,.16],2.2,1,.04,.6]};
FX.puff=(kind,p,dir)=>{const K=KIND[kind];if(!FX.ok||!K||!p)return;const g=puffs.geometry.attributes,N=g.aB.count;for(let i=0;i<K[0];i++){const k=pn++%N,a=Math.random()*6.283,r=Math.random(),up=K[2]*(.45+.55*Math.random()),sp=K[2]*.35*r;g.position.setXYZ(k,p.x,p.y+.05,p.z);g.aV.setXYZ(k,Math.cos(a)*sp+(dir?dir.x*K[2]*.5:0),up*K[3]+(1-K[3])*.6,Math.sin(a)*sp+(dir?dir.z*K[2]*.5:0));g.aB.setXYZW(k,U.uT.value,K[5]*(.6+.4*Math.random()),K[3],K[4]*(.6+.8*Math.random()));const s=.8+.4*Math.random();g.aC.setXYZ(k,K[1][0]*s,K[1][1]*s,K[1][2]*s)}for(const k of['position','aV','aB','aC'])g[k].needsUpdate=true};
// advance the clock. Returns true when the picture should be drawn again (about 30 times a second)
FX.tick=now=>{if(!FX.ok||(window.APP&&APP.S.fx===false))return false;{const d=Math.min(2000,now-seen);seen=now;beat=beat*.85+d*.15;gap=beat>45?cl(beat*2.2,100,900):FX.hi?0:33;if(FX.hi&&now>hold){slowN=beat>24?slowN+d:Math.max(0,slowN-2*d);if(slowN>6000){slowN=0;if(rn.getPixelRatio()>1.02){FX.soft=Math.max(1,rn.getPixelRatio()*.8);FX.note='picture softened to hold the frame rate'}else{FX.hi=false;FX.note='extras off to hold the frame rate'}FX.onq&&FX.onq()}}// too slow for a few seconds running: thin the grass, a third at a time, down to a quarter
 if(grass&&grass.visible&&!FX.keep){thinN=beat>40?thinN+Math.min(200,beat):Math.max(0,thinN-60);if(thinN>4000&&gq>.28){thinN=0;gq*=.67;for(const o of grass.children)o.geometry.instanceCount=Math.round(o.geometry.full*gq)}}
 if(beat>240){hold=now+5000;beat=60;holds++}if(now-perfAt>15000&&now>hold){if(perfAt){try{const gl=rn.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info'),P={fps:Math.round(1000/beat),q:FX.hi?'high':'std',holds,dpr:+rn.getPixelRatio().toFixed(2),w:innerWidth,h:innerHeight,gpu:x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0,60):'',at:new Date().toISOString().slice(0,16)},o=APP.S.perf;if(!o||Math.abs(o.fps-P.fps)>4||o.holds!=P.holds){APP.S.perf=P;APP.save()}}catch(e){}}perfAt=now}}if(now<hold||now-last<gap)return false;const dt=Math.min(.1,(now-last)/1000);last=now;U.uT.value+=dt;U.uCO.value.x-=env.wx*2.4*dt/U.uCS.value;U.uCO.value.y-=env.wz*2.4*dt/U.uCS.value;try{FX.live&&FX.live(dt)}catch(e){FX.live=null;console.warn('live',e)}return true};
FX.render=(r,s,c)=>{if(FX.pre)FX.pre(r,c);{const w=window.WORLD3&&WORLD3.water;if(w&&s.fog){w.uniforms.fogColor.value.copy(s.fog.color);w.uniforms.uFog.value.set(s.fog.near,s.fog.far)}}if(!FX.ok){r.render(s,c);return}const t0=performance.now();try{dome.position.copy(c.position);dome.material.uniforms.uCamP.value.copy(c.position);r.getDrawingBufferSize(V2);leaves.material.uniforms.uPx.value=V2.y*c.projectionMatrix.elements[5]*.5;leaves.visible=puffs.visible=!(window.APP&&APP.S.fx===false);if(grass)grass.visible=!!grass.ready&&!FX.bald&&dome.visible&&c.position.y-ENG.gz(c.position.x,-c.position.z)<45;
 if(!FX.post||!leaves.visible){r.render(s,c);cost=cost*.8+(performance.now()-t0)*.2;FX.ms=cost;return}if(!rt||rt.width!=V2.x||rt.height!=V2.y){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(V2.x,V2.y,{samples:r.getPixelRatio()>1.5?2:4});rt.texture.colorSpace=T.SRGBColorSpace;pm.uniforms.tD.value=rt.texture}
 r.setRenderTarget(rt);r.render(s,c);r.setRenderTarget(null);r.render(ps,pcam);cost=cost*.8+(performance.now()-t0)*.2;FX.ms=cost}catch(e){console.warn('fx render',e);FX.post=false;r.setRenderTarget(null);r.render(s,c)}};
FX.dbg=()=>({gq,grass:grass&&[!!grass.ready,grass.visible],ts:U.uTS.value});
window.FX=FX})();
