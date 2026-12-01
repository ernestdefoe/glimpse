// The alert text renders the member's name. Runs each notification string from locale/en.yml through
// format-message the way core's Translator.trans does (it takes a `user` parameter away and hands it on
// as `username`, and shows a missing parameter as "{undefined}"), with the parameters extend.ts passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import formatMessage from 'format-message';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const strings = Object.fromEntries([...read('../../locale/en.yml').matchAll(/^ {6}(glimpse\w+): "(.*)"$/gm)].map(([, key, text]) => [key, text]));

// The keys of the object extend.ts hands to t(`notifications.${type}`, { ... }).
const call = read('../src/forum/extend.ts').match(/t\(`notifications\.\$\{type\}`, \{([^}]*)\}\)/);
const passed = [...(call?.[1] ?? '').matchAll(/(\w+):/g)].map(([, key]) => key);

function trans(message, parameters) {
  const params = { ...parameters };
  if ('user' in params) {
    params.username ??= params.user;
    delete params.user;
  }
  formatMessage.setup({ missingTranslation: 'ignore' });

  return formatMessage.rich(message, params).map((part) => (part === undefined ? '{undefined}' : part));
}

test('extend.ts passes the member as {name}', () => {
  assert.deepEqual(passed, ['name']);
});

test('every alert shows the member name, then the same English as before', () => {
  const member = { tag: 'span', attrs: { className: 'username' }, children: 'Maya Lin' };
  const expected = {
    glimpseMentioned: ' mentioned you in their story',
    glimpseNewStory: ' posted a story',
  };

  assert.deepEqual(Object.keys(strings).sort(), Object.keys(expected));
  for (const [key, rest] of Object.entries(expected)) {
    assert.deepEqual(trans(strings[key], Object.fromEntries(passed.map((name) => [name, member]))), [member, rest], key);
  }
});
