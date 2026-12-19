import {readFileSync,existsSync,statSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {parseHTML} from 'linkedom'

const stamp=JSON.parse(readFileSync('play/build.json','utf8'))
const digest=data=>createHash('sha256').update(data).digest('hex')
const source=['index.html','vite.config.ts','package.json','package-lock.json','tsconfig.json','scripts/portable.mjs','scripts/manifest.mjs',
  ...['src','public'].flatMap(root=>readdirSync(root,{recursive:true}).map(p=>root+'/'+p.replaceAll('\\','/')).filter(p=>statSync(p).isFile()))]
assert.deepEqual(Object.keys(stamp.sources).sort(),source.sort(),'Source file list changed. Run npm run build.')
for(const [path,hash] of Object.entries({...stamp.sources,...stamp.outputs})){
  assert.equal(digest(readFileSync(path)),hash,'Build outdated: '+path+'. Run npm run build.')
}
const text=readFileSync('play/青霄问道.html','utf8')
const {document:d}=parseHTML(text)
assert.equal(d.querySelectorAll('script').length,1)
assert.equal(d.querySelectorAll('style').length,1)
assert.equal(d.querySelectorAll('[src]').length,0)
assert.equal(d.querySelectorAll('link:not([href^="data:"])').length,0)
assert.equal(d.title,'青霄问道 · 云岫山脉')
assert.ok(d.getElementById('view')&&d.getElementById('boot')&&d.getElementById('ui'))
const js=d.querySelector('script').textContent
new Script(js,{filename:'青霄问道.html'})
for(const required of ['踏入山门','青岚山异动','裂山妖猿','万剑归宗','锁定鼠标至游戏内','requestPointerLock','__QX_AUTOMATION__','导出当前进度','长明引路','云岫留影','守山回响','重新载入','KeyK','KeyL']){
  assert.ok(js.includes(required),'Missing '+required)
}
assert.ok(!js.includes('window.__game'))
assert.ok(text.includes('The MIT License')&&text.includes('three.js authors'))
const serverHTML=readFileSync('dist/index.html','utf8')
const {document:s}=parseHTML(serverHTML)
for(const el of s.querySelectorAll('link[href],script[src]')){
  const ref=el.getAttribute('href')||el.getAttribute('src')
  assert.ok(existsSync('dist/'+ref),ref)
}
console.log('PASS · portable syntax, no external scripts/styles, player input settings and dist dependency closure')
console.log('PASS ·',source.length,'current inputs and',Object.keys(stamp.outputs).length,'release files match SHA-256 build record')
const {bootCheck}=await import('./portable-boot.mjs')
mkdirSync('.qa',{recursive:true})
writeFileSync('.qa/release-check.json',JSON.stringify({timestamp:new Date().toISOString(),sourceFiles:source.length,
  releaseFiles:Object.keys(stamp.outputs).length,htmlBytes:Buffer.byteLength(text),htmlSha256:digest(text),
  inlineSyntax:true,standaloneReferences:true,serverReferences:true,bootCheck},null,2)+'\n')
