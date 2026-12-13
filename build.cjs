const fs = require('node:fs')
const esbuild = require('esbuild')
const read = file => fs.readFileSync(file, 'utf8')
const assets = fs.readdirSync('docs').filter(f => /^assets\d+\.js$/.test(f)).sort()
const bundle = esbuild.buildSync({
  entryPoints: ['src/game.js'], write: false, bundle: true, minify: true, legalComments: 'none'
}).outputFiles[0].text.replaceAll('</script', '<\\/script')
const header = read('src/index.html').replace('<title>', '<link rel="icon" href="data:,"><title>')
function build(offline) {
  const tags = assets.map(name => offline ? '<script>'+read('docs/'+name)+'</script>' : '<script src="'+name+'"></script>')
  const loader = '<script>window.bayResources=[]</script>'+tags.join('')+'<script>'
  return header.replace('<script>', () => loader)+bundle+'</script>'+read('src/credits.html')
}
fs.writeFileSync('docs/index.html', build(false))
fs.writeFileSync('BayShift.html', build(true))
