// Usage: node bus/tests/passenger-smoke.cjs [directory containing extracted APK assets]
// Exercise the real controls and road simulation in a disposable Chrome profile.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

function checkPassenger() {
  const check = (ok, label) => {
    if (!ok) throw Error([label, rider.phase, $('rLocation').textContent, $('rSub').textContent].join(' / '))
  }
  const tick = (n = 1) => { for (let i = 0; i < n; i++) simulate(.1) }
  const until = (ready, label, limit = 1400) => {
    for (let i = 0; i < limit && !ready(); i++) tick()
    check(ready(), label)
  }
  const phase = name => until(() => rider.phase === name, name)
  const click = (id = 'rMain') => {
    check($(id), 'missing ' + id)
    $(id).click()
  }
  const press = (key, hold) => {
    for (const type of ['keydown', 'keyup']) {
      window.dispatchEvent(new KeyboardEvent(type, { key, code: key === 'v' ? 'KeyV' : '', cancelable: true }))
      if (type === 'keydown') hold?.()
    }
  }
  const ready = () => until(() => rider.bus?.hold > 1 && rider.bus.door > .96, 'stopped at platform', 2400)
  const waitForLine = line => {
    // No interactions here. Other services should stop and depart naturally.
    until(() => rider.bus?.trip === line && $('rSkip') && rider.bus.door > .96, 'arrival ' + line, 15000)
    check(rider.bus.last === rider.walk.station && rider.phase === 'wait', 'wrong platform')
  }
  const sit = (index = 0) => {
    const target = rider.bus
    click()
    phase('choose')
    const time = simTime
    const others = buses.filter(b => b !== target)
    const travelled = others.map(b => b.d + (b.k || 0))
    tick(220)
    check(simTime > time && target.v === 0 && target.door > .9, 'waiting for seat')
    check(others.some((b, i) => travelled[i] !== b.d + (b.k || 0)), 'other lines stopped during seat selection')
    press(String(index + 1))
    phase('ride')
    check(rider.bus === target && rider.seat === index && rider.room, 'wrong service or seat')
    view(true)
  }
  const restart = () => {
    const before = positions()
    window.tvBack()
    click('rRestart')
    check(rider.walk.atHome && positions() === before, 'restart moved buses')
    press('Enter')
    tick(75)
    check(rider.walk.station === stops[0] && rider.phase === 'wait', 'walk to sunshine')
  }
  const positions = () => JSON.stringify(buses.map(b => [b.d, b.k, b.hold, b.v, b.door]))
  const lines = () => Array.from($('rBoard').querySelectorAll('strong'), el => el.firstChild.textContent).join('/')
  const view = third => {
    drawFrame(0, 0)
    check(rider.thirdPerson === third, 'wrong perspective')
    check(localStorage.getItem('yunwan.passenger.view') === (third ? 'third' : 'first'), 'view preference')
    check([...camera.position.toArray(), ...camera.quaternion.toArray()].every(Number.isFinite), 'invalid camera')
    const avatar = rider.avatar
    if (third) {
      check(avatar?.visible && (rider.room || scene).getObjectById(avatar.id) === avatar, 'missing child in active scene')
      const head = avatar.localToWorld(V(0, 1.1, 0)).project(camera)
      check(head.toArray().every(v => Math.abs(v) < 1), 'child outside camera frame')
    } else check(!avatar?.visible, 'child still visible in first person')
    return camera.position.clone()
  }
  const switchViews = () => {
    // Draw both cameras at the same instant, including mid-animation.
    const { phase, bus, seat, room, walk } = rider
    const pos = walk.pos.clone(), fleet = positions(), time = simTime
    const third = view(true)
    click('rView')
    const first = view(false)
    check(first.distanceTo(third) > .1, 'same camera in both views')
    press('v')
    view(true)
    check(rider.phase === phase && rider.bus === bus && rider.seat === seat && rider.room === room &&
      walk.pos.equals(pos) && positions() === fleet && simTime === time, 'changing perspective changed trip')
  }
  check(rider.walk.atHome && buses.length === 5 && buses.every(onRing), 'five services at startup')
  switchViews()
  const initial = buses.map(b => b.d)
  tick(8)
  check(buses.every((b, i) => b.d !== initial[i]), 'services should start before leaving home')
  press('w', () => tick(17))
  check(!rider.walk.station, 'cannot wait behind the shelter')
  press('ArrowUp', () => tick(28))
  check(rider.walk.station === stops[0] && lines() === '101/103/104/105', 'automatic stop board')
  waitForLine('city')
  let before = positions()
  click('rOpposite')
  check(positions() === before && lines() === '102', 'crossing must not dispatch a bus')
  waitForLine('reverse')
  click('rOpposite')
  waitForLine('city')
  const first = rider.bus
  before = positions()
  click('rSkip')
  check(positions() === before && rider.phase === 'wait' && !rider.room, 'skip must not dismiss the bus')
  check($('rMain').textContent === '快进等车', 'wait shortcut')
  press('Enter')
  check(rider.fastWait, 'waiting speed')
  const start = simTime
  frame()
  check(simTime > start && simTime <= start + 1.21, 'bounded fast forward')
  waitForLine('lake')
  check(!rider.fastWait && !first.hold && first.d !== stops[0].d, 'automatic return to normal speed')
  tick(210)
  check(rider.phase === 'wait' && !rider.room, 'standing still must not board')
  waitForLine('peak')
  tick(7)
  switchViews()
  check(!$('rTarget').hidden && $('rTarget').textContent.includes('104'), 'door marker')
  press('ArrowUp', () => until(() => rider.phase === 'approach', 'walk to front door', 32))
  tick(2)
  switchViews()
  phase('board')
  tick(13)
  switchViews()
  phase('choose')
  switchViews()
  press('ArrowRight')
  press('Enter')
  tick(11)
  switchViews()
  phase('ride')
  check(rider.seat === 1 && rider.bus.trip === 'peak', 'remote seat')
  until(() => !rider.bus.hold, 'left sunshine')
  switchViews()
  press(' ')
  press(' ')
  press('ArrowUp', () => {
    ready()
    tick(8)
  })
  check(rider.phase === 'ride', 'no accidental alighting when holding up')
  press('ArrowUp')
  tick(11)
  switchViews()
  phase('exit')
  tick(8)
  switchViews()
  phase('wait')
  switchViews()
  check(rider.walk.station === stops[1] && !rider.room, 'alight at clock tower')
  click('rHome')
  tick(450)
  check(rider.walk.atHome, 'walk back home')

  // Check each circular schedule and the actual platforms, including both hubs.
  const counts = {}
  for (const [line, total] of Object.entries({ city: 12, reverse: 12, lake: 14, peak: 13, all: 17 })) {
    restart()
    if (line === 'reverse') click('rOpposite')
    waitForLine(line)
    sit(2)
    click('rSelect')
    const planned = Array.from($('rChoices').children, b => b.firstChild.textContent)
    check(planned.length === total, line + ' station count')
    window.tvBack()
    for (const [index, name] of planned.entries()) {
      until(() => !rider.bus.hold, 'leave')
      if (index === total - 1) press(' ')
      ready()
      check(rider.bus.last.name === name, 'expected ' + name)
    }
    phase('wait')
    check(rider.walk.station.d === stops[0].d, 'return to sunshine')
    click('rHome')
    tick(180)
    check(rider.walk.atHome, 'return across street')
    counts[line] = planned.length
  }
  restart()
  waitForLine('lake')
  sit()
  click('rSelect')
  const shore = rider.bus.destinations.find(s => !s.peak && !s.shore)
  const choice = Array.from($('rChoices').children).find(b => b.firstChild.textContent === shore.name)
  choice.click()
  until(() => rider.phase === 'wait', 'lake', 12500)
  check(rider.walk.station === shore, 'scenic stop')
  click('rHome')
  waitForLine('all')
  sit(1)
  until(() => rider.walk.atHome, 'transfer back to sunshine', 14000)
  check(!rescue.locked && !$('quiz').open && !rider.room, 'driver event interrupted passenger')
  restart()
  waitForLine('city')
  check($('rLocation').textContent.includes('4 条线路'), 'route count')
  window.tvBack()
  click('rDispatchMenu')
  check(!$('rLine102') && $('rChoices').children.length === 4, 'dispatch direction')
  click('rLine105')
  click('rKeep')
  check(rider.fastWait && $('rSub').textContent.includes('105'), 'dispatch request')
  until(() => !rider.fastWait, 'priority arrival', 15000)
  check(rider.bus?.route === '105' && $('rBoard').textContent.includes('即将到站'), 'wrong priority arrival')
  waitForLine('all')
  click('rOpposite')
  click('rDispatch')
  check($('rChoices').children.length === 1 && $('rLine102'), 'opposite selection')
  click('rLine102')
  click('rKeep')
  if(rider.fastWait)click()
  check(!rider.fastWait, 'cancel priority')
  // Exercise the real dispatch picker, including repeated body changes on
  // one live vehicle. Changing models must leave timetable positions intact.
  click('rOpposite')
  waitForLine('city')
  const service = rider.bus
  const selectModel = id => {
    const fleet = positions()
    click('rDispatch')
    click('rLine101')
    click(service.model === id ? 'rKeep' : 'rModel-' + id)
    drawFrame(0, 0)
    check(buses.length === 5 && service.model === id && service.g.parent === scene &&
      positions() === fleet && service === rider.bus, 'live model ' + id)
  }
  for (const model of Wallet.catalog) selectModel(model.id)
  selectModel('open')
  click()
  phase('floor')
  switchViews()
  press('Enter')
  phase('up')
  tick(11)
  switchViews()
  phase('choose')
  check(rider.upstairs && rider.bus.model === 'open', 'open top selection')
  switchViews()
  press('1')
  phase('ride')
  switchViews()
  check(camera.position.y > rider.bus.g.position.y + 3.6, 'upper deck camera')
  press(' ')
  phase('down')
  tick(10)
  switchViews()
  phase('exit')
  check(!rider.upstairs, 'ground level exit')
  phase('wait')
  waitForLine('city')
  selectModel('double')
  click()
  phase('floor')
  press('ArrowRight')
  press('Enter')
  phase('choose')
  check(!rider.upstairs, 'lower deck choice')
  press('3')
  phase('ride')
  switchViews()
  press(' ')
  phase('wait')
  waitForLine('city')
  selectModel('joint')
  click()
  phase('floor')
  check($('rRear') && $('rFront'), 'section picker')
  press('Enter')
  phase('toRear')
  tick(18)
  switchViews()
  phase('choose')
  check(rider.inRear, 'rear section')
  press('1')
  phase('ride')
  switchViews()
  check(rider.avatar.parent.position.z > 4, 'avatar detached from trailer')
  window.tvBack()
  click('rSeeJoint')
  drawFrame(0, 0)
  check(rider.watchJoint, 'remote joint camera')
  const folds = rider.room.getObjectByName('jointBellows').geometry.attributes.position
  const previous = folds.array.slice()
  until(() => Math.abs(service.trailer.rotation.y) > .24, 'turning', 9000)
  drawFrame(0, 0)
  check(folds.array.every(Number.isFinite) && folds.array.some((v,i) =>
    Math.abs(v - previous[i]) > .12), 'folds must follow the trailer')
  press('b')
  check(!rider.watchJoint, 'return to seat')
  click('rJoint')
  press(' ')
  phase('toFront')
  tick(11)
  switchViews()
  phase('exit')
  check(!rider.inRear && !rider.watchJoint, 'front section exit')
  phase('wait')
  waitForLine('city')
  click()
  phase('floor')
  press('ArrowRight')
  press('Enter')
  phase('choose')
  check(!rider.inRear, 'front section seat')
  press('2')
  phase('ride')
  switchViews()
  return counts
}

