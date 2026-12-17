import assert from 'node:assert/strict'
import { test } from 'node:test'
import en from '../src/i18n/en.json' with { type: 'json' }
import fr from '../src/i18n/fr.json' with { type: 'json' }

function placeholders(text) {
  return (text.match(/\{\w+\}/g) ?? []).sort()
}

test('every message has a translation with matching placeholders', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort())
  for (const [key, text] of Object.entries(en)) {
    assert.ok(text.trim() && fr[key].trim(), key)
    assert.deepEqual(placeholders(text), placeholders(fr[key]), key)
  }
  for (const key of ['first', 'second']) {
    assert.deepEqual(placeholders(en[key]), ['{date}', '{name}'])
  }
})
