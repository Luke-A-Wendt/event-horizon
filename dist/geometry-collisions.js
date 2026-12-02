// Equal-mass encounters. Coordinates and clock below prescribe a comparison
// trajectory. Only the angular momentum diagnostics have physical units.
const TAU=2*Math.PI;
const DURATION=20;
const CONTACT=14;
const smooth=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u);};
const signed=x=>Math.abs(x)<.0005?'0.00':(x<0?'−':'+')+Math.abs(x).toFixed(2);
const source={
 spin:'https://arxiv.org/abs/0904.2577',
 fission:'https://arxiv.org/abs/gr-qc/0205038'
};

function projected(x,y,z=0){return [x+.24*y,.58*y-.11*x-z*.81];}

function orbitPoint(t,spiral,stopsShort){
 const u=smooth(Math.max(0,Math.min(t/CONTACT,1)));
 const halfSeparation=7.5*(1-u)+(stopsShort?1.38:0)*u;
 const angle=spiral?.22+2.1*Math.PI*(.23*u+.77*u*u):0;
 return [halfSeparation*Math.cos(angle),halfSeparation*Math.sin(angle)];
}

// Barausse–Rezzolla aligned-spin fit specialized to nu=1/4 and equal masses.
function spiralRemnant(chi1,chi2){
 const a=(chi1+chi2)/2,nu=.25;
 return a+a*nu*(-.1229*a+.4537*nu-2.8904)+nu*(2*Math.sqrt(3)-3.5171*nu+2.5763*nu*nu);
}

export function collisionState(study,time,params={}){
 const {spiral,opposite,pair,fission}=study;
 const magnitude=Math.min(.9,Math.max(0,Number.isFinite(Number(params.spin))?Number(params.spin):.8));
 const clock=Math.max(0,Math.min(DURATION,time)),t=fission?DURATION-clock:clock;
 const spin1=fission?-magnitude:magnitude,spin2=opposite?-spin1:spin1;
 const uncertain=pair!=='black'&&!fission;
 const [x,y]=orbitPoint(t,spiral,uncertain);
 const positions=[[-x,-y],[x,y]];
 const spinSum=(spin1+spin2)/4||0;
 // Leading Newtonian circular-orbit estimate, at initial separation 15 M.
 const orbital=spiral?(fission?-1:1)*Math.sqrt(15)/4:0;
 const remnant=uncertain?null:spiral?spiralRemnant(spin1,spin2):spinSum;
 const single=uncertain?0:smooth((t-(CONTACT-1))/1.35);
 return {t,clock,positions,spin1,spin2,spinSum,orbital,remnant,single,uncertain};
}

function stroke(ctx,points,project){
 ctx.beginPath();
 for(let i=0;i<points.length;i++){
  const p=project(points[i]);
  if(i===0)ctx.moveTo(...p);else ctx.lineTo(...p);
 }
 ctx.stroke();
}

function drawGrid(ctx,state,toPixel){
 const centers=state.positions;
 function distort(x,y){
  let depth=0;
  for(const [cx,cy] of centers){
   const q=(x-cx)**2+(y-cy)**2;
   depth+=.93/Math.sqrt(.62+q*.26);
  }
  return projected(x,y,-depth);
 }
 ctx.lineWidth=.85;
 for(let line=-13;line<=13;line++){
  ctx.strokeStyle=line===0?'rgba(96,179,206,.47)':'rgba(83,145,169,.24)';
  const rows=[],columns=[];
  for(let j=-24;j<=24;j++){
   rows.push(distort(j*.55,line));columns.push(distort(line,j*.55));
  }
  stroke(ctx,rows,toPixel);stroke(ctx,columns,toPixel);
 }
}

function drawPath(ctx,state,study,side,toPixel){
 const points=[];
 const begin=study.fission?Math.min(DURATION,state.t+3.5):Math.max(0,state.t-3.5);
 for(let k=0;k<=34;k++){
  const p=orbitPoint(begin+(state.t-begin)*k/34,study.spiral,state.uncertain);
  points.push(projected(p[0]*side,p[1]*side));
 }
 ctx.strokeStyle='rgba(130,206,236,.64)';ctx.lineWidth=1.7;
 stroke(ctx,points,toPixel);
}

