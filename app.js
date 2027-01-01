(function () {
  'use strict'

  const byId = id => document.getElementById(id)
  const shell = byId('mission')
  const stage = byId('stage')
  const canvas = byId('mine')
  const reportRoot = byId('fortune-report-root')
  const mainAction = byId('main-action')
  const subAction = byId('sub-action')
  const fireButton = byId('fire')
  const art = window.FortuneArt
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const treasures = ['bag', 'ingot', 'jade']
  const names = { bag: '福袋', ingot: '金元宝', jade: '翡翠', rock: '石头' }
  const saveKey = 'fortune-mine:round:v1'
  const muteKey = 'fortune-mine:mute'

  function read(key) {
    try { return JSON.parse(window.localStorage.getItem(key)) } catch (_) { return null }
  }

  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)) } catch (_) { /* Private mode can disallow storage. */ }
  }

  const stored = read(saveKey)
  let cleared = stored && Number.isInteger(stored.cleared) && stored.cleared >= 0 && stored.cleared <= 10 ? stored.cleared : 0
  let report = stored && stored.cleared === cleared && stored.report && typeof stored.report === 'object' && !Array.isArray(stored.report) ? stored.report : null
  let muted = read(muteKey) === true
  let audio, volume
  let game, mode, frame = null, last = null, pending = null, effect = null
  let primary = null, secondary = null, shotTarget = null, shownNext, shownLevel
  let collected = new Set(), lastFailure = ''

  const labels = Object.fromEntries(['depth', 'level-name', 'progress', 'rule', 'left', 'next', 'hook-level',
    'hook-name', 'ability', 'overlay', 'order', 'upgrade', 'card-tag', 'card-title', 'card-message',
    'card-detail', 'toast', 'status', 'shaft', 'mute', 'sound-label'].map(id => [id, byId(id)]))
  const text = (id, value) => {
    if (labels[id].textContent !== value) labels[id].textContent = value
  }
  const progress = Array.from({ length: 10 }, () => {
    const dot = document.createElement('i')
    dot.setAttribute('aria-hidden', 'true')
    labels.progress.appendChild(dot)
    return dot
  })

  function saveRound() { write(saveKey, { cleared, report }) }

  const sounds = {
    launch: [[295, 175, .105, 0, 'triangle']],
    hit: [[660, 820, .14, 0], [990, 1150, .18, .06]],
    miss: [[305, 135, .18, 0, 'triangle']],
    win: [[523, 523, .15, 0], [659, 659, .16, .08], [784, 784, .16, .16], [1047, 1047, .28, .24]],
    dive: [[400, 105, .38, 0, 'triangle'], [196, 110, .27, .15]],
    report: [[392, 392, .18, 0], [523, 523, .20, .09], [659, 659, .23, .18], [1047, 1047, .3, .3]]
  }

  function setVolume() {
    if (volume) volume.gain.setValueAtTime(muted || document.hidden ? 0 : .29, audio.currentTime)
    labels.mute.setAttribute('aria-pressed', String(muted))
    text('sound-label', muted ? '音效关' : '音效开')
  }

  function unlock() {
    if (muted) return
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        audio = new Audio()
        volume = audio.createGain()
        volume.connect(audio.destination)
        setVolume()
      }
      if (audio.state !== 'running') audio.resume().catch(() => {})
    } catch (_) { /* Sound is optional. */ }
  }

  function sound(event) {
    if (!audio || !volume || muted || document.hidden) return
    const start = audio.currentTime
    for (const [from, to, duration, offset, type] of sounds[event]) {
      const osc = audio.createOscillator(), gain = audio.createGain(), t = start + offset
      osc.type = type || 'sine'
      osc.frequency.setValueAtTime(from, t)
      osc.frequency.exponentialRampToValueAtTime(to, t + duration)
      gain.gain.setValueAtTime(.001, t)
      gain.gain.exponentialRampToValueAtTime(.34, t + .015)
      gain.gain.exponentialRampToValueAtTime(.001, t + duration)
      osc.connect(gain)
      gain.connect(volume)
      osc.onended = () => { osc.disconnect(); gain.disconnect() }
      osc.start(t)
      osc.stop(t + duration)
    }
  }

  function setMode(value) {
    mode = value
    stage.dataset.mode = value
    labels.overlay.hidden = value === 'play' || value === 'resolving'
    labels.shaft.hidden = value !== 'dive'
    fireButton.disabled = value !== 'play'
    fireButton.setAttribute('aria-disabled', String(value !== 'play' || !game || game.state.phase !== 'aim'))
    if (value === 'dive') fireButton.textContent = '下潜中…'
    else if (value !== 'play') fireButton.textContent = '出钩！'
  }

  function focus(element) { element.focus({ preventScroll: true }) }

  function card({ tag, title, message, detail, order = false, hook = 0, action, alt }) {
    text('card-tag', tag)
    text('card-title', title)
    text('card-message', message)
    text('card-detail', detail || '')
    labels['card-detail'].hidden = !detail
    labels.order.hidden = !order
    labels.upgrade.hidden = !hook
    if (hook && art) art.hookIcon(labels.upgrade, hook)
    primary = action ? action[1] : null
    secondary = alt ? alt[1] : null
    mainAction.hidden = !action
    subAction.hidden = !alt
    if (action) mainAction.textContent = action[0]
    if (alt) subAction.textContent = alt[0]
    if (action) focus(mainAction)
  }

  function renderHUD(state) {
    text('depth', String(state.level).padStart(2, '0'))
    text('level-name', state.name)
    text('rule', state.rule)
    text('left', String(state.left))
    text('next', state.next ? names[state.next] : '—')
    text('hook-level', `Lv. ${String(state.level).padStart(2, '0')}`)
    text('hook-name', state.hookName)
    text('ability', state.ability)
    for (const [index, dot] of progress.entries()) {
      const value = index < cleared ? 'done' : index + 1 === state.level ? 'now' : ''
      if (dot.dataset.state !== value) dot.dataset.state = value
    }
    const score = `已通关 ${cleared} 层`
    if (labels.progress.getAttribute('aria-label') !== score) labels.progress.setAttribute('aria-label', score)
    if (shownNext !== state.next) {
      shownNext = state.next
      art.icon(byId('next-icon'), state.next)
    }
    if (shownLevel !== state.level) {
      shownLevel = state.level
      art.hookIcon(byId('hook-icon'), state.level)
    }
    stage.dataset.phase = state.phase
    if (mode === 'play') {
      const ready = state.phase === 'aim' && !document.hidden
      fireButton.setAttribute('aria-disabled', String(!ready))
      fireButton.textContent = ready ? '出钩！' : state.phase === 'out' ? '出钩中…' : '收钩中…'
    }
  }

  function draw() {
    if (!game) return
    const state = game.state
    art.drawMine(canvas, state, effect, reduce.matches)
    const visible = effect && effect.age < effect.duration && (mode === 'play' || mode === 'resolving')
    labels.toast.hidden = !visible
    if (visible) {
      labels.toast.dataset.tone = effect.hit ? 'good' : 'bad'
      text('toast', effect.message)
    }
  }

  function startLevel(level) {
    game = window.Mine.create(level)
    collected = new Set()
    lastFailure = ''
    effect = null
    shotTarget = null
    pending = null
    last = null
    renderHUD(game.state)
    draw()
  }

  function play() {
    setMode('play')
    last = null
    text('status', `第 ${4 - game.state.left} 钩 · 抓${names[game.state.next]}`)
    renderHUD(game.state)
    focus(fireButton)
    schedule()
  }

  function intro() {
    reportRoot.hidden = true
    reportRoot.textContent = ''
    shell.hidden = false
    window.scrollTo(0, 0)
    if (!window.Mine || !art) {
      setMode('error')
      card({ tag: '矿洞未开启', title: '游戏组件尚未载入', message: '请确认游戏文件完整后刷新页面。',
        action: ['刷新页面', () => window.location.reload()] })
      return
    }
    if (report || cleared === 10) { showReport(); return }
    startLevel(cleared + 1)
    setMode('intro')
    card({
      tag: cleared ? `闯关存档 · 已过 ${cleared} 层` : '闯关图解',
      title: cleared ? '继续下矿' : '三钩集三宝',
      message: '三钩按顺序抓齐，向下闯十层，挑战百万年薪。',
      detail: '抓错、抓到石头或空钩，都消耗一次。',
      order: true,
      action: [cleared ? '继续挑战' : '开始挑战', play],
      alt: cleared ? ['结束结算', showReport] : null
    })
  }

  function fire() {
    if (mode !== 'play' || document.hidden || game.state.phase !== 'aim') return
    unlock()
    const target = game.state.next
    if (!game.fire()) return
    shotTarget = target
    effect = null
    sound('launch')
    text('status', `出钩！目标：${names[target] || '三宝'}`)
    renderHUD(game.state)
    draw()
  }

  function landed(previous, state) {
    const cargo = state.cargo
    const hit = Boolean(cargo && cargo === shotTarget && !collected.has(cargo) && !/^很遗憾/.test(state.feedback))
    let message
    if (hit) {
      const streak = Math.max(state.combo, previous.combo + 1)
      message = streak >= 3 ? '三宝大满贯！' : `${names[cargo]}到手${streak > 1 ? ` · ${streak} 连击` : '！'}`
    } else if (state.feedback && state.feedback !== previous.feedback) {
      message = regret(state.feedback)
    } else {
      const reason = cargo === 'rock' ? '抓到石头了' : !cargo ? '空钩了' :
        collected.has(cargo) ? `重复抓到${names[cargo]}` : `顺序错了，抓到了${names[cargo]}`
      message = regret(reason)
    }
    const removed = previous.items.find(item => item.kind === cargo &&
      !state.items.some(other => other.kind === item.kind && Math.hypot(other.x - item.x, other.y - item.y) < item.r * .25))
    effect = { age: 0, duration: hit ? .72 : 1.2, message, hit, cargo,
      x: state.tip.x, y: state.tip.y, radius: removed ? removed.r : 28 }
    if (cargo && cargo !== 'rock') collected.add(cargo)
    if (!hit) lastFailure = message
    text('status', message)
    sound(hit ? 'hit' : 'miss')
  }

  function regret(message) { return /^很遗憾/.test(message) ? message : `很遗憾，${message}` }

  function observe(previous, state) {
    if (previous.phase === 'out' && state.phase === 'back') landed(previous, state)
    if (state.feedback && state.feedback !== previous.feedback && state.phase !== 'won' && effect && !effect.hit) {
      effect.message = regret(state.feedback)
      effect.age = 0
      lastFailure = effect.message
      text('status', effect.message)
    }
    if (state.phase === 'aim' && (previous.phase !== 'aim' || state.next !== previous.next)) {
      if (!effect) text('status', `第 ${4 - state.left} 钩 · 抓${names[state.next]}`)
    }
    if (state.phase === 'won' || state.phase === 'lost') {
      const won = state.phase === 'won'
      if (won) {
        cleared = Math.max(cleared, state.level)
        saveRound()
        sound('win')
      }
      setMode('resolving')
      pending = { time: reduce.matches ? .15 : won ? .75 : .95, run: () => roundEnd(state, won) }
    }
  }

  function roundEnd(state, won) {
    if (won && cleared === 10) { showReport(); return }
    setMode(won ? 'won' : 'lost')
    const message = won ? '三宝按序入库。要继续向下，还是先请财神批复？' :
      lastFailure || '很遗憾，三钩未能按顺序集齐三宝。'
    text('status', won ? '本层通关' : message)
    card({
      tag: `第 ${state.level} 层 · ${state.name}`,
      title: won ? '三宝大满贯' : '本层挑战未成',
      message,
      detail: won ? `已通关 ${cleared} 层` : '重试不掉层，仍用当前抓钩。',
      action: won ? ['继续下潜', dive] : ['重试本层', () => { startLevel(state.level); play() }],
      alt: ['结束结算', showReport]
    })
    draw()
  }

  function dive() {
    setMode('dive')
    const previousLevel = game.state.level
    const nextLevel = Math.min(10, cleared + 1)
    const nextGame = window.Mine.create(nextLevel)
    const nextState = nextGame.state
    sound('dive')
    text('status', `下潜至第 ${nextLevel} 层`)
    card({ tag: `第 ${previousLevel} 层 → 第 ${nextLevel} 层`, title: nextState.hookName,
      message: nextState.ability, detail: `即将抵达 · ${nextState.name}`, hook: nextLevel })
    pending = { time: reduce.matches ? .42 : 1.35, run: () => {
      game = nextGame
      collected = new Set()
      lastFailure = ''
      effect = null
      shotTarget = null
      last = null
      play()
      draw()
    } }
    schedule()
  }

  function showReport() {
    const renderer = window.FortuneReport
    if (!renderer || typeof renderer.create !== 'function' || typeof renderer.show !== 'function') {
      setMode('error')
      card({ tag: `已通关 ${cleared} 层`, title: '财神批复未载入', message: '本轮通关进度已保留。',
        action: ['刷新页面', () => window.location.reload()],
        alt: cleared < 10 && game ? ['返回闯关', intro] : null })
      return
    }
    if (!report) {
      report = renderer.create(cleared)
      saveRound()
    }
    pending = null
    setMode('report')
    shell.hidden = true
    reportRoot.hidden = false
    renderer.show(reportRoot, report, () => {
      cleared = 0
      report = null
      game = null
      saveRound()
      intro()
    })
    sound('report')
    window.scrollTo(0, 0)
    reportRoot.tabIndex = -1
    focus(reportRoot)
  }

  function running() { return mode === 'play' || Boolean(pending) }

  function schedule() {
    if (frame === null && running() && !document.hidden) frame = window.requestAnimationFrame(tick)
  }

  function tick(now) {
    frame = null
    if (document.hidden || !running()) { last = null; return }
    const dt = last === null ? 0 : Math.min(.05, Math.max(0, (now - last) / 1000))
    last = now
    if (effect) effect.age += dt
    if (pending) {
      pending.time -= dt
      if (pending.time <= 0) {
        const run = pending.run
        pending = null
        run()
      }
    } else if (dt > 0) {
      const previous = game.state
      game.step(dt)
      const state = game.state
      observe(previous, state)
      renderHUD(state)
      if (effect && effect.age >= effect.duration && state.phase === 'aim') {
        effect = null
        text('status', `第 ${4 - state.left} 钩 · 抓${names[state.next]}`)
      }
    }
    if (mode !== 'report') draw()
    schedule()
  }

  function visibility() {
    shell.dataset.paused = String(document.hidden)
    last = null
    if (document.hidden && frame !== null) {
      window.cancelAnimationFrame(frame)
      frame = null
    }
    if (game && mode === 'play') renderHUD(game.state)
    setVolume()
    schedule()
  }

  mainAction.addEventListener('click', () => { if (primary && !document.hidden) { unlock(); primary() } })
  subAction.addEventListener('click', () => { if (secondary && !document.hidden) { unlock(); secondary() } })
  fireButton.addEventListener('click', fire)
  canvas.addEventListener('click', fire)
  reportRoot.addEventListener('fortune-report-change', event => {
    if (mode === 'report' && event.target === reportRoot && event.detail === report) saveRound()
  })
  labels.mute.addEventListener('click', () => {
    muted = !muted
    write(muteKey, muted)
    unlock()
    setVolume()
  })
  document.addEventListener('keydown', event => {
    if (mode !== 'play' || (event.code !== 'Space' && event.key !== ' ') || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target !== fireButton && event.target.closest &&
      event.target.closest('button, input, textarea, select, a, [contenteditable]')) return
    event.preventDefault()
    if (!event.repeat) fire()
  })
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pageshow', visibility)

  if (art) {
    labels.order.querySelectorAll('canvas').forEach(icon => art.icon(icon, icon.dataset.kind))
    art.drawMine(canvas, {
      level: 1, time: 0, origin: { x: 360, y: 245 }, tip: { x: 360, y: 321 }, angle: 0, phase: 'aim',
      items: [], bars: [], preview: [], marker: null, cargo: null
    }, null, reduce.matches)
  }
  setVolume()
  intro()
})()
