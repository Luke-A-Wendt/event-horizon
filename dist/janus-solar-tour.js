import {gateTender,orbitingGate} from './janus-gate-stations.js';
import {solarBodies} from './solar-catalog.js';

// Keep each gate attached to its real host in the complete solar-system hierarchy.
const natural=solarBodies().filter(o=>['star','planet','moon','planetoid','asteroid','ring'].includes(o.type));
const worldIds=['earth','301','sun','mercury','venus','mars','1','jupiter','saturn','uranus','neptune','134340'];
const gates=worldIds.map((id,index)=>orbitingGate(natural.find(o=>o.catalogId===id||o.key===id),natural,index));
const bodies=[...natural.map(o=>o.key==='earth'?{...o,phase:1.05}:o),...gates,gateTender(gates[0])];
export const JANUS_SOLAR_TOUR={
 id:'janus-solar-tour',title:'Wormhole tour of the solar system',subtitle:'Twelve worlds linked by gates',category:'Wormholes',className:'mini-bridge',
 tags:['12 stops','Dodecahedral gates','NASA Janus'],
 description:'Janus waits beside the gate orbiting Earth. Follow the shuttle through twelve dodecahedral gates, from the Moon to Pluto and back to Earth.',
 explore:'Press Play to leave the Earth gate. Each passage takes ten seconds to enter and ten seconds to leave. Turn off Loop in Playlist to finish at Pluto.',
 janusRoute:{craftKey:'nasa-janus',destinations:gates.map(g=>g.catalogId),loop:true,laps:0},
 patch:{blackHole:false,binary:false,disk:false,secondaryDisk:false,jets:false,nebula:false,planet:false,tidalStar:false,bridge:false,warp:false,grid:false,stars:true,starDensity:1.1,annotations:true},
 objects:bodies,camera:{focusIndex:bodies.length-1,mode:'track',focusDistance:33,pitch:.13,yaw:2.84}
};
