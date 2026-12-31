// 云海天枢 — painted once in world coordinates. Only the wind, water glints,
// fireflies and fountain rings are composited at frame rate.
import { SIZE, lanes, obstacles, bushes, camps, bases, fountains, towers } from './world.js'

const TAU = Math.PI * 2
const { sin, cos, floor, sqrt, PI } = Math
const gold = '#d4b67b', shadow = '#0c2738', ivory = '#f6e4aa'
const teams = ['#58edff', '#ff8564']
const dark = ['#1f6291', '#983859']
const res = 0.8 // 3840px, stays within mobile canvas limits
let c, terrain, sky, seed

function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const range = (a, b) => a + (b-a)*rnd()
const pick = a => a[floor(rnd()*a.length)]
const repeat = (n, fn) => { for (let i=0;i<n;i++) fn(i) }

function canvas(w, h=w) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el
}
function at(x, y, a, paint) {
  c.save()
  c.translate(x,y)
  if (a) c.rotate(a)
  paint()
  c.restore()
}
function grad(x,y,u,v,...colors) {
  const g = c.createLinearGradient(x,y,u,v)
  colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color))
  return g
}
function path(p, fill, stroke, w=1) {
  if (typeof p==='string') p = new Path2D(p)
  if (fill) { c.fillStyle=fill; c.fill(p) }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(p) }
}
function poly(pts, fill, stroke, w) {
  const p = new Path2D()
  for (const [x,y] of pts) p.lineTo(x,y)
  if (fill) p.closePath()
  path(p,fill,stroke,w)
}
function rect(x,y,w,h,color) {
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}
function arc(x,y,r,col,w,a=0,b=TAU) {
  c.beginPath()
  c.arc(x,y,r,a,b)
  c.strokeStyle=col
  c.lineWidth=w
  c.stroke()
}
function disk(x,y,r,col) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.fillStyle=col
  c.fill()
}
function haze(x,y,r,col) {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col)
  g.addColorStop(.5,col.slice(0,7)+Math.round(parseInt(col.slice(7)||'ff',16)*.56).toString(16).padStart(2,'0'))
  g.addColorStop(1,col.slice(0,7)+'00')
  disk(x,y,r,g)
}

// Reuse small clusters of expensive brushwork, with varying rotation and scale.
function brush(count, width, paint) {
  const dst = c
  const variants = Array.from({length:count}, (_,i)=>{
    const img = canvas(width)
    c = img.getContext('2d',{willReadFrequently:true})
    c.lineCap = c.lineJoin = 'round'
    c.translate(width/2,width/2)
    paint(i)
    return img
  })
  c = dst
  return (x,y,r=1,a=0) => {
    const w = width*r
    const img = pick(variants)
    if (!a) c.drawImage(img,x-w/2,y-w/2,w,w)
    else at(x,y,a,()=>c.drawImage(img,-w/2,-w/2,w,w))
  }
}

