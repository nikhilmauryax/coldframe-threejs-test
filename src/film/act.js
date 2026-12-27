// Acting helpers: moods, breathing, blinks, talking, walking, camera moves, strength numbers, particles.
import {lines,L,E,at} from './timing.js';
export function addActing(K){
const {T,V,clamp,ease,lerp,kf,wob,rnd,mat,mesh,SPH,CYL,rbox,look,mix,tex}=K;
const moods={calm:{mouth:'smile',brow:[-.05,.02]},happy:{mouth:'grin',brow:[-.12,.07]},proud:{mouth:'smile',lid:.22,brow:[-.05,.08]},worry:{mouth:'frown',brow:[-.4,.03]},sad:{mouth:'frown',brow:[-.48,.03],lid:.24},shock:{mouth:'o',brow:[-.18,.13]},strain:{mouth:'grit',brow:[.25,-.03],lid:.16},angry:{mouth:'frown',brow:[.5,-.07],lid:.26},tired:{mouth:'flat',brow:[-.3,.0],lid:.42},flat:{mouth:'flat',brow:[0,.02],lid:.26},think:{mouth:'flat',brow:[-.1,.06,.3]},laugh:{mouth:'grin',brow:[-.1,.09],blink:1},cry:{mouth:'grit',brow:[-.5,.05],lid:.1}};
// natural stance with life in it; o overrides anything
function pose(t,mood,o={}){const m=typeof mood==='string'?moods[mood]:mood,q=o.seed||0,b=((t+q*1.7)%3.3),br=Math.sin(t*2.1+q)*.014;
  const p={blink:b<.11?1:0,...m,LH:[-.86,.78+br,.22],RH:[.86,.78+br,.22],...o};if(m.blink)p.blink=m.blink;const h=p.hip||[0,.8,0];p.hip=[h[0],h[1]+br,h[2]];const e=p.head||[0,0,0];p.head=[e[0]+Math.sin(t*1.3+q)*.012,e[1],e[2]+Math.sin(t*.9+q*2)*.015];return p}
const put=(c,x,y,z,yaw=0)=>{c.g.position.set(x,y,z);c.g.rotation.set(0,yaw,0);c.g.updateMatrixWorld()};
// mouth for words a..b of a line; closed between words
const say=(t,n,a,b,rest='flat',open='o')=>{for(let i=a;i<=b&&i<lines[n].length;i++){const [,s,e]=lines[n][i];if(t>=s-.02&&t<Math.max(e,s+.1))return Math.sin((t-s)*30+.4)>-.25?open:rest}return rest};
const cam=(t,a,b,A,B,fov=32,roll=0)=>{const u=ease((t-a)/(b-a));look(mix(A[0],B[0],u),mix(A[1],B[1],u),fov,roll)};
const shake=(t,t0,k=.08,d=6)=>t<t0?0:k*Math.exp(-(t-t0)*d)*Math.sin((t-t0)*46);
const pop=(t,t0,d=.28)=>{const u=clamp((t-t0)/d);return u<=0?.001:1+Math.sin(u*Math.PI)*.28*(1-u)-(1-u)*(1-u)*(1-u)};
// walking with planted feet along a straight path
function walkTo(c,t,t0,t1,A,B,o={}){const run=o.run||.8,d=Math.hypot(B[0]-A[0],B[2]-A[2]),u=clamp((t-t0)/(t1-t0)),v=o.ease?ease(u):u,n=d/run,s=v*n,yaw=Math.atan2(B[0]-A[0],B[2]-A[2])+(o.yaw||0),go=u>0&&u<1?1:0,dx=(B[0]-A[0])/d,dz=(B[2]-A[2])/d;
  put(c,lerp(A[0],B[0],v),lerp(A[1],B[1],v),lerp(A[2],B[2],v),yaw);const rest=ease((s-n+.6)/.6),start=ease(s/.6);
  const ft=[0,1].map(f=>{const [k,h]=K.walk(0,s+.35,f),q=lerp(s,lerp(k,s,rest),start)*run,w=.28*(f?-1:1),X=A[0]+dx*q+dz*w,Z=A[2]+dz*q-dx*w;return K.local(c.g,X,c.g.position.y+h*.22*go*start*(1-rest),Z)});
  // f=0 is the character's left (screen) foot at local -x
  const l=ft[0][0]<ft[1][0]?ft[0]:ft[1],r=l===ft[0]?ft[1]:ft[0],bob=.05*Math.abs(Math.sin(s*Math.PI))*go*(1-rest),sw=Math.sin(s*Math.PI)*go*(1-rest);
  return {LF:l,RF:r,bob,sw,s,done:u>=1,hip:[0,.8+bob,0],tilt:sw*.04,LH:[-.86,.8,.22+.42*sw],RH:[.86,.8,.22-.42*sw]}}
// numbers over heads: tag(key).show(character, value, t, {since,unit,k})
function tags(scene,colour,glow){const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,toneMapped:false}));s.renderOrder=9;scene.add(s);const cache={},p=V(0,0,0);
  const make=(n,unit)=>tex(960,384,c=>{c.textBaseline='alphabetic';c.lineJoin='round';c.font='800 290px Ink';const a=c.measureText(n).width;c.font='800 120px Ink';const b=unit?c.measureText(' '+unit).width:0;const x=480-(a+b)/2;const put=(f)=>{c.textAlign='left';c.font='800 290px Ink';f(n,x,300);if(unit){c.font='800 120px Ink';f(' '+unit,x+a,300)}};c.shadowColor=glow;c.shadowBlur=44;c.lineWidth=34;c.strokeStyle='#1c0d18';put((q,X,Y)=>c.strokeText(q,X,Y));c.shadowBlur=0;c.fillStyle=colour;put((q,X,Y)=>c.fillText(q,X,Y))});
  s.at=(x,y,z,n,o={})=>{const key=n+'|'+(o.unit||'');cache[key]??=make(String(n),o.unit);if(s.material.map!==cache[key]){s.material.map=cache[key];s.material.needsUpdate=true}const k=o.k??1;s.position.set(x,y,z);s.scale.set(3.4*k,1.36*k,1);s.material.opacity=o.a??1;s.visible=k>.01};
  s.show=(c,n,o={})=>{c.g.updateMatrixWorld();c.H.getWorldPosition(p);s.at(p.x+(o.dx||0),p.y+(o.dy??1.72)*c.g.scale.y,p.z,n,o)};s.hide=()=>{s.visible=false};s.visible=false;return s}
