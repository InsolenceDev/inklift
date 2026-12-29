import assert from 'node:assert/strict'
import {check} from './check.js'

await check(async ({page, context, byId, click, layout, download}) => {
  async function readDone() {
    await page.waitForFunction(() => !document.querySelector('#scan').disabled, undefined, {timeout: 95000})
    return byId('result').inputValue()
  }
  const sample = await readDone()
  console.log('Sample OCR:', sample, await byId('status').textContent())
  assert.match(sample, /North Pier/i)
  assert.match(sample, /blue gate/i)
  await layout()
  await click('crop')
  await byId('height').fill('380')
  await byId('top').fill('566')
  await click('scan')
  const exampleCrop = await readDone()
  console.log('Example crop:', exampleCrop)
  assert.match(exampleCrop, /blue gate/i)
  assert.doesNotMatch(exampleCrop, /North Pier/i)
  await click('crop')
  const png = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), {width:1060, height:600})
    const c = canvas.getContext('2d')
    c.fillStyle = 'white'
    c.fillRect(0,0,1060,600)
    c.font = 'bold 68px Arial, sans-serif'
    c.fillStyle = 'black'
    c.fillText('Morning delivery',64,110)
    c.fillText('Apples and oranges',64,215)
    c.fillText('Evening collection',64,408)
    c.fillText('Boxes and baskets',64,512)
    return canvas.toDataURL().split(',')[1]
  })
  await context.setOffline(true)
  const file = {name:'Fresh produce.png', mimeType:'image/png',buffer:Buffer.from(png,'base64')}
  await byId('file').setInputFiles(file)
  await page.waitForFunction(() => document.querySelector('#name').textContent==='Fresh produce.png')
  const text = await readDone()
  console.log('File OCR:',text)
  assert.match(text, /Apples and oranges/i)
  assert.match(text, /Boxes and baskets/i)
  for (const width of [320,390,768,1360]) {
    await page.setViewportSize({width,height:880})
    const fits = await page.evaluate(() => {
      const canvas = document.querySelector('#image').getBoundingClientRect()
      const mat = document.querySelector('#mat').getBoundingClientRect()
      return canvas.left >= mat.left && canvas.right <= mat.right && Math.abs(canvas.width / canvas.height - 1060/600) < .01
    })
    assert.ok(fits,'Wide source should fit the image panel at width '+width)
  }
  await click('join')
  assert.match(await byId('result').inputValue(), /Morning delivery Apples/i)
  await click('join')
  assert.equal(await byId('result').inputValue(),text)
  await click('crop')
  await byId('height').fill('650')
  await click('scan')
  assert.match(await byId('error').textContent(),/within the image/)
  const box = await byId('image').boundingBox()
  await page.mouse.move(box.x + box.width - 1,box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x+1,box.y+1,{steps:5})
  await page.mouse.up()
  assert.ok(Math.abs(Number(await byId('height').inputValue())-300)<=4)
  await click('scan')
  const crop = await readDone()
  console.log('Crop OCR:',crop)
  assert.match(crop,/Apples and oranges/i)
  assert.doesNotMatch(crop,/baskets/i)
  await click('rotate')
  assert.equal(await byId('dimensions').textContent(),'600 × 1060')
  assert.equal(await byId('result').inputValue(),crop)
  await page.setViewportSize({width:320,height:820})
  const corrected = 'Apples and oranges\nFresh lemons 🍋'
  await byId('result').fill(corrected)
  page.once('dialog',d=>d.dismiss())
  await click('example')
  assert.equal(await byId('result').inputValue(),corrected)
  assert.equal(await download('save','Fresh produce.txt'),corrected)
  await byId('file').setInputFiles({...file, buffer: Buffer.from('bad file')})
  await byId('error').waitFor()
  assert.match(await byId('error').textContent(),/Could not open/)
  assert.equal(await byId('result').inputValue(),corrected)
  await page.evaluate(()=>{
    document.querySelector('#scan').click()
    document.querySelector('#cancel').click()
  })
  assert.match(await byId('status').textContent(),/cancelled/)
  assert.equal(await byId('result').inputValue(),corrected)
  console.log('Inklift browser checks passed at',page.url())
})
