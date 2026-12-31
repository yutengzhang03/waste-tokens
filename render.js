// Battle art. Static parts are rasterized once at 2x. The renderer animates
// the layers in world space without adding state to the simulation.
const TAU = 2 * Math.PI
const ink = '#102038', gold = '#ffdc82', snow = '#fffcde'
const teams = ['#4de4ff', '#ff6766', '#ffca64']
const accents = ['#1859be', '#c02c4b', '#be6e21']
const sprites = new Map()
const animation = new WeakMap()
let c

function layer(key, x, y, w, h, paint) {
  let img = sprites.get(key)
  if (!img) {
    const dst = c
    img = document.createElement('canvas')
    img.width = w * 2
    img.height = h * 2
    c = img.getContext('2d')
    c.scale(2, 2)
    c.translate(-x, -y)
    c.lineJoin = c.lineCap = 'round'
    paint()
    c = dst
    sprites.set(key, img)
  }
  c.drawImage(img, x, y, w, h)
}

function grad(x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x,y,u,v)
  colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col))
  return g
}

function paint(p, color, edge, width=2) {
  if (color) { c.fillStyle = color; c.fill(p) }
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p) }
}

function path(data, ...style) { paint(new Path2D(data), ...style) }

function oval(x,y,rx,ry,...style) {
  const p = new Path2D()
  p.ellipse(x,y,rx,ry,0,0,TAU)
  paint(p,...style)
}

function circle(x,y,r,...style) { oval(x,y,r,r,...style) }

function mirror(fn) {
  fn()
  c.save()
  c.scale(-1,1)
  fn()
  c.restore()
}

function glow(x,y,r,color,alpha=1) {
  c.save()
  c.translate(x,y)
  c.scale(r/32,r/32)
  c.globalAlpha *= alpha
  c.globalCompositeOperation = 'lighter'
  layer('glow'+color,-32,-32,64,64,() => {
    const g = c.createRadialGradient(0,0,0,0,0,32)
    g.addColorStop(0,color)
    g.addColorStop(1,'transparent')
    circle(0,0,32,g)
  })
  c.restore()
}

function gem(x,y,r,color,shadow,edge=gold) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  path('M0 -1L.63 0L0 1L-.63 0Z',shadow,edge,1.7/r)
  path('M-.58 0L0 -.92L.58 0L0 .55Z',color)
  path('M-.58 0L0 -.92L.19 -.28L0 .53Z',snow)
  c.restore()
}

// Light, bright, shaded fabric, hair highlight, hair base, hair shade, weapon.
const palette = [
  ['#d0ffff','#48d9ff','#1a55ae','#fff','#dbf6ff','#6c99d6','tide'],
  ['#fff19b','#ff962c','#c92b1b','#fff479','#ff9926','#c03915','blade'],
  ['#f6fff4','#3deccb','#156a76','#cafff8','#42e7c6','#12757c','bloom'],
  ['#fcd3ff','#c185ff','#5924bb','#f4edff','#aa8bfc','#442890','bow'],
  ['#e4dcff','#9361ed','#412075','#dbc6ff','#573d97','#2d1855','ram'],
  ['#fff98a','#ffb820','#b54513','#ffc36e','#954422','#472039','cannon'],
  ['#f7ffff','#a8c1e4','#364163','#9daee2','#383967','#16193b','sickle'],
  ['#ffb197','#fa3d58','#78152e','#a191b0','#38314c','#151126','claw'],
  ['#d8ff9c','#51dd88','#19586a','#fff','#faf6ea','#97babb','pole'],
  ['#ffffc6','#258eff','#262a81','#75cafa','#293a76','#101a35','scroll'],
  ['#fffae4','#5ba9ff','#283978','#fffefa','#fff3d4','#c2916d','ram'],
  ['#fff587','#ff6337','#ab1129','#ffb383','#eb4337','#85162a','wind'],
  ['#edffff','#538bff','#2646a8','#fff','#caecff','#6290d9','orbit'],
  ['#7dfaff','#009aff','#103383','#68dfff','#114bc2','#0c2243','volt'],
  ['#ffdef3','#ff5987','#212967','#ffbdd7','#ff5899','#922055','sonic']
]

function drawEyes(x, y, col, dark) {
  c.save()
  c.translate(x,y)
  mirror(() => {
    oval(8,0,3.35,5.2,grad(8,-2,8,5,ink,dark,col),ink,1.3)
    circle(7,-2,1.4,'#fff')
    path('M5 -3Q8 -5 13 -5L10 -3',ink,ink,1.6)
  })
  c.restore()
}

function animalHead(id) {
  const panda = id === 8
  mirror(() => {
    if (panda) {
      circle(16,-70,10,ink)
      circle(16,-70,5,'#456181')
    } else {
      path('M9 -65Q15 -96 24 -88Q29 -82 17 -62Z','#ffecc5',ink)
      path('M12 -67Q21 -90 22 -83Q23 -77 17 -64','#e29478')
    }
  })
  oval(0,-55,23,19,grad(0,-68,1,-34,'#fff','#fff6d8','#bb9080'),ink,2.4)
  if (panda) {
    mirror(() => {
      oval(10,-54,8,8.2,ink)
      circle(9,-54,4,'#52e781')
      circle(9,-55,3,ink)
      circle(8,-56,1.6,'white')
    })
    path('M-22 -62Q0 -70 22 -62L22 -67Q0 -76 -22 -67Z','#148f79',ink,1.5)
    gem(0,-66,7,'#8aff70','#1d8f62')
    mirror(() => path('M6 -66L12 -72L11 -67L18 -69L12 -64Z','#cbff8d'))
  } else {
    for (let i=0;i<6;i++) circle(i*7-17,-66-Math.sin(i*.6)*5,7,'#ffe8bd',ink,1.4)
    for (let i=0;i<6;i++) circle(i*7-17,-65-Math.sin(i*.6)*5,6.8,'#fff7e4')
    drawEyes(0,-55,'#ffab55','#a05520')
  }
  oval(0,-46,9,6,'#fffcea')
  path('M-4 -49Q0 -50 4 -49Q0 -43 -4 -49M0 -46Q-2 -42 -4 -44M0 -46Q2 -42 4 -44',ink,ink,1.2)
}

