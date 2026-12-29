import {createWorker, OEM, PSM} from 'tesseract.js'
import {createElement, CodeXml, RotateCw, Crop, ScanText, Images, LockKeyhole, Copy, Download, FolderOpen, AlignLeft, Image} from 'lucide'
import {imageSize, bounds, stats, filename, paragraphs, MAX_BYTES} from './scan.js'
import {example} from './example.js'

const icons = {code:CodeXml,rotate:RotateCw,crop:Crop,scan:ScanText,example:Images,lock:LockKeyhole,
  copy:Copy,save:Download,open:FolderOpen,align:AlignLeft,image:Image}
for (const el of document.querySelectorAll('[data-icon]')) {
  const svg = createElement(icons[el.dataset.icon])
  svg.setAttribute('aria-hidden','true')
  el.replaceWith(svg)
}

const $ = id => document.getElementById(id)
const image = $('image'), result = $('result')
const fields = ['left','top','width','height']
let worker, active = null, serial = 0, dirty = false, cropping = false, origin = null
let undo = null, editedBeforeJoin = false

function message(text) {
  $('status').textContent = text
}

function error(text = '') {
  $('error').textContent = text
  $('error').hidden = !text
}

function sync() {
  const busy = Boolean(active)
  const {words,characters} = stats(result.value)
  $('count').textContent = words + (words === 1 ? ' word' : ' words') + ' · ' + characters + (characters === 1 ? ' character' : ' characters')
  for (const id of ['open','example','rotate','crop',...fields]) $(id).disabled = busy
  result.readOnly = busy
  $('scan').hidden = $('scan').disabled = busy
  $('cancel').hidden = !busy
  $('progress').hidden = !busy
  $('copy').disabled = $('save').disabled = !words || busy
  $('join').disabled = busy || (undo === null && !result.value.includes('\n'))
  $('join').lastChild.nodeValue = undo === null ? 'Join lines' : 'Undo join'
}

function replaceAllowed() {
  return !active && (!dirty || confirm('Replace your edited text? Download a copy first if you need it.'))
}

function setImage(source, name, rotate = false) {
  image.width = rotate ? source.height : source.width
  image.height = rotate ? source.width : source.height
  const c = image.getContext('2d')
  c.fillStyle = 'white'
  c.fillRect(0,0,image.width,image.height)
  c.save()
  if (rotate) {
    c.translate(image.width,0)
    c.rotate(Math.PI / 2)
  }
  c.drawImage(source,0,0)
  c.restore()
  $('name').textContent = name
  $('name').title = name
  $('dimensions').textContent = image.width + ' × ' + image.height
  setCrop(false)
  error()
  if (!rotate) {
    result.value = ''
    dirty = false
    undo = null
    read()
  } else {
    message('Rotated. Read again to refresh the text.')
  }
}

function setCrop(on) {
  cropping = on
  $('crop').setAttribute('aria-pressed',String(on))
  $('paper').classList.toggle('cropping',on)
  $('selection').hidden = $('box').hidden = !on
  $('scan').lastChild.nodeValue = on ? 'Read crop' : 'Read image'
  origin = null
  if (on) drawBox({left:0,top:0,width:image.width,height:image.height})
}

function drawBox(rect) {
  const pct = (n,d) => (n/d*100) + '%'
  for (const key of fields) {
    $(key).value = rect[key]
    const max = ['left','width'].includes(key) ? image.width : image.height
    $(key).max = max - (['left','top'].includes(key) ? 1 : 0)
    $('box').style[key] = pct(rect[key],max)
  }
}

function cropValues() {
  const region = Object.fromEntries(fields.map(key => [key,$(key).valueAsNumber]))
  if (!fields.every(key => $(key).value !== '' && $(key).checkValidity()) ||
    region.left + region.width > image.width || region.top + region.height > image.height) {
    error('Keep all four crop values within the image. Enter a positive width and height.')
    return null
  }
  error()
  return region
}

function point(e) {
  const rect = image.getBoundingClientRect()
  return {x:(e.clientX-rect.left) * image.width/rect.width, y:(e.clientY-rect.top) * image.height/rect.height}
}

image.onpointerdown = e => {
  if (!cropping || active || !e.isPrimary || e.button !== 0) return
  origin = point(e)
  image.setPointerCapture(e.pointerId)
}
image.onpointermove = e => {
  if (!origin || !e.isPrimary) return
  const box = bounds(origin,point(e),image.width,image.height)
  if (box.width && box.height) drawBox(box)
}
image.onlostpointercapture = () => {
  if (origin) cropValues()
  origin = null
}
for (const id of fields) $(id).onchange = () => {
  const region = cropValues()
  if (region) drawBox(region)
}
$('crop').onclick = () => { error(); setCrop(!cropping) }
$('rotate').onclick = () => {
  const old = document.createElement('canvas')
  old.width = image.width
  old.height = image.height
  old.getContext('2d').drawImage(image,0,0)
  setImage(old,$('name').textContent,true)
}

