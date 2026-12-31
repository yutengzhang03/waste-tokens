import { SIZE, bases, fountains, lanes, towers, camps, bushes, obstacles } from './world.js'
import { heroes, items } from './heroes.js'

const BLUE = '#68dcff', RED = '#ff767b', GOLD = '#ffda75', GREEN = '#64f0b8'
const teamColor = [BLUE, RED]
const roles = [['坦克','战士'], ['法师'], ['射手'], ['辅助'], ['刺客']]
const shop = [
  [0,3,1,6,5,8], [0,2,1,7,3,5], [0,4,1,5,8,2], [0,7,2,3,6,1], [0,1,5,4,3,8]
]
const slot = id => roles.findIndex(r => r.includes(heroes[id].role))
export function draft(heroId,rotation=0) {
  const ally = [heroId], enemy = []
  for (let i=0; i<5; i++) {
    const ids = heroes.map((_, j) => j).filter(j => slot(j) === i && j !== heroId)
    if (slot(heroId) !== i) ally.push(ids.splice((heroId+i+rotation)%ids.length, 1)[0])
    enemy.push(ids[(heroId+i+1+rotation)%ids.length])
  }
  return [ally, enemy]
}

const sq = n => n*n
const d2 = (a,b) => sq(a.x-b.x)+sq(a.y-b.y)
const dist = (a,b) => Math.sqrt(d2(a,b))
const near = (a,b,r) => d2(a,b)<=r*r
const clamp = (n,min,max) => Math.min(max,Math.max(min,n))
const structure = u => u.kind==='tower' || u.kind==='base'
const point = p => ({x:p.x, y:p.y})
const pct = u => u.hp/u.maxHp
const forward = (p, angle, r) => ({x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r})
const angleTo = (a,b) => Math.atan2(b.y-a.y,b.x-a.x)
function nearest(a, list, range=Infinity, filter=()=>true) {
  let best, score=range*range
  for (const b of list) {
    if (b.dead || b===a) continue
    const s=d2(a,b)
    if (s<=score && filter(b)) { best=b; score=s }
  }
  return best
}
function segmentD2(p,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
  return sq(p.x-a.x-t*dx)+sq(p.y-a.y-t*dy)
}

// A shared graph handles indirect movement, while analog control slides along walls.
// Expand bins by the largest mobile radius. Short segments and local collision
// resolution only need to inspect the ridges overlapping their bin.
const binSize=300, binsPerRow=SIZE/binSize
const binIndex=n=>clamp(Math.floor(n/binSize),0,binsPerRow-1)
const bins=Array.from({length:binsPerRow*binsPerRow},()=>[])
for (const o of obstacles) {
  const pad=o.r+55
  for (let x=binIndex(o.x-pad);x<=binIndex(o.x+pad);x++) {
    for (let y=binIndex(o.y-pad);y<=binIndex(o.y+pad);y++) bins[x+y*binsPerRow].push(o)
  }
}
const localObstacles=p=>bins[binIndex(p.x)+binIndex(p.y)*binsPerRow]
const clear = (a,b,r) => {
  const dx=b.x-a.x, dy=b.y-a.y
  if (Math.max(Math.abs(dx),Math.abs(dy))>binSize*4) {
    for (const o of obstacles) if (segmentD2(o,a,b)<sq(o.r+r)) return false
    return true
  }
  const left=binIndex(Math.min(a.x,b.x)), right=binIndex(Math.max(a.x,b.x))
  const top=binIndex(Math.min(a.y,b.y)), bottom=binIndex(Math.max(a.y,b.y))
  for (let x=left;x<=right;x++) for (let y=top;y<=bottom;y++) {
    for (const o of bins[x+y*binsPerRow]) if (segmentD2(o,a,b)<sq(o.r+r)) return false
  }
  return true
}
function unblock(p, r) {
  for (let n=0;n<5;n++) {
    let moved=false
    p.x=clamp(p.x,r,SIZE-r); p.y=clamp(p.y,r,SIZE-r)
    for (const o of localObstacles(p)) {
      if (!near(o,p,r+o.r)) continue
      const angle=angleTo(o,p)
      Object.assign(p,forward(o,angle,o.r+r+1))
      moved=true
    }
    if (!moved) return p
  }
  // A wall against the map edge can push a goal back outside the bounds.
  // Project that request to a reachable cell instead of clamping in a loop.
  return Object.assign(p,point(snapNode(p,r)))
}
function snapNode(p,r) {
  let best, cost=Infinity
  for (const b of graph) {
    if (!b || !b.links.length || d2(p,b)>=cost) continue
    if (r>28 && (b.x<r || b.y<r || b.x>SIZE-r || b.y>SIZE-r || !clear(b,b,r))) continue
    best=b; cost=d2(p,b)
  }
  return best
}
const graph=[]
const cell=60, count=SIZE/cell
for (let i=0;i<count*count;i++) {
  const p={x:(i%count+.5)*cell, y:(Math.floor(i/count)+.5)*cell, links:[]}
  if (!clear(p,p,28)) continue
  graph[i]=p
  for (const j of [i-1,i-count-1,i-count,i-count+1]) {
    const b=graph[j]
    if (!b || !near(p,b,86) || !clear(p,b,27)) continue
    p.links.push(b); b.links.push(p)
  }
}
function nodeAt(p) {
  const col=Math.floor(p.x/cell), row=Math.floor(p.y/cell)
  let best, cost=Infinity
  for (let i=col-2;i<=col+2;i++) for (let j=row-2;j<=row+2;j++) {
    const b=graph[i+j*count]
    if (b && b.links.length && d2(p,b)<cost && clear(p,b,25)) { cost=d2(p,b); best=b }
  }
  return best
}
let searchId=0
function findPath(start, dest) {
  const a=nodeAt(start), b=nodeAt(dest)
  if (!a || !b) return [dest]
  const open=[a], sid=++searchId
  a.score=a.cost=0; a.seen=sid; a.prev=null
  while (open.length) {
    let best=0
    for (let i=1;i<open.length;i++) if (open[i].score<open[best].score) best=i
    const p=open[best]
    if (p===b) {
      const path=[point(dest)]
      for (let v=b;v;v=v.prev) path.unshift(v)
      return path
    }
    open[best]=open[open.length-1]; open.pop()
    p.closed=sid
    for (const n of p.links) {
      if (n.closed===sid) continue
      const cost=p.cost+dist(p,n)
      if (n.seen===sid && cost>=n.cost) continue
      if (n.seen!==sid) open.push(n)
      n.seen=sid; n.cost=cost; n.score=cost+dist(n,b); n.prev=p
    }
  }
  return [dest]
}
const routes=[lanes,lanes.map(lane=>lane.slice().reverse())]
function walkLane(u,lane,dt) {
  const route=routes[u.team][lane]
  if (lane!==u.route) { u.route=lane; u.step=0 }
  // Rejoin at the nearest segment after respawning or roaming.
  if (!u.step || !near(u,route[u.step-1],1000)) {
    let best=Infinity
    for (let i=1;i<route.length;i++) {
      const d=segmentD2(u,route[i-1],route[i])
      if (d<best) { best=d; u.step=i }
    }
  }
  while (u.step<route.length-1 && near(u,route[u.step],85)) u.step++
  walk(u,route[u.step],dt)
}
function step(u,angle,amount) {
  u.moving=true
  u.angle=angle
  const p=forward(u,angle,amount)
  Object.assign(u,unblock(p,u.r))
}
function stride(u,dt) {
  const river=Math.abs(u.x-u.y)<300 && Math.abs(u.x-2400)>165 && u.x>750 && u.x<4050
  return dt*u.speed*(u.slow>0 ? 0.55 : 1)*(u.boost>0 ? 1.45 : 1)*(river && u.peace>3 ? 1.18 : 1)
}
function walk(u,dest,dt) {
  let next=dest
  if (!clear(u,dest,u.r-.1)) {
    if (!u.path?.length || !near(u.path.at(-1),dest,55) || !clear(u,u.path[0],u.r-.1)) {
      u.path=findPath(u,dest)
    }
    while (u.path.length>1 && (near(u,u.path[0],6)||clear(u,u.path[1],u.r-.1))) u.path.shift()
    next=u.path[0]
  } else u.path=null
  step(u,angleTo(u,next),Math.min(dist(u,next),stride(u,dt)))
}