function head(id) {
  if (id===8 || id===10) return animalHead(id)
  const [light,mid,dark,shine,base,shade] = palette[id]
  const hair = grad(-10,-76,2,-41,shine,base,shade)
  if (id===5) mirror(() => {
    circle(-16,-72,12,hair,ink)
    path('M-24 -68Q-8 -66 -6 -75',null,gold,4)
    circle(-22,-71,4,'#ff9e20',ink,1)
  })
  if (id===3) mirror(() => {
    path('M-13 -72Q-33 -82 -31 -58Q-28 -44 -40 -46Q-23 -33 -19 -53Z',hair,ink)
  })
  if (id===14) {
    mirror(() => {
      path('M-15 -69Q-45 -78 -32 -56L-37 -42Q-18 -39 -18 -58Z',dark,ink)
      path('M-23 -61Q-36 -57 -31 -48L-36 -43L-25 -50Z',mid)
    })
  }
  oval(1,-54,19.5,18,grad(0,-62,0,-38,'#ed9977','#fff3c9','#ffcb9f'),ink)
  mirror(() => oval(13,-47,4.2,1.8,'#fb9a89aa'))
  drawEyes(2,-51,mid,dark)
  if (id===6 || id===7) {
    path('M-18 -50L2 -46L20 -49L14 -38L0 -33L-14 -39Z',ink,ink)
    path('M-11 -45L2 -42L12 -45',null,mid,1.7)
  } else {
    path('M0 -43Q3 -42 5 -44',null,'#963631',1.35)
  }
  const spiky = id===1 || id===4 || id===7 || id===13
  if (spiky) {
    path('M-18 -43L-27 -53L-22 -53L-30 -71L-18 -66L-21 -81L-9 -75L-6 -86L2 -76L19 -83L15 -73L27 -74L21 -67L28 -60L22 -59L20 -48L13 -63L2 -55L3 -63L-13 -51L-11 -60L-18 -55Z',hair,ink,2.4)
    path('M-21 -62L-9 -60L-14 -70L-2 -66L5 -74L4 -68L19 -70L7 -65L-4 -66L-11 -62Z',shine)
    if (id===4) mirror(() => {
      path('M16 -54Q31 -59 29 -80L15 -68Z',grad(17,-54,28,-78,dark,mid,light),ink)
      path('M18 -63L26 -72',null,gold,2)
    })
    if (id===7) path('M-21 -43L-7 -61L-15 -60L8 -83L-3 -66L4 -68Z',mid)
    if (id===13) {
      path('M-2 -80L15 -88L11 -77L25 -81L12 -68L7 -72L-2 -68Z',light,ink,1.5)
      path('M-27 -68L-9 -68L-14 -62L-5 -62L-19 -50L-15 -58L-23 -58Z',snow)
      path('M-11 -49H-4V-53H13V-49H21',null,mid,2)
    }
  } else {
    path('M-20 -38Q-31 -66 -14 -75Q3 -84 18 -70Q27 -59 20 -41L16 -56L8 -63Q4 -54 -6 -53L-2 -59Q-13 -52 -18 -53Q-12 -44 -20 -38Z',hair,ink,2.4)
    path('M-20 -61Q-18 -71 -8 -72L-11 -68Q3 -75 14 -68L5 -68L9 -66Q-7 -70 -20 -61',shine)
    path('M-16 -54Q-8 -56 -4 -64M-6 -53Q5 -57 5 -67',null,shade,1.2)
  }
  if (id===9) {
    path('M-9 -73L-12 -84L0 -91L12 -84L8 -73L0 -69Z',mid,ink)
    path('M-11 -84L0 -79L11 -84L0 -90Z',light,gold,1)
    path('M0 -79V-69L8 -73L10 -83Z',dark,gold,1)
  } else if (id===2 || id===11) {
    mirror(() => {
      path('M-16 -59L-29 -60L-25 -64L-31 -73Q-16 -70 -16 -59Z',light,ink)
      if (id===2) path('M-15 -65Q-31 -68 -22 -80Q-15 -74 -15 -65',mid,ink,1.3)
      else path('M-15 -62L-27 -82L-15 -75L-17 -79L-10 -74Z',gold,ink,1.5)
    })
    gem(1,-68,6,mid,dark)
  } else if (id===3 || id===0 || id===6) {
    path('M-17 -46L-27 -56L-22 -56L-32 -69Q-15 -66 -14 -56Z',grad(-25,-64,-17,-46,light,mid,dark),ink)
    gem(-18,-57,7,id===6?'#fff':mid,dark)
    if (id===3) mirror(() => path('M20 -77Q21 -68 30 -66Q21 -65 20 -55Q19 -65 10 -66Q19 -68 20 -77Z',
      grad(12,-75,28,-59,'#ff8174','#ffe676','#82dcff','#5872ff'),snow,1.5))
    if (id===6) {
      path('M-9 -76Q-4 -71 -15 -57Q8 -71 -9 -76Z',light)
      circle(-22,-63,4.5,'#2088ff',snow,1.5)
    }
    if (id===0) path('M-18 -64Q-28 -65 -32 -78Q-23 -77 -19 -72Q-20 -80 -15 -83Q-9 -78 -18 -64Z',mid,ink,1.6)
  } else if (id===5) {
    mirror(() => {
      circle(20,-54,6,mid,ink)
      circle(20,-54,3.7,grad(18,-58,21,-52,'#a55aff','#4162ed','#33f4d8'))
    })
    path('M-18 -67L-10 -61M-10 -68L-17 -60',null,gold,2)
  } else if (id===12) {
    path('M-16 -68Q-26 -82 -6 -90Q-5 -70 -16 -68Z',light,ink,1.6)
    path('M-18 -62L-8 -88',null,mid,2)
    mirror(() => circle(9,-51,7,'#4187df4a',dark,1.4))
    path('M-2 -52H2',null,dark,1.4)
    gem(14,-65,6,mid,dark)
  } else if (id===14) {
    path('M-21 -56Q-24 -81 0 -81Q24 -81 22 -56',null,ink,6)
    path('M-21 -56Q-24 -81 0 -81Q24 -81 22 -56',null,mid,2)
    mirror(() => {
      oval(21,-54,7,10,dark,ink)
      oval(22,-54,4,7,mid,light,1)
    })
    path('M20 -49Q22 -42 9 -42',null,ink,1.5)
    circle(9,-42,2.5,ink)
    path('M-17 -61Q-8 -63 0 -74L-3 -64L-6 -68L-12 -61Z',light)
  }
}

