import { test } from 'node:test';
import assert from 'node:assert/strict';
import { longest } from '../js/look.js';
test('a heading knows its longest word, so that the letters shrink instead of the word breaking', () => {
  assert.equal(longest('Різні нескінченності'), 14);
  assert.equal(longest('Телескоп «Джеймс Вебб»: машина'), 8);
  assert.equal(longest('Людини-мурахи'), 6); // a hyphen is a fair place to break
  assert.equal(longest(''), 1);
});
