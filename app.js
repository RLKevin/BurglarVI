import {regions, poster, readLog, select, isLead, pinAt, referenceMap} from './model.js';
const $ = id => document.getElementById(id);
const storageKey = 'leonida-house-log.v1';
let log;
try { log = readLog(localStorage.getItem(storageKey)); } catch { log = readLog(); flash('Saved data could not be opened. Restore a backup before editing.'); }
let region = '', area = '', status = 'all', query = '', layer = 'atlas', zoom = 1;
let editing = null, placing = null, highlighted = null, source = '', realAtlas = false, focusID;
const form = $('house-form');
const map = $('basemap');
const board = $('board');
const view = $('mapview');
const markerLayer = $('mapmarks');
let installEvent;

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, fn, cls) {
  const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b;
}
function option(id, label) { return new Option(label, id); }
function flash(message) {
  const t = $('toast'); t.textContent = message; t.hidden = false;
  if (t.showPopover) { t.hidePopover(); t.showPopover(); }
  clearTimeout(t.timer); t.timer = setTimeout(() => { t.hidePopover?.(); t.hidden = true; }, 4400);
}
function commit(next) {
  try { localStorage.setItem(storageKey, JSON.stringify(next)); }
  catch { flash('Could not save on this device. Free browser storage or remove the screenshot.'); return false; }
  log = next; return true;
}
const activeMap = () => layer === 'atlas' ? 'atlas' : log.map?.id;
const canPin = () => layer === 'screenshot' ? !!log.map : realAtlas;
function neighborhoods(id) {
  const preset = regions.filter(r => !id || r.id === id).flatMap(r => r.areas);
  return [...new Set([...preset, ...log.houses.filter(h => !id || h.region === id).map(h => h.area)])].sort((a,b) => a.localeCompare(b));
}
$('region').append(option('', 'All Leonida'), ...regions.map(r => option(r.id,r.name)));
form.elements.region.append(...regions.map(r => option(r.id,r.name)));
function render() {
  $('region').value = region;
  const areas = neighborhoods(region);
  if (!areas.includes(area)) area = '';
  $('area').replaceChildren(option('', 'All neighborhoods'), ...areas.map(a=>option(a,a)));
  $('area').value = area;
  $('query').value = query;
  const pool = select(log, region, area, 'all', '');
  const cleared = pool.filter(h => h.done).length;
  $('progressText').textContent = `${cleared} / ${pool.length}`;
  $('progress').max = pool.length || 1; $('progress').value = cleared;
  document.querySelectorAll('[data-status]').forEach(b=>b.setAttribute('aria-pressed', String(status===b.dataset.status)));
  const shown = select(log, region, area, status, query);
  const list = $('houses'); list.replaceChildren();
  if (!shown.length) {
    const empty = el('div', '', 'empty');
    empty.append(el('h3', pool.length ? 'No matching houses' : 'Nothing logged here yet'),el('p',pool.length ? 'Try another filter or search.' : 'Add a house you find in-game. An empty list doesn’t mean the area has no houses.'));
    list.append(empty);
  }
  for (const h of shown) {
    const row = el('article','',`house${h.done?' cleared':''}${highlighted===h.id?' highlighted':''}`);
    row.dataset.house = h.id;
    const check = button(h.done?'✓':'', () => {
      if (commit({...log,houses:log.houses.map(x=>x.id===h.id?{...x, done:!x.done}:x)})) { focusID = h.id; render(); }
    }, 'check');
    check.setAttribute('aria-label',h.done ? `Mark ${h.name} to do` : `Mark ${h.name} cleared`);
    check.setAttribute('aria-pressed', String(h.done));
    const content = el('div','','housebody');
    const meta = el('div',h.area,'housearea');
    if (isLead(h)) meta.append(el('span','Check in-game','pill'));
    const title = el('h3',h.name);
    content.append(meta,title);
    if (h.note) content.append(el('p',h.note));
    const actions = el('div','','houseactions');
    const pin = button(h.pin ? 'Move pin' : 'Place pin', () => startPin(h), 'textbutton');
    const edit = button('Edit', () => openEditor(h), 'textbutton');
    edit.setAttribute('aria-label',`Edit ${h.name}`);
    actions.append(pin,edit);
    const ref = referenceMap(h);
    if (ref) {
      const link = el('a','Reference map ↗','textbutton');
      link.href = ref; link.target = '_blank'; link.rel = 'noopener noreferrer';
      actions.append(link);
    }
    if (h.pin) actions.append(button('Remove pin', () => {
      if (commit({...log,houses:log.houses.map(x=>x.id===h.id?{...x,pin:null}:x)})) render();
    }, 'textbutton'));
    content.append(actions); row.append(check,content); list.append(row);
  }
  if (focusID) {
    const prev = [...list.children].find(r=>r.dataset.house===focusID)?.querySelector('.check');
    (prev || document.querySelector(`[data-status="${status}"]`))?.focus({preventScroll:true}); focusID = null;
  }
  renderMarkers();
}
function renderMarkers() {
  markerLayer.replaceChildren();
  if (layer === 'atlas' && !placing) for (const r of regions) {
    const houses = select(log,r.id,'','all','');
    const done = houses.filter(h=>h.done).length;
    const index = regions.indexOf(r)+1;
    const b = button('',()=>chooseRegion(region===r.id?'':r.id),'region-mark');
    b.setAttribute('aria-label',`${r.name}, ${done} of ${houses.length} cleared`);
    b.setAttribute('aria-pressed',String(region===r.id));
    b.style.left = `${r.x}%`; b.style.top = `${r.y}%`;
    b.append(el('span',String(index).padStart(2,'0'),'mark-number'),el('span',r.name,'mark-label'));
    markerLayer.append(b);
  }
  if (!placing && canPin()) for (const h of select(log,region,area,status,query)) {
    if (h.pin?.map!==activeMap()) continue;
    const b = button(h.done?'✓':'⌂',()=>{
      highlighted=h.id; render();
      const row = [...$('houses').children].find(x=>x.dataset.house===h.id);
      row?.scrollIntoView({block:'nearest'});
      row?.querySelector('.check')?.focus({preventScroll:true});
    }, `house-marker${h.done?' done':''}`);
    b.style.left=`${h.pin.x*100}%`; b.style.top=`${h.pin.y*100}%`;
    b.setAttribute('aria-label',`Show ${h.name}`); b.title=h.name; markerLayer.append(b);
  }
}
function chooseRegion(id) { cancelPin(); region=id; area=''; highlighted=null; render(); }
function mapCaption() {
  const caption = $('mapcaption');
  caption.replaceChildren();
  if (layer==='screenshot') caption.textContent='Your in-game screenshot · saved on this device';
  else {
    const link = el('a','Rockstar Games ↗'); link.href='https://www.rockstargames.com/VI/media'; link.target='_blank'; link.rel='noopener noreferrer';
    caption.append(realAtlas?'Official Leonida poster · ':'Area sketch · original map: ',link);
  }
}
function setLayer(next) {
  if (next==='screenshot' && !log.map) { $('preferences').showModal(); return; }
  cancelPin(); layer=next; zoom=1;
  $('official').setAttribute('aria-pressed',String(next==='atlas'));
  $('screenshot').setAttribute('aria-pressed',String(next==='screenshot'));
  const normal = next==='atlas';
  board.style.setProperty('--ratio',normal?'2805 / 3840':`${log.map.width} / ${log.map.height}`);
  board.style.setProperty('--shape',normal?2805/3840:log.map.width/log.map.height);
  updateZoom(); view.scrollTo(0,0);
  if (normal) {
    source=poster; realAtlas=false;
    map.alt='Leonida map'; map.src=poster;
    if (map.complete && map.naturalWidth) realAtlas=true;
  } else {
    source=log.map.image; map.alt='Your in-game map screenshot'; map.src=source;
  }
  mapCaption(); renderMarkers();
}
map.addEventListener('load', () => {
  if (source===poster && map.src===poster) { realAtlas=true; map.alt='Official Rockstar Games map poster of Leonida'; mapCaption(); renderMarkers(); }
});
map.addEventListener('error', () => {
  if (source===poster) { source='./atlas.svg'; realAtlas=false; map.src=source; map.alt='Offline area sketch of Leonida'; mapCaption(); renderMarkers(); }
  else if (layer==='screenshot') { flash('That screenshot could not be displayed.'); setLayer('atlas'); }
});
function updateZoom() {
  board.style.setProperty('--zoom',zoom);
  $('minus').disabled=zoom===1; $('plus').disabled=zoom===3;
}
$('plus').onclick=()=>{ zoom=Math.min(3,zoom+.5); updateZoom(); };
$('minus').onclick=()=>{ zoom=Math.max(1,zoom-.5); updateZoom(); };
$('official').onclick=()=>setLayer('atlas');
$('screenshot').onclick=()=>setLayer('screenshot');
function cancelPin() { placing=null; $('placement').hidden=true; board.classList.remove('pinning'); }
$('cancel-pin').onclick=()=>{ cancelPin(); renderMarkers(); };
function startPin(h) {
  if (h.pin && h.pin.map!==activeMap()) setLayer(h.pin.map==='atlas'?'atlas':'screenshot');
  if (!canPin()) { $('preferences').showModal(); flash('Import an in-game screenshot to place exact pins when the official poster is unavailable.'); return; }
  placing=h.id; $('pin-instructions').textContent=`Tap the map to place ${h.name}.`; $('placement').hidden=false;
  board.classList.add('pinning'); renderMarkers(); view.scrollIntoView({block:'nearest'});
}
board.addEventListener('click',e=>{
  if (!placing) return;
  const pin = pinAt(e.clientX,e.clientY,board.getBoundingClientRect(),activeMap());
  if (pin && commit({...log,houses:log.houses.map(h=>h.id===placing?{...h,pin}:h)})) { cancelPin(); render(); flash('Pin saved.'); }
});
$('region').onchange=e=>chooseRegion(e.target.value);
$('area').onchange=e=>{ cancelPin(); area=e.target.value; render(); };
$('query').oninput=e=>{ query=e.target.value; render(); };
document.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{status=b.dataset.status; render();});