function body(id) {
  const [light,mid,dark,shine,base,shade] = palette[id]
  const bulky = [4,8,10].includes(id)
  const robe = [0,2,3,9,11,12].includes(id)
  if (robe || id===6) {
    const hairBack = grad(-27,-55,-23,-11,base,shade,mid)
    path('M-19 -61Q-25 -24 -44 -32Q-37 -22 -29 -24Q-32 -19 -40 -20Q-22 -6 -10 -27L14 -29L27 -19L21 -56Z',hairBack,ink)
    path('M-19 -48Q-25 -27 -39 -30Q-24 -22 -19 -48Z',base)
  }
  const cloth = grad(-6,-43,5,-6,mid,dark,ink)
  path('M-10 -40Q-14 -28 -33 -13L-15 -14L-24 -6Q-4 -3 7 -19L0 -38Z',cloth,ink)
  path('M-30 -14L-13 -18L-21 -8',null,gold,1.5)
  if (id===6 || id===7 || id===1 || id===13 || id===10) {
    path('M-5 -37Q-18 -42 -28 -37Q-38 -32 -50 -42Q-43 -22 -30 -29L-35 -25L-8 -32Z',mid,ink)
    path('M-44 -36Q-38 -31 -26 -35',null,light,2)
  }
  mirror(() => {
    path('M2 -14L5 -3Q10 2 15 -4L11 -18Z',ink,ink)
    path('M4 -10L14 -11L13 -6L6 -6Z',mid)
  })
  path('M-13 -38Q0 -45 13 -38L10 -24L17 -13L0 -10L-17 -13L-10 -24Z',cloth,ink,2.5)
  if (robe) {
    path('M-8 -29L-19 -7L-4 -11L5 -27L13 -16L17 -17L10 -32Z',grad(-13,-27,10,-21,light,mid,dark),ink)
    path('M-14 -10L-2 -24L2 -11L12 -9L9 -23',null,gold,1.8)
  }
  path('M-11 -36L0 -30L11 -36L6 -24L-6 -24Z',light,gold,1.6)
  path('M-11 -21L11 -21',null,gold,3)
  gem(0,-30,6,mid,dark)
  if (id===10) path('M0 -29C-18 -9 -22 -48 0 -29C20 -9 19 -48 0 -29',null,'#74dbff',3.4)
  mirror(() => {
    c.save()
    c.translate(12,-30)
    if (bulky) c.scale(1.45,1.38)
    circle(6,9,5.4,ink)
    path('M0 0L7 -1L11 7L3 9Z',mid,ink,1.5)
    path('M-2 0L4 -7L14 -2L11 5L3 4Z',grad(4,-7,6,5,light,mid,dark),ink)
    path('M0 1L10 4L13 0',null,gold,1.6)
    c.restore()
  })
  head(id)
}

function weapon(id) {
  const [light,mid,dark,,,,style] = palette[id]
  const metal = grad(-9,-36,9,-36,snow,mid,dark)
  if (style === 'bow') {
    path('M6 -32Q22 0 6 26L-8 0Z',null,light,1.6)
    for (const s of [-1,1]) {
      c.save()
      c.scale(1,s)
      path('M4 0Q18 -8 6 -32L20 -19L16 -18L22 -13L19 -6L9 0Z',metal,ink)
      path('M11 -27L16 -17L14 -17L16 -9L9 -5',null,gold,2.5)
      c.restore()
    }
    path('M-13 0L28 0',null,light,3)
    gem(11,0,9,mid,dark)
  } else if (style === 'sonic') {
    path('M-6 -10H12L24 -19H32V18H24L12 10H-6Z',dark,ink)
    oval(30,0,7,18,metal,ink)
    oval(30,0,4,13,ink,light,1.5)
    oval(30,0,2,7,mid)
    path('M-4 0H-1L1 -6L4 6L7 -9L10 7L13 -4L15 0H18',null,mid,2.6)
  } else if (style === 'volt') {
    path('M-5 5L-8 -32L8 -30L5 -50L27 -43L20 -37L16 -41L19 -20L3 -22L4 4Z',metal,ink)
    path('M-1 -1L-3 -27L13 -25L10 -46L26 -43',null,light,2.4)
    circle(0,0,5,ink,gold,1.5)
  } else if (style === 'cannon') {
    path('M-10 -12L28 -12L28 10L-9 13L-15 6Z',grad(0,-13,0,13,gold,mid,dark),ink)
    path('M4 -11L4 11M12 -11L12 11',null,dark,3)
    oval(27,0,9,15,mid,ink)
    oval(29,0,6,11,ink,gold)
    oval(30,0,3,6,mid)
    gem(-5,0,8,light,dark)
  } else if (style === 'ram') {
    path('M-3 -20L10 -26L23 -18L22 3L10 15L-3 7Z',metal,ink)
    path('M0 -16L10 -20L20 -16L18 1L9 8L0 1Z',dark,gold)
    if (id===4) {
      path('M9 -17L18 0H0Z',grad(0,-16,15,0,'#87fafe',mid,'#422fff'),snow,1.4)
      path('M10 -3H6L12 -15L16 -9H9',null,ink,1.6)
    } else gem(9,-7,10,mid,dark)
  } else if (style === 'claw') {
    for (let i=0; i<3; i++) {
      c.translate(0,-7)
      path('M-2 0L20 2L35 -7L17 9L1 8Z',metal,ink)
      path('M4 5L21 5L34 -6',null,mid,2)
    }
  } else if (style === 'sickle') {
    path('M-4 -5Q34 -10 14 -39Q50 -9 7 14Z',metal,ink)
    path('M-1 -3Q31 -2 20 -32',null,snow,2)
    gem(6,1,7,mid,dark)
  } else {
    path('M0 13V-44',null,ink,7)
    path('M0 13V-44',null,gold,3)
    if (style==='blade') {
      path('M-5 -12L-6 -49L0 -65L9 -49L6 -12Z',metal,ink)
      path('M-3 -16L0 -53L4 -17M-13 -20L0 -10L15 -18',null,snow,2)
      path('M-15 -22L0 -16L17 -21L6 -7L-6 -7Z',dark,ink)
      gem(0,-12,8,mid,dark)
    } else if (style==='pole') {
      path('M-4 19L-4 -54L4 -54L4 19Z',metal,ink)
      for (let y=-51;y<=18;y+=16) path('M-4 '+y+'h8',null,gold,2)
      path('M0 -45Q6 -61 17 -62Q14 -47 0 -45Z',mid,ink)
    } else if (style==='scroll') {
      path('M-6 -36Q-13 -50 2 -67Q1 -54 7 -52Q12 -45 5 -36Z',grad(0,-37,0,-60,snow,mid,ink),ink)
      path('M-6 -34H6M-5 -30H5',null,gold,3)
    } else {
      if (style==='orbit') {
        circle(0,-42,13,dark,ink)
        for (let i=0;i<9;i++) {
          const a=TAU*i/9
          circle(Math.cos(a)*13,-42+Math.sin(a)*13,2.8,mid,snow,1.1)
        }
      } else if (style==='bloom') {
        for (let i=0;i<6;i++) {
          c.save()
          c.translate(0,-42)
          c.rotate(i*TAU/6)
          oval(0,-8,5,8,metal,ink,1.5)
          c.restore()
        }
      } else if (style==='wind') {
        path('M-3 -31Q-15 -57 14 -62Q4 -54 4 -49L13 -52L8 -39L20 -45L3 -29Z',metal,ink)
      } else {
        path('M0 -26C-23 -40 -4 -49 -6 -60C14 -55 -4 -46 13 -43L11 -34Z',metal,ink)
        path('M-6 -53Q-3 -46 4 -43',null,snow,2)
      }
      gem(0,-41,10,mid,dark)
    }
    circle(0,0,5,ink,gold,1.4)
  }
}

function whale() {
  path('M-13 -4Q-10 -13 2 -12Q17 -11 17 1Q17 12 3 12Q-14 11 -19 -4Q-25 -4 -28 -10Q-21 -10 -19 -7Q-17 -14 -13 -14Q-11 -8 -15 -5Z',
    grad(0,-12,0,11,'#83fcff','#3189f2','#173db0'),ink,1.5)
  path('M-13 3Q7 9 16 2Q15 11 3 11Q-7 11 -13 3Z',snow)
  path('M-7 1L-13 10Q-6 11 0 4','#4297f7',ink,1)
  circle(8,-1,2,ink)
  circle(7.5,-1.5,.8,'#fff')
  path('M-5 -9Q1 -11 9 -8',null,snow,1.35)
}

