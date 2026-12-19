import { spawn } from 'node:child_process'
import { writeFileSync,mkdirSync } from 'node:fs'
import { setPriority,constants } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sourceFiles,enumerate,inventory,digest } from '../scripts/manifest.mjs'

const root=resolve(fileURLToPath(new URL('..',import.meta.url)))
const out=resolve(root,'.qa/node-reports')
mkdirSync(out,{recursive:true})
const signature=()=>digest(JSON.stringify(inventory([...sourceFiles(),...enumerate('tests')])))
const data={engine:'Node in-memory, no browser or system input',started:new Date().toISOString(),revision:signature(),runs:[]}
const scripts=['systems','input','flow','portability','recovery','terrain','roofs','ecology','duels-node','side-node','campaign','keyboard','ascension','echoes','vistas','lamp-clearance','lantern','pose-qa','footwork','item-art']
data.planned=scripts.length
for(const test of scripts){
  let log=''
  const start=Date.now()
  const child=spawn(process.execPath,['tests/'+test+'.mjs'],{cwd:root,windowsHide:true})
  try{setPriority(child.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
  for(const stream of [child.stdout,child.stderr]){
    stream.setEncoding('utf8')
    stream.on('data',s=>log+=s)
  }
  const code=await new Promise((res,rej)=>{child.on('close',res);child.on('error',rej)})
  const result={test,pass:code===0,ms:Date.now()-start,logSha256:digest(log)}
  data.runs.push(result)
  console.log(test,result.pass?'PASS':'FAIL',result.ms+' ms')
  if(code!==0)console.error(log.slice(-900))
  writeFileSync(resolve(out,test+'.txt'),log)
  writeFileSync(resolve(out,'index.json'),JSON.stringify({...data,updated:new Date().toISOString()},null,2))
}
if(data.revision!==signature())throw new Error('Sources changed during tests. Repeat the Node checks.')
if(data.runs.some(r=>!r.pass))process.exitCode=1
else console.log('PASS ·',scripts.length,'groups ·',data.revision.slice(0,12))
