(function (root) {
  'use strict';

  const origin = { x: 360, y: 245 };
  const home = 76, bottom = 825, leftEdge = 34, rightEdge = 686;
  const hz = 120, dt = 1 / hz;
  const order = ['bag', 'ingot', 'jade'];
  const names = { bag: '福袋', ingot: '金元宝', jade: '翡翠' };

  const hooks = [
    ['铜钩', '短虚线提示出钩方向'],
    ['描金钩', '瞄准虚线加长'],
    ['宽爪钩', '宽钩爪只增加宝物命中容错'],
    ['卷轴钩', '强化卷轴加快收绳'],
    ['疾风钩', '加快出钩，缩短飞行时间'],
    ['镇风钩', '抵消部分横风，仍要看风向'],
    ['观风钩', '虚线向深处延伸，显示受风后的真实弧线'],
    ['凝神钩', '摆到下一件宝物附近时轻微减速'],
    ['探闸钩', '轨迹上标记预计经过第一道闸门的位置'],
    ['金龙钩', '完整轨迹预览，保留前九级能力']
  ];

  // Items: kind, x, y, radius, horizontal amplitude, angular velocity, vertical amplitude, phase.
  // Gates: y, height, gap centre, gap width, travel, angular velocity, phase.
  const bag = (x = 124, y = 432) => ['bag', x, y, 43];
  const ingot = (x, y = 575, travel, speed, offset) => ['ingot', x, y, 44, travel, speed, 0, offset];
  const jade = (x = 360, y = 766, travel, speed, depth, offset) => ['jade', x, y, 44, travel, speed, depth, offset];
  const rock = (x, y, r) => ['rock', x, y, r];
  const gate = (y, center, width, travel, speed, offset) => [y, 20, center, width, travel, speed, offset];
  const levels = [
    ['财神门', '三宝不动：依次抓福袋、金元宝、翡翠',
      [bag(), bag(596), ingot(192), ingot(528), jade(), jade(555)]],
    ['流金沙', '元宝横移：瞄着它将要到的位置',
      [bag(), bag(596), ingot(498, 575, 73, 1.15), ingot(180, 594, 41, -1.15), jade(333), jade(562)]],
    ['碎石坡', '石头挡路：从石头侧面擦过去',
      [bag(), bag(596), ingot(505, 575, 63, 1.16), ingot(137, 601, 35, -1.16),
        jade(248), jade(360), rock(352, 570, 36), rock(566, 680, 35)]],
    ['翡翠潭', '深处两宝反向移动，注意飞行提前量',
      [bag(), bag(596), ingot(485, 569, 73, 1.24), ingot(154, 600, 35, 1.24),
        jade(335, 771, 83, -1.24), jade(559, 760, 45, -1.24, 0, 1.1), rock(278, 557, 34)]],
    ['闸门洞', '移动闸门开口过来时，让钩穿过去',
      [bag(), bag(596), ingot(462, 585, 69, 1.24), ingot(205, 679, 45, 1.24),
        jade(345, 775, 71, -1.24), jade(569, 760, 42, -1.24, 0, 1.1), rock(255, 617, 34)],
      [gate(492, 389, 169, 87, .86, .4)]],
    ['暗流井', '横风会吹偏飞钩，出钩前看风向',
      [bag(), bag(596), ingot(467, 588, 77, 1.3), jade(337, 773, 83, -1.3), rock(260, 608, 34)],
      [gate(497, 384, 165, 83, .86, .1)], [340, .89, .85]],
    ['双轨矿', '两排开口错位移动，找能同时穿过两排的路线',
      [bag(), bag(596), ingot(428, 575, 60, 1.28), jade(368, 779, 79, -1.28), rock(230, 650, 38)],
      [gate(486, 376, 167, 78, .82, .45), gate(641, 352, 156, 63, -.91, .82)], [355, .93, .85]],
    ['回旋窟', '翡翠沿椭圆回旋，留意它何时转向',
      [bag(), bag(596), ingot(448, 583, 59, 1.24), jade(365, 775, 96, 1.27, 33, 3.15), rock(236, 646, 38)],
      [gate(483, 379, 158, 68, .87, .41), gate(636, 344, 152, 62, -.91, .33)], [375, .98, .9]],
    ['金库锁', '两道错峰闸门都在元宝前，先看第一道的到达标记',
      [bag(124, 420), bag(596, 420), ingot(448, 662, 56, 1.23), jade(359, 788, 87, 1.32, 24, 2.55)],
      [gate(466, 372, 156, 70, .86, .05), gate(562, 360, 152, 68, .95, 1.8)], [390, .98, .9]],
    ['财神殿', '绕开近处石头取福袋，穿双闸取金，迎风追翡翠',
      [bag(160, 437), bag(584, 434), ingot(451, 661, 60, 1.31), jade(342, 785, 94, 1.36, 26, .85),
        rock(230, 352, 27), rock(518, 357, 25), rock(254, 612, 29)],
      [gate(478, 367, 146, 77, .83, .05), gate(578, 375, 140, 82, .99, 1.83)], [425, 1.02, 1.15]]
  ];

  function create(level) {
    const config = levels[level - 1];
    if (!config || Math.floor(level) !== level) throw new RangeError('Level must be an integer from 1 to 10');
    const [name, rule, layout, gates = [], gust] = config;
    const [hookName, ability] = hooks[level - 1];
    const outSpeed = level >= 5 ? 1010 : 820;
    const forgiving = level <= 5;
    const maxShots = forgiving ? 4 : 3;
    const returnBoost = level >= 4 ? 1.29 : 1;
    const widthBonus = level >= 3 ? 6 : 0;
    const resistance = level >= 6 ? .65 : 1;
    const items = layout.map(([kind, x, y, r, travel = 0, speed = 0, depth = 0, offset = 0]) =>
      ({ kind, x, y, r, baseX: x, baseY: y, travel, speed, depth, offset }));
    const bars = [];
    const seen = Object.create(null);
    let tick = 0, remainder = 0, swing = 0, angle = 0, length = home;
    let phase = 'aim', left = maxShots, matched = 0, combo = 0;
    let target = null, hit = false, feedback = '', feedbackUntil = 0;
    let launchWind = 0;

    function windAt(time) {
      return gust ? gust[0] * Math.sin(gust[1] * time + gust[2]) : 0;
    }

    function moveScene(time) {
      for (const item of items) {
        const theta = time * item.speed + item.offset;
        item.x = item.baseX + item.travel * Math.sin(theta);
        item.y = item.baseY + item.depth * Math.cos(theta);
      }
      bars.length = 0;
      for (const [y, h, center, width, travel, speed, offset] of gates) {
        const middle = center + travel * Math.sin(time * speed + offset);
        const edge = middle - width / 2, right = middle + width / 2;
        bars.push({ x: 0, y, w: edge, h }, { x: right, y, w: 720 - right, h });
      }
    }

    function point(distance, wind) {
      const flight = (distance - home) / outSpeed;
      return {
        x: origin.x + Math.sin(angle) * distance + .5 * wind * resistance * flight * flight,
        y: origin.y + Math.cos(angle) * distance
      };
    }

    function inside(p) {
      return p.x >= leftEdge && p.x <= rightEdge && p.y <= bottom;
    }

    function fire() {
      if (phase !== 'aim' || !left) return false;
      left--;
      phase = 'out';
      launchWind = windAt(tick * dt);
      feedback = '';
      return true;
    }

    function recall(item, obstruction) {
      target = item;
      hit = Boolean(item && item.kind === order[matched] && !seen[item.kind]);
      if (!item) feedback = obstruction ? '很遗憾，碰到石门了' : '很遗憾，空钩了';
      else if (item.kind === 'rock') feedback = '很遗憾，抓到石头了';
      else if (seen[item.kind]) feedback = '很遗憾，重复抓到' + names[item.kind];
      else if (!hit) feedback = '很遗憾，顺序错了，应先抓' + names[order[matched]];
      else if (matched === order.length - 1) feedback = '三宝大满贯！';
      else feedback = names[item.kind] + '到手' + (combo ? ' · ' + (combo + 1) + '连击' : '');
      if (forgiving && !hit) {
        feedback += left >= order.length - matched ? '。还可继续，下一钩抓' + names[order[matched]] + '。' :
          '。剩余出钩不足，无法集齐三宝。';
      }
      if (item) {
        if (item.kind !== 'rock' && (!forgiving || hit)) seen[item.kind] = true;
        items.splice(items.indexOf(item), 1);
      }
      phase = 'back';
    }

    function advance() {
      tick++;
      const time = tick * dt;
      moveScene(time);
      if (phase === 'aim') {
        let speed = .82 + (maxShots - left) * .08;
        if (level >= 8) {
          const wind = windAt(time);
          const near = items.some(item => item.kind === order[matched] &&
            Math.abs(item.x - point((item.y - origin.y) / Math.cos(angle), wind).x) < item.r + 20);
          if (near) speed *= .56;
        }
        swing += dt * speed;
        angle = 1.18 * Math.sin(swing);
        if (tick >= feedbackUntil) feedback = '';
      } else if (phase === 'out') {
        let end = length + outSpeed * dt;
        const escaped = !inside(point(end, launchWind));
        if (escaped) {
          let start = length;
          for (let i = 0; i < 12; i++) {
            const middle = (start + end) / 2;
            if (inside(point(middle, launchWind))) start = middle;
            else end = middle;
          }
          end = start;
        }
        length = end;
        const p = point(length, launchWind);
        const blocked = bars.some(bar => p.x >= bar.x && p.x <= bar.x + bar.w && p.y >= bar.y && p.y <= bar.y + bar.h);
        if (blocked) recall(null, true);
        else {
          const item = items.find(item => {
            const r = item.r + 6 + (item.kind === 'rock' ? 0 : widthBonus);
            return (item.x - p.x) ** 2 + (item.y - p.y) ** 2 <= r * r;
          });
          if (item || escaped) recall(item || null, false);
        }
      } else {
        length = Math.max(home, length - (target ? 540 : 940) * returnBoost * dt);
        if (length === home) {
          if (hit) matched++;
          combo = hit ? combo + 1 : 0;
          target = null;
          phase = matched === order.length ? 'won' :
            !left || (forgiving && left < order.length - matched) ? 'lost' : 'aim';
          feedbackUntil = tick + (hit ? 86 : 138);
        }
      }
    }

    function step(seconds) {
      if (!(seconds > 0) || !Number.isFinite(seconds) || phase === 'won' || phase === 'lost') return;
      remainder += seconds * hz;
      const steps = Math.floor(remainder + 1e-8);
      remainder -= steps;
      for (let i = 0; i < steps && phase !== 'won' && phase !== 'lost'; i++) advance();
    }

    function getState() {
      const aiming = phase === 'aim';
      const wind = aiming || phase === 'lost' || phase === 'won' ? windAt(tick * dt) : launchWind;
      const preview = [];
      let marker = null;
      if (aiming) {
        const dots = level === 10 ? 48 : (level >= 7 ? 16 : level >= 2 ? 9 : 5) + combo * 6;
        for (let i = 0; i < dots; i++) {
          const dot = point((level === 10 ? 90 : 117) + i * (level === 10 ? 12 : 14), wind);
          if (!inside(dot)) break;
          preview.push(dot);
        }
        if (level >= 9 && gates.length) {
          const crossing = point((gates[0][0] - origin.y) / Math.cos(angle), wind);
          if (inside(crossing)) {
            marker = crossing;
            const after = preview.findIndex(dot => dot.y >= marker.y);
            preview.splice(after < 0 ? preview.length : after, 0, { ...marker });
          }
        }
      }
      return {
        level, name, rule, hookName, ability, time: tick * dt, phase, left, maxShots,
        next: order[matched] || null, combo, feedback,
        origin: { ...origin }, tip: point(length, wind), angle,
        items: items.map(({ kind, x, y, r }) => ({ kind, x, y, r })),
        bars: bars.map(bar => ({ ...bar })), wind, preview, marker,
        cargo: target ? target.kind : null
      };
    }

    moveScene(0);
    return { step, fire, get state() { return getState(); } };
  }

  root.Mine = { create };
})(globalThis);