function halo(id,t) {
  const [light,mid,dark] = palette[id]
  c.save()
  c.translate(0,-54)
  if (id===1) {
    c.rotate(t*.28)
    for (let i=0;i<14;i++) {
      c.rotate(TAU/14)
      const h=38+i%3*2
      path('M-4 -21L0 -'+h+'L4 -21Z',mid,'#ffdc60',1.2)
    }
  } else if (id===2) {
    c.rotate(t*.45)
    for(let i=0;i<6;i++) {
      c.rotate(TAU/6)
      path('M-12 -16Q-28 -33 -6 -36Q18 -37 15 -15L12 -11',null,dark,6)
      path('M-12 -16Q-28 -33 -6 -36Q18 -37 15 -15L12 -11',null,'#bbffed',3.7)
    }
  } else if (id===4) {
    c.rotate(t*.3)
    for(let i=0;i<3;i++) {
      c.rotate(TAU/3)
      path('M-30 -7L-15 -34L15 -34L30 -7L18 -19L12 -26L-9 -26L-21 -7Z',
        grad(-25,-11,13,-33,'#3d36df',light,mid),ink,1)
    }
  } else if (id===7) {
    circle(0,0,36,'#17162cd9','#fc4d70',1.3)
    circle(0,0,31,null,'#f7d3bc',1.8)
    path('M-49 27L-25 5L2 -3L51 -33L34 -15L12 -7Z',mid,snow,1.2)
  } else if (id===11) {
    mirror(() => {
      const ribbon=grad(-23,-24,-32,29,'#38defc','#8d76ff','#ef66ad','#ffc846')
      path('M-10 -10Q-37 -42 -42 -4Q-44 18 -20 27L-18 19Q-40 10 -32 -7Q-28 -17 -10 1Z',
        ribbon,snow,1.5)
    })
  } else if (id===12) {
    c.rotate(.38*t)
    for (let i=0;i<16;i++) {
      c.rotate(TAU/16)
      circle(0,-36,i%2?3:1.6,light,mid,1.6)
    }
  } else if (id===14) {
    for(let i=-7;i<=7;i++) {
      const h=2+Math.abs(Math.sin(i*5+t*4))*11
      ribbon(i*6,-h,i*6,h,4,mid)
    }
  }
  c.restore()
}

function fighter(u,t,swing,preview=false) {
  const id = u.heroId, color = u.color
  halo(id,t)
  const bob = u.moving ? -Math.abs(Math.sin(t*13))*7 : 1.7*Math.sin(t*3)
  c.translate(swing*8,bob)
  c.rotate((u.moving?.08:0)+swing*.14)
  if (preview) body(id)
  else layer('body'+id,-53,-94,98,98,() => body(id))
  if (id===0) {
    c.save()
    c.translate((preview?-31:-39)+Math.sin(t*3)*2,-46+4*Math.cos(t*4))
    c.rotate(.18*Math.cos(t*3))
    if (preview) {
      c.scale(.83,.83)
      whale()
    } else layer('whale',-30,-16,50,30,whale)
    c.restore()
  }
  c.save()
  c.translate(18+swing*6,-22-swing*7)
  const gun = [3,5,7,4,10,14].includes(id)
  c.rotate(gun ? -.2+swing*.3 : (id===13?.11:.45)+swing*1.15+.06*Math.sin(t*4))
  if (preview) weapon(id)
  else layer('weapon'+id,-24,-70,66,105,() => weapon(id))
  if ([0,2,11].includes(id)) glow(0,-42,13,color,.46)
  c.restore()
  if (u.shield>0) {
    circle(0,-36,51,color+'25',color,2)
    path('M-45 -53Q-38 -74 -19 -79M42 -14Q31 6 8 12',null,'#d6fffd',2.5)
  }
}

function trooper(team,type) {
  const mid = teams[team], dark = accents[team]
  const steel = grad(-10,-27,12,-5,snow,'#a4c4cf','#496894')
  const big = type==='siege' || type==='super'
  mirror(() => {
    oval(7,-5,6,7,ink,ink)
    oval(6,-6,4,3,steel)
    path('M1 -23L13 -18L16 -3L0 -6Z',dark,ink)
    path('M9 -22L15 -18L13 -10L6 -13Z',steel,ink)
  })
  gem(0,-14,5,mid,dark)
  if (type==='ranged') {
    path('M-12 -17Q-18 -33 -5 -44L3 -52L2 -41Q17 -38 15 -18Z',grad(0,-42,0,-20,mid,dark,ink),ink)
    path('M-10 -20Q-10 -37 2 -36Q14 -34 12 -19Z',ink,gold,1.2)
    path('M11 -5L23 -35',null,ink,5)
    path('M11 -5L23 -35',null,gold,2)
    gem(22,-34,7,mid,dark)
  } else {
    path('M-13 -18Q-20 -40 0 -42Q17 -41 14 -22L9 -17L2 -16Z',steel,ink)
    path('M-5 -31L15 -31L13 -24L9 -22L-2 -23Z',ink)
    path('M3 -30L-3 -42L-16 -50L1 -49L7 -43L9 -30Z',mid,ink)
    if (big) {
      mirror(() => path('M-12 -27L-21 -39L-22 -17L-14 -12Z',dark,gold,1.7))
      path('M-18 -11L-25 -20L-18 -26H22V-9Z',steel,ink)
      oval(21,-17,6,11,ink,mid,2.5)
      oval(21,-17,3,5,mid)
      gem(0,-17,8,mid,dark)
    } else {
      path('M-16 -21L-7 -18L-7 -11L-15 -5L-22 -11L-23 -18Z',dark,ink)
      gem(-15,-14,5,mid,dark)
      path('M12 -16L19 -37L26 -43L25 -31L17 -13Z',snow,ink)
      path('M12 -21L22 -17',null,gold,3)
    }
  }
  path('M0 -28L5 -27M9 -27L12 -28',null,mid,2.6)
}

