import assert from 'node:assert/strict';
import {COLLISION_STUDIES as scenes,collisionState} from '../dist/geometry-collisions.js';
assert.equal(scenes.length,13);
assert.equal(new Set(scenes.map(s=>s.id)).size,13);
for(const c of scenes){
 const start=collisionState(c,0),end=collisionState(c,20);
 assert.equal(start.spin1,c.fission?-.8:.8);
 assert.equal(start.spin2,c.opposite?-start.spin1:start.spin1);
 assert.deepEqual(start.positions.map(p=>p.map(Math.abs))[0],start.positions.map(p=>p.map(Math.abs))[1]);
 if(c.pair==='black'&&!c.spiral){assert.equal(end.remnant,c.opposite?0:.4);assert.equal(end.orbital,0);}
 if(c.pair==='black'&&c.spiral)assert(end.remnant>.6&&end.remnant<1);
 if(c.pair!=='black'&&!c.fission){assert.equal(end.single,0);assert.equal(end.remnant,null);assert(Math.hypot(...end.positions[0])>1.2);}
 if(c.fission){assert.equal(start.single,1);assert.equal(end.single,0);}
 if(!c.spiral)assert.equal(Math.abs(collisionState(c,6).positions[0][1]),0);
 assert.equal(collisionState(c,0,{spin:0}).spinSum,0);
}
console.log('All 12 equal-mass configurations and time-reversed white-hole fission pass.');
