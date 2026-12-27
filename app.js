import {regions,allPlaces,poster,progressKey,readProgress,summarize} from './model.js';
const $=id=>document.getElementById(id);
const view=$('mapview'),board=$('board'),marks=$('mapmarks'),map=$('basemap');
const ratio=2805/3840, maxZoom=8;
let region=null, chosen=null, done=new Set(), installEvent;
let scale=1, base=1, left=0, top=0;
try { done=readProgress(localStorage.getItem(progressKey)); } catch { $('save-status').textContent='Browser storage is unavailable.'; }
const el=(tag,text,cls)=>{const n=document.createElement(tag); if(text)n.textContent=text; if(cls)n.className=cls; return n;};
function button(text,action,cls){const b=el('button',text,cls);b.type='button';b.onclick=action;return b;}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function draw(){
 const w=base*scale,h=w/ratio;
 left=w<=view.clientWidth?(view.clientWidth-w)/2:clamp(left,view.clientWidth-w,0);
 top=h<=view.clientHeight?(view.clientHeight-h)/2:clamp(top,view.clientHeight-h,0);
 board.style.width=`${w}px`;board.style.transform=`translate(${left}px,${top}px)`;
 $('minus').disabled=scale<=1;$('plus').disabled=scale>=maxZoom;$('reset').textContent=`${Number(scale.toFixed(1))}×`;
}
function changeZoom(next,x=view.clientWidth/2,y=view.clientHeight/2,priorX=x,priorY=y){
 next=clamp(next,1,maxZoom);const factor=next/scale;
 left=x-(priorX-left)*factor;top=y-(priorY-top)*factor;scale=next;draw();
}
function center(next,x=.5,y=.5){scale=next;left=view.clientWidth/2-base*scale*x;top=view.clientHeight/2-base*scale*y/ratio;draw();}
function resetView(){center(1);}
function resize(){
 const x=(view.clientWidth/2-left)/(base*scale),y=(view.clientHeight/2-top)/(base*scale/ratio);
 base=Math.min(view.clientWidth,view.clientHeight*ratio);
 if(scale===1)resetView();else center(scale,x,y);
}
new ResizeObserver(resize).observe(view);
$('plus').onclick=()=>changeZoom(scale*1.35);$('minus').onclick=()=>changeZoom(scale/1.35);$('reset').onclick=resetView;
view.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.metaKey)return;
 e.preventDefault();const rect=view.getBoundingClientRect();changeZoom(scale*Math.exp(clamp(-e.deltaY,-180,180)*.006),e.clientX-rect.left,e.clientY-rect.top);
},{passive:false});
const pointers=new Map();let moved=false,suppressUntil=0;
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
view.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointers.size>=2)return;
 if(!pointers.size){moved=false;suppressUntil=0;}else moved=true;
 const p={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,{...p,start:p});
 // Capture to the original target so a normal tap still reaches its button.
 e.target.setPointerCapture?.(e.pointerId);
});
view.addEventListener('pointermove',e=>{
 const p=pointers.get(e.pointerId);if(!p)return;
 const next={x:e.clientX,y:e.clientY,start:p.start};
 const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
 if(other){
  const a=mid(p,other),b=mid(next,other),rect=view.getBoundingClientRect();
  changeZoom(scale*span(next,other)/Math.max(span(p,other),1),b.x-rect.left,b.y-rect.top,a.x-rect.left,a.y-rect.top);
 }else if(moved||span(next,p.start)>5){
  const from=moved?p:p.start;moved=true;left+=next.x-from.x;top+=next.y-from.y;draw();
 }
 pointers.set(e.pointerId,next);view.classList.toggle('dragging',moved);
});
function end(e){if(!pointers.delete(e.pointerId))return;if(moved)suppressUntil=performance.now()+350;if(!pointers.size)view.classList.remove('dragging');}
view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);view.addEventListener('lostpointercapture',end);
view.addEventListener('click',e=>{if(e.detail && performance.now()<suppressUntil){e.preventDefault();e.stopPropagation();}},true);