const beasts = {
  small: ['#caf685','#488863','#245265',.64],
  red: ['#ffac36','#cb3929','#5a2d4b',1],
  blue: ['#7affff','#1479eb','#364582',1],
  boss1: ['#f9b4fe','#ad53f5','#452688',1.64],
  boss2: ['#ffeb78','#f77722','#8e283e',1.64]
}
function beast(type) {
  const [light,mid,shade,scale] = beasts[type]
  const armor = grad(-12,-68,21,-15,'#a0bac5','#364569','#151a36')
  const skin = grad(0,-90,0,-46,light,mid,shade)
  const boss = scale>1
  mirror(() => {
    if (type==='boss1') {
      path('M13 -53Q52 -106 76 -88Q61 -88 60 -73L80 -57Q41 -68 36 -27Z',skin,ink)
      path('M35 -49Q41 -71 61 -84L55 -73L67 -62L52 -67L42 -46',shade,gold,1.3)
      gem(56,-76,10,light,shade)
    } else if (type==='boss2') {
      path('M19 -48L31 -85L38 -60L60 -83L55 -57L78 -61L46 -25Z',armor,ink)
      path('M48 -43L61 -52L50 -47L56 -68L38 -49Z',mid,gold,1.6)
      path('M16 -19L52 -42L69 -30L73 -10L55 -18L40 -5Z',armor,ink)
      gem(54,-29,11,light,shade)
    }
    path('M4 -32L9 -8L24 -4L34 -9L30 -28Z',armor,ink)
    path('M16 -17L14 -6L19 -9L23 -5L25 -12',snow,ink)
  })
  path('M-28 -45Q-23 -63 0 -65Q27 -60 29 -42L16 -17L0 -10L-18 -22Z',armor,ink)
  path('M-20 -37L0 -22L18 -37M-15 -28L0 -17L13 -27',null,light,2)
  mirror(() => {
    path('M21 -44L36 -52L46 -34L45 -16L27 -10L22 -25Z',armor,ink)
    path('M29 -17L30 -7L36 -15L39 -10L43 -19L47 -16L45 -29',snow,ink,1.6)
    path('M21 -38L33 -31L46 -33L52 -51L42 -48L37 -66L19 -55Z',skin,ink,2.4)
    path('M26 -48L36 -58L38 -44L48 -46L43 -37L33 -37Z',armor,light,1.7)
  })
  path('M-25 -54L-13 -72L5 -74L26 -60L19 -40L6 -30L-12 -32Z',armor,ink)
  path('M-19 -55L0 -51L22 -55L16 -45L1 -43L-12 -45Z',ink)
  mirror(() => {
    path('M7 -64Q28 -66 32 -84Q38 -59 18 -52Z',skin,ink)
    path('M-16 -53L-3 -49L-5 -46L-13 -48Z',light,light,1.2)
    path('M-13 -42L-8 -31L-7 -43Z',snow)
  })
  gem(0,-65,15,light,mid,ink)
  gem(0,-28,9,light,shade)
  if (boss) path('M-13 -59L0 -77L13 -59',null,gold,2)
}

function stone(x,w) {
  return grad(x,0,x+w,0,'#435477','#aec9cd','#f6f2d3','#7c96b2','#304266')
}

function dais(r,y,h,top,rim=gold) {
  c.save()
  c.translate(0,y)
  c.scale(r,r*.54)
  const d = h/(r*.54)
  path('M-1 0V'+d+'l.32 .71l.68 .29l.68 -.29l.32 -.71V0Z',stone(-1,2),ink,2/r)
  path('M-1 0L-.68 -.71L0 -1L.68 -.71L1 0L.68 .71L0 1L-.68 .71Z',top,rim,2/r)
  path('M-.68 .72v'+d+'M0 1v'+d+'M.68 .72v'+d,null,ink,1.8/r)
  c.restore()
}

function pedestal(r,col,dark) {
  dais(r,0,8,'#2d415e',ink)
  dais(r-5,-6,5,stone(-r,r*2))
  oval(0,-7,r*.72,r*.37,'#273854',ink)
  oval(0,-7,r*.65,r*.33,dark,col,2.5)
  oval(0,-7,r*.5,r*.24,ink,gold,2)
  for (let i=0;i<12;i++) {
    const a = i*TAU/12
    gem(Math.cos(a)*r*.84,Math.sin(a)*r*.43-6,5+i%3*1.4,col,dark,ink)
  }
}

function pylon(team) {
  const col = teams[team], dark = accents[team]
  pedestal(65,col,dark)
  dais(40,-18,13,'#344968')
  dais(32,-25,8,dark)
  path('M-27 -25L-19 -73L-30 -89L0 -99L30 -89L19 -73L27 -25L0 -11Z',stone(-30,60),ink,2.5)
  mirror(() => {
    path('M0 -11L9 -22L8 -71L23 -80L17 -61L18 -31L26 -25Z','#334870',gold,1.5)
    path('M11 -33L14 -65L16 -65L14 -33Z',col)
  })
  gem(0,-44,15,col,dark,ink)
  dais(27,-74,11,ink)
  dais(35,-83,8,stone(-32,64))
  oval(0,-84,24,12,dark,col,2)
  mirror(() => {
    path('M12 -76L30 -87L56 -137L53 -100L40 -76L17 -60Z',stone(16,38),ink,2.4)
    path('M18 -66L43 -92L52 -120L39 -84Z',dark,gold,2)
    path('M30 -81L42 -96',null,col,3)
    gem(39,-85,8,col,dark)
    path('M23 -19L40 -27L43 -54L31 -38L26 -55L17 -38Z',stone(17,27),ink)
    gem(32,-34,10,col,dark,ink)
  })
  path('M-20 -66L0 -56L20 -66L17 -56L0 -48L-17 -56Z','#a7602a',gold)
}

function shrine(team) {
  const col = teams[team], dark = accents[team]
  pedestal(102,col,dark)
  for (const s of [-1,1]) {
    mirror(() => {
      c.save()
      c.translate(s===-1 ? 66 : 86,s*21)
      c.scale(1,s===-1 ? 1.25 : .86)
      path('M-19 4L-11 -42L5 -95L14 -16L22 5L0 15Z',stone(-20,38),ink,2.6)
      path('M-11 -9L5 -73L8 -31L1 -10Z',dark,gold,2)
      gem(0,-30,19,col,dark)
      dais(19,0,6,'#526789')
      c.restore()
    })
  }
  dais(56,-24,17,'#234467')
  dais(51,-35,12,dark)
  oval(0,-35,44,22,'#152941',col,3)
  oval(0,-35,32,16,dark,col,2)
  mirror(() => {
    path('M0 0L30 -15L56 -62L54 -22L34 3L0 20Z',stone(0,60),ink)
    path('M0 4L35 -13L50 -35L32 -5L0 13Z',dark,gold)
    gem(30,-6,12,col,dark)
  })
  gem(0,5,19,col,dark)
}

function crystal(team,r) {
  const col = teams[team], dark = accents[team]
  c.save()
  c.scale(r,r)
  path('M0 -1L.56 -.2L.44 .37L0 1L-.44 .37L-.56 -.2Z',grad(-.49,-.5,.49,.42,snow,col,dark,ink),ink,2.4/r)
  path('M0 -1L-.28 -.07L0 .69L.29 -.05Z',grad(0,-.79,0,.63,'#fff',col,dark),snow,1.6/r)
  path('M0 -.98L.56 -.2L.3 -.05L0 .98L-.44 .37L-.27 -.08L-.56 -.2Z',null,col,2/r)
  path('M0 -.7L.11 -.22L.03 .2L-.12 -.09Z','#fff')
  path('M-.43 .29L-.32 .12L-.08 .78Z',col)
  c.restore()
}