function editorAreas() { $('neighborhoods').replaceChildren(...neighborhoods(form.elements.region.value).map(a=>option(a,a))); }
function openEditor(h) {
  editing=h?.id || null;
  $('editor-title').textContent=h?'Edit house':'Add house'; $('remove').hidden=!h;
  form.elements.name.value=h?.name || '';
  form.elements.region.value=h?.region || region || 'vice';
  form.elements.area.value=h?.area || area;
  form.elements.note.value=h?.note || '';
  editorAreas(); $('editor').showModal(); form.elements.name.focus();
}
form.elements.region.onchange=()=>{form.elements.area.value=''; editorAreas();};
$('add').onclick=()=>openEditor();
$('remove').onclick=()=>{
  if (!editing || !confirm('Delete this house and its progress?')) return;
  if (commit({...log,houses:log.houses.filter(h=>h.id!==editing)})) { cancelPin(); $('editor').close(); render(); }
};
form.onsubmit=e=>{
  e.preventDefault();
  const {name,region:r,area:a,note} = Object.fromEntries(new FormData(form));
  if (!name.trim() || !a.trim()) return flash('Enter a house name and neighborhood.');
  if (!editing && log.houses.length>=2000) return flash('This log already contains 2,000 houses.');
  const old=log.houses.find(h=>h.id===editing);
  const house = {id:editing||crypto.randomUUID(),name:name.trim(),region:r,area:a.trim(),note:note.trim(),done:old?.done||false,pin:old?.pin||null};
  if (!commit({...log,houses:old?log.houses.map(h=>h.id===editing?house:h):[...log.houses,house]})) return;
  cancelPin(); region=r; area=a.trim(); status='all'; query=''; highlighted=house.id;
  $('editor').close(); render(); flash(old?'House updated.':'House added.');
};