const monsterData={
  small:['巡山兽',720,43,27,'#95d295'],
  blue:['灵泉兽',1510,65,35,'#60baff'],
  red:['赤焰兽',1510,65,35,'#ff8a45'],
  boss1:['天枢巨兽',5400,110,55,'#c686ff'],
  boss2:['地脉巨兽',5400,110,55,'#ffab63']
}
const waves={
  melee:['近卫兵',355,38,15,72], ranged:['弓兵',252,46,14,232],
  siege:['炮兵',528,62,20,255], super:['破阵先锋',970,80,23,100]
}
export const abilityKinds=[
  ['line','self','area'], ['dash','self','jump'], ['line','self','area'],
  ['line','jump','area'], ['self','self','jump'], ['area','jump','area'],
  ['line','dash','jump'], ['line','dash','self'], ['dash','self','self'],
  ['area','line','area'], ['line','dash','self'], ['line','self','area'],
  ['area','self','line'], ['dash','self','area'], ['line','self','self']
]
const timers=['attack','swing','slow','stun','boost','flurry','ward','exposed','guard','focus','combo','rage']

export class Game {
  constructor(heroId=0, teams=draft(heroId)) {
    this.time=0; this.winner=null; this.score=[0,0]; this.nextWave=1; this.wave=0
    this.heroes=[]; this.units=[]; this.fx=[]; this.events=[]; this.zones=[]
    this.nextId=0; this.ping=null; this.pingCd=0
    this.bases=bases.map((p,t)=>this.spawn('base',t,'能源核心',p,67,4900,225,400,0,{invuln:true}))
    this.towers=towers.map(p=>this.spawn('tower',p.team,'防御塔',p,42,2040+220*p.tier,176,375,0,
      {lane:p.lane,tier:p.tier,invuln:p.tier>1}))
    this.monsters=camps.map(p=>{
      const [name,hp,damage,r,color]=monsterData[p.type], boss=p.type.startsWith('boss')
      return this.spawn('monster',2,name,p,r,hp,damage,boss?155:106,118,
        {type:p.type,boss,color,home:point(p),dead:boss,respawn:boss?65:0})
    })
    for (let t=0;t<2;t++) teams[t].forEach((heroId,index)=>{
      const h=heroes[heroId], role=slot(heroId), lane=[0,1,2,2,1][role]
      const u=this.spawn('hero',t,h.name,forward(fountains[t],index*1.257,90),26,h.hp,h.damage,h.range,h.speed,{
        heroId,role,lane,color:h.color,level:1,xp:0,nextXp:155,kills:0,deaths:0,assists:0,
        gold:350,earned:350,items:[],cd:[0,0,0,0,0],cdMax:[...h.skills.map(s=>s.cd),50,60],
        recall:0,buffs:{red:0,blue:0,boss1:0,boss2:0},goal:null,target:null,hitBy:new Map(),
        armor:0,haste:0,siege:0,drain:0,regen:0,cdr:0,hits:0,stacks:0,think:0,back:false,
      })
      this.heroes.push(u)
    })
    this.player=this.heroes[0]
    this.sight()
    this.events.push({text:'兵线出发，摧毁敌方核心！',color:GOLD})
  }

