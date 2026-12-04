// High Picture materials. All coordinates are body-fixed. Use an angular
// footprint rather than screen-space derivatives inside nonuniform hit loops.
const starMaterial = `
float stillBodyPixel=0.004;
float stillResolved(float frequency){
 return 1.0-smoothstep(.22,.75,stillBodyPixel*frequency);
}

float stillGranules(vec3 p){
 // Nearest two jittered cell centres define irregular intergranular lanes.
 vec3 cell=floor(p),f=fract(p);float first=9.,second=9.;
 for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec3 d=vec3(float(x),float(y),float(z)),c=cell+d;
  vec3 jitter=vec3(hash3(c),hash3(c+vec3(21,8,7)),hash3(c+vec3(4,17,12)));
  vec3 offset=d+.23+.54*jitter-f;float r=dot(offset,offset);
  second=min(second,max(first,r));first=min(first,r);
 }
 // The thermal peak is rounded inside each cell; only a fraction of
 // boundaries cool into a distinct lane.
 return .44*exp(-1.55*first)+.56*smoothstep(0.,.53,sqrt(second)-sqrt(first));
}

vec3 stillPhotosphere(vec3 light,vec3 p,float mu,float style,float spots){
 // Cooler dark lanes separate hot rising cells. Limb darkening depends on
 // wavelength; the existing class tint and compact-star transfer still apply.
 float scale=style>6.5&&style<7.5?9.:style>.5&&style<1.5?23.:76.;
 float resolved=stillResolved(scale);
 float lanes=.53;
 if(resolved>.001){
  vec3 advected=p*scale+.53*vec3(noise(p*6.),noise(p*7.+11.),noise(p*8.+27.));
  lanes=mix(.53,stillGranules(advected),resolved);
 }
 float facula=noise(p*8.+13.),flow=noise(p*19.+3.);
 float gain=.89+(.48+.36*facula)*(lanes-.50)+.48*(facula-.5)+.40*(flow-.5)*stillResolved(19.);
 vec3 temperature=vec3(1.,.94+.12*flow,.82+.36*flow);
 light*=temperature;
 vec3 limb=1.-vec3(.47,.59,.71)*(1.-pow(clamp(mu,0.,1.),.76));
 float plage=smoothstep(.20,.70,spots)*(1.-smoothstep(.7,1.,spots));
 return light*gain*limb+light*vec3(1.1,.83,.62)*(.16*plage*(1.-.6*mu));
}
`;

const stillCorona = `
 // Integrate emission only along the visible chord. A photosphere or
 // foreground hit cuts that chord short. Filaments diverge with radius.
 vec3 closest=cross(rd,cross(ro,rd));
 float impact2=dot(closest,closest),edge=2.7;
 if(impact2>=edge*edge)return vec3(0);
 float halfChord=sqrt(edge*edge-impact2),eye=dot(ro,rd);
 float lo=max(-halfChord,eye),hi=min(halfChord,eye+maximum);
 if(impact2<1.&&eye<0.)hi=min(hi,-sqrt(1.-impact2));
 if(hi<=lo)return vec3(0);
 vec3 glow=vec3(0);float ds=(hi-lo)/12.;
 for(int i=0;i<12;i++){
  vec3 q=closest+rd*(lo+(float(i)+.5)*ds);float radius=length(q);
  vec3 n=q/max(.0001,radius);float h=max(0.,radius-1.);
  n.xz=rot(uStellarTime*.009*properties.w)*n.xz;
  float canopy=noise(n*5.+vec3(7.,-2.,5.)),crossField=noise(n*14.+canopy*2.);
  float streamer=smoothstep(.31,.80,.58*canopy+.42*crossField);
  float plume=exp(-h/(.075+.19*streamer))*streamer;
  // Closed magnetic arches reach varying heights over adjacent active
  // regions. Break the ribbons with a second, nonperiodic surface field.
  float arch=.21*exp(-38.*(canopy-.60)*(canopy-.60));
  float arc=exp(-min(40.,pow(abs((h-arch)/(.018+.04*h)),2.)))*smoothstep(.46,.72,crossField);
  float envelope=1.-smoothstep(1.2,1.7,h);
  glow+=ds*envelope*(mix(tint,vec3(1.,.87,.74),.28)*(.45*plume+.060*exp(-h*2.8))
    +tint*vec3(1.30,.87,.69)*.69*arc*exp(-4.*h));
 }
 return glow*properties.z;
`;