function drawPulse(ctx,t,toPixel){
 // Retarded pulse envelopes move outward for the merger. The same field with
 // t reversed is ingoing during white-hole fission.
 for(let i=0;i<4;i++){
  const rad=(t-11.1-i*.65)*2.05;
  if(rad<=0||rad>15)continue;
  const opacity=.48*smooth(rad*.7)*(1-smooth((rad-5)/10));
  ctx.strokeStyle='rgba(109,190,229,'+opacity+')';
  ctx.lineWidth=1.3;
  const points=[];
  for(let k=0;k<=88;k++){
   const a=TAU*k/88;
   points.push(projected(rad*Math.cos(a),rad*Math.sin(a),.10*Math.cos(2*a)));
  }
  stroke(ctx,points,toPixel);
 }
}

function glyph(ctx,center,radius,white,spin,t,axial,weight,scale){
 if(weight<.005)return;
 ctx.save();ctx.globalAlpha*=weight;
 const [x,y]=center;
 const glow=ctx.createRadialGradient(x,y,.1*radius,x,y,radius*1.65);
 glow.addColorStop(0,white?'#effaff':'#02070b');glow.addColorStop(.60,white?'#b0e8f5':'#07101a');
 glow.addColorStop(.63,white?'rgba(159,232,255,.8)':'rgba(140,185,217,.9)');
 glow.addColorStop(1,'rgba(103,176,212,0)');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,radius*1.65,0,TAU);ctx.fill();
 ctx.fillStyle=white?'#daeff2':'#03070c';ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();
 // Spin markers revolve about the collision axis in the head-on experiment
 // and about the orbital normal in the inspiral experiment.
 if(Math.abs(spin)>.001){
  const ellipse=a=>{
   const i=Math.cos(a)*radius*1.27,j=Math.sin(a)*radius*1.27;
   return axial?[x+.24*i,y+.58*i-.81*j]:[x+i+.24*j,y+.58*j-.11*i];
  };
  const sign=Math.sign(spin);
  ctx.strokeStyle=white?'#61b8d2':'#e9b378';ctx.lineWidth=Math.max(1.3,scale*.046);
  const angle=TAU*.17+t*spin*1.7;
  const arc=[];
  for(let k=0;k<=28;k++)arc.push(ellipse(angle-sign*(28-k)*.07));
  stroke(ctx,arc,p=>p);
  const tip=ellipse(angle),back=ellipse(angle-.035*sign),dx=tip[0]-back[0],dy=tip[1]-back[1],len=Math.hypot(dx,dy)||1;
  const ux=dx/len,uy=dy/len,l=Math.max(3,radius*.26);
  ctx.beginPath();ctx.moveTo(...tip);ctx.lineTo(tip[0]-ux*l-uy*l*.45,tip[1]-uy*l+ux*l*.45);
  ctx.lineTo(tip[0]-ux*l+uy*l*.45,tip[1]-uy*l-ux*l*.45);ctx.closePath();ctx.fillStyle=ctx.strokeStyle;ctx.fill();
 }
 ctx.restore();
}

