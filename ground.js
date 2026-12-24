// Campus ground shared by the maps: what every patch is paved with, drawn from ground.json, and the joints between the blocks.
function makeGround(J,o){
  const {M,streets,lots,inside,theme}=o,[OX,OY]=J.o,LAWN=1,BUSH=2,SOIL=3,ASPH=4,GREY=5,RED=6,OCHRE=7,SLAB=8,DECK=9,BROWN=10,WATER=11,STEP=12,ZEBRA=13;
  const COL=['#000','#9fbb75','#6d8a56','#cfb78f','#a5a29d','#c6c0b4','#bb7f6e','#cda976','#ddd7ca','#a57c55','#96705f','#417f8b','#c9c4b9','#bab8b4'],KERB='#e6e1d6';
  const rd=a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([x/4+OX,y/4+OY])}return p};
  const G=J.g.map(q=>({m:q[0],a:q[1]*7.5,r:q.slice(2).map(rd)})),SK=J.s.map(q=>({m:q[0],w:q[1]/10/M,p:rd(q.slice(2))})),ST=J.st.map(q=>({w:q[0]/10/M,p:rd(q.slice(1))})),CP=J.camp.map(rd);
  const BX=CP.map(p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]);
  const on=(x,y)=>CP.some((p,i)=>x>BX[i][0]&&y>BX[i][1]&&x<BX[i][2]&&y<BX[i][3]&&inside(p,x,y));
  const ang=(p,q)=>{const a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;return(a+360)%180};
  // every shape is laid twice: once in colour, once as a code telling the shader which bond to draw and which way it runs
  const colour=m=>COL[m],code=(m,a)=>{const v=Math.round(((a||0)+360)%180/180*240);return`rgb(${m*18},${v},${Math.round(v*(240-v)/60)})`};
  const ringPath=(g,rs)=>{g.beginPath();for(const r of rs){r.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}};
  const run=(g,ink,m,w,p)=>{g.lineCap='round';g.lineWidth=w;for(let i=1;i<p.length;i++){g.strokeStyle=ink(m,ang(p[i-1],p[i]));g.beginPath();g.moveTo(...p[i-1]);g.lineTo(...p[i]);g.stroke()}};
  function lay(g,ink){const flat=ink===colour;g.save();ringPath(g,CP);g.clip();g.fillStyle=ink(GREY,0);g.fill();g.lineJoin='round';
    for(const s of G){ringPath(g,s.r);g.fillStyle=ink(s.m,s.a);g.fill('evenodd');if(flat){g.strokeStyle=g.fillStyle;g.lineWidth=.5;g.stroke()}}
    if(flat){g.strokeStyle='rgba(238,233,220,.5)';g.lineWidth=.32/M;for(const s of G)if(s.m===LAWN){ringPath(g,s.r);g.stroke()}}
    for(const c of streets.C)if(!c.c){if(flat){g.strokeStyle=KERB;g.lineWidth=2.3/M;g.lineCap='round';g.beginPath();c.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}run(g,ink,GREY,1.9/M,c.p)}
    if(flat){g.strokeStyle=KERB;g.lineCap='round';for(const s of SK){if(s.m===SOIL)continue;g.lineWidth=s.w+.5/M;g.beginPath();s.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}}
    for(const s of SK)run(g,ink,s.m,s.w,s.p);
    for(const f of J.f){
      if(f.k==='poly'){ringPath(g,[f.p]);g.fillStyle=flat&&f.c||ink(f.m,f.a||0);g.fill();if(f.rim){g.strokeStyle=ink(SLAB,0);g.lineWidth=f.rim/M;g.stroke()}}
      else if(f.k==='line'){g.lineCap='butt';g.lineWidth=f.w/M;for(let i=1;i<f.p.length;i++){g.strokeStyle=ink(f.m,ang(f.p[i-1],f.p[i]));g.beginPath();g.moveTo(...f.p[i-1]);g.lineTo(...f.p[i]);g.stroke()}}
      else if(f.k==='ring'){g.beginPath();g.arc(f.x,f.y,f.r,0,7);g.strokeStyle=ink(f.m,0);g.lineWidth=f.w/M;g.stroke()}}
    for(const s of ST){g.lineCap='butt';if(flat){g.strokeStyle='#a9a398';g.lineWidth=s.w+.5/M;g.beginPath();s.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}g.lineWidth=s.w;for(let i=1;i<s.p.length;i++){g.strokeStyle=ink(STEP,ang(s.p[i-1],s.p[i]));g.beginPath();g.moveTo(...s.p[i-1]);g.lineTo(...s.p[i]);g.stroke()}}
    g.restore()}
  // block pavements beside the streets that run through the campus
  const side=[];for(const c of streets.C)if(c.c>=theme.from&&c.c<5)for(let i=1;i<c.p.length;i++){const p=c.p[i-1],q=c.p[i];if(on((p[0]+q[0])/2,(p[1]+q[1])/2))side.push([p,q,c.w])}
  function walks(g,ink){g.lineCap='round';for(const [m,w] of theme.walk)for(const [p,q,b] of side){g.strokeStyle=ink(m,ang(p,q));g.lineWidth=b+w/M;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()}}
  // painted lines, crossings and parking bays go on last
  function marks(g,ink){const flat=ink===colour;
    if(flat){g.lineCap='butt';
      for(const c of streets.C){const w=c.w*M;if(c.c<2||w<5.4)continue;let L=0;const p=c.p;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const cut=(w*.5+4)/M;if(L<cut*2+8)continue;
        const m=p[p.length>>1];if(c.c<4&&!on(m[0],m[1]))continue;
        const tr=()=>{g.beginPath();g.moveTo(p[0][0],p[0][1]);const n=p.length;for(let i=1;i<n-1;i++)g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);g.lineTo(p[n-1][0],p[n-1][1])};
        tr();g.setLineDash([0,cut,L-cut*2,cut*2]);
        if(w>13){g.lineWidth=.62/M;g.strokeStyle='#d8a93c';g.stroke();const k=Math.max(1,Math.round((w/2-1)/3.3));g.lineWidth=.2/M;g.strokeStyle='#f1efe9c0';
          for(let s=1;s<k;s++)for(const d of[-1,1]){g.setLineDash([3/M,5/M]);g.beginPath();for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*d*s*3.3/M,ny=(b[0]-a[0])/l*d*s*3.3/M;i===1&&g.moveTo(a[0]+nx,a[1]+ny);g.lineTo(b[0]+nx,b[1]+ny)}g.stroke()}}
        else{g.lineWidth=.3/M;g.strokeStyle='#dcb04ccc';g.stroke()}
        g.setLineDash([])}
      g.setLineDash([]);g.strokeStyle='#f4f2ecb0';g.lineWidth=.17/M;for(let i=1;i<lots.length;i+=3){const x=lots[i],y=lots[i+1];if(!on(x,y))continue;const a=lots[i+2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),l=2.55/M,w=1.25/M,q=(u,v)=>[x+c*u-s*v,y+s*u+c*v];g.beginPath();g.moveTo(...q(l,-w));g.lineTo(...q(-l,-w));g.moveTo(...q(l,w));g.lineTo(...q(-l,w));g.stroke()}}
    for(let i=0;i<J.x.length;i++){const [x,y,a,w,t]=J.x[i],r=a*Math.PI/180;g.save();g.translate(x,y);g.rotate(r);const h=(w-.5)/M,l=(t?5.2:3.6)/M;if(flat&&t){g.fillStyle='#8f887c';g.fillRect(-l/2-.5,-h/2,l+1,h)}g.fillStyle=ink(t?OCHRE:ZEBRA,a);g.fillRect(-l/2,-h/2,l,h);g.restore()}}
  function mask(x0,y0,w,h,W,pitch){const c=document.createElement('canvas'),s=W/w;c.width=W;c.height=Math.round(h*s);const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,c.height);g.setTransform(s,0,0,s,-x0*s,-y0*s);
    lay(g,code);g.fillStyle='#000';ringPath(g,pitch);g.fill();walks(g,code);g.lineCap='round';for(const k of streets.C)if(k.c){g.strokeStyle=code(ASPH,0);g.lineWidth=k.w+.4/M;g.beginPath();k.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}marks(g,code);return c}
  // shader: the bond is worked out per pixel in metres, so joints stay sharp up close and settle into a plain tone far away
  const head=`uniform sampler2D tM;
float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7585);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+vec2(1.,1.)),f.x),f.y);}
vec3 bond(vec3 c,vec2 p,float px,vec2 s,float off,float vary,float jw,float dark){float r=floor(p.y/s.y);vec2 b=vec2(p.x/s.x+off*mod(r,2.),p.y/s.y),e=(.5-abs(fract(b)-.5))*s;float k=1.-smoothstep(.28,.8,px/s.y),j=1.-smoothstep(jw,jw+max(px,.004),min(e.x,e.y));return c*(1.+k*(gh(vec2(floor(b.x),r))-.5)*vary)*(1.-k*j*dark);}
vec3 ground(vec3 c,vec2 w,vec4 t){float id=floor(t.r*255./18.+.5);float gv=t.g*255.;if(id<.5||abs(t.r*255.-id*18.)>1.6||abs(t.b*255.-gv*(240.-gv)/60.)>5.)return c;float a=t.g*255./240.*3.14159265,px=length(fwidth(w))*.72;vec2 p=vec2(cos(a)*w.x+sin(a)*w.y,cos(a)*w.y-sin(a)*w.x);
 float n1=1.-smoothstep(.1,.45,px),n2=1.-smoothstep(.5,2.2,px);
 if(id<1.5)return c*(1.+n1*(gn(w*7.)-.5)*.34+n2*(gn(w*.9)-.5)*.16);
 if(id<2.5)return c*(1.+n1*(gn(w*4.)-.5)*.42+n2*(gn(w*.7)-.5)*.24);
 if(id<3.5)return c*(1.+n1*(gn(w*9.)-.5)*.16+n2*(gn(w*.6)-.5)*.12);
 if(id<4.5)return c*(1.+n1*(gn(w*14.)-.5)*.16+n2*(gn(w*.35)-.5)*.11);
 if(id>12.5){float k=1.-smoothstep(.12,.5,px),s=abs(fract(p.y/1.)-.5)*2.,q=smoothstep(.5-px*1.4,.5+px*1.4,s);return mix(c,mix(vec3(.31,.30,.285),vec3(.84,.83,.8),q),k);}
 if(id>11.5){float k=1.-smoothstep(.1,.4,px),q=fract(p.x/.4);return c*(1.+k*(smoothstep(.0,.12,q)*.34-.3+.12*q));}
 if(id>10.5)return c*(1.+n2*(gn(w*1.4)-.5)*.16);
 if(id>8.5&&id<9.5)return bond(c,p,px,vec2(2.7,.17),.37,.34,.008,.6);
 if(id>7.5&&id<8.5){vec2 g=floor(p/vec2(1.2,.6)),m=abs(fract(p/7.2)-.5)*7.2;float k=1.-smoothstep(.25,.9,px/.6),h=gh(g+7.);c=bond(c,p,px,vec2(1.2,.6),0.,.1,.009,.27);c*=1.-k*step(.945,h)*.34;return c*(1.-.1*(1.-smoothstep(.3,.3+px,3.6-max(m.x,m.y)))*(1.-smoothstep(.3,1.4,px)));}
 float v=id<5.5?.16:.34;c=bond(c,p,px,vec2(.42,.21),.5,v,.009,.32);
 float f=1.-smoothstep(.35,1.5,px);vec2 m=abs(fract(p/vec2(5.04,2.52))-.5)*vec2(5.04,2.52);float l=1.-smoothstep(.1,.1+px,min(2.52-m.x,1.26-m.y));
 return c*(1.-f*(id<5.5?.09:.16)*l)*(1.+f*(gh(floor(p/vec2(.84,.63)))-.5)*.1);}
`;
  // trees where the crowns stand in the photo; trunks and leafy crowns share one shape per kind
  function trees({scene,hole,hgt,wx,wz,small,root}){
    const part=(g,c)=>{g=g.toNonIndexed();const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
    const join=l=>{const o=new THREE.BufferGeometry();for(const k of['position','normal','color']){const a=new Float32Array(l.reduce((s,g)=>s+g.attributes[k].array.length,0));let q=0;for(const g of l){a.set(g.attributes[k].array,q);q+=g.attributes[k].array.length}o.setAttribute(k,new THREE.BufferAttribute(a,3))}return o};
    const W=[1,1,1],K=[1.05,.46,.95],lump=(g,k)=>{const p=g.attributes.position,s=new Map();for(let i=0;i<p.count;i++){const id=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!s.has(id))s.set(id,1+(Math.sin(p.getX(i)*9.1+p.getY(i)*7.3+p.getZ(i)*5.7)*.5)*k);const v=s.get(id);p.setXYZ(i,p.getX(i)*v,p.getY(i)*v,p.getZ(i)*v)}g.computeVertexNormals();return g};
    // unit crown radius 1; heights in crown radii
    const crown=(d,k)=>part(lump(new THREE.IcosahedronGeometry(1,d),k).scale(1,1.02,1).translate(0,1.75,0),W),wood=crown(0,.12),leaf=join([part(new THREE.CylinderGeometry(.07,.11,1.5,5,1,true).translate(0,.35,0),K),crown(small?0:1,.26)]);
    const pine=join([part(new THREE.CylinderGeometry(.07,.12,1.2,5,1,true).translate(0,.3,0),K),part(new THREE.ConeGeometry(1,1.9,8,1,true).translate(0,1.6,0),W),part(new THREE.ConeGeometry(.74,1.6,8,1,true).translate(0,2.55,0),W)]);
    const bush=part(lump(new THREE.IcosahedronGeometry(1,1),.2).scale(1,.8,1).translate(0,.5,0),W);
    const fir=part(new THREE.ConeGeometry(1,2.9,6,1,true).translate(0,1.75,0),W);const T=[[],[],[],[],[]],a=J.t;let x=0,y=0;for(let i=0;i<a.length;i+=3){x+=a[i];y+=a[i+1];const k=a[i+2]&3,r=(a[i+2]>>2)/10;T[k<2&&r>3.5?k+3:k].push([x/4+OX,y/4+OY,r,((i*7919)%997)/997])}
    const col=[['#4f7a43','#86a35a'],['#35593c','#4d7446'],['#4a7040','#6f8f4c'],['#446d3c','#74904f'],['#2f5339','#43693f']],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),c0=new THREE.Color(),out=[];
    [leaf,pine,bush,wood,fir].forEach((g,k)=>{if(!T[k].length)return;const m=new THREE.InstancedMesh(g,hole(new THREE.MeshLambertMaterial({flatShading:true,vertexColors:true})),T[k].length),A=new THREE.Color(col[k][0]).convertSRGBToLinear(),B=new THREE.Color(col[k][1]).convertSRGBToLinear();
      T[k].forEach(([x,y,r,t],i)=>{const h=k===2?1:.95+t*.35;m4.compose(new THREE.Vector3(wx(x),hgt(x,y)-.15,wz(y)),q.setFromAxisAngle(up,t*6.28),new THREE.Vector3(r,r*h,r));m.setMatrixAt(i,m4);m.setColorAt(i,c0.copy(A).lerp(B,(t*13)%1))});
      m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);out.push(m)});
    // benches and pergolas
    const bx=[],box=(w,h,d,X,Y,Z,r,c)=>bx.push(part(new THREE.BoxGeometry(w,h,d).rotateY(-r).translate(X,Y,Z),new THREE.Color(c).convertSRGBToLinear().toArray()));
    for(let i=0;i<J.be.length;i+=3){const x=J.be[i]/4,y=J.be[i+1]/4,r=J.be[i+2]*Math.PI/180,h=hgt(x,y);box(1.7,.09,.45,wx(x),h+.47,wz(y),r,'#9b7350');box(1.5,.42,.3,wx(x),h+.22,wz(y),r,'#8d8a85')}
    for(const f of J.f)if(f.k==='pergola'){const r=f.a*Math.PI/180,h=hgt(f.x,f.y),c=Math.cos(r),s=Math.sin(r),X=wx(f.x),Z=wz(f.y);for(const u of[-1,1])for(const v of[-1,1])box(.2,2.9,.2,X+c*u*f.w*.42-s*v*f.d*.44,h+1.4,Z+s*u*f.w*.42+c*v*f.d*.44,r,'#8c8a87');for(let i=0;i<9;i++){const v=(i/8-.5)*f.d;box(f.w,.12,.28,X-s*v,h+2.9,Z+c*v,r,'#b39470')}}
    if(bx.length){const m=new THREE.Mesh(join(bx),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;(root||scene).add(m)}
    return out}
  return {on,base:g=>lay(g,colour),walks:g=>walks(g,colour),marks:g=>marks(g,colour),mask,head,trees,count:J.t.length/3}
}
