// Null geodesics of the same Ellis throat used in bridgeTrace. Its proper
// radius l and circumference radius sqrt(l²+b²) yield the constant angular
// momentum h=R sin(theta). h/b < 1 is the transmitted, inward family.
// A fixed-cost symmetric elliptic integral gives the escaped ray directly,
// including the winding of both skies near h=b, at every live quality tier.
function rf(x,y){
 let z=1;
 for(let i=0;i<5;i++){
  const a=Math.sqrt(x),b=Math.sqrt(y),c=Math.sqrt(z),sum=a*b+b*c+c*a;
  x=(x+sum)*.25;y=(y+sum)*.25;z=(z+sum)*.25;
 }
 const mean=(x+y+z)/3,X=1-x/mean,Y=1-y/mean,Z=1-z/mean;
 const e2=X*Y-Z*Z,e3=X*Y*Z;
 return (1-e2*.1+e3/14+e2*e2/24)/Math.sqrt(mean);
}
// Logarithmic complete elliptic integral expansion (A&S 17.3.34).
// This replaces a second full duplication loop on every incoming ray.
function completeK(m){
 const q=1-m;
 const a=1.38629436112+q*(.09666344259+q*(.03590092383+q*(.03742563713+q*.01451196212)));
 const b=.5+q*(.12498593597+q*(.06880248576+q*(.03328355346+q*.00441787012)));
 return a-Math.log(q)*b;
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=v=>Math.hypot(...v);
const unit=v=>{const r=norm(v);return v.map(x=>x/r);};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function gateRay(origin,direction,throatRadius,axis,exitAxis=axis){
 const straight={direction,peer:false};
 if(!(throatRadius>0))return straight;
 const radius=norm(origin)/throatRadius,radial=radius>0?unit(origin):axis;
 const blend=smooth(1,2,radius),mix=axis.map((n,i)=>n+(radial[i]-n)*blend);
 const n=norm(mix)>1e-6?unit(mix):radial;
 const l=radius*((1-blend)*Math.abs(dot(radial,axis))+blend);
 const mu=dot(n,direction),R=Math.hypot(1,l);
 const lateral=direction.map((v,i)=>v-n[i]*mu),s=Math.min(1,norm(lateral)),k=s*R;
 const reach=mu<0?k:l;
 if(reach>=18)return straight;
 const t=s>1e-8?lateral.map(v=>v/s):[0,0,0];
 const peer=mu<0&&k<1;
 const m=Math.min(.9999999,k<1?k*k:1/(k*k));
 const u=k<1?1/R:s;
 const F=u*rf(Math.max(0,1-u*u),Math.max(1e-7,1-m*u*u));
 const angle=(k<1?k:1)*(mu<0?2*completeK(m)-F:F);
 let v=n.map((x,i)=>x*Math.cos(angle)+t[i]*Math.sin(angle));
 if(peer){const along=2*dot(v,exitAxis);v=v.map((x,i)=>x-exitAxis[i]*along);}
 else{const far=smooth(12,18,reach);v=v.map((x,i)=>x+(direction[i]-x)*far);}
 return {direction:unit(v),peer};
}
export const GATE_RAY_GLSL=`
float gateRF(float x,float y){
 float z=1.;
 for(int j=0;j<5;j++){
  vec3 r=sqrt(vec3(x,y,z));float sum=r.x*r.y+r.y*r.z+r.z*r.x;
  x=(x+sum)*.25;y=(y+sum)*.25;z=(z+sum)*.25;
 }
 float mean=(x+y+z)/3.;vec3 d=1.-vec3(x,y,z)/mean;
 float e2=d.x*d.y-d.z*d.z,e3=d.x*d.y*d.z;
 return (1.-.1*e2+e3/14.+e2*e2/24.)*inversesqrt(mean);
}
float gateCompleteK(float m){
 float q=1.-m;
 float a=1.38629436112+q*(.09666344259+q*(.03590092383+q*(.03742563713+q*.01451196212)));
 float b=.5+q*(.12498593597+q*(.06880248576+q*(.03328355346+q*.00441787012)));
 return a-log(q)*b;
}
vec3 gateRay(vec3 origin,vec3 direction,float throat,vec3 axis,out bool peer,out vec3 offset){
 peer=false;offset=origin-direction*dot(origin,direction);
 float radius=length(origin)/throat;vec3 radial=radius>0.?normalize(origin):axis;
 // The local flight charts share a short axial collar. Here the observer's
 // signed lane distance meets zero simultaneously in both charts, including
 // an external eye a few metres above the pod. Away from it use the sphere.
 float blend=smoothstep(1.,2.,radius);vec3 n=mix(axis,radial,blend);
 n=dot(n,n)>1e-12?normalize(n):radial;
 float l=radius*mix(abs(dot(radial,axis)),1.,blend),mu=dot(n,direction);
 vec3 lateral=direction-n*mu;float s=min(1.,length(lateral)),R=sqrt(1.+l*l),k=s*R;
 float reach=mu<0.?k:l;if(reach>=18.)return direction;
 vec3 t=s>1e-8?lateral/s:vec3(0);
 peer=mu<0.&&k<1.;
 float m=min(.9999999,k<1.?k*k:1./max(k*k,1e-20)),u=k<1.?1./R:s;
 float F=u*gateRF(max(0.,1.-u*u),max(1e-7,1.-m*u*u));
 float angle=(k<1.?k:1.)*(mu<0.?2.*gateCompleteK(m)-F:F);
 vec2 cs=vec2(cos(angle),sin(angle));
 vec3 outgoing=n*cs.x+t*cs.y;
 offset=(n*cs.y-t*cs.x)*(k*throat);
 if(peer){outgoing=reflect(outgoing,axis);offset=reflect(offset,axis);}
 else{float fade=smoothstep(12.,18.,reach);outgoing=mix(outgoing,direction,fade);}
 return normalize(outgoing);
}
`;
