import { icon } from './icons.js'
import { heroes } from './heroes.js'
import { drawHeroPreview } from './render.js'
export const $=s=>document.querySelector(s)
export const panel=$('#panel')
export const btn=(id,i,label='')=>`<button id="${id}" title="${label}" aria-label="${label}">${icon(i)}</button>`
export const fmt=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')
export const laneNames={法师:'中路',辅助:'游走',战士:'上路',坦克:'上路',射手:'下路',刺客:'打野'}
const asset=path=>typeof ASSET_TABLE==='undefined'?path:ASSET_TABLE[path]
export const art=id=>asset('assets/'+id+'.webp')
const cards=heroes.map((_,i)=>{
  const c=document.createElement('canvas')
  c.width=c.height=308
  const ctx=c.getContext('2d')
  ctx.scale(2,2);ctx.translate(-43,-10)
  drawHeroPreview(ctx,i,0)
  return i!==13?asset('assets/face/'+i+'.webp'):c.toDataURL('image/webp',.94)
})
export const custom={}
export const head=id=>`<img src="${custom[id]||cards[id]}" alt="" draggable="false">`
export const portrait=id=>`<div class="portrait" title="${heroes[id].name} · ${heroes[id].role}" style="--color:${heroes[id].color}">${head(id)}</div>`
const icons=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[2,7,6,15],[4,13,14,7],[12,5,14,13],[6,9,14,5],[8,14,7,2],[0,6,1,15],[2,1,14,10],[4,1,2,6],[12,7,6,1],[1,14,2,15],[12,13,6,4]]
const hues=[0,0,0,0,60,15,182,-33,94,-160,15,-12,210,-43,49]
export function skillStyle(id,index){
  const tile=icons[id][index]
  return `--x:${tile%4*100/3}%;--y:${Math.floor(tile/4)*100/3}%;--hue:${id<4?0:hues[id]}deg`
}
let ac, enabled=true
export function sound(type='tap'){
  if(!enabled || !window.AudioContext) return
  ac??=new AudioContext()
  if(ac.state==='suspended') ac.resume()
  const [from,to,time,vol,wave]=({
    attack:[220,53,.105,.04,'triangle'], hit:[112,32,.16,.055,'sawtooth'],
    spell:[248,970,.34,.065,'triangle'], buy:[1030,1740,.21,.035],tap:[880,660,.095,.035],
    start:[170,657,.5,.075,'triangle'],win:[420,1640,1,.08,'triangle'],lose:[310,61,.84,.08]
  })[type]
  const t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain()
  o.type=wave||'sine';o.frequency.value=from;o.frequency.exponentialRampToValueAtTime(to,t+time)
  v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(vol,t+.012);v.gain.exponentialRampToValueAtTime(.001,t+time)
  o.connect(v).connect(ac.destination);o.start();o.stop(t+time)
}
export function audioButton(){
  return btn('audio',enabled?'sound':'mute',enabled?'关闭音效':'开启音效')
}
export function toggleAudio(){
  enabled=!enabled;sound()
  document.querySelectorAll('#audio').forEach(el=>el.outerHTML=audioButton())
}
export async function fullscreen(){
  try{if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notice('当前浏览器不支持全屏')}
}
let timeout
export function notice(text){
  const n=$('#notice')
  n.hidden=false;n.textContent=text
  clearTimeout(timeout);timeout=setTimeout(()=>n.hidden=true,2200)
}
export function modal(title,content,close=()=>panel.close()){
  panel.innerHTML=`<div class="section-title">${title}<span class="rule"></span>${btn('close','close','关闭')}</div>${content}`
  $('#close').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclick=e=>{if(e.target===panel && !panel.matches(':hover'))close()}
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
export function guide(close){
  modal('玩法指南',`<div class="guide">
    <p><b>云海天枢 · 5V5 人机对战</b><br>与四位电脑队友从左下出发，跟随兵线依次攻破同一路的外塔、二塔和高地塔，最后摧毁右上方的敌方核心。没有小兵掩护时，防御塔和核心有高额减伤。</p>
    <p><b>移动与进攻</b><br>用 WASD、方向键、左下摇杆或点地移动。点击敌人锁定追击，按住空格或攻击键自动接敌。停步会自动普攻附近敌军。点击小地图可长距离寻路。</p>
    <p><b>技能与成长</b><br>按 Q、E、R 朝鼠标施法，大招 4 级解锁。点按技能自动瞄准，按住拖动可以指定方向。F 闪现，T 治疗，B 回城。点击金币或按 P 买装备，最多六件。在出生地回复生命。</p>
    <p><b>野区与指挥</b><br>草丛藏身，河道脱战加速。红野增伤减速，蓝野缩短冷却。开局 65 秒后，西北天枢巨兽提供团队攻击加成，东南地脉巨兽提供护盾和强化兵线。G 集合，V 撤退。在小地图长按可指定集合点。</p>
    <p>Tab 查看战绩，Esc 暂停。手机建议横屏游玩。</p>
  </div>`,close)
}
