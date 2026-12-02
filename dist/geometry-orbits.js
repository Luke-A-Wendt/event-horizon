// Equatorial orbits use G=c=M=1. The disk diagrams are maps of the
// Schwarzschild/Boyer–Lindquist radial coordinate, not camera images.
const TAU=2*Math.PI;
const ice='#83d8fa',gold='#ffd19a',rose='#ff97a2',pale='#e0eff8',muted='#94aec2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=(n,d=2)=>Number(n).toFixed(d);
function circular(ctx,x,y,r,stroke,fill,dash=[]){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(stroke){ctx.setLineDash(dash);ctx.strokeStyle=stroke;ctx.stroke();ctx.setLineDash([]);}
}
function line(ctx,x0,y0,x1,y1,color){
 ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
}
function label(ctx,x,y,text,color=pale,size=12,align='center'){
 ctx.font='500 '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.fillStyle=color;ctx.fillText(text,x,y);
}
function background(ctx,w,h){
 const glow=ctx.createRadialGradient(w*.52,h*.45,0,w*.52,h*.45,Math.max(w,h)*.69);
 glow.addColorStop(0,'#132331');glow.addColorStop(.57,'#08131d');glow.addColorStop(1,'#030811');
 ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);ctx.lineWidth=1;
 for(let i=0;i<90;i++){
  const x=((i*71.23+.38)%97)/97*w,y=((i*i*13.71+i*1.63+.25)%91)/91*h;
  ctx.fillStyle=i%4===0?'#596571':'#2e414f';ctx.fillRect(x,y,i%9===0?1.4:.8,1);
 }
}
function sheet(ctx,w,h,extent){
 background(ctx,w,h);
 const x=w*.5,y=h*.42,unit=Math.min(w*.46,h*.32)/extent;
 for(let r=2;r<=extent;r+=2)circular(ctx,x,y,r*unit,'#263b49');
 for(let i=0;i<16;i++){const a=TAU*i/16;line(ctx,x,y,x+extent*unit*Math.cos(a),y+extent*unit*Math.sin(a),'#1c303f');}
 return {x,y,unit,w,h};
}
function horizon(ctx,c,r){
 const rad=r*c.unit;const glow=ctx.createRadialGradient(c.x,c.y,rad*.97,c.x,c.y,rad*1.44);
 glow.addColorStop(0,'rgba(107,181,223,.21)');glow.addColorStop(1,'rgba(82,155,189,0)');
 circular(ctx,c.x,c.y,rad*1.44,null,glow);circular(ctx,c.x,c.y,rad,'#65839a','#02060b');
}
function key(ctx,w,h,rows){
 const dy=clamp(h*.043,13,21),font=clamp(Math.min(w/28,h/31),10,14);
 rows.forEach(([text,color],i)=>label(ctx,w*.5,h*.84+(i-(rows.length-1)/2)*dy,text,color,font));
}
function dot(ctx,x,y,color,r=3){circular(ctx,x,y,r+3,null,color+'29');circular(ctx,x,y,r,null,color);}
function path(ctx,c,points,i,color){
 ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();
 for(let j=0;j<=i;j++){const p=points[j],x=c.x+c.unit*p[0],y=c.y-c.unit*p[1];if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
 ctx.stroke();ctx.lineWidth=1;
 const p=points[i];dot(ctx,c.x+c.unit*p[0],c.y-c.unit*p[1],color);
}
function param(p,k,v,min,max){return clamp(Number.isFinite(+p?.[k])?+p[k]:v,min,max);}
function rk4(state,h,rate){
 const shift=(s,k,dx)=>s.map((v,i)=>v+k[i]*dx);
 const a=rate(state),b=rate(shift(state,a,h/2)),c=rate(shift(state,b,h/2)),d=rate(shift(state,c,h));
 return state.map((v,i)=>v+h/6*(a[i]+2*b[i]+2*c[i]+d[i]));
}
function singleCache(build){let key,points;return arg=>{if(arg!==key){points=build(arg);key=arg;}return points;};}
const orbitText='https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S1.html';
const kerrText='https://duetosymmetry.com/tool/kerr-isco-calculator/';
const spin={key:'spin',label:'Black-hole spin χ',min:0,max:.998,step:.01,value:.8};
const timeFraction=(t,d)=>clamp(t/d,0,1);
function tidal(ctx,w,h,t,p){
 background(ctx,w,h);
 const r0=param(p,'start',12,6,20),rEnd=2.04;
 const q=Math.pow(1-timeFraction(t,18)*(1-(rEnd/r0)**1.5),2/3),r=q*r0;
 // Jacobi solutions for radial infall from infinity. All test masses
 // initially have zero relative velocity in the centre's free-fall frame.
 const major=.2*q*q+.8/Math.sqrt(q),minor=2*Math.sqrt(q)-q;
 const x=w*.5,y=h*.43,s=Math.min(w*.188,h*.19),rx=s*major,ry=s*minor;
 line(ctx,w*.06,y,w*.94,y,'#3c5263');circular(ctx,x,y,s,'#627b8a',null,[3,5]);
 const ball=ctx.createRadialGradient(x-rx*.12,y-ry*.32,0,x,y,rx);
 ball.addColorStop(0,'rgba(111,210,240,.25)');ball.addColorStop(1,'rgba(95,160,224,.04)');
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=ball;ctx.fill();
 // Project an orthographic view of the sphere, keeping its radial axis horizontal.
 for(let i=0;i<208;i++){
  const a=1-2*(i+.5)/208,b=Math.sqrt(1-a*a),theta=i*2.39996322973;
  const z=b*Math.sin(theta);if(z<0)continue;
  dot(ctx,x+rx*a,y+ry*b*Math.cos(theta),z>.5?ice:'#679bad',.8+z*1.7);
 }
 dot(ctx,x,y,gold,3);
 key(ctx,w,h,[[`Free-fall frame   ·   r = ${round(r)} M`,gold],[`Radial length  ×${round(major)}     Transverse  ×${round(minor)}`,ice],['Dashed circle   ·   initial cloud',muted]]);
}
const photonPaths=singleCache(delta=>{
 const critical=Math.sqrt(27);
 return [-delta,-.0000001,delta].map(d=>{
  const b=critical*(1+d),u=1/12;let s=[u,Math.sqrt(1/(b*b)-u*u+2*u*u*u)];
  const points=[];
  for(let j=0;j<=1500;j++){
   const angle=j*.015+Math.PI,r=1/s[0];points.push([r*Math.cos(angle),r*Math.sin(angle)]);
   if(r<=2||r>14)break;
   s=rk4(s,.015,([x,v])=>[v,3*x*x-x]);
  }
  return {points,b,turn:(points.length-1)*.015/TAU};
 });
});
function photons(ctx,w,h,t,p){
 const c=sheet(ctx,w,h,12),d=param(p,'offset',.027,.002,.08),paths=photonPaths(d);
 horizon(ctx,c,2);circular(ctx,c.x,c.y,3*c.unit,'#b8bfc3',null,[4,5]);
 const i=Math.floor(timeFraction(t,18)*Math.max(...paths.map(a=>a.points.length-1)));
 paths.forEach((a,j)=>path(ctx,c,a.points,Math.min(i,a.points.length-1),[rose,gold,ice][j]));
 key(ctx,w,h,[[`Captured  b = ${round(paths[0].b,3)} M`,rose],[`Near critical  b ≈ √27 M   ·   photon sphere r = 3 M`,gold],[`Scattered  b = ${round(paths[2].b,3)} M`,ice]]);
}
const iscoPaths=singleCache(kick=>[5.3,6,7.9].map((radius,i)=>{
 const L=radius/Math.sqrt(radius-3);
 let state=[radius,-kick,TAU/3*i+.7];const points=[];
 for(let step=0;step<=1500;step++){
  const [r,,a]=state;
  points.push([r*Math.cos(a),r*Math.sin(a)]);
  if(r<=2)break;
  state=rk4(state,.12,([r,v])=>[v,-1/(r*r)+L*L/(r**3)-3*L*L/(r**4),L/(r*r)]);
 }
 return points;
}));
function stability(ctx,w,h,t,p){
 const c=sheet(ctx,w,h,9.4),k=param(p,'kick',.012,.001,.03),pts=iscoPaths(k);
 horizon(ctx,c,2);circular(ctx,c.x,c.y,6*c.unit,'#af945e',null,[4,4]);
 pts.forEach((arr,i)=>path(ctx,c,arr,Math.min(arr.length-1,Math.floor(timeFraction(t,18)*1500)),[rose,gold,ice][i]));
 key(ctx,w,h,[['5.3 M   ·   unstable orbit',rose],['6.0 M   ·   marginally stable orbit',gold],['7.9 M   ·   stable orbit',ice]]);
}
function kerrRadii(a){
 const z1=1+Math.cbrt(1-a*a)*(Math.cbrt(1+a)+Math.cbrt(1-a));
 const z2=Math.sqrt(3*a*a+z1*z1),d=Math.sqrt(Math.max(0,(3-z1)*(3+z1+2*z2)));
 return [3+z2-d,3+z2+d];
}
function kerr(ctx,w,h,t,p){
 const a=param(p,'spin',.8,0,.998),radii=kerrRadii(a),period=radii.map((r,i)=>TAU*(r**1.5+(i===0?a:-a)));
 const c=sheet(ctx,w,h,10);horizon(ctx,c,1+Math.sqrt(1-a*a));
 radii.forEach((r,i)=>{
  const color=i===0?gold:ice,phase=(i===0?1:-1)*TAU*(t*8/period[i])+i*Math.PI;
  circular(ctx,c.x,c.y,r*c.unit,color+'7a',null,i?[3,3]:[]);
  for(let j=18;j>=0;j--){const th=phase-(i===0?1:-1)*j*.028;ctx.globalAlpha=1-j/19;
   dot(ctx,c.x+c.unit*r*Math.cos(th),c.y-c.unit*r*Math.sin(th),color,j?1.6:3.6);}
  ctx.globalAlpha=1;
 });
 key(ctx,w,h,[[`Prograde ISCO  ${round(radii[0])} M    T = ${round(period[0],1)} M`,gold],[`Retrograde ISCO  ${round(radii[1])} M    T = ${round(period[1],1)} M`,ice],['Periods measured in time at infinity',muted]]);
}
function ergosphere(ctx,w,h,time,p){
 const a=param(p,'spin',.8,0,.998),height=param(p,'height',.16,.015,1.25);
 const c=sheet(ctx,w,h,3.4),rh=1+Math.sqrt(1-a*a),r=rh+height;
 ctx.beginPath();
 for(let i=0;i<=180;i++){
  const theta=TAU*i/180,R=1+Math.sqrt(1-a*a*Math.cos(theta)**2);
  const x=c.x+c.unit*R*Math.sin(theta),y=c.y-c.unit*R*Math.cos(theta);
  if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 }
 ctx.closePath();ctx.fillStyle='#6e5235';ctx.fill();ctx.strokeStyle=gold;ctx.stroke();
 horizon(ctx,c,rh);line(ctx,c.x,c.y-2.6*c.unit,c.x,c.y+2.6*c.unit,'#749aad66');
 dot(ctx,c.x+c.unit*r,c.y,ice,4);
 const den=r*r+a*a+2*a*a/r;
 const midpoint=2*a/r/den,half=Math.sqrt(Math.max(0,r*r-2*r+a*a))/den;
 const left=w*.12,right=w*.88,range=Math.max(.06,Math.abs(midpoint)+half)*1.14;
 const at=v=>(left+right)/2+v/range*(right-left)/2,gy=h*.736;
 line(ctx,left,gy,right,gy,'#4a6274');line(ctx,at(0),gy-6,at(0),gy+6,pale);
 ctx.lineWidth=4;line(ctx,at(midpoint-half),gy,at(midpoint+half),gy,ice);ctx.lineWidth=1;
 // The endpoints are the two null directions; timelike observers lie between them.
 dot(ctx,at(midpoint-half),gy,ice,2.5);dot(ctx,at(midpoint+half),gy,ice,2.5);
 key(ctx,w,h,[[`Equatorial observer   r = ${round(r)} M`,ice],[`Allowed ΩM   ${round(midpoint-half,3)} to ${round(midpoint+half,3)}`,pale],[r<2?'Inside static limit   ·   must corotate':'Outside static limit   ·   hovering possible',gold]]);
}
export const ORBIT_STUDIES=[
 {id:'tidal-stretching',title:'Tidal stretching in Schwarzschild spacetime',subtitle:'An initially spherical cloud in radial free fall',description:'Follow a small cloud falling from rest at infinity. In the freely falling central frame its own acceleration is zero. Neighboring particles stretch along the radial axis and squeeze across it. The plot magnifies their separation and ends just outside the horizon.',model:'Geodesic deviation',sourceUrl:'https://edu.itp.phys.ethz.ch/hs08/gr/ex12.pdf',sourceTitle:'ETH Zürich · Geodesic deviation',duration:18,controls:[{key:'start',label:'Initial cloud radius from centre (M)',min:6,max:20,step:.5,value:12}],draw:tidal},
 {id:'photon-sphere',title:'Photon sphere and unstable light orbits',subtitle:'Three light rays near the critical impact parameter',description:'Three initially inward null rays leave the same point. A tiny change in impact parameter decides whether each ray escapes or falls inside the horizon. The dashed circle marks the photon sphere. Rays advance by equal azimuth for comparison.',model:'Schwarzschild null geodesics',sourceUrl:orbitText,sourceTitle:'David Tong · Geodesics in Spacetime',duration:18,controls:[{key:'offset',label:'Fractional offset of outer rays',min:.002,max:.08,step:.001,value:.027}],draw:photons},
 {id:'isco-stability',title:'Innermost stable circular orbit',subtitle:'The same inward impulse on three orbiting tracers',description:'Each tracer begins with the angular momentum of its circular timelike geodesic. The same small inward radial velocity is then applied. The stable outer tracer oscillates. Inside the ISCO the orbit is unstable, while a finite inward disturbance at the marginal orbit also leads to a plunge.',model:'Schwarzschild timelike geodesics',sourceUrl:orbitText,sourceTitle:'David Tong · Geodesics in Spacetime',duration:18,controls:[{key:'kick',label:'Initial inward speed |dr/dτ|',min:.001,max:.03,step:.001,value:.012}],draw:stability},
 {id:'kerr-orbit-comparison',title:'Prograde and retrograde Kerr orbits',subtitle:'Compare the two innermost stable equatorial orbits',description:'Two test particles circle at their respective innermost stable radii. Vary spin to see the orbits separate. Periods use Boyer–Lindquist time as measured at infinity. Radius and time are in geometric mass units.',model:'Exact circular Kerr orbits',sourceUrl:kerrText,sourceTitle:'Leo Stein · Kerr ISCO calculator',duration:24,controls:[spin],draw:kerr},
 {id:'kerr-ergosphere',visual:'diagram',title:'Ergosphere of a Kerr black hole',subtitle:'Where every stationary-radius observer must rotate',description:'The meridional section shows the event horizon inside the outer static-limit surface. Select an equatorial observing radius above the horizon. The bar gives the angular velocities between the two local light directions. Inside the ergosphere both point in the sense of the spin. The white tick marks zero angular velocity.',model:'Exact Kerr geometry',sourceUrl:'https://beta.duetosymmetry.com/tool/kerr-calculator-v2/',sourceTitle:'Leo Stein · Kerr calculator',duration:20,controls:[spin,{key:'height',label:'Radius above horizon (M)',min:.015,max:1.25,step:.005,value:.16}],draw:ergosphere}
];