const planetMaterial = `

float stillGiantFlow(vec3 n){
 // Latitude-dependent rotation shears a continuous spherical noise field.
 float shear=.32*sin(8.*n.y+1.7*noise(n*3.))+.045*sin(27.*n.y);
 vec3 p=n;p.xz=rot(shear)*p.xz;
 float bank=noise(p*vec3(12.,31.,12.)+vec3(4,0,9));
 p.xz=rot((bank-.5)*.18)*p.xz;
 float filaments=noise(p*vec3(38.,110.,38.)+3.*bank);
 return (bank-.5)*stillResolved(31.)+.60*(filaments-.5)*stillResolved(110.);
}
`;

const sunlightColumn = `
   // Follow the solar ray through the curved shell. Aerosols settle more
   // rapidly than molecules, so the low horizon is warmer and the tenuous
   // high limb scatters mostly blue on Earth. Airless profiles never enter.
   float solarCos=dot(normal,sun),zenith=r*solarCos;
   float sunlit=smoothstep(-.005,.005,solarCos+sqrt(max(0.,1.-1./(r*r))));
   float toTop=(outer*outer-r*r)/max(.000001,sqrt(max(0.,outer*outer-r*r+zenith*zenith))+zenith);
   float gasSun=0.,dustSun=0.;
   if(sunlit>.0001){
    for(int s=0;s<6;s++){
     float t=(float(s)+.5)/6.,d=toTop*t*t;
     float height=max(0.,sqrt(max(0.,r*r+d*(2.*zenith+d)))-1.);
     float weight=toTop*(2.*t/6.);
     gasSun+=weight*exp(-height/H);dustSun+=weight*exp(-height/(.40*H));
    }
   }
   vec3 illumination=exp(-densityScale/H*(.105*tint*gasSun+vec3(.055)*dustSun));
`;

