// One home for each complete lesson. Cross-references use the same stable ID.
export const STUDY_CHAPTERS=[
 ['relativity','rel-03',['rindler-horizon']],
 ['relativity','rel-04',['newton-einstein-apple']],
 ['relativity','rel-06',['tidal-stretching','cosmic-string-lensing']],
 ['relativity','rel-07',['flrw-expansion','de-sitter-horizon']],
 ['blackholes','math-section-02',['photon-sphere','charged-black-hole']],
 ['blackholes','math-spin',['kerr-ergosphere','kerr-orbit-comparison']],
 ['blackholes','math-section-04',['isco-stability','black-holes-head-on-parallel','black-holes-head-on-opposite','merger','black-holes-spiral-opposite']],
 ['blackholes','math-section-08',['white-hole-fission','white-holes-head-on-parallel','white-holes-head-on-opposite','white-holes-spiral-parallel','white-holes-spiral-opposite','mixed-holes-head-on-parallel','mixed-holes-head-on-opposite','mixed-merger','mixed-holes-spiral-opposite']],
 ['blackholes','math-section-waves',['gw-plus','gw-cross','gw-circular','gw-merger-waveform','gw-memory']],
 ['bridge','math-section-wh-01',['schwarzschild-bridge-slice']],
 ['bridge','math-section-wh-02',['wormhole-light-travel']],
 ['bridge','math-section-wh-composite',['nearby-wormhole-mouths','two-bridges-approach']]
];
export function studyHome(id){return partitionedChapters.find(([, ,ids])=>ids.includes(id));}

export const hypotheticalChapters=['rel-11','rel-12','math-section-08','math-section-09','math-section-interior','math-section-flight','math-section-cylinder','math-section-power','math-section-habitat'];
const predictions=['rindler-horizon','cosmic-string-lensing','de-sitter-horizon','charged-black-hole','gw-memory','kerr-ergosphere','black-holes-head-on-parallel','black-holes-head-on-opposite'];
export const partitionedChapters=STUDY_CHAPTERS.flatMap(([subject,anchor,ids])=>{
 if(hypotheticalChapters.includes(anchor))return [['hypotheses',anchor,ids]];
 const observed=ids.filter(id=>!predictions.includes(id)),models=ids.filter(id=>predictions.includes(id));
 return [...(observed.length?[[subject,anchor,observed]]:[]),...(models.length?[['hypotheses','hyp-predictions',models]]:[])];
});
