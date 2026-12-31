import { Game, abilityKinds } from './sim.js'
import { heroes } from './heroes.js'
import { SIZE } from './world.js'
import { drawTerrain, prepareTerrain } from './terrain.js'
import { drawUnits } from './render.js'
import { drawMap } from './minimap.js'
import { icon } from './icons.js'
import { $, panel, sound, btn, fmt, laneNames, portrait, skillStyle, notice } from './ui.js'
import { menus, kda } from './menus.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const keyNames=['Q','E','R','T','F','B']
const powers=[
  {name:'治疗',range:245,desc:'为自己与附近队友恢复生命。'},
  {name:'闪现',range:285,desc:'向指定方向瞬移。'},
  {name:'回城',range:0,desc:'引导 5 秒返回出生地，受到伤害会中断。'}
]
export function play(id,leave,teams){
  const g=new Game(id,teams), p=g.player, hero=heroes[id], skills=[...hero.skills,...powers]
  const life=new AbortController()
  const on=(obj,event,handler)=>obj.addEventListener(event,handler,{signal:life.signal})
  const battle=$('#battle'), field=$('#field'),ctx=field.getContext('2d',{alpha:false})
  const hud=$('#hud')
  prepareTerrain()
  battle.hidden=false
  const menu=menus(g,()=>{
    life.abort()
    battle.hidden=true
    hud.replaceChildren()
    $('#notice').hidden=true
    leave()
  })
  hud.innerHTML=`
    <div class="mapbox">
      <canvas id="map" width="400" height="400" title="点击寻路 · 长按集合"></canvas>
      <button id="shop" title="装备商店 P">${icon('coin')}<b></b> 装备 <kbd>P</kbd></button>
    </div>
    <button id="scores" title="对战数据 Tab"><b></b><div>VS<time>00:00</time></div><b></b></button>
    <div id="feed"></div>
    <div class="topbar"><div id="kda"></div>${btn('stats','score','战绩 Tab')}${btn('pause','pause','暂停 Esc')}</div>
    <div id="commands"><button id="rally">集合 <kbd>G</kbd></button><button id="withdraw">撤退 <kbd>V</kbd></button><span></span></div>
    <div id="hint"></div>
    <div id="stick"><div></div></div>
    <button id="info" title="技能和属性">${portrait(id)}<div class="health"><b></b><div class="hp"><i></i><span></span></div><div class="xp"><i></i></div></div></button>
    <div id="buffs"></div>
    <div id="dock">
      ${skills.map((s,i)=>`<button class="ability slot s${i}" data-index="${i}" aria-label="${s.name}" style="${i<3?skillStyle(id,i+1):''}">
       ${i<3?'':icon(['plus','flash','back'][i-3])}<i></i><b></b><kbd>${keyNames[i]}</kbd><small>${s.name}</small></button>`).join('')}
      <button id="attack" class="ability" aria-label="普攻">${icon('sword')}<kbd>空格</kbd></button>
    </div><div id="status"></div><div id="help-tip" hidden></div>`
  const map=$('#map')
  for(const [s,fn] of Object.entries({pause:menu.pause,shop:menu.shop,stats:menu.score,scores:menu.score,info:menu.status,
    rally:()=>order(),withdraw:()=>order(true)}))$('#'+s).onclick=()=>{sound();fn()}
  const slots=Array.from(hud.querySelectorAll('.slot'))
  const cam={x:0,y:0,w:0,h:0}
  const mobile=matchMedia('(pointer:coarse)')
  let scale=1, ratio=1, last=0, prevUI=-1, hp=p.hp, lastShot=0
  const keys=new Set()
  let mouse=null,drag=null,moveStick=null,pressed=false,mapTouch=null,hover=null
  function resize(){
    ratio=Math.min(2,devicePixelRatio||1)
    field.width=Math.round(innerWidth*ratio)
    field.height=Math.round(innerHeight*ratio)
    scale=Math.max(innerWidth/1880,innerHeight/(innerHeight>innerWidth?1430:830),innerWidth/1450*.93)
    cam.w=innerWidth/scale;cam.h=innerHeight/scale
    camera()
  }
  function camera(){
    const offset=mobile.matches ? .33 : .22
    cam.x=clamp(p.x-cam.w*.5,-Math.max(100,cam.w*offset-p.x),SIZE-cam.w+Math.max(100,cam.w*offset-(SIZE-p.x)))
    cam.y=clamp(p.y-cam.h*.5,-Math.max(128,cam.h*.35-p.y),SIZE-cam.h+Math.max(95,cam.h*.36-(SIZE-p.y)))
  }
  function position(e){return {x:cam.x+e.clientX/scale,y:cam.y+e.clientY/scale}}
  const stick=$('#stick')
  const knob=stick.firstElementChild
  function reset(){
    keys.clear();moveStick=null;mapTouch=null;drag=null;pressed=false;hover=null;mouse=null
    knob.style.transform=''
    $('#help-tip').hidden=true
  }
  function order(back=false,where=p){
    if(!(back?g.withdraw():g.rally(where.x,where.y)))notice('指令冷却中')
  }
  function cast(i,pt){
    if(p.dead)return
    if(i===5){if(g.recall())sound('spell');return}
    if(i===2&&p.level<4)return notice('达到 4 级解锁大招')
    if(!g.cast(i,pt?.x,pt?.y)){
      if(p.stun)notice('眩晕中')
      return
    }
    sound('spell')
  }
  function walk(e){
    const pt=position(e)
    let found,nearest=Infinity
    for(const u of g.units){
      if(u.team===0||u.dead||!g.visible(u))continue
      const dy=pt.y-u.y+(u.kind==='hero'?28:u.kind==='tower'?48:u.kind==='base'?50:u.r*.65)
      const dist=Math.hypot(pt.x-u.x,dy*.76)
      if(dist<nearest && dist<=Math.max(30,u.r+15)){
        nearest=dist;found=u
      }
    }
    if(found?.invuln)notice('先摧毁前方的防御塔')
    else if(found)g.target(found)
    else g.move(pt.x,pt.y)
  }
  function updateStick(e){
    const rect=stick.getBoundingClientRect()
    const dx=e.clientX-rect.left-rect.width/2, dy=e.clientY-rect.top-rect.height/2
    const d=Math.hypot(dx,dy),k=Math.min(1,.36*rect.width/(d||1))
    moveStick={pointer:e.pointerId,x:d>4?dx:0,y:d>4?dy:0}
    knob.style.transform=`translate(${k*dx}px,${k*dy}px)`
  }
  const miniPoint=e=>{
    const rect=map.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*SIZE/rect.width,y:(e.clientY-rect.top)*SIZE/rect.height}
  }
  on(field,'contextmenu',e=>e.preventDefault())
  on(field,'pointerdown',e=>{
    if(e.pointerType==='mouse')mouse=e
    walk(e)
  })
  on(field,'pointermove',e=>{
    if(e.pointerType==='mouse')mouse=e
    if(e.buttons===2)walk(e)
  })
  on(field,'pointerleave',()=>mouse=null)
  on(map,'pointerdown',e=>{
    map.setPointerCapture(e.pointerId)
    mapTouch={pointer:e.pointerId,t:performance.now()}
  })
  on(map,'pointerup',e=>{
    if(e.pointerId!==mapTouch?.pointer)return
    const pt=miniPoint(e)
    if(performance.now()-mapTouch.t>370)order(false,pt)
    else g.move(pt.x,pt.y)
    mapTouch=null
  })
  on(stick,'pointerdown',e=>{stick.setPointerCapture(e.pointerId);updateStick(e)})
  on(stick,'pointermove',e=>{if(moveStick?.pointer===e.pointerId)updateStick(e)})
  const attack=$('#attack')
  on(attack,'pointerdown',e=>{pressed=true;attack.setPointerCapture(e.pointerId)})
  const stopAttack=()=>pressed=false
  on(attack,'lostpointercapture',stopAttack)
  function endPointer(e){
    if(e.pointerId===moveStick?.pointer){moveStick=null;knob.style.transform=''}
    if(e.pointerId===drag?.pointer){
      if(e.type==='pointerup')cast(drag.i,drag.pt)
      drag=null
      $('#help-tip').hidden=true
    }
  }
  on(window,'pointerup',endPointer)
  on(window,'pointercancel',endPointer)
  slots.forEach((el,i)=>{
    const tip=$('#help-tip')
    on(el,'pointerenter',e=>{
      if(e.pointerType!=='mouse')return
      hover=i;tip.hidden=false
      tip.textContent=skills[i].name+' · '+skills[i].desc
    })
    on(el,'pointerleave',()=>{hover=null;tip.hidden=true})
    on(el,'pointerdown',e=>{
      if(drag)return
      el.setPointerCapture(e.pointerId)
      drag={i,pointer:e.pointerId,x:e.clientX,y:e.clientY}
    })
    on(el,'pointermove',e=>{
      if(e.pointerId!==drag?.pointer)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      const n=skills[i].range/Math.max(Math.hypot(dx,dy),el.clientWidth*1.24)
      drag.pt=Math.hypot(dx,dy)<7?null:{x:p.x+dx*n,y:p.y+dy*n}
    })
  })
  on(window,'keydown',e=>{
    const k=e.key.toUpperCase()
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(panel.open){
      if((k==='P' || k==='TAB') && !e.repeat && g.winner===null){e.preventDefault();panel.close()}
      return
    }
    if(k==='TAB'||k===' '||k==='ESCAPE')e.preventDefault()
    keys.add(k)
    if(e.repeat)return
    if(k==='ESCAPE'){
      if(drag){reset();return}
      menu.pause()
    }else if(k==='TAB')menu.score()
    else if(k==='P')menu.shop()
    else if(k==='G')order(false,mouse?position(mouse):p)
    else if(k==='V')order(true)
    else if(keyNames.includes(k))cast(keyNames.indexOf(k),mouse?position(mouse):null)
  })
  on(window,'keyup',e=>keys.delete(e.key.toUpperCase()))
  on(window,'blur',reset)
  on(document,'visibilitychange',()=>{if(document.hidden&&!panel.open)menu.pause()})
  on(window,'resize',resize)
  resize()
  function range(){
    const i=drag?.i??hover
    if(i===null||p.dead||!skills[i].range)return
    const r=skills[i].range,pt=drag?.pt
    ctx.save()
    ctx.strokeStyle='#a3f8ff';ctx.fillStyle='#49c7ff2a';ctx.lineWidth=2
    const circle=(a,r)=>{ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
    circle(p,r)
    const kind=abilityKinds[id][i]
    if(pt&&kind!=='self'&&i!==3){
      ctx.translate(p.x,p.y)
      ctx.rotate(Math.atan2(pt.y-p.y,pt.x-p.x))
      ctx.fillStyle='#b2ffff70'
      if(kind==='line'){ctx.fillRect(0,-25,r,50);ctx.strokeRect(0,-25,r,50)}
      else circle({x:Math.min(r,Math.hypot(pt.x-p.x,pt.y-p.y)),y:0},kind==='area'?110:32)
    }
    ctx.restore()
  }
  function paintUI(){
    drawMap(map,g,cam)
    battle.classList.toggle("danger",!p.dead&&p.hp/p.maxHp<.25)
    battle.classList.toggle("fallen",p.dead)
    attack.classList.toggle("active",pressed||keys.has(" "))
    $("#rally").disabled=$("#withdraw").disabled=g.pingCd>0
    $('#kda').textContent=kda(p)
    $('#scores b:first-child').textContent=g.score[0]
    $('#scores b:last-child').textContent=g.score[1]
    $('time').textContent=fmt(g.time)
    $('#shop b').textContent=Math.floor(p.gold)
    $('#shop').classList.toggle('ready',p.items.length<6 && p.gold>=(!p.items.includes(0)?340:700))
    $('#info b').textContent=p.name+'  Lv.'+p.level
    $('.hp i').style.width=(100*p.hp/p.maxHp)+'%'
    $('.hp span').textContent=Math.ceil(p.hp)+' / '+p.maxHp
    $('.xp i').style.width=100*p.xp/p.nextXp+'%'
    $('#buffs').textContent=Object.entries(p.buffs).filter(([,t])=>t>0).map(([k,t])=>({red:'赤焰',blue:'灵泉',boss1:'天枢',boss2:'地脉'}[k])+Math.ceil(t)+'s').join(' · ')
    $('#commands span').textContent=g.pingCd>0?Math.ceil(g.pingCd)+'s':''
    const status=$('#status')
    status.textContent=p.dead?'复活倒计时  '+Math.ceil(p.respawn):p.recall?'回城中  '+p.recall.toFixed(1):p.stun?'眩晕':p.hidden?'草丛隐蔽':''
    $('#hint').textContent=g.time<9&&!p.goal&&!p.moving?'推荐'+laneNames[hero.role]+(mobile.matches?' · 拖摇杆或点地移动':'  ·  点击地图或用 WASD 移动'):''
    for(const ev of g.events.splice(0)){
      const line=document.createElement('div')
      line.textContent=ev.text;line.style.color=ev.color
      line.dataset.expiry=g.time+3
      $('#feed').appendChild(line)
    }
    const feed=$('#feed')
    while(feed.children.length>3||+feed.firstChild?.dataset.expiry<g.time)feed.firstChild.remove()
    slots.forEach((el,i)=>{
      const locked=i===2&&p.level<4,cd=p.cd[i]||0
      el.querySelector('b').textContent=locked?'4级':cd?Math.ceil(cd):''
      el.querySelector('i').style.background=locked?'#021127ae':cd?'conic-gradient(#020b20b8 '+360*cd/p.cdMax[i]+'deg,transparent 0)':'none'
    })
  }
  const axis=(a,b)=>Number(keys.has(a)||keys.has('ARROW'+b))
  function frame(t){
    if(life.signal.aborted)return
    const dt=last?Math.min((t-last)/1000,.15):0
    last=t
    if(panel.open){reset();requestAnimationFrame(frame);return}
    g.update(dt,{
      dx:moveStick?.x??axis('D','RIGHT')-axis('A','LEFT'),
      dy:moveStick?.y??axis('S','DOWN')-axis('W','UP'),
      attack:pressed||keys.has(' ')
    })
    camera()
    if(hp>p.hp+5)sound('hit')
    if(p.attack>lastShot)sound('attack')
    hp=p.hp;lastShot=p.attack
    const factor=scale*ratio
    ctx.setTransform(factor,0,0,factor,-cam.x*factor,-cam.y*factor)
    const args=[cam.x,cam.y,cam.w,cam.h,g.time]
    drawTerrain(ctx,...args)
    range()
    drawUnits(ctx,g,...args)
    if(g.time-prevUI>=.08||g.winner!==null){paintUI();prevUI=g.time}
    if(g.winner!==null){
      sound(g.winner===0?'win':'lose');menu.score()
    }else requestAnimationFrame(frame)
  }
  frame(performance.now())
}