function cancel(reason) {
  if (!active) return
  const old = active
  active = null
  clearTimeout(old.timeout)
  worker?.terminate()
  worker = null
  sync()
  message(reason)
}

async function engine(job) {
  if (worker) return worker
  const base = new URL('./',location.href).href
  const next = await createWorker('eng', OEM.LSTM_ONLY, {
    corePath:base, langPath:base, workerPath:base + 'worker.min.js',
    workerBlobURL:false, cacheMethod:'none', gzip:false,
    errorHandler: error => { console.error(error); if (active && active.engine === job.id) cancel('Reader unavailable. Try reading again.') },
    logger: info => {
      if (!active || active.engine !== job.id || info.status !== 'recognizing text') return
      $('progress').value = info.progress
      message('Reading English · ' + Math.round(info.progress * 100) + '%')
    }
  })
  if (job !== active) {
    next.terminate()
    return null
  }
  next.id = job.id
  worker = next
  await next.setParameters({tessedit_pageseg_mode:PSM.AUTO})
  return next
}

async function read() {
  if (!replaceAllowed()) return
  const rectangle = cropping ? cropValues() : null
  if (cropping && !rectangle) return
  error()
  const id = ++serial
  const job = active = {id,engine:worker?.id ?? id}
  job.timeout = setTimeout(() => cancel('Reading timed out. Try a smaller crop or reload.'), 90000)
  $('progress').removeAttribute('value')
  message(worker ? 'Reading English…' : 'Loading English reader…')
  sync()
  try {
    const reader = await engine(job)
    if (job !== active || !reader) return
    // Serialize just the selected pixels. This also lets the reader estimate
    // the text layout without interference from art outside the selection.
    let source = image
    if (rectangle) {
      const {left,top,width,height} = rectangle
      source = Object.assign(document.createElement('canvas'), {width,height})
      source.getContext('2d').drawImage(image,left,top,width,height,0,0,width,height)
    }
    const {data} = await reader.recognize(source,{tessedit_pageseg_mode:rectangle ? PSM.SINGLE_BLOCK : PSM.AUTO})
    if (job !== active) return
    result.value = data.text.trim()
    undo = null
    dirty = false
    message(result.value ? 'English · ' + data.confidence + '% OCR confidence' : 'No text found. Try rotating or cropping the image.')
    active = null
    sync()
  } catch {
    if (job === active) cancel('Could not read this image. Try a clearer crop.')
  } finally {
    clearTimeout(job.timeout)
  }
}

async function openFile(file) {
  if (!file || active) return
  if (!['image/png','image/jpeg','image/webp','image/bmp'].includes(file.type)) {
    return error('Choose one PNG, JPEG, WebP or BMP image.')
  }
  if (file.size > MAX_BYTES) return error('Choose an image smaller than 20 MB.')
  if (!replaceAllowed()) return
  const job = active = {id:++serial}
  sync()
  message('Opening image…')
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    if (active !== job) return
    const canvas = Object.assign(document.createElement('canvas'),imageSize(bitmap.width,bitmap.height))
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
    active = null
    setImage(canvas,file.name)
  } catch {
    if (job !== active) return
    active = null
    error('Could not open this image. Try a valid PNG or JPEG up to 48 megapixels.')
    message('Image unchanged.')
    sync()
  } finally {
    bitmap?.close()
  }
}

$('scan').onclick = read
$('cancel').onclick = () => cancel('Reading cancelled.')
$('open').onclick = () => $('file').click()
$('file').onchange = e => {
  openFile(e.target.files[0])
  e.target.value = ''
}
$('example').onclick = () => {
  if (replaceAllowed()) setImage(example(),'North Pier.png')
}
window.addEventListener('dragover', e => {
  e.preventDefault()
  if (!active) $('mat').classList.add('dropping')
})
window.addEventListener('dragleave', e => { if (!e.relatedTarget) $('mat').classList.remove('dropping') })
window.addEventListener('drop', e => {
  e.preventDefault()
  $('mat').classList.remove('dropping')
  if (e.dataTransfer.files.length !== 1) return error('Drop one image at a time.')
  openFile(e.dataTransfer.files[0])
})
window.addEventListener('paste', e => {
  const file = e.clipboardData.files[0]
  if (file) { e.preventDefault(); openFile(file) }
})
result.oninput = () => {
  undo = null
  dirty = true
  message('Edited text')
  sync()
}
$('join').onclick = () => {
  const old = result.value
  if (undo === null) editedBeforeJoin = dirty
  dirty = undo === null || editedBeforeJoin
  result.value = undo ?? paragraphs(old)
  undo = undo === null ? old : null
  message('Edited text')
  sync()
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(result.value)
    message('Copied to clipboard.')
  } catch {
    result.select()
    message('Text selected. Use your device’s Copy command.')
  }
}
$('save').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([result.value],{type:'text/plain;charset=utf-8'}))
  a.download = filename($('name').textContent)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),30000)
  dirty = false
  if (undo !== null) editedBeforeJoin = true
}
setImage(example(),'North Pier.png')