  spawn(kind,team,name,p,r,hp,damage,range,speed,extra) {
    const u={kind,team,name,x:p.x,y:p.y,r,hp,maxHp:hp,damage,range,speed,id:++this.nextId,
      dead:false,respawn:0,angle:team===0?-Math.PI/4:3*Math.PI/4,color:teamColor[team],
      moving:false,hidden:false,invuln:false,shield:0,peace:10,aim:null,visibleTo:[true,true]}
    for (const key of timers) u[key]=0
    Object.assign(u,extra)
    this.units.push(u)
    return u
  }

  spawnWave() {
    this.wave++
    for (let t=0;t<2;t++) for (let lane=0;lane<3;lane++) {
      const strong=this.heroes.some(h=>h.team===t && h.buffs.boss2>0)
      const broken=this.towers.some(u=>u.dead && u.team!==t && u.lane===lane && u.tier===3)
      const types=['melee','melee','ranged','ranged']
      if (this.wave%3===0 || this.time>180) types.push('siege')
      if (strong || broken || this.time>=480) types.unshift('super')
      const power=1+this.time/490+Math.max(0,this.time-280)/145
      // The leading side gets extra siege pressure during sudden death.
      const assault=this.time>=480 && this.leader()===t
      if (assault) types.push('siege','super')
      const start=bases[t], angle=angleTo(start,routes[t][lane][1])
      types.forEach((type,i)=>{
        const [name,hp,damage,r,range]=waves[type]
        const p=forward(forward(start,angle,-Math.floor(i/2)*50),angle+Math.PI/2,i%2?30:-30)
        this.spawn('minion',t,name,p,r,hp*power*(assault?1.3:1),damage*(1+(power-1)*.45)*(assault?1.25:1),range,142,{lane,type})
      })
    }
  }

  leader() {
    const strength=t=>this.bases[t].hp+this.towers.reduce((s,u)=>s+(u.team===t?u.hp:0),0)+this.score[t]*90
    const margin=strength(0)-strength(1)
    return margin===0?null:margin>0?0:1
  }
  visible(u,team=0) {
    return u.team===team || u.visibleTo[team]
  }
  sight() {
    const scouts=this.units.filter(u=>!u.dead && u.team<2)
    for (const u of scouts) {
      if (structure(u)) continue
      u.hidden=u.kind==='hero' && u.exposed<=0 && bushes.some(b=>near(u,b,b.r))
      u.visibleTo[1-u.team]=scouts.some(b=>b.team!==u.team &&
        near(u,b,u.hidden?(structure(b)?b.range:140):(b.kind==='hero'?650:structure(b)?515:460)))
    }
  }
  effect(type,source,p,r,color,duration=.38,end=p,text='') {
    if (source.team!==0 && !this.visible(source) && !near(this.player,p,520)) return
    this.fx.push({type,source,x:p.x,y:p.y,tx:end.x,ty:end.y,r,color,t:0,duration,text})
  }
  note(u,text,color) {
    this.effect('text',u,{x:u.x,y:u.y-u.r-24},0,color,.86,undefined,text)
  }
  move(x,y) {
    const u=this.player
    if (u.dead || !Number.isFinite(x+y)) return
    u.goal=unblock({x,y},u.r)
    if (!nodeAt(u.goal)) u.goal=point(snapNode(u.goal,u.r))
    u.target=null; u.recall=0; u.path=null
  }
  target(unit) {
    const u=this.player
    if (!u.dead && unit && unit.team!==u.team && !unit.dead && this.visible(unit)) {
      if (unit.invuln) { this.note(u,'需先摧毁前方防御塔',GOLD); return }
      u.target=unit; u.recall=0; u.goal=null
    }
  }
  // Orders share a five-second cooldown. Ping coordinates use world units and
  // ping.until is an absolute match timestamp for the minimap and HUD.
  rally(x=this.player.x,y=this.player.y) {
    return this.order('rally',x,y)
  }
  withdraw() {
    return this.order('withdraw',this.player.x,this.player.y)
  }
  order(type,x,y) {
    if (this.winner!==null || this.pingCd>0 || !Number.isFinite(x+y)) return false
    const withdraw=type==='withdraw'
    this.ping={type,...unblock({x,y},26),until:this.time+(withdraw?5:12)}
    this.pingCd=5
    let count=0
    for (const h of this.heroes) {
      if (h.team!==0 || h===this.player || h.dead || !near(h,this.ping,2200)) continue
      h.order=this.ping; h.think=0; count++
    }
    const color=withdraw?RED:BLUE
    this.effect('ring',this.player,this.ping,210,color,1.2)
    this.events.push({text:(withdraw?'撤退':'集合')+' · '+count+' 名队友响应',color})
    return true
  }
  recall() {
    const u=this.player
    if (u.dead || u.stun>0) return false
    u.goal=u.target=null; u.recall=u.recall?0:5
    if (u.recall) this.effect('ring',u,u,85,BLUE)
    return true
  }
  buy(id,u=this.player) {
    const item=items[id]
    if (!item || u.items.length>=6 || u.items.includes(id) || u.gold<item.price) return false
    u.items.push(id); u.gold-=item.price
    for (const stat of ['damage','speed','haste','armor','cdr','drain','regen','siege']) u[stat]+=item[stat]||0
    if (item.hp) {
      u.maxHp+=item.hp
      if (!u.dead) u.hp+=item.hp
    }
    if (u===this.player) this.note(u,item.name,GOLD)
    return true
  }

