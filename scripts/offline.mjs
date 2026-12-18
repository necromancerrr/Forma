import fs from 'node:fs'
import { createRequire } from 'node:module'
const { buildSync } = createRequire(import.meta.url)('esbuild')
const read = file => fs.readFileSync('dist/' + file, 'utf8')
const images = {}
for (const file of fs.readdirSync('dist/assets')) {
  if (file.endsWith('.webp')) {
    images[file] = 'data:image/webp;base64,' + fs.readFileSync('dist/assets/' + file).toString('base64')
  }
}
const {outputFiles} = buildSync({
  entryPoints: ['dist/app.js'], target: 'es2020', bundle: true, minify: true,
  legalComments: 'none', write: false
})
const script = '/*' + read('vendor/LICENSE') + '*/\nwindow.embeddedImages=' +
  JSON.stringify(images) + ';\n' + outputFiles[0].text
const file = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace('<script type="module" src="app.js"></script>', () => '<script>' + script + '</script>')
fs.writeFileSync('Forma-Atelier.html',file)
console.log('Built Forma-Atelier.html with ' + Object.keys(images).length + ' images')