$('settings').onclick=()=>{ $('remove-map').disabled=!log.map; $('preferences').showModal(); };
for (const b of document.querySelectorAll('[data-close]')) b.onclick=()=>$(b.dataset.close).close();
$('choose-map').onclick=()=>$('map-file').click();
$('choose-backup').onclick=()=>$('backup-file').click();
$('remove-map').onclick=()=>{
  if (!log.map || !confirm('Remove the screenshot and its pins?')) return;
  if (commit({...log,map:null,houses:log.houses.map(h=>h.pin?.map===log.map.id?{...h,pin:null}:h)})) {
    $('preferences').close(); setLayer('atlas'); render(); flash('Screenshot removed.');
  }
};
$('map-file').onchange=async e=>{
  const file=e.target.files[0]; e.target.value=''; if (!file) return;
  if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type) || file.size>25000000) return flash('Choose a PNG, JPEG, WebP or AVIF under 25 MB.');
  if (log.map && !confirm('Replace the screenshot and remove its old pins?')) return;
  const url=URL.createObjectURL(file);
  try {
    const img = new Image(); img.src=url; await img.decode();
    const canvas=el('canvas'), scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    let image=canvas.toDataURL('image/jpeg',.84);
    if (image.length>2800000) image=canvas.toDataURL('image/jpeg',.60);
    if (image.length>2800000) throw new Error('Try a smaller screenshot.');
    const map={id:crypto.randomUUID(),image,width:canvas.width,height:canvas.height};
    if (commit({...log,map,houses:log.houses.map(h=>h.pin && h.pin.map!=='atlas'?{...h,pin:null}:h)})) {
      $('preferences').close(); setLayer('screenshot'); render(); flash('Screenshot saved.');
    }
  } catch { flash('Could not read that screenshot. Try a smaller JPEG or PNG.'); }
  finally { URL.revokeObjectURL(url); }
};
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(log)],{type:'application/json'}));
  const a=el('a'); a.href=url; a.download='leonida-house-log.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('backup-file').onchange=async e=>{
  const file=e.target.files[0]; e.target.value=''; if (!file) return;
  try {
    if (file.size>9000000) throw new Error();
    const restored=readLog(await file.text());
    if (restored.map) { const i = new Image(); i.src=restored.map.image; await i.decode(); if (i.naturalWidth!==restored.map.width || i.naturalHeight!==restored.map.height) throw new Error(); }
    if (!confirm('Replace the current log with this backup?')) return;
    if (commit(restored)) { $('preferences').close(); setLayer(restored.map?'screenshot':'atlas'); render(); flash('Backup restored.'); }
  } catch { flash('This is not a valid Leonida House Log backup.'); }
};
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installEvent=e; });
window.addEventListener('appinstalled',()=>{ $('install').hidden=true; });
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('install').hidden=true;
$('install').onclick=async()=>{ if (installEvent) { const evt=installEvent; installEvent=null; try { await evt.prompt(); } catch { $('install-help').showModal(); } } else $('install-help').showModal(); };
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>{
    reg.active?.postMessage({type:'cache-poster'});
  }).catch(()=>{});
}
setLayer('atlas'); render();
