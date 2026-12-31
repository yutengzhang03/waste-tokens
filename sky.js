// The lobby is built out of layered silhouettes, lit clouds and an orrery.
export function buildSky() {
  let seed=45
  const rnd=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const cloud = (x,y,k) => `<g transform="translate(${x} ${y}) scale(${k})">`+
    repeat(20,i=>`<ellipse cx="${i*22}" cy="${-rnd()*44}" rx="${50+rnd()*110}" ry="${(25+rnd()*60)*Math.sin(1+i/10)}" fill="url(#cloud)"/>`)+'</g>'
  const island=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
    <path fill="#7bbdff" d="M-87 0L-108 -10 -79 -26 -41 -17 -37 -73 -24 -95 -11 -38 20 -6 65 -27 93 -12 110 0 45 11 36 50 17 54 0 132 -6 99 -30 87 -38 61 -61 43Z"/>
    <path fill="#4884c3" d="M-108 -10L-37 -2 66 -14 110 0 39 21 27 77 18 50 0 132 -6 43 -29 87 -38 29 -55 62 -69 16Z"/>
    <path fill="#96d8ff" d="M-108 -10L15 -34 110 0 0 9Z"/>
    ${repeat(7,i=>{const x=(i-3)*19, h=22+rnd()*68+(3-Math.abs(i-3))*18;return `<g transform="translate(${x} ${-h})"><rect width="16" height="${h}" fill="#6babe9"/><rect width="5" height="${h}" fill="#cefbff"/><path fill="#3675b7" d="M-6 0L2 -10 8 -48 15 -10 22 0Z"/><path fill="#f7ffff" d="M-6 0L2 -10 8 -48 5 -10Z"/></g>`})}
    <path d="M35 4V168L46 4M52 3V90L56 3" fill="url(#water)"/></g>`
  document.getElementById('sky').innerHTML=`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
  <defs>
  <radialGradient id="light" cx=".51" cy=".57" r=".6"><stop stop-color="#d0ffff"/><stop offset=".37" stop-color="#4ccfff"/><stop offset=".64" stop-color="#267ccc"/><stop offset="1" stop-color="#0d275c"/></radialGradient>
  <linearGradient id="cloud" x2="0" y2="1"><stop stop-color="#eeffff"/><stop offset=".35" stop-color="#9ce9ff"/><stop offset="1" stop-color="#77cfff" stop-opacity=".1"/></linearGradient>
  <linearGradient id="water" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#ace9fe" stop-opacity=".05"/></linearGradient>
  <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#2888c8"/><stop offset="1" stop-color="#0a2454"/></linearGradient>
  </defs><path fill="url(#light)" d="M0 0H1600V900H0Z"/>
  <g fill="#aeeaff">${repeat(40,()=>`<path d="M800 570L${rnd()*2100-600} -90h${rnd()*80}Z" opacity="${rnd()*.08}"/>`)}</g>
  <g fill="#fff">${repeat(270,()=>`<circle cx="${rnd()*1600}" cy="${rnd()*630}" r="${rnd()*1.9}" opacity="${rnd()}"/>`)}</g>
  <g opacity=".33">${cloud(30,320,1.1)}${cloud(1210,290,1.2)}${cloud(275,485,.72)}${cloud(970,437,.96)}</g>
  <g opacity=".78">${island(506,428,.67)}${island(1118,354,.51)}${island(1170,523,1.1)}${island(330,560,1.5)}</g>
  <g opacity=".74">${cloud(225,614,1.2)}${cloud(900,599,1.4)}${cloud(559,654,1.15)}</g>
  <path d="M0 640Q800 590 1600 640V900H0Z" fill="url(#floor)"/>
  ${repeat(60,()=>`<ellipse cx="${rnd()*1600}" cy="${629+rnd()*250}" rx="${40+rnd()*80}" ry="${rnd()*2}" fill="white" opacity="${rnd()*.38}"/>`)}
  <g transform="translate(800 406)" fill="none" stroke="#c4faff">
  <circle r="289" opacity=".55"/><circle r="280" opacity=".48" stroke-dasharray="126 21"/>
  <circle r="252" opacity=".37" stroke-width="3"/>
  ${repeat(72,i=>`<path transform="rotate(${i*5})" d="M0 269v${i%3===0?17:6}" stroke-width="2" opacity=".6"/>`)}
  ${repeat(12,i=>`<path transform="rotate(${i*30})" d="M0 310L10 289L0 268L-10 289Z" fill="#fffde2" opacity=".9"/>`)}
  </g></svg>`
  document.getElementById('disc').innerHTML=`<svg viewBox="0 0 800 204" fill="none" stroke="#9edfff" stroke-width="2"><defs>
    <radialGradient id="ring"><stop stop-color="#3d82bd"/><stop offset=".76" stop-color="#83efff"/><stop offset=".9" stop-color="#2971ad"/><stop offset="1" stop-color="#24457e"/></radialGradient>
  </defs><ellipse cx="400" cy="111" rx="374" ry="91" fill="#0b2757"/>
  <ellipse cx="400" cy="94" rx="374" ry="91" fill="url(#ring)" stroke="#fbe6ac" stroke-width="4"/>
  ${[.97,.84,.8,.58,.55].map(k=>`<ellipse cx="400" cy="94" rx="${k*374}" ry="${k*91}"/>`).join('')}
  <g transform="translate(400 94) scale(1 .245)" fill="#ffedbc" stroke="none">${repeat(48,i=>`<path transform="rotate(${i*7.5})" d="${i%6?'M0 329l4 19 -4 5 -4 -5Z':'M0 315l20 22 -20 23 -20 -23Z'}"/>`)}</g>
  </svg>`
  document.getElementById('stars').innerHTML=repeat(36,()=>`<i style="left:${rnd()*100}%;top:${rnd()*100}%;animation-delay:-${rnd()*7}s;width:${rnd()*11+3}px"></i>`)
}
