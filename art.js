(function () {
'use strict'

const ink = '#591d24'
const brass = '#853913'
const cream = '#fff5b0'
const golds = ['#fff9b7', '#ffce48', '#ea851c', '#ffcb4d']
const reds = ['#ff6441', '#e82426', '#970f2b']
const skin = ['#fff1c6', '#ffd49a', '#f69a62']

function wash(c, top, bottom, colors) {
  const g = c.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function paint(c, fill, edge, width) {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke()
  }
}

// Each segment is a line, quadratic or cubic, according to its point count.
function draw(c, fill, edge, width, start, ...segments) {
  c.beginPath()
  c.moveTo(...start)
  for (const s of segments) {
    if (s.length === 2) c.lineTo(...s)
    else if (s.length === 4) c.quadraticCurveTo(...s)
    else c.bezierCurveTo(...s)
  }
  if (fill) c.closePath()
  paint(c, fill, edge, width)
}

function oval(c, x, y, a, b, fill, edge, width) {
  const u = a * 0.552285
  const v = b * 0.552285
  draw(c, fill, edge, width, [x + a, y],
    [x + a, y + v, x + u, y + b, x, y + b],
    [x - u, y + b, x - a, y + v, x - a, y],
    [x - a, y - v, x - u, y - b, x, y - b],
    [x + u, y - b, x + a, y - v, x + a, y])
}

function pair(c, fn) {
  c.save()
  fn()
  c.scale(-1, 1)
  fn()
  c.restore()
}

function glint(c, x, y, r, color) {
  draw(c, color, null, 0, [x, y - r], [x + 1, y - 1, x + r * 0.76, y],
    [x + 1, y + 1, x, y + r], [x - 1, y + 1, x - r * 0.76, y], [x - 1, y - 1, x, y - r])
}

function cloud(c, x, y, scale) {
  c.save()
  c.translate(x, y)
  c.scale(scale, Math.abs(scale))
  draw(c, 'rgba(255,189,102,0.25)', '#ffcd79', 2, [-63, 10], [-38, 7, -39, -10, -22, -7],
    [-15, -34, 18, -33, 18, -11], [34, -18, 36, 3, 61, 5], [34, 13, 2, 8],
    [-5, 19, -20, 14], [-14, 11], [-34, 13, -63, 10])
  draw(c, null, '#ffd390', 2, [-27, 3], [-9, 5, -13, -13, 0, -13], [10, -13, 8, -2, 1, -5])
  c.restore()
}

function lantern(c, x, y) {
  c.save()
  c.translate(x, y)
  draw(c, null, '#ffbf49', 3, [0, -54], [0, 49])
  draw(c, '#f93c27', '#ffb13e', 2, [-4, 46], [4, 46], [7, 70], [-7, 70])
  oval(c, 0, 44, 5, 5, cream)
  oval(c, 0, 0, 36, 32, wash(c, -31, 31, ['#d71a2e', '#ff7637', '#b30826']), '#ffc261', 3)
  oval(c, 0, 0, 24, 32, null, '#ffb04e', 2)
  oval(c, 0, 0, 10, 32, 'rgba(255,188,85,0.33)', '#ffb04e', 2)
  for (const h of [-32, 32]) {
    c.fillStyle = wash(c, h - 5, h + 5, golds)
    c.fillRect(-14, h - 5, 28, 10)
  }
  c.restore()
}

function deity(c) {
  c.save()
  c.translate(360, 0)
  const robe = wash(c, 177, 252, reds)
  const face = wash(c, 91, 197, skin)
  const band = wash(c, 60, 103, golds)
  draw(c, robe, ink, 5, [-117, 250], [-119, 190, -76, 181, 0, 175],
    [76, 181, 119, 190, 117, 250])
  pair(c, () => {
    draw(c, '#ffd865', brass, 3, [0, 238], [60, 183], [39, 178], [-8, 225])
    oval(c, 81, 143, 20, 23, face, ink, 5)
    draw(c, null, '#dd714c', 4, [85, 136], [96, 132, 91, 149, 84, 151])
  })
  oval(c, 0, 127, 87, 73, '#451c24', ink, 5)
  draw(c, face, ink, 4, [-74, 89], [-70, 124, -87, 126, -78, 157],
    [-64, 215, 64, 215, 78, 157], [87, 126, 70, 124, 74, 89])
  draw(c, '#92262c', ink, 3, [-21, 165], [0, 174, 21, 165], [16, 198, -16, 198, -21, 165])
  oval(c, 0, 182, 10, 4, '#ff8180')
  draw(c, '#42202a', ink, 2, [-18, 193], [0, 201, 18, 193], [17, 212, 3, 218, -7, 218],
    [-4, 214], [-17, 210, -18, 193])
  pair(c, () => {
    oval(c, 54, 150, 17, 10, '#ff8972')
    oval(c, 49, 147, 5, 2, '#ffd3ab')
    draw(c, '#41212a', null, 0, [17, 117], [21, 102, 42, 101, 56, 116], [36, 108, 23, 124, 17, 117])
    draw(c, null, '#401927', 7, [20, 138], [30, 119, 45, 128, 48, 137])
    draw(c, '#41212a', '#361622', 2, [0, 157], [18, 142, 34, 178, 54, 157],
      [50, 181, 24, 179, 0, 163])
    draw(c, null, '#844635', 2, [13, 158], [24, 160, 30, 170, 42, 167])
    draw(c, band, brass, 4, [65, 75], [95, 76, 100, 43, 130, 51],
      [157, 59, 137, 92, 116, 82], [109, 105, 84, 99, 66, 93])
    draw(c, null, '#b95e17', 4, [83, 85], [108, 85, 110, 59, 125, 63], [133, 65, 128, 74, 121, 71])
  })
  oval(c, 0, 151, 12, 9, '#ff9a68', '#e77a44', 2)
  oval(c, -4, 148, 5, 2, '#ffe7b0')
  draw(c, wash(c, 13, 84, reds), ink, 5, [-82, 82], [-76, 39, -58, 12, 0, 14],
    [58, 12, 76, 39, 82, 82])
  pair(c, () => {
    draw(c, null, '#ffc256', 4, [36, 68], [36, 42, 28, 21, 0, 15])
    draw(c, null, '#ff9670', 4, [59, 55], [55, 43, 49, 36])
  })
  oval(c, 0, 14, 13, 10, wash(c, 4, 24, golds), brass, 3)
  draw(c, band, ink, 4, [-85, 74], [-65, 51, 65, 51, 85, 74], [91, 101, 78, 103],
    [0, 83, -78, 103], [-91, 101, -85, 74])
  draw(c, null, '#ba381b', 9, [-77, 87], [0, 63, 77, 87])
  oval(c, 0, 78, 25, 24, band, brass, 3)
  oval(c, 0, 78, 17, 17, wash(c, 61, 95, ['#78ffe0', '#00b58b', '#005244']), '#7f3b19', 3)
  oval(c, -5, 71, 6, 4, '#dcfff1')
  glint(c, 16, 66, 10, cream)
  c.restore()
}

function wheel(c) {
  c.save()
  c.translate(360, 245)
  const metal = wash(c, -42, 43, golds)
  const hand = wash(c, -34, 4, skin)
  oval(c, 0, 3, 45, 45, '#882c17', ink, 4)
  oval(c, 0, 0, 45, 45, metal, brass, 3)
  oval(c, 0, 0, 33, 33, '#8c301e', '#fff0a1', 3)
  c.save()
  for (let i = 0; i < 6; i++) {
    draw(c, null, '#f8ab32', 9, [0, 0], [0, -32])
    oval(c, 0, -39, 3, 3, cream)
    c.rotate(Math.PI / 3)
  }
  c.restore()
  pair(c, () => {
    draw(c, wash(c, -41, 4, reds), ink, 4, [60, -29], [98, -64, 116, -24, 102, -2],
      [94, 8, 70, 6, 58, 1])
    draw(c, null, '#ffce56', 10, [73, -33], [80, -14, 72, 0])
    draw(c, null, brass, 14, [33, -14], [60, -14])
    oval(c, 54, -15, 20, 18, hand, ink, 4)
    oval(c, 43, -23, 10, 9, hand, '#9b4025', 2)
    draw(c, null, '#d98047', 2, [52, -1], [48, -5, 49, -9])
    draw(c, null, '#d98047', 2, [61, -1], [57, -5, 58, -10])
  })
  oval(c, 0, 0, 15, 15, wash(c, -14, 14, golds), brass, 3)
  oval(c, 0, 0, 7, 7, '#622228')
  c.restore()
}

function cliff(c, side) {
  c.save()
  if (side < 0) {
    c.translate(720, 0)
    c.scale(-1, 1)
  }
  const points = side > 0
    ? [99, 66, 40, 64, 28, 54, 25, 47, 70, 33, 61, 98]
    : [128, 52, 79, 32, 58, 26, 48, 30, 54, 68, 35, 88]
  for (let i = 0; i < points.length - 1; i++) {
    const y = 270 + i * 54
    const a = points[i]
    const b = points[i + 1]
    draw(c, i % 2 ? '#49223a' : '#53243a', '#33192e', 3, [0, y - 8],
      [a, y], [b, y + 54], [0, y + 66])
    draw(c, '#713349', null, 0, [0, y - 8], [a, y], [a * 0.54, y + 15])
    draw(c, '#2a1429', null, 0, [0, y - 8], [a * 0.54, y + 15], [b * 0.68, y + 37], [0, y + 66])
    if (i % 3 === 0) {
      draw(c, null, '#c07538', 2, [0, y + 32], [a * 0.48, y + 19], [a * 0.7, y + 22], [a * 0.88, y + 8])
      draw(c, null, '#ffa94a', 2, [a * 0.48, y + 19], [a * 0.47, y + 7])
    }
  }
  for (const y of side > 0 ? [411, 707, 837] : [358, 556, 782]) {
    c.save()
    c.translate(18, y)
    for (let i = 0; i < 3; i++) {
      const h = i === 1 ? 45 : 27
      draw(c, '#994064', '#421531', 2, [-8, 0], [-8, -h + 12], [0, -h], [8, -h + 12], [8, 0])
      draw(c, '#d87183', null, 0, [-8, -h + 12], [0, -h], [8, -h + 12], [1, -h + 16])
      draw(c, '#732e59', null, 0, [1, -h + 16], [8, -h + 12], [8, 0], [1, 0])
      c.rotate(0.55)
    }
    c.restore()
  }
  c.restore()
}

function scene(c, time) {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = wash(c, 0, 270, ['#8f0822', '#d71c28', '#fb5230', '#ff973f'])
  c.fillRect(0, 0, 720, 900)
  oval(c, 360, 148, 150, 150, 'rgba(255,190,72,0.2)', '#ffbc5d', 2)
  oval(c, 360, 148, 142, 142, 'rgba(255,223,101,0.19)', '#ffbc5d', 2)
  const sway = Math.sin(time * 2) * 6
  lantern(c, 66 + sway, 192)
  lantern(c, 654 - sway, 192)
  cloud(c, 173, 183, 0.86)
  cloud(c, 558, 211, -0.74)
  cloud(c, 207, 223, 0.52)
  cloud(c, 535, 165, 0.57)
  for (const x of [225, 495, 130, 590]) {
    glint(c, x, x === 225 || x === 495 ? 118 : 225, 10, cream)
  }
  c.fillStyle = wash(c, 266, 900, ['#311b3a', '#172141', '#103655', '#081831'])
  c.fillRect(0, 266, 720, 634)
  const light = wash(c, 266, 800, ['rgba(255,199,102,.17)', 'rgba(105,209,255,0)'])
  for (const x of [120, 315, 560]) {
    draw(c, light, null, 0, [x, 266], [x + 48, 266], [x + 218, 800], [x - 112, 800])
  }
  for (let i = 0; i < 20; i++) {
    const x = 66 + (i * 143) % 580 + 10 * Math.sin(time + i)
    const y = 826 - (i * 113 + time * 24) % 515
    glint(c, x, y, 4 + 3 * Math.sin(time * 3 + i), '#ffda88')
  }
  cliff(c, 1)
  cliff(c, -1)
  for (let i = 0; i < 46; i++) {
    const x = 59 + (i * 161 + i * i * 3) % 600
    const y = 305 + (i * 197) % 527
    if (i % 7 === 0) glint(c, x, y, 5, 'rgba(255,182,91,0.4)')
    else {
      c.fillStyle = 'rgba(247,185,106,0.27)'
      c.fillRect(x, y, i % 3 + 1, 2)
    }
  }
  c.fillStyle = wash(c, 805, 865, ['rgba(36,15,36,0)', '#240f24'])
  c.fillRect(0, 805, 720, 95)
  deity(c)
  c.fillStyle = wash(c, 245, 272, ['#fff397', '#ef992b', '#8a2b1a', '#551729'])
  c.fillRect(0, 245, 720, 27)
  c.fillStyle = '#ffc452'
  c.fillRect(0, 264, 720, 3)
  for (let i = 0; i < 18; i++) {
    const x = 20 + 40 * i
    draw(c, '#ffda6a', null, 0, [x - 11, 257], [x, 252], [x + 11, 257], [x, 262])
  }
  wheel(c)
  c.restore()
}

function ingot(c) {
  draw(c, wash(c, -21, 37, golds), brass, 4, [-47, -21], [-46, 3, -32, 9, -29, 28],
    [-26, 39, 26, 39, 29, 28], [32, 9, 46, 3, 47, -21], [0, -3])
  draw(c, '#c3540f', '#ffdf61', 4, [-46, -21], [-48, -36, -17, -19, 0, -21],
    [17, -19, 48, -36, 46, -21], [35, 13, -35, 13, -46, -21])
  oval(c, 0, -17, 26, 18, wash(c, -35, 1, ['#fffcbb', '#ffce27', '#f3850c']), '#b9570d', 2)
  oval(c, -7, -27, 10, 4, cream)
  draw(c, null, '#fff190', 4, [-42, -12], [-24, 15, 24, 15, 42, -12])
  draw(c, null, '#ffe96a', 3, [-28, 25], [-8, 34, 22, 30, 27, 26])
  glint(c, -28, 6, 11, '#fffbd4')
  glint(c, 33, -22, 7, '#fffbd4')
}

function jade(c) {
  draw(c, '#036458', '#ffdc76', 4, [-46, -9], [-24, -34], [24, -34], [46, -9], [0, 42])
  pair(c, () => {
    draw(c, '#32e4ad', null, 0, [0, -33], [24, -33], [19, -9])
    draw(c, '#00a38b', null, 0, [24, -33], [45, -9], [19, -9])
    draw(c, '#07b380', null, 0, [19, -9], [0, 41], [33, -9])
    draw(c, null, '#b7ffda', 1.6, [0, 40], [19, -9], [24, -33])
  })
  draw(c, '#baffd9', null, 0, [0, -33], [-19, -9], [19, -9])
  draw(c, wash(c, -9, 40, ['#5bffcc', '#00ab80', '#004f4a']), null, 0, [-19, -9], [19, -9], [0, 40])
  draw(c, null, '#b8ffe7', 2, [-44, -9], [44, -9])
  glint(c, -22, -21, 13, '#fffce1')
}

function bag(c) {
  draw(c, wash(c, -46, 40, reds), '#ffbc4f', 3, [-14, -22], [-35, -47, -20, -47, -9, -40],
    [0, -52, 9, -40], [20, -47, 35, -47, 14, -22], [53, 9, 44, 44, 0, 42],
    [-44, 44, -53, 9, -14, -22])
  pair(c, () => {
    draw(c, null, '#ac1726', 4, [7, -23], [13, -37])
    draw(c, null, '#ff9c55', 3, [15, -12], [30, -3, 32, 10])
    draw(c, null, '#ffcf55', 3, [0, -21], [9, -26, 34, -6, 32, -19], [31, -31, 13, -25, 0, -21])
  })
  draw(c, null, '#ffdc68', 7, [-16, -22], [0, -19, 16, -22])
  oval(c, 0, -20, 6, 6, '#18b58f', cream, 2)
  oval(c, 0, 13, 22, 22, wash(c, -9, 35, golds), '#8e2318', 2)
  c.fillStyle = '#a4161a'
  c.font = 'bold 31px sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('福', 0, 14)
}

function rock(c) {
  draw(c, wash(c, -45, 44, ['#a1a9bf', '#525773', '#252c49']), '#111930', 5,
    [-47, 9], [-32, -30], [1, -44], [34, -26], [46, 11], [23, 38], [-22, 39])
  draw(c, '#c3c7d3', null, 0, [-32, -30], [1, -44], [34, -26], [6, -18], [-17, -12])
  draw(c, '#39405b', null, 0, [34, -26], [46, 11], [23, 38], [16, 11])
  draw(c, null, '#ffe1b7', 7, [-10, -7], [10, 13])
  draw(c, null, '#ffe1b7', 7, [10, -7], [-10, 13])
}

function burst(c, x, y, t) {
  c.save()
  c.globalAlpha = 1 - t
  for (let i = 0; i < 20; i++) {
    const a = Math.PI * i / 10
    const d = 65 + Math.sqrt(t) * (110 + i % 3 * 30)
    glint(c, x + d * Math.cos(a), y + d * Math.sin(a) * 0.7 + 80 * t * t, 12, cream)
  }
  c.restore()
}

function treasure(c, kind, x, y, r, time = 0) {
  c.save()
  c.translate(x, y)
  c.scale(r / 50, r / 50)
  c.lineJoin = c.lineCap = 'round'
  if (kind !== 'rock') {
    const halo = c.createRadialGradient(0, 0, 12, 0, 0, 82)
    halo.addColorStop(0, kind === 'jade' ? 'rgba(37,255,198,.53)' : 'rgba(255,171,30,.48)')
    halo.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = halo
    c.fillRect(-82, -82, 164, 164)
    glint(c, 39, -32, 9 + 6 * Math.sin(time * 4 + y + x * 0.01), cream)
  }
  oval(c, 0, 34, 37, 10, 'rgba(20,4,25,0.34)')
  if (kind === 'rock') rock(c)
  else if (kind === 'jade') jade(c)
  else if (kind === 'bag') bag(c)
  else ingot(c)
  c.restore()
}

const hooks = [
  ['#ffd49b', '#bf7a4d', '#833e33', '#ffe0a6', 30, 23],
  ['#ffffc2', '#ebcf64', '#9b671c', '#ffeb96', 30, 19],
  ['#ecfaff', '#a4bfd0', '#4d5c7b', '#d0eeff', 37, 26],
  ['#ffe2a9', '#f59a45', '#ad4139', '#ffd68e', 36, 23],
  ['#ffbea8', '#ef754e', '#9c2744', '#ffba82', 37, 27],
  ['#bdffee', '#5dd3af', '#17616c', '#a4ffe6', 38, 23],
  ['#dffaff', '#7abde9', '#3a4e91', '#8ee5ff', 38, 20],
  ['#fff0ff', '#d59bdf', '#79467e', '#f6b9ff', 39, 22],
  ['#fff6ae', '#f8c45c', '#8e523a', '#ffdc88', 38, 24],
  ['#fffbc5', '#ffc64e', '#e07816', '#ffe380', 42, 24]
]

function hook(c, x, y, angle, closed, level, time = 0) {
  const [lit, mid, dark, glow, width, fang] = hooks[level - 1]
  c.save()
  c.translate(x, y)
  c.rotate(-angle)
  c.lineJoin = c.lineCap = 'round'
  const steel = wash(c, -20, 30, [lit, mid, dark, lit])
  const spread = closed ? width * .58 : width
  const tip = closed ? 3 : fang
  if (level >= 7) {
    const halo = c.createRadialGradient(0, 0, 16, 0, 0, 58)
    halo.addColorStop(0, `${glow}82`)
    halo.addColorStop(1, `${glow}00`)
    c.fillStyle = halo
    c.fillRect(-58, -58, 116, 116)
  }
  draw(c, steel, ink, 3, [-4, -17], [-7, 7], [0, closed ? 19 : 12], [6, 5], [4, -17])
  pair(c, () => {
    if (level === 10) {
      draw(c, steel, ink, 3, [3, -19], [17, -25, 18, -35, 29, -35],
        [25, -30], [39, -32], [36, -25], [spread + 9, -9], [spread + 3, 6],
        [spread + 6, 15], [tip, 30], [tip + 1, 14], [spread - 7, 8], [spread - 8, -1], [3, -7])
      oval(c, 27, -18, 4, 4, '#82242b', '#fffbac', 2)
      draw(c, null, lit, 2, [11, -9], [19, -12], [23, -5], [29, -8])
    } else if (level === 5 || level === 6 || level === 7 || level === 8) {
      const blade = level === 5 ? [spread - 5, -29] : level === 6 ? [spread + 9, -20] : [spread + 7, -10]
      draw(c, steel, ink, 3, [4, -19], blade, [spread + 2, 13], [tip, 27],
        [tip + 2, 10], [spread - 9, -1], [3, -8])
      if (level === 6) draw(c, null, lit, 2.5, [11, -12], [spread - 4, -15], [spread - 10, -9])
      if (level === 7) glint(c, spread - 9, -9, 8, lit)
      if (level === 8) oval(c, spread - 9, -6, 7, 8, glow, dark, 2)
    } else {
      draw(c, steel, ink, 3, [4, -20], [spread + 3, -3], [spread + 2, 14],
        [tip, level === 2 ? 31 : 25], [tip + 2, 13], [spread - 5, 8], [spread - 5, 1], [3, -9])
      draw(c, null, lit, 2, [8, -16], [spread, -2], [spread - 1, 11])
      if (level === 3) oval(c, spread - 7, 1, 4, 4, dark, lit, 2)
      if (level === 4) draw(c, null, glow, 3, [13, -11], [24, -3], [22, 3])
      if (level === 9) draw(c, null, dark, 3, [16, -9], [22, 1], [29, -5], [34, 3])
    }
  })
  const collar = level === 4 || level === 9 ? 18 : 13
  draw(c, wash(c, -31, -8, [lit, mid, dark]), ink, 3, [-7, -32], [7, -32],
    [collar, -13], [8, -8], [-8, -8], [-collar, -13])
  oval(c, 0, -16, level >= 9 ? 7 : 5, 5, dark, lit, 2)
  if (level >= 9) glint(c, 0, -17, 7 + 2 * Math.sin(time * 4), lit)
  c.restore()
}

function gates(c, bars) {
  for (const { x, y, w, h } of bars) {
    if (w <= 0 || h <= 0) continue
    c.fillStyle = wash(c, y, y + h, ['#8b657c', '#52415f', '#251c38'])
    c.fillRect(x, y, w, h)
    c.strokeStyle = '#211528'
    c.lineWidth = 2
    c.strokeRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2))
    c.fillStyle = '#f3b767'
    c.fillRect(x, y, w, Math.min(3, h))
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    for (let a = x + 14; a < x + w - 4; a += 42) {
      draw(c, '#cea063', null, 0, [a - 5, y + 4], [a + 2, y + 4],
        [a + 9, y + h - 4], [a + 2, y + h - 4])
      if (h >= 12) oval(c, a + 18, y + h / 2, 3.5, 3.5, '#e2b48c', '#2d223e', 2)
    }
    c.restore()
  }
}

