// node words.mjs 5 42  -> spoken word times for those script lines
import {lines} from './src/film/timing.js';
const [a,b]=process.argv.slice(2).map(Number);for(const n in lines)if(+n>=a&&+n<=b)console.log(n+': '+lines[n].map(w=>w[0]+' '+w[1]).join(' ')+' | '+lines[n].at(-1)[2]);
