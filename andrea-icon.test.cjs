const {chromium}=require(`${process.env.TMPDIR}/leonida-qa/node_modules/playwright`);
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage();
 const next=process.env.TEST_URL||'http://127.0.0.1:8766/BurglarVI/';
 await page.goto(new URL('/leonida-house-log/',next).href,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('leonida-neighborhoods.v1','["sabal-palms"]'));
 await page.goto(next);
 await page.locator('.brand img').evaluate(img=>img.decode());
 let urls=await page.evaluate(async()=>{
  const link=rel=>document.querySelector(`link[rel="${rel}"]`).href;
  const manifestUrl=link('manifest');
  const manifest=await fetch(manifestUrl).then(r=>r.json());
  const icons=await Promise.all(manifest.icons.map(async icon=>{
   const src=new URL(icon.src,manifestUrl).href;
   const img=new Image();img.src=src;await img.decode();
   return {src,width:img.naturalWidth,height:img.naturalHeight,purpose:icon.purpose};
  }));
  return {icons, name:manifest.name, shortName:manifest.short_name, apple:link('apple-touch-icon'),fav:link('icon'),brand:document.querySelector('.brand img').src};
 });
 assert.equal(await page.title(),'BurglarVI');
 assert.equal(await page.getByRole('heading',{name:'BurglarVI',exact:true}).count(),1);
 assert.equal(urls.name,'BurglarVI');assert.equal(urls.shortName,'BurglarVI');
 assert.match(await page.locator('#progressText').textContent(),/^1 \/ 152$/);
 assert.equal(urls.icons.length,2);
 const [small,large]=urls.icons;
 assert.match(small.src,/andrea-192\.png$/);assert.match(large.src,/andrea-512\.png$/);
 assert.deepEqual([small.width,small.height,large.width,large.height],[192,192,512,512]);
 assert.match(large.purpose,/maskable/);
 assert.equal(urls.apple,small.src);assert.equal(urls.fav,small.src);assert.equal(urls.brand,small.src);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.context().setOffline(true);await page.reload();
 await page.locator('.brand img').evaluate(img=>img.decode());
 console.log('PASS Andrea icon for header, favicon, iOS home screen and PWA manifest; correct dimensions and offline header');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