function paint(study,ctx,w,h,time,params){
 const state=collisionState(study,time,params);
 ctx.save();
 ctx.fillStyle='#07121c';ctx.fillRect(0,0,w,h);
 const ox=w/2,oy=h*.45,scale=Math.max(.1,Math.min(w/20,h/13));
 const pixel=([x,y])=>[ox+x*scale,oy+y*scale];
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,h*.77);ctx.clip();
 drawGrid(ctx,state,pixel);if(!state.uncertain)drawPulse(ctx,state.t,pixel);
 for(let i=0;i<2;i++)drawPath(ctx,state,study,i===0?-1:1,pixel);
 const clock=study.fission?state.clock:state.t;
 for(let i=0;i<2;i++){
  const p=state.positions[i],spin=i?state.spin2:state.spin1,white=study.fission||study.pair==='white'||study.pair==='mixed'&&i===1;
  glyph(ctx,pixel(projected(...p)),scale*1.10,white,spin,clock,!study.spiral,1-state.single,scale);
 }
 glyph(ctx,pixel([0,0]),scale*1.75,study.fission,state.remnant||0,clock,!study.spiral,state.single,scale);
 ctx.restore();
 const font=Math.max(9,Math.min(14,w/38,h/25)),left=Math.max(12,w*.044);
 const bottom=h*.775;
 ctx.fillStyle='#091725';ctx.fillRect(0,bottom,w,h-bottom);
 ctx.strokeStyle='#314b5a';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(left,bottom+.5);ctx.lineTo(w-left,bottom+.5);ctx.stroke();
 ctx.fillStyle='#d7ebf4';ctx.font='600 '+font+'px system-ui';ctx.textBaseline='middle';
 const outcome=state.uncertain?'Closest approach':study.fission?'White-hole fission':study.spiral?'Binary inspiral':'Axial collision';
 const label=state.t<CONTACT&&state.uncertain?'Approach':outcome;
 ctx.fillText(label+'   ·   χ₁ '+signed(state.spin1)+'   χ₂ '+signed(state.spin2),left,bottom+h*.040);
 ctx.fillStyle='#abc6d5';ctx.font=font+'px system-ui';
 ctx.fillText((study.fission?'Daughters S/M² ':'Initial S/M² ')+signed(state.spinSum)+'     L/M² '+(study.spiral?'≈ ':'')+signed(state.orbital),left,bottom+h*.103);
 const final=state.uncertain?'Evolution ends at closest approach':study.fission?'Initial white hole   χ ≈ '+signed(state.remnant):state.remnant===0?'Remnant    Schwarzschild   χ = 0':'Remnant    Kerr   χ ≈ '+signed(state.remnant);
 ctx.fillStyle='#e2bd8f';ctx.fillText(final,left,bottom+h*.166);
 ctx.restore();
}

const kinds=[
 {pair:'black',name:'Black holes'},
 {pair:'white',name:'White holes'},
 {pair:'mixed',name:'Black and white holes'}
];
const definitions=[];
for(const {pair,name} of kinds){
 for(const spiral of [false,true]){
  for(const opposite of [false,true]){
   let id=pair+'-holes-'+(spiral?'spiral':'head-on')+'-'+(opposite?'opposite':'parallel');
   if(spiral&&!opposite&&pair==='black')id='merger';
   if(spiral&&!opposite&&pair==='mixed')id='mixed-merger';
   const title=name+' — '+(spiral?'spiral':'head-on')+', '+(opposite?'opposite':'parallel')+' spins';
   const description='Equal component masses and spin magnitudes. '+(spiral?'The spin axes lie along the orbital normal. Orbital angular momentum uses the Newtonian starting estimate at separation 15 M. ':'Both spin axes lie along the collision line. The initial orbital angular momentum is zero. ')+(pair!=='black'?'Both masses are positive. This prescribed trajectory stops at a finite gap. The horizon glyphs distinguish incoming and outgoing causal boundaries.':spiral?'The remnant spin uses the Barausse–Rezzolla aligned-spin fit. Pulse rings indicate wave travel.':'The axial angular momenta add. The remnant estimate uses the sum of the initial masses, neglecting radiated energy. Equal opposing spins cancel by symmetry. Pulse rings indicate wave travel.');
   definitions.push({id,title,subtitle:pair==='black'?'Orbital and spin angular momentum':'Hypothetical two-horizon encounter',description,model:pair==='black'?'Prescribed trajectory':'Hypothetical encounter',pair,spiral,opposite,fission:false});
  }
 }
}
definitions.push({id:'white-hole-fission',title:'One white hole splitting into two',subtitle:'Time reversal of a head-on merger',model:'Time-reversed trajectory',pair:'white',spiral:false,opposite:false,fission:true,description:'The axial black-hole merger is played in reverse with the signs of both spins reversed. An incoming pulse converges as one white-hole marker separates into two. The initial spin estimate neglects radiated energy.'});
export const COLLISION_STUDIES=definitions.map(study=>({...study,duration:DURATION,
 controls:[{key:'spin',label:'Component spin χ',min:0,max:.9,step:.05,value:.8}],
 sourceUrl:study.fission?source.fission:study.pair==='black'&&study.spiral?source.spin:null,
 sourceTitle:study.fission?'Gómez et al. · A white-hole fission calculation':study.pair==='black'&&study.spiral?'Binary remnant spin':null,
 draw(ctx,w,h,time,params={}){paint(study,ctx,w,h,time,params);}
}));