function guide(c, preview, marker, combo) {
  if (preview.length > 1) {
    c.save()
    c.lineJoin = c.lineCap = 'round'
    c.strokeStyle = '#190e26b8'
    c.lineWidth = combo > 0 ? 9 : 7
    c.setLineDash([2, 12])
    c.beginPath()
    c.moveTo(preview[0].x, preview[0].y)
    for (const { x, y } of preview.slice(1)) c.lineTo(x, y)
    c.stroke()
    c.strokeStyle = combo > 0 ? '#fff3ac' : '#ffe098'
    c.lineWidth = combo > 0 ? 5 : 3.5
    c.stroke()
    c.restore()
  }
  if (marker) {
    oval(c, marker.x, marker.y, 12, 12, '#1b193c', '#fff9bb', 3)
    glint(c, marker.x, marker.y, 8, '#fff4a3')
  }
}

function airflow(c, wind) {
  const direction = Math.sign(wind)
  const x = 580, y = 218
  draw(c, '#102b43', '#84dbed', 2, [x - 51, y - 19], [x + 51, y - 19],
    [x + 57, y + 19], [x - 57, y + 19])
  c.fillStyle = '#c6faff'
  c.font = 'bold 21px sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('风', x - 23, y + 1)
  for (const offset of [-9, 6, 21]) {
    const cx = x + 16 + offset * direction
    draw(c, null, '#a9f5ff', 3.5, [cx - 4 * direction, y - 7],
      [cx + 4 * direction, y], [cx - 4 * direction, y + 7])
  }
}

