import { $, panel, modal, portrait, fmt, guide, sound, audioButton, toggleAudio, fullscreen, skillStyle } from './ui.js'
import { icon } from './icons.js'
import { heroes, items } from './heroes.js'

export const kda=h=>[h.kills,h.deaths,h.assists].join(' / ')
const itemIcon=i=>`<i class="item" style="--item:${items[i].color}" title="${items[i].name}">${icon(['boot','sword','gem','shield','bow','flash','辅助','法师','射手'][i])}</i>`
export function menus(g,exit){
  const p=g.player,h=heroes[p.heroId]
  const close=()=>panel.close()
  function shop(){
    const owned=i=>p.items.includes(i)
    modal('装备商店',`<div class="line summary">${icon('coin')} ${Math.floor(p.gold)} 金币　 ·　 已装备 ${p.items.length} / 6</div>
      <div id="goods">${items.map((item,i)=>`<button data-item="${i}" ${owned(i)||p.items.length===6||item.price>p.gold?'disabled':''}>
      ${itemIcon(i)}<div><b>${item.name}</b><small>${item.desc}</small></div><strong>${owned(i)?'已装备':item.price}</strong></button>`).join('')}</div>
      <div class="summary">攻击 ${p.damage}　生命 ${p.maxHp}　移速 ${p.speed}　冷却缩减 ${Math.round(p.cdr*100)}%</div>
      <div class="tapbar"><button id="resume">返回战场</button></div>`)
    $('#resume').onclick=close
    $('#goods').onclick=e=>{
      const el=e.target.closest('button')
      if(el&&g.buy(+el.dataset.item)){sound('buy');shop()}
    }
  }
  function status(){
    modal(p.name+' · 技能',`<div class="ability-list">${[h.passive,...h.skills].map((s,i)=>`<div class="line">
      <i class="ability" style="${skillStyle(p.heroId,i)}"></i>
      <div><b>${s.name}　${i?'QER'[i-1]+' · '+s.cd+' 秒':'被动'}</b><br>${s.desc}</div></div>`).join('')}
      </div><div class="line summary">等级 ${p.level}　攻击 ${p.damage}　射程 ${p.range}　移速 ${p.speed}</div>`)
  }
  function score(){
    const end=g.winner!==null
    const title=end?(g.winner===0?'胜利 · 敌方核心已摧毁':'失败 · 我方核心被摧毁'):'对战数据'
    const leave=()=>{close();exit()}
    modal(title+'　'+g.score.join('  :  ')+'　'+fmt(g.time),
      '<div class="scorelist">'+[0,1].map(t=>`<div class="scoreteam team${t}">
      <div class="row"><strong>${t?'敌方':'我方'}</strong><span>等级</span><span>击杀 / 死亡 / 助攻</span><span>经济</span><span>装备</span></div>
      ${g.heroes.filter(a=>a.team===t).map(a=>`<div class="row ${a===p?'me':''}"><div class="line">${portrait(a.heroId)} ${a.name}${a.dead?' †':''}</div>
        <span>${a.level}</span><span>${kda(a)}</span><span>${Math.floor(a.earned)}</span><div class="line">${a.items.map(itemIcon).join('')}</div></div>`).join('')}
      </div>`).join('')+'</div><div class="tapbar"><button id="resume">'+(end?'返回选角':'继续对战')+'</button></div>',end?leave:close)
    $('#resume').onclick=end?leave:close
  }
  function pause(){
    modal('对战暂停',`<div class="tapbar">${audioButton()}<button id="screen">${icon('expand')}</button><button id="read">玩法指南</button></div>
      <div class="tapbar"><button id="resume">继续对战</button><button id="exit">退出对战</button></div>`)
    $('#read').onclick=()=>guide(pause)
    $('#screen').onclick=fullscreen
    panel.querySelector('.tapbar').onclick=e=>{if(e.target.closest('#audio'))toggleAudio()}
    $('#resume').onclick=close
    $('#exit').onclick=()=>{
      modal('结束本局？','退出会结束本场对战，返回英雄选择。<div class="tapbar"><button id="cancel">继续对战</button><button id="leave">确认退出</button></div>')
      $('#leave').onclick=()=>{close();exit()}
      $('#cancel').onclick=close
    }
  }
  return {pause,shop,score,status}
}
