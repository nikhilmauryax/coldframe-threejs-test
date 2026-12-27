// The shared kit: renderer, camera, props and sets. Everything in the film is drawn from here.
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as G from './rig.js';
const {V,clamp,ease,lerp,kf,wob,rnd,mat,mesh,SPH,CYL,rbox,character}=G;
export async function createKit(canvas,fontUrl){
const face=new FontFace('Ink',`url(${fontUrl})`,{weight:'300 800'});await face.load();document.fonts.add(face);await document.fonts.load('800 80px Ink');
const R=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
canvas.addEventListener('webglcontextlost',()=>console.error('GPU context lost: this render is not valid'));
R.setSize(1920,1080,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=.86;
const env=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture,cam=new T.PerspectiveCamera(32,16/9,.1,120);
const look=(p,l,f=32,roll=0)=>{cam.fov=f;cam.position.set(...p);cam.up.set(Math.sin(roll),Math.cos(roll),0);cam.lookAt(...l);cam.updateProjectionMatrix()};
const mix=(a,b,u)=>a.map((x,i)=>lerp(x,b[i],u));
function stage(bg,o){const s=new T.Scene();s.background=new T.Color(bg);s.environment=env;s.environmentIntensity=o.env;if(o.fog)s.fog=new T.Fog(bg,...o.fog);
  const k=new T.DirectionalLight(o.key,o.keyI);k.position.set(...o.from);k.castShadow=true;k.shadow.mapSize.set(2048,2048);const q=o.size||9;Object.assign(k.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:.5,far:50});k.shadow.bias=-.0006;k.shadow.normalBias=.03;k.shadow.radius=5;s.add(k,k.target);
  const r=new T.DirectionalLight(o.rim,o.rimI);r.position.set(-6,6,-7);s.add(r);s.key=k;return s}
function tex(w,h,draw){const a=document.createElement('canvas');a.width=w;a.height=h;const c=a.getContext('2d');draw(c,w,h);const x=new T.CanvasTexture(a);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;return x}
const checker=(a,b,n)=>{const x=tex(256,256,c=>{c.fillStyle=a;c.fillRect(0,0,256,256);c.fillStyle=b;c.fillRect(0,0,128,128);c.fillRect(128,128,128,128)});x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(n,n);return x};
const KID={kind:'kid',skin:'#27262a',brow:'#100d10',rim:'#3fc4d6',coat:'#0d7f78',coatRim:'#1fa9ab',pants:'#26304a'},DAD={kind:'dad',skin:'#2b292b',brow:'#8f8c94',browR:.06,rim:'#c98a4a',coat:'#d99a2b',pants:'#2b4a7d',wide:1.22,shoe:'#7a4a2c',arm:2.5},BRU={kind:'bruno',skin:'#c98d63',brow:'#2a1712',browR:.06,rim:'#7a5a70',coat:'#7c2338',pants:'#2a2530',wide:1.5,shoe:'#1c1a20',arm:2.2};
let numFace;
function numbers(scene,colour,glow){const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,toneMapped:false}));s.renderOrder=9;scene.add(s);const cache={};
  s.show=(n,x,y,z,k=1)=>{cache[n]??=tex(640,384,c=>{c.font='800 300px Ink';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.shadowColor=glow;c.shadowBlur=46;c.lineWidth=34;c.strokeStyle='#1c0d18';c.strokeText(n,320,205);c.shadowBlur=0;c.fillStyle=colour;c.fillText(n,320,205)});if(s.material.map!==cache[n]){s.material.map=cache[n];s.material.needsUpdate=true}s.position.set(x,y,z);s.scale.set(2.5*k,1.5*k,1);s.visible=true};return s}
