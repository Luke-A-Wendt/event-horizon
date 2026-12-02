// Inline notebook figures. Length and time use G = c = M = 1 wherever marked.
const TAU = 2 * Math.PI;
const ink = '#deedf5', muted = '#9ab1c3', blue = '#78d8ee', gold = '#ffc585', rose = '#eb94a4', grid = '#2c4658';
const control = (key, label, min, max, step, value) => ({ key, label, min, max, step, value });
const reuse = (sectionId, id) => ({ sectionId, reuse: id });
function line(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function circle(c, x, y, r, color, fill = false, width = 1) {
  c.beginPath(); c.arc(x,y,r,0,TAU);
  if (fill) { c.fillStyle = color; c.fill(); }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
}
function label(c, x, y, value, color = ink, align = 'center', size = 12) {
  c.font = '500 '+size+'px system-ui, sans-serif'; c.textAlign = align;
  c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(value,x,y);
}
function figure(sectionId, id, title, description, controls, paint) {
  return { sectionId, id, title, subtitle: title, model: 'Interactive calculation', description, controls, duration: 12,
    draw(c,w,h,time,p) {
      // Fixed design coordinates keep narrow screens legible without distorting circles.
      c.fillStyle = '#09131e'; c.fillRect(0,0,w,h);
      const scale = Math.min(w/340,h/196);
      if (scale <= 0) return;
      c.save(); c.translate(w/2-170*scale,h/2-98*scale); c.scale(scale,scale);
      try { paint(c,time,p); } finally { c.restore(); }
    }
  };
}
function clock(c,x,y,r,seconds,color,name) {
  circle(c,x,y,r,color);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    line(c,[[x+(r-4)*Math.sin(a),y-(r-4)*Math.cos(a)],[x+r*Math.sin(a),y-r*Math.cos(a)]],grid);
  }
  const a=TAU*seconds/12;
  line(c,[[x,y],[x+(r-7)*Math.sin(a),y-(r-7)*Math.cos(a)]],color,2);
  circle(c,x,y,2,color,true); label(c,x,y+r+13,name,color);
  label(c,x,y+r+30,seconds.toFixed(2)+' s',ink);
}
function radialRays(whiteHole) {
  return (c,t,p)=>{
    // Horizon-penetrating PG coordinates, plotted in units of the Schwarzschild radius.
    const x = r => 24+88*r, y = u => 155-44*u;
    line(c,[[x(1),18],[x(1),159]],gold);
    label(c,x(1),175,'Horizon',gold);
    line(c,[[x(0),157],[320,157]],grid);
    label(c,315,175,'Radius →',muted,'right');
    label(c,15,12,'Time ↑',muted,'left');
    for(const [sign,color] of [[1,blue],[-1,rose]]){
      let r=p.r, elapsed=0;
      const speed=v=>(whiteHole?1:-1)/Math.sqrt(Math.max(.02,v))+sign;
      const points=[[x(r),y(0)]];
      const steps=Math.floor(t/12*305);
      for(let i=0;i<steps;i++){
        // Midpoint integration. End the trajectory at the chart boundary.
        const dt=.01, next=r+dt*speed(r+.5*dt*speed(r));
        if(next<.035 || next>3.3) break;
        elapsed+=dt; r=next; points.push([x(r),y(elapsed)]);
      }
      line(c,points,color,2); circle(c,x(r),y(elapsed),3,color,true);
    }
    circle(c,x(p.r),y(0),3,ink,true);
    label(c,300,14,'Outward aim',blue,'right',11);
    label(c,300,29,'Inward aim',rose,'right',11);
  };
}
const clocks=figure('math-section-02','static-clock-rate','Two clocks outside a Schwarzschild hole',
  'A supported clock held at radius r accumulates √(1 − 2M/r) seconds per second on the distant clock. Moving it closer to the horizon makes the difference visible.',[
  control('r','Supported clock radius (M)',2.05,20,.05,4)],
  (c,t,{r})=>{clock(c,90,76,43,t,blue,'Distant clock');clock(c,250,76,43,t*Math.sqrt(1-2/r),gold,'Supported clock');label(c,170,175,'Local rate  '+Math.sqrt(1-2/r).toFixed(3)+' × distant rate',muted);});