function lozenge(x,y,w,h,col,edge,width) {
  poly([[x-w,y],[x,y-h],[x+w,y],[x,y+h]],col,edge,width)
}
function stone(x,y,r,scheme) {
  const [light, top, mid, low, deep] = scheme
  const pts = Array.from({length:7}, (_,i)=>{
    const a = TAU*(i+range(-.25,.25))/7
    const size = r*range(.83,1.18)
    return [x+size*cos(a), y+size*sin(a)*.74]
  })
  const cap = pts.map(([u,v])=>[x+(u-x)*.83, y-r*.48+(v-y)*.8])
  poly(pts,deep,deep,r*.06)
  for(let i=0;i<4;i++) {
    const j = i+1
    poly([pts[i],pts[j],cap[j],cap[i]], [deep,low,mid,mid][i], low, .7)
  }
  poly(cap,top)
  poly([cap[3],cap[4],cap[5],[x-r*.35,y-r*.55]],light)
  poly([cap[6],cap[0],cap[1],[x+r*.33,y-r*.43]],mid)
}
const rock = ['#aac3a0','#6f9483','#507575','#304f5a','#193b4a']
const granite = ['#bfd5c4','#729199','#526a7b','#37495e','#1b3649']
const pebble = ['#b6c082','#849965','#597859','#486951','#2c5551']
function turf() {
  rect(0,0,SIZE,SIZE,grad(0,0,SIZE,SIZE,'#347467','#639258','#347467'))
  repeat(97,()=>{
    haze(rnd()*SIZE,rnd()*SIZE,range(120,442), pick(['#c4ca635e','#103d5159','#38835450','#8bbb5745']))
  })
  const daub = brush(12,160,()=>{
    const tone = pick(['#a9bc71','#dddf74','#40794e','#1c514f'])
    repeat(36,()=>{
      const x = range(-50,50), y = range(-46,46)
      const s = range(3,20)
      poly([[x-s,y],[x-s/3,y-.28*s],[x+s,y-4],[x+1,y+.36*s]],tone+'35')
    })
    repeat(18,()=>{
      const x = range(-55,55), y = range(-48,48)
      const s = range(2,9)
      poly([[x,y],[x-s*.58,y-.73*s],[x-1,y-s*.38],[x+s*.22,y-s],[x+s*.3,y-s*.4],[x+s,y-s*.54]],tone+'83')
    })
  })
  const dst=c, sod=canvas(1024)
  c=sod.getContext('2d',{willReadFrequently:true})
  repeat(122,()=>{
    const x=rnd()*1024, y=rnd()*1024, s=range(.5,1.34)
    daub(x,y,s)
    if (x<114) daub(x+1024,y,s)
    if (y<114) daub(x,y+1024,s)
  })
  c=dst
  c.save()
  c.resetTransform()
  rect(0,0,SIZE*res,SIZE*res,c.createPattern(sod,'repeat'))
  c.restore()

  // Footpaths to the camps. Mirrored in each of the four jungle sectors.
  const trails = [
    'M 365 2780 Q 800 3040 900 2990 T 1180 2580 Q 1250 2490 1680 2420 T 2040 2080',
    'M 400 1780 Q 760 1610 1070 2190 T 675 2630 Q 660 2850 890 2990 T 1430 3380',
    'M 410 3620 Q 1030 3830 1140 3100 T 1650 2420 Q 1850 2420 1910 2880',
    'M 820 1500 Q 900 1860 1380 1920 T 1770 2360'
  ].map(s=>new Path2D(s))
  repeat(4,i=>at(SIZE/2,SIZE/2, i>1 ? PI : 0, ()=>{
    if (i%2) c.transform(0,-1,-1,0,0,0)
    c.translate(-SIZE/2,-SIZE/2)
    trails.forEach(p=>{
      path(p,null,'#a9b0621c',165)
      path(p,null,'#b3ae6b27',132)
      path(p,null,'#b3ae6b2f',106)
      path(p,null,'#b9b47732',73)
    })
  }))
}
function flowers(x,y,colors) {
  haze(x,y,40,'#d9d55647')
  repeat(15,()=>{
    const u=x+range(-26,26), v=y+range(-19,19), r=range(1,4.2)
    disk(u+2,v+3,r*1.42,'#214e4988')
    lozenge(u,v,r*1.4,r,pick(colors))
    disk(u-.5,v-1,r*.53,ivory)
  })
}
function water() {
  const reach = SIZE/Math.SQRT2
  at(SIZE/2,SIZE/2,PI/4,()=>{
    const edge = []
    for(let x=-reach-200;x<reach+300;x+=36) {
      edge.push([x,213+sin(x*.009)*32+range(-15,15)])
    }
    const river = [...edge,...edge.map(([x,y])=>[-x,-y])]
    const g = grad(0,-244,0,244,'#97e7c6','#309eaa','#1c6b8c','#258b99','#a6df9f')
    poly(river,'#408173','#355f46a0',69)
    poly(river,g,'#3c6c65',21)
    poly(river,g,'#29646a',11)
    poly(river,g,'#d5fff3a8',3)
    // Light refracted over cobbles and long streamlines in the current.
    for (let i=0;i<690;i++) {
      const x=range(-reach,reach), y=range(-176,176), dx=range(22,190)
      const p = new Path2D()
      p.moveTo(x,y)
      p.quadraticCurveTo(x+dx*.5,y+range(-24,24),x+dx,y+range(-15,15))
      path(p,null,pick(['#81f4fd26','#92f0db33','#0e5c7e3d']),range(.8,4))
    }
    repeat(2650,()=>{
      const x=range(-reach,reach), y=range(-174,174)
      lozenge(x,y,range(1,8),range(1,3),pick(['#77dbbd5f','#69e3ff53','#c6ffed71','#12445556']))
    })
    river.forEach(([x,y])=>{
      const s = y<0 ? -1 : 1
      if (rnd()<.49) {
        stone(x,y,range(10,31),rock)
        stone(x+16,y-s*12,range(4,16),granite)
      }
      if (rnd()<.21) {
        const u = x+12, v=y-s*38
        repeat(8,()=>{
          const a = u+range(-22,22), b = v+range(-21,21), r = range(3,12)
          disk(a+1,b+3,r,'#163f5c98')
          disk(a,b,r,'#438f70')
          arc(a,b,r*.81,'#85c683',1,PI*.6,PI*1.8)
        })
        lozenge(u,v,8,10,'#f49593')
        lozenge(u,v,4,5,ivory)
      }
    })
  })
}

