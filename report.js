(function (global) {
  'use strict'

  const captions = [
    ['本人拒绝内卷', '余额除外。'], ['我已下班', '钱还在加班。'],
    ['没什么大志', '想全款买周一。'], ['今年不追高', '除了工资条。'],
    ['我的理想职业', '周末延长员。'], ['工作是副业', '主业是过周末。'],
    ['人还没睡醒', '房租先到了。'], ['我负责躺平', '钱负责上进。'],
    ['情绪很稳定', '因为到账了。'], ['老板画的饼', '我申请了折现。'],
    ['不想回消息', '除了收款提醒。'], ['我没变成熟', '只是变有钱了。']
  ]
  const blessings = [
    '愿你口袋有钱，身边有人，心里有光！', '愿你工资节节高，下班日日早！',
    '祝你财源滚滚来，好事双双到！', '愿你卡里有余，日子有趣，四季有福！',
    '祝你开门见喜，抬头见财，转身遇贵人！', '愿你有钱看世界，也有闲陪家人！',
    '祝你福星高照，正财偏财都来报到！', '愿你忙有所获，闲有所乐，年年有余！',
    '祝你存款多几个零，烦恼统统清零！', '愿你一路生花，一路生财，一路平安！',
    '祝你喜事连连，红包满满，笑口常开！', '愿你手里有余钱，桌上常有团圆饭！'
  ]
  const names = ['股票', '工资', '收租', '副业', '锦鲤红包']
  const colors = ['#c53b29', '#f49a25', '#167972', '#74478e', '#de577e']
  const mixes = [[30, 20, 15, 25, 10], [25, 35, 15, 20, 5], [20, 30, 25, 15, 10], [35, 25, 10, 15, 15]]
  const schedules = [[20, 35, 45], [30, 25, 45], [25, 40, 35], [35, 25, 40]]
  const periodNames = ['1–4 月', '5–8 月', '9–12 月']
  const periodLines = [
    ['开门红！红包还没拆完，奖金就到了。', '春风送喜，开工第一单就讨了个好彩头！', '迎春接福，贵人带着新机会来敲门！', '新岁添金，压岁钱给小金库打了个底！', '春暖花开，盼了好久的加薪也开了花！'],
    ['夏日生金，随手做的小副业接单啦！', '好事成双，涨了工资还多了带薪假！', '荷包鼓鼓，冰西瓜自由，旅行也自由！', '贵人搭把手，老朋友带来了新生意！', '一路顺风，出门看风景，回家收好消息！'],
    ['金秋大丰收，奖金比月饼还厚实！', '岁末添福，年终奖把购物车清空了！', '年年有余，给爸妈的红包又厚了一层！', '喜上加喜，尾款到账，团圆饭也开席！', '福气满仓，攒够了明年出发的旅费！']
  ]
  const ranges = [[100, 199], [200, 299], [300, 399], [400, 499], [500, 599], [600, 699], [700, 799], [800, 899], [900, 949], [950, 999], [1001, 1200]]

  function split(total, percentages) {
    let remaining = total
    return percentages.map((pct, i) => {
      const value = i === percentages.length - 1 ? remaining : Math.floor(total * pct / 100)
      remaining -= value
      return value
    })
  }

  function create(cleared) {
    if (!Number.isInteger(cleared) || cleared < 0 || cleared > 10) {
      throw new RangeError('已通关层数必须是 0 至 10 的整数')
    }
    const [min, max] = ranges[cleared]
    const tenths = min + Math.floor(Math.random() * (max - min + 1))
    const key = Math.floor(Math.random() * 240)
    const yuan = tenths * 1000
    const mix = mixes[key % mixes.length]
    const schedule = schedules[Math.floor(key / 4) % schedules.length]
    const sourceValues = split(yuan, mix)
    const periodValues = split(yuan, schedule)
    return {
      version: 1, cleared, year: new Date().getFullYear() + 1,
      key, tenths, total: (tenths / 10).toFixed(1), goal: '',
      caption: captions[key % captions.length].slice(),
      blessing: blessings[key % blessings.length],
      sources: names.map((name, i) => ({ name, color: colors[i], pct: mix[i], value: sourceValues[i] })),
      periods: periodNames.map((time, i) => ({
        time, pct: schedule[i], value: periodValues[i],
        line: periodLines[i][Math.floor(key / Math.pow(5, i)) % periodLines[i].length]
      }))
    }
  }

  function poster(canvas, data) {
    canvas.width = 1080
    canvas.height = 1350
    const c = canvas.getContext('2d')
    if (!c) throw new Error('浏览器无法生成海报')
    c.scale(1.5, 1.5)
    const ink = '#211924', ivory = '#fff4d6', yellow = '#ffdb44', red = '#ef4023'
    function box(x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h) }
    function dot(x, y, r, color) {
      c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
    }
    function text(str, x, y, size, color, align, width) {
      c.font = `bold ${size}px sans-serif`; c.fillStyle = color
      c.textAlign = align || 'left'; c.textBaseline = 'middle'
      c.fillText(str, x, y, width || 630)
    }
    function star(x, y, r) {
      c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y)
      c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y)
      c.quadraticCurveTo(x, y, x, y - r); c.fillStyle = ink; c.fill()
    }
    box(0, 0, 720, 900, [ivory, '#ffde53', '#ffc9dc', '#c2e8f4'][data.key % 4])
    box(39, 40, 214, 48, ink)
    text('财神批复  /  ' + data.year, 146, 65, 24, ivory, 'center')
    text('NO. ' + String(data.key + 1).padStart(5, '0'), 677, 65, 24, ink, 'right')
    c.save(); c.translate(41, 167); c.rotate(-0.045)
    text(data.caption[0], 0, 0, 87, ink)
    box(-4, 56, 638, 100, red); text(data.caption[1], 10, 106, 80, '#fff9df', 'left', 614)
    c.restore()
    c.save(); c.translate(532, 493); c.rotate(0.14)
    for (const [pad, color] of [[14, ivory], [6, ink], [0, red]]) {
      dot(0, -55, 82 + pad, color); dot(0, 15, 107 + pad, color)
      box(-134 - pad, -75 - pad, 268 + 2 * pad, 36 + 2 * pad, color)
      for (const x of [-135, 135]) dot(x, -57, 18 + pad, color)
    }
    dot(0, 12, 101, ink); dot(0, 1, 87, '#ffbb7c')
    box(-100, -94, 200, 47, ink); box(-95, -88, 190, 35, yellow)
    dot(0, -70, 25, ink); dot(0, -70, 18, '#48ceae'); dot(-5, -75, 5, ivory)
    box(-96, -23, 192, 16, ink)
    for (const x of [-43, 43]) {
      dot(x, 2, 39, ink); box(x - 20, -13, 16, 7, ivory)
      dot(x * 0.5, 62, 26, ink); dot(x * 1.49, 46, 10, '#ff8062')
    }
    dot(0, 36, 15, '#f68a55'); c.restore()
    star(332, 396, 34); star(652, 352, 21)
    text('我闯过了 ' + data.cleared + ' 层', 46, 382, 40, ink)
    text('明年我能赚', 46, 446, 34, ink)
    text(data.total, 38, 535, 108, ink, 'left', 296); text('万', 344, 555, 48, ink)
    for (let x = 24; x < 690; x += 24) box(x, 648, 13, 3, ink)
    dot(0, 650, 15, ink); dot(720, 650, 15, ink)
    text(data.blessing, 360, 718, 31, ink, 'center', 650)
    for (let i = 0, x = 45; x < 295; i++) {
      const w = 2 + ((data.key + i * 17) % 7); box(x, 798, w, 54, ink); x += w + 4
    }
    text('新春脑洞 · 仅供娱乐', 676, 824, 24, ink, 'right')
  }

  function show(root, data, onRestart) {
    if (!root || typeof root.querySelector !== 'function') throw new TypeError('需要报告容器')
    if (!data || !Array.isArray(data.sources) || !Array.isArray(data.periods)) throw new TypeError('报告数据无效')
    root.classList.add('fortune-report')
    root.innerHTML = `
      <section class="fr-page" aria-label="收入报告">
        <h1>财神批复</h1><p class="fr-score"></p>
        <img class="fr-poster" alt="">
        <div class="fr-poster-error" hidden>海报生成失败，仍可查看收入报告。</div>
        <p class="fr-blessing"></p>
        <div class="fr-goal"><label>许个目标（选填，万元）<input class="fr-goal-input" type="text" inputmode="decimal" autocomplete="off" placeholder="输入目标"></label><p class="fr-goal-message" aria-live="polite"></p></div>
        <section class="fr-card"><h2>钱从哪儿来？</h2><div class="fr-chart"><div class="fr-pie" role="img"></div><ul class="fr-legend"></ul></div></section>
        <section class="fr-card"><h2>什么时候进账？</h2><ol class="fr-periods"></ol></section>
        <div class="fr-actions"><button type="button" class="fr-share">分享给朋友</button><button type="button" class="fr-copy">复制游戏链接</button><button type="button" class="fr-save">保存海报</button><button type="button" class="fr-restart">新一轮</button></div>
        <p class="fr-status" role="status" aria-live="polite"></p><p class="fr-note">游戏结果仅供娱乐 · 非收入预测或投资建议</p>
      </section>`
    const q = selector => root.querySelector(selector)
    const doc = root.ownerDocument
    const win = doc.defaultView || global
    q('.fr-score').textContent = `我闯过了 ${data.cleared} 层 · 明年收入 ${data.total} 万元`
    q('.fr-blessing').textContent = data.blessing
    const money = n => Number(n).toLocaleString('zh-CN')
    let cumulative = 0
    const segments = data.sources.map(source => {
      const start = cumulative; cumulative += source.pct
      return `${source.color} ${start}% ${cumulative}%`
    })
    const pie = q('.fr-pie')
    pie.style.background = `conic-gradient(${segments.join(',')})`
    pie.setAttribute('aria-label', '收入来源：' + data.sources.map(s => `${s.name} ${s.pct}%`).join('，'))
    data.sources.forEach(source => {
      const li = doc.createElement('li'), dot = doc.createElement('span'), text = doc.createElement('span'), value = doc.createElement('strong')
      dot.className = 'fr-dot'; dot.style.backgroundColor = source.color
      text.textContent = source.name; value.textContent = `${source.pct}% · ¥${money(source.value)}`
      li.append(dot, text, value); q('.fr-legend').append(li)
    })
    data.periods.forEach(period => {
      const li = doc.createElement('li'), heading = doc.createElement('strong'), line = doc.createElement('p')
      heading.textContent = `${period.time} · ${period.pct}% · ¥${money(period.value)}`
      line.textContent = period.line; li.append(heading, line); q('.fr-periods').append(li)
    })
    const goal = q('.fr-goal-input'), goalMessage = q('.fr-goal-message')
    goal.value = typeof data.goal === 'string' ? data.goal : ''
    function updateGoal() {
      const value = goal.value.trim()
      data.goal = value
      if (!value) goalMessage.textContent = '目标仅保存在本机，不会出现在海报或分享内容中。'
      else if (!/^\d{1,6}(\.\d{1,2})?$/.test(value) || Number(value) <= 0) goalMessage.textContent = '请输入正数，最多六位整数和两位小数。'
      else {
        const difference = Math.round((Number(data.total) - Number(value)) * 100) / 100
        goalMessage.textContent = difference === 0 ? '刚好达标！' : difference > 0 ? `超出目标 ${difference} 万！` : `还差 ${-difference} 万，加油！`
      }
    }
    updateGoal()
    goal.addEventListener('input', () => {
      updateGoal()
      root.dispatchEvent(new win.CustomEvent('fortune-report-change', { bubbles: true, detail: data }))
    })
    const status = q('.fr-status')
    const picture = doc.createElement('canvas'), image = q('.fr-poster')
    let imageUrl = '', blob = null
    try {
      poster(picture, data)
      imageUrl = picture.toDataURL('image/png')
      image.src = imageUrl
      image.alt = `${data.caption.join('，')} 我闯过了 ${data.cleared} 层，明年收入 ${data.total} 万元。${data.blessing}`
      if (picture.toBlob) picture.toBlob(value => { blob = value }, 'image/png')
    } catch (error) {
      image.hidden = true; q('.fr-poster-error').hidden = false; q('.fr-save').disabled = true
    }
    const url = win.location.origin + win.location.pathname
    q('.fr-share').addEventListener('click', async () => {
      if (!win.navigator.share) { status.textContent = '当前浏览器不支持原生分享，请复制链接或保存海报。'; return }
      const payload = { title: '财神抓金 · 十层百万挑战', text: `我闯过了 ${data.cleared} 层，明年收入 ${data.total} 万元！`, url }
      try {
        if (blob && win.File && win.navigator.canShare) {
          const file = new win.File([blob], '财神批复.png', { type: 'image/png' })
          if (win.navigator.canShare({ files: [file] })) payload.files = [file]
        }
        await win.navigator.share(payload)
        status.textContent = ''
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = '分享未完成，请复制链接或保存海报。'
      }
    })
    q('.fr-copy').addEventListener('click', async () => {
      try {
        if (win.navigator.clipboard && win.navigator.clipboard.writeText) await win.navigator.clipboard.writeText(url)
        else {
          const input = doc.createElement('textarea')
          input.value = url; input.setAttribute('readonly', ''); input.className = 'fr-copy-helper'
          root.append(input); input.select()
          const copied = doc.execCommand('copy'); input.remove()
          if (!copied) throw new Error('copy failed')
        }
        status.textContent = '游戏链接已复制。'
      } catch (error) { status.textContent = `复制失败，请手动复制：${url}` }
    })
    q('.fr-save').addEventListener('click', () => {
      const link = doc.createElement('a')
      link.href = imageUrl; link.download = '财神批复.png'; link.click()
      status.textContent = '如未自动保存，请长按海报保存图片。'
    })
    q('.fr-restart').addEventListener('click', () => { if (typeof onRestart === 'function') onRestart() })
  }
  global.FortuneReport = Object.freeze({ create, show })
})(globalThis)