const gridLight=figure('model-notes','ray-and-grid','Light crossing an infalling grid',
  'Ingoing Painlevé–Gullstrand coordinates give radial light speeds dr/dt = −√(2M/r) ± 1. Emit two light pulses at one event and follow the radial directions on the time–radius diagram.',[
  control('r','Emission radius (horizon radii)',1.03,2.5,.01,1.35)],radialRays(false));
const white=figure('math-section-08','white-radial-rays','Light inside a white-hole horizon',
  'The time-reversed Painlevé–Gullstrand chart has dr/dt = +√(2M/r) ± 1. Inside the past horizon even a future light ray aimed inward initially moves to larger areal radius. The outgoing ray can escape to the exterior.',[
  control('r','Emission radius (horizon radii)',.3,.95,.01,.62)],radialRays(true));
const interior=figure('math-section-interior','interior-radial-rays','Where can a signal go inside?',
  'Inside a Schwarzschild future horizon even outward-aimed light proceeds toward smaller radius. In the regular ingoing Painlevé–Gullstrand chart the two slopes are dr/dt = −√(2M/r) ± 1. The curves end as they approach the singularity.',[
  control('r','Emission radius (horizon radii)',.35,.99,.01,.83)],radialRays(false));
const lens=figure('math-section-weak','weak-field-deflection','Bending a grazing ray',
  'The leading weak-field deflection is α ≈ 4GM/(bc²). A thin-lens sketch joins the incoming and outgoing asymptotes at the lens plane. The plotted angle is enlarged by ten so that the change is visible.',[
  control('b','Impact parameter (GM/c²)',60,160,1,90)],
  (c,t,{b})=>{
    const y=123-b*.4,angle=10*4/b;
    circle(c,160,123,11,gold,true);line(c,[[160,35],[160,148]],grid);line(c,[[12,y],[326,y]],grid);
    const pos=x=>[x,y+(x>160?(x-160)*Math.tan(angle):0)];
    line(c,[pos(12),pos(160),pos(326)],blue,2);circle(c,...pos(12+314*t/12),4,ink,true);
    label(c,14,18,'Thin-lens ray',blue,'left');label(c,170,178,'Physical deflection  '+(4/b*180/Math.PI).toFixed(2)+'°',gold);
  });
const collapse=figure('math-section-stellar','contraction-angular-momentum','Why a contracting star spins up',
  'A uniformly contracting sphere of fixed mass conserves angular momentum when no torque acts. Its moment of inertia scales as R², so ω = ω₀(R₀/R)². Follow the same surface marker throughout contraction.',[
  control('f','Final / initial radius',.3,.85,.05,.5)],
  (c,t,{f})=>{
    const u=t/12,R=1-(1-f)*u,angle=TAU*1.5*u/R,x=106,y=95,k=69;
    circle(c,x,y,k,grid);circle(c,x,y,k*R,'#734a34',true);circle(c,x,y,k*R,gold);
    const ex=x+k*R*Math.cos(angle),ey=y+k*R*Math.sin(angle);
    line(c,[[x,y],[ex,ey]],gold);circle(c,ex,ey,4,ink,true);
    label(c,204,60,'Radius / initial',muted,'left');label(c,204,79,R.toFixed(2),blue,'left',18);
    label(c,204,109,'Spin / initial',muted,'left');label(c,204,129,(1/(R*R)).toFixed(2)+'×',gold,'left',18);
    label(c,170,180,'Torque-free contraction',muted);
  });
const flight=figure('math-section-flight','cruise-proper-time','Proper time on a coasting ship',
  'Flat spacetime at constant speed v gives Δτ = Δt √(1 − v²/c²). Each dial shows elapsed time between the same departure and current ship event, using the reference frame’s coordinate time and the ship’s own clock.',[
  control('v','Cruise speed (fraction of c)',0,.99,.01,.8)],
  (c,t,{v})=>{clock(c,90,76,43,t,blue,'Reference frame');clock(c,250,76,43,t*Math.sqrt(1-v*v),gold,'Ship clock');label(c,170,176,'Lorentz factor  γ = '+(1/Math.sqrt(1-v*v)).toFixed(2),muted);});
