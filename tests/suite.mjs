import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'

const dir=resolve(fileURLToPath(new URL('..',import.meta.url)))
const out=resolve(dir,'.qa','reports')
mkdirSync(out,{recursive:true})
const defaults=['systems','input','smoke','ground','clearance','travel','sky','fight','encounters','duel','optional','progress','title','audio','screens','journey','offline']
const args=process.argv.slice(2)
if(args[0]!=='--isolated-visual') {
  console.log('Browser suite disabled by default. Use npm run test:all for the Node-only simulation.')
  process.exit(0)
}
args.shift()
const selected=args.length?args:defaults
if(selected.some(test=>!/^\w+$/.test(test)))throw new Error('Expected simple test names')
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5192,strictPort:true,hmr:false,watch:null},logLevel:'error'})
await vite.listen()
const data={started:new Date().toISOString(),tests:[]}
const env={...process.env,QX_ISOLATED_VISUAL:'1'}
delete env.GAME_URL;delete env.TITLE
async function run(name){
  const start=Date.now()
  const opts={cwd:dir,windowsHide:true,env:name==='offline'?env:{...env,GAME_URL:vite.resolvedUrls.local[0]}}
  const child=spawn(process.execPath,['tests/'+name+'.mjs'],opts)
  let text=''
  for(const stream of [child.stdout,child.stderr]){
    stream.setEncoding('utf8')
    stream.on('data',chunk=>{text+=chunk})
  }
  const timeout=setTimeout(()=>child.kill(),name==='soak'?660000:205000)
  const code=await new Promise((res,rej)=>{child.on('error',rej);child.on('close',res)})
  clearTimeout(timeout)
  writeFileSync(resolve(out,name+'.txt'),text)
  const row={name,ok:code===0,seconds:+((Date.now()-start)/1000).toFixed(1),warnings:Number(text.match(/warnings (\d+)/)?.[1]??0)}
  data.tests.push(row)
  console.log(name,row.ok?'PASS':'FAIL',row.seconds+' s')
  if(!row.ok)console.error(text.slice(-1100))
  writeFileSync(resolve(out,'results.json'),JSON.stringify({...data,updated:new Date().toISOString()},null,2))
}
try{
  for(const name of selected)await run(name)
  console.table(data.tests)
  if(data.tests.some(t=>!t.ok))process.exitCode=1
}finally{await vite.close()}
