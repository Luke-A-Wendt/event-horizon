export const JANUS_APERTURE_UNIFORMS=['uJanusSkyAngle'];

export function janusSkyAngle(key){
 if(!key||key==='sol')return 0;
 if(key==='m31')return 2*Math.PI/3;
 let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619);
 return .38+5.55*((h>>>0)/4294967296);
}
function viewedJanus(r){
 const pilot=r.frameById?.get(r.driveId),focus=r.frameById?.get(r.focusId);
 if(pilot?.hullModel==='janusPod')return pilot;
 if(focus?.hullModel==='janusPod')return focus;
 return r.objectFrames?.find(b=>b.hullModel==='janusPod')||r.frameById?.get(Object.keys(r.janusRoutes||{})[0]);
}
// The pod only selects the local star chart. All visible mouths belong to gates.
export function janusAperture(r){
 const pod=viewedJanus(r);
 if(!pod)return null;
 const route=r.janusRoutes?.[pod.id];
 // A map or camera selection can visit the other chart while Janus stays
 // parked. Use the actual rendered chart for the incident sky and lens.
 const chart=r.lastJanusView||route?.lastChart||pod.janusChart;
 const focus=r.frameById?.get(r.focusId);
 const address=focus?.janusAddressLy||route?.addressLy||[0,0,0];
 const key=chart==='deep'?'deep:'+address.join(','):chart;
 return {active:false,side:janusSkyAngle(key),pod};
}
export function sendJanusAperture(r,frame,w,h,g,u){
 g.uniform1f(u.uJanusSkyAngle,janusAperture(r)?.side||0);
}