// Arc length parametrization gives the slabs the same scale on bends and lanes.
function roadSampler(lane) {
  let length=0
  const points = lane.map(({x,y},i)=>{
    if (i) length+=Math.hypot(x-lane[i-1].x,y-lane[i-1].y)
    return {x,y,s:length}
  })
  const sample = (s, offset=0) => {
    let i=1
    while (i<points.length-1 && points[i].s<s) i++
    const a=points[i-1], b=points[i], t=(s-a.s)/(b.s-a.s)
    const angle = k=>Math.atan2(points[k].y-points[k-1].y,points[k].x-points[k-1].x)
    let dir=angle(i)
    if(t<.5 && i>1) dir+=(angle(i-1)-dir)*(.5-t)
    if(t>.5 && i<points.length-1) dir+=(angle(i+1)-dir)*(t-.5)
    return [a.x+(b.x-a.x)*t-sin(dir)*offset,a.y+(b.y-a.y)*t+cos(dir)*offset]
  }
  return {length,sample}
}
function road(lane,i) {
  const {length,sample}=roadSampler(lane)
  const w=i===1?122:107
  const road=new Path2D()
  lane.forEach(({x,y})=>road.lineTo(x,y))
  path(road,null,'#bbcc673b',w*2+114)
  path(road,null,'#beb27655',w*2+74)
  path(road,null,'#798c66',w*2+28)
  path(road,null,'#435e57',w*2+9)
  path(road,null,'#536861',w*2)
  for (const side of [-1,1]) {
    for(let s=0;s<length;s+=range(15,43)) {
      const [x,y]=sample(s,side*range(w+6,w+38))
      if(rnd()<.13) flowers(x,y,['#ffcf61','#ffa05a'])
      else stone(x,y,range(3,16),pebble)
    }
  }
  const pavement = ['#839990','#82958b','#8ca094','#8d9d8e','#8f9d88','#83988b','#899b8d']
  for(let row=0;row<6;row++) {
    const a=[-w,-w+21,-w*.39,0,w*.39,w-21,w]
    const y=a[row], h=a[row+1]-y, edge=row===0||row===5
    for(let s=0;s<length;) {
      const len=edge?range(48,98):range(49,121)
      if(!edge || rnd()>.052) {
        const low=y+range(.1,1), high=y+h-range(.1,1)
        const k=s+len-1
        const corners=[
          sample(s,low+3),sample(s+3,low),sample(k-3,low),sample(k,low+3),
          sample(k,high-3),sample(k-3,high),sample(s+3,high),sample(s,high-3)
        ]
        poly(corners, edge?pick(['#718a7a','#738976','#728173']):pick(pavement))
        poly(corners.slice(0,3),null,edge?'#e0dca578':'#bfc9ac7a',1.7)
        poly(corners.slice(4,7),null,'#354f4b55',1.6)
        if(!edge && rnd()<.18) {
          const u=s+len*.55
          poly([sample(u,y),sample(u-7,y+8),sample(u-5,y+12),sample(u-11,y+18)],null,'#3857527a',1.2)
        }
      }
      s+=len
    }
  }
  for(const side of [-1,1]) {
    for(let s=125;s<length;s+=181){
      const offset=side*(w-10)
      poly([sample(s-56,offset),sample(s,offset),sample(s+60,offset)],null,'#d9c08b91',2.2)
      poly([sample(s-13,offset),sample(s,offset+7),sample(s+13,offset),sample(s,offset-7)],'#4c6c62','#d4c089',1.7)
    }
    for(let s=20;s<length;s+=range(54,120)) {
      const [x,y]=sample(s,side*(w+range(0,10)))
      haze(x,y,range(26,71),'#55753493')
    }
  }
}

