// Only the open, visible section can run a diagram clock.
function element(tag,className,text){
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(text)node.textContent=text;
 return node;
}
function button(text){
 const node=element('button','',text);
 node.setAttribute('type','button');
 return node;
}
const books=new WeakMap();
function book(container){
 if(books.has(container))return books.get(container);
 const state={player:null,plots:new Map()};
 const dialog=container.closest('dialog');
 function closePlayer(){state.player?.dispose();state.player=null;}
 // A player can be nested two levels deep. Closing either level releases it.
 container.addEventListener('toggle',event=>{
  const section=event.target;
  if(!section.open&&state.player&&section.contains(state.player.slot.host))closePlayer();
 },true);
 dialog.addEventListener('close',closePlayer);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)state.player?.pause();});
 state.show=(slot,study,auto=false)=>{
  if(state.player?.slot===slot)return;
  closePlayer();
  state.player=drawPlayer(slot,study,auto);
 };
 state.close=slot=>{if(state.player?.slot===slot)closePlayer();};
 books.set(container,state);return state;
}

function drawPlayer(slot,study,auto){
 const {host,launch}=slot;
 const figure=element('div','math-animation');
 figure.innerHTML='<div class="math-animation-plot"><canvas role="img"></canvas></div><div class="geo-clock"><button type="button" data-play aria-pressed="false">Play</button><input type="range" min="0" step="0.01" aria-label="Animation time"><output></output><button type="button" data-save>Save PNG</button></div><div class="geo-parameters"></div>';
 if(slot.caption)figure.prepend(element('p','math-figure-caption',study.description));
 host.append(figure);launch.hidden=true;
 const canvas=figure.querySelector('canvas'),play=figure.querySelector('[data-play]');
 const scrub=figure.querySelector('.geo-clock input'),elapsed=figure.querySelector('output');
 canvas.setAttribute('aria-label',study.description||study.title);
 if(study.staticFigure){play.remove();scrub.remove();elapsed.remove();}
 else scrub.setAttribute('max',String(study.duration));
 let time=slot.time||0,frame=0,last=null,playing=false,disposed=false;
 const params=slot.params;
 function draw(){
  if(disposed||!host.closest('dialog')?.open)return;
  const box=canvas.getBoundingClientRect(),w=box.width,h=box.height;
  if(w<1||h<1)return;
  const ratio=Math.min(2,window.devicePixelRatio||1),width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const c=canvas.getContext('2d');
  if(!c)return;
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);c.save();
  try{study.draw(c,w,h,time,params);}finally{c.restore();}
  scrub.value=time;elapsed.textContent=time.toFixed(1)+' s';
 }
 function setPlaying(next){
  playing=next;last=null;cancelAnimationFrame(frame);frame=0;
  play.textContent=next?'Pause':'Play';play.setAttribute('aria-pressed',String(next));
  if(next)frame=requestAnimationFrame(tick);
 }
 function tick(now){
  if(!playing||disposed)return;
  if(document.hidden||!host.closest('details')?.open||!host.closest('dialog')?.open){setPlaying(false);return;}
  if(last!==null)time=(time+Math.min(.12,(now-last)/1000))%study.duration;
  last=now;draw();frame=requestAnimationFrame(tick);
 }
 for(const control of study.controls||[]){
  const label=element('label'),slider=element('input'),value=element('output');
  slider.setAttribute('type','range');
  for(const key of ['min','max','step'])slider.setAttribute(key,String(control[key]));
  params[control.key]??=Number(control.value);
  slider.value=params[control.key];value.textContent=slider.value;
  label.append(element('span','',control.label),slider,value);
  figure.querySelector('.geo-parameters').append(label);
  slider.addEventListener('input',()=>{params[control.key]=Number(slider.value);value.textContent=slider.value;draw();});
 }
 play.addEventListener('click',()=>setPlaying(!playing));
 scrub.addEventListener('input',()=>{setPlaying(false);time=Number(scrub.value);draw();});
 figure.querySelector('[data-save]').addEventListener('click',()=>canvas.toBlob(blob=>{
  if(!blob)return;const link=element('a'),url=URL.createObjectURL(blob);
  link.download=study.id+'.png';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }));
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;
 resize?.observe(canvas);
 const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting&&playing)setPlaying(false);
 }):null;
 visibility?.observe(canvas);
 draw();if(auto&&!study.staticFigure)setPlaying(true);
 return {slot,pause:()=>setPlaying(false),dispose(){disposed=true;slot.time=time;setPlaying(false);resize?.disconnect();visibility?.disconnect();figure.remove();launch.hidden=false;}};
}
function mount(container,section,body,study,atStart){
 const state=book(container);
 if(state.plots.has(section))return state.plots.get(section);
 const host=element('div','math-animation-slot');
 const action=study.staticFigure?'Explore diagram':'Play animation';
 const launch=button(atStart?action+' · '+study.title:action);
 launch.setAttribute('aria-label',action+' · '+study.title);
 host.append(launch);body.append(host);
 const slot={host,launch,params:{},time:0,caption:atStart};
 launch.addEventListener('click',()=>state.show(slot,study,true));
 section.addEventListener('toggle',()=>{
  if(!section.open){state.close(slot);return;}
  if(!atStart&&container.closest('dialog').open)state.show(slot,study);
 });
 state.plots.set(section,slot);return slot;
}
function addNotes(body,study){
 const equation=study.equation||study.formula;
 if(equation)body.append(element('p','experiment-equation',equation));
 const paragraphs=study.paragraphs||(Array.isArray(study.writeup)?study.writeup:[study.writeup]);
 for(const text of paragraphs.filter(Boolean))body.append(element('p','',text));
 const links=element('div','experiment-links');
 const source=study.sourceUrl||study.sources?.[0];
 if(source){
  const a=element('a','',study.sourceTitle||'Scientific reference');
  a.href=source;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
 }
 const url=new URL(window.location.href);
 if(['https:','http:'].includes(url.protocol)){
  url.searchParams.delete('scene');url.searchParams.set('math',study.id);url.hash='';
  const a=element('a','','Link to this experiment');a.href=url.href;links.append(a);
 }
 body.append(links);
}

