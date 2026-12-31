import { SIZE, lanes, bases, camps, obstacles, bushes } from './world.js'
import { drawHeroPreview } from './render.js'

// All map graphics use a 400px grid, independent of the CSS display scale.
const edge = 400, scale = edge/SIZE
const ink = '#071527', gold = '#ffe278', team = ['#52d8ff','#ff6566']
const turn = 2*Math.PI
const faces = new Map()
let background

function sheet(n) {
  const image = document.createElement('canvas')
  image.width=image.height=n
  return image
}

function paint(c,p,fill,stroke,w=1) {
  if (fill) { c.fillStyle=fill; c.fill(p) }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(p) }
}

function disk(c,x,y,r,...colors) {
  const p=new Path2D()
  p.arc(x,y,r,0,turn)
  paint(c,p,...colors)
}

function stamp(c,x,y,d,...colors) {
  c.save()
  c.translate(x,y)
  paint(c,new Path2D(d),...colors)
  c.restore()
}

function land() {
  const image=sheet(edge)
  const c=image.getContext('2d')
  c.lineCap=c.lineJoin='round'
  c.fillStyle='#18323c'
  c.fillRect(0,0,edge,edge)
  // Keep the static map schematic so even a lone minion can be seen on a phone.
  for (const {x,y,r} of bushes) disk(c,x*scale,y*scale,r*scale,'#26554a')
  const river=new Path2D('M0 0L400 400')
  paint(c,river,null,'#227492',39)
  paint(c,river,null,'#18526b',33)
  for (const {x,y,r} of obstacles) disk(c,x*scale,y*scale,r*scale+1.6,'#35545d')
  for (const {x,y,r} of obstacles) disk(c,x*scale,y*scale,r*scale,'#0a202e')
  for(const lane of lanes) {
    const p=new Path2D()
    for(const a of lane) p.lineTo(a.x*scale,a.y*scale)
    paint(c,p,null,'#091b30',23)
    paint(c,p,null,'#5a7881',21)
    paint(c,p,null,'#405967',18)
  }
  for(const {x,y,type} of camps) {
    if(type.startsWith('boss')) disk(c,x*scale,y*scale,20,ink,'#586978',2)
  }
  bases.forEach(({x,y},t)=>{
    disk(c,x*scale,y*scale,56,t?'#603440':'#1b4967',team[t]+'86',2)
    disk(c,x*scale,y*scale,44,null,team[t]+'59',2)
  })
  return image
}

function tower(c,u) {
  const x=u.x*scale, y=u.y*scale, color=team[u.team]
  if (u.dead) {
    disk(c,x,y,6,'#0e2130','#6c818a',2)
    return
  }
  if (u.kind==='base') {
    stamp(c,x,y,'M0 -17L15 0L0 17L-15 0Z',color,ink,4)
    stamp(c,x,y,'M0 -10L7 0L0 10L-7 0Z',ink,'white',2)
    return
  }
  stamp(c,x,y,'M-9 -9H-4V-5H-2V-9H2V-5H4V-9H9V-2L6 1V6L8 9H-8L-6 6V1L-9 -2Z',color,ink,2.6)
  if (u.hp/u.maxHp < .4) {
    disk(c,x,y-1,3,ink)
    disk(c,x,y,14,null,color+'9a',2)
  }
}

function monster(c,u) {
  const x=u.home.x*scale, y=u.home.y*scale
  if (!u.boss) {
    const small = u.type==='small'
    const r=small?4:7
    disk(c,x,y,r,u.dead?'#233744':small?'#ddb685':u.color,ink,2)
    if (!u.dead && !small) disk(c,x,y,2,'#fff5cb')
    return
  }
  const color=u.type==='boss1'?'#ddaaff':'#ffbb51'
  disk(c,x,y,17,'#141730',color,2)
  if (u.dead) {
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 20px sans-serif'
    c.fillStyle=color
    c.fillText(Math.ceil(u.respawn),x,y+1,29)
  } else {
    stamp(c,x,y,'M-13 -10L-5 -6L0 -11L5 -6L13 -10L9 1L4 9L0 12L-4 9L-9 1Z',color)
    stamp(c,x,y,'M-8 -3L-2 0L-1 4L-6 2ZM8 -3L2 0L1 4L6 2Z',ink)
  }
}