function spokes(n,paint) {
  c.save()
  repeat(n,i=>{
    paint(i)
    c.rotate(TAU/n)
  })
  c.restore()
}
// An eight-pointed knot repeated in the paving, bridges and both citadels.
function knot(r,accent) {
  c.save()
  c.scale(r/100,r/100)
  arc(0,0,82,'#1c4447a8',5)
  arc(0,0,83,gold,2)
  spokes(8, i=>{
    if (!(i%2)) {
      path('M0 -101 L30 -46 L0 -30 L-30 -46 Z', '#365461',gold,2.4)
      path('M0 -88 L17 -49 L0 -60 L-17 -49 Z',accent)
      path('M0 -87 L0 -60 L-17 -49 Z','#ffffff65')
    } else {
      path('M0 -73 L13 -38 L0 -19 L-13 -38 Z','#537471',gold,2.3)
    }
    arc(0,0,65,ivory,1.4,-1.31,-1.05)
  })
  lozenge(0,0,39,39,'#2d525d',gold,3)
  lozenge(0,0,24,24,accent,ivory,2)
  lozenge(0,0,12,12,'#30586a')
  c.restore()
}
function finial(x,y,accent,s=1) {
  haze(x+7*s,y+9*s,54*s,'#0a2337ac')
  at(x,y,0,()=>{
    c.scale(s,s)
    const edge = grad(-23,0,23,0,ivory,gold,'#826747')
    lozenge(0,4,28,24,'#183247',shadow,3)
    lozenge(0,-3,28,24,'#476073',edge,4)
    rect(-12,-29,24,24,grad(-12,0,12,0,'#93a8a6','#4b6672','#31465f'))
    lozenge(0,-25,22,18,'#294655',edge,3)
    lozenge(0,-31,13,18,accent,edge,3)
    poly([[0,-46],[-10,-31],[0,-34],[8,-31]],'#fffcce')
    haze(0,-33,29,accent+'74')
  })
}
function bridge(x,y,isMid) {
  const accent = isMid?'#8ce8de':'#edc887'
  at(x,y,-PI/4,()=>{
    if (!isMid) c.scale(.86,.92)
    // Curved deck, fanned soffits and brass rails
    rect(-294,-121,596,272,'#0a314c92')
    rect(-286,-135,572,270,'#344f55')
    for (let k=0;k<8;k++) {
      const v=-128+32*k
      for(let x=-286-(k%2)*44;x<286;x+=88) {
        const l=Math.max(-286,x), r=Math.min(286,x+88)
        rect(l,v,r-l-1,31,pick(['#829693','#8fa399','#788e8e','#8ba19e']))
        rect(l,v,r-l-1,1.7,'#c6cac0')
      }
    }
    for (const sign of [-1,1]) {
      c.save()
      c.scale(sign,sign)
      const edge=grad(0,-184,0,-100,'#2c4356','#547483','#314f61','#1c3548')
      const stripe=grad(0,-157,0,-117,'#f7daa1','#926b44',ivory)
      path('M-322 -182 Q-275 -119 -140 -136 L-90 -157 L90 -157 L140 -136 Q275 -119 322 -182 L275 -103 L-275 -103 Z',edge,'#283e53',5)
      path('M-313 -161 Q-223 -93 0 -146 Q223 -93 313 -161',null,stripe,6)
      path('M-302 -134 Q-274 -117 -187 -116 L187 -116 Q274 -117 302 -134',null,'#98b2b1',3)
      path('M-139 -123 L-80 -159 L80 -159 L139 -123 L78 -146 L-78 -146 Z',stripe)
      path('M-120 -132 L0 -173 L120 -132 L61 -136 L0 -157 L-61 -136 Z',stripe)
      lozenge(0,-146,46,26,'#254355',stripe,4)
      lozenge(0,-146,27,12,accent,stripe,2)
      rect(-281,-103,562,4,gold)
      rect(-269,-93,538,2,'#375454')
      poly([[100,0],[130,-23],[242,-23],[264,0],[242,23],[130,23]],'#547075',gold,2)
      poly([[102,0],[157,0],[168,-11],[232,-11],[247,0],[232,11],[168,11],[157,0]],null,gold,2)
      lozenge(208,0,14,7,accent)
      c.restore()
    }
    disk(0,0,99,'#47646c')
    arc(0,0,99,gold,5)
    arc(0,0,107,'#385457',3)
    knot(92,accent)
  })
  for(const i of [-1,1]) for(const j of [-1,1]) {
    const r=isMid?1:.86
    finial(x+(i*190+j*96)*r,y+(j*96-i*190)*r,accent,.97)
  }
}

