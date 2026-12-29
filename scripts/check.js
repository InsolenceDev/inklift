import {chromium} from 'playwright-core'
import {AxeBuilder} from '@axe-core/playwright'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {serve} from './serve.js'

export async function check(callback) {
  const {url,server} = process.env.BASE_URL ? {url:process.env.BASE_URL} : await serve()
  let browser
  try {
    browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome')})
    const context = await browser.newContext({acceptDownloads:true, viewport:{width:1360, height:880}})
    const page = await context.newPage()
    const unexpected = []
    context.on('request', request => {
      const address = request.url()
      if (/^https?:/.test(address) && (!address.startsWith(url) || request.method() !== 'GET')) {
        unexpected.push(address)
      }
    })
    page.on('pageerror', error => unexpected.push(error.message))
    page.on('response', res=>{if(res.status()>=400)unexpected.push(res.status()+' '+res.url())})
    page.on('console', msg => { if(msg.type() === 'error') console.error(msg.text()) })
    page.setDefaultTimeout(15000)
    const byId = name => page.locator('#' + name)
    const click = name => byId(name).click()
    async function download(name, filename) {
      const result = page.waitForEvent('download')
      await click(name)
      const download = await result
      assert.equal(download.suggestedFilename(), filename)
      return readFile(await download.path(), 'utf8')
    }
    async function layout() {
      for (const width of [1360,1024,820,768,390,320]) {
        await page.setViewportSize({width,height:880})
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'overflow at ' + width)
        if ([1360,390].includes(width) && process.argv.includes('--preview')) {
          await page.screenshot({path:width===1360?'docs/preview.png':'docs/mobile.png',fullPage:true})
        }
      }
      await page.setViewportSize({width:1360,height:880})
      const {violations} = await new AxeBuilder({page}).analyze()
      assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => [n.target,n.failureSummary])]), [])
    }
    await page.goto(url, {timeout:45000})
    await page.evaluate(() => document.fonts.ready)
    await callback({page, context, byId, click, layout, download})
    assert.deepEqual(unexpected, [])
  } finally {
    await browser?.close()
    server?.close()
  }
}