  reward(u,gold,xp) {
    u.gold+=gold; u.earned+=gold
    if (u.level>=15) return
    u.xp+=xp
    while (u.xp>=u.nextXp && u.level<15) {
      u.xp-=u.nextXp; u.level++
      u.nextXp+=31; u.damage+=7; u.maxHp+=108
      if (!u.dead) u.hp+=108
      this.effect('ring',u,u,83,GOLD)
      if (u===this.player) this.note(u,u.level===4?'大招解锁！':'等级提升',GOLD)
    }
    if (u.level===15) u.xp=u.nextXp
  }
  heal(u,n,show=false) {
    if (u.dead || u.hp>=u.maxHp) return
    n=Math.min(n,u.maxHp-u.hp)
    u.hp+=n
    if (show) {
      this.effect('heal',u,u,u.r*1.7,GREEN,.65)
      if (u===this.player) this.note(u,'+'+Math.ceil(n),GREEN)
    }
  }
  shield(u,n,duration=4) {
    u.shield=Math.max(n,u.shield); u.ward=Math.max(duration,u.ward)
    this.effect('ring',u,u,u.r*2.5,BLUE)
  }

  die(u,a) {
    u.dead=true; u.hp=0; u.shield=0; u.moving=false
    this.effect('blast',u,u,u.r*2.2,u.color,.6)
    if (u.kind==='base') { this.winner=a.team; return }
    if (u.kind==='tower') {
      const next=this.towers.find(b=>b.team===u.team && b.lane===u.lane && b.tier===u.tier+1)
      if (next) next.invuln=false
      else this.bases[u.team].invuln=false
      this.events.push({text:(u.team===0?'我方':'敌方')+['上路','中路','下路'][u.lane]+['','外塔','二塔','高地塔'][u.tier]+'被摧毁',color:a.color})
      this.heroes.filter(h=>h.team===a.team).forEach(h=>this.reward(h,85,60))
    } else if (u.kind==='hero') {
      u.respawn=6+u.level*.78; u.deaths++; u.goal=u.target=null; u.recall=0
      u.buffs.red=u.buffs.blue=0
      let killer=a.kind==='hero'?a:null
      if (!killer) {
        let last=this.time-6
        for (const [h,t] of u.hitBy) if (t>last) { killer=h; last=t }
      }
      this.score[1-u.team]++
      this.events.push({text:(killer||a).name+'  击败了  '+u.name,color:teamColor[1-u.team]})
      for (const h of this.heroes) {
        if (h.team===u.team || (h!==killer && !(u.hitBy.get(h)>this.time-8))) continue
        if (h===killer) h.kills++
        else h.assists++
        this.reward(h,h===killer?206:80,h===killer?170:95)
        if (h.heroId===6 && killer===h) h.cd[2]=0
        if (h.heroId===7) { this.heal(h,.2*h.maxHp,true); h.boost=2 }
      }
      u.hitBy.clear()
    } else if (u.kind==='minion') {
      for (const h of this.heroes) if (h.team!==u.team && !h.dead && (h===a || near(h,u,505))) {
        const gold=h===a?36:21
        this.reward(h,gold,47)
        if (h===this.player && h===a) this.note(u,'+'+gold,GOLD)
      }
    } else {
      u.respawn=u.boss?105:u.type==='small'?32:53
      if (u.boss) {
        for (const h of this.heroes) if (h.team===a.team) {
          h.buffs[u.type]=75
          if (u.type==='boss2') this.shield(h,500,35)
          this.reward(h,160,150)
        }
        this.events.push({text:(a.team===0?'我方':'敌方')+'击败了'+u.name,color:GOLD})
      } else if (a.kind==='hero') {
        if (u.type!=='small') {
          a.buffs[u.type]=68
          this.note(a,u.type==='red'?'赤焰之力':'灵泉之力',u.color)
        }
        this.reward(a,78,105)
        this.heal(a,.12*a.maxHp,true)
      }
    }
  }
  hurt(a,u,n) {
    if (u.dead || u.invuln || this.winner!==null) return 0
    if (a.kind==='hero') {
      if (a.buffs.boss1>0) n*=1.2
      if (a.heroId===6 && pct(u)<.5 && !structure(u)) n*=1.18
      if (u.kind==='monster') n*=u.boss?1.18:1.65
    }
    if (structure(u)) {
      if (!this.escorted(u)) n*=.15
      if (this.time>=480) n*=2
      if (a.kind==='hero') n*=.8*(1+a.siege)
    } else if (u.kind==='hero') {
      u.recall=0
      if (u.heroId===8 && pct(u)<.4) n*=.8
      n*=1-u.armor
      if (a.kind==='hero') {
        u.hitBy.set(a,this.time)
        for (const b of this.towers) if (!b.dead && b.team===u.team && near(b,a,b.range)) {
          b.aim=a; b.focus=2.25
        }
      }
    } else if (u.kind==='monster' && a.kind==='hero' && (!u.aim || u.aim.dead)) u.aim=a
    u.peace=a.peace=0
    const absorbed=Math.min(u.shield,n)
    u.shield-=absorbed
    n=Math.min(u.hp,Math.round(n-absorbed))
    u.hp-=n
    if (n>0 && (a===this.player || u===this.player)) this.note(u,String(Math.round(n)),u===this.player?RED:'#fff0c0')
    if (u.hp<=0) this.die(u,a)
    return n
  }
  escorted(t) {
    return this.units.some(b=>b.kind==='minion' && b.team!==t.team && !b.dead && near(t,b,t.range+70))
  }