function plaza({x,y},team) {
  const accent=teams[team], under=dark[team]
  at(x,y,0,()=>{
    const shade=grad(-320,-510,340,510,'#537483','#799596','#5a7984')
    const metal=grad(-444,-444,444,444,'#a48966','#ead7a1','#9b784d','#ebce88')
    disk(0,0,690,shade)
    arc(0,0,691,'#284959',20)
    arc(0,0,696,metal,6)
    arc(0,0,669,metal,6)
    arc(0,0,645,'#9cafac',30)
    arc(0,0,610,'#335662',16)
    arc(0,0,610,metal,4)
    arc(0,0,538,'#91a7a1',110)
    arc(0,0,468,metal,4)
    arc(0,0,427,'#557783',76)
    arc(0,0,308,'#829a9f',142)
    arc(0,0,224,metal,4)
    spokes(48,i=>{
      if (!(i%2)) poly([[0,226],[0,380]],null,'#446572',3)
      else poly([[0,477],[0,601]],null,'#4c7273',2)
      poly([[0,623],[0,664]],null,'#486c7b',2)
      if (i%6) {
        arc(0,0,299,'#c6d8c753',2,1.443,1.573)
        poly([[0,299],[0,380]],null,'#496d758f',2)
      }
      arc(0,0,610,accent,3,1.476,1.54)
    })
    spokes(8,()=>{
      path('M-74 732 L-112 659 L-74 415 L0 269 L74 415 L112 659 L74 732 L63 657 L0 539 L-63 657Z','#476373',metal,5)
      path('M-63 681 L-83 646 L-57 443 L0 338 L57 443 L83 646 L63 681 L54 635 L0 549 L-54 635Z',under,metal,4)
      path('M-62 592 L-45 449 L0 365 L45 449 L62 592 L0 507Z','#628998','#7aa4ac',2)
      lozenge(0,468,36,65,'#284964',gold,4)
      lozenge(0,468,20,40,accent)
      lozenge(0,632,41,57,'#536f79',metal,4)
      lozenge(0,632,23,34,accent,ivory,2)
      lozenge(0,635,11,18,'#ffffff81')
      poly([[-44,489],[-28,521],[0,545],[28,521],[44,489]],null,gold,3)
      arc(0,0,411,metal,4,1.322,1.388)
      arc(0,0,430,accent,4,1.32,1.376)
      arc(0,0,442,metal,2,1.32,1.386)
      arc(0,0,544,'#708b87',2,1.05,1.306)
      c.rotate(PI/8)
      lozenge(0,430,54,51,'#284250',metal,5)
      lozenge(0,430,30,31,under,accent,3)
      lozenge(0,430,14,17,accent)
      c.rotate(-PI/8)
    })
    disk(0,0,203,'#2e4658')
    arc(0,0,197,metal,9)
    arc(0,0,177,'#94b1b4',16)
    arc(0,0,161,accent,3)
    knot(166,accent)
    haze(0,0,320,accent+'55')
  })
  const sign=team?-1:1
  for (const a of [-1.41,-.95,-.62,-.16]) {
    const x1=x+cos(a)*sign*674,y1=y+sin(a)*sign*674
    finial(x1,y1,accent,1.87)
  }
  const f=fountains[team]
  at(f.x,f.y,0,()=>{
    disk(0,0,174,'#305265')
    arc(0,0,175,gold,6)
    arc(0,0,155,accent,19)
    arc(0,0,157,'#35576e',12)
    disk(0,0,134,under)
    knot(138,accent)
    haze(0,0,220,accent+'ae')
  })
}
function plinth({x,y,team}) {
  const accent=teams[team]
  at(x,y,0,()=>{
    disk(0,0,118,'#45606a')
    arc(0,0,115,'#244455',9)
    arc(0,0,115,gold,4)
    arc(0,0,97,'#798f92',21)
    spokes(8,()=>{
      arc(0,0,99,accent,4,0,.53)
      lozenge(0,110,18,22,'#294652',gold,3)
      lozenge(0,110,8,12,accent)
    })
  })
}

