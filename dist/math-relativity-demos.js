// Canvas diagrams for the numbered sections of the relativity notebook.
// Axes in spacetime plots have equal scales and use c = 1.
const blue='#82d9f6',gold='#ffc985',muted='#9db7c9',grid='#284151',red='#f3a599';
const TAU=2*Math.PI;
function stroke(c,points,color=muted,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
function ring(c,x,y,r,color,width=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function label(c,s,x,y,color=muted,size=12,align='left'){
 c.font=size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);
}
function curve(c,count,point,color,width=1.5){
 const points=[];for(let i=0;i<=count;i++)points.push(point(i/count));stroke(c,points,color,width);
}
function panel(c,w,h,title,formula){
 c.fillStyle='#07111b';c.fillRect(0,0,w,h);
 label(c,title,14,19,'#e4f1f9',w<420?13:16);
 label(c,formula,w/2,h-16,muted,w<420?11:13,'center');
}
function arrow(c,from,to,color){
 if(Math.hypot(to[0]-from[0],to[1]-from[1])<1)return;
 stroke(c,[from,to],color,2);
 const theta=Math.atan2(to[1]-from[1],to[0]-from[0]);
 stroke(c,[[to[0]-7*Math.cos(theta-.5),to[1]-7*Math.sin(theta-.5)],to,
  [to[0]-7*Math.cos(theta+.5),to[1]-7*Math.sin(theta+.5)]],color,2);
}
function dial(c,x,y,r,t,color,name){
 ring(c,x,y,r,color,2);
 for(let k=0;k<12;k++){
  const a=k*TAU/12,dx=Math.sin(a),dy=-Math.cos(a);
  stroke(c,[[x+(r-4)*dx,y+(r-4)*dy],[x+r*dx,y+r*dy]],grid,2);
 }
 const a=TAU*t/12;
 arrow(c,[x,y],[x+.71*r*Math.sin(a),y-.71*r*Math.cos(a)],color);
 dot(c,x,y,2.5,color);label(c,name,x,y+r+15,color,12,'center');
 label(c,t.toFixed(2)+' s',x,y+r+32,muted,12,'center');
}
function clocks(c,w,h,t,{beta=.8}){
 const tau=t*Math.sqrt(1-beta*beta),r=Math.min(w*.16,h*.20),y=h*.39;
 panel(c,w,h,'Clocks compared in the laboratory','τ = t √(1 − β²)     •     β = v/c');
 dial(c,.26*w,y,r,t,gold,'Laboratory');dial(c,.74*w,y,r,tau,blue,'Moving clock');
 const y0=h-35;stroke(c,[[w*.13,y0],[w*.87,y0]],grid,2);dot(c,w*.13+w*.74*beta*t/10,y0,5,blue);
 label(c,'x',w*.89,y0,muted);
}
function energy(c,w,h,t,{burn=.16}){
 const eta=burn*t,E=Math.cosh(eta),p=Math.sinh(eta),max=Math.max(2.5,Math.cosh(burn*10)*1.12);
 panel(c,w,h,'Four-momentum under constant acceleration','(E/mc²)² − (p/mc)² = 1');
 const x0=.17*w,y0=h-57,s=Math.min(w*.65/max,(y0-42)/max);
 const at=(x,y)=>[x0+s*x,y0-s*y];
 stroke(c,[at(0,max),at(0,0),at(max,0)],grid,2);
 label(c,'E/mc²',x0-8,at(0,max)[1],muted,12,'right');label(c,'p/mc',at(max,0)[0]+5,y0,muted);
 stroke(c,[at(0,0),at(max,max)],'#384e5d');
 curve(c,85,u=>{const m=u*Math.sqrt(max*max-1);return at(m,Math.hypot(1,m));},blue,2.5);
 arrow(c,at(0,0),at(p,E),gold);dot(c,...at(p,E),4,gold);
 label(c,'E/mc² = '+E.toFixed(2)+'     p/mc = '+p.toFixed(2),w/2,h-38,gold,12,'center');
}
function transport(c,w,h,t){
 panel(c,w,h,'One straight geodesic in polar coordinates','∇ᵤu = 0        ṙ = v cos θ        rθ̇ = −v sin θ');
 const r=Math.min(w*.39,(h-91)*.49),cx=w/2,cy=43+r;
 for(let j=1;j<=4;j++)ring(c,cx,cy,r*j/4,grid);
 for(let i=0;i<16;i++){const a=TAU*i/16;stroke(c,[[cx,cy],[cx+r*Math.cos(a),cy-r*Math.sin(a)]],grid);}
 const y=cy-r*.30,x=cx+(t/10*1.70-.85)*r,L=.36*r;
 stroke(c,[[cx-.9*r,y],[cx+.9*r,y]],muted);
 const theta=Math.atan2(cy-y,x-cx),cs=Math.cos(theta),sn=Math.sin(theta);
 const mid=[x+L*cs*cs,y-L*cs*sn];
 arrow(c,[x,y],mid,blue);arrow(c,mid,[x+L,y],red);arrow(c,[x,y],[x+L,y],gold);dot(c,x,y,4,gold);
 label(c,'Radial',w*.20,h-40,blue,12,'center');label(c,'Azimuthal',w*.48,h-40,red,12,'center');label(c,'Tangent',w*.77,h-40,gold,12,'center');
}
function friedmann(c,w,h,t){
 const age=1+t*.4,a=age**(2/3),H=2/(3*age),rho=1/(6*Math.PI*age*age);
 panel(c,w,h,'How a uniform dust universe expands','H² = 8πGρ/3     •     a ∝ t^(2/3)     •     ρ ∝ a⁻³');
 const cx=w/2,cy=h*.46,r=Math.min(w*.35,(h-118)*.55)*a/(5**(2/3));
 ring(c,cx,cy,r,blue,1.5);
 for(let i=0;i<85;i++){
  const angle=i*2.39996,rad=Math.sqrt((i+.5)/85)*r;
  dot(c,cx+rad*Math.cos(angle),cy+rad*Math.sin(angle),1.75,gold);
 }
 label(c,'Comoving dust sphere · fixed enclosed mass',cx,h-67,muted,12,'center');
 label(c,'a = '+a.toFixed(2)+'     H = '+H.toFixed(3)+'     Gρ = '+rho.toFixed(4),cx,h-43,blue,12,'center');
}
function staticClock(c,w,h,t,{radius=5}){
 const rate=Math.sqrt(1-2/radius),y=h*.39,r=Math.min(w*.16,h*.18);
 panel(c,w,h,'Stationary clocks at different radii','dτ/dt = √(1 − 2GM/rc²)');
 dial(c,w*.26,y,r,t,gold,'Clock at infinity');dial(c,w*.74,y,r,t*rate,blue,'Hovering clock');
 label(c,'r = '+radius.toFixed(1)+' GM/c²      clock rate = '+rate.toFixed(3),w/2,h-43,muted,12,'center');
}
function ellis(c,w,h,t,{throat=1}){
 const l=-3+6*t/10,R=Math.hypot(throat,l),at=l=>[w*.5+Math.asinh(l/throat)*throat*w*.123,Math.hypot(throat,l)*Math.min(w*.073,h*.077)];
 panel(c,w,h,'A light pulse through an ultrastatic throat','R² = ℓ² + b²       radial light: dℓ/dt = c');
 const cy=h*.50;
 for(const sign of [-1,1])curve(c,90,u=>{const [x,y]=at(-3+6*u);return [x,cy+sign*y];},blue,2);
 for(let j=-3;j<=3;j+=.5){
  const [x,y]=at(j);c.beginPath();c.ellipse(x,cy,y*.13,y,0,0,TAU);c.strokeStyle=grid;c.stroke();
 }
 const [x,y]=at(l);dot(c,x,cy-y,5,gold);
 label(c,'ℓ/b₀ = '+l.toFixed(2)+'      R/b₀ = '+R.toFixed(2),w/2,h-40,gold,12,'center');
}
const slider=(key,label,min,max,step,value)=>({key,label,min,max,step,value});
function demo(section,id,title,description,model,draw,controls=[]){
 return {id:'rel-'+id,sectionId:'rel-'+section,title,subtitle:description,description,model,duration:10,controls,draw};
}
export const RELATIVITY_DEMOS=[
 demo('02','moving-clock','Time dilation','Start both clocks at their meeting event. At 0.8c, let the laboratory clock reach 5 s. The moving clock reads 3 s. Set the speed to zero and repeat to see the two readings agree.','Inertial clocks',clocks,[slider('beta','Clock speed v/c',0,.95,.05,.8)]),
 demo('03','mass-shell','Energy and momentum during a burn','The horizontal and vertical components of the gold arrow give momentum and energy. Increase the burn rate and watch its tip remain on the same hyperbola of fixed rest mass. The gray diagonal is the photon relation E = pc. Time here is onboard time.','Constant proper acceleration',energy,[slider('burn','Rapidity gain per second',.04,.24,.01,.16)]),
 {sectionId:'rel-04',reuse:'newton-einstein-apple'},
 demo('05','parallel-transport','A parallel tangent in a rotating basis','Track a freely moving point on a flat plane. Its tangent stays fixed, while its radial and azimuthal components change with the polar coordinate basis.','Flat-space geodesic',transport),
 {sectionId:'rel-06',reuse:'tidal-stretching'},
 demo('07','dust-expansion','Matter density and expansion','The outlined sphere expands with pressureless matter in a spatially flat universe with zero cosmological constant. The diagram shows a projection. H and Gρ use the initial cosmic age as the time unit.','Exact dust FLRW solution',friedmann),
 demo('09','hovering-clock','Gravitational time dilation','Both clocks are stationary. At r = 8 GM/c² the hovering clock gains about 0.87 s per second at infinity. Bring it closer and compare the two hands again.','Schwarzschild exterior',staticClock,[slider('radius','Hover radius r/(GM/c²)',2.2,16,.1,5)]),
 {sectionId:'rel-10',reuse:'kerr-orbit-comparison'},
 demo('12','ellis-radius','Crossing the Ellis throat','The light pulse advances uniformly in proper radial distance ℓ. The circumferential radius reaches its minimum b at the throat. Lengths are expressed in the fixed reference unit b₀.','Equatorial Ellis embedding',ellis,[slider('throat','Throat radius b/b₀',.5,1.5,.1,1)])
];
