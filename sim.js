// People and cars. makeSim(c) needs the map's scene, height function, buildings and road graph (roads.json).
// Time: at normal speed one real second is half a minute on the map's clock.
function makeSim(c){
  const {scene,D,M,wx,wz,px,py,hgt,B,rows,small,CFG}=c,T3=THREE;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,R=Math.random,pick=a=>a[R()*a.length|0],hyp=Math.hypot;
  const gy=(x,z)=>hgt(px(x),py(z));
  let clock=650;                              // minutes of the day
  const hour=()=>clock/60%24;

  // ---------- road graph
  const nr=rows[0],er=rows[1],lot=rows[2],N=(nr.length-1)/2,NXx=new Float32Array(N),NZz=new Float32Array(N),adj=Array.from({length:N},()=>[]),E=[];
  for(let i=0;i<N;i++){NXx[i]=wx(nr[1+i*2]);NZz[i]=wz(nr[2+i*2])}
  for(let i=1;i<er.length;i+=5){const a=er[i],b=er[i+1],e={a,b,w:er[i+2],c:er[i+3],car:er[i+4],l:hyp(NXx[a]-NXx[b],NZz[a]-NZz[b])};if(e.l<.05)continue;adj[a].push(e);adj[b].push(e);E.push(e)}
  const carAdj=adj.map(l=>l.filter(e=>e.car)),CE=E.filter(e=>e.car),junc=carAdj.map(l=>l.length>2),exits=[];carAdj.forEach((l,i)=>{if(l.length===1)exits.push(i)});
  const oth=(e,n)=>e.a===n?e.b:e.a;
  const cell=(x,z,s)=>Math.floor(x/s)*4096+Math.floor(z/s);
  const EG=new Map(),ES=40;for(const e of E){const n=Math.ceil(e.l/20);for(let i=0;i<=n;i++){const k=cell(lerp(NXx[e.a],NXx[e.b],i/n),lerp(NZz[e.a],NZz[e.b],i/n),ES);let l=EG.get(k);if(!l)EG.set(k,l=[]);if(l[l.length-1]!==e)l.push(e)}}
  function near(x,z,r,f){let best=null;const q=Math.ceil(r/ES);for(let i=-q;i<=q;i++)for(let j=-q;j<=q;j++){const l=EG.get(cell(x+i*ES,z+j*ES,ES));if(l)for(const e of l){if(f&&!f(e))continue;const ax=NXx[e.a],az=NZz[e.a],dx=NXx[e.b]-ax,dz=NZz[e.b]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(e.l*e.l),0,1),d=hyp(ax+dx*t-x,az+dz*t-z);if(d<r&&(!best||d<best.d))best={e,t,d,x:ax+dx*t,z:az+dz*t}}}return best}
  // buildings, for finding doors that open onto a path
  const BG=new Map(),BS=40;for(const b of B){b.w=b.pt[0].map(p=>[wx(p[0]),wz(p[1])]);b.x=wx(b.cx);b.z=wz(b.cy);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of b.w){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}for(let i=Math.floor(x0/BS);i<=Math.floor(x1/BS);i++)for(let j=Math.floor(z0/BS);j<=Math.floor(z1/BS);j++){const k=i*4096+j;if(!BG.has(k))BG.set(k,[]);BG.get(k).push(b)}}
  const inP=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
  const blocked=(x,z,x2,z2)=>{const n=Math.max(2,Math.ceil(hyp(x2-x,z2-z)/1.5));for(let i=0;i<=n;i++){const X=lerp(x,x2,i/n),Z=lerp(z,z2,i/n),l=BG.get(cell(X,Z,BS));if(l)for(const b of l)if(inP(b.w,X,Z))return true}return false};
  const walkable=e=>e.c<5;
  function door(b){if(b.door!==undefined)return b.door;let best=null;const p=b.w,ed=p.map((q,i)=>{const r=p[(i+1)%p.length];return[q,r,hyp(r[0]-q[0],r[1]-q[1])]}).sort((a,c)=>c[2]-a[2]).slice(0,14);
    for(const [q,r,l] of ed){if(l<1.5)continue;const nx=-(r[1]-q[1])/l,nz=(r[0]-q[0])/l;let x=(q[0]+r[0])/2,z=(q[1]+r[1])/2;const s=inP(p,x+nx*.4,z+nz*.4)?-1:1;x+=nx*s*.7;z+=nz*s*.7;const m=near(x,z,75,walkable);if(!m)continue;const cost=m.d+(blocked(x,z,m.x,m.z)?200:0);if(!best||cost<best.cost)best={x,z,e:m.e,ex:m.x,ez:m.z,cost}}
    return b.door=best}

  // ---------- walking routes (A*)
  const gS=new Float32Array(N),from=new Int32Array(N),mk=new Int32Array(N);let run=0;const hq=[],hf=[];
  const push=(n,f)=>{let i=hq.length;hq.push(n);hf.push(f);while(i){const p=i-1>>1;if(hf[p]<=f)break;hq[i]=hq[p];hf[i]=hf[p];i=p}hq[i]=n;hf[i]=f};
  const pop=()=>{const n=hq[0],m=hq.pop(),f=hf.pop(),L=hq.length;if(L){let i=0;for(;;){let k=2*i+1;if(k>=L)break;if(k+1<L&&hf[k+1]<hf[k])k++;if(hf[k]>=f)break;hq[i]=hq[k];hf[i]=hf[k];i=k}hq[i]=m;hf[i]=f}return n};
  const WC=[.8,1,1.05,1.35,1.7,9,99];
  function route(s,g){ // s,g: {x,z,e,ex,ez}; returns a list of points
    if(s.e===g.e)return off([[s.ex,s.ez],[g.ex,g.ez]],[s.e],s,g);
    run++;hq.length=hf.length=0;for(const n of [s.e.a,s.e.b]){gS[n]=hyp(NXx[n]-s.ex,NZz[n]-s.ez);mk[n]=run;from[n]=-1;push(n,gS[n]+.8*hyp(NXx[n]-g.ex,NZz[n]-g.ez))}
    let end=-1,cnt=0;while(hq.length&&cnt++<9000){const n=pop();if(n===g.e.a||n===g.e.b){end=n;break}for(const e of adj[n]){if(e.c>5)continue;const m=oth(e,n),q=gS[n]+e.l*WC[e.c];if(mk[m]!==run||q<gS[m]-.01){mk[m]=run;gS[m]=q;from[m]=n;push(m,q+.8*hyp(NXx[m]-g.ex,NZz[m]-g.ez))}}}
    if(end<0)return null;const ns=[];for(let n=end;n>=0;n=from[n])ns.push(n);ns.reverse();
    const P=[[s.ex,s.ez],...ns.map(n=>[NXx[n],NZz[n]]),[g.ex,g.ez]],es=[s.e];for(let i=1;i<ns.length;i++)es.push(adj[ns[i-1]].find(e=>oth(e,ns[i-1])===ns[i]));es.push(g.e);return off(P,es,s,g)}
  // nearest carriageway: s<0 means the point is on it
  const RD={s:0,e:null};
  function roadAt(x,z){RD.s=1e9;RD.e=null;const I=Math.floor(x/ES),J=Math.floor(z/ES);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=EG.get((I+i)*4096+J+j);if(l)for(const e of l){if(!e.car)continue;const ax=NXx[e.a],az=NZz[e.a],dx=NXx[e.b]-ax,dz=NZz[e.b]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(e.l*e.l),0,1),d=hyp(ax+dx*t-x,az+dz*t-z)-e.w/2;if(d<RD.s){RD.s=d;RD.e=e}}}return RD}
  // how far from the centre line one can walk on a given side: outside the kerb, clear of buildings
  function kerb(e,sg){const k=sg>0?'kr':'kl';if(e[k]!==undefined)return e[k];const nx=-(NZz[e.b]-NZz[e.a])/e.l*sg,nz=(NXx[e.b]-NXx[e.a])/e.l*sg;for(const o of[1.5,1,.6,.3]){const d=e.w/2+o;let ok=true;for(const t of[.1,.35,.65,.9]){const x=lerp(NXx[e.a],NXx[e.b],t)+nx*d,z=lerp(NZz[e.a],NZz[e.b],t)+nz*d,l=BG.get(cell(x,z,BS));if(l&&l.some(b=>inP(b.w,x,z))){ok=false;break}}if(ok)return e[k]=d}return e[k]=e.w/2+.3}
  const sideOff=(e,dx,dz,side)=>e.c===0&&!e.car?0:kerb(e,(NXx[e.b]-NXx[e.a])*dx+(NZz[e.b]-NZz[e.a])*dz>0?side:-side);
  function off(P,es,s,g){const n=(u,v)=>{const l=hyp(v[0]-u[0],v[1]-u[1]);return l<.05?null:[-(v[1]-u[1])/l,(v[0]-u[0])/l]};
    let side=0;for(let i=1;i<P.length&&!side;i++){const a=n(P[i-1],P[i]);if(a){const q=(s.x-s.ex)*a[0]+(s.z-s.ez)*a[1];side=Math.abs(q)>.4?Math.sign(q):0;break}}
    for(let i=P.length-1;i>0&&!side;i--){const a=n(P[i-1],P[i]);if(a){const q=(g.x-g.ex)*a[0]+(g.z-g.ez)*a[1];side=Math.abs(q)>.4?Math.sign(q):0;break}}
    side=side||(R()<.5?1:-1);const jit=R()*.45,o=[[s.x,s.z]];
    for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[i],d=P[Math.min(P.length-1,i+1)],r1=n(a,b),r2=n(b,d)||r1,q1=r1||r2;if(!q1)continue;
      const e1=es[Math.max(0,Math.min(es.length-1,i-1))],e2=es[Math.min(es.length-1,i)],w1=e1?sideOff(e1,q1[1],-q1[0],side):0,w2=e2?sideOff(e2,r2[1],-r2[0],side):0,w=(Math.max(w1,w2)+jit)*side,k=1+q1[0]*r2[0]+q1[1]*r2[1],m=k<.5?1:2/k;o.push([b[0]+(q1[0]+r2[0])/2*w*Math.min(m,1.6),b[1]+(q1[1]+r2[1])/2*w*Math.min(m,1.6)])}
    o.push([g.x,g.z]);return o}

  // ---------- places people go
  const V={home:[],eat:[],class:[],study:[],sport:[],park:[],fun:[]},C0=[wx(CFG.center[0]),wz(CFG.center[1])];
  for(const b of B){let k=null;if(b.n){const r=CFG.rules.find(r=>r[0].test(b.n));if(r)k=r[1]}else if(b.g!==1){const a=CFG.town.find(t=>hyp(b.cx-t[0],b.cy-t[1])<t[2]);if(a&&b.m2>35){const h=(b.cx*7+b.cy*13|0)%20;k=h<13?'home':h<17?'eat':'fun';b.alias=a[3]+' '+({home:'원룸',eat:['분식집','국밥집','치킨집','학식 옆 덮밥집'][h%4],fun:['카페','PC방','코인노래방'][h%3]})[k]}}
    if(k)V[k].push({b,n:b.n||b.alias,x:b.x,z:b.z})}
  for(const o of CFG.out){const x=wx(o.x),z=wz(o.y),m=near(x,z,160,walkable);if(m)V[o.k].push(Object.assign({n:o.n,x,z,e:m.e,ex:m.x,ez:m.z,out:o},{}))}
  const spotIn=v=>{const o=v.out,a=(o.a||0)*Math.PI/180,u=(R()*2-1)*(o.rx||o.r)*M,w=(R()*2-1)*(o.ry||o.r)*M;return[v.x+u*Math.cos(a)-w*Math.sin(a),v.z+u*Math.sin(a)+w*Math.cos(a)]};
  function trackAt(o,s){const w=(o.track[0]-14)*M,h=(o.track[1]-14)*M,r=w/2,L=h-w,per=2*L+2*Math.PI*r,a=o.a*Math.PI/180;s=(s%per+per)%per;let x,y;if(s<L){x=r;y=-L/2+s}else if(s<L+Math.PI*r){const t=(s-L)/r;x=r*Math.cos(t);y=L/2+r*Math.sin(t)}else if(s<2*L+Math.PI*r){x=-r;y=L/2-(s-L-Math.PI*r)}else{const t=(s-2*L-Math.PI*r)/r;x=-r*Math.cos(t);y=-L/2-r*Math.sin(t)}return[wx(o.x)+x*Math.cos(a)-y*Math.sin(a),wz(o.y)+x*Math.sin(a)+y*Math.cos(a)]}

  // ---------- people
  const SN='김이박최정강조윤장임한오서신권황안송류홍'.split(''),G1='민서지하도예시주은현유태수재채윤'.split(''),G2='준우연윤서현빈아호진원민영은율찬'.split('');
  const MJ=CFG.majors,SK=['#f2c9a5','#eab98f','#dca67a','#f6d5b5'],HR=['#1d1713','#2c211b','#46301f','#6b4527','#191919','#8a5a33'],SH=['#e9e6df','#2b3a5c','#c8453b','#3f7f6a','#e0a63a','#7d8794','#1f2226','#d88aa0','#5b82c4','#8b5fa8','#4c5a3a','#f3efe6'],PA=['#2a3348','#1d1f24','#5a6472','#8a7a60','#3c4a66','#c9c2b2'];
  const lin=h=>{const q=new T3.Color(h).convertSRGBToLinear();return[q.r,q.g,q.b]};
  const NR=small?170:260,NEx=small?70:110,P=[];
  const homes=V.home.filter(v=>v.b),dist=(v,x,z)=>hyp(v.x-x,v.z-z);
  for(let i=0;i<NR+NEx;i++){const ext=i>=NR,h=ext?null:pick(homes),given=pick(G1)+pick(G2);
    P.push({id:i,ext,name:pick(SN)+(given[0]===given[1]?given[0]+'우':given),bio:ext?pick(['동네 주민','산책 나온 주민','출근하는 직장인','장 보러 나온 주민','놀러 온 친구']):`${pick(MJ)} ${1+(R()*4|0)}학년`,home:h,x:0,z:0,h:0,sp:1.45+R()*.55,st:'wait',act:null,until:0,pts:null,pi:0,ph:R()*6,amp:0,pose:0,vis:0,ck:R()*.2,on:false,want:0,ew:0,hold:0,jam:0,hop:0,cool:R()*20,bag:!ext&&R()<.62?1:0,long:R()<.48?1:0,need:{hunger:40+R()*55,energy:45+R()*50,fun:35+R()*60,social:30+R()*60,study:30+R()*60},col:[pick(SK),pick(HR),pick(SH),pick(PA)]})}
  // ---------- students the visitor makes
  const MINE=10,ADD=MINE+(small?70:150);       // room for the visitor's own students, then for everyone else's
  const LOOK={skin:['#f6d5b5','#f2c9a5','#eab98f','#dca67a','#a9714b'],hair:['#1d1713','#46301f','#6b4527','#8a5a33','#c9a24b','#b5413b','#5b82c4','#d9d5cf'],top:SH,leg:[...PA,'#7a3b34']};
  const TRAIT={plain:'평범',study:'공부벌레',eat:'먹보',sport:'운동광',fun:'놀기 대장',park:'산책러',home:'집순이·집돌이'};
  const rname=()=>{const g=pick(G1)+pick(G2);return pick(SN)+(g[0]===g[1]?g[0]+'우':g)};
  const nid=()=>{let s='';while(s.length<10)s+=Math.random().toString(36).slice(2);return s.slice(0,10)};
  const looks=()=>({i:nid(),n:rname(),m:pick(MJ),y:1+(R()*4|0),h:'',t:pick(Object.keys(TRAIT)),s:'',c:[pick(LOOK.skin),pick(LOOK.hair),pick(LOOK.top),pick(LOOK.leg)],l:R()<.5?1:0,b:R()<.65?1:0});
  // saved or typed values are cleaned here before use
  function tidy(o,d){o=o&&typeof o==='object'?o:{};const w=(v,n,e)=>typeof v==='string'&&v.trim()?v.trim().slice(0,n):e,hex=/^#[0-9a-f]{6}$/i,c=Array.isArray(o.c)?o.c:[];
    return{i:typeof o.i==='string'&&/^[a-z0-9]{4,16}$/.test(o.i)?o.i:d.i||nid(),n:w(o.n,8,d.n),m:w(o.m,14,d.m),y:clamp(Math.round(+o.y)||1,1,5),h:w(o.h,40,''),t:Object.hasOwn(TRAIT,o.t)?o.t:'plain',s:w(o.s,16,''),c:[0,1,2,3].map(i=>hex.test(c[i])?c[i]:d.c[i]),l:o.l?1:0,b:o.b?1:0}}
  const homeNames=[...new Set(homes.map(v=>v.n))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}));
  let paintMan=()=>{};
  function apply(p,o){const q=p.rec=tidy(o,p.rec||looks());p.name=q.n;p.bio=q.m+' '+(q.y>4?'대학원생':q.y+'학년');p.trait=q.t;p.phr=q.s;p.bag=q.b;p.long=q.l;p.col=q.c;
    if(!p.home||q.h&&p.home.n!==q.h){const l=homes.filter(v=>v.n===q.h);p.home=pick(l.length?l:homes)}paintMan(p);return p}
  const made=()=>P.filter(p=>p.made&&p.st!=='edit');
  // by: whose shared list the student comes from; empty for the visitor's own
  function create(o,x,z,by){if(P.reduce((n,p)=>n+(p.made&&!p.by===!by?1:0),0)>=(by?ADD-MINE:MINE+1))return null;let i=P.findIndex(p=>p.dead);if(i<0)i=P.length;
    const p=P[i]={id:i,own:by?0:1,made:1,by:by||'',ext:false,x:x||0,z:z||0,h:0,sp:1.45+R()*.55,st:'wait',act:null,until:0,pts:null,pi:0,ph:R()*6,amp:0,pose:0,vis:0,ck:R()*.2,on:false,want:0,ew:0,hold:0,jam:0,hop:0,cool:4,run:0,need:{hunger:60+R()*30,energy:65+R()*30,fun:50+R()*40,social:35+R()*40,study:45+R()*40}};return apply(p,o)}
  function remove(p){if(p.mate)p.mate.tk=0;p.mate=null;p.dead=1;p.own=p.made=0;p.st='gone';p.vis=0;p.on=false;p.want=0;const j=jobs.indexOf(p);if(j>=0)jobs.splice(j,1);if(sel===p)sel=null}
  const okAt=(x,z)=>{const X=px(x),Y=py(z);return X>8&&Y>8&&X<D.W-8&&Y<D.H-8&&!(BG.get(cell(x,z,BS))||[]).some(b=>inP(b.w,x,z))&&roadAt(x,z).s>.45&&!carAt(x,z,.5)&&!c.wet(X,Y)};
  // a free bit of pavement near a point
  function spot(x,z,r0){for(let t=0;t<60;t++){const r=(r0||0)+t*2.5,a=R()*6.283,m=near(x+Math.cos(a)*r,z+Math.sin(a)*r,70+t*4,walkable);if(!m)continue;const e=m.e,l=e.l,sg=R()<.5?1:-1,o=e.c===0&&!e.car?.6*sg:(kerb(e,sg)+.35)*sg,X=m.x-(NZz[e.b]-NZz[e.a])/l*o,Z=m.z+(NXx[e.b]-NXx[e.a])/l*o;if(okAt(X,Z))return[X,Z]}return null}
  const ACT={home:['집에서 쉬는 중','집'],eat:['밥 먹는 중','밥'],class:['수업 듣는 중','수업'],study:['공부하는 중','공부'],sport:['운동하는 중','운동'],park:['바람 쐬는 중','산책'],fun:['노는 중','놀기'],walk:['동네 걷는 중','걷기']};
  const pk=(h,a,b)=>h>=a&&h<b?1:0;
  function choose(p){const h=hour(),n=p.need,u=v=>Math.pow((100-v)/100,1.5)*60,day=pk(h,7,18.5),S={
      home:u(n.energy)*.8+(h<6.6||h>23.2?95:h>22?35:0),eat:u(n.hunger)*1.25+26*(pk(h,11.6,13.4)+pk(h,17.6,19.4)+.6*pk(h,7.6,9)),class:u(n.study)*.7+38*pk(h,8.7,17.5)-60*(1-pk(h,8.5,18)),study:u(n.study)*.8+12*pk(h,10,22.5)-40*(1-pk(h,7,23.5)),
      sport:u(n.fun)*.5+u(n.social)*.3+20*day-45*(1-pk(h,6.5,21)),park:u(n.fun)*.55+u(n.social)*.35+24*day-35*(1-pk(h,7,21)),fun:u(n.fun)*.7+u(n.social)*.5+24*pk(h,17.5,23.4)-50*(1-pk(h,10,23.8))};
    if(S[p.trait]!==undefined){S[p.trait]+=26;if(p.trait==='study')S.class+=14}
    let b='home',m=-1e9;for(const k in S){if(!V[k].length)continue;const s=S[k]+R()*34-(k===p.act?30:0);if(s>m){m=s;b=k}}return b}
  function venue(p,k){if(k==='home'&&p.home)return p.home;const l=V[k];let b=null,m=1e9;for(let i=0;i<12;i++){const v=pick(l);if(!v)break;const d=Math.pow(dist(v,p.x||C0[0],p.z||C0[1])+40,1.3)*(.35+R());if(d<m){m=d;b=v}}return b}
  const entry=v=>v.b?door(v.b):v.e?{x:v.x,z:v.z,e:v.e,ex:v.ex,ez:v.ez}:null;
  const here=p=>{const m=near(p.x,p.z,120,walkable)||near(p.x,p.z,400,walkable);return m&&{x:p.x,z:p.z,e:m.e,ex:m.x,ez:m.z}};
  const jobs=[];                               // routes are worked out a few per frame
  function go(p,k,v){p.act=k;p.ven=v||venue(p,k);p.st='wait';p.pose=0;p.mate=null;if(!jobs.includes(p))jobs.push(p)}
  function depart(p){const v=p.ven;if(!v){p.st='in';p.until=T+30;return}
    const s=p.from&&p.from.b?door(p.from.b):here(p);let g=entry(v);if(!s||!g){p.st='in';p.until=T+20;p.vis=0;return}
    if(v.out&&!v.out.track){const q=spotIn(v),m=near(q[0],q[1],140,walkable);g={x:q[0],z:q[1],e:m?m.e:g.e,ex:m?m.x:g.ex,ez:m?m.z:g.ez}}
    if(v.out&&v.out.track){p.tr=R()*300;const q=trackAt(v.out,p.tr),m=near(q[0],q[1],160,walkable);g={x:q[0],z:q[1],e:m?m.e:g.e,ex:m?m.x:g.ex,ez:m?m.z:g.ez}}
    const r=route(s,g);if(!r){p.st='in';p.until=T+15;return}
    p.from=null;p.pts=r;p.pi=1;p.x=r[0][0];p.z=r[0][1];p.st='walk';
    if(p.skip){let L=0;for(let i=1;i<r.length;i++)L+=hyp(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);let d=L*p.skip;p.skip=0;while(p.pi<r.length-1){const q=r[p.pi],l=hyp(q[0]-p.x,q[1]-p.z);if(d<l){p.x+=(q[0]-p.x)/l*d;p.z+=(q[1]-p.z)/l*d;break}d-=l;p.x=q[0];p.z=q[1];p.pi++}}
    const q=r[p.pi];p.h=Math.atan2(q[0]-p.x,q[1]-p.z)}
  const DUR={home:[90,200],eat:[35,60],class:[70,120],study:[90,200],sport:[70,130],park:[50,120],fun:[80,160]};
  function arrive(p){const v=p.ven,d=DUR[p.act]||[1,2];p.until=T+d[0]+R()*(d[1]-d[0]);if(p.act==='home'&&(hour()<6||hour()>22.5))p.until=T+((7+R()*2.5-hour()+24)%24)*60;
    if(p.ext){p.st='wait';roam(p);return}
    if(v.out){p.st='spot';p.sub=v.out.track?'jog':v.out.play?'play':'rest';p.pose=p.sub==='rest'?(R()<.55?2:0):0;p.tgt=null}else{p.st='in';p.from=v}}
  // time jumps (slider): put everybody somewhere sensible for that hour
  function scatter(){T=clock;jobs.length=0;for(const p of P)settle(p)}
  function settle(p){p.mate=null;p.on=false;p.want=p.ew=p.hold=p.hop=p.jam=0;if(p.st==='edit')return;if(p.ext||p.dead){p.st='gone';return}p.x=p.home?p.home.x:C0[0];p.z=p.home?p.home.z:C0[1];p.act=null;const k=choose(p),v=venue(p,k),asleep=k==='home'&&(hour()<6.6||hour()>23.2);
      if(asleep||R()<.45){p.act=k;p.ven=v;if(v&&v.out){p.x=v.x;p.z=v.z;const q=v.out.track?trackAt(v.out,p.tr=R()*300):spotIn(v);p.x=q[0];p.z=q[1]}arrive(p);p.until=T+R()*(p.until-T);p.vis=0;if(p.st==='in'&&v.b){p.x=v.x;p.z=v.z}}
      else{const f=pick(V[pick(['home','class','eat','study'])])||p.home;p.from=f.b?f:p.home;p.skip=R()*.95;p.act=k;p.ven=v;p.st='wait';p.vis=0;jobs.push(p)}}
  // passers-by keep to the part of the map you are looking at
  let F=[C0[0],C0[1],600];
  const rnode=(x,z,r0,r1)=>{for(let t=0;t<9;t++){const a=R()*6.283,r=r0+(r1-r0)*Math.sqrt(R()),m=near(x+Math.cos(a)*r,z+Math.sin(a)*r,60,e=>e.c<4);if(m)return{x:m.x,z:m.z,e:m.e,ex:m.x,ez:m.z}}return null};
  function roam(p){const s=p.st==='gone'?rnode(F[0],F[1],0,Math.min(F[2]*.9,520)):here(p),g=s&&rnode(s.x,s.z,60,260),r=g&&route(s,g);if(!r||r.length<4){p.st='gone';p.until=T+3;return}
    if(p.st==='gone')p.vis=0;p.act='walk';p.ven={n:'동네',x:g.x,z:g.z};p.pts=r.slice(1,-1);p.pi=1;if(p.st==='gone'){p.x=p.pts[0][0];p.z=p.pts[0][1]}p.st='walk'}

  const SAY={hunger:['배고프다…','뭐 먹지','학식 뭐 나오지?','치킨 땡긴다'],energy:['졸려…','커피 마셔야지','어제 밤샜는데'],fun:['심심하다','오늘 뭐 하지','PC방 갈까'],social:['다들 어디 갔지','연락해 볼까'],study:['과제 언제 하지','시험 범위가 어디더라','교수님 살려주세요'],
    walk:['날씨 좋다','아 멀다','늦겠다!','이 길이 맞나?','종강 언제 하지'],jog:['후… 후…','한 바퀴만 더!','오늘 5km 간다'],play:['패스!','여기여기!','나이스!','슛!'],rest:['햇살 좋네','좀만 쉬자','여기 자리 좋다'],talk:['ㅋㅋㅋㅋ','진짜?','아 맞다','밥 먹었어?','과제 했어?','대박','그니까','이따 볼래?','헐','조별과제 하자','어디 가?','나도나도'],class:['지각이다!','출석 부르겠다','오늘 퀴즈랬지'],eat:['밥 먹으러 가자','줄 길겠다'],home:['집 가고 싶다','이불 속으로…'],night:['별 보인다','무섭게 조용하네','야식 각인데']};
  const bark=p=>{const n=p.need,low=Object.keys(n).sort((a,b)=>n[a]-n[b])[0];return p.phr&&R()<.6?p.phr:p.st==='spot'?pick(SAY[p.sub]):n[low]<28?pick(SAY[low]):R()<.5&&SAY[p.act]?pick(SAY[p.act]):hour()>20||hour()<6?pick(SAY.night):pick(SAY.walk)};

  // ---------- cars
  const NC=small?80:140,K=[],CC=['#f4f4f2','#f4f4f2','#e4e6e8','#1c1e22','#1c1e22','#7c8288','#aab0b6','#34507e','#8e2f2b','#c9c2b0'];
  const VM=[3,5,7.5,12,14,19,24];
  for(let i=0;i<NC;i++){const r=R(),ty=r<.6?0:r<.92?1:2;K.push({id:i,ty,L:ty===2?10.4:4.5,hw:ty===2?1.27:.93,fx:0,fz:1,lane:ty===2?2:R()*3|0,st:'off',v:0,s:0,q:[],x:0,z:0,h:0,wait:0,col:ty===2?pick(CFG.bus):pick(CC),vis:0})}
  const laneOff=(w,l)=>{const n=clamp(Math.floor((w/2-.3)/3.1),1,3);return(Math.min(l,n-1)+.5)*Math.min(3.3,w/2/n)};
  const lock=new Map();
  function nextEdge(e,n){const l=carAdj[n];if(l.length===1)return null;const dx=NXx[n]-NXx[oth(e,n)],dz=NZz[n]-NZz[oth(e,n)];let t=0;const w=l.map(f=>{if(f===e)return 0;const m=oth(f,n),c=((NXx[m]-NXx[n])*dx+(NZz[m]-NZz[n])*dz)/(f.l*e.l),k=c<-.8?.01:(.35+Math.max(0,c)*1.3)*[0,.35,1,1.8,2.2,2,2][f.c]*(e.c>=4&&f.c>=4&&c>.7?3:1);t+=k;return k});let r=R()*t;for(let i=0;i<l.length;i++){r-=w[i];if(r<=0&&w[i])return l[i]}return l.find(f=>f!==e)}
  // the car's lane line: vertices with running distance
  function extend(k){while(k.q.length<2||k.q[k.q.length-1].d-k.s<70){const n=k.n,e=k.e,f=nextEdge(e,n),a=oth(e,n);if(!f){k.q.push({x:NXx[n],z:NZz[n],d:(k.q.length?k.q[k.q.length-1].d:0)+e.l,end:1,c:e.c});return}
      const b=oth(f,n),x1=(NXx[n]-NXx[a])/e.l,z1=(NZz[n]-NZz[a])/e.l,x2=(NXx[b]-NXx[n])/f.l,z2=(NZz[b]-NZz[n])/f.l,c=x1*x2+z1*z2,o1=laneOff(e.w,k.lane),o2=laneOff(f.w,k.lane),add=(x,z)=>{const p=k.q[k.q.length-1],d=p?p.d+hyp(x-p.x,z-p.z):0;k.q.push({x,z,d,n:junc[n]?n:-1,c:f.c,turn:c<.75?1:0,w:f.w})};
      if(c>-.3){const m=1+c,o=(o1+o2)/2;add(NXx[n]+(-z1-z2)/m*o,NZz[n]+(x1+x2)/m*o)}else{add(NXx[n]-z1*o1,NZz[n]+x1*o1);add(NXx[n]-z2*o2,NZz[n]+x2*o2)}
      k.e=f;k.n=b}}
  const at=(k,s)=>{const q=k.q;let i=0;while(i<q.length-2&&q[i+1].d<s)i++;const a=q[i],b=q[i+1]||a,l=b.d-a.d||1,t=(s-a.d)/l;return[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]};
  const CW=[0,.35,1,2.4,3,2.6,2.4];let pool=[],poolKey='',km=0;
  function refill(){const key=[Math.round(F[0]/60),Math.round(F[1]/60),Math.round(F[2]/80)].join();if(key===poolKey)return;poolKey=key;pool=[];km=0;let t=0;for(const e of CE){const x=(NXx[e.a]+NXx[e.b])/2,z=(NZz[e.a]+NZz[e.b])/2,d=hyp(x-F[0],z-F[1]);if(d<F[2]){km+=e.l/1000*[0,.3,.8,1.8,2.6,2,2][e.c];t+=e.l*CW[e.c]*(.4+.6*(1-d/F[2]));pool.push([t,e])}}}
  function spawn(k){if(!pool.length)return;const r=R()*pool[pool.length-1][0];let a=0,b=pool.length-1;while(a<b){const m=a+b>>1;pool[m][0]>r?b=m:a=m+1}const e=pool[a][1];if(k.ty===2&&(e.c<3&&R()<.9||e.w<6.5))return;const dir=R()<.5,n=dir?e.b:e.a,o=oth(e,n),dx=(NXx[n]-NXx[o])/e.l,dz=(NZz[n]-NZz[o])/e.l,lo=laneOff(e.w,k.lane),x=NXx[o]-dz*lo,z=NZz[o]+dx*lo;
    for(const m of K)if(m!==k&&m.st==='on'&&hyp(m.x-x,m.z-z)<14+k.L/2)return;let busy=false;around(HP,x,z,k.L/2+4,()=>busy=true);if(busy)return;k.q=[{x,z,d:0,n:-1,c:e.c,w:e.w,turn:0}];k.e=e;k.n=n;k.s=0;k.st='on';k.let=null;k.rv=0;k.v=VM[e.c]*.6;k.wait=0;k.vis=0;k.x=x;k.z=z;k.h=Math.atan2(dx,dz);aim(k);extend(k)}
  const free=k=>{for(const [n,m] of lock)if(m===k)lock.delete(n)};

  // ---------- spatial hash, rebuilt each step
  const HP=new Map(),HC=new Map(),HS=8;
  const put=(m,o)=>{const k=cell(o.x,o.z,HS);const l=m.get(k);l?l.push(o):m.set(k,[o])};
  function around(m,x,z,r,f){const a=Math.floor((x-r)/HS),b=Math.floor((x+r)/HS),d=Math.floor((z-r)/HS),e=Math.floor((z+r)/HS);for(let i=a;i<=b;i++)for(let j=d;j<=e;j++){const l=m.get(i*4096+j);if(l)for(const o of l)f(o)}}

  // ---------- keeping people and cars apart
  const HK=new Map();                          // parked cars, filled in when they are placed
  const WD=k=>k.L>9?1.27:.93,aim=k=>{k.fx=Math.sin(k.h);k.fz=Math.cos(k.h)};
  const inBox=(k,x,z,m)=>{const dx=x-k.x,dz=z-k.z;return Math.abs(dx*k.fx+dz*k.fz)<k.L/2+m&&Math.abs(dx*k.fz-dz*k.fx)<k.hw+m};
  let hitC=null;const carAt=(x,z,m)=>{hitC=null;around(HC,x,z,6.4,k=>{if(!hitC&&inBox(k,x,z,m))hitC=k});if(!hitC)around(HK,x,z,3,k=>{if(!hitC&&inBox(k,x,z,m))hitC=k});return hitC};
  // where a point lies relative to the car's own route: distance ahead, sideways offset, sideways direction
  let ra=0,rl=0,rnx=0,rnz=0;function rel(k,x,z,max){let m=1e9;const q=k.q;for(let i=0;i<q.length-1;i++){const A=q[i],C=q[i+1],l=C.d-A.d;if(l<.01||C.d<k.s-k.L)continue;if(A.d>k.s+max)break;const ux=(C.x-A.x)/l,uz=(C.z-A.z)/l,t=clamp((x-A.x)*ux+(z-A.z)*uz,0,l),dx=x-A.x-ux*t,dz=z-A.z-uz*t,d=dx*dx+dz*dz;if(d<m){m=d;ra=A.d+t-k.s;rl=dx*-uz+dz*ux;rnx=-uz;rnz=ux}}return m<1e9}
  const discs=k=>k.L>9?[-3.9,-1.3,1.3,3.9]:[-1.25,1.25];
  const touch=(k,x,z,fx,fz,o)=>{const r=(k.L>9?1.3:1)+(o.L>9?1.3:1)-.12;let m=1e9;for(const a of discs(k))for(const b of discs(o))m=Math.min(m,hyp(x+fx*a-o.x-o.fx*b,z+fz*a-o.z-o.fz*b)-r);return m};
  function carStep(k,dt){
    if(k.st==='fade'){k.vis-=dt*1.6;if(k.vis<=0)k.st='off';return}
    if(k.st!=='on')return;extend(k);aim(k);const fx=k.fx,fz=k.fz;let c=1;for(const q of k.q)if(q.d<=k.s)c=q.c;let vt=VM[c]*(k.ty===2?.85:1)*(.85+.3*(k.id%7)/7),stop=1e9;
    around(HC,k.x+fx*8,k.z+fz*8,14+k.v*.6,o=>{if(o===k)return;const dx=o.x-k.x,dz=o.z-k.z,a=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx),dot=o.fx*fx+o.fz*fz;if(a<=0||a>k.L/2+o.L/2+5+k.v*1.8||l>1.35+(o.L>9||k.L>9?.45:0)||dot<.35)return;
      if(dot<.93){const b=-(dx*o.fx+dz*o.fz);if(b>0&&k.id<o.id)return}const g=a-k.L/2-o.L/2-1.7;if(g<stop){stop=g;k.why=dot<.93?'merge':'queue'}});
    for(const q of k.q){const d=q.d-k.s;if(d<-7)continue;if(d>45)break;if(q.turn&&d>-3)vt=Math.min(vt,4.2+Math.max(0,d)*.45);
      if(q.n>=0&&d<9+k.L/2+k.v*.5){const o=lock.get(q.n);if(o&&o!==k&&o.st==='on'){const s=o.fx*fx+o.fz*fz,tn=j=>j.q.some(u=>u.n===q.n&&u.turn),clash=Math.abs(s)<.75||s<=-.75&&(q.turn||tn(o));
          if(d>k.L/2+2&&clash){if(hyp(o.x-q.x,o.z-q.z)>o.L/2+5&&(k.wait>5&&stop>d||k.wait>11&&o.wait>1))lock.set(q.n,k);else{const g=d-k.L/2-5;if(g<stop){stop=g;k.why='lock'}}}}else if(stop>d)lock.set(q.n,k)}}
    // two cars nose to nose: one backs off and lets the other through
    if(k.let){k.lt-=dt;if(k.lt<=0||k.let.st!=='on'||hyp(k.let.x-k.x,k.let.z-k.z)>k.L/2+k.let.L/2+4)k.let=null;else stop=Math.min(stop,0)}
    // people: always stop for anyone on the road or about to walk across this lane, and give way to anyone waiting at the kerb
    const rg=Math.min(46,9+k.v*1.1+k.v*k.v/8+k.L/2);k.yl=null;
    around(HP,k.x+fx*rg*.45,k.z+fz*rg*.45,rg*.55+8,p=>{if(!rel(k,p.x,p.z,rg+3))return;const a=ra-k.L/2;if(a<-1.2||a>rg)return;const l=Math.abs(rl);
      if(p.on){const vl=(Math.sin(p.h)*rnx+Math.cos(p.h)*rnz)*(p.run||0),l2=rl+vl*Math.min(4.5,Math.max(0,a)/Math.max(k.v,1.6)+.6);if(Math.min(l,Math.abs(l2))<k.hw+.75||rl*l2<0)if(a-2.1<stop){stop=a-2.1;k.why='person'}}
      else if(p.want&&p.ew){if(l<p.ew+2&&(k.v<1.5||a>k.v*k.v/9+2.2)){if(a-3.1<stop){stop=a-3.1;k.why='kerb'}k.yl=p}}
      else if(l<k.hw+.3)stop=Math.min(stop,a-1.1)});
    if(stop<1e9)vt=Math.min(vt,Math.sqrt(9*Math.max(0,stop)));k.v+=clamp(vt-k.v,-8*dt,2.6*dt);if(k.v<.05||stop<=0&&k.v<.5)k.v=0;
    const ox=k.x,oz=k.z,oh=k.h,os=k.s,rev=k.let&&k.rv>0;if(rev){k.rv-=1.4*dt;k.v=0;k.s=Math.max(k.q[0].d+k.L*.34,k.s-1.4*dt)}else k.s+=k.v*dt;
    const e=k.q[k.q.length-1];if(e.end&&k.s>e.d-3){k.st='fade';free(k);return}
    const a=at(k,k.s+k.L*.33),b=at(k,Math.max(k.q[0].d,k.s-k.L*.33));k.x=(a[0]+b[0])/2;k.z=(a[1]+b[1])/2;if(hyp(a[0]-b[0],a[1]-b[1])>.3){const h=Math.atan2(a[0]-b[0],a[1]-b[1]);k.h+=Math.atan2(Math.sin(h-k.h),Math.cos(h-k.h))*Math.min(1,dt*9)}aim(k);
    // last resort: never move a car into a person or another car
    let bad=false,by=null;if(k.v>0||rev){around(HP,k.x,k.z,k.L/2+1.6,p=>{if(!bad&&inBox(k,p.x,p.z,.3)&&(rev||(p.x-k.x)*k.fx+(p.z-k.z)*k.fz>-k.L*.25))bad=true});
      if(!bad)around(HC,k.x,k.z,12,o=>{if(o===k||bad)return;const m=touch(k,k.x,k.z,k.fx,k.fz,o);if(m<0&&m<touch(k,ox,oz,fx,fz,o)-1e-4){bad=true;by=o}})}
    if(bad){k.why='body';k.x=ox;k.z=oz;k.h=oh;k.s=os;k.v=0;aim(k);if(rev)k.rv=0;else if(by&&k.wait>1.6&&!k.let&&!by.let&&by.v<.5&&(k.id>by.id||by.wait<1||k.wait>6)){k.let=by;k.rv=k.L>9?3:5;k.lt=11}}
    k.wait=k.v<.4?k.wait+dt:Math.max(0,k.wait-dt*3);if(k.wait>(k===sel?1e9:32)){k.st='fade';stat.fade++;stat.why=stat.why||{};stat.why[k.why]=(stat.why[k.why]||0)+1;free(k);return}
    while(k.q.length>3&&k.q[2].d<k.s-k.L){const q=k.q.shift();if(q.n>=0&&lock.get(q.n)===k)lock.delete(q.n)}for(const q of k.q)if(q.n>=0&&q.d<k.s-k.L*.5-3&&lock.get(q.n)===k)lock.delete(q.n);
    k.vis=Math.min(1,k.vis+dt*2)}

  let T=clock;                                 // running total of map minutes
  function face(p,h,dt){p.h+=Math.atan2(Math.sin(h-p.h),Math.cos(h-p.h))*Math.min(1,dt*8)}
  const stat={hop:0,fade:0};
  const PM=.34;                                // elbow room a person keeps from a car body
  function move(p,x,z,v,dt){const d=hyp(x-p.x,z-p.z);if(d<v*dt+.05){if(!carAt(x,z,PM)){p.x=x;p.z=z}return true}
    const ux=(x-p.x)/d,uz=(z-p.z)/d,nx=p.x+ux*v*dt,nz=p.z+uz*v*dt,c=carAt(nx,nz,PM);if(!c){p.x=nx;p.z=nz;p.jam=Math.max(0,p.jam-dt);face(p,Math.atan2(ux,uz),dt);return false}
    if(d<3&&carAt(x,z,PM))return true;          // that spot is taken: carry on to the next one
    // walk round the car along whichever side is in the way
    const dx=p.x-c.x,dz=p.z-c.z,lz=dx*c.fx+dz*c.fz,lx=dx*c.fz-dz*c.fx,flank=Math.abs(lx)/(c.hw+PM)>Math.abs(lz)/(c.L/2+PM),tx=flank?c.fx:c.fz,tz=flank?c.fz:-c.fx,s=ux*tx+uz*tz;
    if(p.slc!==c){p.slc=c;p.sls=Math.abs(s)>.12?Math.sign(s):flank?(c.v>0?-1:lz>0?1:-1):(lx>0?1:-1)}
    const sx=p.x+tx*p.sls*v*dt,sz=p.z+tz*p.sls*v*dt;if(!carAt(sx,sz,PM-.02)){p.x=sx;p.z=sz;face(p,Math.atan2(tx*p.sls,tz*p.sls),dt)}else p.sls*=-1;p.jam+=dt;if(p.jam>9){p.jam=0;p.hop=1;stat.hop++}return false}
  // is a car going to get here before this person is across?
  function danger(p,w){let t=false;around(HC,p.x,p.z,46,k=>{if(t||k.v<.6||k.yl===p||k.st!=='on')return;if(!rel(k,p.x,p.z,60))return;const a=ra-k.L/2;if(a<-k.L-.8||Math.abs(rl)>w+2.5)return;if(a/k.v<(Math.abs(rl)+1.7)/1.9+1)t=true});return t}
  function dodge(p,dt){const c=carAt(p.x,p.z,.24);if(!c)return;const dx=p.x-c.x,dz=p.z-c.z,lz=dx*c.fx+dz*c.fz,lx=dx*c.fz-dz*c.fx,gx=c.hw+.3-Math.abs(lx),gz=c.L/2+.3-Math.abs(lz),m=Math.min(p.vis<.5?9:3.2*dt,Math.min(gx,gz)+.02);if(gx<gz){const s=lx<0?-1:1;p.x+=c.fz*s*m;p.z-=c.fx*s*m}else{const s=lz<0?-1:1;p.x+=c.fx*s*m;p.z+=c.fz*s*m}}
  function manStep(p,dt,dm){if(p.dead)return;if(p.st==='edit'){p.vis=1;p.amp=0;p.run=0;p.ph+=dt*2.4;return}const n=p.need;
    if(!p.ext){const inn=p.st==='in'||p.st==='spot',a=p.act;n.hunger-=dm*.13;n.energy-=dm*(a==='home'&&inn?-.32:.075);n.fun-=dm*.09;n.social-=dm*.085;n.study-=dm*.085;
      if(inn){if(a==='eat')n.hunger+=dm*2.6;if(a==='class'||a==='study')n.study+=dm*1.05,n.fun-=dm*.12;if(a==='sport')n.fun+=dm*1.2,n.energy-=dm*.2;if(a==='park')n.fun+=dm*1.0,n.energy+=dm*.15;if(a==='fun')n.fun+=dm*1.4,n.social+=dm*.9;if(a==='home')n.fun+=dm*.25}
      for(const k in n)n[k]=clamp(n[k],2,100)}
    p.cool-=dt;let run=0;if(p.vis>.1&&p.st!=='in'&&p.st!=='gone')dodge(p,dt);
    if(p.st==='walk'){const late=p.act==='class'&&n.study<35,q=p.pts[p.pi];let v=p.sp*(late?1.6:1);
      if(p.hop){p.vis-=dt*3;if(p.vis<=0){p.hop=0;p.vis=0;while(p.pi<p.pts.length-1&&carAt(p.pts[p.pi][0],p.pts[p.pi][1],PM))p.pi++;const t=p.pts[p.pi];if(t){p.x=t[0];p.z=t[1];p.pi++}}}   // boxed in for too long: slip out of view and carry on further along
      else{p.ck-=dt;if(p.ck<=0&&q){p.ck=.12+R()*.06;p.on=roadAt(p.x,p.z).s<-.12;p.ew=0;if(!p.on){const d=hyp(q[0]-p.x,q[1]-p.z);let x=p.x,z=p.z;if(d>1.1||!p.pts[p.pi+1]){const k=Math.min(1.1,d)/(d||1);x+=(q[0]-x)*k;z+=(q[1]-z)*k}else{const w=p.pts[p.pi+1],e=hyp(w[0]-q[0],w[1]-q[1])||1,k=Math.min(1,(1.1-d)/e);x=q[0]+(w[0]-q[0])*k;z=q[1]+(w[1]-q[1])*k}const a=roadAt(x,z);if(a.s<-.12)p.ew=a.e.w}}
        if(p.ew&&!p.on&&danger(p,p.ew)){p.hold+=dt;p.want=p.hold>.7?1:0;if(q)face(p,Math.atan2(q[0]-p.x,q[1]-p.z),dt);v=0}else{if(!p.ew){p.hold=0;p.want=0}if(p.on)v=Math.max(v,1.75)*1.15}
        run=v;if(!q||v&&move(p,q[0],q[1],v,dt)){p.pi++;p.ck=0;if(p.pi>=p.pts.length){p.on=false;p.want=0;arrive(p)}}p.vis=Math.min(1,p.vis+dt*3)}}
    else if(p.st==='spot'){p.vis=Math.min(1,p.vis+dt*3);if(p.sub==='jog'){const v=2.9+p.sp*.5;run=v;p.tr+=v*dt;const q=trackAt(p.ven.out,p.tr);p.h=Math.atan2(q[0]-p.x,q[1]-p.z);p.x=q[0];p.z=q[1]}
      else if(p.sub==='play'){const b=p.ven.ball;if(!p.tgt||R()<dt*.25)p.tgt=b&&R()<.45?[b.x+(R()-.5)*3,b.z+(R()-.5)*3]:spotIn(p.ven);const v=p.idle>0?0:3.1;if(p.idle>0)p.idle-=dt;else{run=v;if(move(p,p.tgt[0],p.tgt[1],v,dt)){p.tgt=null;p.idle=R()*2.2}}}
      if(T>p.until){p.pose=0;p.from=null;go(p,choose(p))}}
    else if(p.st==='talk'){const m=p.mate;if(m)face(p,Math.atan2(m.x-p.x,m.z-p.z),dt);n.social=Math.min(100,n.social+dt*3.2);p.tk-=dt;if(p.tk<=0){p.st=p.was;p.pose=p.wp;p.mate=null;p.cool=18+R()*40}}
    else if(p.st==='in'){p.vis=Math.max(0,p.vis-dt*4);if(T>p.until&&jobs.length<30)go(p,choose(p))}
    else if(p.st==='gone'){p.vis=0;if(p.ext&&T>p.until)p.until=T+1,roamQ.push(p)}
    p.amp+=((run?Math.min(1,.45+run*.2):0)-p.amp)*Math.min(1,dt*7);p.ph+=run?dt*(3.2+run*2.5):dt*2.4;p.run=run}
  const inRoad=p=>{const q=roadAt(p.x,p.z),e=q.e;if(q.s<.35)return true;if(!e||q.s>8)return false;for(const n of[e.a,e.b])if(junc[n]&&hyp(NXx[n]-p.x,NZz[n]-p.z)<e.w/2+4.5)return true;return false};
  const roamQ=[];
  function meet(){for(let i=0;i<10;i++){const p=P[R()*P.length|0];if(p.cool>0||p.st!=='walk'&&!(p.st==='spot'&&p.sub==='rest'))continue;let m=null;around(HP,p.x,p.z,2.6,o=>{if(o!==p&&!m&&o.cool<=0&&(o.st==='walk'||o.st==='spot'&&o.sub==='rest')&&hyp(o.x-p.x,o.z-p.z)<2.6)m=o});if(!m)continue;if(inRoad(p)||inRoad(m))continue;
      const t=6+R()*8;for(const [a,b] of [[p,m],[m,p]]){a.was=a.st;a.wp=a.pose;a.st='talk';a.pose=1;a.mate=b;a.tk=t;a.say=null}}}

  // ---------- balls on the pitches
  const balls=V.sport.filter(v=>v.out&&v.out.play).map(v=>{const o=new T3.Mesh(new T3.IcosahedronGeometry(.24,1),new T3.MeshLambertMaterial({color:'#fff'}));scene.add(o);return v.ball={v,o,x:v.x,z:v.z,t:null,h:0}});
  function ballStep(b,dt){if(!b.t||hyp(b.t.x-b.x,b.t.z-b.z)<.7){const l=P.filter(p=>p.st==='spot'&&p.sub==='play'&&p.ven===b.v);if(!l.length){b.o.visible=false;return}b.o.visible=true;b.t=pick(l);b.k=0;b.d=hyp(b.t.x-b.x,b.t.z-b.z)}const d=hyp(b.t.x-b.x,b.t.z-b.z),v=Math.min(d,dt*9);b.x+=(b.t.x-b.x)/(d||1)*v;b.z+=(b.t.z-b.z)/(d||1)*v;b.o.position.set(b.x,gy(b.x,b.z)+.25+Math.sin(Math.PI*clamp(d/(b.d||1),0,1))*Math.min(3,b.d*.12),b.z)}

  // ---------- meshes
  const uN={value:0};
  function merge(list){const Ps=[],Ns=[],Cs=[];for(let [g,a,b=0] of list){g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,n=g.attributes.normal.array;Ps.push(...p);Ns.push(...n);for(let i=0;i<p.length/3;i++)Cs.push(a/8,b/8,0)}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(Ps,3));g.setAttribute('normal',new T3.Float32BufferAttribute(Ns,3));g.setAttribute('color',new T3.Float32BufferAttribute(Cs,3));return g}
  const box=(w,h,d,x,y,z)=>new T3.BoxGeometry(w,h,d).translate(x,y,z);
  const man=merge([[box(.15,.74,.17,.1,.5,0),3,1],[box(.15,.74,.17,-.1,.5,0),3,2],[box(.16,.11,.29,.1,.06,.05),4,1],[box(.16,.11,.29,-.1,.06,.05),4,2],
    [new T3.CylinderGeometry(.21,.18,.58,8).scale(1,1,.68).translate(0,1.12,0),2],[box(.11,.5,.13,.28,1.13,0),2,3],[box(.11,.5,.13,-.28,1.13,0),2,4],[box(.1,.12,.11,.28,.83,0),0,3],[box(.1,.12,.11,-.28,.83,0),0,4],
    [new T3.SphereGeometry(.17,9,7).translate(0,1.6,0),0],[new T3.SphereGeometry(.188,9,5,0,6.2832,0,1.75).rotateX(-.35).translate(0,1.625,-.012),1],[box(.31,.38,.16,0,1.16,-.22),5],[box(.3,.3,.09,0,1.47,-.14),6],[box(.03,.045,.02,.062,1.605,.158),7],[box(.03,.045,.02,-.062,1.605,.158),7],[box(.062,.014,.02,0,1.532,.151),7]]);
  const NP=P.length+ADD+2,mat=new T3.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=s=>{s.vertexShader='attribute vec3 iSk,iHr,iSh,iPt;attribute vec4 iA,iB;\n'+s.vertexShader.replace('#include <color_vertex>','float pt=floor(color.r*8.+.5);vColor=pt<.5?iSk:pt>6.5?vec3(.028,.02,.02):pt<1.5||pt>5.5?iHr:pt<2.5?iSh:pt<3.5?iPt:pt<4.5?vec3(.75,.74,.72):iSh*.35+vec3(.02);')
    .replace('#include <begin_vertex>',`vec3 transformed=position;{float lb=floor(color.g*8.+.5),pp=floor(color.r*8.+.5);if(lb>.5){float leg=step(lb,2.5),sd=(lb<1.5||lb>3.5)?1.:-1.,pv=leg>.5?.86:1.36,an=sin(iA.x)*iA.y*sd*(leg>.5?.8:.7);
      if(iA.z>1.5){an=leg>.5?-1.5:-.55;}else if(iA.z>.5&&lb>3.5)an=-1.1+sin(iA.x*2.6)*.45;float y=transformed.y-pv,z=transformed.z,c=cos(an),s=sin(an);transformed.y=pv+y*c-z*s;transformed.z=y*s+z*c;}
      transformed.y+=abs(cos(iA.x))*.045*iA.y-(iA.z>1.5?.74:0.);if(pp>4.5&&pp<5.5&&iB.x<.5||pp>5.5&&pp<6.5&&iB.y<.5)transformed=vec3(0.,1.2,0.);}`)};
  const men=new T3.InstancedMesh(man,mat,NP);men.frustumCulled=false;men.receiveShadow=true;const iA=new T3.InstancedBufferAttribute(new Float32Array(NP*4),4),iB=new T3.InstancedBufferAttribute(new Float32Array(NP*4),4);iA.setUsage(T3.DynamicDrawUsage);
  ['iSk','iHr','iSh','iPt'].forEach((k,j)=>{const a=new Float32Array(NP*3);P.forEach((p,i)=>a.set(lin(p.col[j]),i*3));man.setAttribute(k,new T3.InstancedBufferAttribute(a,3))});P.forEach((p,i)=>iB.setXY(i,p.bag,p.long));man.setAttribute('iA',iA);man.setAttribute('iB',iB);
  paintMan=p=>{['iSk','iHr','iSh','iPt'].forEach((k,j)=>{const a=man.attributes[k];a.setXYZ(p.id,...lin(p.col[j]));a.needsUpdate=true});iB.setXY(p.id,p.bag,p.long);iB.needsUpdate=true};
  const prof=(pts,w)=>new T3.ExtrudeGeometry(new T3.Shape(pts.map(p=>new T3.Vector2(...p))),{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateY(-Math.PI/2),wheel=(x,z,r)=>new T3.CylinderGeometry(r,r,.22,8).rotateZ(Math.PI/2).translate(x,r,z);
  const lights=(w,z0,z1,y)=>[[box(.36,.16,.05,w*.34,y,z1),3],[box(.36,.16,.05,-w*.34,y,z1),3],[box(.34,.15,.05,w*.35,y+.06,z0),4],[box(.34,.15,.05,-w*.35,y+.06,z0),4]];
  const wh=(w,a,b,r)=>[wheel(w,a,r),wheel(-w,a,r),wheel(w,b,r),wheel(-w,b,r)].map(g=>[g,2]);
  const sedan=merge([[prof([[-2.24,.3],[-2.26,.84],[-1.6,.97],[1.05,.95],[2.12,.76],[2.26,.32]],1.78),0],[prof([[-1.72,.95],[-1.12,1.4],[.28,1.42],[1.2,.93]],1.54),1],[prof([[-1.14,1.38],[-1.1,1.45],[.26,1.47],[.3,1.4]],1.5),0],...wh(.84,-1.35,1.38,.32),...lights(1.78,-2.27,2.25,.62)]);
  const suv=merge([[prof([[-2.22,.36],[-2.26,1.02],[1.05,1.05],[2.1,.93],[2.26,.38]],1.86),0],[prof([[-2.16,1.0],[-1.95,1.58],[.3,1.62],[1.15,1.03]],1.64),1],[prof([[-1.97,1.56],[-1.92,1.68],[.26,1.7],[.33,1.6]],1.62),0],...wh(.88,-1.38,1.4,.37),...lights(1.86,-2.28,2.25,.78)]);
  const bus=merge([[box(2.5,1.25,10.4,0,1.0,0),0],[box(2.46,1.05,10.3,0,2.12,0),1],[box(2.5,.42,10.4,0,2.83,0),0],...[-3.6,-1.4,.8,3].map(z=>[box(2.52,1.06,.14,0,2.12,z),0]),...wh(1.16,-3.1,3.3,.48),...lights(2.5,-5.21,5.21,.78)]);
  const cmat=()=>{const m=new T3.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uN=uN;s.vertexShader='attribute vec3 iC;varying float vE;\n'+s.vertexShader.replace('#include <color_vertex>','float pt=floor(color.r*8.+.5);vE=pt>3.5?2.:pt>2.5?1.:0.;vColor=pt<.5?iC:pt<1.5?vec3(.045,.06,.08):pt<2.5?vec3(.018):pt<3.5?vec3(.85):vec3(.45,.02,.02);');
    s.fragmentShader='uniform float uN;varying float vE;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=(vE>1.5?vec3(.9,.04,.03):vE>.5?vec3(1.,.93,.78):vec3(0.))*uN;')};return m};
  const inst=(g,n,dyn)=>{const m=new T3.InstancedMesh(g.clone(),cmat(),n);m.frustumCulled=false;m.receiveShadow=true;if(dyn)m.instanceMatrix.setUsage(T3.DynamicDrawUsage);m.geometry.setAttribute('iC',new T3.InstancedBufferAttribute(new Float32Array(n*3),3));return m};
  const kinds=[sedan,suv,bus].map((g,ty)=>{const l=K.filter(k=>k.ty===ty),m=inst(g,Math.max(1,l.length),1);l.forEach((k,i)=>{k.i=i;m.geometry.attributes.iC.setXYZ(i,...lin(k.col))});return{m,l}});
  const group=new T3.Group();scene.add(group);group.add(men,...kinds.map(k=>k.m));
  const m4=new T3.Matrix4(),qt=new T3.Quaternion(),e3=new T3.Euler(0,0,0,'YXZ'),v1=new T3.Vector3(),v2=new T3.Vector3();
  // parked cars
  {const L=[];for(let i=1;i<lot.length;i+=3)L.push([wx(lot[i]),wz(lot[i+1]),lot[i+2]*Math.PI/180]);L.sort((a,b)=>hyp(a[0]-C0[0],a[1]-C0[1])-hyp(b[0]-C0[0],b[1]-C0[1]));L.length=Math.min(L.length,small?520:1300);
   [sedan,suv].forEach((g,t)=>{const l=L.filter((_,i)=>(i*7%10<6?0:1)===t),m=inst(g,Math.max(1,l.length));l.forEach(([x,z,h],i)=>{const a=h+(R()<.35?Math.PI:0),s=.97+R()*.06,y=gy(x,z),dy=(gy(x+Math.sin(a)*1.4,z+Math.cos(a)*1.4)-gy(x-Math.sin(a)*1.4,z-Math.cos(a)*1.4))/2.8;m4.compose(v1.set(x,y+.03,z),qt.setFromEuler(e3.set(-Math.atan(dy),a,0)),v2.set(s,s,s));m.setMatrixAt(i,m4);m.geometry.attributes.iC.setXYZ(i,...lin(pick(CC)));const o={x,z,h:a,L:4.5,hw:.93,v:0,fx:Math.sin(a),fz:Math.cos(a)};put(HK,o)});m.material.onBeforeCompile=(f=>s=>{f(s);s.uniforms.uN={value:0}})(m.material.onBeforeCompile);group.add(m)})}
  // soft shadows underfoot and headlight pools
  const blob=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,31);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.55,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T3.CanvasTexture(cv)})();
  const flat=(n,mt)=>{const m=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),mt,n);m.frustumCulled=false;m.instanceMatrix.setUsage(T3.DynamicDrawUsage);group.add(m);return m};
  const shd=flat(NP+NC,new T3.MeshBasicMaterial({map:blob,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));shd.renderOrder=2;
  const beamT=(()=>{const cv=document.createElement('canvas');cv.width=64;cv.height=128;const g=cv.getContext('2d'),im=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const u=(x-32)/32,v=1-y/127,w=.34+.6*v,a=Math.max(0,1-Math.pow(Math.abs(u)/w,2))*Math.pow(1-v,1.4)*Math.min(1,v*9),i=(y*64+x)*4;im.data[i]=255*a;im.data[i+1]=226*a;im.data[i+2]=170*a;im.data[i+3]=255}g.putImageData(im,0,0);return new T3.CanvasTexture(cv)})();
  const beam=flat(NC,new T3.MeshBasicMaterial({map:beamT,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));beam.renderOrder=3;
  const arrow=new T3.Mesh(new T3.ConeGeometry(.24,.5,4,1).rotateX(Math.PI),new T3.MeshBasicMaterial({color:new T3.Color('#ff6a2b').convertSRGBToLinear()}));arrow.visible=false;group.add(arrow);

  // ---------- painted lines: centre lines, lane dashes, crossings
  const marks=(()=>{let cur=null;const Pp=[],Cc=[],Y=lin('#e7b93c'),Wt=lin('#f3f2ee'),quad=(ax,az,bx,bz,w,col)=>{const l=hyp(bx-ax,bz-az);if(l<.1)return;const n=Math.ceil(l/5),ox=-(bz-az)/l*w/2,oz=(bx-ax)/l*w/2;for(let i=0;i<n;i++){if(cur&&under(cur,lerp(ax,bx,(i+.5)/n),lerp(az,bz,(i+.5)/n)))continue;const x1=lerp(ax,bx,i/n),z1=lerp(az,bz,i/n),x2=lerp(ax,bx,(i+1)/n),z2=lerp(az,bz,(i+1)/n),v=[[x1-ox,z1-oz],[x1+ox,z1+oz],[x2+ox,z2+oz],[x2-ox,z2-oz]].map(p=>[p[0],gy(p[0],p[1])+.07,p[1]]);for(const k of [0,1,2,0,2,3]){Pp.push(...v[k]);Cc.push(...col)}}};
    const under=(e,x,z)=>{const l=EG.get(cell(x,z,ES));for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=EG.get(cell(x+i*ES,z+j*ES,ES));if(l)for(const f of l){if(f===e||!f.car||f.c<2||f.w<e.w-1||f.a===e.a||f.a===e.b||f.b===e.a||f.b===e.b)continue;const ax=NXx[f.a],az=NZz[f.a],dx=NXx[f.b]-ax,dz=NZz[f.b]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(f.l*f.l),0,1);if(hyp(ax+dx*t-x,az+dz*t-z)<f.w/2-.6&&(f.w>e.w+.4||f.a<e.a))return true}}return false};
    for(const e of CE){if(e.c<2||e.w<6)continue;const dx=(NXx[e.b]-NXx[e.a])/e.l,dz=(NZz[e.b]-NZz[e.a])/e.l,t=n=>junc[n]?Math.max(4.5,e.w*.45)+3.6:0;let s0=t(e.a),s1=e.l-t(e.b);const p=(s,o)=>[NXx[e.a]+dx*s-dz*o,NZz[e.a]+dz*s+dx*o];
      cur=e;if(s1-s0>1){const a=p(s0,0),b=p(s1,0);if(e.w>14){for(const o of[-.22,.22]){const a=p(s0,o),b=p(s1,o);quad(...a,...b,.15,Y)}}else quad(...a,...b,.17,Y);
        const n=clamp(Math.floor((e.w/2-.3)/3.1),1,3);for(let i=1;i<n;i++)for(const sg of[-1,1])for(let s=s0+1;s+3<s1;s+=8)quad(...p(s,sg*i*Math.min(3.3,e.w/2/n)),...p(s+3,sg*i*Math.min(3.3,e.w/2/n)),.14,Wt)}
      cur=null;const mx=(NXx[e.a]+NXx[e.b])/2,mz=(NZz[e.a]+NZz[e.b])/2;if(hyp(mx-C0[0],mz-C0[1])>1150||e.w>26)continue;for(const [n,sg] of[[e.a,1],[e.b,-1]]){if(!junc[n]||carAdj[n].filter(f=>f.c>1&&f.w>=6).length<3||e.w<7&&(n*7)%5>1&&!carAdj[n].some(f=>f.w>9)||junc[e.a]&&junc[e.b]&&e.l<26||under(e,mx,mz))continue;const s=(sg>0?0:e.l)+sg*(Math.max(4.5,e.w*.45)+.3);if(e.l<Math.max(4.5,e.w*.45)+4)continue;for(let o=-e.w/2+.7;o<e.w/2-.4;o+=1.05)quad(...p(s,o),...p(s+sg*2.7,o),.52,Wt)}}
    const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(Pp,3));g.setAttribute('color',new T3.Float32BufferAttribute(Cc,3));const nn=new Float32Array(Pp.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));
    const m=new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;scene.add(m);return m})();

  // ---------- main loop
  let speed=1,sel=null,fol=false,on=true,mt=0;
  function step(dt){const ds=dt*speed;if(!ds||!on)return;const n=Math.ceil(ds/.08),h=ds/n,dm=h*.5;
    for(let i=0;i<6&&jobs.length;i++)depart(jobs.shift());for(let i=0;i<3&&roamQ.length;i++){const p=roamQ.shift();if(p.st==='gone')roam(p)}
    refill();for(const k of K){if(k.st==='on'){const d=hyp(k.x-F[0],k.z-F[1]);if(d>F[2]*1.35&&k!==sel){k.st='off';free(k)}}}
    const want=Math.min(NC,8+km*15)*(hour()<5.5||hour()>23?.3:hour()>21?.6:1);let act=0,tries=0;for(const k of K)if(k.st==='on')act++;for(const k of K)if(k.st==='off'&&act<want&&tries<12){spawn(k);tries++;if(k.st==='on')act++}
    const ext=P.filter(p=>p.ext),nx=Math.min(NEx,12+km*9)*(hour()<6?.1:hour()>22?.4:1);ext.forEach((p,i)=>{if((i>=nx||hyp(p.x-F[0],p.z-F[1])>F[2]*1.5+80)&&p.st!=='gone'&&p!==sel){p.st='gone';p.until=T+R()*3}else if(p.st==='gone'&&i>=nx)p.until=T+5});
    for(let i=0;i<n;i++){T+=dm;clock=(clock+dm)%1440;HP.clear();HC.clear();for(const p of P)if(p.vis>.1&&p.st!=='in'&&p.st!=='gone')put(HP,p);for(const k of K)if(k.st==='on'){aim(k);put(HC,k)}for(const k of K)carStep(k,h);for(const p of P)manStep(p,h,dm);for(const b of balls)ballStep(b,h)}
    meet()}
  const slope=(x,z,h,l)=>-Math.atan((gy(x+Math.sin(h)*l,z+Math.cos(h)*l)-gy(x-Math.sin(h)*l,z-Math.cos(h)*l))/(2*l));
  function draw(d,night,tm){uN.value=night;const S=clamp(d/210,1.1,2.7),SC=clamp(d/900,1,1.35);marks.visible=d<1500;
    for(let i=0;i<P.length;i++){const p=P[i],s=p.vis*S*(p===sel?1.06:1);if(s<.02){m4.makeScale(0,0,0);men.setMatrixAt(i,m4);shd.setMatrixAt(i,m4);continue}p.y=gy(p.x,p.z);qt.setFromEuler(e3.set(p.run>2.4?.12:0,p.h,0));m4.compose(v1.set(p.x,p.y+.02,p.z),qt,v2.set(s,s,s));men.setMatrixAt(i,m4);iA.setXYZW(i,p.ph,p.amp,p.pose,0);qt.identity();m4.compose(v1.set(p.x,p.y+.06,p.z),qt,v2.set(s*1.05,1,s*1.05));shd.setMatrixAt(i,m4)}
    for(const {m,l} of kinds)for(const k of l){const s=k.st==='on'||k.st==='fade'?SC*(.2+.8*k.vis):0;if(!s){m4.makeScale(0,0,0);m.setMatrixAt(k.i,m4);shd.setMatrixAt(NP+k.id,m4);beam.setMatrixAt(k.id,m4);continue}k.y=gy(k.x,k.z);const a=slope(k.x,k.z,k.h,k.L*.4);qt.setFromEuler(e3.set(a,k.h,0));m4.compose(v1.set(k.x,k.y+.03,k.z),qt,v2.set(s,s,s));m.setMatrixAt(k.i,m4);m4.compose(v1.set(k.x,k.y+.07,k.z),qt,v2.set((k.ty===2?3.6:2.7)*s,1,(k.L+1.4)*s));shd.setMatrixAt(NP+k.id,m4);
        if(night>.15){const f=k.L/2+4.6;m4.compose(v1.set(k.x+Math.sin(k.h)*f*s,gy(k.x+Math.sin(k.h)*f*s,k.z+Math.cos(k.h)*f*s)+.12,k.z+Math.cos(k.h)*f*s),qt,v2.set(5.2*s,1,9*s))}else m4.makeScale(0,0,0);beam.setMatrixAt(k.id,m4)}
    beam.visible=night>.15;beam.material.opacity=1;beam.material.color.setScalar(night*.75);shd.material.opacity=lerp(.42,.25,night);
    men.instanceMatrix.needsUpdate=iA.needsUpdate=shd.instanceMatrix.needsUpdate=beam.instanceMatrix.needsUpdate=true;for(const k of kinds)k.m.instanceMatrix.needsUpdate=true;
    arrow.visible=!!sel&&sel.vis>.1&&sel.st!=='edit';if(arrow.visible){const s=sel.name?S:SC*1.5,hh=sel.name?(sel.pose>1.5?1.5:2.25):(sel.ty===2?4:2.7);arrow.scale.setScalar(s*(sel.name?1:1.3));arrow.position.set(sel.x,gy(sel.x,sel.z)+(hh+Math.sin(tm*3)*.09)*s,sel.z);arrow.rotation.y=tm*1.6}}
  const go2=(p,k,v)=>{if(p.st==='in')p.from=p.ven;p.mate&&(p.mate.tk=0);p.cool=30;if(p.st==='gone')return;go(p,k,v)};
  const bat=n=>{n=n.replace(/\s*\(.*?\)\s*$/,'');const c=n[n.length-1],k=c.charCodeAt(0);return k>=44032&&k<=55203?(k-44032)%28:{0:21,1:8,3:16,6:1,7:8,8:8}[c]||0},ro=n=>n+([0,8].includes(bat(n))?'로':'으로'),wa=n=>n+(bat(n)?'과':'와');
  const where=p=>{if(!p.ven)return'생각하는 중';const nm=p.ven.b?(p.ven.b.n||p.ven.b.alias||'건물'):p.ven.n;return p.st==='talk'?(p.mate?wa(p.mate.name)+' ':'')+'수다 떠는 중':p.ext?'동네 걷는 중':p.st==='walk'||p.st==='wait'?ro(nm)+' 가는 중':nm+'에서 '+ACT[p.act][0]};
  function hit(x,y,cam,W,H,d){let best=null,m=small?30:20;if(!on)return null;const t=(o,h,r)=>{v1.set(o.x,o.y+h,o.z).project(cam);if(v1.z>1)return;const q=hyp((v1.x+1)/2*W-x,(1-v1.y)/2*H-y)-r;if(q<m){m=q;best=o}},k=H/(2*Math.tan(cam.fov*Math.PI/360));if(d<620)for(const p of P)if(p.vis>.5&&p.st!=='in')t(p,1,0);if(d<900)for(const c of K)if(c.st==='on'){t(c,.8,Math.min(26,2.2*k/Math.max(1,hyp(c.x-cam.position.x,c.z-cam.position.z))))}return best}
  return {MINE,GUEST:ADD-MINE,made,settle,
    clean:(o,i)=>tidy(o,{i,n:'학생',m:'자유전공',c:[LOOK.skin[1],LOOK.hair[0],LOOK.top[0],LOOK.leg[0]]}),LOOK,TRAIT,MJ,homeNames,looks,rname,create,apply,remove,spot,okAt,
    // is there a building or a car between two points?
    blocked(x,z,x2,z2){if(blocked(x,z,x2,z2))return true;const n=Math.ceil(hyp(x2-x,z2-z)/.8);for(let i=1;i<=n;i++)if(carAt(lerp(x,x2,i/n),lerp(z,z2,i/n),.45))return true;return false},own:()=>P.filter(p=>p.own&&p.st!=='edit'),
    // hold somebody still for editing, then let them get on with the day
    hold(p,x,z){if(p.mate)p.mate.tk=0;p.mate=null;const j=jobs.indexOf(p);if(j>=0)jobs.splice(j,1);p.x=x;p.z=z;p.st='edit';p.pose=1;p.vis=1;p.on=false;p.want=p.hop=p.jam=0;p.from=null},
    start(p){p.pose=0;p.act=null;p.from=null;p.cool=6;go(p,choose(p))},
    step,draw,P,K,V,hit,where,scatter,group,ACT,bark,SAY,
    stat,audit(){let a=0,b=0,c=0,n=0,w=0;for(const p of P){if(p.vis<.5||p.st==='in'||p.st==='gone')continue;n++;if(p.want)w++;let h=0,q=0;for(const k of K)if(k.st==='on'&&inBox(aim(k)||k,p.x,p.z,.1))h=1;around(HK,p.x,p.z,3,k=>{if(inBox(k,p.x,p.z,.1))q=1});a+=h;b+=q}for(const k of K)for(const o of K)if(k.id<o.id&&k.st==='on'&&o.st==='on'&&touch(k,k.x,k.z,k.fx,k.fz,o)<-.25)c++;return[n,a,b,c,w]},
    get clock(){return clock},setClock(v,jump){clock=v;if(jump)scatter()},get speed(){return speed},set speed(v){speed=v},
    focus(x,z,r){F=[x,z,r]},select(o,f){sel=o;fol=!!o&&f!==false},get sel(){return sel},get follow(){return fol},set follow(v){fol=v},
    send(p,k,v){go2(p,k,v)},inside:b=>P.reduce((n,p)=>n+(p.st==='in'&&p.ven&&p.ven.b===b?1:0),0),venueOf:b=>{for(const k in V)for(const v of V[k])if(v.b===b)return[k,v];return null},
    makeVenue:b=>({b,n:b.n||'건물',x:b.x,z:b.z}),setOn(v){on=v;group.visible=v;balls.forEach(b=>b.o.visible=v)},count(){let a=0,b=0;for(const p of P)if(p.vis>.3&&p.st!=='in'&&p.st!=='gone')a++;for(const k of K)if(k.st==='on')b++;return[a,b]},gy,near,door}
}
