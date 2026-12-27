<script>
  import { onMount } from 'svelte';
  import L from 'leaflet';
  import { poster, regions, placesIn, summarize } from './model.js';

  let {region, kind, selected, done, onregion, onselect}=$props();
  const base=import.meta.env.BASE_URL;
  const width=1000*2805/3840,height=1000;
  const bounds=L.latLngBounds([0,0],[height,width]);
  const at=p=>[height*(1-p.y/100),width*p.x/100];
  let host;
  let ready=$state(false),level=$state(1), tooSmall=$state(false), tooLarge=$state(false);
  let artwork=$state('loading');
  let map, layer, overviewZoom=0, movedByList=null;
  let previousRegion, previousKind, built=false;

  function fit(items){
    const coords=L.latLngBounds(items.map(at));
    // Give edge pins enough space for touch targets and their labels.
    if(items.length===1){map.setView(coords.getCenter(),Math.min(1.5,map.getMaxZoom()),{animate:false});return;}
    map.fitBounds(coords,{padding:[40,45],maxZoom:1.55,animate:false});
  }
  function reset(){
    map.stop();
    if(region){const pins=placesIn(region,kind);fit(pins.length?pins:region.places);}
    else map.setView(bounds.getCenter(),overviewZoom,{animate:false,reset:true});
  }
  function syncZoom(){
    level=2**(map.getZoom()-overviewZoom);
    tooSmall=map.getZoom()<=map.getMinZoom();tooLarge=map.getZoom()>=map.getMaxZoom();
  }
  function locate(){
    if(selected && selected!==movedByList){map.panInside(at(selected),{padding:[45,45],animate:false});movedByList=selected;}
    if(!selected)movedByList=null;
  }
  function layoutLabels(){
    const pins=[...host.querySelectorAll('.pin.neighborhood')];
    const view=host.getBoundingClientRect();
    const anchors=pins.map(pin=>{const box=pin.parentElement.getBoundingClientRect();return [box.left+16,box.top+16];});
    const taken=[];
    const offsets=[[0,0],...Array.from({length:48},(_,i)=>{
      const distance=8+8*Math.floor(i/8), angle=(i%8)*Math.PI/4;
      return [Math.cos(angle)*distance,Math.sin(angle)*distance];
    })];
    for(const [i,pin] of pins.entries()){
      const [x,y]=anchors[i];
      const clear=([dx,dy])=>taken.every(([u,v])=>Math.max(Math.abs(u-x-dx),Math.abs(v-y-dy))>=18);
      const [dx,dy]=offsets.find(([dx,dy])=>clear([dx,dy])
        && anchors.every(([u,v],j)=>j<=i || Math.hypot(u-x-dx,v-y-dy)>=18))||offsets.find(clear)||offsets[0];
      taken.push([x+dx,y+dy]);
      pin.style.translate=`${dx}px ${dy}px`;
      pin.style.setProperty('--leader-length',`${Math.hypot(dx,dy)}px`);
      pin.style.setProperty('--leader-angle',`${Math.atan2(-dy,-dx)}rad`);
    }
    const used=pins.map(pin=>pin.querySelector('.pin-dot').getBoundingClientRect());
    for(const pin of pins){
      const label=pin.querySelector('.pin-label');
      const box=label.getBoundingClientRect();
      const overlaps=used.some(r=>r.left<box.right+3 && r.right>box.left-3 && r.top<box.bottom+3 && r.bottom>box.top-3);
      const show=!overlaps && box.left>=view.left+2 && box.right<=view.right-2 && box.bottom<=view.bottom-2;
      label.classList.toggle('label-fits',show);
      if(show)used.push(box);
    }
  }
  onMount(()=>{
    map=L.map(host,{crs:L.CRS.Simple,zoomSnap:.25,zoomDelta:.5,minZoom:-3,maxZoom:2.5,maxBounds:bounds.pad(.2),maxBoundsViscosity:1,zoomControl:false,zoomAnimation:false,attributionControl:false,scrollWheelZoom:false,keyboard:true});
    const sketch=L.imageOverlay(`${base}atlas.svg`,bounds,{alt:'Schematic map of Leonida',className:'atlas-base'}).addTo(map);
    const official=new Image();
    official.alt='Official Rockstar Games map of Leonida';
    official.referrerPolicy='no-referrer';
    let active=true;
    const fallbackLabel=setTimeout(()=>{if(active && artwork==='loading')artwork='fallback';},3500);
    official.onload=()=>{
      clearTimeout(fallbackLabel);
      if(!active)return;
      if(official.naturalWidth!==2805 || official.naturalHeight!==3840){artwork='fallback';return;}
      L.imageOverlay(official,bounds,{className:'atlas-official',zIndex:2}).addTo(map);
      // Remove the schematic from the accessibility tree once the poster replaces it.
      sketch.getElement()?.setAttribute('aria-hidden','true');
      artwork='official';
      if(import.meta.env.PROD && 'serviceWorker' in navigator){
        navigator.serviceWorker.ready.then(reg=>reg.active?.postMessage({type:'save-official-map'})).catch(()=>{});
      }
    };
    official.onerror=()=>{clearTimeout(fallbackLabel);if(active)artwork='fallback';};
    official.src=poster;
    layer=L.layerGroup().addTo(map);
    map.fitBounds(bounds,{animate:false});overviewZoom=map.getZoom();map.setMinZoom(overviewZoom);
    map.on('zoomend',syncZoom);map.on('moveend',layoutLabels);syncZoom();ready=true;
    host.setAttribute('aria-label','Interactive map of Leonida');
    const resize=new ResizeObserver(()=>map.invalidateSize({pan:false,animate:false}));resize.observe(host);
    return ()=>{active=false;clearTimeout(fallbackLabel);official.onload=official.onerror=null;resize.disconnect();map.remove();};
  });

  $effect(()=>{
    if(!ready)return;
    const items=region?placesIn(region,kind):regions;
    const changed=!built||previousRegion!==region||previousKind!==kind;
    if(changed){built=true;previousRegion=region;previousKind=kind;reset();}
    layer.clearLayers();
    for(const [index,item] of items.entries()){
      const cleared=region?done.has(item.id):summarize(item.places,done).done===item.places.length;
      const active=selected?.id===item.id;
      const b=document.createElement('button');b.type='button';b.className=`pin ${region?'neighborhood':'region'}${active?' selected':''}${cleared?' cleared':''}`;
      b.setAttribute('aria-label',region?`Select ${item.name} on the map`:`Explore ${item.name}`);
      if(region)b.setAttribute('aria-pressed',String(active));
      const badge=document.createElement('span');badge.className='pin-dot';badge.textContent=cleared?'✓':region?'':String(index+1);
      const title=document.createElement('span');title.className='pin-label';title.textContent=item.name;b.append(badge,title);
      L.DomEvent.disableClickPropagation(b);
      b.addEventListener('click',event=>{if(region)onselect(item,event.detail===0);else onregion(item,event.detail===0);});
      L.marker(at(item),{icon:L.divIcon({html:b,className:'atlas-marker',iconSize:[32,32],iconAnchor:[16,16]}),keyboard:false,interactive:false,zIndexOffset:active?1000:0}).addTo(layer);
    }
    locate();layoutLabels();
  });
</script>

<section class="atlas" aria-labelledby="atlas-title">
 <header class="panelhead"><div><div class="eyebrow">01 / FIELD MAP</div><h2 id="atlas-title">{region?.name||'Leonida'}</h2></div>
  {#if region}<button type="button" onclick={(e)=>onregion(null,e.detail===0)}>All Leonida</button>{/if}
 </header>
 <div class="mapview" id="mapview" bind:this={host}></div>
 <div class="maptools"><span>
  {#if artwork==='official'}<a href="https://www.rockstargames.com/VI/media" target="_blank" rel="noopener noreferrer">Rockstar’s Leonida map ↗</a>
  {:else if artwork==='loading'}Loading Rockstar’s map…
  {:else}Offline sketch · map unavailable{/if}
  <br/>{region?'Tap a place pin':'Tap a region to zoom in'}
 </span>
  <div class="zoom"><button type="button" disabled={!ready||tooSmall} aria-label="Zoom out" onclick={()=>map.zoomOut()}>−</button><button type="button" aria-label="Reset zoom" onclick={reset}>{Number(level.toFixed(1))}×</button><button type="button" disabled={!ready||tooLarge} aria-label="Zoom in" onclick={()=>map.zoomIn()}>+</button></div>
 </div>
</section>