const stone=mat('#8e93a8',.85),carpet=mat('#8a2036',.95),brass=mat('#d9a441',.32,{metalness:.8}),wood=mat('#5f3322',.55);
// ---------- props
function safe(){const g=new T.Group(),st=mat('#5d6b7c',.42,{metalness:.55}),dk=mat('#36404f',.5,{metalness:.5}),br=mat('#d9a441',.3,{metalness:.85});
  mesh(rbox(3.5,2.7,3.0,.16),st,[0,1.35,0],[1,1,1],[0,0,0],g);mesh(rbox(2.95,2.15,.16,.07),dk,[0,1.35,1.5],[1,1,1],[0,0,0],g);mesh(rbox(2.7,1.9,.14,.07),st,[0,1.35,1.58],[1,1,1],[0,0,0],g);
  for(const y of [.7,2])mesh(CYL,br,[-1.5,y,1.58],[.09,.42,.09],[0,0,0],g);
  mesh(CYL,br,[.55,1.55,1.7],[.4,.12,.4],[Math.PI/2,0,0],g);mesh(CYL,dk,[.55,1.55,1.78],[.3,.08,.3],[Math.PI/2,0,0],g);mesh(rbox(.05,.2,.05,.02),br,[.55,1.72,1.83],[1,1,1],[0,0,0],g);
  const w=new T.Group();w.position.set(-.5,1.35,1.78);g.add(w);mesh(new T.TorusGeometry(.36,.05,12,40),br,[0,0,0],[1,1,1],[0,0,0],w);for(let i=0;i<3;i++)mesh(CYL,br,[0,0,0],[.04,.72,.04],[0,0,i*Math.PI/3],w);mesh(SPH,br,[0,0,.02],[.1,.1,.08],[0,0,0],w);
  for(const x of [-1.5,1.5])for(const y of [.24,2.46])mesh(SPH,br,[x,y,1.5],[.07,.07,.05],[0,0,0],g);return g}
function car(){const g=new T.Group(),b=mat('#e2553f',.35),w=mat('#bfe3ea',.15),k=mat('#23202a',.8),c=mat('#f4e8d0',.5);mesh(rbox(2.9,.7,1.4,.3),b,[0,.62,0],[1,1,1],[0,0,0],g);mesh(rbox(1.7,.72,1.24,.32),b,[-.1,1.15,0],[1,1,1],[0,0,0],g);mesh(rbox(1.45,.44,1.28,.16),w,[-.1,1.18,0],[1,1,1],[0,0,0],g);mesh(rbox(.1,.5,1.3,.04),b,[-.1,1.18,0],[1,1,1],[0,0,0],g);
  for(const x of [-.88,.9])for(const z of [-.62,.62]){mesh(CYL,k,[x,.33,z],[.33,.26,.33],[Math.PI/2,0,0],g);mesh(CYL,c,[x,.33,z*1.12],[.16,.2,.16],[Math.PI/2,0,0],g)}for(const z of [-.42,.42])mesh(SPH,mat('#fff2b8',.3,{emissive:'#ffdf80',emissiveIntensity:.6}),[1.42,.68,z],[.09,.14,.14],[0,0,0],g);return g}
function jar(){const g=new T.Group();mesh(new T.LatheGeometry([[0,0],[.42,0],[.475,.05],[.485,.76],[.445,.94],[.38,1.02],[.38,1.07],[0,1.07]].map(a=>new T.Vector2(...a)),56),mat('#b3122f',.22,{emissive:'#7a0618',emissiveIntensity:.35}),[0,0,0],[1,1,1],[0,0,0],g);
  for(let i=0;i<16;i++)mesh(SPH,mat('#e2455a',.3),[Math.sin(i*2.4)*.47,.1+.66*rnd(i),Math.cos(i*2.4)*.47],[.035,.045,.02],[0,i*2.4,0],g);
  const gl=mesh(new T.LatheGeometry([[.0,-.03],[.46,-.03],[.505,.03],[.515,.76],[.47,.95],[.4,1.04],[.4,1.1]].map(a=>new T.Vector2(...a)),56),new T.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.2,roughness:.05,clearcoat:1}),[0,0,0],[1,1,1],[0,0,0],g);gl.castShadow=false;
  const lid=new T.Group();lid.position.y=1.08;g.add(lid);mesh(CYL,mat('#f0b63a',.32,{metalness:.55}),[0,.09,0],[.45,.18,.45],[0,0,0],lid);mesh(CYL,mat('#f6c658',.3,{metalness:.5}),[0,.185,0],[.38,.03,.38],[0,0,0],lid);for(let i=0;i<36;i++){const a=i/36*6.283;mesh(rbox(.025,.15,.02,.008),mat('#c98d1f',.4,{metalness:.5}),[Math.sin(a)*.452,.09,Math.cos(a)*.452],[1,1,1],[0,a,0],lid)}
  const lb=tex(640,320,(c,w,h)=>{c.fillStyle='#fff4dc';c.fillRect(0,0,w,h);c.strokeStyle='#b3122f';c.lineWidth=12;c.strokeRect(20,20,w-40,h-40);c.fillStyle='#7c1226';c.font='800 170px Ink';c.textAlign='center';c.textBaseline='middle';c.fillText('JAM',w/2,h/2+12)});
  mesh(new T.CylinderGeometry(.522,.522,.5,48,1,true,-.8,1.6),new T.MeshStandardMaterial({map:lb,roughness:.8}),[0,.42,0],[1,1,1],[0,0,0],g);g.lid=lid;return g}
