import { hypotheticalChapters } from './math-curriculum.js';
import { renderMathGuide } from './math.js';
import { renderRelativityGuide } from './relativity-math.js';

export function observedGuide(container,render){
 render(container);
 for(const id of hypotheticalChapters)container.querySelector('#'+id)?.remove();
 for(const item of container.querySelectorAll('.hypothesis-only,.hypothesis-reference'))item.remove();
}
export function renderHypotheses(container){
 container.innerHTML='<article class="math-guide"><details class="math-section" id="hyp-predictions"><summary>Ideal limits and unconfirmed predictions</summary><div class="math-section-body"><p>Each example identifies the assumptions needed to realize the predicted effect.</p></div></details></article>';
 const article=container.querySelector('article'),refs=document.createElement('ul');
 for(const render of [renderMathGuide,renderRelativityGuide]){
  const source=document.createElement('div');render(source);
  for(const id of hypotheticalChapters){const section=source.querySelector('#'+id);if(section)article.append(section);}
  for(const ref of source.querySelectorAll('.hypothesis-reference'))refs.append(ref);
 }
 const title=document.createElement('h3');title.textContent='References';article.append(title,refs);
}
