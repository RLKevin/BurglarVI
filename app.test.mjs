import test from 'node:test';
import assert from 'node:assert/strict';
import * as log from './model.js';

test('starter houses appear in named areas and do not claim exact pins', () => {
  const state = log.readLog();
  const keys = log.select(state, 'keys', '', 'all', '');
  assert.ok(keys.some(h => h.area === 'Key Lento'));
  assert.ok(keys.every(h => h.region === 'keys' && !h.pin));
});
test('checkoff survives backup roundtrip and filters by neighborhood and status', () => {
  const state = log.readLog();
  const house = log.select(state, 'vice', 'Little Cuba', 'todo', 'farmacia')[0];
  house.done = true;
  const restored = log.readLog(JSON.stringify(state));
  assert.deepEqual(log.select(restored, 'vice', 'Little Cuba', 'done', ''), [house]);
  assert.equal(log.select(restored, 'vice', 'Little Cuba', 'todo', 'farmacia').length, 0);
});
test('reject malformed backups, external image URLs and invalid pins', () => {
  const state = log.readLog();
  assert.throws(() => log.readLog('null'));
  assert.throws(() => log.readLog(JSON.stringify({...state, map: {id:'x',image:'https://remote.test/a.png'}})));
  state.houses[0].pin = {x: 2, y: 0.5, map: 'atlas'};
  assert.throws(() => log.readLog(JSON.stringify(state)));
});
test('normalize map placement against the rendered artwork, not the scroll container', () => {
  assert.deepEqual(log.pinAt(260, 200, {left:60,top:100,width:800,height:400}, 'atlas'), {x:.25,y:.25,map:'atlas'});
  assert.equal(log.pinAt(10, 10, {left:60,top:100,width:800,height:400}, 'atlas'), null);
});
