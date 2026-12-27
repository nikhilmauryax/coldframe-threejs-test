// Film director: finds the shot for a time, building each part only when it is first needed.
import {createKit} from './kit.js';
import {parts,DURATION} from './parts.js';
export {DURATION};
export async function createFilm(canvas,fontUrl){
  const K=await createKit(canvas,fontUrl),built=new Map(),black=new K.T.Scene();black.background=new K.T.Color('#000');
  const get=i=>{if(!built.has(i))built.set(i,parts[i][1](K));return built.get(i)};
  function draw(t){let i=0;while(i+1<parts.length&&t>=parts[i+1][0]-1e-4)i++;const shots=get(i),s=shots.find(a=>t>=a[0]-1e-4&&t<a[1]-1e-4)||shots[shots.length-1];K.cam.up.set(0,1,0);s[3](t);K.R.render(s[2]||black,K.cam)}
  return {draw,K,get,parts}}
