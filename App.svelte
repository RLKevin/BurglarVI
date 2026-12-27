<script>
 import { onMount, tick } from 'svelte';
 import Atlas from './Atlas.svelte';
 import {regions, kinds, placesIn, searchPlaces, progressKey, readProgress, summarize} from './model.js';
 const base=import.meta.env.BASE_URL;
 let region=$state(null), selected=$state(null), done=$state(new Set()), status=$state('Progress stays on this device.');
 let installEvent, help, heading;
 let selection=$state(null), toggleButton=$state(null);
 let installed=$state(false);
 let query=$state('');
 let kind=$state('all');
 const matches=$derived(searchPlaces(query));
 const filtered=$derived(placesIn(region,kind));
 const summary=$derived(summarize(region?filtered:placesIn(null),done));
 onMount(()=>{
  try {done=readProgress(localStorage.getItem(progressKey));}catch{status='Browser storage is unavailable.';}
  installed=matchMedia('(display-mode: standalone)').matches||Boolean(navigator.standalone);
 });
 async function pickRegion(value,keyboard){
  region=value;selected=null;query='';kind='all';
  if(keyboard){await tick();heading?.focus();}
 }
 async function pickPlace(value,keyboard){
  selected=value;await tick();
  if(keyboard)toggleButton?.focus();
  else if(matchMedia('(max-width:735px)').matches)selection?.scrollIntoView({block:'nearest'});
 }
 function pickMatch(place,area,keyboard){
  if(region?.id!==area.id|| (kind!=='all'&&kind!==place.kind))kind='all';
  region=area;query='';return pickPlace(place,keyboard);
 }
 function pickKind(value){kind=value;selected=null;query='';}
 function toggle(){
  const next=new Set(done);if(next.has(selected.id))next.delete(selected.id);else next.add(selected.id);done=next;
  try {localStorage.setItem(progressKey,JSON.stringify([...next]));status='Progress saved on this device.';}
  catch {status='Progress updated for this visit only. Browser storage is unavailable.';}
 }
 async function install(){
  if(installEvent){const event=installEvent;installEvent=null;try{await event.prompt();return;}catch{}}
  help?.showModal();
 }
</script>
<svelte:window onbeforeinstallprompt={(event)=>{event.preventDefault();installEvent=event;}} onappinstalled={()=>installed=true}/>
<header class="bar"><div class="brand"><img src={`${base}andrea-192.png`} width="40" height="40" alt=""><div><div class="eyebrow">GTA VI · UNOFFICIAL COMPANION</div><h1>Leonida House Log</h1></div></div>{#if !installed}<button type="button" class="quiet" onclick={install}>Install</button>{/if}</header>
<main class="layout">
 <Atlas {region} {kind} {selected} {done} onregion={pickRegion} onselect={pickPlace}/>
 <section class="roster" aria-labelledby="roster-title">
  <div class="panelhead"><div><div class="eyebrow">02 / PROGRESS</div><h2 id="roster-title" tabindex="-1" bind:this={heading}>Places</h2></div></div>
  <div class="tracker"><div><strong id="progressText">{summary.done} / {summary.total}</strong><span> cleared</span></div><progress max={summary.total||1} value={summary.done} aria-label="Area progress"></progress></div>
  <div class="area-search"><label for="area-search">Find a neighborhood or area</label><input id="area-search" type="search" placeholder="e.g. Leaf Links" bind:value={query}/></div>
  {#if region&&!query.trim()}
   <div class="place-filters" aria-label="Map categories">
    {#each kinds as [id,label] (id)}<button type="button" aria-pressed={kind===id} onclick={()=>pickKind(id)}>{label}</button>{/each}
   </div>
  {/if}
  {#if selected}
   <div class="selection" bind:this={selection}><div><h3>{selected.name}</h3><small>{done.has(selected.id)?'Cleared':'Not cleared'}</small></div>
    <button type="button" class="accent" bind:this={toggleButton} onclick={toggle} aria-label={`Mark ${selected.name} ${done.has(selected.id)?'not cleared':'cleared'}`}>{done.has(selected.id)?'Undo':'Mark cleared'}</button>
   </div>
  {/if}
  <p class="hint">{query.trim()?(matches.length?'Matching areas across Leonida':'No areas match that name.'):region?'Tap an area on the map or in this list.':'Tap a region to zoom in and see its areas.'}</p>
  <div class="places">
  {#if query.trim()}
   {#each matches as {p,r} (p.id)}
    <button type="button" class="place-row" onclick={(e)=>pickMatch(p,r,e.detail===0)}><span>{p.name}</span><span>{r.name}</span></button>
   {/each}
  {:else}
   {#each (region?filtered:regions) as item (item.id)}
    {const count=$derived(region?null:summarize(item.places,done))}
    <button type="button" class="place-row" aria-pressed={region?selected?.id===item.id:undefined} onclick={(e)=>region?pickPlace(item,e.detail===0):pickRegion(item,e.detail===0)}><span>{item.name}</span><span>{count?`${count.done} / ${count.total}`:done.has(item.id)?'✓ Cleared':'To do'}</span></button>
   {:else}<p class="hint">No places of this type are catalogued in this region.</p>{/each}
  {/if}
  </div>
  <p class="footnote" role="status">{status}</p>
 </section>
</main>
<dialog bind:this={help}><div class="dialogbody"><header class="dialoghead"><h2>Install the log</h2><button type="button" aria-label="Close install help" onclick={()=>help?.close()}>×</button></header><p><strong>iPhone / iPad:</strong> open this site in Safari, tap Share, then Add to Home Screen.</p><p><strong>Android / desktop:</strong> open this site in Chrome or Edge, then look for Install app or Add to Home Screen in the browser menu.</p></div></dialog>
