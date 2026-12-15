'use strict';

const assert = require('assert');
const capture = require('../src/capture');
const auto = require('../src/autotrigger');
const store = require('../src/captureStore');
const publicLore = require('../src/publiclore');

const id = '12345678-1234-1234-1234-123456789abc';
const chat = {
  chat: { id: '123', character_id: id },
  character: { id, name: 'Alice', first_message: 'primary', first_messages: ['primary', 'alternate'] },
};
let meta = { id, name: 'Alice display', chat_name: 'Alice', allow_proxy: false, showdefinition: false, description: 'Public bio' };
let saved;
const page = { url: () => 'https://janitorai.com/', goto: async () => {} };
capture.BrowserManager.prototype.withBrowser = async (fn) => fn({ pages: () => [page] });
capture.requireLogin = async () => {};
capture.getAvatarUrl = async () => null;
capture.downloadAvatar = async () => 'data:image/png;base64,abc';
auto.fetchChat = async () => chat;
auto.fetchCharacter = async () => meta;
auto.createChat = async () => { throw new Error('must reuse linked chat for greetings'); };
publicLore.fetchPublicLorebooks = async () => [];
store.findByCharacterId = () => null;
store.saveInspection = (record) => (saved = { id: 'record', ...record });

const { app } = require('../src/index');

(async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/chat-import`;
    const run = async () => {
      const response = await fetch(url, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat: '123' }),
      });
      assert.strictEqual(response.status, 200, JSON.stringify(await response.json()));
    };
    await run();
    assert.strictEqual(saved.cardPublic, false);
    assert.strictEqual(saved.character.definitionSource, 'partial');
    assert.strictEqual(saved.character.name, 'Alice');
    assert.strictEqual(saved.character.firstMessage, 'primary');
    assert.deepStrictEqual(saved.character.alternateGreetings, ['alternate']);
    assert.strictEqual(saved.character.creatorNotes, 'Public bio');
    assert.strictEqual(saved.character.description, '');
    assert.strictEqual(saved.conversations[0].chatId, '123');

    meta = { ...meta, allow_proxy: true };
    await run();
    assert.strictEqual(saved.cardPublic, false);
    assert.strictEqual(saved.character.definitionSource, 'pending');

    meta = { ...meta, showdefinition: true, personality: 'public persona' };
    await run();
    assert.strictEqual(saved.cardPublic, true);
    assert.strictEqual(saved.character.description, 'public persona');
    assert.strictEqual(saved.character.name, 'Alice');

    meta = { ...meta, name: '', chat_name: 'Chat only' };
    await run();
    assert.strictEqual(saved.characterName, 'Chat only');
    assert.strictEqual(saved.character.name, 'Chat only');
    meta = { ...meta, name: 'Display only', chat_name: '' };
    await run();
    assert.strictEqual(saved.characterName, 'Display only');
    assert.strictEqual(saved.character.name, 'Display only');
    console.log('chat import tests passed');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
