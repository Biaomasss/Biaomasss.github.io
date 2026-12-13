/*!
 * Liquid-metal hero background
 * A full-bleed WebGL scene: a slowly flowing liquid-metal sphere with eight satin-metal
 * application models on two orbits. Needs three.js r128 loaded first as the global THREE:
 *   <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
 * Usage:
 *   const bg = LiquidMetalBG.mount(document.querySelector('.hero-bg'));
 *   bg.pause(); bg.play(); bg.toggle(); bg.destroy();
 */
(function(){
'use strict';
function mount(container,opts){
  if(!window.THREE||!container)return null;
  const o=Object.assign({
    // Where the sphere sits. x, y: offset of the sphere centre from the container centre,
    // as a fraction of its width / height (x > 0 moves right, y > 0 moves up).
    // size: sphere radius as a fraction of the container height.
    layout:(w,h)=>w>=900?{x:0.2,y:0.02,size:Math.min(0.27,0.17*w/h)}:{x:0,y:0.26,size:Math.min(0.18,0.3*w/h)},
    amplitude:0.035,   // surface ripple height
    frequency:0.9,     // ripple scale
    speed:0.3,         // liquid flow speed
    orbitSpeed:0.5,    // how fast the models circle
    interactive:true,  // the surface bulges under the pointer
    maxPixelRatio:2
  },opts||{});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv=document.createElement('canvas');
  cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  container.appendChild(cv);
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  R.setClearColor(0x000000,0);
  R.outputEncoding=THREE.sRGBEncoding;
  R.toneMapping=THREE.ACESFilmicToneMapping;
  R.toneMappingExposure=1.05;
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(32,1,0.1,100);

// ---------- studio environment (reflections), painted as an equirect map ----------
const ec=document.createElement('canvas');ec.width=2048;ec.height=1024;
const x=ec.getContext('2d'),W=2048,H=1024;
let g=x.createLinearGradient(0,0,0,H);
g.addColorStop(0,'#6a7a8e');g.addColorStop(0.25,'#334050');g.addColorStop(0.44,'#151e29');g.addColorStop(0.5,'#0b1a22');g.addColorStop(0.58,'#060b10');g.addColorStop(0.8,'#1b2531');g.addColorStop(1,'#3a4757');
x.fillStyle=g;x.fillRect(0,0,W,H);
x.filter='blur(6px)';
const box=(cx,cy,w,h,c)=>{x.fillStyle=c;x.fillRect(cx-w/2,cy-h/2,w,h);};
box(W/2,40,W,90,'#ffffff');               // overhead softbox
box(W*0.12,430,46,420,'#ffffff');         // tall white strip
box(W*0.40,470,30,360,'#7fe9ff');         // cyan strip
box(W*0.63,330,150,130,'#ffffff');        // key light
box(W*0.86,480,26,380,'#9fd8ff');         // rim strip
box(W*0.27,600,260,26,'#3f7dff');         // low blue bar
box(W*0.70,800,520,60,'#c9d6e4');         // floor bounce
box(W*0.05,760,300,40,'#5fbfff');
x.filter='blur(2px)';
box(W/2,H*0.53,W,5,'#6fdcff');            // horizon line
x.filter='none';
const etex=new THREE.CanvasTexture(ec);etex.mapping=THREE.EquirectangularReflectionMapping;etex.encoding=THREE.sRGBEncoding;
const pm=new THREE.PMREMGenerator(R);
const envTex=pm.fromEquirectangular(etex).texture;

// ---------- liquid metal material ----------
const U={uTime:{value:0},uAmp:{value:o.amplitude},uFreq:{value:o.frequency},uPS:{value:0},uPtr:{value:new THREE.Vector3(0,0,1)},uRim:{value:new THREE.Color(0.25,0.8,1)}};
const NOISE=`
uniform float uTime;uniform float uAmp;uniform float uFreq;uniform float uPS;uniform vec3 uPtr;
vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);}
vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
 const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
 i=m289(i);
 vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
 float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 q0=vec3(a0.xy,h.x);vec3 q1=vec3(a0.zw,h.y);vec3 q2=vec3(a1.xy,h.z);vec3 q3=vec3(a1.zw,h.w);
 vec4 nm=tis(vec4(dot(q0,q0),dot(q1,q1),dot(q2,q2),dot(q3,q3)));
 q0*=nm.x;q1*=nm.y;q2*=nm.z;q3*=nm.w;
 vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
 return 42.0*dot(m*m,vec4(dot(q0,x0),dot(q1,x1),dot(q2,x2),dot(q3,x3)));
}
vec3 lmDisp(vec3 n){
 float t=uTime;
 vec3 w=n*uFreq+vec3(0.0,0.0,t*0.3);
 w+=0.35*vec3(snoise(w*0.7+t*0.15),snoise(w*0.7+11.3),snoise(w*0.7-7.1+t*0.1));
 float d=snoise(w)*0.8+snoise(n*uFreq*1.9+vec3(t*0.4,-t*0.25,3.0))*0.2;
 d*=uAmp;
 float r=distance(n,uPtr);
 d+=uPS*(0.15*exp(-r*r*26.0)+0.03*sin(r*30.0-t*7.0)*exp(-r*4.5));
 return n*(1.0+d);
}`;
const NORM=`
vec3 lmN=normalize(position);
vec3 lmT=normalize(cross(lmN,abs(lmN.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0)));
vec3 lmB=cross(lmN,lmT);
vec3 lmP=lmDisp(lmN);
vec3 lmP1=lmDisp(normalize(lmN+lmT*0.008));
vec3 lmP2=lmDisp(normalize(lmN+lmB*0.008));
vec3 objectNormal=normalize(cross(lmP1-lmP,lmP2-lmP));`;
const mat=new THREE.MeshPhysicalMaterial({color:0xdfe4ea,metalness:1,roughness:0.12,clearcoat:1,clearcoatRoughness:0.06,envMap:envTex,envMapIntensity:1.6});
mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+NOISE)
    .replace('#include <beginnormal_vertex>',NORM)
    .replace('#include <begin_vertex>','vec3 transformed=lmP;');
  s.fragmentShader='uniform vec3 uRim;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',
    'gl_FragColor.rgb+=uRim*pow(1.0-saturate(dot(normalize(vViewPosition),normal)),4.0)*0.22;\n#include <tonemapping_fragment>');
};
const detail=container.clientWidth<700?34:48;
const geo=new THREE.IcosahedronGeometry(1,detail);
const G=new THREE.Group();scene.add(G);
G.add(new THREE.Mesh(geo,mat));

