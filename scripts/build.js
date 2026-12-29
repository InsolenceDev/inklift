import {mkdir, copyFile, readFile, writeFile, readdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {gunzipSync} from 'node:zlib'

await mkdir('dist',{recursive:true})
for (const file of ['index.html','logo.svg','style.css']) await copyFile('src/' + file, 'dist/' + file)
const assets = {
  'grotesk.woff2':'@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
  'mono.woff2':'@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  'worker.min.js':'tesseract.js/dist/worker.min.js',
  'worker.min.js.LICENSE.txt':'tesseract.js/dist/worker.min.js.LICENSE.txt'
}
const data = await readFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
await writeFile('dist/eng.traineddata',gunzipSync(data))
// Tesseract.js 7 selects one compatible LSTM build at runtime.
for (const flavor of ['', 'simd-', 'relaxedsimd-']) {
  const file = 'tesseract-core-' + flavor + 'lstm.wasm.js'
  assets[file] = 'tesseract.js-core/' + file
}
for (const [output,input] of Object.entries(assets)) {
  await copyFile('node_modules/' + input, 'dist/' + output)
}
const licenses = [await readFile('LICENSE','utf8')]
for (const file of (await readdir('licenses')).sort()) {
  licenses.push(file + '\n\n' + await readFile('licenses/' + file, 'utf8'))
}
await writeFile('dist/NOTICE.txt',licenses.join('\n\n'))
await build({
  entryPoints:['src/app.js'], bundle:true, minify:true, outfile:'dist/app.js',
  banner:{js:'/*! Inklift — open-source notices in NOTICE.txt */'}
})