  pick(a,r,canHitTower=true,monsters=false) {
    let target, best=Infinity
    for (const b of this.units) {
      if (b.team===a.team || b.dead || b.invuln || !near(a,b,r) || !this.visible(b,a.team)) continue
      if (!canHitTower && structure(b)) continue
      if (b.team===2 && !monsters && b.aim!==a) continue
      const rank=b.kind==='hero'?0:b.kind==='monster' && b.aim===a?1:b.kind==='minion'?2:structure(b)?3:4
      const s=rank*3+pct(b)+d2(a,b)/(r*r)
      if (s<best) { best=s; target=b }
    }
    return target
  }
  attack(a,u) {
    if (a.swing>0 || u.dead || u.invuln) return
    a.angle=angleTo(a,u); a.exposed=2; a.attack=.32
    a.swing=structure(a) ? 0.9 : 1
    let n=a.damage
    const i=a.heroId
    if (a.kind==='hero') {
      a.hits++
      if (i===5) { a.stacks=a.combo>0?Math.min(4,a.stacks+1):1; a.combo=2.2 }
      a.swing=(a.range>230 ? 0.9 : 0.82)/(1+a.haste+a.stacks*.1+(a.flurry>0 ? 0.7 : 0))
      if (i===12 && (u.kind==='hero' || u.kind==='monster')) a.cd[0]=Math.max(0,a.cd[0]-.6)
      if (i===13 && a.hits%3===0) {
        a.boost=1.5
        if (!structure(u)) u.slow=Math.max(u.slow,1)
      }
      if (i===14 && a.hits%4===0) this.shield(a,n*1.5,2)
      if (i===3 && a.hits%3===0) n*=1.75
      if (i===9 && a.rage>0) { n*=2; a.rage=0 }
      if (a.buffs.red>0 && !structure(u)) { n*=1.15; u.slow=Math.max(u.slow,.8) }
      if (i===4 && a.guard<=0) { this.shield(a,a.maxHp*.1); a.guard=9 }
      if (i===2 && a.hits%3===0) {
        let lowest=a
        for (const b of this.heroes) if (b.team===a.team && !b.dead && near(a,b,350) && pct(b)<pct(lowest)) lowest=b
        this.heal(lowest,n*1.55,true)
      }
    } else if (structure(a)) {
      if (u.kind==='hero') {
        a.ramp=a.last===u?Math.min(a.ramp+.32,1.96):1
        n*=a.ramp
      }
      a.last=u
    } else if (a.kind==='minion') {
      if (u.kind==='hero') n*=.54
      else if (structure(u)) n*=a.type==='siege'?1.75:.72
    }
    this.effect(a.range>180?'shot':'beam',a,a,structure(a)?11:a.kind==='minion'?4:8,a.color,a.range>180 ? 0.21 : 0.14,u)
    const amount=this.hurt(a,u,n)
    if (a.kind==='hero' && !structure(u)) {
      this.heal(a,amount*(a.drain+(i===1 ? 0.18 : 0)))
      if (i===0 && a.hits%3===0) {
        this.effect('blast',a,u,112,a.color)
        for (const b of this.victims(a,u,112)) this.hurt(a,b,n*.75)
      }
    }
  }
  victims(a,p,r) {
    return this.units.filter(b=>!b.dead && b.team!==a.team && !structure(b) && near(b,p,r+b.r))
  }
  allies(a,r) {
    return this.heroes.filter(h=>h.team===a.team && !h.dead && near(h,a,r))
  }
  cast(slot,x,y,a=this.player) {
    if (a.dead || a.stun>0 || a.cd[slot]!==0 || (slot===2 && a.level<4)) return false
    const id=a.heroId, data=heroes[id].skills[slot], color=a.color
    const range=data?.range??(slot===4?285:245)
    const kind=data?abilityKinds[id][slot]:slot===4?'jump':'self'
    let target=Number.isFinite(x+y)?{x,y}:null
    if (!target && slot!==4) {
      target=a.target && !a.target.dead && this.visible(a.target,a.team)?a.target:this.pick(a,range+75,false,true)
    }
    if (!target || near(a,target,1)) target=forward(a,a.angle,range)
    if (kind!=='self') a.angle=angleTo(a,target)
    const end=forward(a,a.angle,kind==='line'?range:Math.min(range,dist(a,target)))
    const cooldown=data?.cd ?? (slot===4 ? 60 : 50)
    const reduction=slot<3 ? a.cdr+(a.buffs.blue>0 ? 0.15 : 0) : 0
    a.cd[slot]=a.cdMax[slot]=cooldown*(1-reduction)
    a.recall=0; a.exposed=2; a.attack=.32
    const damage=(factor)=>factor*a.damage
    const hit=(b,power,slow=0,stun=0)=>{
      if (!b.boss) {
        b.stun=Math.max(b.stun,stun)
        b.slow=Math.max(b.slow,slow)
      }
      return this.hurt(a,b,damage(power))
    }
    const jump=()=>{
      unblock(end,a.r)
      if (!nodeAt(end)) Object.assign(end,point(snapNode(end,a.r)))
      this.effect('dash',a,a,32,color,.25,end)
      Object.assign(a,end); a.path=null
      if (a===this.player) a.goal=null
    }
    const line=(width,power,slow,stun)=>{
      this.effect('beam',a,a,width,color,.28,end)
      for (const b of this.units) {
        if (b.dead || structure(b) || b.team===a.team || segmentD2(b,a,end)>sq(width+b.r)) continue
        hit(b,power,slow,stun)
      }
    }
    const burst=(p,r,power,slow,stun,options={})=>{
      this.effect('blast',a,p,r,color,.45)
      for (const b of this.victims(a,p,r)) {
        if (options.pull && !b.boss) Object.assign(b,unblock(forward(p,angleTo(p,b),42),b.r))
        const n=hit(b,power*(options.execute?1+1.25*(1-pct(b)):1),slow,stun)
        if (options.drain) this.heal(a,n*.3)
        if (options.restore) this.heal(a,a.maxHp*.05)
      }
    }
    const zone=(r,duration,power,slow=0,heal=0)=>{
      this.zones.push({a,...point(end),r,power:damage(power),slow,heal:damage(heal),duration,tick:.5})
      this.effect('zone',a,end,r,color,duration)
    }
    const allies=this.allies(a,range)
    if (slot===3) {
      for (const h of allies) this.heal(h,.25*h.maxHp,true)
      this.effect('ring',a,a,range,GREEN)
      return true
    }
    if (slot===4) { jump(); this.effect('ring',a,a,72,GOLD); return true }
    if (id===9) a.rage=6
    if (id===11) for (const h of this.allies(a,260)) h.boost=1.8

    // Each hero has three actions. Spells sharing a shape reuse the same hit tests.
    switch (id) {
      case 0:
        if (!slot) line(58,2.8,2)
        else if (slot===1) for (const b of allies) { this.shield(b,damage(2.6)); b.boost=2 }
        else { burst(end,202,3.2,0,1.1,{pull:true}); zone(191,3,.54,.85) }
        break
      case 1:
        if (!slot) { line(61,1.92); jump() }
        else if (slot===1) burst(a,range,2,0,0,{restore:true})
        else { jump(); burst(a,176,2.65,1); zone(176,4,.32) }
        break
      case 2:
        if (!slot) line(52,2.55,0,1.05)
        else if (slot===1) {
          this.effect('ring',a,a,range,GREEN)
          for (const b of allies) { this.heal(b,damage(2.7),true); b.boost=1.6 }
        } else zone(218,5,.55,.45,.6)
        break
      case 3:
        if (!slot) line(45,2.25)
        else if (slot===1) { jump(); a.flurry=3 }
        else { burst(end,190,1.45); zone(190,3,.72,.9) }
        break
      case 4:
        if (!slot) burst(a,range,2.35,0,1)
        else if (slot===1) { burst(a,range,1.2,.65,0,{pull:true}); this.shield(a,damage(3)) }
        else { jump(); burst(a,178,3.6,0,1.6) }
        break
      case 5:
        if (!slot) burst(end,122,2.25,1.5)
        else if (slot===1) { jump(); burst(a,128,1.8) }
        else burst(end,215,4.2,0,.85)
        break
      case 6:
        if (!slot) line(44,1.95,1.6)
        else if (slot===1) { line(53,1.7); jump(); this.shield(a,damage(1.8)) }
        else { jump(); burst(a,144,2.85,0,0,{execute:true}) }
        break
      case 7:
        if (!slot) {
          const b=nearest(a,this.units,range+40,u=>u.team!==a.team && !structure(u) && segmentD2(u,a,end)<sq(37+u.r))
          this.effect('beam',a,a,17,color,.3,b||end)
          if (b) {
            hit(b,1.8,1,.45)
            if (!b.boss) Object.assign(b,unblock(forward(a,a.angle,60),b.r))
          }
        } else if (slot===1) { line(46,1.6); jump(); a.flurry=a.boost=2.6 }
        else burst(a,range,3.95,0,0,{drain:true})
        break
      case 8:
        if (!slot) { line(59,2.1,2); jump() }
        else if (slot===1) burst(a,range,2.2,0,1)
        else { this.shield(a,a.maxHp*.28,6); a.flurry=a.boost=6 }
        break
      case 9:
        if (!slot) burst(end,126,2.75,1.8)
        else if (slot===1) line(45,2.4,0,1)
        else { burst(end,196,4.75,3); zone(196,3,.29,.85) }
        break
      case 10:
        if (!slot) line(67,2.25,2)
        else if (slot===1) { line(58,1.85,0,.8); jump(); this.shield(a,damage(2.8)) }
        else { burst(a,range,3.4,0,1.4); for (const b of allies) this.heal(b,damage(2.85),true) }
        break
      case 11:
        if (!slot) line(56,2.8,1.6)
        else if (slot===1) for (const b of allies) { this.shield(b,damage(2.3)); b.flurry=3 }
        else { burst(end,194,2.65,1,.6,{pull:true}); zone(194,4,.48,.55) }
        break
      case 12:
        if (!slot) burst(end,125,2.55,1.3)
        else if (slot===1) { Object.assign(end,point(a)); zone(range,3,.52,.75); this.shield(a,damage(2.35)) }
        else line(81,5.1,0,1.35)
        break
      case 13:
        if (!slot) { line(46,1.12); jump(); burst(a,112,1.04) }
        else if (slot===1) { this.shield(a,damage(1.85)); a.flurry=3; a.cd[0]=0 }
        else {
          const struck=new Set()
          let from=a
          for (let i=0;i<5;i++) {
            const b=nearest(i?from:end,this.units,i?245:165,h=>h.team!==a.team && !structure(h) && !struck.has(h))
            if (!b) break
            struck.add(b)
            this.effect('beam',a,from,18,color,.4+i*.06,b)
            hit(b,3.5*.9**i)
            from=b
          }
        }
        break
      case 14:
        if (!slot) line(50,2.15,1.25)
        else if (slot===1) {
          this.effect('ring',a,a,range,color)
          for (const b of this.victims(a,a,range)) {
            hit(b,1.7)
            if (!b.boss) Object.assign(b,unblock(forward(b,angleTo(a,b),172),b.r))
          }
          a.boost=2
        } else {
          a.rage=a.flurry=6; a.range=heroes[id].range+105
          this.effect('ring',a,a,a.range,color)
        }
        break
    }
    return true
  }