function sofa(){const g=new T.Group(),a=mat('#3f8f86',.9),b=mat('#54aaa0',.9);mesh(rbox(3.6,.55,1.5,.18),a,[0,.4,0],[1,1,1],[0,0,0],g);mesh(rbox(3.6,1.35,.5,.22),a,[0,.95,-.55],[1,1,1],[0,0,0],g);for(const s of [-1,1]){mesh(rbox(.5,1,1.5,.22),a,[s*1.65,.65,0],[1,1,1],[0,0,0],g);mesh(rbox(1.38,.34,1.1,.14),b,[s*.71,.8,.12],[1,1,1],[0,0,0],g);for(const z of [-.5,.5])mesh(CYL,mat('#7a4a2c',.6),[s*1.5,.05,z],[.08,.2,.08],[0,0,0],g)}return g}
function fridge(){const g=new T.Group(),a=mat('#f3ead6',.35),m=mat('#b9bec6',.3,{metalness:.8});mesh(rbox(1.5,2.7,1.35,.16),a,[0,1.35,0],[1,1,1],[0,0,0],g);mesh(rbox(1.42,1.7,.12,.06),a,[0,.95,.69],[1,1,1],[0,0,0],g);mesh(rbox(1.42,.72,.12,.06),a,[0,2.22,.69],[1,1,1],[0,0,0],g);mesh(rbox(.08,.7,.1,.04),m,[-.55,1.25,.8],[1,1,1],[0,0,0],g);mesh(rbox(.08,.36,.1,.04),m,[-.55,2.2,.8],[1,1,1],[0,0,0],g);
  for(const [x,y,c] of [[.2,1.4,'#e2553f'],[.42,1.2,'#f0b63a'],[.1,2.3,'#0d7f78']])mesh(rbox(.17,.17,.04,.02),mat(c,.5),[x,y,.77],[1,1,1],[0,0,.2],g);return g}
function stick(){const g=new T.Group(),w=mat('#8a5226',.4),b=mat('#d9a441',.3,{metalness:.8});mesh(CYL,w,[0,.98,0],[.06,1.75,.06],[0,0,0],g);mesh(new T.TorusGeometry(.2,.062,14,30,Math.PI),w,[-.2,1.85,0],[1,1,1],[0,0,0],g);mesh(SPH,w,[-.4,1.84,0],[.064,.064,.064],[0,0,0],g);mesh(CYL,b,[0,.07,0],[.072,.14,.072],[0,0,0],g);mesh(CYL,b,[0,1.7,0],[.07,.07,.07],[0,0,0],g);return g}

