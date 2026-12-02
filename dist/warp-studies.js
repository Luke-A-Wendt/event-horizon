// Older shared links and saved studies use the original route.
export function warpStudyId(id){
 if(id==='enterprise-warp-orbit')return 'warp-orbit';
 if(id==='enterprise-warp-excursion')return 'warp-excursion';
 return id;
}