// ---------- orbits carrying application icons ----------
const lineMats=[];
const LM=o=>{const m=new THREE.LineBasicMaterial({color:0x5fe3ff,transparent:true,opacity:o,toneMapped:false});lineMats.push(m);return m;};
const arc=(r,a0,a1,n)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push(new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r));}return new THREE.BufferGeometry().setFromPoints(p);};
// ---------- satin-metal miniature models orbiting the sphere ----------
const satin=new THREE.MeshStandardMaterial({color:0xa9b2bc,metalness:1,roughness:0.3,envMap:envTex,envMapIntensity:1.45});
const satinDk=new THREE.MeshStandardMaterial({color:0x6b7580,metalness:0.85,roughness:0.5,envMap:envTex,envMapIntensity:1});
const glow=new THREE.MeshStandardMaterial({color:0x041015,emissive:new THREE.Color('#2fb8d8'),emissiveIntensity:0.55,metalness:0.2,roughness:0.35,envMap:envTex,envMapIntensity:0.6});
const film=new THREE.MeshStandardMaterial({color:0x2c3a46,metalness:0.35,roughness:0.38,envMap:envTex,envMapIntensity:1.2,transparent:true,opacity:0.88,side:THREE.DoubleSide});
const glass=new THREE.MeshStandardMaterial({color:0xbfe6ff,metalness:0.1,roughness:0.06,envMap:envTex,envMapIntensity:1.4,transparent:true,opacity:0.3,depthWrite:false});
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z);
const tube=(pts,r,m,seg=64)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg,r,12,false),m);
const ptube=(pts,r,m)=>{const cp=new THREE.CurvePath();for(let i=1;i<pts.length;i++)cp.add(new THREE.LineCurve3(pts[i-1],pts[i]));return new THREE.Mesh(new THREE.TubeGeometry(cp,pts.length*14,r,10,false),m);};
const ball=(p,r,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);o.position.copy(p);return o;};
const serp=(x0,x1,n,amp)=>{const p=[];const w=(x1-x0)/n;for(let i=0;i<n;i++)for(let j=0;j<=12;j++){const a=Math.PI*j/12;p.push(V(x0+w*i+w/2-Math.cos(a)*w/2,(i%2?-1:1)*Math.sin(a)*amp));}return p;};
const MODELS={
 dna:g=>{for(let k=0;k<2;k++){const p=[];for(let i=0;i<=48;i++){const t=i/48,a=t*Math.PI*3+k*Math.PI;p.push(V(Math.cos(a)*0.34,t*1.6-0.8,Math.sin(a)*0.34));}g.add(tube(p,0.065,satin,120));}
   for(let i=0;i<10;i++){const t=(i+0.5)/10,a=t*Math.PI*3,y=t*1.6-0.8;g.add(tube([V(Math.cos(a)*0.34,y,Math.sin(a)*0.34),V(0,y,0),V(-Math.cos(a)*0.34,y,-Math.sin(a)*0.34)],0.03,glow,8));}},
 ecg:g=>{const p=[[-1,0],[-0.52,0],[-0.4,0.17],[-0.28,0],[-0.12,0],[0,0.72],[0.14,-0.56],[0.27,0.06],[0.42,0],[1,0]].map(q=>V(q[0],q[1]));
   g.add(ptube(p,0.055,glow));g.add(ball(p[0],0.09,satin));g.add(ball(p[p.length-1],0.09,satin));
   const plate=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.6,0.05),glass);plate.position.z=-0.12;g.add(plate);},
 robot:g=>{const base=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.36,0.2,40),satin);base.position.y=0.6;g.add(base);
   const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.22,20),satinDk);cap.position.y=0.8;g.add(cap);
   for(let k=0;k<3;k++){const a=k*Math.PI*2/3,d=V(Math.cos(a),0,Math.sin(a));
     const c=new THREE.QuadraticBezierCurve3(d.clone().multiplyScalar(0.22).setY(0.5),d.clone().multiplyScalar(0.55).setY(0),d.clone().multiplyScalar(0.1).setY(-0.55));
     g.add(new THREE.Mesh(new THREE.TubeGeometry(c,40,0.075,12,false),satin));
     for(let t=0.18;t<0.95;t+=0.13){const r=new THREE.Mesh(new THREE.TorusGeometry(0.088,0.026,8,24),k===0&&t>0.8?glow:satinDk);r.position.copy(c.getPoint(t));r.quaternion.setFromUnitVectors(V(0,0,1),c.getTangent(t));g.add(r);}}},
 fiber:g=>{for(let k=0;k<3;k++){const p=[];for(let i=0;i<=80;i++){const t=i/80,x=t*1.8-0.9,y=0.22*Math.sin(t*Math.PI*1.2-0.3),th=t*Math.PI*6+k*Math.PI*2/3;p.push(V(x,y+Math.cos(th)*0.1,Math.sin(th)*0.1));}g.add(tube(p,0.06,k===0?glow:satin,200));}},
 magnet:g=>{const arcM=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.14,20,48,Math.PI),satin);g.add(arcM);
   [-0.42,0.42].forEach((x,i)=>{const l=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.46,24),satin);l.position.set(x,-0.23,0);g.add(l);
     const tip=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.145,0.14,24),i?glow:satinDk);tip.position.set(x,-0.53,0);g.add(tip);});
   for(let i=0;i<3;i++){const p=[];for(let j=0;j<=24;j++){const a=Math.PI*j/24;p.push(V(-Math.cos(a)*(0.42),-0.7-Math.sin(a)*(0.12+i*0.1)));}g.add(tube(p,0.012,glow,32));}},
 flex:g=>{const zf=x=>0.3*Math.sin(x*2.4),dz=x=>0.72*Math.cos(x*2.4);
   const pg=new THREE.PlaneGeometry(1.7,0.62,60,1),pa=pg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,zf(pa.getX(i)));pg.computeVertexNormals();
   g.add(new THREE.Mesh(pg,film));
   [-0.2,-0.07,0.06,0.19].forEach(y=>{const p=[];for(let i=0;i<=40;i++){const x=-0.62+i/40*1.42;p.push(V(x,y,zf(x)+0.018));}g.add(tube(p,0.014,glow,80));});
   const cx=-0.3,chip=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.3,0.07),satinDk);chip.position.set(cx,0,zf(cx)+0.05);chip.rotation.y=-Math.atan(dz(cx));g.add(chip);
   [-0.2,-0.07,0.06,0.19].forEach(y=>{const x=0.8,pad=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.07,0.02),satin);pad.position.set(x,y,zf(x)+0.02);pad.rotation.y=-Math.atan(dz(x));g.add(pad);});},
 circuit:g=>{[-0.62,0.62].forEach(x=>{const b=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.32,0.12),satin);b.position.x=x;g.add(b);
     const d=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.16,0.04),glow);d.position.set(x,0,0.07);g.add(d);});
   g.add(tube(serp(-0.46,0.46,5,0.16),0.03,glow,220));},
 pulse:g=>{const pf=u=>Math.exp(-(((u-0.16)/0.07)**2))+0.42*Math.exp(-(((u-0.47)/0.075)**2))+0.18*Math.exp(-(((u-0.7)/0.14)**2));
   const p=[];for(let i=0;i<=160;i++){const x=i/160*2-1,u=((x+1)%1);p.push(V(x,pf(u)*0.95-0.32));}
   g.add(tube(p,0.045,glow,300));g.add(ball(p[0],0.08,satin));g.add(ball(p[p.length-1],0.08,satin));
   const plate=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.6,0.05),glass);plate.position.z=-0.12;g.add(plate);}
};
const orbits=[
 {R:1.8,tilt:[0.36,0,0.24],w:0.26,items:['robot','ecg','dna','circuit']},
 {R:2.2,tilt:[-0.22,0,-0.26],w:0.26,items:['magnet','flex','fiber','pulse']}];
