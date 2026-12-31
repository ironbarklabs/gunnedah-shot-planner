// The line to a launch monitor. A small helper on the golf PC (link.ps1) stands where GSPro would, on port 921, and passes each shot to this page.
// Shots arrive two ways: in GSPro's Open Connect format from any connector, or from Emancipator's own shot history file. Either way they come out here as one plain shot:
// {mph, la: launch angle, hla: direction (+ right), spin: rpm, axis: degrees (+ curves right), cs: club mph, aoa, path, putt}
window.LINK=(()=>{
const LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname),INSIDE=!!window.claude,BASE=LOCAL?'':'http://127.0.0.1:8921',st={on:false,monitors:0,name:'',history:false,listening:false,odd:false,inside:INSIDE},subs=[];let es=null,seen=null,last=null,pl='';
const N=v=>v==null||v===''||typeof v=='boolean'?null:Number.isFinite(+v)?+v:null,tell=()=>subs.forEach(f=>f(st)),ang=a=>a==null?null:((a+540)%360)-180;
let onshot=()=>{};
// two routes can carry the same shot: play it once, and keep any club numbers the second one adds
function give(s,from){if(!(s.mph>.5)||s.la==null){st.miss=Date.now();tell();return}s.from=from;const n=Date.now();if(last&&n-last.at<9000&&last.from!=from&&Math.abs(last.mph-s.mph)<.8&&Math.abs(last.la-s.la)<.6){for(const k of['cs','aoa','path'])if(last[k]==null&&s[k]!=null)last[k]=s[k];onshot(last,true);return}s.at=n;last=s;onshot(s,false)}
const spinOf=(tot,back,side,axis)=>{if(axis==null&&back!=null&&side!=null)axis=Math.atan2(side,back)*180/Math.PI;if(!tot&&back!=null)tot=Math.hypot(back,side||0);return{spin:tot||null,axis:ang(axis)||0}};
function openConnect(m){const o=m.ShotDataOptions||{},b=m.BallData;if(!b||o.IsHeartBeat||o.ContainsBallData===false)return;const c=o.ContainsClubData===false?{}:m.ClubData||{},z=v=>N(v)||null;
 give({mph:N(b.Speed),la:N(b.VLA),hla:N(b.HLA)||0,...spinOf(N(b.TotalSpin),N(b.BackSpin??b.Backspin),N(b.SideSpin),N(b.SpinAxis)),cs:z(c.Speed),aoa:z(c.AngleOfAttack),path:z(c.Path)},'port')}
// ---- Emancipator's history: its layout is not published, so find the shots by what they contain ----
const BS=/ball_?speed/i,parents=(o,d=0)=>{let r=[];if(!o||typeof o!='object'||d>8)return r;if(!Array.isArray(o)&&Object.keys(o).some(k=>BS.test(k)&&N(o[k])!=null))r.push(o);for(const k in o)if(o[k]&&typeof o[k]=='object')r=r.concat(parents(o[k],d+1));return r};
function records(j){const out=[];(function go(o,d){if(!o||typeof o!='object'||d>8)return;if(Array.isArray(o)){for(const e of o){const n=parents(e).length;if(n==1)out.push(e);else if(n>1)go(e,d+1)}return}for(const k in o)if(o[k]&&typeof o[k]=='object')go(o[k],d+1)})(j,0);return out}
function leaves(o,out=[],d=0){for(const k in o){const v=o[k];if(v&&typeof v=='object'){if(d<6)leaves(v,out,d+1)}else out.push([k,v])}return out}
function fromRecord(r){const L=leaves(r),num=(re,no)=>{for(const[k,v]of L)if(re.test(k)&&!(no&&no.test(k))&&N(v)!=null)return[N(v),k];return[null,'']},[v,vk]=num(BS),la=num(/launch_?angle|^vla$/i)[0],hla=num(/launch_?dir|^hla$/i)[0]||0,carry=num(/carry/i,/side|total/i)[0],t=L.find(([k,v])=>/time|date/i.test(k)&&typeof v=='string'&&!isNaN(Date.parse(v)))?.[1],id=L.find(([k,v])=>/^(shot)?_?id$|guid|uuid/i.test(k)&&v!=null)?.[1],z=re=>num(re)[0]||null;
 const s={mph:v,la,hla,...spinOf(num(/spin_?rate|total_?spin/i)[0],num(/back_?spin/i)[0],num(/side_?spin/i)[0],num(/spin_?axis/i)[0]),cs:z(/club_?(head_?)?speed/i),aoa:z(/attack_?angle|club_?aoa|angle_?of_?attack/i),path:z(/club_?path/i),putt:L.some(([k,v])=>/putt/i.test(k)&&(v===true||N(v)>0)||/type|kind|source/i.test(k)&&/putt/i.test(v))};
 // speeds are mph where the name says so. Where it does not, the carry on record settles whether it is metres a second
 if(/mps|m_?s$|meters?per/i.test(vk)&&!/mph/i.test(vk)){s.mph*=2.23694;if(s.cs)s.cs*=2.23694}else if(!/mph/i.test(vk)&&carry>20&&window.PHY){const f=x=>{const r=PHY.shot([0,0],0,{v:x*.44704,la:s.la,spin:s.spin||3000},{rho:1.18,w10:0,wdir:0},{gz:()=>0,surf:()=>'fairway',firm:1});return Math.abs(r.carry/.9144-carry)};if(f(s.mph*2.23694)<f(s.mph)){s.mph*=2.23694;if(s.cs)s.cs*=2.23694}}
 s.key=id!=null?'i'+id:t?'t'+t:[v,la,hla,s.spin].join();s.t=t?Date.parse(t):null;return s}
let busy=false,again=false;async function history(){if(busy){again=true;return}busy=true;try{const r=await fetch(BASE+'/link/history');if(r.ok){const S=records(await r.json()).map(fromRecord),first=!seen,nw=S.filter(s=>!first&&!seen.has(s.key));seen=new Set(S.map(s=>s.key));st.shots=S.length;
  // one new shot is a swing. A pile of them, or an old one, is a history being loaded
  if(nw.length&&nw.length<4){const s=nw.reduce((a,b)=>(b.t||0)>=(a.t||0)?b:a);if(!s.t||Math.abs(Date.now()-s.t)<120000||Math.abs(Date.now()-s.t)%3600000<120000)give(s,'history')}}}catch(e){}busy=false;if(again){again=false;history()}}
// A web page may only reach a program on this PC once Chrome has asked you, so knock first with a plain request, then open the line
const blocked=async()=>{for(const name of['loopback-network','local-network-access'])try{if((await navigator.permissions.query({name})).state=='denied')return true}catch(e){}return false};
let kn=false;function start(){if(es||kn||INSIDE||!window.EventSource)return;if(BASE&&!st.on){kn=true;fetch(BASE+'/link/state').then(r=>{kn=false;if(want)r.ok?line():setTimeout(()=>want&&start(),4000)}).catch(async()=>{kn=false;const d=await blocked();if(st.deny!==d){st.deny=d;tell()}setTimeout(()=>want&&start(),3000)})}else line()}
// your own bag, if you keep one beside the helper. It stays on this PC
let onbag=()=>{};async function bag(){try{const r=await fetch(BASE+'/link/profile');if(r.ok)onbag(await r.json())}catch(e){}}
function line(){if(es)return;es=new EventSource(BASE+'/link/events');es.onopen=()=>{st.on=true;st.deny=false;pl='';tell();bag()};es.onerror=()=>{st.on=false;st.monitors=0;tell();if(es.readyState==2){es=null;setTimeout(()=>want&&start(),4000)}};
 es.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.t=='state'){const h=st.history;Object.assign(st,{monitors:m.monitors,name:m.name,history:m.history,listening:m.listening,on:true});if(m.history&&!h){seen=null;history()}if(m.monitors==0)st.odd=false;tell()}else if(m.t=='lm')openConnect(m.m);else if(m.t=='hist')history();else if(m.t=='odd'){st.odd=true;tell()}}}