const gold=s=>tags(s,'#ffd23f','#ffae00'),redTag=s=>tags(s,'#ff5a4a','#ff2a1a');
// a number that ticks: steps [[time,value],...] with a pop on each change
const count=(t,st)=>{let i=0;while(i+1<st.length&&t>=st[i+1][0])i++;return {n:st[i][1],k:1+(i?.35*Math.exp(-(t-st[i][0])*7):0)}};
// count smoothly from a to b between two times
const roll=(t,a,b,x,y)=>Math.round(lerp(x,y,clamp((t-a)/(b-a))));
function burst(scene,n,colours,size=.09){const m=colours.map(c=>mat(c,.45)),a=[...Array(n)].map((_,i)=>mesh(SPH,m[i%m.length],[0,0,0],[1,1,1],[0,0,0],scene));a.forEach(s=>s.visible=false);
  return (dt,p,v=4,g=9,floor=0,life=1.6)=>a.forEach((s,i)=>{s.visible=dt>0&&dt<life;if(!s.visible)return;const th=rnd(i)*6.283,up=.2+rnd(i+50)*1,q=v*(.35+.65*rnd(i+90)),k=size*(.4+rnd(i+7))*(1-ease((dt-life*.7)/(life*.3)));const y=p[1]+q*up*dt-g*dt*dt/2;s.position.set(p[0]+Math.cos(th)*q*.7*dt,Math.max(floor+.03,y),p[2]+Math.sin(th)*q*.7*dt);s.scale.set(k,k*(y<floor?.4:1),k)})}
function flow(scene,n=60,colour='#ffc83a'){const m=new T.MeshBasicMaterial({color:colour,toneMapped:false}),a=[...Array(n)].map(()=>{const s=mesh(SPH,m,[0,0,0],[1,1,1],[0,0,0],scene);s.castShadow=s.receiveShadow=false;return s});
  return (t,p,q,amt=1,h=1.2)=>a.forEach((s,i)=>{const u=(t*.55+rnd(i))%1;s.visible=amt>rnd(i+33);const w=Math.sin(u*Math.PI);s.position.set(lerp(p[0],q[0],u)+(rnd(i+5)-.5)*.5*w,lerp(p[1],q[1],u)+h*w+(rnd(i+9)-.5)*.4*w,lerp(p[2],q[2],u)+(rnd(i+2)-.5)*.5*w);s.scale.setScalar((.03+.05*rnd(i+4))*(.3+w))})}
// stains stuck to a character's head: [yaw,pitch,size]
function stains(c,list,colour){const g=new T.Group(),m=mat(colour,.3);c.H.children[0].add(g);for(const [y,p,r] of list){const d=V(Math.sin(y)*Math.cos(p),Math.sin(p)*.94,Math.cos(y)*Math.cos(p)),a=new T.Group();a.position.copy(d);a.lookAt(d.clone().multiplyScalar(3));g.add(a);mesh(SPH,m,[0,0,0],[r,r*.85,.05],[0,0,0],a);mesh(SPH,m,[r*.25,-r*.9,0],[r*.3,r*.6,.04],[0,0,0],a)}g.visible=false;return g}
const label=(w,h,draw,W,H,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:tex(w,h,draw),roughness:.8,transparent:!!o.alpha,side:T.DoubleSide}));m.receiveShadow=true;return m};
return Object.assign(K,{moods,pose,put,say,cam3:cam,shake,pop,walkTo,tags,gold,redTag,count,roll,burst,flow,stains,label,L,E,at})}
