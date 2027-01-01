'use strict'
const assert = require('assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')

const source = fs.readFileSync(path.join(__dirname, '..', 'report.js'), 'utf8')
const math = Object.create(Math)
const context = { Math: math, Date, Number, Object, Array, String, RangeError, TypeError }
vm.createContext(context)
vm.runInContext(source, context)
const report = context.FortuneReport

function draw(cleared, amountRandom, keyRandom) {
  const values = [amountRandom, keyRandom]
  math.random = () => {
    assert(values.length, 'unexpected extra random draw')
    return values.shift()
  }
  const data = report.create(cleared)
  assert.strictEqual(values.length, 0)
  return data
}

class Element {
  constructor() {
    this.style = {}
    this.events = {}
    this.children = []
    this.attrs = {}
    this.classList = { add: name => { this.className = name } }
    this.hidden = false
    this.value = ''
  }
  setAttribute(name, value) { this.attrs[name] = value }
  addEventListener(name, fn) { this.events[name] = fn }
  append(...children) { this.children.push(...children) }
  remove() { this.removed = true }
  select() {}
  click() { if (this.events.click) return this.events.click() }
  dispatchEvent(event) { this.lastEvent = event }
}

function fakeDOM(options) {
  options = options || {}
  const elements = {}
  const root = new Element()
  root.querySelector = selector => elements[selector] || (elements[selector] = new Element())
  const navigator = options.navigator || {}
  const win = {
    navigator, location: { origin: 'https://example.test', pathname: '/fortune-mine/', search: '?goal=secret', hash: '#secret' },
    CustomEvent: class { constructor(type, init) { this.type = type; Object.assign(this, init) } },
    File: class { constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts.type } }
  }
  const canvasContext = new Proxy({}, { get: (target, key) => target[key] || (() => {}) })
  const doc = {
    defaultView: win,
    createElement(tag) {
      const el = new Element()
      if (tag === 'canvas') {
        el.getContext = () => options.noCanvas ? null : canvasContext
        el.toDataURL = () => 'data:image/png;base64,test'
        el.toBlob = callback => callback({ type: 'image/png' })
      }
      if (tag === 'a') el.click = () => { doc.download = { href: el.href, name: el.download } }
      return el
    },
    execCommand: () => options.copyFallback !== false
  }
  root.ownerDocument = doc
  return { root, elements, doc }
}