function building(u,t) {
  const big = u.kind==='base'
  const col = teams[u.team]
  const r = big ? 62 : 32
  const height = big ? -109 : -121
  layer(u.kind+u.team,-116,-159,232,232,() => big ? shrine(u.team) : pylon(u.team))
  c.translate(0,height+Math.sin(t*2.6)*5)
  glow(0,1,r*1.45,col,.34)
  if (big) {
    oval(0,0,63,64,null,gold,1.6)
    oval(0,0,60,61,null,'#fbe2af88',1.5)
    c.save()
    c.rotate(t*.25)
    for (let i=0; i<8;i++) {
      c.rotate(TAU/8)
      gem(0,-63,i%2===0?9:5,col,accents[u.team])
    }
    c.restore()
  }
  crystal(u.team,r)
  c.rotate(-.3)
  oval(0,0,r*.99,r*.34,null,col,2)
  circle(Math.cos(3*t)*r,Math.sin(3*t)*r*.34,2.8,snow)
  if (u.attack>0) glow(0,0,r*2,col,.66)
}

const structure = u => u.kind==='tower' || u.kind==='base'
const scaleOf = u => u.kind==='minion' ? u.r/17 : u.kind==='monster' ? beasts[u.type][3] : 1
const heightOf = u => {
  if (u.kind==='hero') return 97
  if (u.kind==='base') return 190
  if (u.kind==='tower') return 171
  return (u.kind==='monster'?93:58)*scaleOf(u)
}

function marker(x,y,r,color,t) {
  c.save()
  c.translate(x,y)
  c.rotate(t)
  circle(0,0,r,null,color,1.7)
  for (let i=0; i<4;i++) {
    c.rotate(TAU/4)
    c.save()
    c.translate(0,-r)
    path('M0 5L-6 -4L0 -1L6 -4Z',color,ink,1.5)
    c.restore()
  }
  c.restore()
}

function indicators(player,units,t) {
  if (player.dead) return
  let combat=false
  for (const u of units) {
    if (u.team===player.team) continue
    const d=Math.hypot(u.x-player.x,u.y-player.y)
    if (d<player.range+u.r+100) combat=true
    if (!structure(u) || d>u.range+315) continue
    const hot = u.aim===player
    const color = hot ? '#ff3749' : u.aim ? '#f6cc75' : '#ff816b'
    circle(u.x,u.y,u.range,color+(hot?'30':'12'),color+'ba',hot?3:2)
    c.save()
    c.setLineDash([13,11])
    circle(u.x,u.y,u.range-6,null,color+'88',1.5)
    if (hot) path('M'+u.x+' '+(u.y-118)+'L'+player.x+' '+(player.y-37),null,'#ff5648',2.5)
    c.restore()
  }
  if (combat) circle(player.x,player.y,player.range,'#62f8ff08','#b6faff6b',1.5)
  if (player.goal) {
    const {x,y}=player.goal
    marker(x,y,16+3*Math.sin(t*6),'#89ffcb',t*2)
    circle(x,y,3,snow)
  }
  const target = player.target
  if (target && units.includes(target)) marker(target.x,target.y,target.r+16,'#ff8069',t)
}

function floor(u,t,own) {
  if (structure(u)) {
    oval(9,9,u.r*1.55,u.r*.83,'#12203953')
    return
  }
  oval(1,0,u.r+4,u.r*.56,'#12203968')
  if (u.kind!=='hero') return
  const color = own?'#8bffb5':teams[u.team]
  oval(0,0,34,19,color+'28',color+'c6',own?2.5:1.5)
  if (own) {
    oval(0,0,38,22,null,'#ffffffa6',1.5)
    path('M-9 26L0 19L9 26L0 24Z','#c4ffcd',ink,1)
  }
  if (u.recall) {
    oval(0,0,50,30,'#4fd5ff4f','#8af4ff',2)
    const g = grad(0,-142,0,0,'#4feeff00','#4feeff55')
    c.fillStyle = g
    c.fillRect(-46,-142,92,142)
    for (let i=0;i<9;i++) {
      const x=Math.sin(i*2.4+t*2)*44
      const y=((t*90+i*59)%126)
      c.fillStyle='#adfdff'
      c.fillRect(x,-y,2,6)
    }
  }
  if (u.slow>0) oval(0,0,42,22,'#3babff40','#5cecfd',2)
  if (u.boost>0) {
    for (let i=-1; i<=1;i++) {
      const x = Math.cos(u.angle), y = Math.sin(u.angle)
      const dx = u.x%17+23
      path('M'+(i*13*y)+' '+(-i*13*x-15)+'l'+(-x*dx)+' '+(-y*dx),null,'#fff5beb0',2)
    }
  }
  for (const [i,key] of ['red','blue','boss1','boss2'].entries()) {
    if (!(u.buffs[key]>0)) continue
    const a = t*2+i*1.56
    gem(39*Math.cos(a),21*Math.sin(a),7,beasts[key][0],beasts[key][1])
  }
}

// Destroyed structures and empty camps remain useful points of reference.
function ruins(u) {
  if (u.kind==='monster') {
    c.translate(u.home.x,u.home.y)
    const size=u.boss?25:19
    const max=u.boss?105:u.type==='small'?32:53
    circle(0,0,size,'#10253abd','#466776',2)
    c.beginPath()
    c.arc(0,0,size,-TAU*.25,TAU*(u.respawn/max-.25))
    c.strokeStyle=u.color
    c.lineWidth=3.5
    c.stroke()
    label(Math.ceil(u.respawn),0,1,u.boss?19:15,snow)
    if (u.boss) label(u.name,0,-39,15,snow)
    return
  }
  c.translate(u.x,u.y)
  layer('ruins',-80,-60,160,124,()=>{
    pedestal(65,'#91a4b2','#415569')
    path('M-41 -8L-33 -31L-8 -36L9 -22L22 -31L42 -7L20 8L0 16L-17 8Z',stone(-41,82),ink)
    path('M-33 -31L-8 -36L9 -22L22 -31L32 -20L0 -8Z','#243c54',ink)
    path('M-45 -28L-40 -7L-58 1L-66 -23L-55 -32Z',stone(-64,23),ink)
    path('M14 8L38 1L30 20L14 20Z',stone(10,28),ink)
    path('M1 -13L5 -6L-1 -4L2 12M28 -17L15 -5L19 0L11 5',null,ink,2.5)
  })
}

function stagger(u,t) {
  let m=animation.get(u)
  if (!m) {
    m={hp:u.hp,last:t-1,flip:Math.cos(u.angle)<0}
    animation.set(u,m)
  }
  if (m.hp>u.hp) m.last=t
  m.hp=u.hp
  if (Math.abs(Math.cos(u.angle))>.06) m.flip=Math.cos(u.angle)<0
  return m
}

