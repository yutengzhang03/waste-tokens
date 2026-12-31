import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, draft, abilityKinds } from '../sim.js'
import { heroes, items } from '../heroes.js'
import { bushes, fountains, obstacles } from '../world.js'

test('every draft has five distinct heroes per side, no mirrors and a viable lane split', () => {
  heroes.forEach((hero,id)=>{
    const teams=draft(id)
    assert.equal(teams[0][0],id)
    assert.equal(new Set(teams.flat()).size,10)
    for (const ids of teams) {
      assert.equal(ids.length,5)
      const roles=ids.map(i=>heroes[i].role)
      for (const required of ['射手','辅助','法师','刺客']) assert.ok(roles.includes(required))
      assert.ok(roles.some(r=>r==='战士'||r==='坦克'))
    }
    assert.equal(abilityKinds[id].length,hero.skills.length)
  })
})

test('all hero kits cast, require level four for ultimate and enforce cooldowns', () => {
  heroes.forEach((hero,id)=>{
    const g=new Game(id), p=g.player
    assert.equal(g.cast(2),false)
    g.reward(p,0,600)
    assert.equal(p.level,4)
    const enemy=g.heroes[5]
    for (let k=0;k<3;k++) {
      Object.assign(p,{x:2400,y:2400})
      Object.assign(enemy,{x:2500,y:2400})
      assert.equal(g.cast(k,enemy.x,enemy.y),true)
      assert.equal(g.cast(k),false)
      assert.equal(p.cd[k],hero.skills[k].cd)
    }
    assert.ok(enemy.hp<enemy.maxHp)
    assert.ok(Number.isFinite(p.x+p.y+p.shield))
  })
})

test('shopping applies real stats, rejects unaffordable or duplicate items and caps six slots', () => {
  const g=new Game(), p=g.player
  const initial=p.speed
  assert.equal(g.buy(1),false)
  assert.equal(g.buy(0),true)
  assert.equal(p.gold,350-items[0].price)
  assert.equal(p.speed,initial+items[0].speed)
  g.reward(p,10000,0)
  assert.equal(g.buy(0),false)
  for (let i=1;i<6;i++) assert.equal(g.buy(i),true)
  assert.equal(g.buy(6),false)
})

test('click movement finds a way around ridges without crossing walls', () => {
  const g=new Game(), p=g.player
  for (const target of [g.monsters[0],g.monsters[9],fountains[0]]) {
    g.move(target.x,target.y)
    for (let n=0;n<2000 && p.goal;n++) {
      g.control(p,.04,{})
      for (const o of obstacles) assert.ok(Math.hypot(o.x-p.x,o.y-p.y)>=o.r+p.r-.01)
    }
    assert.ok(Math.hypot(target.x-p.x,target.y-p.y)<8)
  }
})

test('recall cancels on damage, uninterrupted recall teleports to fountain', () => {
  const g=new Game(), p=g.player
  Object.assign(p,{x:1020,y:3650})
  g.recall()
  g.hurt(g.heroes[5],p,10)
  assert.equal(p.recall,0)
  g.recall()
  g.update(5.1)
  assert.equal(p.recall,0)
  assert.equal(p.x,fountains[0].x)
  assert.equal(p.y,fountains[0].y)
})

test('bushes hide heroes until they attack or opponents enter close range', () => {
  const g=new Game(), p=g.player, enemy=g.heroes[5], b=bushes[4]
  Object.assign(enemy,{x:b.x,y:b.y})
  Object.assign(p,{x:b.x+270,y:b.y})
  g.sight()
  assert.equal(g.visible(enemy),false)
  g.attack(enemy,p)
  g.sight()
  assert.equal(g.visible(enemy),true)
  enemy.exposed=0
  p.x=b.x+50
  g.sight()
  assert.equal(g.visible(enemy),true)
})

