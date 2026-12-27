const {chromium,devices}=require(`${process.env.TMPDIR}/leonida-qa/node_modules/playwright`);
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const ctx=await browser.newContext({...devices['iPhone 13']});
 const page=await ctx.newPage();page.setDefaultTimeout(5000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let remoteArtwork=0;
 await page.route('https://www.rockstargames.com/**',r=>{remoteArtwork++;return r.abort();});
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8766/leonida-house-log/');
 await page.getByText('Offline sketch · map unavailable').waitFor();
 let total=0;
 for(const name of ['Lummox County','Port Gellhorn','Kelly County','Leonard County','Mariana County','Leonida Keys','Vice-Dale County']){
  const regionPin=page.getByRole('button',{name:`Explore ${name}`,exact:true});
  await regionPin.tap().catch(async error=>{
   const detail=await regionPin.evaluate(el=>{const r=el.getBoundingClientRect(),m=document.querySelector('#mapview');return {r:r.toJSON(),map:m.getBoundingClientRect().toJSON(),scroll:[m.scrollLeft,m.scrollTop],hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,200)};});
   console.error(detail);throw error;
  });
  for(const kind of ['Areas & towns','Landmarks','Water']){
   await page.getByRole('button',{name:kind,exact:true}).tap();
   await page.locator('#mapview').evaluate(el=>el.scrollIntoView({block:'start'}));
   const pins=page.getByRole('button',{name:/Select .+ on the map/});
   total+=await pins.count();
   const misses=await pins.evaluateAll(elements=>elements.filter(e=>{ const r=e.getBoundingClientRect();return !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}).map(e=>e.getAttribute('aria-label')));
   assert.deepEqual(misses,[],`Every ${kind} pin can be tapped in ${name}`);
  }
  await page.getByRole('button',{name:'All Leonida',exact:true}).tap();
 }
 assert.equal(total,152);
 await page.getByRole('button',{name:'Explore Vice-Dale County',exact:true}).tap();
 const markers=page.getByRole('button',{name:/Select .+ on the map/});
 assert.ok(await markers.count()>7);
 const missed=await markers.evaluateAll(elements=>elements.filter(e=>{ const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !e.contains(hit);}).map(e=>e.getAttribute('aria-label')));
 assert.deepEqual(missed,[],'Every dense-area marker can be tapped directly when map art is blocked');
 await page.getByRole('button',{name:'Select Little Cuba on the map',exact:true}).tap();
 assert.ok(remoteArtwork>=1,'Official artwork was attempted before falling back');
 await page.getByRole('button',{name:'Mark Little Cuba cleared',exact:true}).tap();
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await ctx.setOffline(true); await page.reload();
 await page.getByRole('button',{name:'Explore Vice-Dale County',exact:true}).tap();
 await page.getByRole('button',{name:'Select Little Cuba on the map',exact:true}).tap();
 await page.getByRole('button',{name:'Mark Little Cuba not cleared',exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS dense atlas markers, blocked external artwork, touch selection, and offline reload');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