const cylinder=figure('math-section-cylinder','rotating-habitat','Why the habitat floor feels heavy',
  'This end-on inertial view tracks a floor marker on a 720 km cylinder. Its velocity points along the tangent and its acceleration points toward the axis. Arrows show directions. At a 28.4 minute period the floor supplies about one Earth gravity. Playback compresses time.',[
  control('period','Rotation period (minutes)',20,60,.2,28.4)],
  (c,t,{period})=>{
    const x=106,y=98,r=66,a=TAU*t/12*28.4/period;
    circle(c,x,y,r,muted,false,3);
    for(let i=0;i<16;i++){
      const v=a+TAU*i/16,cs=Math.cos(v),sn=Math.sin(v);
      line(c,[[x+(r-7)*cs,y+(r-7)*sn],[x+r*cs,y+r*sn]],muted);
    }
    const dx=Math.cos(a),dy=Math.sin(a),px=x+r*dx,py=y+r*dy;
    function arrow(ax,ay,color){const hx=px+ax,hy=py+ay;line(c,[[px,py],[hx,hy]],color,2);line(c,[[hx-ax*.2-ay*.11,hy-ay*.2+ax*.11],[hx,hy],[hx-ax*.2+ay*.11,hy-ay*.2-ax*.11]],color,2);}
    arrow(-34*dy,34*dx,blue);arrow(-40*dx,-40*dy,gold);circle(c,px,py,4,ink,true);
    label(c,202,68,'Tangential velocity',blue,'left');label(c,202,90,'Inward acceleration',gold,'left');
    label(c,202,125,(720000*(TAU/(period*60))**2/9.80665).toFixed(2)+' g',ink,'left',19);
  });
const habitat=figure('math-section-habitat','shell-temperature','Radiating the same luminosity from a larger shell',
  'An ideal complete shell reradiating one solar luminosity outward has T = [L☉/(4πσr²)]¼. The moving packets trace starlight to the shell; their flight is compressed for display. A larger radiating area lowers the effective temperature.',[
  control('au','Shell radius (AU)',.25,2,.05,1)],
  (c,t,{au})=>{
    const x=98,y=98,r=au*34+9;
    circle(c,x,y,r,blue,false,2);circle(c,x,y,6,gold,true);
    for(let i=0;i<18;i++){const a=TAU*i/18,d=6+(r-6)*((t/3+i*.307)%1);circle(c,x+d*Math.cos(a),y+d*Math.sin(a),1.6,gold,true);}
    label(c,193,65,'Shell radius',muted,'left');label(c,193,86,au.toFixed(2)+' AU',blue,'left',18);
    label(c,193,116,'Effective temperature',muted,'left');label(c,193,138,Math.round(393.62/Math.sqrt(au))+' K',gold,'left',18);
    label(c,170,181,'One solar luminosity emitted outward',muted);
  });
const catalog=figure('math-section-catalog','catalog-orbital-phases','An orbital period does not set today’s position',
  'Earth and Mars follow circular illustrative orbits with mean radii of 1 and 1.524 AU and periods of 365.256 and 686.980 days. The slider changes only Mars’s starting phase. Mean orbital data alone do not identify the current sky position.',[
  control('phase','Mars starting phase (degrees)',0,360,1,96)],
  (c,t,{phase})=>{
    const x=108,y=95,s=44,days=t/12*365.256*2;
    circle(c,x,y,5,gold,true);
    for(const [r,period,offset,color] of [[1,365.256,0,blue],[1.524,686.98,phase*Math.PI/180,rose]]){
      circle(c,x,y,s*r,grid);const a=TAU*days/period+offset;
      circle(c,x+s*r*Math.cos(a),y-s*r*Math.sin(a),4,color,true);
    }
    label(c,205,62,'Earth · 1.000 AU',blue,'left'); label(c,205,87,'Mars · 1.524 AU',rose,'left');
    label(c,205,129,'Day '+Math.floor(days),ink,'left',17);label(c,170,181,'Illustrative starting phases',muted);
  });
catalog.sourceUrl = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html';
catalog.sourceTitle = 'NASA · Mars and Earth orbital data';
export const BLACKHOLE_DEMOS = [
  clocks, reuse('math-spin','kerr-ergosphere'), reuse('math-section-04','kerr-orbit-comparison'),
  gridLight, reuse('math-section-06','tidal-stretching'), white,
  reuse('math-section-09','schwarzschild-bridge-slice'), lens, collapse, interior, flight,
  reuse('math-section-waves','gw-merger-waveform'), cylinder, habitat, catalog
];
