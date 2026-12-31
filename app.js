import { $, btn, sound, audioButton, toggleAudio, fullscreen, modal, panel, guide, laneNames, art, custom, head, portrait, skillStyle, notice } from './ui.js'
import { heroes } from './heroes.js'
import { icon } from './icons.js'
import { buildSky } from './sky.js'
import { draft } from './sim.js'
import { drawHeroPreview } from './render.js'
import { play } from './battle.js'

let rotation=0, selected=0, role='全部职业', mode=1, skill=0, loading=false
const lobby=$('#lobby'), preview=$('#preview').getContext('2d')
preview.scale(4.5,4.5)
buildSky()
$('#tools').innerHTML=`<button id="guide">${icon('help')}玩法指南</button>`+audioButton()+btn('fullscreen','expand','全屏')
$('#guide').onclick=()=>guide()
$('#tools').addEventListener('click',e=>{
  const id=e.target.closest('button')?.id
  if(id==='audio')toggleAudio()
  if(id==='fullscreen')fullscreen()
})
document.onfullscreenchange=()=>$('#fullscreen').innerHTML=icon(document.fullscreenElement?'fold':'expand')
const fight=icon('fight')+'开始对战'
$('#start').innerHTML=fight
$('#start').onclick=async()=>{
  if(loading)return
  loading=true;sound('start')
  $('#start').textContent='进入战场…'
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  play(selected,()=>{
    lobby.hidden=false
    requestAnimationFrame(animate)
  },draft(selected,rotation))
  lobby.hidden=true;loading=false
  $('#start').innerHTML=fight
}
function filter(){
  $('#filter').innerHTML=`<button id="choose" aria-expanded="false">${role}${icon('down')}</button><div hidden id="choices">${['全部职业',...Object.keys(laneNames)].map(r=>`<button aria-pressed="${role===r}">${r}</button>`).join('')}</div>`
  $('#choose').onclick=()=>{
    $('#choices').hidden=!$('#choices').hidden
    $('#choose').setAttribute('aria-expanded',!$('#choices').hidden)
  }
  $('#choices').onclick=e=>{
    if(!e.target.matches('button'))return
    role=e.target.textContent
    filter();showGrid();sound()
  }
}
function showGrid(){
  $('#grid').innerHTML=heroes.map((h,i)=>role==='全部职业'||h.role===role?
    `<button class="hero" data-id="${i}" title="${h.model} · ${h.role}" style="--color:${h.color}" aria-pressed="${selected===i}">${head(i)}<span>${h.name}</span></button>`:'').join('')
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#filter')){$('#choices').hidden=true;$('#choose').setAttribute('aria-expanded',false)}
})
$('#grid').onclick=e=>{
  const el=e.target.closest('.hero')
  if(!el||loading)return
  selected=+el.dataset.id
  skill=0;sound()
  mode=custom[selected]?2:hasStand()?1:0
  showHero()
}
function showAbility(index){
  skill=index
  const h=heroes[selected], s=[h.passive,...h.skills][skill]
  document.querySelectorAll('.skill-row button').forEach((el,i)=>el.setAttribute('aria-pressed',i===skill))
  $('#description').innerHTML=`<div class="line">${s.name}<span class="tag">${['被动','一技能 · Q','二技能 · E','大招 · R'][skill]}</span></div><p>${s.desc}${s.cd?' 冷却 '+s.cd+' 秒。':''}</p>`
}
const hasStand=()=>selected<8||selected===12||selected===14
function showHero(){
  const h=heroes[selected]
  $('#bio').innerHTML=`<div class="sub">${h.title}</div><h1>${h.name}</h1>
  <div class="traits"><span>${icon(h.role)}${h.role}</span><span>${icon('lane')}${laneNames[h.role]}</span><b>${h.model}</b></div>
  <div class="skill-row">${[h.passive,...h.skills].map((s,i)=>`<button class="ability" title="${s.name}" aria-label="${s.name}" style="${skillStyle(selected,i)}"></button>`).join('')}</div>
  <div id="description"></div>`
  document.querySelectorAll('.skill-row button').forEach((el,i)=>el.onclick=()=>{sound();showAbility(i)})
  showAbility(skill)
  showGrid()
  $('#party').innerHTML=`<div class="section-title">我方阵容<span class="rule"></span>${btn("reroll","swap","更换队友")}</div><div class="face-row">${draft(selected,rotation)[0].map(portrait).join('')}</div>`
  const stand=mode===1&&hasStand()
  $("#reroll").onclick=()=>{rotation++;sound();showHero()}
  $("#stand").classList.toggle("small",selected===5)
  lobby.classList.toggle('standing',stand)
  if(stand)$('#stand').src=art(selected)
  lobby.classList.toggle('illustrated',!!mode&&!stand)
  $('#splash').style.backgroundImage=mode&&!stand?'url("'+(mode===1?art(selected):custom[selected])+'")':'none'
  $('#styles').innerHTML=`<button aria-pressed="${mode===0}">战斗形态</button>`+(selected!==13?`<button aria-pressed="${mode===1}">立绘</button>`:'')+
  `<button title="自定义形象" aria-pressed="${mode===2}">${icon('photo')}换图</button>`
  $('#styles').firstElementChild.onclick=()=>{sound();mode=0;showHero()}
  if(selected!==13)$('#styles').children[1].onclick=()=>{sound();mode=1;showHero()}
  $('#styles').lastElementChild.onclick=uploadMenu
  const target=stand?$('#stand'):mode?$('#splash'):$('#preview')
  target.animate([{opacity:.4,scale:'.96'},{opacity:1,scale:1}],{duration:260,easing:'ease-out'})
}
function uploadMenu(){
  modal('自定义形象 · '+heroes[selected].name,`<p>选择自己的 PNG、JPEG 或 WebP 图片，替换该英雄的选角背景、头像和战绩头像。战斗动画保留原样。图片仅在本次页面打开期间使用，不会上传。</p>
    <div class="tapbar"><button id="file">选择图片</button>${custom[selected]?'<button id="use">显示自定义</button><button id="reset">清除图片</button>':''}</div>`)
  $('#file').onclick=()=>$('#upload').click()
  if(custom[selected]){
    $('#use').onclick=()=>{mode=2;panel.close();showHero()}
    $('#reset').onclick=()=>{URL.revokeObjectURL(custom[selected]);delete custom[selected];mode=0;panel.close();showHero()}
  }
}
$('#upload').onchange=async e=>{
  const f=e.target.files[0], id=selected
  if(!f)return
  e.target.value=''
  panel.close()
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>16e6)return notice('请选择小于 16 MB 的 PNG、JPEG 或 WebP 图片')
  const img=new Image(),url=URL.createObjectURL(f)
  img.src=url
  try{await img.decode()}catch{URL.revokeObjectURL(url);return notice('无法读取图片')}
  if(custom[id])URL.revokeObjectURL(custom[id])
  custom[id]=url
  if(id===selected)mode=2
  showHero()
}
function animate(t){
  if(!lobby.hidden){
    if(!mode&&!panel.open)drawHeroPreview(preview,selected,t/1000)
    requestAnimationFrame(animate)
  }
}
filter();showHero();requestAnimationFrame(animate)