const sats=[];
orbits.forEach((o,k)=>{const g=new THREE.Group();g.rotation.set(o.tilt[0],o.tilt[1],o.tilt[2]);scene.add(g);
  g.add(new THREE.LineLoop(arc(o.R,0,Math.PI*2,256),LM(0.14)));
  o.items.forEach((id,i)=>{const inner=new THREE.Group();MODELS[id](inner);
    const box=new THREE.Box3().setFromObject(inner),sz=box.getSize(new THREE.Vector3()),ct=box.getCenter(new THREE.Vector3());
    inner.position.sub(ct);const model=new THREE.Group();model.add(inner);model.scale.setScalar((['ecg','circuit','pulse'].includes(id)?0.22:0.25)/Math.max(sz.x,sz.y,sz.z));
    const spin=new THREE.Group();spin.add(model);
    const holder=new THREE.Group();holder.quaternion.copy(g.quaternion).invert();holder.add(spin);
    holder.userData={o,a0:i/o.items.length*Math.PI*2+k*Math.PI/4,spin,ph:i*1.3,flat:['ecg','circuit','pulse'].includes(id),tilt:id==='flex'};g.add(holder);sats.push(holder);});});
const dial=new THREE.Group();dial.rotation.set(0.36,0,0.24);scene.add(dial);
{const p=[];for(let i=0;i<120;i++){const a=i/120*Math.PI*2,L=i%10===0?0.1:0.04;p.push(new THREE.Vector3(Math.cos(a)*2.6,0,Math.sin(a)*2.6),new THREE.Vector3(Math.cos(a)*(2.6+L),0,Math.sin(a)*(2.6+L)));}
 dial.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(p),LM(0.15)));}