test('jungle rewards, boss benefits, death credit and respawns', () => {
  const g=new Game(), p=g.player, enemy=g.heroes[5]
  const blue=g.monsters.find(b=>b.type==='blue')
  g.hurt(p,blue,blue.hp)
  assert.ok(p.buffs.blue>0)
  g.cast(0)
  assert.ok(p.cd[0]<heroes[0].skills[0].cd)
  const boss=g.monsters.find(b=>b.type==='boss1')
  g.revive(boss)
  g.hurt(p,boss,boss.hp)
  assert.ok(g.heroes.filter(h=>h.team===0).every(h=>h.buffs.boss1>0))
  g.hurt(g.heroes[1],enemy,5)
  g.hurt(p,enemy,9999)
  assert.equal(p.kills,1)
  assert.equal(g.heroes[1].assists,1)
  assert.equal(enemy.deaths,1)
  assert.equal(enemy.dead,true)
  g.update(enemy.respawn+.1)
  assert.equal(enemy.dead,false)
  assert.equal(enemy.hp,enemy.maxHp)
})

test('a real minion wave and lane fights progress without player input', () => {
  const g=new Game()
  g.update(2)
  assert.equal(g.units.filter(b=>b.kind==='minion').length,24)
  g.update(28)
  assert.ok(g.heroes.some(h=>h.level>1))
  assert.ok(g.heroes.some(h=>h.hp<h.maxHp))
  assert.ok(g.units.every(u=>Number.isFinite(u.x+u.y+u.hp)))
})

test('the core cannot fall before a lane opens and match state freezes on victory', () => {
  const g=new Game(), p=g.player, base=g.bases[1]
  const lane=g.towers.filter(b=>b.team===1 && b.lane===1)
  g.hurt(p,base,99999)
  g.hurt(p,lane[2],99999)
  assert.equal(base.hp,base.maxHp)
  assert.equal(lane[2].hp,lane[2].maxHp)
  for (const b of lane) {
    assert.equal(b.invuln,false)
    g.hurt(p,b,99999)
    assert.equal(b.dead,true)
  }
  assert.equal(base.invuln,false)
  g.hurt(p,base,99999)
  assert.equal(g.winner,0)
  g.update(3)
  assert.equal(g.time,0)
})

test('squad orders move nearby bots, share a cooldown and expire', () => {
  const g=new Game()
  assert.equal(g.rally(1060,3740),true)
  assert.equal(g.withdraw(),false)
  const nearby=g.heroes.slice(1,5)
  g.update(5.2)
  assert.ok(nearby.every(h=>Math.hypot(h.x-1060,h.y-3740)<240))
  assert.ok(g.heroes.slice(5).every(h=>!h.order))
  assert.equal(g.withdraw(),true)
  g.update(5.2)
  assert.ok(nearby.every(h=>Math.hypot(h.x-fountains[0].x,h.y-fountains[0].y)<165))
  assert.equal(g.ping,null)
})

test('a click against the outer rock wall resolves to a reachable point on the map', () => {
  const g=new Game(), p=g.player
  for (const point of [[2971,4771],[1182,4725],[27,2872]]) {
    g.move(...point)
    assert.ok(g.player.goal.x>=p.r && g.player.goal.y>=p.r)
    assert.ok(g.player.goal.x<=4800-p.r && g.player.goal.y<=4800-p.r)
    for (let i=0;i<1200 && p.goal;i++) g.control(p,.04,{})
    assert.equal(p.goal,null)
  }
})

test('changing teammates preserves the selected hero and class balance', () => {
  for (let id=0;id<heroes.length;id++) {
    const teams=draft(id,1)
    assert.notDeepEqual(teams[0],draft(id)[0])
    assert.equal(teams[0][0],id)
    assert.equal(new Set(teams.flat()).size,10)
    const g=new Game(id,teams)
    assert.deepEqual(g.heroes.map(u=>u.heroId),teams.flat())
    for (const team of teams) assert.equal(new Set(team.map(i=>heroes[i].role)).size,5)
  }
})
