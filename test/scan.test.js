import test from 'node:test'
import assert from 'node:assert/strict'
import {imageSize, bounds, stats, filename, paragraphs} from '../src/scan.js'

test('limits canvas resolution without stretching or upsampling', () => {
  assert.deepEqual(imageSize(900,1200), {width:900,height:1200})
  assert.deepEqual(imageSize(6000,4000), {width:3000,height:2000})
  assert.deepEqual(imageSize(1,8000), {width:1,height:3000})
  assert.throws(() => imageSize(8000,8000))
  assert.throws(() => imageSize(0,0))
})
test('clips a reverse-dragged selection to image bounds', () => {
  const a = {x:430.3,y:-6}, b = {x:69.8,y:80}
  const expected = {left:70,top:0,width:330,height:80}
  assert.deepEqual(bounds(a,b,400,130),expected)
  assert.deepEqual(bounds(b,a,400,130),expected)
})
test('counts edited text, including Unicode code points', () => {
  assert.deepEqual(stats(''), {words:0,characters:0})
  assert.deepEqual(stats('A   B\n🐚'), {words:3,characters:7})
})
test('keeps multiple dots in export name', () => {
  assert.equal(filename('Page.03.PNG'), 'Page.03.txt')
  assert.equal(filename('June:2'), 'June_2.txt')
  assert.equal(filename('.jpg'), 'scan.txt')
})
test('unwraps lines within paragraphs without guessing hyphenation', () => {
  assert.equal(paragraphs('\nAlpha   \n beta\n \nGamma.\n'), 'Alpha beta\n\nGamma.')
})