  control(u,dt,input) {
    const dx=input.dx||0, dy=input.dy||0
    const walking=Math.abs(dx)+Math.abs(dy)>.01
    if (walking || input.attack) { u.goal=null; u.recall=0; if (walking) u.target=null }
    if (u.recall>0) {
      u.recall=Math.max(0,u.recall-dt)
      if (u.recall===0) {
        Object.assign(u,point(fountains[u.team])); this.effect('ring',u,u,90,BLUE)
      }
      return
    }
    if (walking) {
      const angle=Math.atan2(dy,dx)
      step(u,angle,stride(u,dt))
    } else if (u.goal) {
      if (near(u,u.goal,6)) u.goal=null
      else { walk(u,u.goal,dt); return }
    }
    if (u.target && (u.target.dead || !this.visible(u.target))) u.target=null
    const b=u.target || this.pick(u,input.attack?600:u.range,true,!!input.attack)
    if (!b) return
    if (near(u,b,u.range)) this.attack(u,b)
    else if (!walking) walk(u,b,dt)
  }

  botDecision(a) {
    a.think=.21
    const t=a.team, home=fountains[t], enemy=1-t
    a.aim=null; a.destination=null
    if (a.items.length<6) this.buy(shop[a.role][a.items.length],a)
    if (pct(a)<.46 && a.cd[3]===0) this.cast(3,a.x,a.y,a)
    if (pct(a)<.22) a.back=true
    if (a.back && pct(a)>.8) { a.back=false; a.step=0 }
    const command=this.ping && this.ping===a.order?this.ping:null
    if (a.back || command?.type==='withdraw') {
      if (a.cd[4]===0 && a.peace<1) this.cast(4,home.x,home.y,a)
      a.destination=home; return
    }
    const turret=nearest(a,this.units,475,u=>structure(u) && u.team===enemy)
    const risk=turret && (!this.escorted(turret) || turret.aim===a)
    if (risk && near(a,turret,turret.range+40)) {
      a.destination=forward(turret,angleTo(turret,a),turret.range+95)
      return
    }
    if (command && !risk && !near(a,command,570)) {
      a.destination=command
      return
    }
    const camp=command && nearest(command,this.monsters,165)
    const target=camp || this.pick(a,a.role===4?465:440)
    if (target && (!risk || !near(target,turret,turret.range+55-a.range))) {
      a.aim=target
      if (!structure(target)) this.botSkill(a,target)
      return
    }
    if (risk) {
      a.destination=point(a)
      return
    }
    if (command) {
      a.destination=near(a,command,112)?point(a):command
      return
    }
    const invader=nearest(bases[t],this.heroes,755,h=>h.team===enemy && this.visible(h,t))
    if (invader && near(a,bases[t],2070)) {
      a.destination=invader; return
    }
    if (a.role===4 && this.time<400 && (a.level<5 || this.time%65<38)) {
      const camp=nearest(a,this.monsters,Infinity,b=>b.boss?a.level>=6 && pct(a)>.6:near(b,bases[t],2800))
      if (camp) {
        a.aim=camp
        if (near(a,camp,440)) this.botSkill(a,camp)
        return
      }
    }
    if (this.time>155) {
      const boss=nearest(a,this.monsters,980,b=>b.boss && b.aim?.team===t)
      if (boss && pct(a)>.5) { a.aim=boss; return }
      const lane=this.towers.find(b=>b.team===enemy && b.tier===3 && b.dead)
      if (lane && (a.role===4 || a.role===3) && !near(a,bases[enemy],1300)) a.lane=lane.lane
    }
  }
  botSkill(a,b) {
    const id=a.heroId, distTo=dist(a,b)
    for (const slot of [2,0,1]) {
      if (a.cd[slot]>0 || (slot===2 && (a.level<4 || b.kind!=='hero' && !b.boss))) continue
      const kind=abilityKinds[id][slot]
      const range=heroes[id].skills[slot].range
      const defensive=slot===1 && [0,2,11].includes(id)
      if (defensive) {
        if (!this.allies(a,range).some(h=>pct(h)<.78 || h.peace<1.3)) continue
      } else if (distTo>(range || (id===14?450:165))) continue
      if (slot===2 && id===6 && pct(b)>.65) continue
      if ((id===3 || id===5) && slot===1) {
        if (distTo>160) continue
        const away=forward(a,angleTo(b,a),range)
        this.cast(slot,away.x,away.y,a)
      } else {
        if ((kind==='dash'||kind==='jump') && a.range<200 && distTo<70 && slot!==2 && b.kind==='minion') continue
        this.cast(slot,b.x,b.y,a)
      }
      break
    }
  }
  bot(u,dt) {
    u.think-=dt
    if (u.think<=0) this.botDecision(u)
    if (u.aim && !u.aim.dead) {
      if (near(u,u.aim,u.range)) this.attack(u,u.aim)
      else walk(u,u.aim,dt)
    } else if (u.destination) {
      if (!near(u,u.destination,8)) walk(u,u.destination,dt)
    } else walkLane(u,u.lane,dt)
  }
  minion(u,dt) {
    if (!u.aim || u.aim.dead || !near(u,u.aim,340) || !this.visible(u.aim,u.team)) {
      u.aim=nearest(u,this.units,300,b=>b.team===1-u.team && !b.invuln && this.visible(b,u.team))
    }
    if (!u.aim) walkLane(u,u.lane,dt)
    else if (near(u,u.aim,u.range)) this.attack(u,u.aim)
    else walk(u,u.aim,dt)
  }
  tower(u) {
    if (u.swing>0) return
    if (u.focus<=0 || !u.aim || u.aim.dead || !near(u,u.aim,u.range)) {
      u.aim=nearest(u,this.units,u.range,b=>b.team!==u.team && b.kind==='minion')
        || nearest(u,this.heroes,u.range,b=>b.team!==u.team)
    }
    if (u.aim) this.attack(u,u.aim)
    else u.last=null
  }
  monster(u,dt) {
    const b=u.aim
    if (!b || b.dead || !near(b,u.home,490)) {
      u.aim=null
      if (!near(u,u.home,7)) walk(u,u.home,dt)
      if (u.peace>2.5) this.heal(u,u.maxHp*.23*dt)
    } else if (near(u,b,u.range)) this.attack(u,b)
    else walk(u,b,dt)
  }

