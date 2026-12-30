// The two pictures on each shot card. Landing: the spot from above with 100 simulated shots on it. Side: the ball's height against the trees.
window.CARDS=(()=>{
const E=ENG,C=COURSE,{D,dir,RAD}=E,_=E._,W=360,INK='#0e2016';
// outcome colours, the same in the picture, the bar and the key
const KL=[['g','Green','#0d8a50'],['f','Fairway','#0d8a50'],['r','Rough','#c89200'],['t','Trees','#cb2d2a'],['w','Water or out','#2f7fe0']],COL=Object.fromEntries(KL.map(k=>[k[0],k[2]]));
const seeded=(z,f)=>{const keep=Math.random;Math.random=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};try{return f()}finally{Math.random=keep}};
const FR='#7cc79d';
// whole-number shares that add to 100
const shares=(l,Z)=>{const g=l.fin?Z.gr:0,f=Math.max(0,Z.fw-g),t=Z.tr,w=Z.wa,v={g,f,r:Math.max(0,1-g-f-t-w),t,w},s=Object.values(v).reduce((a,b)=>a+b,0)||1,K=Object.keys(v),n={};let left=100;for(const k of K){n[k]=Math.floor(v[k]/s*100);left-=n[k]}K.sort((a,b)=>v[b]/s*100%1-v[a]/s*100%1).slice(0,left).forEach(k=>n[k]++);return n};
// 100 finishing spots, as many of each kind as the shares say
function dots(h,l,lie,n){const b=l.aim||l.b,P={g:[],f:[],r:[],t:[],w:[]};seeded(h*131+Math.round(l.d),()=>{for(let i=0;i<420;i++){const s=E.swing(h,l.a,b,l.c,l.fin,l.o,E.LM[lie]),p=[s.p[0],s.p[1]],y=E.lieAt(p),k=s.res=='water'||s.res=='out'?'w':s.res!='tree'&&E.onG(h,p)?(l.fin?'g':'f'):s.res=='tree'||y==4||s.res=='building'?'t':y==0?'f':'r';P[k].push(p)}});const o=[];for(const k of['r','f','g','t','w'])for(const p of P[k].slice(0,n[k]))o.push([k,p]);return o}
const tag=(x,y,s,a='middle',c='#fff')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="hl" fill="${c}">${s}</text>`;
function land(h,l,lie,n){const H=216,b=l.aim||l.b,t=dir(l.a,b),st=Math.sin(t),ct=Math.cos(t),S=E.S(),sl=Math.max(4,l.d*Math.tan(l.c.sp*S.spr*RAD)),hw=Math.min(105,Math.max(l.fin?24:42,sl*2.35,Math.min(l.c.sd,l.d*.09)*S.spr*2.1*W/H)),k=W/2/hw,cy=H*(l.fin?.5:.44),fv=p=>[(p[0]-b[0])*ct-(p[1]-b[1])*st,(p[0]-b[0])*st+(p[1]-b[1])*ct],P=p=>{const q=fv(p);return[W/2+q[0]*k,cy-q[1]*k]},pg=Q=>Q.map(p=>P(p).map(v=>v.toFixed(1)).join()).join(' ');
 // the air photo, turned so the shot runs up the page
 let o='';const f=k/4.36,R=Math.hypot(W/2,H*.6)/k;for(let i=0;i<4;i++){const y1=545-i*1172/4.36;if(b[1]-R>y1||b[1]+R<y1-1172/4.36)continue;const q=P([-285,y1]);o+=`<image href="photo${i}.webp" width="2436" height="1173" preserveAspectRatio="none" transform="matrix(${[f*ct,-f*st,f*st,f*ct,q[0],q[1]].map(v=>v.toFixed(5)).join(' ')})"/>`}
 const F=C.fw[h];if(F&&!l.fin)o+=`<polygon points="${pg([...F.L,...F.R.slice().reverse()])}" fill="#8dffb0" fill-opacity=".13" stroke="#b9ffd0" stroke-width="1.8"/>`;
 const G=E.greenPts(h),pin=E.pin(h),gc=P(pin);if(gc[1]>-40)o+=`<polygon points="${pg(G)}" fill="#d9ff7a" fill-opacity=".16" stroke="#e8ff9a" stroke-width="1.8"/>`;
 // left and right of the aim point
 const step=hw>62?20:hw>34?20:10;let lab='';for(const s of[-1,1]){const x=W/2+s*step*k;o+=`<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#fff" stroke-opacity=".55" stroke-dasharray="2 5"/>`;lab+=tag(x+s*4,14,`${step} m ${s<0?'left':'right'}`,s<0?'end':'start')}
 // where they finish. Any stopped before the picture starts are counted at the bottom edge
 let short=0;for(const[c,p]of dots(h,l,lie,n)){const q=P(p);if(q[1]>H-3&&fv(p)[1]<0){short++;continue}o+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.6" fill="${n.g&&c=='f'?FR:COL[c]}" stroke="#fff" stroke-width="1.1"/>`}
 o+=`<path d="M${W/2-9} ${cy}h18M${W/2} ${cy-9}v18" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${W/2-9} ${cy}h18M${W/2} ${cy-9}v18" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`+(l.fin?'':tag(W/2+14,cy+4,'aim','start'));
 if(gc[1]>8&&gc[1]<H&&gc[0]>6&&gc[0]<W-6)o+=`<path d="M${gc[0]} ${gc[1]}v-24" stroke="#fff" stroke-width="2.2"/><path d="M${gc[0]} ${gc[1]-24}l14 5-14 5Z" fill="#e02b20" stroke="#fff"/>`;
 o+=lab;if(short)o+=`<rect x="6" y="${H-25}" width="${short>9?146:140}" height="19" rx="9.5" fill="${INK}" fill-opacity=".82"/><text x="16" y="${H-11}" fill="#fff" class="st">${short} finish short of here</text>`;
 return`<svg class="pic" viewBox="0 0 ${W} ${H}" role="img" aria-label="Landing spot from above with 100 simulated shots: ${KL.filter(q=>n[q[0]]).map(q=>`${n[q[0]]} ${q[1].toLowerCase()}`).join(', ')}">${o}</svg>`}
// the shares as one bar with its key underneath
const bar=n=>{const L=KL.filter(q=>n[q[0]]).map(q=>n.g&&q[0]=='f'?['f','Fringe',FR]:q);return`<div class="bar100">${L.map(q=>`<i style="flex:${n[q[0]]};background:${q[2]}"></i>`).join('')}</div><div class="key">${L.map(q=>`<span><i style="background:${q[2]}"></i><b>${n[q[0]]}</b> ${q[1].toLowerCase()}</span>`).join('')}</div>`};
// ---- side view ----
function side(h,l,i){const H=196,g=160,S=E.S(),mx=Math.max(l.d,30),N=72,za=E.gz(...l.a),at=s=>E.pt(l.a,l.t,s,E.bend(l.o,l.Cd,Math.min(s,l.Cd))),Gd=[],Pt=[];for(let j=0;j<=N;j++){const p=at(mx*j/N);Pt.push(p);Gd.push(E.gz(p[0],p[1])-za)}
 const lo=Math.min(...Gd),hi=Math.max(...Gd),ti=l.ti,top=Math.max(18,l.f.A*1.22,hi+8,...(ti?[ti.T*1.12+E.gz(...ti.p)-za]:[]))-lo,X=s=>16+s/mx*(W-32),Y=z=>g-(z-lo)/top*(g-26),sc=Math.tan(l.c.sp*S.spr*RAD),wd=2/mx*(W-32)+.5;let near='',on='';const T0=[];
 for(let s=3;s<mx-1;s+=2){const m=at(s),z=E.gz(...m)-za;let h1=0,h0=0,b0=0;for(let q=-1;q<=1;q+=.25){const p=E.pt(l.a,l.t,s,E.bend(l.o,l.Cd,Math.min(s,l.Cd))+q*s*sc),t=E.th(p[0],p[1]);if(!t)continue;if(q==0){h0=t;b0=E.tb(p[0],p[1])}const u=t+E.gz(p[0],p[1])-za-z;if(u>h1)h1=u}T0.push([s,h0]);
  const r=(z1,z2)=>`<rect x="${(X(s)-wd/2).toFixed(1)}" y="${Y(z2).toFixed(1)}" width="${wd.toFixed(1)}" height="${Math.max(0,Y(z1)-Y(z2)).toFixed(1)}" rx="1"/>`;if(h1)near+=r(z,z+h1);if(h0){on+=r(z+b0,z+h0);if(b0>1)on+=`<rect x="${(X(s)-.6).toFixed(1)}" y="${Y(z+b0).toFixed(1)}" width="1.2" height="${(Y(z)-Y(z+b0)).toFixed(1)}"/>`}}
 // ground, coloured by what the line crosses
 const GC=['#6fb356','#8a9a4e','#b98d5c','#ecd79a','#5d8a45'];let gd='';for(let j=0;j<N;j++){const p=Pt[j],kx=_.idx(p[0],p[1]),w=kx>=0&&_.R[kx]==2,c=w?'#3f8fd0':j>N-6&&l.fin&&E.onG(h,p)?'#8fd86a':GC[E.lieAt(p)]||GC[1],x0=X(mx*j/N),x1=X(mx*(j+1)/N)+.6;gd+=`<path d="M${(j?x0:0).toFixed(1)} ${H}V${Y(Gd[j]).toFixed(1)}L${(j==N-1?W:x1).toFixed(1)} ${Y(Gd[j+1]).toFixed(1)}V${H}Z" fill="${c}"/>`}
 let P='';for(let j=0;j<=48;j++){const s=l.Cd*j/48;P+=`${X(s).toFixed(1)},${Y(E.hgt(l.f,s)).toFixed(1)} `}
 let o=`<rect width="${W}" height="${H}" fill="url(#sky${i})"/><g fill="#6d9c74" opacity=".5">${near}</g><g fill="#1d5a32">${on}</g>${gd}`;
 for(let s=50;X(s)<X(mx)-54;s+=50)o+=`<path d="M${X(s)} ${H-24}v5" stroke="#fff" stroke-width="1.5"/>`+tag(X(s),H-7,s);
 o+=`<polyline points="${P}" fill="none" stroke="#fff" stroke-width="5.5" stroke-linejoin="round"/><polyline points="${P}" fill="none" stroke="#d8430b" stroke-width="2.8" stroke-linejoin="round"/>`;
 const zb=Gd[N],xl=X(l.Cd),yl=Y(E.hgt(l.f,l.Cd));if(l.d-l.Cd>2)o+=`<line x1="${xl}" y1="${yl}" x2="${X(l.d)}" y2="${Y(zb)}" stroke="#d8430b" stroke-width="2.6" stroke-dasharray="1.5 5" stroke-linecap="round"/>`;
 // you, the top of the flight, the finish
 const a0=Y(0);o+=`<circle cx="${X(0)}" cy="${a0}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`+tag(X(0)-9,H-7,'You','start');
 if(l.fin)o+=`<path d="M${X(l.d)} ${Y(zb)}v-26" stroke="${INK}" stroke-width="2"/><path d="M${X(l.d)} ${Y(zb)-26}l-13 4.5 13 4.5Z" fill="#e02b20"/>`;else o+=`<circle cx="${X(l.d)}" cy="${Y(zb)}" r="4.5" fill="#d8430b" stroke="#fff" stroke-width="1.8"/>`;
 o+=tag(W-6,H-7,`${Math.round(l.d)} m`,'end');
 const ax=X(l.f.x),ay=Y(l.f.A),tk=(x,y,s,a)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="dk">${s}</text>`;o+=tk(Math.max(46,Math.min(W-46,ax)),Math.max(13,ay-8),`${Math.round(l.f.A)} m high`,'middle');
 // the tree that matters: a bracket from its top to the ball, or a cross where the ball meets it
 if(ti&&ti.gap<14&&ti.d>1){const x=X(ti.d),yb=Y(E.hgt(l.f,ti.d)),r=x<W*.62?'start':'end',dx=r=='start'?8:-8;if(ti.gap>=0&&!ti.under){const yt=yb+Math.max(6,ti.gap/top*(g-26));o+=`<path d="M${x-4} ${yb}h8M${x} ${yb}V${yt}M${x-4} ${yt}h8" stroke="${INK}" stroke-width="2"/>`+tk(x+dx,(yb+yt)/2+(ti.gap/top*(g-26)<14?16:4),`${Math.max(1,Math.round(ti.gap))} m clear`,r)}
  else if(ti.gap<0)o+=`<circle cx="${x}" cy="${yb}" r="8.5" fill="#cb2d2a" stroke="#fff" stroke-width="2"/><path d="M${x-3.4} ${yb-3.4}l6.8 6.8M${x+3.4} ${yb-3.4}l-6.8 6.8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`}
 const A=[];for(let j=0;j<=60;j++){const s=mx*j/60,q=T0.reduce((m,v)=>Math.abs(v[0]-s)<Math.abs(m[0]-s)?v:m,[0,0]),z=E.gz(...at(s))-za;A.push([Math.round(s),Math.max(0,Math.round(E.hgt(l.f,Math.min(s,l.Cd))-z)),Math.round(q[1])])}
 return`<svg class="pic sidev" data-a="${A.map(v=>v.join()).join(' ')}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Side view of the ball flight against the trees and the ground"><defs><linearGradient id="sky${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc4ea"/><stop offset=".8" stop-color="#e2f0f6"/></linearGradient></defs>${o}<g class="rd"></g></svg>`}
// the side view answers one question: does it get past the trees?
const verdict=(l,Z)=>{const t=l.ti,wide=Z.tr>=.15,p=Math.round(l.bk*100),n=t&&`${Math.round(t.T)} m tree at ${t.d} m`;return!t||t.gap>=14||t.d<=1?(wide?['mid','Straight clears. Misses meet trees']:['ok','Clear all the way']):t.gap<0?l.bk>.5?['no',`Blocked by the ${n}`]:l.bk>=.02?['mid',`Brushes the ${n}: stops ${p}% of good strikes`]:['ok',`Slips past the ${n}`]:[t.gap<3||wide?'mid':'ok',`${t.under?'Under':'Clears'} the ${n} by ${Math.max(1,Math.round(t.gap))} m${wide?'. Misses meet trees':''}`]};
// slide a finger or the mouse along the side view to read it off
const read=e=>{const s=e.target.closest?.('.sidev');for(const g of document.querySelectorAll('.sidev .rd'))if(!s||!s.contains(g))g.innerHTML='';if(!s)return;const b=s.getBoundingClientRect(),A=s.dataset.a.split(' ').map(v=>v.split(',').map(Number)),x=(e.clientX-b.left)/b.width*W,j=Math.max(0,Math.min(60,Math.round((x-16)/(W-32)*60))),v=A[j],X=16+j/60*(W-32),w=v[2]?212:146,bx=Math.max(4,Math.min(W-w-4,X-w/2));s.querySelector('.rd').innerHTML=`<line x1="${X}" x2="${X}" y1="24" y2="168" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 3"/><rect x="${bx}" y="3" width="${w}" height="21" rx="6" fill="${INK}"/><text x="${bx+w/2}" y="18" text-anchor="middle" fill="#fff" class="st">${v[0]} m out: ball ${v[1]} m up${v[2]?`, tree ${v[2]} m`:''}</text>`};
if(window.document){document.addEventListener('pointermove',read,{passive:true});document.addEventListener('pointerdown',read,{passive:true})}
return{land,side,bar,shares,verdict}})();