function actor(u,t,occluded) {
  const m=stagger(u,t)
  const swing=u.attack>0?Math.sin(Math.PI*(1-Math.min(1,u.attack/.32))):0
  if (u.hidden || occluded) c.globalAlpha*=.58
  if (structure(u)) {
    building(u,t)
    return
  }
  if (u.stun>0) {
    for (let i=0;i<3;i++) {
      const a=t*6+i*TAU/3
      gem(23*Math.cos(a),-heightOf(u)+6+Math.sin(a)*5,6,gold,'#ed702a',snow)
    }
  }
  c.scale(m.flip?-1:1,1)
  const hurt = Math.max(0,1-(t-m.last)*7)
  if (hurt>0) {
    glow(0,-u.r,1.65*u.r,'#ff8965',hurt*.74)
    c.translate(-hurt*6,0)
  }
  if (u.kind==='hero') {
    fighter(u,t+u.id,swing)
  } else {
    const scale=scaleOf(u)
    c.scale(scale,scale)
    c.translate(swing*11,4*swing - (u.moving ? Math.abs(5*Math.sin(t*10+u.id)) : Math.sin(t*3+u.id)))
    c.rotate(swing*.13)
    if (u.kind==='monster') {
      layer(u.type,-85,-100,170,102,()=>beast(u.type))
    } else {
      layer(u.type+u.team,-28,-55,62,60,()=>trooper(u.team,u.type))
    }
  }
}

function label(text,x,y,size,color,bold=700) {
  c.font = bold+' '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.strokeStyle='#0b1929e6'
  c.lineWidth=3.6
  c.strokeText(text,x,y)
  c.fillStyle=color
  c.fillText(text,x,y)
}

function bar(u,own) {
  const hero=u.kind==='hero', minion=u.kind==='minion', tower=structure(u)
  const w=hero?82:minion?u.r*2.3:tower?u.r+64:u.r*1.8
  const h=hero?9:minion?5:tower?9:6
  const x=-w/2
  const col=own?'#57fca7':teams[u.team]
  const fraction=Math.min(Math.max(u.hp/u.maxHp,0),1)
  c.fillStyle=ink
  c.fillRect(x-2,-2,w+4,h+4)
  if (hero || tower) {
    c.strokeStyle=own?gold:'#acc6d4'
    c.lineWidth=1
    c.strokeRect(x-2,-2,w+4,h+4)
  }
  c.fillStyle=col
  c.fillRect(x,0,w*fraction,h)
  c.fillStyle='#ffffff75'
  c.fillRect(x,0,w*fraction,2)
  if (u.shield>0) {
    c.fillStyle='#e2f8ff'
    c.fillRect(x,h*.66,w*Math.min(u.shield/u.maxHp,1),h*.34)
  }
  if (hero || tower) {
    c.fillStyle='#202a4255'
    for (let i=1; i<5; i++) c.fillRect(Math.round(x+i*w/5),0,1.6,h)
  }
  if (minion) return
  if (hero) {
    circle(x-5,h/2,10.7,ink,own?gold:col,1.5)
    label(u.level,x-5,h/2+1,12,'#fff')
    const suffix=u.stun>0?' · 眩晕':u.recall>0?' · 回城':u.hidden?' · 隐匿':''
    label(u.name+suffix,0,-13,14,own?'#fff4bb':snow)
  } else if (tower && u.invuln) {
    c.translate(x-12,h/2)
    circle(0,0,10,ink,gold,1.3)
    path('M-3 -1V-4A3 3 0 0 1 3 -4V-1',null,gold,2)
    c.fillStyle=gold
    c.fillRect(-5,-2,10,7)
  } else if (u.boss || u.kind==='base') {
    label(u.name,0,-15,16,snow)
  }
}

// Spell animation uses simulation time, even when several hits happen in one tick.
function ribbon(x,y,u,v,width,color) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function castLine(f,p) {
  const {source,r,color} = f
  const shot=f.type==='shot', dash=f.type==='dash'
  const h=structure(source)?118:source.kind==='minion'?22:36
  const dx=f.tx-f.x, dy=f.ty-f.y+h-22
  const len=Math.hypot(dx,dy)
  c.translate(0,-h)
  c.rotate(Math.atan2(dy,dx))
  if (shot) {
    const x=len*p, tail=Math.max(0,x-68)
    ribbon(tail,0,x,0,r*1.6,grad(tail,0,x+1,0,color+'00',color))
    glow(x,0,r*3,color,.55)
    oval(x,0,1.38*r,r,snow,color,2)
    return
  }
  c.globalAlpha*=1-p*p
  if (r<=12) {
    const big=source.kind!=='minion'
    c.scale(Math.max(10,len)/90,big?1:.52)
    path('M7 0Q73 -51 105 -7Q96 11 56 18Q87 -1 69 -7Q54 -14 7 0',color+'cb')
    path('M34 -14Q125 -40 87 7Q108 -28 34 -14',snow)
    return
  }
  const x = len*Math.min(1,p*1.8)
  const width=r*(1-p*.5)
  ribbon(0,0,len,0,width*1.8,grad(0,0,len+1,0,color+'33',color+'7a',color+'25'))
  ribbon(0,0,x,0,width*.46,color)
  ribbon(0,0,x,0,width*.13,snow)
  if (source.heroId===7 && !dash && r<20) {
    for (let i=0;i<x;i+=18) oval(i,0,10,7,null,snow,2)
  } else {
    for (let i=-1;i<=1;i+=2) {
      ribbon(x*.25,i*width*.6,x,i*width*.3,width*.06,color)
      ribbon(x*.59,i*width*.43,x,i*width*.31,2.5,snow)
    }
    c.translate(x,0)
    c.scale(width/50,width/50)
    if (source.heroId===0) {
      path('M-53 -54Q20 -43 42 -11Q40 36 -46 51Q-3 37 -13 22Q15 6 -6 -11Q8 -35 -53 -54Z',color,snow,3)
      for (let i=0;i<8;i++) circle(Math.cos(i)*53,Math.sin(i)*53,2+i*.7,color,snow,1.6)
    } else if (source.heroId===3) {
      path('M-80 0L0 -9L9 -43L16 -10L55 0L16 10L9 44L0 8Z',snow,color,2)
    } else {
      path('M-38 -58Q57 0 -38 58Q5 0 -38 -58Z',color,snow,3)
    }
  }
}

function zone(f,p) {
  const {source,r,color,t}=f
  const id=source.heroId
  const warning=source.team===1?'#ff6960':color
  c.globalAlpha*=Math.min(1,(1-p)*6,.7+p*10)
  circle(0,0,r,color+'37',warning,3)
  circle(0,0,r-8,null,warning+'99',1.5)
  c.save()
  c.rotate(t*(id===11?3:1.4))
  for (let i=0;i<6;i++) {
    c.rotate(TAU/6)
    if (id===2) {
      c.save()
      c.scale(r/200,r/200)
      path('M0 -15Q-102 -117 0 -184Q102 -117 0 -15Z',color+'2d',color,2)
      c.restore()
    } else {
      c.save()
      c.scale(r/200,r/200)
      path('M-12 -11Q54 -103 169 -63Q77 -79 -12 -11Z',id===9?'#0a204581':color+'7a')
      path('M-150 -111Q-108 -169 -51 -178Q-101 -161 -150 -111Z',snow)
      c.restore()
    }
    gem(0,-r+6,8,color,ink,snow)
  }
  c.restore()
  for (let i=0;i<16;i++) {
    const life=(t*1.5+i*.328)%1
    const a=i*2.47
    const x=r*Math.cos(a)*(.18+(i%5)*.17)
    const y=r*Math.sin(a)*(.18+(i%5)*.17)
    if (id===3) {
      const n=1-life
      ribbon(x+n*94,y-n*112,x+n*94+20,y-n*112-30,4,color)
      gem(x+n*94,y-n*112,7,color,snow)
    } else if (id===2) {
      ribbon(x-5,y-life*53,x+5,y-life*53,3,snow)
      ribbon(x,y-life*53-5,x,y-life*53+5,3,snow)
    } else {
      oval(x,y-life*50,3,id===1 ? 8 : 3,color,snow,1.2)
    }
  }
}

