// Markers and labels drawn over the map. One set of components for both the flat map and the 3D view:
// each is an HTML element pinned to a ground point, the same size at any zoom, and lower-priority
// labels move or step aside when they would overlap a more important one.
{
const host=document.getElementById('mks'),pool=new Map();let list=[];
window.MK={
 // items: {id, cls, html, pts:[[x,y,h]...], off:[[dx,dy]...], pr, need, ax, ay, t}. off is where the box's (ax,ay) point sits from the ground point, in px
 set(items){const seen=new Set();list=items.map(it=>{seen.add(it.id);let m=pool.get(it.id);if(!m){const el=document.createElement('div');el.style.opacity=0;host.append(el);m={el,o:0,c:0};pool.set(it.id,m)}
  const k=it.cls+'|'+it.html;if(m.k!=k){m.k=k;m.el.className='mk '+it.cls;m.el.innerHTML=it.html;m.w=0}if(it.t!=null)m.el.dataset.t=it.t;else delete m.el.dataset.t;if(it.act)m.el.dataset.act=it.act;else delete m.el.dataset.act;return{...it,m}}).sort((a,b)=>b.pr-a.pr);
  for(const[id,m]of pool)if(!seen.has(id)){m.el.remove();pool.delete(id)}},
 // proj(x,y,h) gives [X, Y, hidden?] or null. boxes: areas already taken by buttons
 draw(proj,W,H,boxes=[]){const R=boxes.slice(),hit=(a,g)=>R.some(b=>a[0]<b[2]+g&&a[2]>b[0]-g&&a[1]<b[3]+g&&a[3]>b[1]-g);for(const it of list)if(!it.m.w){it.m.w=it.m.el.offsetWidth;it.m.h=it.m.el.offsetHeight}
  for(const it of list){const m=it.m,n=it.pts.length,k=it.off.length;let best=null,P=null;
   const order=[];for(let i=0;i<n*k;i++)order.push(i);if(m.c<n*k&&m.c){order.splice(m.c,1);order.unshift(m.c)}
   const cache=[];for(const i of order){const a=(i/k|0),p=cache[a]??=(proj(...it.pts[a])||0);if(!p)continue;const o=it.off[i%k],x=p[0]+o[0]-(o[2]??it.ax??.5)*m.w,y=p[1]+o[1]-(o[3]??it.ay??.5)*m.h,r=[x,y,x+m.w,y+m.h];const out=r[0]<4||r[1]<4||r[2]>W-4||r[3]>H-4;if(!out&&!hit(r,it.gap??3)){best=[i,r,p];break}if(!P)P=[i,r,p]}
   if(!best&&it.need&&P){const q=P[1],on=P[2][0]>-20&&P[2][0]<W+20&&P[2][1]>-20&&P[2][1]<H+60;if(on){if(it.slide){const dx=Math.max(4-q[0],Math.min(W-4-q[2],0)),dy=Math.max(4-q[1],Math.min(H-4-q[3],0));best=[P[0],[q[0]+dx,q[1]+dy,q[2]+dx,q[3]+dy],P[2]]}else best=P}}
   if(best){const[i,r,p]=best;m.c=i;R.push(r);m.el.style.transform=`translate3d(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px,0)`;m.el.style.zIndex=Math.round(it.pr*10+(it.t!=null?p[1]/100:0));const o=p[2]?.45:1;if(m.o!=o){m.o=o;m.el.style.opacity=o}m.el.style.visibility='visible'}else if(m.o){m.o=0;m.el.style.opacity=0;if(it.t!=null||it.act)m.el.style.visibility='hidden'}}},
 clear(){this.set([])},boxOf(els){const b=host.getBoundingClientRect();return els.filter(e=>e&&!e.hidden&&e.offsetWidth).map(e=>{const q=e.getBoundingClientRect();return[q.left-b.left,q.top-b.top,q.right-b.left,q.bottom-b.top]})}
};
}
