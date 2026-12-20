// Rebuild the passenger picker from the garage's rendered models when the catalog changes.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { pathToFileURL } = require('url')
;(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage()
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
    const data = await page.evaluate(() => {
      const strip = document.createElement('canvas')
      strip.width = 192
      strip.height = 120 * Wallet.catalog.length
      const ctx = strip.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      Wallet.catalog.forEach(({id,color},i) => {
        const el = document.createElement('div')
        el.dataset.id = 'sample-'+id
        el.innerHTML = '<div class="bus-svg-container"></div>'
        document.body.append(el)
        preview({id:el.dataset.id, model:id, color, route:'101', serial:'00101', power:'electric'},true)
        ctx.drawImage(el.querySelector('canvas'),0,120*i,192,120)
        el.remove()
      })
      return strip.toDataURL('image/webp',.94)
    })
    fs.writeFileSync(path.resolve(__dirname,'../rider-buses.webp'),Buffer.from(data.split(',')[1],'base64'))
  } finally { await browser.close() }
})()