function addStudy(container,body,study){
 const section=element('details','experiment-section math-section');
 section.id='experiment-'+study.id;
 const summary=element('summary');
 const chevron=element('span','math-chevron','＋');chevron.setAttribute('aria-hidden','true');
 summary.append(element('span','',study.title),chevron);
 const lesson=element('div','math-section-body');
 const status=element('div','study-evidence');status.append(element('strong','',study.evidence.label),element('p','',study.evidence.condition));
 lesson.append(status,element('p','',study.description));
 addNotes(lesson,study);
 section.append(summary,lesson);body.append(section);
 mount(container,section,lesson,study,false);
}
export function mountNotebook(container,entries,byId,chapters,requested){
 const state=book(container);
 if(!state.attached){
  for(const def of entries){
   const area=container.querySelector('#'+def.sectionId);
   const body=area?.querySelector('.math-section-body,.warp-section-body');
   if(!body)continue;
   if(!def.reuse){mount(container,area,body,def,true);continue;}
   if(chapters.some(([,anchor,ids])=>anchor===def.sectionId&&ids.includes(def.reuse)))continue;
   const link=button(byId.get(def.reuse).title);
   link.className='study-reference';link.setAttribute('data-open-study',def.reuse);body.append(link);
  }
  for(const [,anchor,ids] of chapters){
   const chapter=container.querySelector('#'+anchor);
   const body=chapter.querySelector('.math-section-body,.warp-section-body');
   const shelf=body.querySelector('.chapter-examples')||element('div','chapter-examples');
   if(!shelf.querySelector('h4'))shelf.append(element('h4','','Worked examples'));
   for(const id of ids)addStudy(container,shelf,byId.get(id));
   body.append(shelf);
  }
  state.attached=true;
 }
 const target=requested&&container.querySelector('#experiment-'+requested);
 if(target){
  const chapter=target.parentNode.closest('details');
  chapter.open=true;target.open=true;
  state.show(state.plots.get(target),byId.get(requested));
  requestAnimationFrame(()=>{if(container.closest('dialog').open)target.scrollIntoView({block:'start'});});
 }
}
