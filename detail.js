// Streets, facades, roofs and landmarks shared by the campus maps.
// ---------- streets: every road is a smooth ribbon of one steady width, drawn from the same centre lines the cars follow
function makeStreets(rows,M){
  const nr=rows[0],er=rows[1],xr=rows[3]||[],N=(nr.length-1)/2,X=i=>nr[1+i*2],Y=i=>nr[2+i*2],E=[],adj=Array.from({length:N},()=>[]);
  for(let i=1;i<er.length;i+=5){const a=er[i],b=er[i+1];if(a===b)continue;const e={a,b,w:er[i+2]/M,c:er[i+3],car:er[i+4],u:0};adj[a].push(e);adj[b].push(e);E.push(e)}
  const kin=(e,f)=>e.c===f.c&&Math.abs(e.w-f.w)<.3,C=[];
  for(const s of E){if(s.u)continue;s.u=1;const ids=[s.a,s.b];
    for(const end of [0,1])for(;;){const n=end?ids[ids.length-1]:ids[0];let l=adj[n].filter(e=>e.c>0||s.c===0);if(l.length!==2)break;const e=l.find(e=>!e.u);if(!e||!kin(e,s))break;e.u=1;const m=e.a===n?e.b:e.a;end?ids.push(m):ids.unshift(m)}
    C.push({c:s.c,w:s.w,ids,p:ids.map(i=>[X(i),Y(i)])})}
  // pieces that no route reaches are still there to be seen
  const loose=new Map();for(let i=1;i<xr.length;i+=6)C.push({c:xr[i+5],w:xr[i+4]/M,p:[[xr[i],xr[i+1]],[xr[i+2],xr[i+3]]]});
  // rounded kerbs where two streets meet
  const F=[];for(let n=0;n<N;n++){const l=adj[n].filter(e=>e.c>0);if(l.length<2)continue;const r=l.map(e=>{const m=e.a===n?e.b:e.a,dx=X(m)-X(n),dy=Y(m)-Y(n),q=Math.hypot(dx,dy)||1;return{x:dx/q,y:dy/q,l:q,h:e.w/2,c:e.c,a:Math.atan2(dy,dx)}}).sort((p,q)=>p.a-q.a);
    r.forEach((p,i)=>{const q=r[(i+1)%r.length];if(p===q)return;let t=q.a-p.a;if(t<=0)t+=2*Math.PI;if(t<.35||t>2.6)return;const s=Math.sin(t),cx=X(n)+(p.x*q.h+q.x*p.h)/s,cy=Y(n)+(p.y*q.h+q.y*p.h)/s,R=Math.min(Math.max(2.2/M,Math.min(p.h,q.h)*1.15),7.5/M,p.l*.9,q.l*.9);F.push([Math.min(p.c,q.c),cx+p.x*R,cy+p.y*R,cx,cy,cx+q.x*R,cy+q.y*R])})}
  const line=(g,p)=>{g.moveTo(p[0][0],p[0][1]);const n=p.length;for(let i=1;i<n-1;i++)g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);g.lineTo(p[n-1][0],p[n-1][1])};
  const AS=['#d9cdb4','#bcb8b1','#aaa6a0','#93918e','#8a8886','#8d8b88','#858381'],WALK=['','','','#cfc8ba','#cdc7bb','','']; 
  function stroke(g,f,col,add){const by=new Map();for(const c of C)if(f(c)){const k=Math.round((c.w+add(c))*20);if(!by.has(k))by.set(k,[]);by.get(k).push(c)}g.strokeStyle=col;g.lineCap=g.lineJoin='round';for(const [k,l] of by){g.lineWidth=k/20;g.beginPath();for(const c of l)line(g,c.p);g.stroke()}}
  return {C,N,X,Y,
    paths(g){stroke(g,c=>c.c===0,AS[0],c=>1.9/M-c.w)},
    paint(g,gd){
      if(!gd)this.paths(g);
      stroke(g,c=>c.c>=3&&c.c<5,WALK[3],()=>5/M);if(gd)gd.walks(g);stroke(g,c=>c.c>=3&&c.c<5,'#8b857a',()=>.7/M);
      stroke(g,c=>c.c>=5,'#a9a294',()=>2.2/M);stroke(g,c=>c.c>0&&c.c<3,'#8f887c',()=>.8/M);
      g.fillStyle='#8f887c';g.beginPath();for(const f of F){if(f[0]>4)continue;g.moveTo(f[1],f[2]);g.lineTo(f[3],f[4]);g.lineTo(f[5],f[6]);g.quadraticCurveTo(f[3],f[4],f[1],f[2])}g.lineWidth=.8/M;g.strokeStyle='#8f887c';g.stroke();
      for(const k of [1,2,3,4,5,6]){stroke(g,c=>c.c===k,AS[k],()=>0);g.beginPath();for(const f of F)if(f[0]===k){g.moveTo(f[1],f[2]);g.lineTo(f[3],f[4]);g.lineTo(f[5],f[6]);g.quadraticCurveTo(f[3],f[4],f[1],f[2])}g.fillStyle=AS[k];g.fill()}},
    mask(g,pad){stroke(g,()=>true,'#000',c=>c.c?pad*2:pad)},
    // roads run level from kerb to kerb and climb smoothly
    grade(HF,nX,FX,FY,gx,gy,CS){
      const at=(x,y)=>{const u=Math.min(FX-.001,Math.max(0,x/gx)),v=Math.min(FY-.001,Math.max(0,y/gy)),i=u|0,j=v|0,k=j*nX+i,a=u-i,b=v-j;return(HF[k]*(1-a)+HF[k+1]*a)*(1-b)+(HF[k+nX]*(1-a)+HF[k+nX+1]*a)*b};
      const NZ=new Float32Array(N).fill(NaN),node=n=>{if(isNaN(NZ[n])){let s=at(X(n),Y(n))*2,q=2;for(const e of adj[n])if(e.c){const m=e.a===n?e.b:e.a,L=Math.hypot(X(m)-X(n),Y(m)-Y(n)),t=Math.min(1,14/L);s+=at(X(n)+(X(m)-X(n))*t,Y(n)+(Y(m)-Y(n))*t);q++}NZ[n]=s/q}return NZ[n]};
      const sw=new Float32Array(HF.length),sz=new Float32Array(HF.length),mx=new Float32Array(HF.length),step=5/M;
      for(const c of C){if(c.c<1||!c.ids||c.w*M<4.5)continue;const P=[];let L=0;const p=c.p;for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]),n=Math.max(1,Math.round(l/step));for(let k=i>1?1:0;k<=n;k++)P.push([p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n])}
        const n=P.length,z=P.map(q=>at(q[0],q[1])),W=7,o=z.map((_,i)=>{let s=0,t=0;for(let k=-W;k<=W;k++){const j=i+k;if(j<0||j>=n)continue;const w=W+1-Math.abs(k);s+=z[j]*w;t+=w}return s/t}),d0=node(c.ids[0])-o[0],d1=node(c.ids[c.ids.length-1])-o[n-1];
        const R=c.w/2+CS*.95/M,q=Math.ceil(R/gx);
        for(let i=0;i<n;i++){const t0=Math.max(0,1-i/9),t1=Math.max(0,1-(n-1-i)/9),h=o[i]+d0*t0+d1*t1*(1-t0),I=Math.round(P[i][0]/gx),J=Math.round(P[i][1]/gy);
          for(let b=-q;b<=q;b++)for(let a=-q;a<=q;a++){const x=I+a,y=J+b;if(x<0||y<0||x>FX||y>FY)continue;const d=Math.hypot(x*gx-P[i][0],y*gy-P[i][1]);if(d>R)continue;const e=1-Math.max(0,d-c.w/2)/(R-c.w/2),w=e*e*(1+c.w*.2)+1e-3,k=y*nX+x;sw[k]+=w;sz[k]+=w*h;if(e>mx[k])mx[k]=e}}}
      for(let k=0;k<HF.length;k++)if(sw[k]){const t=Math.min(1,mx[k]*1.5);HF[k]+=(sz[k]/sw[k]-HF[k])*t}}}
}

