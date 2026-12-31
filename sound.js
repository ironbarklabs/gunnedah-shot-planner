// The strike. One slot per kind of club. A slot plays your own recording of that club (caught by the microphone, or a sound file you drop in);
// an empty slot plays a modelled strike: a click, the head ringing at that club's pitch, and for irons and wedges the turf a moment later.
// Recordings stay in this browser. Nothing is uploaded.
(()=>{
const KINDS=[['driver','Driver'],['wood','Woods and hybrids'],['iron','Irons'],['wedge','Wedges'],['putter','Putter']],BUF={},RAW={};let ac,db,host,busy='';
const SNDout=()=>out();
const kindOf=n=>/driver/i.test(n)?'driver':/wood|hybrid/i.test(n)?'wood':/putt/i.test(n)?'putter':/^[PGSLA]W\b|wedge/i.test(n)?'wedge':'iron';
const ctx=()=>{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume?.();return ac};
// One way out for every sound: a volume, then a limiter so a strike landing on top of other sounds cannot clip. The slider is squared, so its travel sounds even
let bus,vol=80;try{const v=localStorage.getItem('gunnedah-vol');if(v!=null)vol=+v}catch(e){}
const setVol=v=>{vol=Math.max(0,Math.min(100,+v||0));if(bus)bus.gain.value=(vol/100)**2*1.56;try{localStorage.setItem('gunnedah-vol',vol)}catch(e){}};
const out=()=>{const a=ctx();if(!bus){const lim=a.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.12;bus=a.createGain();bus.connect(lim).connect(a.destination);setVol(vol)}return bus};
// ---- keeping recordings ----
const idb=()=>new Promise(r=>{if(db)return r(db);try{const q=indexedDB.open('gunnedah-sounds',1);q.onupgradeneeded=()=>q.result.createObjectStore('clips');q.onsuccess=()=>r(db=q.result);q.onerror=()=>r(null)}catch(e){r(null)}});
const put=async(k,v)=>{const d=await idb();if(!d)return;try{const t=d.transaction('clips','readwrite');v?t.objectStore('clips').put(v,k):t.objectStore('clips').delete(k)}catch(e){}};
const load=async()=>{const d=await idb();if(!d)return;await Promise.all(KINDS.map(([k])=>new Promise(r=>{try{const q=d.transaction('clips').objectStore('clips').get(k);q.onsuccess=()=>{if(q.result?.pcm)RAW[k]={sr:q.result.sr,pcm:new Float32Array(q.result.pcm)};r()};q.onerror=()=>r()}catch(e){r()}})));draw()};
const buf=k=>{const r=RAW[k];if(!r)return null;if(!BUF[k]){const b=ctx().createBuffer(1,r.pcm.length,r.sr);b.getChannelData(0).set(r.pcm);BUF[k]=b}return BUF[k]};
// ---- cutting a strike out of a longer recording: the loudest moment, from just before it to where it has died away ----
function cut(x,sr){let pk=0,pi=0;for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(v>pk){pk=v;pi=i}}if(pk<.02)return null;let on=pi;for(let i=Math.max(0,pi-Math.round(.06*sr));i<pi;i++)if(Math.abs(x[i])>.12*pk){on=i;break}
 const a=Math.max(0,on-Math.round(.008*sr)),w=Math.round(.02*sr);let end=Math.min(x.length,on+Math.round(.6*sr));for(let i=on+w*2;i+w<end;i+=w){let m=0;for(let j=0;j<w;j++)m=Math.max(m,Math.abs(x[i+j]));if(m<.004*pk){end=i+w;break}}
 const o=new Float32Array(end-a),g=.9/pk,fi=Math.round(.002*sr),fo=Math.min(o.length,Math.round(.03*sr));for(let i=0;i<o.length;i++)o[i]=x[a+i]*g*Math.min(1,i/fi)*Math.min(1,(o.length-i)/fo);return o}
const keep=(k,x,sr)=>{const c=cut(x,sr);if(!c)return false;RAW[k]={sr,pcm:c};delete BUF[k];put(k,{sr,pcm:c.buffer.slice(0)});return true};
// ---- the modelled strike ----
const MOD={driver:{f:[3150,4350,5250,6900],d:[.05,.04,.032,.02],g:[.45,.8,1,.35],ck:.9,th:0,bd:.5},wood:{f:[2700,3700,4800],d:[.045,.034,.026],g:[.6,1,.6],ck:.8,th:.12,bd:.55},
 iron:{f:[1550,2650,4200,6100],d:[.013,.011,.008,.006],g:[.6,1,.7,.35],ck:1,th:.6,bd:.8},wedge:{f:[1300,2300,3900],d:[.013,.011,.008],g:[.7,1,.6],ck:.8,th:.75,bd:.8},putter:{f:[950,1900],d:[.03,.02],g:[1,.35],ck:.2,th:0,bd:.3}};
function model(k,p){const a=ctx(),t=a.currentTime+.005,M=MOD[k],out=a.createGain();out.gain.value=.55*(.45+.55*p);out.connect(SNDout());
 const noise=(at,d,ty,fr,q,g)=>{const n=Math.ceil(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();f.type=ty;f.frequency.value=fr;f.Q.value=q;v.gain.value=g;s.buffer=b;s.connect(f).connect(v).connect(out);s.start(t+at)};
 noise(0,.004,'bandpass',5200,.7,1.6*M.ck);noise(0,.016,'lowpass',1400,.7,1.5*M.bd);   // the face meeting the ball, then the ball squashing
 M.f.forEach((f,i)=>{const o=a.createOscillator(),v=a.createGain(),ff=f*(1+(Math.random()-.5)*.02)*(.97+.03*p);o.frequency.value=ff;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.5*M.g[i],t+.0012);v.gain.exponentialRampToValueAtTime(.0005,t+M.d[i]*7);o.connect(v).connect(out);o.start(t);o.stop(t+M.d[i]*7+.02)});
 if(M.th){const o=a.createOscillator(),v=a.createGain();o.frequency.setValueAtTime(110,t+.007);o.frequency.exponentialRampToValueAtTime(52,t+.1);v.gain.setValueAtTime(.0001,t+.006);v.gain.exponentialRampToValueAtTime(.9*M.th,t+.014);v.gain.exponentialRampToValueAtTime(.0005,t+.13);o.connect(v).connect(out);o.start(t+.006);o.stop(t+.15);noise(.007,.07,'lowpass',420,.6,1.1*M.th)}}
function hit(name,p=1){p=Math.max(.15,Math.min(1,p));const k=typeof name=='string'&&MOD[name]?name:kindOf(name||''),b=buf(k);if(!b){model(k,p);return true}const a=ctx(),s=a.createBufferSource(),v=a.createGain();s.buffer=b;s.playbackRate.value=(1+(Math.random()-.5)*.025)*(.96+.04*p);v.gain.value=.4+.6*p;s.connect(v).connect(SNDout());s.start();return true}
// ---- catching a strike with the microphone ----
async function record(k){if(busy)return;const say=t=>{busy=t?k:'';draw(t)};let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){say('');draw('The microphone is not available in this view. Open the public page in a browser, or drop in a sound file.');return}
 const a=ctx(),src=a.createMediaStreamSource(st),pr=a.createScriptProcessor(2048,1,1),mute=a.createGain(),sr=a.sampleRate,keepN=Math.round(sr*1.2),ring=new Float32Array(keepN);let w=0,n=0,floor=0,hitAt=-1,done=false;mute.gain.value=0;
 const stop=ok=>{if(done)return;done=true;try{pr.disconnect();src.disconnect();st.getTracks().forEach(t=>t.stop())}catch(e){}clearTimeout(to);if(ok){const o=new Float32Array(keepN);for(let i=0;i<keepN;i++)o[i]=ring[(w+i)%keepN];const got=keep(k,o,sr);say('');draw(got?'Got it. That is your '+KINDS.find(q=>q[0]==k)[1].toLowerCase()+' from now on.':'Too quiet to use. Try again closer to the ball.');if(got)hit(k,1)}else{say('');draw('Heard nothing in 20 seconds.')}};
 pr.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0);let m=0;for(let i=0;i<x.length;i++){ring[w]=x[i];w=(w+1)%keepN;const v=Math.abs(x[i]);if(v>m)m=v}n+=x.length;if(hitAt<0){if(n>sr*.5&&m>Math.max(.2,floor*8))hitAt=n;else floor=floor*.9+m*.1}else if(n-hitAt>sr*.7)stop(true)};
 src.connect(pr);pr.connect(mute);mute.connect(a.destination);const to=setTimeout(()=>stop(false),20000);say('Listening. Hit one now.')}