const runes = {
  blue:  ['#5bccf2','M-18 0L0 -38L18 0L0 22Z M-35 0L0 36L35 0'],
  red:   ['#ff8053','M-35 -31L0 18L35 -31L24 17L0 40L-24 17Z M0 -31L0 -2'],
  small: ['#d3bc80','M-26 15L0 -22L26 15 M0 -11L0 26'],
  boss1: ['#bf96ff','M-32 -34L0 19L32 -34 M0 41L-30 0 M0 41L30 0 M0 -40L0 -6'],
  boss2: ['#ffc260','M-33 -32L0 15L33 -32 M0 40L-35 0 M0 40L35 0 M0 -40L0 -4']
}
function lair({x,y,type}) {
  const [accent,rune] = runes[type]
  const boss = type.startsWith('boss')
  const r = boss?190:type==='small'?105:140
  at(x,y,0,()=>{
    haze(0,0,r*1.46,boss?'#1a203d':'#3d544d')
    disk(0,0,r,boss?'#1e4e66ba':'#87754750')
    arc(0,0,r,'#0e383c72',boss?26:16)
    arc(0,0,r*.81,accent+'87',2.8)
    const count = boss?20:14
    spokes(count,i=>{
      const a=TAU/count
      if (i%5!==3) {
        arc(0,0,r,boss?'#597880':'#7e825f',boss?20:12,.009,a-.009)
        arc(0,0,r+6,accent+'a6',3,.009,a-.009)
      } else {
        lozenge(r,0,18,17,'#375561',gold,2)
        lozenge(r,0,8,9,accent)
      }
    })
    haze(0,0,r,accent+'66')
    if(boss) {
      c.scale(2.5,2.5)
      arc(0,0,53,accent+'9a',1.8)
      arc(0,0,45,accent+'9a',1.2)
    }
    path(rune,null,accent+'c2',5)
  })
}

