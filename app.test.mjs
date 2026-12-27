import test from 'node:test';
import assert from 'node:assert/strict';
import {regions, readProgress, summarize} from './model.js';

test('map destinations use unique ids and normalized atlas positions',()=>{
 const places=regions.flatMap(r=>r.places);
 assert.equal(new Set(places.map(p=>p.id)).size,places.length);
 assert.ok(places.every(p=>p.x>0&&p.x<100&&p.y>0&&p.y<100));
 assert.ok(places.some(p=>p.name==='Little Cuba'));
});
test('saved checkoffs count only within the selected set',()=>{
 const done=readProgress('["key-lento","little-cuba"]');
 assert.deepEqual(summarize(regions.find(r=>r.id==='keys').places,done),{done:1,total:2});
});
test('ignores unknown saved ids and does not infer a cleared neighborhood from old house data',()=>{
 assert.deepEqual([...readProgress('["key-lento","not-a-place","key-lento"]')],['key-lento']);
 assert.equal(readProgress('{"houses":[{"done":true}]}').size,0);
 assert.equal(readProgress('not json').size,0);
});