let want=false;
// GSPro's club codes, so a connector shows the club you are on and switches to its putting camera on the green
const code=n=>{n=String(n).toLowerCase();const d=(n.match(/\d+/)||[])[0];return/putt/.test(n)?'PT':/driver|^dr/.test(n)?'DR':/wood|\dw/.test(n)?'W'+(d||3)[0]:/hyb|\dh/.test(n)?'H'+(d||4)[0]:/iron|\di/.test(n)?'I'+(d||7)[0]:/pw|pitch/.test(n)?'PW':/gw|aw|gap/.test(n)?'GW':/lw|lob/.test(n)||+d>=58?'LW':/sw|sand/.test(n)||+d>=54?'SW':+d>=49?'GW':'PW'};
return{st,web:!LOCAL&&!INSIDE,local:LOCAL,bag(f){onbag=f},on(f){subs.push(f)},shot(f){onshot=f},open(){want=true;start()},close(){want=false;if(es){es.close();es=null}st.on=false},player(n,hand,d){if(!st.on)return;const s=`${code(n)} ${hand=='l'?'LH':'RH'} ${Math.round(Math.min(9999,d))}`;if(s==pl)return;pl=s;fetch(BASE+'/link/player',{method:'POST',body:s}).catch(()=>{pl=''})},
 _:{openConnect,records,fromRecord,code,give}}})();
