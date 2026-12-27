// Reusable clay characters. Local space: feet at y=0, facing +z. Every pose is set from scratch each frame.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export const lerp=(a,b,u)=>a+(b-a)*u;
export const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return lerp(k[i-1][1],k[i][1],ease((t-k[i-1][0])/(k[i][0]-k[i-1][0])));return k[k.length-1][1]};
export const wob=(t,s=0)=>(Math.sin(t*13.1+s)+Math.sin(t*21.7+s*2.3)*.6+Math.sin(t*34.3+s*.7)*.4)/2;
export const rnd=i=>{let x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
export function mat(color,rough=.72,o={}){
  const {rim,...rest}=o,m=new T.MeshStandardMaterial({color,roughness:rough,metalness:0,...rest});
  if(rim){const c=new T.Color(rim);
    m.onBeforeCompile=s=>{s.uniforms.rimC={value:c};
      s.fragmentShader='uniform vec3 rimC;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.2);totalEmissiveRadiance+=rimC*fr*.8*(.25+.75*smoothstep(-.3,.8,-normal.x+normal.y*.35));}`)};
    m.customProgramCacheKey=()=>'rim'}
  return m}
export function mesh(geo,m,p=[0,0,0],s=[1,1,1],r=[0,0,0],parent){const a=new T.Mesh(geo,m);a.position.set(...p);a.scale.set(...s);a.rotation.set(...r);a.castShadow=a.receiveShadow=true;parent?.add(a);return a}
export const SPH=new T.SphereGeometry(1,40,28),CYL=new T.CylinderGeometry(1,1,1,28);
const boxes={};
export const rbox=(w,h,d,r=.1)=>boxes[[w,h,d,r]]??=new RoundedBoxGeometry(w,h,d,Math.max(w,h,d)>.6&&r>.09?5:2,Math.min(r,w/2.01,h/2.01,d/2.01)); // shared, so the GPU holds one copy
const UP=V(0,1,0);
// eyelids: caps of the eye's own ellipsoid, one geometry per closing step
const LIDS=[...Array(41)].map((_,i)=>new T.SphereGeometry(1,36,20,0,6.2832,0,Math.max(.05,Math.acos(1-2*i/40))));
function bone(m,a,b){const d=b.clone().sub(a),l=Math.max(d.length(),1e-4);m.position.copy(a).addScaledVector(d,.5);m.scale.y=l;m.quaternion.setFromUnitVectors(UP,d.divideScalar(l))}
class Limb{
  constructor(g,m,r,len,end){this.len=len;this.a=mesh(CYL,m,[0,0,0],[r,1,r],[0,0,0],g);this.b=mesh(CYL,m,[0,0,0],[r*.94,1,r*.94],[0,0,0],g);
    this.j0=mesh(SPH,m,[0,0,0],[r*1.04,r*1.04,r*1.04],[0,0,0],g);this.j=mesh(SPH,m,[0,0,0],[r,r,r],[0,0,0],g);this.end=end;g.add(end)}
  set(a,b,bend){const d=b.clone().sub(a),l=d.length(),L=Math.max(Math.min(this.len,l*1.16+.12),l*1.012),n=d.clone().normalize();
    const q=bend.clone().addScaledVector(n,-bend.dot(n)).normalize(),e=a.clone().addScaledVector(d,.5).addScaledVector(q,Math.sqrt(Math.max(0,L*L-l*l))/2);
    bone(this.a,a,e);bone(this.b,e,b);this.j0.position.copy(a);this.j.position.copy(e);this.end.position.copy(b)}}
export function character(o){
  const g=new T.Group(),U=new T.Group(),H=new T.Group();g.add(U);U.add(H);
  const w=o.wide||1,skin=mat(o.skin,.78,{rim:o.rim}),coat=mat(o.coat,.82,{rim:o.coatRim}),cream=mat('#f1e6d3',.6),black=mat('#0b0a0c',.28),pants=mat(o.pants,.85),shoe=mat(o.shoe||'#efe2cb',.7);
  // torso
  const pr=[[0,-.12],[.42,-.12],[.55,-.02],[.6,.2],[.62,.5],[.6,.78],[.5,.98],[.36,1.1],[.3,1.14],[0,1.14]].map(([x,y])=>new T.Vector2(x*w,y));
  const curve=new T.SplineCurve(pr.slice(1,-1)).getPoints(30),prof=[new T.Vector2(0,-.12),...curve,new T.Vector2(0,1.14)];
  const tz=.84,lathe=(k,from,to,m,a=0,b=6.2832)=>mesh(new T.LatheGeometry(prof.filter(v=>v.y>=from&&v.y<=to&&v.x>.01).map(v=>new T.Vector2(v.x*k+.004,v.y)),48,a,b),m,[0,0,0],[1,1,tz],[0,0,0],U);
  mesh(new T.LatheGeometry(prof,56),coat,[0,0,0],[1,1,tz],[0,0,0],U);
  mesh(new T.LatheGeometry([[.3,1.02],[.38,1.04],[.39,1.24],[.36,1.27],[.33,1.24],[.32,1.02]].map(a=>new T.Vector2(a[0]*(w>1?1.08:1),a[1])),48),coat,[0,0,0],[1,1,.95],[0,0,0],U);
  mesh(CYL,skin,[0,1.22,0],[.22,.34,.22],[0,0,0],U);
  const onBody=(ph,y,k)=>{let v=curve.reduce((a,b)=>Math.abs(b.y-y)<Math.abs(a.y-y)?b:a);return [Math.sin(ph)*v.x*k,y,Math.cos(ph)*v.x*k*tz]};
  if(o.kind==='kid'){cream.side=coat.side=T.DoubleSide;lathe(1.022,-.02,1.02,cream,-.25,.5);
    for(const s of [-1,1]){lathe(1.05,-.02,1.02,coat,s<0?-.4:.25,.15);for(let i=0;i<9;i++)mesh(SPH,cream,onBody(s*.325,.03+i*.115,1.062),[.011,.032,.011],[0,0,0],U)}}
  if(o.kind==='dad'){pants.side=T.DoubleSide;lathe(1.05,-.12,.5,pants);mesh(rbox(.72*w,.52,.12,.08),pants,[0,.66,.56*w],[1,1,1],[-.1,0,0],U);
    for(const s of [-1,1]){mesh(SPH,mat('#e8b64a',.35,{metalness:.7}),[s*.27*w,.86,.62*w],[.06,.06,.035],[0,0,0],U);
      const c=new T.CatmullRomCurve3([V(s*.27*w,.84,.57*w),V(s*.32*w,1.04,.4*w),V(s*.33*w,1.12,0),V(s*.3*w,.95,-.42*w),V(s*.2*w,.4,-.54*w)]);mesh(new T.TubeGeometry(c,24,.065,10),pants,[0,0,0],[1,1,1],[0,0,0],U)}}
  if(o.kind==='bruno'){lathe(1.02,-.02,1.0,mat('#e9dcc8',.8,{side:T.DoubleSide}),-.22,.44);mesh(rbox(.16,.62,.05,.03),mat('#222',.6),[0,.55,.55*w],[1,1,1],[0,0,0],U)}
  // head
  H.position.set(0,2,0);const sq=new T.Group();H.add(sq);const box=o.kind==='bruno';
  if(box)mesh(rbox(1.9,1.8,1.7,.55),skin,[0,0,0],[1,1,1],[0,0,0],sq);else mesh(new T.SphereGeometry(1,64,48),skin,[0,0,0],[1.01,.94,.97],[0,0,0],sq);
  for(const s of [-1,1])mesh(SPH,skin,[s*.99,-.24,-.03],[.15,.21,.17],[0,0,0],sq);
  const place=(yaw,pitch,k=1)=>{const a=new T.Group();sq.add(a);if(box)a.position.set(Math.sin(yaw)*1.05,Math.sin(pitch),.86*k);else{const d=V(Math.sin(yaw)*Math.cos(pitch)*1.01,Math.sin(pitch)*.94,Math.cos(yaw)*Math.cos(pitch)*.97);a.position.copy(d).multiplyScalar(k);a.lookAt(d.multiplyScalar(4))}return a};
  const ew=box?.22:.285,eh=box?.27:.405,eyes=[-1,1].map(s=>{const a=place(s*.42,.07,.975),e=new T.Group();a.add(e);mesh(SPH,cream,[0,0,0],[ew,eh,.12],[0,0,0],e).castShadow=false;
    const p=new T.Group();e.add(p);mesh(SPH,black,[0,0,0],[.112,box?.14:.19,.02],[0,0,0],p).castShadow=false;mesh(SPH,new T.MeshBasicMaterial({color:'#fff'}),[-.03,.07,.017],[.033,.045,.008],[0,0,0],p).castShadow=false;
    const lg=new T.Group();a.add(lg);lg.scale.set(ew*1.07,eh*1.05,.172);const lid=mesh(LIDS[0],skin,[0,0,0],[1,1,1],[0,0,0],lg);lid.castShadow=false;return {a,e,p,lid,s}});
  const browM=mat(o.brow,.8),brows=[-1,1].map(s=>{const a=place(s*.42,.62,1.0),b=mesh(new T.CapsuleGeometry(o.browR||.05,.3,8,16),browM,[0,0,.02],[1,1,1],[0,0,Math.PI/2],a);return {a,b,s,y:a.position.y}});
  if(o.kind==='kid')for(const [p,s,z] of [[[.08,1.05,.08],[.62,.2,.25],.39],[[.52,.98,.02],[.32,.135,.17],.2],[[.68,.83,-.02],[.24,.115,.15],-.22]])mesh(SPH,skin,p,s,[0,-.1,z],sq);
  if(o.kind==='dad'){const h=mat('#a9a6ad',.9);for(const s of [-1,1]){for(const [p,r] of [[[.93,.1,-.2],.2],[[.86,.3,-.36],.2],[[.8,-.02,-.55],.24],[[.62,.18,-.74],.24]])mesh(SPH,h,[p[0]*s,p[1],p[2]],[r,r,r],[0,0,0],sq);
      const m=place(s*.17,-.3,1.03);mesh(SPH,h,[0,0,0],[.25,.105,.1],[0,0,-s*.28],m)}}
  if(box){const h=mat('#2a1712',.9);mesh(rbox(1.94,.42,1.78,.2),h,[0,.9,-.02],[1,1,1],[0,0,0],sq)}
  // mouths
  const M=place(0,o.kind==='dad'?-.62:-.5,1.0),mouth={},red=mat('#7c2430',.6),tube=(r,arc,rot)=>{const a=new T.Group();mesh(new T.TorusGeometry(r,.026,12,32,arc),cream,[0,0,.01],[1,1,1],[0,0,rot],a);for(const q of [rot,rot+arc])mesh(SPH,cream,[Math.cos(q)*r,Math.sin(q)*r,.01],[.026,.026,.026],[0,0,0],a);return a};
  const add=(k,a)=>{mouth[k]=a;M.add(a)};
  add('smile',tube(.15,2.2,Math.PI+.47));mouth.smile.position.y=.09;add('frown',tube(.15,2.0,.57));mouth.frown.position.y=-.1;
  {const a=new T.Group();mesh(new T.CapsuleGeometry(.024,.18,6,12),cream,[0,0,.01],[1,1,1],[0,0,Math.PI/2],a);add('flat',a)}
  {const a=new T.Group();mesh(SPH,red,[0,0,0],[.1,.13,.05],[0,0,0],a);mesh(new T.TorusGeometry(1,.2,10,30),cream,[0,0,.01],[.1,.13,.09],[0,0,0],a);add('o',a)}
  {const a=new T.Group();mesh(SPH,red,[0,0,0],[.07,.08,.05],[0,0,0],a);mesh(new T.TorusGeometry(1,.42,10,30),cream,[0,0,.03],[.085,.095,.11],[0,0,0],a);add('whistle',a)}
  {const a=new T.Group();mesh(rbox(.46,.19,.07,.07),cream,[0,0,.01],[1,1,1],[0,0,0],a);for(let i=-1;i<2;i++)mesh(rbox(.014,.17,.02,.005),black,[i*.11,0,.046],[1,1,1],[0,0,0],a);mesh(rbox(.42,.013,.02,.005),black,[0,0,.046],[1,1,1],[0,0,0],a);add('grit',a)}
  {const a=new T.Group();const sh=new T.Shape();sh.moveTo(-.24,.06);sh.quadraticCurveTo(0,.02,.24,.06);sh.quadraticCurveTo(.2,-.2,0,-.2);sh.quadraticCurveTo(-.2,-.2,-.24,.06);mesh(new T.ExtrudeGeometry(sh,{depth:.03,bevelSize:.02,bevelThickness:.02,bevelSegments:4}),cream,[0,0,-.01],[1,1,1],[0,0,0],a);add('grin',a)}
  // limbs
  const hand=()=>{const a=new T.Group();mesh(SPH,skin,[0,0,0],[.2,.21,.2],[0,0,0],a);return a},foot=()=>{const a=new T.Group();mesh(SPH,shoe,[0,.13,.13],[.21,.16,.35],[0,0,0],a);mesh(SPH,mat('#3b3540',.9),[0,.05,.13],[.205,.05,.345],[0,0,0],a);return a};
  const arms=[-1,1].map(()=>new Limb(g,coat,.155*(w>1?1.12:1),o.arm||2.35,hand())),legs=[-1,1].map(()=>new Limb(g,pants,.19*(w>1?1.1:1),.86,foot()));
  function set(p={}){
    const d={hip:[0,.8,0],lean:0,tilt:0,twist:0,head:[0,0,0],sq:1,look:[0,0],blink:0,lid:0,brow:[0,0],mouth:'smile',LH:[-.85,.75,.25],RH:[.85,.75,.25],LF:[-.28,0,0],RF:[.28,0,0],elbow:[0,-.4,-.7],knee:[0,0,1],...p};
    U.position.set(...d.hip);U.rotation.set(d.lean,d.twist,d.tilt,'YXZ');H.rotation.set(d.head[0],d.head[1],d.head[2],'YXZ');sq.scale.set(1/Math.sqrt(d.sq),d.sq,1/Math.sqrt(d.sq));U.updateMatrix();
    for(const e of eyes){const x=clamp(d.look[0],-1,1)*(ew-.12),y=clamp(d.look[1],-1,1)*(eh-.2);e.e.scale.y=Math.max(.07,1-d.blink);e.p.position.set(x,y,.12*Math.sqrt(Math.max(.05,1-(x/ew)**2-(y/eh)**2))+.004);
      e.lid.visible=d.lid>0&&d.blink<.5;e.lid.geometry=LIDS[Math.round(clamp(d.lid)*40)];e.lid.rotation.z=e.s*d.brow[0]*.55}
    for(const b of brows){b.a.position.y=b.y+d.brow[1];b.b.rotation.z=Math.PI/2+b.s*d.brow[0]+(d.brow[2]||0)*b.s*.5;b.b.position.y=(d.brow[2]||0)*b.s*.1}
    for(const k in mouth)mouth[k].visible=k===d.mouth;
    [-1,1].forEach((s,i)=>{const sh=V(s*.56*w,.86,0).applyMatrix4(U.matrix),el=V(s*Math.abs(d.elbow[0]||.9)*(d.elbow[0]<0?-1:1),d.elbow[1],d.elbow[2]);arms[i].set(sh,V(...(i?d.RH:d.LH)),el);
      const hp=V(s*.27*w,-.02,0).applyMatrix4(U.matrix),f=V(...(i?d.RF:d.LF));legs[i].set(hp,f.clone().add(V(0,.16,0)),V(s*.15,0,1).fromArray(d.knee).add(V(s*.2,0,0)));legs[i].end.position.copy(f);legs[i].end.rotation.set((i?d.rp:d.lp)||0,0,0)})}
  set();return {g,set,U,H}}