function hero(c,u,player,x,y) {
  if (!faces.has(u.heroId)) {
    const icon=sheet(64)
    const pen=icon.getContext('2d')
    pen.scale(.58,.58)
    pen.translate(-65,-35)
    drawHeroPreview(pen,u.heroId,0)
    faces.set(u.heroId,icon)
  }
  const color=player?gold:team[u.team]
  const r=player?15:12
  const clamp=v=>Math.min(edge-r-2,Math.max(r+2,v))
  x=clamp(x)
  y=clamp(y)
  disk(c,x,y,r+4,ink)
  if(player) {
    c.save()
    c.translate(x,y)
    c.rotate(u.angle)
    stamp(c,0,0,'M15 -9L29 0L15 9Z',color,ink,2)
    c.restore()
  }
  c.save()
  c.beginPath()
  c.arc(x,y,r,0,turn)
  c.clip()
  c.drawImage(faces.get(u.heroId),x-r,y-r,r*2,r*2)
  c.restore()
  disk(c,x,y,r,null,color,4)
}

function command(c,ping,time) {
  const x=ping.x*scale, y=ping.y*scale
  const retreat=ping.type==='withdraw'
  const color=retreat?'#ff9061':'#94ffac'
  const beat=(time*1.4)%1
  c.globalAlpha=1-beat
  disk(c,x,y,15+beat*27,null,color,4)
  c.globalAlpha=1
  disk(c,x,y,10,ink,color,2)
  if(retreat) stamp(c,x,y,'M-5 -4L5 4M-5 4L5 -4',null,color,3.5)
  else stamp(c,x,y,'M-4 5V-6L6 -3L-4 0',color,color,2)
}

export function drawMap(canvas,game,cam) {
  const c=canvas.getContext('2d')
  c.save()
  c.setTransform(canvas.width/edge,0,0,canvas.height/edge,0,0)
  c.lineJoin=c.lineCap='round'
  background ??= land()
  c.drawImage(background,0,0)
  for(const u of game.units) {
    if(u.kind==='minion' && !u.dead && game.visible(u)) {
      disk(c,u.x*scale,u.y*scale,u.type==='super'?5:3.5,team[u.team],ink,1)
    }
  }
  const player=game.player
  if(!player.dead && player.goal) {
    const {x,y}=player.goal
    c.setLineDash([3,7])
    c.beginPath()
    c.moveTo(player.x*scale,player.y*scale)
    c.lineTo(x*scale,y*scale)
    c.strokeStyle=gold
    c.lineWidth=2
    c.stroke()
    c.setLineDash([])
    disk(c,x*scale,y*scale,7,null,gold,3)
  }
  for(const u of game.towers) tower(c,u)
  for(const u of game.bases) tower(c,u)
  for(const u of game.monsters) if(game.visible(u)) monster(c,u)
  if(cam) {
    const x=cam.x*scale, y=cam.y*scale, w=cam.w*scale, h=cam.h*scale
    const rect=new Path2D()
    rect.rect(x,y,w,h)
    paint(c,rect,'#e6fdff0e','#0813269c',5)
    paint(c,rect,null,'#e8ffffd4',2.5)
  }
  // Nudge overlapping portraits just enough to reveal opposing rings in
  // melee. Keep the player's location exact for movement and ping targeting.
  const markers=game.heroes.filter(u=>!u.dead && game.visible(u)).map(u=>({
    u, x:u.x*scale, y:u.y*scale
  }))
  for(const a of markers) {
    if(a.u===player) continue
    for(const b of markers) {
      if(a===b) continue
      const d=Math.hypot(a.x-b.x,a.y-b.y)
      const gap=a.u.team===b.u.team?13:21
      if(d>=gap) continue
      const angle=d?Math.atan2(a.y-b.y,a.x-b.x):a.u.angle
      const offset=Math.min(8,(gap-d)*.7)
      a.x+=Math.cos(angle)*offset
      a.y+=Math.sin(angle)*offset
    }
    hero(c,a.u,false,a.x,a.y)
  }
  if(!player.dead) hero(c,player,true,player.x*scale,player.y*scale)
  if(game.ping && game.ping.until>game.time) command(c,game.ping,game.time)
  c.restore()
}
