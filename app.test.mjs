import test from 'node:test';
import assert from 'node:assert/strict';
import {regions, readProgress, summarize} from './model.js';
import {allPlaces, searchPlaces, placesIn} from './model.js';

test('audited poster inventory is searchable by official names and common variants',()=>{
 assert.equal(allPlaces.length,152);
 const match=searchPlaces('cebal palms');
 assert.equal(match[0].p.name,'Sabal Palms');
 assert.equal(match[0].r.id,'leonard');
 assert.equal(match[0].p.kind,'areas');
 assert.ok(match[0].p.x>70&&match[0].p.x<71&&match[0].p.y>32&&match[0].p.y<33);
 assert.equal(searchPlaces('VCIA')[0].p.kind,'landmarks');
 assert.equal(searchPlaces('san malo bay')[0].p.kind,'water');
 assert.equal(searchPlaces('draken island')[0].p.id,'draper-island');
 assert.deepEqual([...readProgress('["draken-island","draper-island"]')],['draper-island']);
 assert.equal(placesIn(null,'areas').length+placesIn(null,'landmarks').length+placesIn(null,'water').length,allPlaces.length);
});

test('map destinations use unique ids and normalized atlas positions',()=>{
 const places=regions.flatMap(r=>r.places);
 assert.equal(new Set(places.map(p=>p.id)).size,places.length);
 assert.ok(places.every(p=>p.x>0&&p.x<100&&p.y>0&&p.y<100));
 assert.ok(places.some(p=>p.name==='Little Cuba'));
});
test('saved checkoffs count only within the selected set',()=>{
 const done=readProgress('["key-lento","little-cuba"]');
 const keys=regions.find(r=>r.id==='keys').places;
 assert.deepEqual(summarize(keys,done),{done:1,total:keys.length});
});
test('named map areas include Leaf Links without changing saved IDs',()=>{
 const vice=regions.find(r=>r.id==='vice').places;
 const leaf=vice.find(p=>p.id==='leaf-links');
 assert.equal(leaf?.name,'Leaf Links');
 assert.ok(leaf.x>77 && leaf.x<78 && leaf.y>41 && leaf.y<42);
 assert.ok(['stockyard','bayside','salton','southside','port-vice-city'].every(id=>vice.some(p=>p.id===id)));
 assert.deepEqual([...readProgress('["little-cuba","leaf-links"]')],['little-cuba','leaf-links']);
});
test('ignores unknown saved ids and does not infer a cleared neighborhood from old house data',()=>{
 assert.deepEqual([...readProgress('["key-lento","not-a-place","key-lento"]')],['key-lento']);
 assert.equal(readProgress('{"houses":[{"done":true}]}').size,0);
 assert.equal(readProgress('not json').size,0);
});