// Different degrees of value contrast distinguish solid cliffs, low brush
// that grants concealment and the decorative short grass at a glance.
const leaf = [
  ['#143b40','#115144','#20725a','#338d59','#61ab65','#b5ce76'],
  ['#0d3742','#114f4f','#136a65','#248874','#38a57e','#8ac783'],
  ['#193e43','#225c47','#347a48','#589648','#89af55','#c2cf63'],
  ['#492f4e','#703859','#9b4969','#c56379','#e9878d','#ffcfb4'],
]
function crown(colors) {
  const [ink,low,shade,mid,lit,sun]=colors
  haze(7,11,81,'#002636b8')
  disk(0,4,50,ink)
  // Raised sprays of leaves are layered back to front, with a warm upper rim.
  const clumps=[]
  repeat(12,i=>{
    const a=TAU*i/12,r=range(32,47)
    clumps.push([r*cos(a),r*sin(a),range(19,28),false])
  })
  clumps.push([15,17,33,true],[-18,14,29,true],[8,-17,30,true],[-18,-11,32,true],[0,-8,29,true])
  for(const [x,y,r,high] of clumps) {
    disk(x,y+2,r,ink)
    disk(x-1,y,r-1,low)
    disk(x-4,y-4,r-4,shade)
    disk(x-5,y-7,r-8,high?mid:shade)
    repeat(25,()=>{
      const a=rnd()*TAU,l=sqrt(rnd())*r, u=x+l*cos(a),v=y+l*sin(a)*.93
      const e=range(5,12)
      const bright=(u-x+v-y)*-.55+(high?5:0)+range(-9,9)
      const col=bright>21?sun:bright>12?lit:bright>2?mid:bright>-5?shade:low
      poly([[u-e,v],[u-e*.43,v-e*.5],[u+e*.7,v-e*.34],[u+e,v+e*.03],[u+e*.1,v+e*.42]],col)
      if (bright>2) poly([[u-e*.47,v],[u-e*.31,v-e*.3],[u+e*.32,v-e*.32]],sun+'98')
    })
  }
  haze(-18,-33,58,sun+'38')
}
function spire(x,y,sz,color) {
  at(x,y,0,()=>{
    c.scale(sz,sz)
    haze(0,0,31,'#002d44bd')
    path('M-14 -17 L-4 -46 L16 -24 L9 0 L-2 8 L-11 0Z','#284368','#174456',2)
    path('M-14 -17 L-4 -46 L16 -24 L0 -13Z',color)
    path('M-14 -17 L-4 -46 L0 -13 L-2 6Z','#deffecad')
    path('M0 -13 L16 -24 L9 0 L-2 8Z',color+'a6')
    haze(-3,-28,26,color+'6e')
    path('M-10 -20L-5 -37',null,'#ffffffbe',2)
  })
}
function cliffs() {
  const tree=leaf.map(colors=>brush(3,166,()=>crown(colors)))
  const mound=brush(6,272,()=>{
    haze(15,20,115,'#0b323ac8')
    const m=pick([rock,rock,granite])
    stone(0,0,88,m)
    for(let i=0;i<12;i++) {
      const a=i*TAU/12, u=72*cos(a), v=73*sin(a)
      stone(u,v,range(23,41),pick([m,m,rock]))
      if (rnd()<.4) stone(u+12,v+12,range(6,19),pebble)
    }
    stone(-3,6,67,m)
    stone(12,-23,49,m)
    repeat(9,()=>{
      const x=range(-66,66), y=range(-65,65)
      const s=range(2,7)
      disk(x,y,s,'#447355')
      disk(x-1,y-2,s*.91,'#699454')
    })
  })
  const order=obstacles.slice().sort((a,b)=>a.y-b.y)
  for(const {x,y,r} of order) {
    haze(x+24,y+32,r*1.64,'#0b293fdd')
    haze(x,y,r*1.22,'#13393d')
  }
  for(const {x,y,r} of order) {
    mound(x,y,r*.0104)
    const special=camps.find(a=>a.type!=='small'&&Math.hypot(x-a.x,y-a.y)<365)
    const autumn=sin((x+y)*.0027)>0.82
    if(special && rnd()<.82) {
      const accent=runes[special.type][0]
      spire(x-23,y-4,1,accent)
      spire(x+17,y+12,1.5,accent)
      spire(x-6,y+13,.75,accent)
      haze(x,y-20,91,accent+'6d')
      tree[0](x-39,y-26,.57)
    } else {
      const tone=autumn && rnd()<.8?3:pick([0,1,1,0,2])
      tree[tone](x-r*.24,y-r*.42,r*.012)
      if(rnd()<.76) tree[pick([tone,1])](x+r*.37,y-r*.24,r*.0085)
    }
    for(let i=0;i<4;i++){
      const a=rnd()*TAU, u=x+cos(a)*r*.91, v=y+sin(a)*r*.82
      if(v>y-r*.4) tree[pick([0,1,2])](u,v,range(.28,.59))
      if(i===1 && v>y-r*.5) flowers(u,v,pick([['#f47a66','#ffd37a'],['#c1aff8','#e5dfb5']]))
    }
  }
}
function thickets() {
  const reeds=brush(5,96,()=>{
    repeat(3,i=>{
      const col=['#175447','#2f7c50','#488f49'][i]
      repeat(22,()=>{
        const u=range(-17,17), v=range(4,13)+i*2
        const h=range(19,47)-i*4
        const lean=u*.5+range(-9,8)
        poly([[u-5,v],[u-4+lean*.32,v-h*.53],[u+lean,v-h],[u+6,v]],col)
        poly([[u+lean,v-h],[u+5,v],[u,v-3]],['#409b63','#83bd5d','#aec955'][i])
      })
    })
    haze(0,11,29,'#1f592e9d')
  })
  const brushwood=brush(6,270,()=>{
    disk(0,0,97,'#226447')
    for(let v=-82;v<=84;v+=20) {
      const span=sqrt(10000-v*v)-10
      for(let u=-span;u<=span;u+=range(22,33)) {
        const x=u+range(-5,5),y=v+range(-6,6)
        reeds(x,y,range(.67,1.11),range(-.09,.44))
        if(rnd()<.27) lozenge(x,y-16,2.5,6,'#fff199')
      }
    }
  })
  for(const {x,y,r} of bushes) haze(x+7,y+10,r*1.43,'#153b3bda')
  for(const {x,y,r} of bushes.slice().sort((a,b)=>a.y-b.y)) {
    brushwood(x,y,.01*r)
  }
}

function verge() {
  // The simulation boundary is the lip of a floating island.
  repeat(4,k=>at(SIZE/2,SIZE/2,k*PI/2,()=>{
    c.translate(-SIZE/2,-SIZE/2)
    rect(0,0,SIZE,68,grad(0,0,0,68,'#15294295','#153d4100'))
    for (let x=0;x<SIZE;x+=46) {
      if(x<785 || x>SIZE-785) {
        rect(x,0,45,38,'#274050')
        rect(x,3,45,3,gold)
        rect(x,9,45,22,'#658085')
        rect(x,30,45,4,'#a8baa1')
        if(x%138===0) lozenge(x,21,14,19,'#284558',gold,3)
      } else {
        stone(x,9,range(17,36),rock)
        stone(x+24,12,15,rock)
        if(rnd()<.29) flowers(x,26,['#ffdd66','#ffb451'])
      }
    }
  }))
}

