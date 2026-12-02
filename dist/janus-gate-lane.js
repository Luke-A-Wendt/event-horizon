// One clock drives both sides of the throat. Position, speed and acceleration
// are continuous at the chart change and both ends meet a stationary berth.
export const JANUS_GATE_PASS_SECONDS=10;
export const JANUS_GATE_STANDOFF=84;
export const JANUS_GATE_RANGE=100;
const clamp=u=>Math.max(0,Math.min(1,u));
const smooth=u=>u*u*u*(10+u*(-15+6*u));
export function janusGateLane(elapsed,distance=JANUS_GATE_STANDOFF){
 const duration=2*JANUS_GATE_PASS_SECONDS,u=clamp(elapsed/duration),travel=2*distance;
 return {
  offset:travel*smooth(u)-distance,
  speed:travel*30*u*u*(1-u)*(1-u)/duration,
  acceleration:travel*60*u*(1-u)*(1-2*u)/(duration*duration)
 };
}
export function janusGateTurn(elapsed){
 return smooth(clamp((elapsed-JANUS_GATE_PASS_SECONDS-2)/(JANUS_GATE_PASS_SECONDS-2)));
}

// Bring the exterior camera onto the flight plane as its observer changes
// charts, then retrace the transition to the user's original camera boom.
export function gatePassCameraWeight(route){
 if(route?.stage!=='gateApproach'&&route?.stage!=='gateDeparture')return 0;
 // Widen the departing view in time to see the receiving station close.
 const openingApproach=route.stage==='gateApproach'?route.elapsed/JANUS_GATE_PASS_SECONDS:1-route.elapsed/(.55*JANUS_GATE_PASS_SECONDS);
 return smooth(clamp(openingApproach));
}
