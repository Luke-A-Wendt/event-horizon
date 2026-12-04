// Optical photosphere in body-fixed coordinates; the compact-star transfer
// and other spectral bands are evaluated separately by the ray tracer.
export const STELLAR_SURFACE_GLSL=`
float convectionCell(vec3 p){
 // Distances to the nearest two sites of two interleaved cubic lattices.
 // Their difference vanishes along shared convection lanes. Smooth domain
 // displacement breaks the lattice symmetry without sampling neighbour cells.
 vec3 a=fract(p+.5)-.5,b=fract(p)-.5;
 float da=dot(a,a),db=dot(b,b);
 vec3 v=abs(da<db?a:b);
 float lane=min(abs(da-db),1.-2.*max(v.x,max(v.y,v.z)));
 return .46*sqrt(clamp(2.4*lane,0.,1.))+.54*smoothstep(.005,.11,lane);
}
vec3 opticalPhotosphere(vec3 n,vec3 tint,float style,float activity,float mu){
 n.xz=rot(dot(tint,vec3(7.,11.,13.))+style*1.83+activity*4.)*n.xz;
 vec3 limb=1.-vec3(.49,.62,.74)*(1.-pow(mu,.78));
 if(abs(style-3.)<.5||abs(style-6.)<.5){
  // A magnetic thermal cap on the neutron star and a quieter white dwarf.
  float cap=pow(abs(dot(n,vec3(.36,.8,.48))),18.);
  float contrast=abs(style-3.)<.5?.78:.09;
  return tint*(2.6+contrast*(cap*3.-.24))*mix(vec3(1.),limb,.52);
 }
 bool giant=abs(style-1.)<.5||abs(style-7.)<.5;
 // A solar granule is much smaller than a starspot. The softer network
 // remains visible after individual bright upwellings become unresolved.
 vec3 eddy=vec3(noise(n*4.7+5.),noise(n*5.2-9.),noise(n*4.1+2.));
 float bulk=noise(n*(giant?2.8:11.)+1.8*eddy+4.);
 float convection=0.;
 if(giant){
  vec3 flow=n*3.1+2.1*eddy;
  float plume=noise(flow*1.7+.94*vec3(bulk,-bulk,eddy.x));
  float billow=noise(flow*4.3+1.7*plume);
  float grain=noise(n*31.+flow*2.+plume*1.8);
  convection=.91*(bulk-.5)+.67*(plume-.5)+.38*(billow-.5)+.18*(grain-.5)*(1.-smoothstep(.009,.025,bodyPixelFootprint));
 }else{
  float bank=noise(n*39.+eddy*3.);
  convection=.31*(bulk-.5)+.22*(bank-.5)*(1.-smoothstep(.008,.025,bodyPixelFootprint));
  float scale=abs(style-4.)<.5?76.:185.;
  float resolved=1.-smoothstep(.17,.68,bodyPixelFootprint*scale*1.65);
  if(resolved>.001){
   vec3 cell=n*scale;
   float warm=noise(cell*.60+1.9*bank);
   // A broken, turbulent downflow network and smoothly peaked, unequal
   // granule centres avoid painting the same outline around every cell.
   cell+=2.8*vec3(noise(cell*.28),noise(cell*.37+8.),noise(cell*.32+21.));
   float broad=convectionCell(cell),grain=noise(cell*1.83+vec3(2.,6.,9.));
   float fine=1.-smoothstep(.13,.44,bodyPixelFootprint*scale);
   convection+=resolved*((broad-.64)*(.12+.50*warm)+.42*(warm-.5)+fine*.14*(grain-.5));
  }
 }
 float spotScale=giant?2.1:6.7;
 vec3 flux=n*spotScale+1.7*eddy+vec3(7.3,1.8,2.2);
 float region=.76*noise(flux)+.24*noise(flux*3.15+1.4*eddy);
 if(style<.5)region-=.11*smoothstep(.50,.90,abs(n.y));
 float strength=clamp(activity,0.,1.),soft=min(.14,bodyPixelFootprint*2.4);
 float threshold=mix(.78,.63,strength);
 float penumbra=smoothstep(threshold-(giant?.16:.052)-soft,threshold+.027+soft,region);
 float umbra=smoothstep(threshold+(giant?.04:.015)-soft,threshold+(giant?.25:.07)+soft,region);
 float facula=smoothstep(threshold-.17,threshold-.045,region)*(1.-penumbra);
 float magnetic=(1.-exp(-7.*strength))*(1.-smoothstep(.04,.18,bodyPixelFootprint));
 float intensity=(1.+convection)*(1.-magnetic*(.39*penumbra+.45*umbra));
 intensity+=magnetic*facula*(.08+.32*(1.-mu));
 vec3 temperature=vec3(1.,1.+.18*convection,1.+.42*convection);
 return tint*temperature*limb*intensity*(abs(style-7.)<.5?1.65:2.65);
}
`;
