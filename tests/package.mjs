import {execFileSync} from 'node:child_process'
import {readdirSync,readFileSync,mkdtempSync,rmSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(digest(readFileSync(join(root,'vendor/makefun-game.ts'))),
  'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129')
const tmp=mkdtempSync(join(tmpdir(),'botarena-pack-'))
try{
  const runs=['a','b'].map(name=>{
    const dir=join(tmp,name)
    execFileSync(process.execPath,['main.ts'],{cwd:root,env:{...process.env,MAKEFUN_OUTPUT_DIR:dir},timeout:10000})
    return Object.fromEntries(readdirSync(dir,{recursive:true}).sort()
      .filter(file=>statSync(join(dir,file)).isFile())
      .map(file=>[file,digest(readFileSync(join(dir,file)))]))
  })
  assert.deepEqual(...runs)
  const dir=join(tmp,'a')
  const dossier=readFileSync(join(dir,'dossier.json'))
  assert.ok(dossier.length<=1572864)
  const images=JSON.parse(dossier).images
  assert.equal(images.length,4)
  readdirSync(join(dir,'screenshots')).sort().forEach((name,i)=>{
    const jpeg=readFileSync(join(dir,'screenshots',name))
    assert.equal(images[i].base64,jpeg.toString('base64'))
    assert.ok(jpeg.length<=262144)
    assert.equal(jpeg.readUInt16BE(),0xffd8)
    assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9)
    const start=jpeg.indexOf(Buffer.from([255,192]))
    assert.ok(start>0)
    assert.equal(jpeg.readUInt16BE(start+5),800)
    assert.equal(jpeg.readUInt16BE(start+7),1280)
  })
  const html=readFileSync(join(dir,'game/index.html'),'utf8')
  for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    assert.ok(file.startsWith('./')&&!file.includes('..'))
    assert.ok(statSync(join(dir,'game',file)).isFile())
  }
  console.log('Identical builds, 4 valid captures, local references. Dossier SHA-256',digest(dossier))
}finally{rmSync(tmp,{recursive:true,force:true})}