async function file(k,f){try{const b=await ctx().decodeAudioData(await f.arrayBuffer()),ok=keep(k,b.getChannelData(0),b.sampleRate);draw(ok?'Loaded. Tap Play to hear it.':'Could not find a strike in that file.');if(ok)hit(k,1)}catch(e){draw('That file would not open as sound.')}}
// ---- the panel ----
function draw(msg){if(!host)return;host.innerHTML=KINDS.map(([k,n])=>`<div class="sndr"><span><b>${n}</b><small>${busy==k?'listening':RAW[k]?'your recording':'modelled'}</small></span><button data-snd="play" data-k="${k}">Play</button><button data-snd="rec" data-k="${k}" class="${busy==k?'on':''}">Record</button><label class="sndf">File<input type="file" accept="audio/*" data-k="${k}" hidden></label>${RAW[k]?`<button data-snd="clear" data-k="${k}">Clear</button>`:''}</div>`).join('')+`<label class="sndv">Volume<input type="range" min="0" max="100" value="${vol}" data-snd="vol"></label><p><small id="sndm">${msg||''}</small></p>`}
function mount(el){host=el;if(!host)return;host.addEventListener('click',e=>{const b=e.target.closest('[data-snd]');if(!b)return;const k=b.dataset.k,w=b.dataset.snd;if(w=='play')hit(k,1);if(w=='rec')record(k);if(w=='clear'){delete RAW[k];delete BUF[k];put(k,null);draw('Back to the modelled strike.')}});host.addEventListener('input',e=>{if(e.target.dataset.snd=='vol')setVol(e.target.value)});host.addEventListener('change',e=>{if(e.target.dataset.snd=='vol'){hit('iron',.8);return}const i=e.target;if(i.type=='file'&&i.files[0])file(i.dataset.k,i.files[0])});draw();load()}
window.SND={hit,mount,kindOf,cut,has:k=>!!RAW[k],ctx,out,vol:v=>v==null?vol:setVol(v)};
})();