function atmosphere() {
  // Aerial lighting, dappled patches and fine grain tie the layers together.
  repeat(88,()=>{
    const color=pick(['#e7d77920','#22225525','#14495e25','#fbe6821d'])
    haze(rnd()*SIZE,rnd()*SIZE,range(52,286),color)
  })
  const grain=canvas(384)
  const n=grain.getContext('2d')
  const img=n.createImageData(grain.width,grain.height)
  for(let i=0;i<img.data.length;i+=4) {
    const v=rnd()<.5?35:240
    img.data[i]=img.data[i+1]=img.data[i+2]=v
    img.data[i+3]=rnd()*15
  }
  n.putImageData(img,0,0)
  c.resetTransform()
  rect(0,0,SIZE*res,SIZE*res,c.createPattern(grain,'repeat'))
}
function cloudSea() {
  const img=canvas(1024)
  c=img.getContext('2d',{willReadFrequently:true})
  rect(0,0,1024,1024,'#244d71')
  const cloud=brush(5,444,()=>{
    haze(0,0,193,'#7294aa63')
    repeat(22,()=>{
      const x=range(-124,124), y=range(-45,45), r=range(24,83)
      haze(x,y,r,'#9bc3c737')
    })
  })
  repeat(33,()=>{
    const x=rnd()*1024,y=rnd()*1024,s=range(.53,1.8)
    // Seed rewind ensures both halves of a wrapped cloud share its silhouette.
    const copy=seed
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      seed=copy
      cloud(x+i*1024,y+j*1024,s)
    }
  })
  return img
}

export function prepareTerrain() {
  if(terrain) return
  seed=57248
  sky=cloudSea()
  terrain=canvas(SIZE*res)
  c=terrain.getContext('2d',{alpha:false,willReadFrequently:true})
  c.scale(res,res)
  c.lineCap=c.lineJoin='round'
  turf()
  water()
  lanes.forEach(road)
  bridge(555,555,false)
  bridge(2400,2400,true)
  bridge(4245,4245,false)
  camps.forEach(lair)
  bases.forEach(plaza)
  towers.forEach(plinth)
  thickets()
  cliffs()
  verge()
  atmosphere()
  c=null
}

// Viewport is the visible world rectangle, with (x, y) at its upper left.
// The caller owns camera and pixel-density transforms.
export function drawTerrain(ctx,x,y,w,h,time=0) {
  prepareTerrain()
  c=ctx
  c.save()
  if (x<0 || y<0 || x+w>SIZE || y+h>SIZE) {
    rect(x-2,y-2,w+4,h+4,c.createPattern(sky,'repeat'))
    rect(17,26,SIZE,SIZE,'#10294097')
    rect(3,14,SIZE,SIZE,'#233643')
  }
  const u=Math.max(0,x-1), v=Math.max(0,y-1)
  const sw=Math.min(SIZE,x+w+1)-u, sh=Math.min(SIZE,y+h+1)-v
  if(sw>0 && sh>0) {
    c.drawImage(terrain,u*res,v*res,sw*res,sh*res,u,v,sw,sh)
  }
  for(let i=0;i<2;i++) {
    const f=fountains[i]
    if(f.x<x-200 || f.x>x+w+200 || f.y<y-200 || f.y>y+h+200) continue
    for(let j=0;j<3;j++){
      const t=time*.78+TAU*j/3
      arc(f.x,f.y,145+sin(time*3)*5,teams[i]+'a6',4,t,t+PI*.45)
    }
  }
  for(let i=0;i<350;i++) {
    const u=((i*157+.58*SIZE+time*21)%SIZE)
    const v=u+sin(i*2.4)*213
    if(u<x || u>x+w || v<y || v>y+h) continue
    if([555,2400,4245].some(center=>Math.abs(u+v-2*center)<378)) continue
    if(Math.abs(u-1445)<210 || Math.abs(u-3355)<210) continue
    if(bushes.some(b=>(u-b.x)**2+(v-b.y)**2<b.r*b.r)) continue
    const r=sin(time*2.1+i)*2+1.4
    if(r>0) lozenge(u,v,r*1.9,r*.53,'#d0fffcaa')
  }
  bushes.forEach(({x:u,y:v},i)=>{
    if(u<x-130 || u>x+w+130 || v<y-130 || v>y+h+130) return
    for(let j=0;j<7;j++) {
      const phase=i+7*j+time
      const r=sin(phase*1.52)*2.3
      if(r>0) {
        const a=u+sin(phase+j)*72,b=v+cos(phase*.6)*62
        haze(a,b,r*5,'#fcffa890')
        disk(a,b,r,'#eaffb3')
      }
    }
  })
  c.restore()
  c=null
}