async function run(browser, assets) {
  const p = await browser.newPage({ viewport: { width: 1100, height: 620 } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
  if (assets) {
    await p.route('https://bus.invalid/**', route => route.fulfill({
      path: path.join(assets, path.basename(new URL(route.request().url()).pathname))
    }))
    await p.goto('https://bus.invalid/index.html')
  } else await p.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href)
  const before = await p.evaluate(() => {
    Wallet.write({ ...Wallet.read(), balance: 521, rescueTrips: 1, washTrips: 1, streak: 4, bestStreak: 4 })
    return localStorage.getItem('yunwan.collection.1')
  })
  await Promise.all([p.waitForURL('**/river.html?passenger'), p.evaluate(() => document.getElementById('rideEntry').click())])
  // Every browser context starts with no passenger preference. Reload after
  // each change to check storage independently of the in-memory controller.
  assert.equal(await p.evaluate(() => rider.thirdPerson), true)
  await p.keyboard.press('v')
  await p.reload()
  assert.equal(await p.evaluate(() => {
    drawFrame(0, 0)
    return !rider.thirdPerson && !rider.avatar?.visible && camera.position.distanceTo(rider.walk.pos) < .01
  }), true, 'reload should restore first-person eye position')
  await p.evaluate(() => window.tvBack())
  const index = await p.evaluate(() => Array.from($('rChoices').children).indexOf($('rViewSetting')))
  assert.ok(index >= 0, 'missing view setting')
  for (let i = 0; i < index; i++) await p.keyboard.press('ArrowDown')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'rViewSetting')
  await p.keyboard.press('Enter')
  await p.reload()
  assert.equal(await p.evaluate(() => rider.thirdPerson), true, 'reload should restore third person')
  const counts = await p.evaluate(checkPassenger)
  await Promise.all([p.waitForURL('**/index.html'), p.evaluate(() => $('rGarage').click())])
  assert.equal(await p.evaluate(() => localStorage.getItem('yunwan.collection.1')), before)
  assert.deepEqual(errors, [])
  console.log(assets ? 'TV' : 'PC', counts, 'return home and garage save OK')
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
