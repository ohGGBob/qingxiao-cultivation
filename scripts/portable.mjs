import {build} from 'vite'
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import { recordBuild } from './manifest.mjs'

const output=await build({
  configFile:false,base:'./',publicDir:false,logLevel:'error',
  build:{
    write:false,target:'es2022',minify:'esbuild',cssCodeSplit:false,
    rollupOptions:{input:resolve('src/main.ts'),output:{format:'iife',name:'Qingxiao',inlineDynamicImports:true}}
  }
})
const pieces=output.output
const js=pieces.filter(part=>part.type==='chunk')
const styles=pieces.filter(part=>part.type==='asset'&&part.fileName.endsWith('.css'))
assert.equal(js.length,1,'Portable build must have a single JS entry')
assert.equal(js[0].imports.length,0,'Unexpected external import')
assert.equal(js[0].dynamicImports.length,0,'Unexpected dynamic import')
assert.ok(styles.length,'Missing styles')
const mark=await readFile('public/mark.svg')
const license=await readFile('node_modules/three/LICENSE','utf8')
const css=styles.map(v=>v.source).join('\n')
const text=(await readFile('index.html','utf8'))
  .replace('href="./mark.svg"','href="data:image/svg+xml;base64,'+mark.toString('base64')+'"')
  .replace('</head>',()=>'<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>\n</head>')
  .replace('<script type="module" src="/src/main.ts"></script>',()=>'<script>\n'+js[0].code.replace(/<\/script/gi,'<\\/script')+'\n</script>\n<!-- Three.js\n'+license+'-->')
assert.ok(!text.includes('window.__game'),'Development hooks must be omitted')
assert.ok(!text.includes('src="/src/main.ts"'))
assert.ok(text.includes('踏入山门'))
await mkdir('play',{recursive:true})
await writeFile('play/青霄问道.html',text,'utf8')
if(existsSync('dist'))await copyFile('node_modules/three/LICENSE','dist/THREE-LICENSE.txt')
if(process.argv.includes('--paired')){
  assert.ok(existsSync('dist/index.html'))
  recordBuild()
}
console.log('Offline file',resolve('play/青霄问道.html'),Buffer.byteLength(text),'bytes')