function whaleDive(f,p) {
  if (p>.56) return
  const theta=p/.56
  const size=6*Math.sin(theta*Math.PI)
  c.globalAlpha*=.84
  c.translate((theta-.5)*260,15-125*Math.sin(theta*Math.PI))
  c.rotate(theta*2.5-1.25)
  c.scale(size,size)
  glow(0,0,34,f.color,.5)
  whale()
}

function explosion(f,p) {
  const {r,color,source}=f
  const n=1-p
  const radius=r*(1-.86*n*n)
  c.globalAlpha*=n
  circle(0,0,radius,color+'40',color,2+r*.03*n)
  circle(0,0,radius*.9,null,snow,1.5)
  if (f.type==='ring') return
  c.rotate(p*.62)
  const count=r>120 ? 16 : 8
  for (let i=0;i<count;i++) {
    c.rotate(TAU/count)
    const d=radius*(.76+.24*(i%3))
    if (source.heroId===5 && r>90) {
      circle(0,d,11*n,'#ffffbf',gold,2)
      circle(5,d+4,7*n,'#fffced')
    } else {
      ribbon(0,d,0,d*(1-.32*n),3+i%4,color)
      ribbon(0,d,0,d*(1-.28*n),2,snow)
    }
  }
}

function effects(f) {
  const p=f.t/f.duration
  c.save()
  c.translate(f.x,f.y)
  if (f.type==='heal') {
    c.globalAlpha*=1-p*p
    for (let i=0;i<5;i++) {
      const x=Math.sin(i*2.3)*f.r, y=-20-i*8-45*p
      ribbon(x-6,y,x+6,y,4,f.color)
      ribbon(x,y-6,x,y+6,4,f.color)
    }
  } else if (f.type==='zone') {
    zone(f,p)
  } else if (f.type==='blast' || f.type==='ring') {
    explosion(f,p)
  } else {
    castLine(f,p)
  }
  c.restore()
}

function floating(f,ui,n) {
  const p=f.t/f.duration
  const num=/^\d/.test(f.text)
  const side=(f.source.id%2?1:-1)
  c.save()
  c.translate(f.x+(num?side*(41+Math.sin(p*2.7)*32):0),f.y-(num?13:95)-p*75-n*23)
  c.scale(ui,ui)
  c.globalAlpha=Math.min(1,(1-p)*3)
  label(f.text,0,0,(num?19:17)+(p<.21?5*(1-p/.21):0),f.color,800)
  c.restore()
}

// x/y are world-space coordinates of the viewport's top left corner.
// The caller applies the camera transform before calling drawUnits.
export function drawUnits(ctx,sim,x,y,w,h,time=sim.time) {
  c=ctx
  c.save()
  c.lineJoin=c.lineCap='round'
  const {player}=sim
  const onScreen = (a,b,pad) => a>x-pad && a<x+w+pad && b>y-pad && b<y+h+pad
  const units=[]
  for (const u of sim.units) {
    if (!u.dead) {
      if (onScreen(u.x,u.y,structure(u)?412:190) && sim.visible(u)) units.push(u)
    } else if (structure(u) || u.kind==='monster') {
      const at=u.home||u
      if (!onScreen(at.x,at.y,130)) continue
      c.save()
      ruins(u)
      c.restore()
    }
  }
  units.sort((a,b)=>a.y-b.y)
  const fx=sim.fx.filter(f=>onScreen(f.x,f.y,f.r+200) || onScreen(f.tx,f.ty,f.r+200))
  const heroes=units.filter(u=>u.kind==='hero')
  const ui=Math.max(1,Math.min(1.5,(globalThis.devicePixelRatio || 1)/c.getTransform().a))
  indicators(player,units,time)
  for (const f of fx) {
    if (f.type==='zone' || f.type==='ring') effects(f)
  }
  for (const u of units) {
    c.save()
    c.translate(u.x,u.y)
    floor(u,time,u===player)
    c.restore()
  }
  for (const u of units) {
    c.save()
    c.translate(u.x,u.y)
    const occluded=structure(u) && heroes.some(a=>a.y<u.y && a.y>u.y-heightOf(u) && Math.abs(a.x-u.x)<u.r+14)
    actor(u,time,occluded)
    c.restore()
  }
  for (const f of fx) {
    if (f.type==='zone' && f.source.heroId===0) {
      c.save()
      c.translate(f.x,f.y)
      whaleDive(f,f.t/f.duration)
      c.restore()
    } else if (f.type!=='ring' && f.type!=='zone' && f.type!=='text') effects(f)
  }
  const tags=[]
  for (const u of units) {
    if (u.kind==='hero') continue
    c.save()
    c.translate(u.x,u.y-heightOf(u))
    if (u.kind==='minion') c.globalAlpha=u.hp===u.maxHp?.68:.94
    bar(u,false)
    c.restore()
  }
  for (const u of heroes.reverse()) {
    let ty=u.y-heightOf(u)
    // Nudge names apart when units meet in tight quarters.
    for (const row of tags) {
      if (Math.abs(row.y-ty)<40*ui && Math.abs(row.x-u.x)<101*ui) ty=row.y-40*ui
    }
    tags.push({x:u.x,y:ty})
    tags.sort((a,b)=>b.y-a.y)
    c.save()
    c.translate(u.x,ty)
    c.scale(ui,ui)
    bar(u,u===player)
    c.restore()
  }
  const notes=new Map()
  for (const f of fx) {
    if (f.type!=='text') continue
    const n=notes.get(f.source)||0
    floating(f,ui,n)
    notes.set(f.source,n+1)
  }
  c.restore()
}

// Hero selection uses the same art at native display resolution.
// The caller owns the backing store and scales the context to 240×240.
export function drawHeroPreview(ctx,heroId,time=0) {
  c=ctx
  c.save()
  c.clearRect(0,0,240,240)
  c.lineJoin=c.lineCap='round'
  c.translate(120,203)
  c.scale(2.03,2.03)
  const color=palette[heroId][1]
  oval(0,2,25,6,'#0d13264f')
  glow(0,-47,53,color,.28+Math.sin(time*2)*.04)
  for (let i=0;i<7;i++) {
    const x=Math.sin(i*4.1)*49
    const y=-(time*9+i*23)%84
    c.save()
    c.globalAlpha*=Math.sin(-y*Math.PI/84)*.9
    gem(x,y,1.4,color,snow,color)
    c.restore()
  }
  fighter({heroId,color},time,0,true)
  c.restore()
}
