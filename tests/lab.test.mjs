import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initial, apply, summary, anchor, zones } from '../reference/lab.mjs';

test('fixed audience orientation and nine distinct anchors', () => {
  assert.equal(new Set(zones.map(z => JSON.stringify(anchor(z)))).size, 9);
  assert.deepEqual(anchor('DR'), {x: 0.2, y: 0.8});
  assert.deepEqual(anchor('UL'), {x: 0.8, y: 0.2});
  assert.throws(() => anchor('left'));
});

test('lab steps 0–8 including a scoped undo, repeated switches and sharing', () => {
  let s = initial();
  const step = (type, id, zone, act=s.active) => {
    s = apply(s, { act, type, id, zone });
    return summary(s);
  };
  assert.deepEqual(summary(s).positions, {'mic-1':'DC','drums-1':'UC','amp-1':'CL'});
  assert.deepEqual(step('move','mic-1','DR').positions, {'mic-1':'DR','drums-1':'UC','amp-1':'CL'});
  assert.equal(step('keys').gearCount, 4);
  assert.equal(summary(s).positions['keys-1'], 'UL');
  step('select','amp-1');
  assert.equal(step('remove','amp-1').gearCount, 3);
  assert.equal(summary(s).selected, null);
  assert.equal(step('move','mic-1','DC').gearCount, 3);
  const snapshot = summary(s);
  assert.equal(step('vocalist').gearCount, 4);
  assert.equal(summary(s).peopleCount, 3);
  assert.equal(summary(s).positions['mic-2'], 'DL');
  assert.deepEqual(step('undo'), snapshot);
  assert.equal(s.acts.A.people.second, undefined);
  step('addAct',null,null,'B');
  const changed = step('move','drums-1','UR');
  const rev = s.revision;
  for (let i=0;i<3;i++) {
    assert.deepEqual(step('switch',null,null,'A'), snapshot);
    assert.deepEqual(step('switch',null,null,'B'), changed);
  }
  assert.equal(s.revision, rev);
  step('switch',null,null,'A');
  assert.deepEqual(step('share').mixes, ['A-M1']);
  assert.equal(summary(s).peopleCount, 2);
  assert.deepEqual(summary(s).positions, snapshot.positions);
  assert.deepEqual(step('switch',null,null,'B'), changed);
});

test('invalid input, a duplicate and independent sessions', () => {
  const a = initial();
  const b = initial();
  const op = {act:'A',type:'keys'};
  const updated = apply(a,op);
  assert.equal(apply(updated,op),updated);
  for (const bad of [{type:'move',id:'missing',zone:'DL'}, {type:'move',id:'mic-1',zone:'ZZ'},
                     {type:'share',act:'B'}, {type:'publish'}]) {
    assert.throws(() => apply(a,{act:'A', ...bad}));
  }
  assert.deepEqual(a,b);
  assert.notEqual(a.acts.A.gear,b.acts.A.gear);
  assert.equal(summary(a).gearCount,3);
});
