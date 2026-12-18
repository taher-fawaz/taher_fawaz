import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aspectRatio, formatSize, readGameMessage, safePlayUrl } from './games.ts'

test('safePlayUrl accepts only game builds on the games origin', () => {
  assert.equal(safePlayUrl('https://games.taherfawaz.com/bug-hunt/index.html'), 'https://games.taherfawaz.com/bug-hunt/index.html')
  assert.equal(safePlayUrl('https://games.taherfawaz.com/bug-hunt/index.html#x'), 'https://games.taherfawaz.com/bug-hunt/index.html')
  assert.equal(safePlayUrl('http://games.taherfawaz.com/bug-hunt/index.html'), null)
  assert.equal(safePlayUrl('https://games.taherfawaz.com.evil.com/bug-hunt/index.html'), null)
  assert.equal(safePlayUrl('https://evil.com/?https://games.taherfawaz.com/a/index.html'), null)
  assert.equal(safePlayUrl('https://user@games.taherfawaz.com/a/index.html'), null)
  assert.equal(safePlayUrl('https://games.taherfawaz.com/a/../b/index.html'), 'https://games.taherfawaz.com/b/index.html')
  assert.equal(safePlayUrl('https://games.taherfawaz.com/shadow-and-light/'), 'https://games.taherfawaz.com/shadow-and-light/')
  assert.equal(safePlayUrl('https://games.taherfawaz.com/shadow-and-light'), null)
  assert.equal(safePlayUrl('https://games.taherfawaz.com/a/b/'), null)
  assert.equal(safePlayUrl('https://games.taherfawaz.com/'), null)
  assert.equal(safePlayUrl('javascript:alert(1)'), null)
  assert.equal(safePlayUrl(''), null)
  assert.equal(safePlayUrl(undefined), null)
})

test('aspectRatio maps known values and falls back to 16:9', () => {
  assert.equal(aspectRatio('9:16'), '9 / 16')
  assert.equal(aspectRatio('weird'), '16 / 9')
  assert.equal(aspectRatio(undefined), '16 / 9')
})

test('formatSize', () => {
  assert.equal(formatSize(8.84, 'en'), '8.8 MB')
  assert.equal(formatSize(23.4, 'en'), '23 MB')
  assert.equal(formatSize(0, 'en'), null)
  assert.equal(formatSize(8.8, 'ar'), '8.8 ميجابايت')
})

test('readGameMessage only trusts webminis messages from the games origin', () => {
  const o = 'https://games.taherfawaz.com'
  assert.deepEqual(readGameMessage(o, { source: 'webminis', game: 'shadow-and-light', type: 'ready' }), { type: 'ready' })
  assert.deepEqual(readGameMessage(o, { source: 'webminis', type: 'progress', progress: 0.42 }), { type: 'progress', progress: 0.42 })
  assert.deepEqual(readGameMessage(o, { source: 'webminis', type: 'progress', progress: 7 }), { type: 'progress', progress: 1 })
  assert.deepEqual(readGameMessage(o, { source: 'webminis', type: 'error', message: 42 }), { type: 'error', message: undefined })
  assert.equal(readGameMessage('https://evil.com', { source: 'webminis', type: 'ready' }), null)
  assert.equal(readGameMessage(o, { type: 'ready' }), null)
  assert.equal(readGameMessage(o, 'ready'), null)
})