function pickRegion(r,focus=false){
 region=r;chosen=null;
 if(r){
  const xs=r.places.map(p=>p.x),ys=r.places.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const fit=Math.min(view.clientWidth/(base*((maxX-minX)/100+.11)),view.clientHeight/(base/ratio*((maxY-minY)/100+.12)));
  center(clamp(fit,2,r.zoom),(minX+maxX)/200,(minY+maxY)/200);
 }else resetView();
 render();if(focus)(r?$('overview'):marks.querySelector('button'))?.focus({preventScroll:true});
}
function pickPlace(p,fromMap,keyboard){
 chosen=p;
 if(!fromMap)center(Math.max(scale,3.8),p.x/100,p.y/100);
 render();
 if(keyboard)$('toggle')?.focus();
 else if(fromMap && matchMedia('(max-width:735px)').matches)$('selection').scrollIntoView({block:'nearest'});
}
function toggle(){
 const next=new Set(done);if(next.has(chosen.id))next.delete(chosen.id);else next.add(chosen.id);
 done=next;
 try {localStorage.setItem(progressKey,JSON.stringify([...done]));$('save-status').textContent='Progress saved on this device.';}
 catch {$('save-status').textContent='Progress updated for this visit only. Browser storage is unavailable.';}
 render();$('toggle')?.focus({preventScroll:true});
}
function render(){
 $('atlas-title').textContent=region?.name||'Leonida';$('overview').hidden=!region;
 const summary=summarize(region?.places||allPlaces,done);$('progressText').textContent=`${summary.done} / ${summary.total}`;
 $('progress').value=0;$('progress').max=summary.total;$('progress').value=summary.done;
 $('hint').textContent=region?'Pick a neighborhood on the map or in the list.':'Tap an area on the map or in the list to see its neighborhoods.';
 const selection=$('selection');selection.hidden=!chosen;selection.replaceChildren();
 if(chosen){
  const yes=done.has(chosen.id),label=el('div');label.append(el('h3',chosen.name),el('small',yes?'Cleared':'Not cleared'));
  const toggleButton=button(yes?'Undo':'Mark cleared',toggle,'accent');toggleButton.id='toggle';
  toggleButton.setAttribute('aria-label',`Mark ${chosen.name} ${yes?'not cleared':'cleared'}`);selection.append(label,toggleButton);
 }
 marks.replaceChildren();$('places').replaceChildren();
 (region?.places||regions).forEach((item,index)=>{
  const complete=region?done.has(item.id):summarize(item.places,done).done===item.places.length;
  const row=button('',e=>region?pickPlace(item,false,e.detail===0):pickRegion(item,e.detail===0),'place-row');
  const stats=region?null:summarize(item.places,done);
  row.append(el('span',item.name),el('span',stats?`${stats.done} / ${stats.total}`:complete?'✓ Cleared':'To do'));
  if(region)row.setAttribute('aria-pressed',String(chosen===item));
  $('places').append(row);
  const marker=button('',e=>region?pickPlace(item,true,e.detail===0):pickRegion(item,e.detail===0),`marker ${region?'neighborhood':'overview'}${complete?' done':''}`);
  marker.setAttribute('aria-label',region?`Select ${item.name} on the map`:`Explore ${item.name}`);
  if(region)marker.setAttribute('aria-pressed',String(chosen===item));
  marker.style.left=`${item.x}%`;marker.style.top=`${item.y}%`;
  marker.append(el('span',complete?'✓':region?'•':`${index+1}`,'dot'),el('span',item.name,'marker-label'));marks.append(marker);
 });
}
$('overview').onclick=e=>pickRegion(null,e.detail===0);
function caption(approx){
 const link=el('a',approx?'Rockstar map ↗':'Rockstar Games ↗');link.href='https://www.rockstargames.com/VI/media';link.target='_blank';link.rel='noopener noreferrer';
 $('mapcaption').replaceChildren(approx?'Offline sketch · approximate · ':'Atlas · drag or pinch · ',link);
}
map.addEventListener('error',()=>{map.src='./atlas.svg';map.alt='Approximate offline sketch of Leonida';caption(true);},{once:true});
map.src=poster;caption(false);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
window.addEventListener('appinstalled',()=>$('install').hidden=true);
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('install').hidden=true;
$('close-install').onclick=()=>$('install-help').close();
$('install').onclick=async()=>{if(installEvent){const evt=installEvent;installEvent=null;try{await evt.prompt();return;}catch{}}$('install-help').showModal();};
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>reg.active?.postMessage({type:'cache-poster'})).catch(()=>{});}
resize();render();