async function main() {
  const ranges = [[100, 199], [200, 299], [300, 399], [400, 499], [500, 599], [600, 699], [700, 799], [800, 899], [900, 949], [950, 999], [1001, 1200]]
  ranges.forEach(([min, max], cleared) => {
    for (const [random, expected] of [[0, min], [1 - Number.EPSILON, max]]) {
      const data = draw(cleared, random, 0)
      assert.strictEqual(data.tenths, expected, `tier ${cleared} boundary`)
      assert.strictEqual(data.total, (expected / 10).toFixed(1))
      assert.strictEqual(data.cleared, cleared)
      assert.strictEqual(data.sources.reduce((a, s) => a + s.pct, 0), 100)
      assert.strictEqual(data.periods.reduce((a, s) => a + s.pct, 0), 100)
      assert.strictEqual(data.sources.reduce((a, s) => a + s.value, 0), expected * 1000)
      assert.strictEqual(data.periods.reduce((a, s) => a + s.value, 0), expected * 1000)
      assert.strictEqual(data.periods.length, 3)
      assert.strictEqual(JSON.parse(JSON.stringify(data)).total, data.total)
    }
  })
  for (const bad of [-1, 11, 1.5, '1', null, NaN, Infinity]) assert.throws(() => report.create(bad), /整数/)
  for (let k = 0; k < 240; k++) {
    const data = draw(10, (k % 200) / 200, (k + 0.1) / 240)
    const yuan = data.tenths * 1000
    assert.strictEqual(data.sources.reduce((a, s) => a + s.value, 0), yuan)
    assert.strictEqual(data.periods.reduce((a, s) => a + s.value, 0), yuan)
    assert.strictEqual(data.sources.reduce((a, s) => a + s.pct, 0), 100)
    assert.strictEqual(data.periods.reduce((a, s) => a + s.pct, 0), 100)
  }
  const data = draw(10, 0.5, 0.7)
  const original = JSON.stringify(data)
  let restarted = 0
  const first = fakeDOM()
  math.random = () => { throw new Error('redraw during display') }
  report.show(first.root, data, () => { restarted++ })
  assert.strictEqual(JSON.stringify(data), original)
  assert(first.elements['.fr-score'].textContent.includes('10 层'))
  assert.strictEqual(first.elements['.fr-legend'].children.length, 5)
  assert.strictEqual(first.elements['.fr-periods'].children.length, 3)
  assert(first.elements['.fr-pie'].style.background.includes('conic-gradient'))
  first.elements['.fr-goal-input'].value = '999.25'
  first.elements['.fr-goal-input'].events.input()
  assert.strictEqual(data.goal, '999.25')
  assert.strictEqual(first.root.lastEvent.type, 'fortune-report-change')
  assert(first.elements['.fr-goal-message'].textContent.includes('还差'))
  first.elements['.fr-goal-input'].value = '-1'
  first.elements['.fr-goal-input'].events.input()
  assert(first.elements['.fr-goal-message'].textContent.includes('请输入正数'))
  first.elements['.fr-goal-input'].value = '999.25'
  first.elements['.fr-goal-input'].events.input()
  first.elements['.fr-restart'].click()
  assert.strictEqual(restarted, 1)
  await first.elements['.fr-copy'].click()
  assert(first.elements['.fr-status'].textContent.includes('已复制'))
  first.elements['.fr-save'].click()
  assert.strictEqual(first.doc.download.href, 'data:image/png;base64,test')
  await first.elements['.fr-share'].click()
  assert(first.elements['.fr-status'].textContent.includes('不支持'))

  let payload, copied
  const second = fakeDOM({ navigator: {
    share: async p => { payload = p },
    canShare: () => true,
    clipboard: { writeText: async text => { copied = text } }
  } })
  report.show(second.root, JSON.parse(JSON.stringify(data)))
  await second.elements['.fr-share'].click()
  assert.strictEqual(payload.url, 'https://example.test/fortune-mine/')
  assert.strictEqual(payload.files[0].name, '财神批复.png')
  assert(!JSON.stringify(payload).includes('999.25'))
  assert.strictEqual(second.elements['.fr-goal-input'].value, '999.25')
  assert.strictEqual(second.elements['.fr-score'].textContent, first.elements['.fr-score'].textContent)
  await second.elements['.fr-copy'].click()
  assert.strictEqual(copied, 'https://example.test/fortune-mine/')
  const linkOnly = fakeDOM({ navigator: { share: async p => { payload = p }, canShare: () => false } })
  report.show(linkOnly.root, data)
  await linkOnly.elements['.fr-share'].click()
  assert.strictEqual(payload.files, undefined)
  assert.strictEqual(payload.url, 'https://example.test/fortune-mine/')
  const rejected = fakeDOM({ navigator: { share: async () => { throw new Error('share failed') } } })
  report.show(rejected.root, data)
  await rejected.elements['.fr-share'].click()
  assert(rejected.elements['.fr-status'].textContent.includes('分享未完成'))
  const failed = fakeDOM({ noCanvas: true, copyFallback: false })
  report.show(failed.root, data)
  assert.strictEqual(failed.elements['.fr-save'].disabled, true)
  assert.strictEqual(failed.elements['.fr-poster-error'].hidden, false)
  await failed.elements['.fr-copy'].click()
  assert(failed.elements['.fr-status'].textContent.includes('手动复制'))
  console.log('通过：11 档上下边界、金额拆分、持久化、目标、分享、复制、海报和重开。')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