for(let k=0;k<3;k++){const a=k*Math.PI*2/3;dial.add(new THREE.Line(arc(2.82,a,a+0.75,48),LM(0.28)));}
const N=700,pos=new Float32Array(N*3);
for(let i=0;i<N;i++){const v=new THREE.Vector3().randomDirection?new THREE.Vector3().randomDirection():new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();v.multiplyScalar(1.9+Math.random()*1.9);pos.set([v.x,v.y,v.z],i*3);}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
const dustM=new THREE.PointsMaterial({color:0x9fdcff,size:0.018,transparent:true,opacity:0.55,depthWrite:false,toneMapped:false});
const dust=new THREE.Points(dg,dustM);scene.add(dust);


  // ---------- pointer ripple ----------
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),sph=new THREE.Sphere(new THREE.Vector3(),1.08),hit=new THREE.Vector3(),ptr=new THREE.Vector3(0,0,1);
  let hover=false;
  const onMove=e=>{const r=cv.getBoundingClientRect();if(!r.width)return;
    ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);
    if(ray.ray.intersectSphere(sph,hit)){hover=true;ptr.copy(G.worldToLocal(hit.clone())).normalize();}else hover=false;};
  const onLeave=()=>{hover=false;};
  if(o.interactive){addEventListener('pointermove',onMove,{passive:true});document.addEventListener('pointerleave',onLeave);}

  // ---------- size & placement ----------
  const size=()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
    R.setPixelRatio(Math.min(devicePixelRatio||1,o.maxPixelRatio));R.setSize(w,h,false);
    const L=o.layout(w,h);cam.aspect=w/h;cam.position.set(0,0,1/(2*L.size*Math.tan(16*Math.PI/180)));cam.lookAt(0,0,0);
    cam.setViewOffset(w,h,-L.x*w,L.y*h,w,h);cam.updateProjectionMatrix();};
  const ro=new ResizeObserver(size);ro.observe(container);size();

  // ---------- loop ----------
  let paused=reduce,visible=true,raf=0,last=performance.now(),t=0,ang=0;
  const wp=new THREE.Vector3();
  const frame=now=>{
    const dt=Math.min((now-last)/1000,0.05);last=now;
    if(!paused){t+=dt*o.speed;ang+=dt*o.orbitSpeed;}
    U.uTime.value=t;
    U.uPS.value+=((hover?1:0)-U.uPS.value)*Math.min(dt*5,1);
    if(hover)U.uPtr.value.lerp(ptr,Math.min(dt*10,1)).normalize();
    if(!paused)G.rotation.y+=dt*0.12;
    sats.forEach(hd=>{const u=hd.userData,a=u.a0+ang*u.o.w;hd.position.set(Math.cos(a)*u.o.R,0,Math.sin(a)*u.o.R);
      if(u.tilt){u.spin.rotation.y=0.75+0.35*Math.sin(ang*0.5+u.ph);u.spin.rotation.x=0.45;}
      else if(u.flat){u.spin.rotation.y=0.45*Math.sin(ang*0.5+u.ph);u.spin.rotation.x=0.12*Math.sin(ang*0.37+u.ph);}
      else{u.spin.rotation.y=ang*0.35+u.ph;u.spin.rotation.x=0.25;}
      hd.getWorldPosition(wp);const f=Math.max(0,Math.min(1,(wp.z+2.3)/4.6));hd.scale.setScalar(0.82+0.28*f);});
    if(!paused){dial.rotation.y-=dt*0.04*o.speed;dust.rotation.y+=dt*0.02*o.speed;}
    R.render(scene,cam);
    raf=visible?requestAnimationFrame(frame):0;};
  const start=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}};
  const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)start();});io.observe(container);
  start();

  return{
    pause(){paused=true;},
    play(){paused=false;},
    toggle(){paused=!paused;return paused;},
    get paused(){return paused;},
    destroy(){cancelAnimationFrame(raf);raf=0;io.disconnect();ro.disconnect();
      removeEventListener('pointermove',onMove);document.removeEventListener('pointerleave',onLeave);
      R.dispose();cv.remove();}
  };
}
window.LiquidMetalBG={mount};
})();
