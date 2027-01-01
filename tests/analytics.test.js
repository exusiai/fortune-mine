const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')
const { runInNewContext } = require('node:vm')

const script = readFileSync(join(__dirname, '..', 'analytics.js'), 'utf8')

function load(address, visibilityState = 'visible') {
  const requests = []
  const listeners = new Set()
  const window = {
    location: new URL(address),
    fetch(url, options) {
      requests.push([new URL(url), options])
      return Promise.resolve()
    }
  }
  const document = {
    visibilityState,
    addEventListener(_, listener) { listeners.add(listener) },
    removeEventListener(_, listener) { listeners.delete(listener) }
  }
  runInNewContext(script, { window, document, URL })
  return { window, requests, show() {
    document.visibilityState = 'visible'
    for (const listener of listeners) listener()
  } }
}

test('counts a visible visit once and only sends fixed completion events', () => {
  const { window, requests, show } = load('https://exusiai.github.io/fortune-mine/?goal=private#secret', 'hidden')
  assert.equal(requests.length, 0)
  show()
  show()
  window.FortuneAnalytics.levelCleared(1)
  window.FortuneAnalytics.levelCleared(10)
  window.FortuneAnalytics.levelCleared('private')
  window.FortuneAnalytics.levelCleared(0)
  assert.deepEqual(requests.map(([url]) => [url.searchParams.get('p'), url.searchParams.get('e')]), [
    ['/fortune-mine/', null], ['level-1-cleared', '1'], ['level-10-cleared', '1']
  ])
  for (const [url, options] of requests) {
    assert.equal(url.origin + url.pathname, 'https://exusiai.goatcounter.com/count')
    assert.equal(url.hash, '')
    assert.ok([...url.searchParams.keys()].every(key => ['p', 'e', 'rnd'].includes(key)))
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
  }
})

test('does not activate analytics on local or unrelated pages', () => {
  for (const url of ['http://localhost/fortune-mine/', 'https://exusiai.github.io/other/']) {
    const { window, requests } = load(url)
    assert.equal(window.FortuneAnalytics, undefined)
    assert.equal(requests.length, 0)
  }
})
