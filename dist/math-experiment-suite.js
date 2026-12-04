import { observedGuide, renderHypotheses } from './math-partitions.js';
import { renderMathGuide, renderWormholeGuide } from './math.js';
import { renderRelativityGuide } from './relativity-math.js';
import { renderWarpGuide } from './warp-math.js';
import { GEOMETRY_STUDIES } from './geometry-suite.js';
import { STUDY_NOTES, STUDY_EVIDENCE } from './math-study-notes.js';
import { APPLE_STUDY } from './math-apple.js';
import { BLACKHOLE_DEMOS } from './math-blackhole-demos.js';
import { RELATIVITY_DEMOS } from './math-relativity-demos.js';
import { FIELD_DEMOS } from './math-field-demos.js';
import { mountNotebook } from './math-animation-ui.js';
import { STUDY_CHAPTERS, partitionedChapters, hypotheticalChapters, studyHome } from './math-curriculum.js';

const studies=[APPLE_STUDY,...GEOMETRY_STUDIES].map(study=>({...study,...STUDY_NOTES[study.id],
 evidence:STUDY_EVIDENCE[study.id],staticFigure:study.visual==='diagram'}));
const byId=new Map(studies.map(s=>[s.id,s]));
const notebooks={hypotheses:[...BLACKHOLE_DEMOS,...RELATIVITY_DEMOS].filter(d=>hypotheticalChapters.includes(d.sectionId)),relativity:RELATIVITY_DEMOS,blackholes:BLACKHOLE_DEMOS,
 warp:FIELD_DEMOS.filter(d=>d.notebook==='warp'),bridge:FIELD_DEMOS.filter(d=>d.notebook==='bridge')};
const guides={relativity:renderRelativityGuide,blackholes:renderMathGuide,warp:renderWarpGuide,bridge:renderWormholeGuide,hypotheses:renderHypotheses};
export const MATH_EXPERIMENTS={studies,notebooks,
 renderGuide(container,subject){
  if(subject==='relativity'||subject==='blackholes')observedGuide(container,guides[subject]);
  else guides[subject](container);
 },
 attach(container,subject,id,partitioned=false){const demos=notebooks[subject].filter(d=>!partitioned||!d.reuse||subject==='hypotheses'||studyHome(d.reuse)?.[0]!=='hypotheses');mountNotebook(container,demos,byId,(partitioned?partitionedChapters:STUDY_CHAPTERS).filter(row=>row[0]===subject),id);}
};