function drawMine(canvas, state, effect, reduced) {
  const c = canvas.getContext('2d')
  const { level, origin, tip, angle, phase, cargo } = state
  const time = reduced ? 0 : state.time
  c.save()
  c.setTransform(canvas.width / 720, 0, 0, canvas.height / 900, 0, 0)
  scene(c, time)
  gates(c, state.bars)
  for (const { kind, x, y, r } of state.items) treasure(c, kind, x, y, r, time)
  if (phase === 'aim') guide(c, state.preview, state.marker, state.combo)
  if (state.wind) airflow(c, state.wind)
  const liftAngle = phase === 'aim' ? angle : Math.atan2(tip.x - origin.x, tip.y - origin.y)
  const end = [tip.x - Math.sin(liftAngle) * 16, tip.y - Math.cos(liftAngle) * 16]
  c.lineCap = 'round'
  draw(c, null, '#652116', 9, [origin.x, origin.y], end)
  draw(c, null, hooks[level - 1][3], level >= 3 ? 5 : 4, [origin.x, origin.y], end)
  if (level >= 4) {
    c.save()
    c.setLineDash([3, level >= 8 ? 4 : 7])
    draw(c, null, hooks[level - 1][2], 2, [origin.x, origin.y], end)
    c.restore()
  }
  if (level >= 4) {
    oval(c, origin.x, origin.y, 16, 16, '#5a1d29', hooks[level - 1][0], 3)
    oval(c, origin.x, origin.y, 9, 9, hooks[level - 1][1], hooks[level - 1][2], 2)
    glint(c, origin.x, origin.y, 6, hooks[level - 1][0])
  }
  if (phase === 'back' && cargo) {
    treasure(c, cargo, tip.x + Math.sin(liftAngle) * 19, tip.y + Math.cos(liftAngle) * 19,
      effect && effect.cargo === cargo ? effect.radius : 28, time)
  }
  hook(c, tip.x, tip.y, liftAngle, phase === 'back', level, time)
  if (effect && effect.hit && effect.age < .62 && !reduced) {
    burst(c, effect.x, effect.y, effect.age / .62)
  }
  c.restore()
}

function icon(canvas, kind) {
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, canvas.width, canvas.height)
  if (kind) treasure(c, kind, canvas.width / 2, canvas.height / 2, canvas.width * .33)
}

function hookIcon(canvas, level) {
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.translate(canvas.width / 2, canvas.height / 2)
  const scale = Math.min(canvas.width / 110, canvas.height / 90)
  c.scale(scale, scale)
  hook(c, 0, 1, -.12, false, level)
  c.restore()
}

window.FortuneArt = Object.freeze({ drawMine, icon, hookIcon })
})()
