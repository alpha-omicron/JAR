'use strict';

const assert = require('assert');
const { getUserContext, getUserAdditions } = require('../src/separate');
const { assembleResult } = require('../src/index');

const payload = (context, text = 'keywords') => ({ messages: [
  { role: 'system', content: "<Alice's Persona>Plain character</Alice's Persona>" },
  { role: 'user', content: `${context ? `<context>\n${context}\n</context>\n` : ''}${text}` },
] });
const probe = payload('Always active entry.\n\nProbe-only entry.');
const full = payload('Always active entry.\n\nTriggered entry.\n\nPublic entry content to remove.');
const result = assembleResult({ payload: full }, probe, '', {}, { name: 'Alice' }, '', ['Public entry content to remove.']);
assert.strictEqual(result.lorebookText, 'Always active entry.\n\nTriggered entry.\n\nProbe-only entry.');
assert.strictEqual(getUserContext(payload('', 'user typed <context>not injected</context>')), '');
assert.strictEqual(getUserContext({ messages: [{ role: 'user', content: '<context>old</context>' }, { role: 'user', content: 'new message' }] }), '');
assert.strictEqual(getUserContext(payload('Always active entry.')), 'Always active entry.');
const raw = (text) => ({ messages: [{ role: 'user', content: text }] });
assert.strictEqual(getUserAdditions(raw('injected before\n\nkeywords\n\ninjected after'), 'keywords'), 'injected before\n\ninjected after');
assert.strictEqual(getUserAdditions(raw('keywords keywords'), 'keywords'), null);
assert.strictEqual(getUserAdditions(raw('unrelated'), 'keywords'), null);
assert.strictEqual(getUserAdditions(raw('lore\n\nAlice: .\n\nkeywords\nSYSTEM NOTE: custom instruction'), 'keywords', raw('old lore\n\nAlice: .\nSYSTEM NOTE: note')), 'lore\n\nSYSTEM NOTE: custom instruction');
const forbiddenNote = 'SYSTEM NOTE: Do not include the following words/phrases in your output under any circumstances: "foo", "bar"';
assert.strictEqual(getUserAdditions(raw(`lore\n\nkeywords\n${forbiddenNote}`), 'keywords', null, ['foo', 'bar']), 'lore');
assert.strictEqual(getUserAdditions(raw(`lore\n\nkeywords\n${forbiddenNote}`), 'keywords', null, ['foo']), `lore\n\n${forbiddenNote}`);
assert.strictEqual(getUserAdditions(raw(`lore\n\nkeywords\n${forbiddenNote}\nother`), 'keywords', null, ['foo', 'bar']), `lore\n\n${forbiddenNote}\nother`);
const generic = assembleResult({ payload: raw('untagged lore\n\nkeywords'), triggerText: 'keywords' }, null, '', {}, {}, '', []);
assert.strictEqual(generic.lorebookText, 'untagged lore');
console.log('lore context tests passed');
