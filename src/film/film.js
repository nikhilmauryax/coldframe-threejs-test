// Film director: finds the shot for a time, building each part only when it is first needed.
import {createKit} from './kit.js';
import {addActing} from './act.js';
import {addSets} from './sets.js';
import {parts,DURATION} from './parts.js';
export {DURATION};
export async function createFilm(canvas,fontUrl){
  const K=addSets(addActing(await createKit(canvas,fontUrl))),built=new Map(),black=new K.T.Scene(),rest=new WeakMap();black.background=new K.T.Color('#000');
  const get=i=>{if(!built.has(i)){const shots=parts[i][1](K);built.set(i,shots);for(const s of new Set(shots.map(a=>a[2]).filter(Boolean))){const L=[];s.traverse(o=>L.push([o,o.position.clone(),o.rotation.clone(),o.scale.clone(),o.visible]));rest.set(s,L)}}return built.get(i)};
  // Free a part's graphics memory once the film has moved away from it. Shared pieces upload themselves again when next drawn.
  function free(i){for(const s of new Set(built.get(i).map(a=>a[2]).filter(Boolean)))s.traverse(o=>{o.geometry?.dispose();if(o.isLight)o.shadow?.map?.dispose();for(const m of [o.material].flat())if(m)m.map?.dispose()});built.delete(i)}
  // Every frame starts from the part as it was built, so a frame never depends on which one was drawn before it.
  let last=-1;
  function draw(t){let i=0;while(i+1<parts.length&&t>=parts[i+1][0]-1e-4)i++;if(i!==last){for(const k of [...built.keys()])if(k!==i)free(k);last=i}const shots=get(i),s=shots.find(a=>t>=a[0]-1e-4&&t<a[1]-1e-4)||shots[shots.length-1];K.cam.up.set(0,1,0);for(const [o,p,r,k,v] of rest.get(s[2])||[]){o.position.copy(p);o.rotation.copy(r);o.scale.copy(k);o.visible=v}s[3](t);K.R.render(s[2]||black,K.cam)}
  return {draw,K,get,parts}}
