// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { POOL, ROUNDS, judge, suspects } from '../src/model.js';

const deposits = [{ time: 1, amount: 100, from: 'a' }, { time: 2, amount: 100, from: 'b' }, { time: 3, amount: 487.35, from: 'c' }, { time: 9, amount: 100, from: 'd' }];

test('a reused address beats every other clue', () => {
  assert.deepEqual(suspects(deposits, { amount: 100, to: 'b', time: 5 }), { clue: 'address', found: [deposits[1]] });
});
test('an unusual amount has one match, allowing for a fee', () => {
  assert.deepEqual(suspects(deposits, { amount: 485, to: 'x', time: 5 }), { clue: 'amount', found: [deposits[2]] });
});
test('a common amount keeps everyone who used it, but not later deposits', () => {
  assert.deepEqual(suspects(deposits, { amount: 99.7, to: 'x', time: 5 }).found, [deposits[0], deposits[1]]);
});
test('a part of a deposit could come from any deposit that is large enough', () => {
  assert.deepEqual(suspects(deposits, { amount: 60, to: 'x', time: 5 }), { clue: 'size', found: deposits.slice(0, 3) });
});

const plan = { deposit: 100, route: 'new', withdraw: 99.7, wait: 24 };
test('the worst plan exposes you and the starting plan is one of them', () => {
  assert.equal(judge({ deposit: 487.35, route: 'same', withdraw: 485.89, wait: 1 }).exposed, true);
  assert.equal(judge({ ...plan, deposit: 487.35, withdraw: 485.89 }).exposed, true);
});
test('waiting never makes the crowd smaller', () => {
  const counts = [1, 6, 24, 48, 96, 144].map((wait) => judge({ ...plan, wait }).count);
  assert.deepEqual(counts, [...counts].sort((a, b) => a - b));
  assert.ok(counts.at(-1) > counts[0]);
});
test('paying inside the pool leaves nothing to match', () => {
  assert.deepEqual(judge({ ...plan, route: 'inside' }), { clue: 'none', count: null, exposed: false, misled: false });
});
test('taking out an amount others deposited points the watcher at them', () => {
  const result = judge({ deposit: 200, route: 'new', withdraw: 100, wait: 24 });
  assert.equal(result.misled, true);
  assert.equal(result.exposed, false);
});
test('a careful plan leaves more suspects than a careless one', () => {
  const careless = judge({ ...plan, wait: 1 }).count;
  assert.ok(judge({ ...plan, withdraw: 80, wait: 144 }).count > careless * 3);
});
test('every puzzle has the answer the rules give', () => {
  for (const { deposits: rows, withdrawals, answer } of ROUNDS) {
    const list = rows.map(([, from, amount], time) => ({ time, from, amount }));
    const total = withdrawals.reduce((sum, [, , amount]) => sum + amount, 0);
    const { found } = suspects(list, { amount: total, to: withdrawals[0][1], time: 99 });
    if (answer === null) assert.ok(found.length > 1); else assert.deepEqual(found, [list[answer]]);
  }
});
