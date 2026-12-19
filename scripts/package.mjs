import {readFileSync,writeFileSync,copyFileSync,mkdirSync,statSync,lstatSync} from 'node:fs'
import {zipSync,unzipSync} from 'fflate'
import {setPriority,constants} from 'node:os'
import assert from 'node:assert/strict'
import {sourceFiles,enumerate,inventory,digest} from './manifest.mjs'

try{setPriority(process.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const results=json('.qa/node-reports/index.json')
const checks=json('.qa/release-check.json')
const build=json('play/build.json')
assert.equal(results.runs.length,results.planned,'Incomplete Node report')
assert.equal(results.revision,digest(JSON.stringify(inventory([...sourceFiles(),...enumerate('tests')]))),'Rerun npm run test:all on current sources')
assert.equal(checks.htmlSha256,digest(readFileSync('play/青霄问道.html')))
for(const [path,hash] of Object.entries({...build.sources,...build.outputs}))assert.equal(digest(readFileSync(path)),hash,path)
for(const row of results.runs){
  assert.ok(row.pass&&/^[a-z-]+$/.test(row.test),row.test)
  assert.equal(digest(readFileSync('.qa/node-reports/'+row.test+'.txt')),row.logSha256)
}
const proof='docs/evidence/node/'
mkdirSync(proof,{recursive:true})
for(const name of ['index.json',...results.runs.map(v=>v.test+'.txt')])copyFileSync('.qa/node-reports/'+name,proof+name)
for(const name of ['node-journey.json','key-journey.json','release-check.json'])copyFileSync('.qa/'+name,proof+name)
mkdirSync('docs/evidence/studio',{recursive:true})
for(const name of ['item-art','lamp-gate','pose-check','stages'])copyFileSync('.qa/'+name+'.png','docs/evidence/studio/'+name+'.png')

const text=path=>readFileSync(path,'utf8')
for(const name of ['README.md','docs/ARCHITECTURE.md','docs/GAME_DESIGN.md','docs/PROGRESS.md','docs/KNOWN_ISSUES.md',
  'docs/ASSET_ATTRIBUTION.md','docs/COMPLETION.md','docs/TEST_REPORT.md','play/游玩说明.txt']){
  const content=text(name)
  assert.ok(content.length>=200&&!content.includes('�'),'Document encoding/content: '+name)
}
const files=['.gitattributes','.gitignore','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','README.md',
  ...['src','scripts','public','tests','docs','dist','play'].flatMap(enumerate)]
const player=['play/青霄问道.html','play/游玩说明.txt']
const manifest={}
mkdirSync('release',{recursive:true})
function archive(title,paths,playerOnly){
  const zipPath='release/青霄问道-'+title+'.zip',entries={},expected={}
  for(const src of paths){
    assert.ok(!src.includes('..')&&!src.startsWith('/')&&!src.includes('\\'))
    assert.ok(lstatSync(src).isFile()&&statSync(src).size>0,src)
    const file=playerOnly?'青霄问道/'+src.slice(5):'qingxiao-cultivation/'+src
    const raw=readFileSync(src)
    entries[file]=[new Uint8Array(raw),{level:src.endsWith('.png')?0:6}]
    expected[file]=digest(raw)
  }
  const bytes=zipSync(entries)
  writeFileSync(zipPath,bytes)
  const recovered=unzipSync(readFileSync(zipPath))
  assert.deepEqual(Object.keys(recovered).sort(),Object.keys(expected).sort())
  for(const [path,sum] of Object.entries(expected))assert.equal(digest(recovered[path]),sum,'Archive mismatch: '+path)
  manifest[zipPath]={sha256:digest(bytes),bytes:bytes.length,count:paths.length,entries:expected}
  console.log('PASS ·',zipPath,paths.length,'files,',bytes.length,'bytes. Verified every entry.')
}
archive('离线游玩',player,true)
archive('完整项目',files,false)
const record={created:new Date().toISOString(),build:build.built,revision:results.revision,html:checks.htmlSha256,archives:manifest}
writeFileSync('release/校验清单.json',JSON.stringify(record,null,2)+'\n')