// ---------- facades: windows, frames, brick and roofing are worked out per pixel, so walls stay sharp up close and calm far away
const FACE={
  mat(uH){
    const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,shadowSide:THREE.BackSide,emissive:'#000'}),u={uN:{value:0},uSky:{value:new THREE.Color(.55,.7,.86)},uH};
    m.extensions={derivatives:true};m.userData.u=u;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader='attribute vec4 aC;attribute vec2 aF;attribute vec4 aS;varying vec3 vC;varying vec2 vF;varying vec4 vS;varying vec3 vP;varying vec3 vNw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=pow(aC.rgb,vec3(2.2));vF=aF;vS=aS;vP=position;vNw=normal;');
      s.fragmentShader=s.fragmentShader.replace('void main() {',`uniform float uN;uniform vec3 uSky;uniform vec4 uH;varying vec3 vC;varying vec2 vF;varying vec4 vS;varying vec3 vP;varying vec3 vNw;float gLit=0.;
float bx(float a,float b,float x,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7585);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec3 facade(){
  float st=floor(vS.x+.5),fh=floor(vS.y+.5)*.05,sd=floor(vS.z+.5),nf=floor(vS.w+.5),pw=fwidth(vP.x)+fwidth(vP.z)+fwidth(vP.y);vec3 c=vC;
  if(st>19.5){                                                     // roofs
    vec2 q=vP.xz;float n=vn(q*.22+sd)*.6+vn(q*.9)*.4;c*=.9+.2*n;
    if(st>20.5&&st<21.5){float k=abs(fract(vF.x/.55)-.5)*2.;float w=fwidth(vF.x/.55);c*=1.-.28*smoothstep(1.-.22-w,1.,k)*(1.-smoothstep(.3,.9,w));}
    else if(st>21.5&&st<22.5){vec2 g=abs(fract(vF/vec2(1.05,1.9))-.5)*2.,w=fwidth(vF/vec2(1.05,1.9));float l=max(smoothstep(.93-w.x,1.,g.x),smoothstep(.95-w.y,1.,g.y));c=mix(vec3(.018,.035,.085),vec3(.22,.25,.3),l*(1.-smoothstep(.25,.8,max(w.x,w.y)))+.05);}
    else {vec2 g=abs(fract(q/5.2)-.5)*2.,w=fwidth(q/5.2);c*=1.-.07*max(smoothstep(.975-w.x*2.,1.,g.x),smoothstep(.975-w.y*2.,1.,g.y))*(1.-smoothstep(.05,.3,max(w.x,w.y)));}
    return c;}
  c*=.965+.07*vn(vec2(vP.x+vP.z,vP.y)*1.7);
  if(!gl_FrontFacing)return c*.92;
  bool brick=st>4.5&&st<5.5||st>14.5&&st<15.5;
  if(brick){float w=fwidth(vP.y/.15);float r=floor(vP.y/.15);vec2 b=vec2((vF.x*3.6)/.44+mod(r,2.)*.5,vP.y/.15);vec2 f=abs(fract(b)-.5)*2.;float m=max(smoothstep(.9,1.,f.x),smoothstep(.76,1.,f.y));float k=1.-smoothstep(.25,.7,w);c*=mix(1.,mix(.86+.3*h1(floor(b)),1.25,m*.6),k);c*=.94+.12*vn(vec2(vP.x+vP.z,vP.y)*.35);}
  if(st<.5)return c;
  if(st>13.5&&st<14.5){float k=fract(vP.y/.9),w=fwidth(vP.y/.9);c*=1.-.14*bx(.9,1.02,k,w)*(1.-smoothstep(.3,.9,w));if(vF.y>fh*(nf-1.)+.6&&vF.y<fh*(nf-1.)+2.2){float q=bx(.06,.94,fract(vF.x),fwidth(vF.x));c=mix(c,vec3(.1,.15,.2),q);gLit=q*.5;}return c;}
  vec2 p=vec2(vF.x,vF.y/fh),w=max(fwidth(p)*.7,vec2(1e-4));float bay=floor(p.x),fl=floor(p.y),x=fract(p.x),y=fract(p.y),big=max(w.x,w.y),fade=1.-smoothstep(.32,.85,big);
  if(fl<0.||fl>nf-.5)return c;
  float g=0.,fr=0.,avg=.3,base=fl<.5?1.:0.,r=h1(vec2(bay+sd*17.,fl*3.1+sd)),r2=h1(vec2(bay*1.7+sd*5.,fl+91.));vec3 frame=vec3(.62),alt=c;
  if(st<1.5){g=bx(.17,.83,x,w.x)*bx(.27,.77,y,w.y);fr=bx(.14,.86,x,w.x)*bx(.23,.8,y,w.y)-g+g*bx(.475,.525,x,w.x);avg=.33;}
  else if(st<2.5){g=bx(.3,.8,y,w.y);fr=g*(1.-bx(.03,.97,abs(fract(x*2.)),w.x*2.))+bx(.26,.3,y,w.y)*.6;avg=.48;alt=c*(1.-.10*bx(-.1,.26,y,w.y));}
  else if(st<3.5){g=1.;float k=1.-bx(.03,.97,fract(x*2.),w.x*2.)*bx(.02,.98,y,w.y);fr=k*.9;frame=c*.75;avg=.93;if(y<.22)r=r*.4+.55;}
  else if(st<4.5){g=bx(.0,.93,y,w.y);float k=bx(.0,.42,fract(x*3.),w.x*3.);fr=g*k;frame=c*1.08;avg=.52;if(h1(vec2(floor(p.x*3.),sd))<.35){g=max(0.,g-k*0.);fr=g*bx(.0,.8,fract(x*3.),w.x*3.);}}
  else if(st<5.5){float q=bx(.1,.46,x,w.x)+bx(.54,.9,x,w.x);g=q*bx(.28,.76,y,w.y);fr=(bx(.07,.49,x,w.x)+bx(.51,.93,x,w.x))*bx(.25,.79,y,w.y)-g+g*(bx(.27,.29,x,w.x)+bx(.71,.73,x,w.x));frame=vec3(.78);avg=.34;alt=mix(c,vec3(.52,.47,.4),.5*bx(.93,1.02,y,w.y));}
  else if(st<6.5){g=bx(.08,.92,x,w.x)*bx(.3,.86,y,w.y);float rail=bx(.08,.92,x,w.x)*bx(.08,.36,y,w.y);fr=g*(bx(.36,.39,x,w.x)+bx(.62,.65,x,w.x));frame=vec3(.7);alt=mix(c,c*.72,rail);alt=mix(alt,c*1.06,bx(-.02,.06,y,w.y));avg=.42;}
  else if(st<7.5){float col=bx(.3,1.02,x,w.x);float up=fl>nf-1.5?bx(.36,.7,y,w.y)*bx(.42,.9,x,w.x):bx(.06,.98,y,w.y)*col;g=up;fr=fl>nf-1.5?0.:g*bx(.4,.5,y,w.y)*.8;frame=c*.8;avg=.5;alt=fl>nf-1.5?c:c*(1.-.32*col);}
  else if(st<8.5){float on=r<.2?1.:0.;g=on*bx(.36,.64,x,w.x)*bx(.3,.74,y,w.y);avg=.05;float k=abs(y-.5)*2.;alt=c*(1.-.09*smoothstep(.94-w.y*2.,1.,k));if(nf>1.&&fl>nf-1.5)g=max(g,bx(.3,.44,x,w.x)*bx(.35,.8,y,w.y)*step(.5,r2));}
  else if(st<9.5){float on=r<.72?1.:0.,sm=r2<.35?.17:0.;g=on*bx(.2+sm,.8-sm,x,w.x)*bx(.34+sm*.6,.78,y,w.y);fr=on*(bx(.17+sm,.83-sm,x,w.x)*bx(.3+sm*.6,.81,y,w.y))-g+g*bx(.48,.52,x,w.x);frame=vec3(.75);avg=.2;}
  else if(st<10.5){g=bx(.09,.91,x,w.x)*bx(.2,.86,y,w.y);fr=g*(bx(.33,.36,x,w.x)+bx(.64,.67,x,w.x)+bx(.6,.63,y,w.y));frame=vec3(.5);avg=.55;alt=c*(1.-.06*bx(.0,.2,y,w.y));}
  else if(st<11.5){if(fl>nf-1.5){g=bx(.06,.94,x,w.x)*bx(.34,.64,y,w.y);avg=.28;}else{g=1.;fr=1.-bx(.02,.98,x,w.x)*bx(.02,.98,fract(y*2.),w.y*2.);frame=vec3(.32);avg=.95;}}
  else if(st<12.5){vec2 k=vec2(p.x*3.,p.y*2.5);float a=h1(floor(k)+sd);g=1.;fr=1.-bx(.03,.97,fract(k.x),w.x*3.)*bx(.03,.97,fract(k.y),w.y*2.5);frame=vec3(.6);r=a;if(a>.55){g=0.;fr=0.;alt=vec3(.82,.86,.9);}else if(a>.35){g=0.;fr=0.;alt=vec3(.09,.2,.42);}avg=.4;big*=3.;fade=1.-smoothstep(.35,.9,big);}
  else if(st<13.5){vec2 k=vec2(p.x*2.6,p.y*3.4);g=(fl>nf-2.5&&fl<nf-.5?1.:0.)*bx(.28,.72,fract(k.x),w.x*2.6)*bx(.28,.72,fract(k.y),w.y*3.4);if(fl<nf-2.5)g=bx(.3,.42,x,w.x)*bx(.25,.8,y,w.y)+bx(.62,.74,x,w.x)*bx(.25,.8,y,w.y);avg=.2;}
  else if(st<15.5){g=bx(.1,.9,x,w.x)*bx(.24,.8,y,w.y);fr=g*(bx(.35,.38,x,w.x)+bx(.63,.66,x,w.x));alt=c*(1.-.3*bx(.0,.2,y,w.y));avg=.45;}
  if(base>.5&&st<11.5&&st!=6.&&r2<.13&&nf>1.5){float d=bx(.18,.82,x,w.x)*bx(-.1,.8,y,w.y);g=max(g,d);}
  vec3 V=normalize(vViewPosition);float cosv=abs(dot(V,normalize(vNormal)));float fre=.16+.84*pow(1.-cosv,3.);
  vec3 sky=mix(uSky*.55,uSky,clamp(y*.8+.2*r2,0.,1.));vec3 gl=mix(vec3(.035,.055,.075)*(.7+.8*r),sky,clamp(fre*.62+.1,0.,.8));
  if(st!=3.&&st!=4.&&st!=11.&&r2>.72)gl=mix(gl,vec3(.42,.41,.38),.55*step(.45,y));
  gl*=1.-.35*smoothstep(.62,.8,y)*step(st,2.6);
  vec3 near_=mix(alt,gl,clamp(g,0.,1.));near_=mix(near_,frame,clamp(fr,0.,1.));vec3 mean=mix(alt,mix(vec3(.05,.07,.09),sky,.3),avg);
  gLit=(h1(vec2(bay*.73+sd*31.,fl*1.9+7.))<(st==9.||st==6.?.36:.44)?1.:0.)*clamp(g-fr,0.,1.);gLit=mix(avg*.35,gLit,fade);
  return mix(mean,near_,fade);}

void main() {`).replace('#include <map_fragment>','diffuseColor.rgb=facade();')
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.,.72,.38)*gLit*uN*.95;')
        .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if(uH.z>0.&&uH.w-vViewPosition.z>2.5){float q=length(gl_FragCoord.xy-uH.xy)/uH.z;if(q<1.&&smoothstep(.7,1.,q)<=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}`)};
    return m}
};

// growing vertex store: position, normal, colour (sRGB bytes), facade coordinates and settings
function makeBuf(){
  let cap=60000,n=0,P=new Float32Array(cap*3),N=new Int8Array(cap*4),C=new Uint8Array(cap*4),F=new Float32Array(cap*2),S=new Uint8Array(cap*4);
  const grow=()=>{cap=Math.ceil(cap*1.6);const f=(A,k)=>{const o=new A.constructor(cap*k);o.set(A);return o};P=f(P,3);N=f(N,4);C=f(C,4);F=f(F,2);S=f(S,4)};
  const v=(p,nx,ny,nz,c,u,w,s)=>{if(n===cap)grow();P[n*3]=p[0];P[n*3+1]=p[1];P[n*3+2]=p[2];N[n*4]=nx*127;N[n*4+1]=ny*127;N[n*4+2]=nz*127;C[n*4]=c[0];C[n*4+1]=c[1];C[n*4+2]=c[2];C[n*4+3]=255;F[n*2]=u;F[n*2+1]=w;S[n*4]=s[0];S[n*4+1]=s[1];S[n*4+2]=s[2];S[n*4+3]=s[3];n++};
  return {get n(){return n},tri(a,b,c,nn,col,ua,ub,uc,s){v(a,nn[0],nn[1],nn[2],col,ua[0],ua[1],s);v(b,nn[0],nn[1],nn[2],col,ub[0],ub[1],s);v(c,nn[0],nn[1],nn[2],col,uc[0],uc[1],s)},
    // four corners in order, with the normal worked out and turned towards `out`
    quad(a,b,c,d,col,s,ua,ub,uc,ud,flip){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=d[0]-a[0],wy=d[1]-a[1],wz=d[2]-a[2];let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx,l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;if(flip){this.tri(a,c,b,[-x,-y,-z],col,ua,uc,ub,s);this.tri(a,d,c,[-x,-y,-z],col,ua,ud,uc,s)}else{this.tri(a,b,c,[x,y,z],col,ua,ub,uc,s);this.tri(a,c,d,[x,y,z],col,ua,uc,ud,s)}},
    geo(){const g=new THREE.BufferGeometry(),A=(a,k,nm)=>new THREE.BufferAttribute(a.slice(0,n*k),k,nm);g.setAttribute('position',A(P,3));g.setAttribute('normal',A(N,4,true));g.setAttribute('aC',A(C,4,true));g.setAttribute('aF',A(F,2));g.setAttribute('aS',A(S,4));return g}}
}

// ---------- buildings
function makeTown(o){
  const {B,D,M,wx,wz,hgt,small,scene,look,own,marks,uH,area,inside}=o,rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],memo={},hex=h=>memo[h]||(memo[h]=rgb(h));
  let seed=9;const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822507)+0x6D2B79F5|0)>>>0)/4294967296,pick=a=>a[rnd()*a.length|0],shade=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k)));
  const RF={W:'#d6d3cb',G:'#b4b1a9',D:'#7d7b78',x:'#6b6a69',N:'#63a06a',T:'#3f8468',R:'#a2543f',Y:'#b89a6a',B:'#3f78b4',S:'#a3b6c4'};
  // roofs seen from above in the neighbourhoods: green waterproofing first, then bare concrete
  const TOWN='NNNNNTTTGGGGGDDWWRB',BLK='GGGGWWNNTD',APT='GGDWW';
  const WL={house:['#e6dfd1','#d9d0c0','#cbb79d','#b98a6c','#a56a4f','#e9e5dc','#d3cdc4','#c9a98a','#94604a','#dcd8cf'],block:['#e4e0d8','#d2cdc4','#c7b59b','#e9e7e2','#b7b4ae','#a8745a','#ddd3c0','#c9c5be'],apt:['#ebe8e1','#e6e1d6','#e9e6e2'],campus:['#e3ddd0','#d8d1c4','#dedad2','#cdbfa9','#e6e2da'],inst:['#ddd9d2','#d2cabb','#c9b9a2','#e2dfd9']};
  const mat=FACE.mat(uH),P0=[0,0],soft=c=>{const m=c[0]*.3+c[1]*.6+c[2]*.1;return c.map(v=>v+(m-v)*.2)};
  function style(b,i){                                             // how each building looks: what the photos showed, or a likely neighbour
    const q=own&&own[i]||{},cl=look?look[i]:'.',f=b.f,hash=((b.pt[0][0][0]*13.7+b.pt[0][0][1]*7.3)|0)%97;seed=hash*7919+i+1;for(let k=0;k<3;k++)rnd();
    const kind=b.g===1?'campus':b.g===2?'inst':f>10?'apt':b.e||f<4?(b.m2>420?'block':'house'):'block',L=b.L={};
    L.w=hex(q.w||pick(WL[kind]));L.s=q.s!==undefined?q.s:{campus:[1,2,10][rnd()*3|0],inst:[1,2,10,1][rnd()*4|0],apt:6,house:9,block:f<3?14:[1,2,10,15,1][rnd()*5|0]}[kind];
    if(!q.w&&kind==='house'&&L.w[0]-L.w[2]>60)L.s=5;if(kind==='block'&&L.s===14&&rnd()<.4)L.s=2;
    let k=cl==='.'||cl==='x'&&b.e?0:cl;if(b.e&&(k==='D'||k==='T')&&rnd()<.35)k=0;if(!k)k=pick([...(kind==='apt'?APT:kind==='house'?TOWN:kind==='block'?BLK:'GGWWD')]);
    L.r=soft(q.r?hex(q.r):shade(hex(RF[k]),.93+rnd()*.14));L.rs=q.rs||20;L.k=k;L.q=q;L.kind=kind;L.sd=hash%250;L.hip=q.hip!==undefined?q.hip:kind==='house'&&f<3&&(k==='R'||k==='B'||rnd()<.12)?1:0}
  B.forEach((b,i)=>{b.i=i;b.m2=Math.abs(b.pt.reduce((s,r)=>s+area(r),0))*M*M;style(b,i)});
  const fhOf=b=>b.f>10?2.9:3.5;
  function wallRing(U,r,y0,base,y1,col,st,fh,sd,nf,fx){                // r: [[x,z]..] with outward normals to the right of travel
    let L=(sd*3)%7;for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.02)continue;const nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l;let s=st,cc=col;
      if(fx){const hd=(Math.atan2(nx,-nz)*180/Math.PI+360)%360;for(const [to,tol,s2,c2] of fx){let d=Math.abs(hd-to)%360;if(d>180)d=360-d;if(d<=tol&&l>6){s=s2;if(c2)cc=hex(c2)}}}
      const bays=l<1.6?0:Math.max(1,Math.round(l/(s===9?3:s===6?3.3:3.6))),S=[l<1.6&&s!==3&&s!==11?0:s,Math.round(fh*20),sd,nf],u1=L,u2=L+(bays||l/3.6),v0=y0-base,v1=y1-base;L+=bays;
      const A=[a[0],y0,a[1]],Bb=[c[0],y0,c[1]],Cc=[c[0],y1,c[1]],Dd=[a[0],y1,a[1]],n=[nx,0,nz];U.tri(A,Bb,Cc,n,cc,[u1,v0],[u2,v0],[u2,v1],S);U.tri(A,Cc,Dd,n,cc,[u1,v0],[u2,v1],[u1,v1],S)}}
  function cap(U,rs,y,col,rst,sd){const V=rs.map(r=>r.map(q=>new THREE.Vector2(q[0],q[1]))),all=V.flat(),S=[rst,60,sd,1],dir=long(rs[0]);
    for(const f of THREE.ShapeUtils.triangulateShape(V[0],V.slice(1))){const [a,c,d]=f.map(i=>[all[i].x,y,all[i].y]),uv=p=>[p[0]*dir[0]+p[2]*dir[1],-p[0]*dir[1]+p[2]*dir[0]],cr=(c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0]);cr<0?U.tri(a,c,d,[0,1,0],col,uv(a),uv(c),uv(d),S):U.tri(a,d,c,[0,1,0],col,uv(a),uv(d),uv(c),S)}}
  const long=r=>{let b=0,d=[1,0];for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>b){b=l;d=[(c[0]-a[0])/l,(c[1]-a[1])/l]}}return d};
  const rect=(x,z,w,d,ux,uz)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([p,q])=>[x+ux*p-uz*q,z+uz*p+ux*q]);
  const orient=(r,ccw)=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return(a>0)===ccw?r:r.slice().reverse()};
  // a closed box, tower or slab standing at height y0
  function prism(U,r,y0,y1,col,st,roof,rst,sd,fh,nf,base){r=orient(r,false);wallRing(U,r,y0,base===undefined?y0:base,y1,col,st,fh||3.5,sd||1,nf||1);cap(U,[r],y1,roof||col,rst||20,sd||1)}
  function hipRoof(U,r,y,rise,col,sd){r=orient(r,false);const n=r.length;if(n!==4){const c=r.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]),T=[c[0],y+rise,c[1]];for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],A=[a[0],y,a[1]],Bb=[b[0],y,b[1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,q=Math.hypot(nx,1.4,nz);U.tri(A,Bb,T,[nx/q,1.4/q,nz/q],col,[0,0],[l,0],[l/2,4],[21,60,sd,1])}return}
    const e=i=>Math.hypot(r[(i+1)%4][0]-r[i][0],r[(i+1)%4][1]-r[i][1]);if(e(0)<e(1))r=[r[1],r[2],r[3],r[0]];const W=e(1)/2,L=e(0),d=[(r[1][0]-r[0][0])/L,(r[1][1]-r[0][1])/L],m1=[(r[0][0]+r[3][0])/2,(r[0][1]+r[3][1])/2],m2=[(r[1][0]+r[2][0])/2,(r[1][1]+r[2][1])/2],k=Math.min(W*.85,L*.4),T1=[m1[0]+d[0]*k,y+rise,m1[1]+d[1]*k],T2=[m2[0]-d[0]*k,y+rise,m2[1]-d[1]*k],V=r.map(p=>[p[0],y,p[1]]),S=[21,60,sd,1];
    const up=(a,b,c,dd,u)=>{const n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])],q=Math.hypot(...n)||1,s=n[1]<0?-1:1,nn=n.map(v=>v*s/q);s<0?U.tri(a,c,b,nn,col,u[0],u[2],u[1],S):U.tri(a,b,c,nn,col,u[0],u[1],u[2],S);if(dd)s<0?U.tri(a,dd,c,nn,col,u[0],u[3],u[2],S):U.tri(a,c,dd,nn,col,u[0],u[2],u[3],S)};
    up(V[0],V[1],T2,T1,[[0,0],[L,0],[L-k,W],[k,W]]);up(V[2],V[3],T1,T2,[[0,0],[L,0],[L-k,W],[k,W]]);up(V[1],V[2],T2,null,[[0,0],[2*W,0],[W,k]]);up(V[3],V[0],T1,null,[[0,0],[2*W,0],[W,k]])}
  const cyl=(x,z,r,n,a0)=>Array.from({length:n},(_,i)=>{const t=(a0||0)+i/n*2*Math.PI;return[x+r*Math.cos(t),z+r*Math.sin(t)]});
  function dome(U,x,z,r,y,h,col,n,lv,st){let R=r,Y=y;for(let k=1;k<=lv;k++){const t=k/lv*Math.PI/2,r2=r*Math.cos(t),y2=y+h*Math.sin(t);for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI,p=[x+R*Math.cos(a),Y,z+R*Math.sin(a)],q=[x+R*Math.cos(b),Y,z+R*Math.sin(b)],s=[x+r2*Math.cos(b),y2,z+r2*Math.sin(b)],t2=[x+r2*Math.cos(a),y2,z+r2*Math.sin(a)];U.quad(p,t2,s,q,col,[st||21,60,3,1],[a*r,0],[a*r,2],[b*r,2],[b*r,0])}R=r2;Y=y2}}
  function barrel(U,x,z,w,d,ux,uz,y,rise,col,n){const at=t=>{const q=-d/2+d*t;return[-uz*q,Math.sin(Math.PI*t)*rise,ux*q]};for(let i=0;i<n;i++){const a=at(i/n),b=at((i+1)/n),c=(s,p)=>[x+ux*s*w/2+p[0],y+p[1],z+uz*s*w/2+p[2]];U.quad(c(-1,a),c(-1,b),c(1,b),c(1,a),col,[21,60,5,1],[0,i],[0,i+1],[w,i+1],[w,i]);for(const s of [-1,1]){const m=[x+ux*s*w/2,y,z+uz*s*w/2],p=c(s,a),q=c(s,b);U.tri(m,p,q,[ux*s,0,uz*s],shade(col,.85),P0,P0,P0,[0,60,5,1])}}}
  function beam(U,p,q,t,d,col,st){                                 // square bar between two points; d is its depth across
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=Math.hypot(dx,dy,dz)||1,u=[dx/l,dy/l,dz/l],h=Math.hypot(u[0],u[2]),s=h>.02?[-u[2]/h,0,u[0]/h]:(beam.side||[1,0,0]),n=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];
    const c=(o,a,b)=>[o[0]+s[0]*a*d/2+n[0]*b*t/2,o[1]+s[1]*a*d/2+n[1]*b*t/2,o[2]+s[2]*a*d/2+n[2]*b*t/2],S=[st||0,60,2,1],K=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let i=0;i<4;i++){const a=K[i],b=K[(i+1)%4];U.quad(c(p,...a),c(p,...b),c(q,...b),c(q,...a),col,S,P0,P0,P0,P0,true)}U.quad(c(p,...K[0]),c(p,...K[1]),c(p,...K[2]),c(p,...K[3]),col,S,P0,P0,P0,P0,true);U.quad(c(q,...K[0]),c(q,...K[1]),c(q,...K[2]),c(q,...K[3]),col,S,P0,P0,P0,P0)}

  function geo(list,grow){
    const U=makeBuf(),ownT=[];
    for(const b of list){const L=b.L,q=L.q,hash=L.sd*31+b.i;seed=hash+77;rnd();rnd();
      const rs=b.pt.map((r,i)=>{r=r.slice();if((area(r)>0)===(i===0))r.reverse();return r.map(p=>[wx(p[0]),wz(p[1])])});let sx=0,sy=0;for(const p of b.pt[0]){sx+=p[0];sy+=p[1]}b.cx=sx/b.pt[0].length;b.cy=sy/b.pt[0].length;
      const base=b.hi,top=b.top=base+b.h,fh=fhOf(b),bot=b.lo-1.5;
      if(grow){const y=top+(L.hip?2.2:.9)+grow;wallRing(U,rs[0],bot,base,y,[255,106,43],0,3,1,1);cap(U,rs,y,[255,106,43],20,1);ownT.push(U.n/3);continue}
      if(q.skip){ownT.push(U.n/3);continue}
      const X=wx(b.cx),Z=wz(b.cy),d=long(rs[0]),in2=(x,z)=>{const p=x/M+D.cx,r=z/M+D.cy;return inside(b.pt[0],p,r)&&!b.pt.slice(1).some(h=>inside(h,p,r))},fits=r=>r.every(p=>in2(p[0],p[1]));
      const pr=L.hip||q.flat?0:b.f>1?(b.e?.55:.95):.3;for(const r of rs)wallRing(U,r,bot,base,top+pr,L.w,L.s,fh,L.sd,b.f,q.fx);
      if(L.hip){const over=rs[0].map(p=>[X+(p[0]-X)*1.06,Z+(p[1]-Z)*1.06]);if(rs.length===1&&rs[0].length<=6)hipRoof(U,over,top,Math.min(3.4,1.2+Math.sqrt(b.m2)*.13),L.r,L.sd);else cap(U,rs,top,L.r,21,L.sd)}
      else cap(U,rs,top+(pr>.4?.02:pr),L.r,L.rs,L.sd);
      if(q.rim){const c=hex(q.rim);for(const r of rs){for(let i=0;i<r.length;i++){const a=r[i],e=r[(i+1)%r.length];if(Math.hypot(e[0]-a[0],e[1]-a[1])>.6)beam(U,[a[0],top+pr,a[1]],[e[0],top+pr,e[1]],.55,.8,c)}}}
      const Y=top+.02,box=(x,z,w,dd,h,c,s,rf)=>{const r=rect(x,z,w,dd,d[0],d[1]);if(!fits(r))return false;prism(U,r,Y,Y+h,c,s||0,rf||c,20,L.sd,3,1);return true};
      if(b.e||L.kind==='house'||L.kind==='block'&&b.f<6){              // stair hut, water tank, air conditioners on ordinary houses
        if(!L.hip&&b.m2>45&&(!small||rnd()<.45)){const sgn=rnd()<.5?-1:1,s=Math.sqrt(b.m2);if(rnd()<.62)box(X+d[0]*s*.2*sgn,Z+d[1]*s*.2*sgn,3,2.7,2.4,shade(L.w,.97));
          if(rnd()<.3){const x=X-d[0]*s*.22*sgn,z=Z-d[1]*s*.22*sgn;if(in2(x,z))prism(U,cyl(x,z,.95,6),Y,Y+1.7,rnd()<.5?[58,110,170]:[214,178,80],0)}}}
      else if(!q.bare){
        const ll=Math.sqrt(b.m2)*1.2,spots=b.f>10?[-.28,0,.28]:b.m2>1500?[-.3,.25]:[.05];for(const s of spots)box(X+d[0]*ll*s,Z+d[1]*ll*s,b.f>10?7:6.4,4.4,b.f>10?4.2:3.1,b.f>10?shade(L.w,.98):[226,222,213],b.f>10?1:0);
        const n=Math.min(small?5:10,b.m2/260|0);for(let i=0;i<n;i++){const s=(rnd()-.5)*ll,t=(rnd()-.5)*ll*.5;box(X+d[0]*s-d[1]*t,Z+d[1]*s+d[0]*t,2.2+rnd()*1.6,1.3,1.1+rnd()*.5,[188,190,190])}}
      if(q.pv&&!small||q.pv&&b.m2>900){                                 // solar arrays, where the aerial view shows them
        const S=[22,60,1,1],e=[-d[1],d[0]],R=Math.sqrt(b.m2)*1.6,[fa,fb]=q.pv===1?[-1,1]:q.pv,ang=q.pva;let u=d,v=e;if(ang!==undefined){u=[Math.cos(ang*Math.PI/180),Math.sin(ang*Math.PI/180)];v=[-u[1],u[0]]}
        for(let t=-R;t<R;t+=3.4){const k=t/R*1.6;if(k<fa||k>fb)continue;let run=null;for(let s=-R;s<=R+4;s+=4.2){const x=X+u[0]*s+v[0]*t,z=Z+u[1]*s+v[1]*t,ok=s<=R&&fits(rect(x,z,4.6,3.6,u[0],u[1]));if(ok){if(run===null)run=s-2.1}else if(run!==null){const s2=s-4.2+2.1,p=(a,w,h)=>[X+u[0]*a+v[0]*(t+w),Y+h,Z+u[1]*a+v[1]*(t+w)],L2=s2-run;U.quad(p(run,-1.1,1.25),p(s2,-1.1,1.25),p(s2,1.1,.45),p(run,1.1,.45),[20,40,90],S,[0,0],[L2,0],[L2,2.2],[0,2.2],true);run=null}}}}
      if(q.barrel){const r=rs[0],e=[-d[1],d[0]];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of r){const s=(p[0]-X)*d[0]+(p[1]-Z)*d[1],t=(p[0]-X)*e[0]+(p[1]-Z)*e[1];a0=Math.min(a0,s);a1=Math.max(a1,s);b0=Math.min(b0,t);b1=Math.max(b1,t)}const m=(a0+a1)/2,n=(b0+b1)/2,cw=q.cross;barrel(U,X+d[0]*m+e[0]*n,Z+d[1]*m+e[1]*n,cw?b1-b0:a1-a0,cw?a1-a0:b1-b0,cw?e[0]:d[0],cw?e[1]:d[1],top+pr*.4,q.barrel,L.r,10)}
      if(q.eave){const k=q.eave,r=rs[0].map(p=>[X+(p[0]-X)*k,Z+(p[1]-Z)*k]),y=top+pr+(q.lift||1.2);prism(U,r,y,y+.9,hex(q.ec||'#e6e4df'),0,hex(q.ec||'#e6e4df'),20);if(q.r){const f=rs[0].map(p=>[X+(p[0]-X)*k*.9,Z+(p[1]-Z)*k*.9]);prism(U,f,y+.85,y+1,hex(q.r),0,hex(q.r),20)}if(q.lift)for(let i=0;i<rs[0].length;i++){const p=rs[0][i];beam(U,[p[0],top,p[1]],[p[0],y,p[1]],.6,.6,hex('#d9d6cf'))}}
      ownT.push(U.n/3)}
    const g=U.geo();g.userData={own:ownT,list};return g}

  // ---------- landmarks
  function extras(){const U=makeBuf(),signs=[];
    // smaller things around the campus: canopies, stands, shelters, fences. u runs along the length, v across it
    const steel=hex('#b9bdbf'),dark=hex('#55595c'),wood=hex('#8b6f52'),gy=(x,z)=>hgt(x/M+D.cx,z/M+D.cy);
    const at=(X,Z,ux,uz)=>(u,v,h)=>[X+ux*u-uz*v,h,Z+uz*u+ux*v];
    const post=(p,h,t,k)=>{const g=gy(p[0],p[2]);beam(U,[p[0],g-.4,p[2]],[p[0],h,p[2]],t,t,k)};
    const slab=(P,w,d,h,t,k,st)=>beam(U,P(-w/2,0,h),P(w/2,0,h),t,d,k,st);
    const setSide=(ux,uz)=>{beam.side=[ux,0,uz]};
    const KIT={
      canopy(m,X,Z,y,ux,uz,c){                                     // roof on posts; pv: solar car park, arch: row of vaults, gate: entrance with barriers
        const P=at(X,Z,ux,uz),w=m.w,d=m.d,h=y+(m.h||3),n=Math.max(2,Math.round(w/6)+1),wide=d>3.4;setSide(ux,uz);
        for(let i=0;i<n;i++){const u=-w/2+.4+(w-.8)*i/(n-1);if(m.pv&&d<11){post(P(u,-d*.12,0),h-.2,.35,steel);beam(U,P(u,-d*.42,h-.05),P(u,d*.42,h-.05),.25,.25,steel)}else for(const v of wide?[-1,1]:[0])post(P(u,v*(d/2-.35),0),h,.28,m.gate?hex('#d8dbdd'):steel)}
        if(m.arch){const s=w/m.arch;slab(P,w,d,h,.25,shade(c,.9));for(let i=0;i<m.arch;i++){const q=P(-w/2+s*(i+.5),0,0);barrel(U,q[0],q[2],d,s*.98,-uz,ux,h+.1,Math.min(1.5,s*.3),c,7)}}
        else if(m.pv){const t=.05*d;for(let u=-w/2;u<w/2-.6;u+=2.2){const e=Math.min(u+2.05,w/2);U.quad(P(u,-d/2,h+.25+t),P(e,-d/2,h+.25+t),P(e,d/2,h+.25-t),P(u,d/2,h+.25-t),[34,48,74],[22,60,1,1],[0,0],[2.05,0],[2.05,d],[0,d],true);U.quad(P(u,-d/2,h+.2+t),P(e,-d/2,h+.2+t),P(e,d/2,h+.2-t),P(u,d/2,h+.2-t),[150,154,156],[0,60,1,1],P0,P0,P0,P0)}}
        else{slab(P,w,d,h,.3,c);if(m.rim!==0)slab(P,w+.3,d+.3,h-.16,.14,shade(c,.8))}
        if(m.gate){for(const u of[-w/2-1.2,w/6]){const q=P(u,0,0),r=rect(q[0],q[2],1.8,3.2,ux,uz),g=gy(q[0],q[2]);prism(U,r,g-1,g+2.5,hex('#e9ebec'),2,hex('#cfd3d6'),20,3,3,1,g)}
          for(const [u,s] of[[-w/2+.6,1],[w/6-1.6,-1],[w/6+1.6,1]]){const b=P(u,d/2+1,0),g=gy(b[0],b[2]);beam(U,[b[0],g-.3,b[2]],[b[0],g+1.1,b[2]],.4,.4,hex('#e0a02c'));for(let k=0;k<4;k++){const a=P(u+s*k*.9,d/2+1,g+1),e=P(u+s*(k+1)*.9,d/2+1,g+1);beam(U,a,e,.12,.12,k%2?[240,240,238]:[200,52,44])}}}},
      tent(m,X,Z,y,ux,uz,c){                                       // stretched membrane roofs, one peak per bay
        const P=at(X,Z,ux,uz),w=m.w,d=m.d,h=y+(m.h||4);setSide(ux,uz);
        if(m.round){post(P(0,0,0),h+1,.4,steel);hipRoof(U,cyl(X,Z,w/2,16),h,1.5,c,3);for(let i=0;i<16;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI,R=w/2;beam(U,[X+R*Math.cos(a),h-.1,Z+R*Math.sin(a)],[X+R*Math.cos(b),h-.1,Z+R*Math.sin(b)],.25,.2,shade(c,.88))}return}
        const n=m.n||2,s=w/n;for(let i=0;i<=n;i++)for(const v of[-1,1])post(P(-w/2+s*i,v*(d/2-.2),0),h,.22,steel);
        for(let i=0;i<n;i++){const u0=-w/2+s*i,u1=u0+s,um=(u0+u1)/2,k=8;for(let j=0;j<k;j++){const v0=-d/2+d*j/k,v1=v0+d/k,z0=Math.sin(Math.PI*j/k),z1=Math.sin(Math.PI*(j+1)/k),e=.25,t=1.7;
          U.quad(P(u0,v0,h+z0*e),P(um,v0,h+e+z0*t),P(um,v1,h+e+z1*t),P(u0,v1,h+z1*e),shade(c,j%2?.95:1.02),[21,60,3,1],P0,P0,P0,P0,true);U.quad(P(um,v0,h+e+z0*t),P(u1,v0,h+z0*e),P(u1,v1,h+z1*e),P(um,v1,h+e+z1*t),shade(c,j%2?.95:1.02),[21,60,3,1],P0,P0,P0,P0,true);
          U.quad(P(u0,v0,h+z0*e-.05),P(um,v0,h+e+z0*t-.05),P(um,v1,h+e+z1*t-.05),P(u0,v1,h+z1*e-.05),shade(c,.7),[0,60,3,1],P0,P0,P0,P0);U.quad(P(um,v0,h+e+z0*t-.05),P(u1,v0,h+z0*e-.05),P(u1,v1,h+z1*e-.05),P(um,v1,h+e+z1*t-.05),shade(c,.7),[0,60,3,1],P0,P0,P0,P0)}}},
      tents(m,X,Z,y,ux,uz,c){const n=m.n||5,s=m.w/n,P=at(X,Z,ux,uz);setSide(ux,uz);for(let i=0;i<n;i++){const q=P(-m.w/2+s*(i+.5),0,0),g=gy(q[0],q[2]),r=rect(q[0],q[2],s*.86,m.d,ux,uz);for(const p of r)beam(U,[p[0],g-.3,p[1]],[p[0],g+2.2,p[1]],.12,.12,steel);for(let k=0;k<4;k++){const a=r[k],b=r[(k+1)%4];beam(U,[a[0],g+2.1,a[1]],[b[0],g+2.1,b[1]],.35,.06,shade(c,.92))}hipRoof(U,r,g+2.2,1.2,c,3)}},
      pav(m,X,Z,y,ux,uz,c){                                        // small pavilion with a hipped roof, a low deck and benches
        const P=at(X,Z,ux,uz),w=m.w,d=m.d,h=y+(m.h||3);setSide(ux,uz);prism(U,rect(X,Z,w*.92,d*.92,ux,uz),y-1.6,y+.3,hex('#a99a86'),0,hex('#9b7a5a'),20);
        for(const u of w>9?[-1,0,1]:[-1,1])for(const v of[-1,1])beam(U,P(u*(w/2-.7),v*(d/2-.7),y),P(u*(w/2-.7),v*(d/2-.7),h),.3,.3,wood);for(const v of[-1,1])beam(U,P(-w/2+1,v*(d/2-1),y+.72),P(w/2-1,v*(d/2-1),y+.72),.1,.45,wood);
        slab(P,w,d,h,.18,shade(c,.75));hipRoof(U,rect(X,Z,w*1.04,d*1.04,ux,uz),h+.08,Math.min(w,d)*.26,c,3)},
      pergola(m,X,Z,y,ux,uz,c){const P=at(X,Z,ux,uz),w=m.w,d=m.d,h=y+(m.h||2.8),n=Math.max(2,Math.round(w/3.5)+1);setSide(ux,uz);for(let i=0;i<n;i++)for(const v of[-1,1])post(P(-w/2+.3+(w-.6)*i/(n-1),v*(d/2-.4),0),h,.24,c);for(const v of[-1,1])beam(U,P(-w/2,v*(d/2-.4),h),P(w/2,v*(d/2-.4),h),.24,.18,c);
        for(let u=-w/2+.2;u<=w/2;u+=.75)beam(U,P(u,-d/2,h+.2),P(u,d/2,h+.2),.18,.14,shade(c,1.08));beam(U,P(-w/2+.8,0,y+.45),P(w/2-.8,0,y+.45),.1,.5,wood)},
      stand(m,X,Z,y,ux,uz,c){                                      // rows of seats; they face the +v side
        const P=at(X,Z,ux,uz),n=m.n||4,s=m.d/n,b=y-1.2,R=m.rise||.42;setSide(ux,uz);for(let i=0;i<n;i++){const v=m.d/2-s*(i+.5),q=P(0,v,0);prism(U,rect(q[0],q[2],m.w,s*1.01,ux,uz),b,y+R*(i+1),shade(c,1-.03*(i%2)),0,shade(c,1.02),20,2);if(m.seat)beam(U,P(-m.w/2+.4,v+s*.12,y+R*(i+1)+.2),P(m.w/2-.4,v+s*.12,y+R*(i+1)+.2),.14,.42,hex(m.seat))}
        const top=y+R*n;beam(U,P(-m.w/2,-m.d/2,top+1),P(m.w/2,-m.d/2,top+1),.08,.08,steel);const k=Math.round(m.w/4);for(let i=0;i<=k;i++)beam(U,P(-m.w/2+m.w*i/k,-m.d/2,top-.2),P(-m.w/2+m.w*i/k,-m.d/2,top+1),.07,.07,steel);
        if(m.roof){const h=y+m.roof,w=m.w,d=m.d,rc=hex(m.rc||'#eeece6'),j=Math.max(2,Math.round(w/6));for(let i=0;i<=j;i++){const u=-w/2+w*i/j;post(P(u,-d/2+.3,0),h+.6,.3,steel);beam(U,P(u,-d/2,h+.6),P(u,d/2,h),.25,.2,steel)}for(let i=0;i<j;i++){const a=-w/2+w*i/j,e=a+w/j*.93;U.quad(P(a,-d/2,h+.85),P(e,-d/2,h+.85),P(e,d/2,h+.25),P(a,d/2,h+.25),rc,[21,60,3,1],P0,P0,P0,P0,true);U.quad(P(a,-d/2,h+.8),P(e,-d/2,h+.8),P(e,d/2,h+.2),P(a,d/2,h+.2),shade(rc,.75),[0,60,3,1],P0,P0,P0,P0)}}},
      bus(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz),h=y+2.5;setSide(ux,uz);for(const u of[-2,2])for(const v of[-.6,.6])post(P(u,v,0),h,.12,dark);slab(P,4.8,1.9,h+.08,.16,hex('#3d6fa5'));beam(U,P(-2,-.62,y+1.3),P(2,-.62,y+1.3),1.6,.05,hex('#a9c3cf'));beam(U,P(-1.6,-.25,y+.45),P(1.6,-.25,y+.45),.08,.4,wood);
        const s=P(3.6,.4,0);post(s,y+2.7,.09,steel);beam(U,P(3.35,.4,y+2.5),P(3.85,.4,y+2.5),.55,.06,hex('#2f6fc0'))},
      pylon(m,X,Z,y,ux,uz){                                        // lattice tower for the power line crossing the hill
        const P=at(X,Z,ux,uz),H=m.h||42,b=m.w/2,t=.9,hw=k=>k<.72?b+(t-b)*k/.72:t*(1-(k-.72)*1.4),k0=hex('#a8adb0'),L=[0,.14,.28,.42,.55,.66,.76,.86,1],C=(k,i)=>{const s=hw(k),q=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];return P(q[0]*s,q[1]*s,y+H*k-(k?0:1))};setSide(ux,uz);
        for(let j=0;j<8;j++)for(let i=0;i<4;i++){beam(U,C(L[j],i),C(L[j+1],i),.28,.28,k0);beam(U,C(L[j],i),C(L[j+1],i+1),.14,.14,k0);beam(U,C(L[j],i+1),C(L[j+1],i),.14,.14,k0)}
        for(const [k,l] of[[.7,6],[.81,5],[.92,4]])for(const s of[-1,1]){beam(U,P(0,0,y+H*k+.6),P(0,s*l,y+H*k),.25,.3,k0);beam(U,P(0,0,y+H*k-.7),P(0,s*l,y+H*k),.18,.2,k0);beam(U,P(0,s*l,y+H*k),P(0,s*l,y+H*k-1.6),.16,.16,hex('#6b5148'))}},
      wire(m){const a=m.p,g=i=>hgt(a[i],a[i+1]),A=[wx(a[0]),g(0)+a[2],wz(a[1])],B2=[wx(a[3]),g(3)+a[5],wz(a[4])],n=small?6:12,sg=m.sag||7,s=m.off||0,dx=B2[0]-A[0],dz=B2[2]-A[2],l=Math.hypot(dx,dz),q=t=>[A[0]+dx*t-dz/l*s,A[1]+(B2[1]-A[1])*t-sg*4*t*(1-t),A[2]+dz*t+dx/l*s];beam.side=[1,0,0];for(let i=0;i<n;i++)beam(U,q(i/n),q((i+1)/n),.13,.13,[70,74,76])},
      fence(m,X,Z,y,ux,uz,c){                                      // tall mesh fence round a court: posts, rails and a few wires
        const p=m.p,h=m.h||3.5;for(let i=0;i+3<p.length;i+=2){const ax=wx(p[i]),az=wz(p[i+1]),bx=wx(p[i+2]),bz=wz(p[i+3]),l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/(small?8:4.5)));beam.side=[1,0,0];
          for(let j=0;j<n;j++){const s=j/n,t=(j+1)/n,q=(k,e)=>{const x=ax+(bx-ax)*k,z=az+(bz-az)*k;return[x,gy(x,z)+e,z]};beam(U,q(s,-.3),q(s,h),.11,.11,c);for(const e of small?[h]:[.25,h*.36,h*.68,h])beam(U,q(s,e),q(t,e),e===h?.1:.05,e===h?.1:.05,c)}}},
      light(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz),h=y+(m.h||14);setSide(ux,uz);beam(U,[X,y-.5,Z],[X,h,Z],.3,.3,steel);for(const e of[0,.75]){beam(U,P(-1.5,0,h+e),P(1.5,0,h+e),.1,.12,dark);for(const u of[-1.2,-.4,.4,1.2])beam(U,P(u,-.05,h+e),P(u,.4,h+e-.12),.5,.55,[236,238,232])}},
      statue(m,X,Z,y,ux,uz,c){const P=at(X,Z,ux,uz),h=m.h||4;setSide(ux,uz);prism(U,rect(X,Z,3.4,3.4,ux,uz),y-1,y+.35,hex('#cfcac0'),0,hex('#d9d4ca'));prism(U,rect(X,Z,1.8,1.8,ux,uz),y+.35,y+h*.42,hex('#b8b2a6'),0,hex('#c9c4ba'));const b=y+h*.42,s=h*.58;beam(U,P(-.22,0,b),P(-.16,0,b+s*.48),.34,.36,c);beam(U,P(.22,0,b),P(.16,0,b+s*.48),.34,.36,c);beam(U,P(0,0,b+s*.45),P(0,0,b+s*.84),.72,.45,c);beam(U,P(-.36,0,b+s*.8),P(-.6,.15,b+s*.45),.22,.22,c);beam(U,P(.36,0,b+s*.8),P(.85,.2,b+s*.95),.22,.22,c);dome(U,X,Z,.26,b+s*.85,.42,c,8,3)},
      fount(m,X,Z,y,ux,uz){const R=(m.w||9)/2,k=m.raft?hex('#6f7f86'):hex('#c9c3b7'),n=20;for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI;beam.side=[1,0,0];beam(U,[X+R*Math.cos(a),y+.25,Z+R*Math.sin(a)],[X+R*Math.cos(b),y+.25,Z+R*Math.sin(b)],m.raft?.3:.55,.5,k)}
        if(m.dry){prism(U,cyl(X,Z,R*.45,12),y-.3,y+.7,k,0,hex('#7a8a5a'));return}if(!m.raft)cap(U,[orient(cyl(X,Z,R*.95,20),false)],y+.3,[84,140,160],20,1);for(let i=0;i<8;i++){const a=i/8*2*Math.PI,r1=R*.62;beam(U,[X+r1*Math.cos(a),y+.2,Z+r1*Math.sin(a)],[X+r1*.55*Math.cos(a),y+2.4,Z+r1*.55*Math.sin(a)],.12,.12,[236,244,247]);beam(U,[X+r1*.55*Math.cos(a),y+2.4,Z+r1*.55*Math.sin(a)],[X+r1*.2*Math.cos(a),y+.9,Z+r1*.2*Math.sin(a)],.1,.1,[236,244,247])}beam(U,[X,y+.2,Z],[X,y+4.6,Z],.3,.3,[240,247,250])},
      raft(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz);setSide(ux,uz);slab(P,m.w,m.d,y+.3,.5,[226,230,232]);for(let u=-m.w/2+1;u<m.w/2;u+=2.4)beam(U,P(u,0,y+.5),P(u,0,y+1.1),.25,.25,[120,150,170])},
      well(m,X,Z,y,ux,uz){const R=m.w/2,n=28,k=hex('#d5d0c6');for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI;beam.side=[1,0,0];beam(U,[X+R*Math.cos(a),y+.5,Z+R*Math.sin(a)],[X+R*Math.cos(b),y+.5,Z+R*Math.sin(b)],1.1,.35,k);beam(U,[X+R*Math.cos(a),y+1.25,Z+R*Math.sin(a)],[X+R*Math.cos(b),y+1.25,Z+R*Math.sin(b)],.07,.07,steel)}cap(U,[orient(cyl(X,Z,R*.98,28),false)],y+.12,[52,60,62],20,1)},
      amph(m,X,Z,y,ux,uz,c){                                       // curved stone seating that climbs away from the stage
        const n=m.n||6,s=(m.r1-m.r0)/n*M,k=Math.max(8,Math.round((m.a1-m.a0)/9)),R0=m.r0*M;for(let j=0;j<n;j++){const a=R0+s*j,b=a+s*.99,top=y+(m.rise||.45)*(j+1);for(let i=0;i<k;i++){const f=t=>(m.a0+(m.a1-m.a0)*t/k)*Math.PI/180,p=f(i),q=f(i+.985),r=[[X+a*Math.cos(p),Z+a*Math.sin(p)],[X+b*Math.cos(p),Z+b*Math.sin(p)],[X+b*Math.cos(q),Z+b*Math.sin(q)],[X+a*Math.cos(q),Z+a*Math.sin(q)]];const g=Math.max(...r.map(v=>gy(v[0],v[1])));prism(U,r,Math.min(y,g)-1.5,Math.max(top,g+.3),shade(c,j%2?.93:1),0,shade(c,j%2?.97:1.05),20,2)}}},
      slide(m,X,Z,y,ux,uz,c){const P=at(X,Z,ux,uz);setSide(ux,uz);for(const o of[-1.7,1.7]){for(const u of[-.8,.8])for(const v of[-.8,.8])beam(U,P(o+u,v,y-.3),P(o+u,v,y+2.7),.14,.14,hex('#4f86a8'));const q=P(o,0,0);prism(U,rect(q[0],q[2],1.8,1.8,ux,uz),y+1.25,y+1.4,wood,0,wood);hipRoof(U,rect(q[0],q[2],2.3,2.3,ux,uz),y+2.7,1.1,o<0?c:hex('#c8483c'),3)}beam(U,P(-.8,0,y+1.4),P(.8,0,y+1.4),.12,1,wood);beam(U,P(-2.6,0,y+1.4),P(-5.2,0,y+.25),.12,.8,hex('#e8b93a'));beam(U,P(1.7,.9,y+1.4),P(1.7,3.4,y+.25),.12,.8,c);
        for(const u of[4.4,7.4])for(const v of[-.9,.9])beam(U,P(u,v,y-.2),P(u,0,y+2.4),.12,.12,steel);beam(U,P(4.4,0,y+2.4),P(7.4,0,y+2.4),.12,.12,steel);for(const u of[5.3,6.5]){beam(U,P(u,0,y+2.4),P(u,0,y+.6),.04,.4,dark);beam(U,P(u-.25,0,y+.55),P(u+.25,0,y+.55),.08,.3,dark)}},
      foot(m){                                                     // footbridge over the road, hung from one leaning arch
        const [x1,y1,x2,y2]=m.p,A=[wx(x1),wz(y1)],B2=[wx(x2),wz(y2)],l=Math.hypot(B2[0]-A[0],B2[1]-A[1]),ux=(B2[0]-A[0])/l,uz=(B2[1]-A[1])/l,X=(A[0]+B2[0])/2,Z=(A[1]+B2[1])/2,h=Math.max(gy(...A),gy(...B2),gy(X,Z)+5)+.8,P=at(X,Z,ux,uz),d=m.d||3.4,c=hex(m.c||'#7c4a3a');setSide(ux,uz);
        slab(P,l,d,h,.5,c);for(const v of[-1,1]){beam(U,P(-l/2,v*d/2,h+1.2),P(l/2,v*d/2,h+1.2),.12,.12,steel);for(let u=-l/2;u<=l/2;u+=small?4:2)beam(U,P(u,v*d/2,h),P(u,v*d/2,h+1.2),.07,.07,steel)}
        for(const u of[-l/2+1.2,l/2-1.2]){const q=P(u,0,0);beam(U,[q[0],gy(q[0],q[2])-1,q[2]],[q[0],h,q[2]],1.1,1.4,hex('#c9c5bb'))}
        if(m.bay){const q=P(0,0,0);prism(U,cyl(q[0],q[2],m.bay,20),h-.7,h+.02,hex('#d8dadb'),0,c,20);for(let i=0;i<20;i++){const f=t=>[q[0]+m.bay*Math.cos(t*Math.PI/10),h+1.2,q[2]+m.bay*Math.sin(t*Math.PI/10)];beam(U,f(i),f(i+1),.12,.12,steel);const e=f(i);beam(U,[e[0],h,e[2]],e,.07,.07,steel)}}
        const n=16,sg=Math.sign(m.lean||1),q=t=>P(-l/2+l*t,(m.lean||6)*Math.sin(Math.PI*t)+sg*d/2,h-1+(m.rise||9)*Math.sin(Math.PI*t));for(let i=0;i<n;i++){beam(U,q(i/n),q((i+1)/n),.55,.55,[238,240,240]);if(i>1&&i<n-1)beam(U,q(i/n),P(-l/2+l*i/n,sg*d/2,h),.09,.09,[214,218,220])}},
      goal(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz),w=m.w/2,h=y+(m.w>6?2.44:2),t=.13,k=[244,245,242],nt=[205,210,208];setSide(ux,uz);for(const s of[-1,1]){beam(U,P(s*w,0,y-.1),P(s*w,0,h),t,t,k);beam(U,P(s*w,0,h),P(s*w,1.5,y+.05),.05,.05,nt)}beam(U,P(-w,0,h),P(w,0,h),t,t,k);if(!small){beam(U,P(-w,1.5,y+.05),P(w,1.5,y+.05),.05,.05,nt);for(let i=1;i<5;i++)beam(U,P(-w+w*2*i/5,0,h),P(-w+w*2*i/5,1.5,y+.05),.03,.03,nt)}},
      hoop(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz);setSide(ux,uz);beam(U,P(0,1,y-.2),P(0,.9,y+2.9),.2,.2,hex('#3d5f8f'));beam(U,P(0,.9,y+2.8),P(0,-.3,y+3.3),.14,.14,hex('#3d5f8f'));beam(U,P(-.9,-.3,y+3.45),P(.9,-.3,y+3.45),1.05,.06,[240,241,238]);beam(U,P(-.23,-.58,y+3.05),P(.23,-.58,y+3.05),.04,.45,hex('#d8582e'))},
      net(m,X,Z,y,ux,uz){const P=at(X,Z,ux,uz),w=m.w/2;setSide(ux,uz);for(const s of[-1,1])beam(U,P(s*w,0,y-.1),P(s*w,0,y+1.1),.09,.09,dark);beam(U,P(-w,0,y+.52),P(w,0,y+.52),.82,.03,[74,84,82]);beam(U,P(-w,0,y+.97),P(w,0,y+.97),.09,.05,[240,240,236])}
    };
    for(const m of marks||[]){const X=wx(m.x),Z=wz(m.y),a=(m.a||0)*Math.PI/180,ux=Math.cos(a),uz=Math.sin(a),on=m.on!==undefined?B[m.on]:null,g0=on?(m.t?on.hi+on.h:on.hi):hgt(m.x,m.y),y=g0+(m.z||0),c=hex(m.c||'#e2ded6'),r=hex(m.r||m.c||'#e2ded6'),lo=on||m.z?y:y-2.5;
      if(m.k==='box')prism(U,rect(X,Z,m.w,m.d,ux,uz),lo,y+m.h,c,m.s||0,r,m.rs||20,m.sd||3,m.fh||3.5,m.f||Math.max(1,Math.round(m.h/3.5)),y);
      else if(m.k==='cyl')prism(U,cyl(X,Z,m.w,m.n||16,a),lo,y+m.h,c,m.s||0,r,m.rs||20,m.sd||3,m.fh||3.5,m.f||Math.max(1,Math.round(m.h/3.5)),y);
      else if(m.k==='dome')dome(U,X,Z,m.w,y,m.h,c,m.n||16,m.l||5,m.rs);
      else if(m.k==='cone')hipRoof(U,cyl(X,Z,m.w,m.n||8,a),y,m.h,c,3);
      else if(m.k==='barrel')barrel(U,X,Z,m.w,m.d,ux,uz,y,m.h,c,12);
      else if(m.k==='hip')hipRoof(U,rect(X,Z,m.w,m.d,ux,uz),y,m.h,c,3);
      else if(m.k==='peaks'){                                      // nested pointed arches over a road
        beam.side=[ux,0,uz];for(let i=0;i<m.n;i++){const o=(i-(m.n-1)/2)*m.gap,s=1-i*m.sh,px=X-uz*o,pz=Z+ux*o,H=m.h*s,W=m.w/2*s,p=(u,v)=>[px+ux*u,y+v,pz+uz*u];for(const k of[-1,1]){beam(U,p(k*W,-2.5),p(k*W*.93,H*.42),m.th,m.dp,c);beam(U,p(k*W*.96,H*.4),p(0,H),m.th*.86,m.dp,c)}}}
      else if(m.k==='sweep'){                                      // a band that rises from the ground, bends over the road and comes down
        const n=m.p.length;const P=m.p.map(q=>{const x=wx(q[0]),z=wz(q[1]);return[x,g0+q[2],z]});for(let i=1;i<n;i++)beam(U,P[i-1],P[i],m.th,m.dp,c);for(const q of m.legs||[]){const x=wx(q[0]),z=wz(q[1]);prism(U,rect(x,z,q[3],q[4],Math.cos(q[5]*Math.PI/180),Math.sin(q[5]*Math.PI/180)),g0-2.5,g0+q[2],c,0,c)}}
      else if(m.k==='horse'){                                      // rearing bronze horse on a stepped plinth
        for(const [w,h0,h1] of[[11,-1.5,.6],[8,.6,1.2],[4.4,1.2,5.4]])prism(U,rect(X,Z,w,w*.8,ux,uz),y+h0,y+h1,hex('#cfcac0'),0,hex('#dad5cb'));const p=(u,v,w)=>[X+ux*u*1.35-uz*(w||0),y+5.4+v*1.35,Z+uz*u*1.35+ux*(w||0)],k=c;beam(U,p(-1.25,1.55),p(-.2,2.35),1.5,1.35,k);beam(U,p(-.35,2.2),p(.65,3.2),1.35,1.15,k);beam(U,p(.5,3),p(1.05,4.35),.85,.6,k);beam(U,p(.95,4.3),p(1.95,3.95),.55,.48,k);beam(U,p(.95,4.3),p(.85,4.8),.18,.4,k);
        for(const w of[-.42,.42]){beam(U,p(-1.35,1.7,w),p(-.75,.95,w),.62,.42,k);beam(U,p(-.75,.95,w),p(-1.2,0,w),.34,.32,k);const q=w>0?.25:0;beam(U,p(.6,2.9,w*.8),p(1.5,2.75+q,w*.8),.38,.32,k);beam(U,p(1.5,2.75+q,w*.8),p(1.45,2.05+q,w*.8),.26,.26,k)}beam(U,p(-1.7,1.9),p(-2.3,1.2),.3,.3,k);beam(U,p(-2.3,1.2),p(-2.35,.35),.36,.32,k)}
      else if(KIT[m.k])KIT[m.k](m,X,Z,y,ux,uz,c,r);
      else if(m.k==='sign')signs.push([m,X,Z,y,ux,uz])}
    const o=new THREE.Mesh(U.geo(),mat);o.castShadow=o.receiveShadow=true;o.name='landmarks';scene.add(o);
    for(const [m,X,Z,y,ux,uz] of signs){const cv=document.createElement('canvas');cv.height=96;let g=cv.getContext('2d');const ft=`900 78px ${m.font||'Pretendard,"Noto Sans KR",sans-serif'}`;g.font=ft;cv.width=Math.ceil(g.measureText(m.text).width)+16;g=cv.getContext('2d');g.font=ft;g.textBaseline='middle';g.fillStyle=m.c||'#fff';g.fillText(m.text,8,52);const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
      const w=m.h*cv.width/96,s=new THREE.Mesh(new THREE.PlaneGeometry(w,m.h),new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.35,side:m.one?THREE.FrontSide:THREE.DoubleSide}));s.position.set(X,y+m.h/2,Z);s.rotation.y=-Math.atan2(uz,ux);scene.add(s)}
    return o}
  return {geo,mat,extras}
}
