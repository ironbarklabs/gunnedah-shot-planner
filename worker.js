// The solver on its own thread. Loads the same engine as the page, works through the list the page sends, posts each answer back.
// The page puts the answers in its own cache (see the end of solve.js), so nothing else has to know where they came from.
self.window=self;
importScripts('course.js?v=1714bc45','terrain.js?v=56df3bb8','canopy.js?v=e321caf2','engine.js?v=4446709b','solve.js?v=bdbc852e');
{const E=ENG;let S0='',q=[],tr=null,on=false;
 const setS=j=>{if(j!==S0){S0=j;E.bind(JSON.parse(j))}};
 const step=()=>{if(tr){const t=tr;tr=null;let L=[];try{setS(t.S);L=E.ways(t.h)}catch(e){}postMessage({tr:t.id,L})}
  else{const n=q.shift();if(!n){on=false;return}try{postMessage(E.pack(n[0],n[1]))}catch(e){postMessage({bad:n,e:String(e)})}}setTimeout(step,0)};
 const go=()=>{if(!on){on=true;setTimeout(step,0)}};
 onmessage=e=>{const m=e.data;if(m.tr){tr={id:m.tr,h:m.h,S:m.S}}else{setS(m.S);q=m.q}go()};
 postMessage({ready:1})}
