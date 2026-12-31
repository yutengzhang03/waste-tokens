// Bake every asset into one offline page. There are no game server dependencies.
import { build } from 'esbuild'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
const read = path => readFile(path,'utf8')
const files = {}
for (const path of await readdir('assets',{ recursive:true })) {
  if (!/\.(woff2|webp)$/.test(path)) continue
  const type = path.endsWith('.woff2') ? 'font/woff2' : 'image/webp'
  files['assets/'+path.replaceAll('\\','/')] = 'data:'+type+';base64,'+(await readFile('assets/'+path)).toString('base64')
}
const css=(await read('style.css')).replace(/url\((assets\/.+?)\)/g,(_,file)=>'url("'+files[file]+'")')
delete files['assets/title.woff2']
delete files['assets/skills.webp']
const result = await build({
  entryPoints:['app.js'], bundle:true, minify:true, write:false, target:'es2020',
  define:{ ASSET_TABLE: JSON.stringify(files) },
})
const html=(await read('index.html'))
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script>'+result.outputFiles[0].text+'</script>')
await mkdir('dist',{recursive:true})
await writeFile('dist/zhiyu.html',html+'\n<!--\n'+await read('assets/font-license.txt')+'\n-->')
