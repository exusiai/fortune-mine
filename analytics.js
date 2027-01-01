;(function () {
  'use strict'

  const { location } = window
  if (location.origin !== 'https://exusiai.github.io' ||
    !/^\/fortune-mine\/(?:index\.html)?$/.test(location.pathname) ||
    typeof window.fetch !== 'function') return

  function count(path, event) {
    const url = new URL('https://exusiai.goatcounter.com/count')
    url.searchParams.set('p', path)
    if (event) url.searchParams.set('e', '1')
    url.searchParams.set('rnd', Math.random().toString(36).slice(2))
    window.fetch(url.href, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer',
      cache: 'no-store', keepalive: true
    }).catch(() => console.warn('Fortune Mine: analytics request unavailable'))
  }

  function pageView() {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', pageView)
    count('/fortune-mine/', false)
  }

  window.FortuneAnalytics = {
    levelCleared(level) {
      if (Number.isInteger(level) && level >= 1 && level <= 10) {
        count(`level-${level}-cleared`, true)
      }
    }
  }

  document.addEventListener('visibilitychange', pageView)
  pageView()
})()
