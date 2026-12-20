// Usage: node bus/tests/service-smoke.cjs [directory containing extracted APK assets]
// Requires Playwright and Chrome. Everything runs in a fresh, disposable browser context.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

async function driveTrip(expected) {
  const bus = buses[current]
  if (bus.trip !== expected) throw Error('Wrong trip ' + bus.trip)
  auto = true
  requestDeparture(bus)
  const stats = { quizzes: 0, repairs: 0, construction: 0, wash: 0 }
  const interchanges = []
  let lastStop
  const tick = () => simulate(0.1)
  const waitForReply = async ready => {
    for (let i = 0; i < 200 && !ready(); i++) {
      await new Promise(resolve => setTimeout(resolve, 10))
    }
    if (!ready()) throw Error('Garage did not acknowledge event')
  }
  for (let i = 0; i < 16000 && !(bus.laps && bus.phase === 'parked'); i++) {
    tick()
    if (bus.hold && bus.last !== lastStop) {
      lastStop = bus.last
      if (lastStop?.hub) interchanges.push(lastStop.hub)
    }
    if (bus.washing) stats.wash++
    else if (serviceEvents.show(bus)) stats.construction++
    if ($('quiz').open) {
      stats.quizzes++
      $('answers').firstElementChild.click()
      await waitForReply(() => !$('quizContinue').hidden)
      $('quizContinue').click()
    }
    if (rescue.waiting) {
      stats.repairs++
      $('repair').click()
      $('towSpeed').click()
      $('towSpeed').click()
    }
    if ($('rescueText').textContent.includes('正在结算')) {
      await waitForReply(() => repairLeft(bus) > 0)
    }
    if (repairLeft(bus)) {
      if (repairLeft(bus) !== 30) throw Error('Unexpected repair time')
      window.testTime = bus.repairUntil - 1
      tick()
      if (repairLeft(bus) !== 1 || !rescue.locked) throw Error('Early return')
      window.testTime++
      localStorage.setItem('testTime', String(window.testTime))
      if (embedded) parent.postMessage({ testTime: window.testTime }, '*')
    }
  }
  if (bus.laps !== 1 || bus.phase !== 'parked') throw Error('Stalled at ' + bus.phase + ' ' + $('rescueText').textContent)
  const expectedHubs = expected === 'lake' ? 'airport' : expected === 'peak' ? 'rail' : 'airport,rail'
  if (interchanges.sort().join() !== expectedHubs) throw Error('Wrong interchanges for ' + expected + ' ' + interchanges)
  return stats
}

async function run(browser, tvAssets) {
  const p = await browser.newPage({ viewport: { width: 1100, height: 620 } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  // Advance the game with a fixed time step. Only the repair clock uses wall time.
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 1
    let seed = 127
    Math.random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
    window.testTime = Number(localStorage.getItem('testTime')) || 1800000000000
    Date.now = () => window.testTime
    window.addEventListener('message', e => {
      if (e.data?.testTime) {
        window.testTime = e.data.testTime
        localStorage.setItem('testTime', String(window.testTime))
      }
    })
  })
  if (tvAssets) {
    await p.route('https://bus.invalid/**', route => {
      const name = path.basename(new URL(route.request().url()).pathname)
      return route.fulfill({ path: path.join(tvAssets, name) })
    })
    await p.goto('https://bus.invalid/index.html')
  } else {
    await p.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href)
  }
  await p.evaluate(() => {
    const s = Wallet.read()
    Wallet.write({ ...s, balance: 500, quizCount: 8, streak: 4, bestStreak: 4 })
    refresh()
  })
  const trips = ['all', 'reverse', 'lake', 'peak']
  for (const [i, trip] of trips.entries()) {
    const due = i % 2
    await p.evaluate(({ id, trip }) => {
      Wallet.configure(id, trip)
      Wallet.configure(id)
      refresh()
    }, { id: due + 1, trip })
    const loaded = p.waitForEvent('framenavigated', f => f.url().includes('/river.html?'))
    await p.click('#drive')
    const f = await loaded
    await f.waitForFunction(() => typeof rescue !== 'undefined', null, { polling: 100 })
    if (i === 0) {
      await f.evaluate(() => {
        deposit(2)
        if (purse.quizCount !== 8 || purse.streak !== 4) throw Error('Lost quiz progress')
        $('settingsButton').click()
        const before = simTime
        simulate(0.1)
        settings.close()
        if (before !== simTime) throw Error('Settings did not pause simulation')
      })
    }
    const stats = await f.evaluate(driveTrip, trip)
    console.log(tvAssets ? 'TV' : 'PC', trip, stats)
    assert.deepEqual(stats, { quizzes: 1, repairs: due, construction: 100, wash: 120 * due })
    if (tvAssets) await f.click('#settingsButton')
    await f.click('a[href="index.html"]')
    await p.waitForFunction(() => !document.querySelector('iframe') && !!document.getElementById('drive'), null, { polling: 100 })
    const saved = await p.evaluate(() => Wallet.read())
    assert.equal(saved.rescueTrips, 1 - due)
    assert.equal(saved.washTrips, 1 - due)
    assert.equal(saved.quizCount, 9 + i)
    assert.ok(!saved.buses.some(b => b.resume || b.fault))
    if (!i) assert.equal(saved.balance, 502)
  }
  // Reproduce the two data-loss bugs in the same garage as the completed trips.
  await p.evaluate(() => {
    const before = Wallet.read()
    Wallet.credit(1000)
    $('trip').value = 'city'
    $('trip').dispatchEvent(new Event('change'))
    if (Wallet.read().balance !== before.balance + 1000) throw Error('Stale garage overwrote income')
    $('more').click()
    document.querySelector('#city .primary').click()
    const pay = $('pay')
    pay.click()
    pay.click()
    const after = Wallet.read()
    if (after.balance !== before.balance + 1000 - Wallet.design('city').price ||
        after.buses.length !== before.buses.length + 1) throw Error('Duplicate order')
    const bus = after.buses.find(b => b.id === after.selected)
    bus.repairUntil = Date.now() + 30000
    Wallet.write(after)
    refresh()
    if (!$('drive').disabled || !$('style').disabled) throw Error('Repair lock bypassed')
  })
  assert.deepEqual(errors, [])
  await p.context().close()
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--allow-file-access-from-files'] })
  try {
    await run(browser)
    if (process.argv[2]) await run(browser, path.resolve(process.argv[2]))
  } finally {
    await browser.close()
  }
}
main().catch(e => { console.error(e); process.exitCode = 1 })