const lerp3=mix;
const local=(g,x,y,z)=>g.worldToLocal(V(x,y,z)).toArray();
function walk(i,s,f){const b=Math.floor((s-f)/2)*2+f,m=ease(((s-b)/2-.5)*2);return [b+2*m,Math.sin(m*Math.PI)]}
// ---------- sets: call once per part, each returns its own scene
function hotelStairs(){const RISE=.36,RUN=.95,S1=stage('#10182b',{env:.34,key:'#ffdcae',keyI:2.7,from:[5,11,9],rim:'#4fd0ee',rimI:3.2,fog:[16,34]});
for(let k=-7;k<=9;k++){mesh(rbox(10,1.2,RUN+.05,.04),stone,[0,k*RISE-.6,-k*RUN],[1,1,1],[0,0,0],S1);mesh(rbox(10,.035,.05,.015),brass,[0,k*RISE-.045,-k*RUN+RUN/2+.03],[1,1,1],[0,0,0],S1);
  for(const s of [-1,1]){mesh(CYL,brass,[s*4.4,k*RISE+.55,-k*RUN],[.05,1.1,.05],[0,0,0],S1);mesh(SPH,brass,[s*4.4,k*RISE+.45,-k*RUN],[.1,.13,.1],[0,0,0],S1)}}
for(const s of [-1,1]){const L=17*Math.hypot(RISE,RUN);mesh(CYL,brass,[s*4.4,RISE+1.12,-RUN],[.1,L,.1],[Math.PI/2+Math.atan(RISE/RUN),0,0],S1);
  for(const z of [-1.6,-8]){mesh(CYL,stone,[s*6,3,z],[.75,16,.75],[0,0,0],S1);mesh(rbox(2,.5,2,.1),stone,[s*6,-z*.38+.1,z],[1,1,1],[0,0,0],S1)}}
mesh(rbox(26,22,.5,.1),mat('#27375a',.95),[0,6,-10],[1,1,1],[0,0,0],S1);
{const glow=new T.MeshBasicMaterial({color:'#6fa6d6',fog:false}),sh=new T.Shape();sh.moveTo(-1.5,0);sh.lineTo(-1.5,4);sh.absarc(0,4,1.5,Math.PI,0,true);sh.lineTo(1.5,0);for(const x of [-7.6,0,7.6]){const w=new T.Mesh(new T.ShapeGeometry(sh,24),glow);w.position.set(x,4.4,-9.7);S1.add(w);for(const q of [-.5,.5])mesh(rbox(.1,5.5,.1,.03),mat('#141d33'),[x+q,7.1,-9.65],[1,1,1],[0,0,0],S1);for(const y of [6,7.6])mesh(rbox(3,.1,.1,.03),mat('#141d33'),[x,y,-9.65],[1,1,1],[0,0,0],S1)}}

return {s:S1,RISE,RUN}}
function lobby(){const S3=stage('#1a1420',{env:.3,key:'#ffc98a',keyI:3.1,from:[4,12,7],rim:'#ff9a5a',rimI:2.2,fog:[22,46],size:10});mesh(rbox(26,.4,26,.05),new T.MeshStandardMaterial({map:checker('#e9dcc4','#3a2a35',9),roughness:.35}),[0,-.2,0],[1,1,1],[0,0,0],S3);
const lob=new T.Group();S3.add(lob);const wall=mat('#6b3a3f',.95);mesh(rbox(26,12,.5,.1),wall,[0,5.6,-7],[1,1,1],[0,0,0],lob);mesh(rbox(26,2.2,.3,.05),wood,[0,1.1,-6.7],[1,1,1],[0,0,0],lob);mesh(rbox(6,1.7,1.4,.1),wood,[-4.6,.85,-4.6],[1,1,1],[0,0,0],lob);mesh(rbox(6.4,.16,1.7,.06),brass,[-4.6,1.78,-4.6],[1,1,1],[0,0,0],lob);
mesh(rbox(4,2.4,.2,.05),wood,[-4.6,4,-6.6],[1,1,1],[0,0,0],lob);for(let i=0;i<18;i++){mesh(rbox(.5,.62,.1,.03),mat('#2b1614',.9),[-6.25+(i%6)*.66,3.2+Math.floor(i/6)*.76,-6.48],[1,1,1],[0,0,0],lob);if(rnd(i)>.35)mesh(SPH,brass,[-6.25+(i%6)*.66,3.15+Math.floor(i/6)*.76,-6.4],[.07,.12,.03],[0,0,0],lob)}
for(const x of [-9,2.2,7]){mesh(CYL,mat('#c9b6a2',.6),[x,5,-5.4],[.6,12,.6],[0,0,0],lob);mesh(rbox(1.6,.5,1.6,.1),brass,[x,.25,-5.4],[1,1,1],[0,0,0],lob)}
{const l=new T.PointLight('#ffb45a',26,14);l.position.set(4.6,4.4,-4.4);lob.add(l);mesh(CYL,brass,[4.6,1.7,-5],[.07,3.4,.07],[0,0,0],lob);mesh(new T.CylinderGeometry(.4,.75,.8,32),new T.MeshBasicMaterial({color:'#ffd58a'}),[4.6,3.7,-5],[1,1,1],[0,0,0],lob).castShadow=false}
const shaft=new T.Group();S3.add(shaft);for(const y of [5,10,15])for(let q=0;q<4;q++){const a=new T.Group();a.rotation.y=q*Math.PI/2;a.position.y=y;shaft.add(a);mesh(rbox(16,.6,3.6,.08),mat('#b9a995',.85),[0,0,-5.6],[1,1,1],[0,0,0],a);mesh(rbox(16,.08,3.2,.03),carpet,[0,.33,-5.7],[1,1,1],[0,0,0],a);mesh(rbox(7.6,.16,.16,.06),brass,[0,1.4,-3.8],[1,1,1],[0,0,0],a);for(let i=-5;i<=5;i++)mesh(CYL,brass,[i*.7,.85,-3.8],[.04,1.1,.04],[0,0,0],a)}

return {s:S3,lob,shaft}}
function kitchen(){const S4=stage('#f7dfb4',{env:.42,key:'#ffe2a8',keyI:2.5,from:[-6,8,6],rim:'#fff1cf',rimI:1.4});mesh(rbox(24,.4,16,.05),new T.MeshStandardMaterial({map:checker('#f6e6c8','#e8b98a',7),roughness:.6}),[0,-.2,0],[1,1,1],[0,0,0],S4);mesh(rbox(24,12,.4,.05),mat('#f4d49c',.95),[0,5.8,-5],[1,1,1],[0,0,0],S4);
{const teal=mat('#2b9389',.6),top=mat('#fbf1dc',.4);mesh(rbox(12,1.7,1.6,.08),teal,[-1,.85,-4],[1,1,1],[0,0,0],S4);mesh(rbox(12.2,.18,1.8,.06),top,[-1,1.78,-3.95],[1,1,1],[0,0,0],S4);for(let i=0;i<6;i++){mesh(rbox(1.8,1.3,.08,.05),mat('#37a79c',.6),[-6+i*2,.85,-3.17],[1,1,1],[0,0,0],S4);mesh(SPH,brass,[-5.3+i*2,1.2,-3.1],[.07,.07,.07],[0,0,0],S4)}
  const f=fridge();f.scale.setScalar(1.5);f.position.set(6.6,0,-3.9);S4.add(f);S4.fridge=f;
  const sky=new T.MeshBasicMaterial({color:'#aee6f5'});const w=new T.Mesh(new T.PlaneGeometry(4.2,3),sky);w.position.set(-2.4,4.3,-4.78);S4.add(w);mesh(SPH,new T.MeshBasicMaterial({color:'#fff6c9'}),[-3.4,5,-4.77],[.5,.5,.01],[0,0,0],S4);for(const [x,r] of [[-1.9,.5],[-1.4,.36],[-2.4,.34]])mesh(SPH,new T.MeshBasicMaterial({color:'#fff'}),[x,4.1,-4.76],[r,r*.6,.01],[0,0,0],S4);
  const fr=mat('#fffaf0',.5);for(const [x,y,a,b] of [[-2.4,5.85,4.6,.2],[-2.4,2.75,4.8,.26],[-4.55,4.3,.2,3.2],[-.25,4.3,.2,3.2],[-2.4,4.3,.12,3],[-2.4,4.3,4.2,.12]])mesh(rbox(a,b,.26,.05),fr,[x,y,-4.7],[1,1,1],[0,0,0],S4);
  for(const s of [-1,1]){const c=mat('#e2553f',.9);for(let i=0;i<4;i++)mesh(new T.CapsuleGeometry(.17,3,8,16),c,[-2.4+s*(1.75+i*.25),4.35,-4.45+.06*(i%2)],[1,1,1],[0,0,s*.04],S4)}
  mesh(CYL,mat('#e2553f',.6),[1.2,2.05,-4],[.26,.4,.26],[0,0,0],S4);for(let i=0;i<9;i++)mesh(SPH,mat(i%2?'#4f9f4a':'#3b8a45',.8),[1.2+Math.sin(i*2.4)*.3,2.5+.35*rnd(i),-4+Math.cos(i*2.4)*.25],[.16,.3,.12],[Math.cos(i)*.4,0,-Math.sin(i*2.4)*.7],S4);
  mesh(rbox(6.4,.2,3,.09),mat('#b8733c',.6),[.4,.9,1.2],[1,1,1],[0,0,0],S4);for(const x of [-2.5,3.3])for(const z of [.1,2.3])mesh(CYL,mat('#9a5c2e',.6),[x,.4,z],[.12,.9,.12],[0,0,0],S4);
  mesh(CYL,mat('#f7f2e8',.3),[2.0,1.04,1.05],[.62,.06,.62],[0,0,0],S4);mesh(CYL,mat('#e6efe9',.3),[2.0,1.08,1.05],[.45,.04,.45],[0,0,0],S4);mesh(rbox(.72,.15,.66,.07),mat('#c98b45',.9),[2.0,1.17,1.05],[1,1,1],[0,.4,0],S4);mesh(rbox(.6,.04,.54,.02),mat('#f0c98a',.9),[2.0,1.25,1.05],[1,1,1],[0,.4,0],S4)}

return {s:S4}}
function street(){const S5=stage('#9fdcf0',{env:.42,key:'#fff0cc',keyI:2.4,from:[-5,10,8],rim:'#ffffff',rimI:1.2,size:11});mesh(rbox(80,.4,14,.05),mat('#c9c3b8',.95),[0,-.2,0],[1,1,1],[0,0,0],S5);mesh(rbox(80,.3,20,.05),mat('#6d7385',.95),[0,-.3,14],[1,1,1],[0,0,0],S5);
for(let i=0;i<9;i++){const x=-18+i*5.2,h=8+3*rnd(i);mesh(rbox(5,h,3,.1),mat(['#f0b98a','#f6dcb0','#e58f76','#a9cfc4'][i%4],.9),[x,h/2,-7],[1,1,1],[0,0,0],S5);for(let a=0;a<3;a++)for(let b=0;b<3;b++){mesh(rbox(.95,1.25,.16,.05),mat('#fffaf0',.6),[x-1.5+a*1.5,1.7+b*2.2,-5.5],[1,1,1],[0,0,0],S5);mesh(rbox(.75,1.05,.2,.05),mat('#4b7f9c',.25),[x-1.5+a*1.5,1.7+b*2.2,-5.47],[1,1,1],[0,0,0],S5)}}
{const g=new T.Group();g.position.set(4.6,0,-2.7);S5.add(g);const b=mat('#f3ead6',.4),k=mat('#23202a',.8);mesh(rbox(5.4,3.3,2.4,.3),b,[0,2.15,0],[1,1,1],[0,0,0],g);mesh(rbox(1.9,2,2.3,.4),b,[3.2,1.5,0],[1,1,1],[0,0,0],g);mesh(rbox(1,.85,2.34,.2),mat('#7fc0d4',.15),[3.5,1.95,0],[1,1,1],[0,0,0],g);mesh(rbox(5.45,.34,2.44,.1),mat('#e2553f',.5),[0,1.35,0],[1,1,1],[0,0,0],g);for(const x of [-1.6,2.9])for(const z of [-1.12,1.12])mesh(CYL,k,[x,.5,z],[.5,.34,.5],[Math.PI/2,0,0],g)}

return {s:S5}}
function aptStairs(){const S6=stage('#f3c98c',{env:.42,key:'#fff0cc',keyI:2.3,from:[-3,14,12],rim:'#fff6df',rimI:1.4,size:12}),rise=.46,rn=1.0;const plaster=mat('#f1c98f',.95),low=mat('#d97f55',.9),stp=mat('#efe0c6',.8);mesh(rbox(60,40,.4,.05),plaster,[8,8,-2.6],[1,1,1],[0,0,0],S6);
for(let i=-9;i<22;i++){mesh(rbox(rn+.03,5,4.2,.05),stp,[i*rn,i*rise-2.5,-.3],[1,1,1],[0,0,0],S6);mesh(rbox(rn+.06,.1,4.3,.04),mat('#a9603c',.6),[i*rn,i*rise-.045,-.28],[1,1,1],[0,0,0],S6);mesh(rbox(rn,1.9,.16,.02),low,[i*rn,i*rise+.9,-2.36],[1,1,1],[0,0,0],S6);mesh(rbox(rn+.12,.12,.24,.05),stp,[i*rn,i*rise+1.88+rise*.0,-2.34],[1,1,1],[0,0,0],S6)}
[[-1.6,1],[1.9,2],[5.3,3],[7.3,4]].forEach(([x,n])=>{const y=x*rise+5.0,tx=tex(256,256,c=>{c.fillStyle='#fff6df';c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#0d7f78';c.beginPath();c.arc(128,128,106,0,7);c.fill();c.fillStyle='#fff6df';c.font='800 160px Ink';c.textAlign='center';c.textBaseline='middle';c.fillText(n,128,138)});const p=new T.Mesh(new T.CircleGeometry(.78,48),new T.MeshStandardMaterial({map:tx,roughness:.7}));p.position.set(x-1.6,y+.9,-2.36);S6.add(p)});

return {s:S6,rise,rn}}
return {...G,canvas,T,R,cam,look,mix,lerp3,stage,tex,checker,KID,DAD,BRU,numbers,safe,car,jar,sofa,fridge,stick,stone,carpet,brass,wood,local,walk,hotelStairs,lobby,kitchen,street,aptStairs}}
