import {JANUS_GATE_STANDOFF} from './janus-gate-lane.js';

// Each gate follows its host in the local SI chart, including the M31 system.
// Use catalog IDs to resolve moons/minor planets whose preset keys differ.
export function orbitingGate(host,bodies,stopIndex=0){
 const key='gate-'+host.key;
 const ringClearances=bodies.filter(o=>o.type==='ring'&&o.parentKey===host.key).map(o=>1.3*o.radiusMeters);
 const orbitMeters=Math.max(2.35*host.radiusMeters,...ringClearances);
 return {key,catalogId:key,type:'gate',name:host.name+' gate',parentKey:host.key,
  orbitMeters,orbitReferenceFrame:'ecliptic',eccentricity:0,
  phase:(stopIndex%2?.5:-.5)*Math.PI-.15,radiusMeters:48,massSolar:0,height:0};
}

export function gateTender(gate){
 return {key:'janus',catalogId:'nasa-janus',type:'enterprise',hullModel:'janusPod',name:'NASA Janus',podPropulsion:'impulse',
  parentKey:gate.key,orbitMeters:JANUS_GATE_STANDOFF,height:0,
  dataNote:'A two-seat shuttle that keeps station beside an orbital gate. Its 0.3g maneuvering thrusters carry it through the open throat.'};
}
