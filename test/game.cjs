// Exercise the bundled game in an offline tab. No test hooks ship in docs/.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const esbuild=require('esbuild')
const read=p=>fs.readFileSync(p,'utf8')
const testFile=path.resolve('.check-'+process.pid+'.html')
async function check(){
 const game=read('src/game.js').replace('function draw(){','function draw(){window.drawCount=(window.drawCount||0)+1;')
 const script=esbuild.buildSync({
  stdin:{contents:game+'\n'+read('test/scenarios.js'),resolveDir:path.resolve('src')},
  bundle:true,write:false,minify:true
 }).outputFiles[0].text.replaceAll('</script','<\\/script')
 const files=fs.readdirSync('docs').filter(f=>/^assets\d+\.js$/.test(f)).sort()
 const loader='<script>window.bayResources=[]</script>'+files.map(f=>'<script src="docs/'+f+'"></script>').join('')
 const html=read('src/index.html').replace('<script>',()=>loader+'<script>')+script+'</script></html>'
 fs.writeFileSync(testFile,html)
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1060,height:640},offline:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))})
  await page.addInitScript(()=>localStorage.setItem('bayshift.settings.4',JSON.stringify({scalePct:0,shadowSize:0})))
  await page.goto(require('node:url').pathToFileURL(testFile).href)
  await page.waitForSelector('#splash',{state:'hidden',timeout:145000})
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#resume')
  const redraws=await page.evaluate(async()=>{
   const frame=()=>new Promise(requestAnimationFrame)
   await frame();await frame()
   const start=drawCount
   for(let i=0;i<20;i++)await frame()
   return drawCount-start
  })
  assert.equal(redraws,0,'Pause still renders the world')
  await page.click('#back')
  for(let id of [0,1]){
   const result=await page.evaluate(i=>window.checkGame(i),id)
   console.log(result)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(testFile,{force:true}))
