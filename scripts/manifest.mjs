import {createHash} from 'node:crypto'
import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'

export function enumerate(folder){
  return readdirSync(folder,{recursive:true}).map(p=>folder+'/'+p.replaceAll('\\','/')).filter(p=>statSync(p).isFile()).sort()
}
export const digest=data=>createHash('sha256').update(data).digest('hex')
export const inventory=files=>Object.fromEntries(files.map(path=>[path,digest(readFileSync(path))]))
export const sourceFiles=()=>['index.html','vite.config.ts','package.json','package-lock.json','tsconfig.json',
  'scripts/portable.mjs','scripts/manifest.mjs',...enumerate('public'),...enumerate('src')]
export function recordBuild(){
  const sources=inventory(sourceFiles())
  const outputs=inventory(['play/青霄问道.html',...enumerate('dist')])
  const stamp={name:'青霄问道',built:new Date().toISOString(),node:process.version,sources,outputs}
  writeFileSync('play/build.json',JSON.stringify(stamp,null,2)+'\n')
}