export function enhanceWorlds(source,features={}){
 if(features.photo===false||!source.includes('uniform float uPhotoDetail;'))return source;
 // Keep the stars compact and give the detector response smooth wings. The
 // warp-trail and false-colour paths keep their original profiles.
 source=source.replace('float halo=exp(-length(q)*22.0)*.10;',`float halo=exp(-length(q)*22.0)*.10;
   if(uSpectrum==0){
    float intrinsic=max(.017,rad*.63),sigma2=intrinsic*intrinsic+pix*pix*.18;
    float rr=dot(q,q),core=exp(-.5*rr/sigma2);
    star=1.65*intrinsic*intrinsic/sigma2*core;
    halo=.075/(1.+rr/(3.2*sigma2))/(1.+rr/(3.2*sigma2));
    vec2 edgeDist=min(fract(p),1.-fract(p));
    float softEdge=smoothstep(0.,.018,min(edgeDist.x,edgeDist.y));
    star*=softEdge;halo*=softEdge;
   }`);
 if(!source.includes('vec3 bodySurface('))return source;
 if(source.includes('vec3 coronaRay(')){
  source=source.replace('vec3 point=ro+rd*t;float loops=',`if(uSpectrum==0){${stillCorona}}
 vec3 point=ro+rd*t;float loops=`);
 }
 source=source.replace('vec3 bodySurface(',starMaterial+'\nvec3 bodySurface(');
 if(!source.includes('resolvedEmission=opticalPhotosphere('))source=source.replace('return stellarSpectrum(emission,grain,properties.x)',`if(uSpectrum==0)emission=stillPhotosphere(emission,n,clamp(dot(normal,-rd),0.,1.),properties.x,spots);
  return stellarSpectrum(emission,grain,properties.x)`);
 source=source.replace('return c*(.70+.30*sqrt(max(0.,dot(normal,-rd))))*(1.-.76*spot);',
  'return stillPhotosphere(c,n,clamp(dot(normal,-rd),0.,1.),properties.x,spot)*(1.-.76*spot);');
 // The live, inspection and gate paths measure their own pixel in radii.
 if(source.includes('float bodyPixelFootprint=')){
  source=source.replace('float stillBodyPixel=0.004;', '#define stillBodyPixel bodyPixelFootprint');
 }
 source=source.replace('resolvedEmission=opticalPhotosphere(n,tint,properties.x,properties.y,mu);',`resolvedEmission=opticalPhotosphere(n,tint,properties.x,properties.y,mu);
   if(abs(properties.x-3.)>.5&&abs(properties.x-6.)>.5){
    float scale=abs(properties.x-7.)<.5||abs(properties.x-1.)<.5?48.:300.;
    float resolved=stillResolved(scale);
    if(resolved>.001){
     float detail=stillGranules(n*scale+.45*vec3(noise(n*21.),noise(n*17.+3.),noise(n*19.+9.)));
     resolvedEmission*=1.+.42*resolved*(detail-.45);
    }
   }`);

 if(source.includes('vec3 namedPlanetSurface(')){
  source=source.replace('vec3 namedPlanetSurface(',planetMaterial+'\nvec3 namedPlanetSurface(');
  source=source.replace('vec2 weather=earthWeather(n);',`vec2 weather=earthWeather(n);
  if(uSpectrum==0){
   vec3 sunLocal=planetFrame(lightDirection,profile);
   vec3 tangent=sunLocal-n*dot(n,sunLocal);
   // Displace the cloud deck's shadow sunward on the receiving ground.
   // A second adjacent sample supplies directional relief to cumulus tops.
   // High, sheared cirrus cross the puffier lower decks.
   float shear=.083*sin(n.y*12.+3.*noise(n*5.));
   vec3 cirrusP=n;cirrusP.xz=rot(shear)*cirrusP.xz;
   float curls=noise(cirrusP*vec3(19.,47.,19.)+2.8*noise(n*9.));
   float cirrus=smoothstep(.48,.73,curls)*smoothstep(.40,.69,noise(n*7.+6.));
   float coarse=weather.x;
   float cloudRibs=noise(n*133.+vec3(2.*curls,3.*noise(n*29.),0.));
   float billow=smoothstep(.02,.94,coarse+.26*(cloudRibs-.50)*stillResolved(133.));
   weather.x=clamp(billow+.34*cirrus*(1.-billow),0.,1.);
   float slope=max(.12,dot(normal,lightDirection));
   vec2 shadow=earthWeather(unit(n+tangent*(.0035/slope)));
   vec2 facing=earthWeather(unit(n+tangent*.004));
   float lit=smoothstep(-.02,.13,dot(normal,lightDirection));
   base*=1.-.57*shadow.x*lit*stillResolved(65.);
   weather.y=clamp(.44+1.65*(weather.y-.48)+1.65*(coarse-facing.x)*stillResolved(100.)+.31*(cloudRibs-.5)*stillResolved(133.),0.,1.);
  }`);
  source=source.replace('smoothstep(.13,.91,weather.x)*.74+.26*weather.y',
   'clamp(.40*smoothstep(.11,.91,weather.x)+.74*weather.y,0.,1.)');
  source=source.replace('float diffuse=.028+light*.98;',`if(uSpectrum==0&&((id>3.5&&id<6.5)||(id>7.5&&id<9.5)||abs(id-26.)<.1)){
   float flow=stillGiantFlow(n);base*=1.+flow*(id==4.||id==26.?.29:.15);
  }
  float diffuse=.028+light*.98;
  if(uSpectrum==0&&atmosphere==0.&&abs(id-25.)>.1){
   // Particulate regolith mixes Lambert and Lommel–Seeliger scattering.
   float mu=max(0.,dot(normal,-rd));
   float phase=clamp(dot(lightDirection,-rd),-1.,1.);
   float backscatter=.10*exp(-sqrt(max(0.,1.-phase))/.13);
   diffuse=.018+mix(light,light/max(.04,light+mu),.42)*(1.+backscatter);
  }`);
 }
 if(source.includes('void photoAtmosphere(')){
  const start=source.indexOf('float ds=(hi-lo)/8.0;');
  const end=source.indexOf('// Weak gradient-index optics:',start);
  if(start>=0&&end>start){
   const atmosphere=source.slice(start,end).replace('(hi-lo)/8.0','(hi-lo)/20.0').replace('k<8','k<20')
    .replace(/float solarCos=[\s\S]*?vec3 illumination=[^;]*;/,sunlightColumn)
    .replace('.11*aerosol*mix(tint,vec3(1),.72)', '.14*aerosol*exp(-1.5*max(0.,r-1.)/H)*mix(tint,vec3(1),.82)');
   source=source.slice(0,start)+atmosphere+source.slice(end);
  }
 }
 return source;
}