  revive(u) {
    u.dead=false; u.aim=u.path=null; u.peace=10
    if (u.kind==='hero') {
      Object.assign(u,point(fountains[u.team]))
      for (const key of timers) u[key]=0
      u.shield=0
      u.step=u.think=0; u.back=false; u.order=null
    } else {
      const data=monsterData[u.type]
      u.maxHp=Math.floor(data[1]*(1+this.time/490)); u.damage=Math.floor(data[2]*(1+this.time/720))
      Object.assign(u,u.home)
    }
    u.hp=u.maxHp
    this.effect('ring',u,u,115,u.color)
  }
  // Light steering keeps silhouettes readable without trapping the player.
  separate() {
    const movers=this.units.filter(u=>!u.dead && (u.kind==='hero'||u.kind==='minion'))
    for (let i=0;i<movers.length;i++) {
      const a=movers[i]
      for (let j=i+1;j<movers.length;j++) {
        const b=movers[j]
        const spacing=(a.r+b.r)*(a.kind==='hero' && b.kind==='hero'?1.3:1)
        if (!near(a,b,spacing)) continue
        const offset=(spacing-dist(a,b))*.5
        const theta=angleTo(a,b)
        if (a!==this.player) Object.assign(a,unblock(forward(a,theta,-offset),a.r))
        if (b!==this.player) Object.assign(b,unblock(forward(b,theta,offset),b.r))
      }
    }
  }
  tick(dt,input) {
    const last=this.time
    this.time+=dt
    this.pingCd=Math.max(0,this.pingCd-dt)
    if (this.ping && this.ping.until<=this.time) this.ping=null
    if (last<65 && this.time>=65) this.events.push({text:'河道巨兽已苏醒',color:GOLD})
    if (last<480 && this.time>=480) this.events.push({text:'决胜期！建筑承伤翻倍，优势方获得援军',color:GOLD})
    if (this.time>=this.nextWave) { this.spawnWave(); this.nextWave+=22 }
    const second=Math.floor(this.time)>Math.floor(last)
    const scan=Math.floor(this.time*10)!==Math.floor(last*10)
    if (scan) { this.separate(); this.sight() }
    this.fx=this.fx.filter(f=>(f.t+=dt)<f.duration)
    this.zones=this.zones.filter(z=>{
      z.duration-=dt; z.tick-=dt
      if (z.tick<=0) {
        z.tick+=.5
        for (const b of this.victims(z.a,z,z.r)) {
          if (!b.boss) b.slow=Math.max(b.slow,z.slow)
          this.hurt(z.a,b,z.power)
        }
        if (z.heal) for (const h of this.heroes) {
          if (h.team===z.a.team && near(h,z,z.r)) this.heal(h,z.heal,true)
        }
      }
      return z.duration>.001
    })
    // Alternate update order so simultaneous lane collisions don't always benefit blue.
    for (let j=0;j<this.units.length;j++) {
      const u=this.units[this.reverse?this.units.length-1-j:j]
      if (u.kind==='hero') {
        if (second) this.reward(u,4,2)
        for (let i=0;i<5;i++) u.cd[i]=Math.max(0,u.cd[i]-dt)
        for (const key in u.buffs) u.buffs[key]=Math.max(0,u.buffs[key]-dt)
      }
      if (u.dead) {
        if (u.respawn>0 && (u.respawn-=dt)<=0) { u.respawn=0; this.revive(u) }
        continue
      }
      u.moving=false; u.peace+=dt
      for (const key of timers) if (u[key]>0) u[key]=Math.max(0,u[key]-dt)
      if (u.ward<=0) u.shield=0
      if (u.heroId===14 && u.rage<=0) u.range=heroes[14].range
      if (u.stun>0) continue
      if (u.kind==='hero') {
        const fountain=near(u,fountains[u.team],268)
        const regen=fountain ? 0.28 : u.peace>4 ? (u.heroId===10 ? 0.03 : 0.01) : 0.001
        this.heal(u,dt*(u.maxHp*regen+u.regen))
        if (u===this.player) this.control(u,dt,input)
        else this.bot(u,dt)
      } else if (u.kind==='minion') this.minion(u,dt)
      else if (u.kind==='monster') this.monster(u,dt)
      else this.tower(u)
    }
    this.reverse=!this.reverse
    this.units=this.units.filter(u=>u.kind!=='minion'||!u.dead)
  }
  update(dt,input={}) {
    if (!Number.isFinite(dt)) return
    while (dt>1e-8 && this.winner===null) {
      const step=Math.min(dt,1/25)
      this.tick(step,input); dt-=step
    }
  }
}
