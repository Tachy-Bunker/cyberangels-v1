import JSZip from 'jszip'
import road from '../../media/road.webp'
import group from '../../media/713.webp'
import blur from '../../media/716.webp'
import circle from '../../media/718.webp'
import zomby from '../../media/artist/zomby.webp'
import dusk from '../../media/artist/dusk.webp'
import hysten from '../../media/artist/hysten.webp'
import tachy from '../../media/artist/tachy.webp'
import stamp from '../../brand/cyberangels.svg'
import rotary from '../../brand/cyberangels-core.svg'
import sin from '../../brand/sinners.svg'
import tales from '../../brand/tales.svg'

export const stock = { road, group, blur, circle, zomby, dusk, hysten, tachy }
export const page = () => ({
  bg: 'road',
  headline: 'HELL’S MOST\nWANTED',
  sub: 'Bring witnesses.',
  info: 'CYBERANGELS.RUN',
  style: 'Warrant',
  x: 78,
  y: 50,
  zoom: 100,
  shade: 12,
  scale: 100,
  mark: 'CyberAngels',
  seconds: 6,
  motion: 'Push in',
})
const cache = new Map()
async function load(src) {
  if (cache.has(src)) return cache.get(src)
  const promise = new Promise((resolve, reject) => {
    const video = src.startsWith('data:video/')
    const m = video ? document.createElement('video') : new Image()
    if (video) {
      m.loop = true
      m.muted = true
      m.playsInline = true
      m.onloadeddata = () => resolve(m)
    } else m.onload = () => resolve(m)
    m.onerror = () => reject(Error('Media cannot be decoded. Try a PNG, JPEG, WebP, MP4 or WebM.'))
    m.src = src
  })
  cache.set(src, promise)
  return promise
}
export function release() {
  for (const p of cache.values()) p.then((m) => m.pause?.()).catch(() => {})
  cache.clear()
}
export async function resources(p, assets) {
  const src = stock[p.bg] || assets[p.bg] || road
  const [bg, mark, word, halo] = await Promise.all([
    load(src),
    load(p.mark === 'Sinners' ? sin : stamp),
    load(tales),
    p.mark === 'CyberAngels' ? load(rotary) : null,
    ...['Fire', 'VT323'].map((f) => document.fonts.load('36px ' + f)),
  ])
  return { bg, mark, word, halo }
}

function drawSeal(ctx, mark, halo, center, top, height, time) {
  const width = (height * mark.naturalWidth) / mark.naturalHeight
  const left = center - width / 2
  if (!halo || time === null) {
    ctx.drawImage(mark, left, top, width, height)
    return
  }
  ctx.drawImage(halo, left, top, width, height)
  ctx.save()
  ctx.translate(left, top)
  ctx.scale(width / halo.naturalWidth, height / halo.naturalHeight)
  const turn = (time / 1.5) * 2 * Math.PI
  for (const [phase, radius, color] of [
    [0.65, 2.2, '#ffc2d0'],
    [1.15, 1.8, '#ff728e'],
  ]) {
    const angle = turn + phase
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(60 + 17 * Math.cos(angle), 12 + 2.6 * Math.sin(angle), radius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function draw(canvas, p, { bg, mark, word, halo }, frame = null) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('This canvas size is unsupported on this device.')
  const progress = frame ?? 0
  const w = canvas.width,
    h = canvas.height,
    s = Math.min(w, h),
    wide = w / h > 1.17
  const width = bg.videoWidth || bg.naturalWidth,
    height = bg.videoHeight || bg.naturalHeight
  const portraitRoad = p.bg === 'road' && !wide
  const fit = portraitRoad
    ? Math.min((h * 0.83) / height, w / (width * 0.398))
    : Math.max(w / width, h / height)
  const ratio = ((fit * p.zoom) / 100) * (p.motion === 'Push in' ? 1 + progress * 0.1 : 1)
  const dx = portraitRoad
    ? w * 0.5 - width * ratio * (0.72 + (p.x - 78) / 100)
    : ((w - width * ratio) * p.x) / 100
  const dy = portraitRoad ? h * 0.56 - (height * ratio * p.y) / 100 : ((h - height * ratio) * p.y) / 100
  ctx.fillStyle = '#100b09'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bg, dx, dy, width * ratio, height * ratio)
  if (portraitRoad) {
    const fade = ctx.createLinearGradient(0, dy, 0, dy + height * ratio)
    for (const [offset, color] of [
      [0, '#100b09'],
      [0.27, '#100b0900'],
      [0.76, '#100b0900'],
      [1, '#100b09'],
    ])
      fade.addColorStop(offset, color)
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, w, h)
  }
  const grad = ctx.createLinearGradient(0, 0, wide ? w : 0, wide ? 0 : h)
  grad.addColorStop(0, wide ? '#080402ec' : '#090503cd')
  grad.addColorStop(0.52, wide ? '#09050399' : '#08040310')
  grad.addColorStop(1, wide ? '#08040314' : '#080403fa')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,' + p.shade / 100 + ')'
  ctx.fillRect(0, 0, w, h)
  const center = wide ? w * 0.275 : w * 0.5,
    max = wide ? w * 0.45 : w * 0.87
  const accent = p.style === 'Signal' ? '#ff7a47' : '#ff4b2d',
    paper = '#f2e7ce'
  const text = (line, font, size, x, y, limit, color, stretch = false) => {
    if (!line) return
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.font =
      (font === 'Fire' ? '400' : font === 'VT323' ? '700' : font) +
      ' ' +
      size +
      'px ' +
      (font === 'Fire' ? 'Fire' : 'VT323')
    const natural = ctx.measureText(line).width || 1
    ctx.translate(x, y)
    ctx.scale(Math.min(stretch ? 2.2 : 1, limit / natural), 1)
    ctx.fillText(line, 0, 0)
    ctx.restore()
  }
  ctx.save()
  const b = s * 0.024
  ctx.strokeStyle = '#e7d4b481'
  ctx.lineWidth = Math.max(1, s / 650)
  ctx.strokeRect(b, b, w - b * 2, h - b * 2)
  if (p.mark !== 'None')
    drawSeal(ctx, mark, halo, center, h * 0.062, s * 0.061, frame === null ? null : frame * p.seconds)
  const lines = p.headline.split('\n').slice(0, 4)
  const titleH = (h * (wide ? 0.35 : 0.245) * p.scale) / 100
  const size = Math.min(titleH / lines.length, s * 0.195)
  const middle = wide ? h * 0.395 : h * 0.266
  const font = { Warrant: '900', Signal: 'Fire', Bulletin: '600' }[p.style] || '900'
  ctx.shadowColor = '#080401'
  ctx.shadowBlur = s * 0.009
  lines.forEach((line, i) =>
    text(
      line,
      font,
      size,
      center,
      middle + (i - (lines.length - 1) / 2) * size * 1.04,
      max,
      paper,
      p.style !== 'Bulletin'
    )
  )
  const wordW = Math.min(max * 0.92, s * 0.94),
    wordH = (wordW * word.naturalHeight) / word.naturalWidth
  ctx.drawImage(word, center - wordW / 2, h * (wide ? 0.656 : 0.776) - wordH / 2, wordW, wordH)
  text(p.sub, 'VT323', s * 0.05, center, h * (wide ? 0.786 : 0.851), max, paper)
  text(p.info, 'VT323', s * 0.041, center, h * 0.925, max, accent)
  if (p.motion === 'Scan') {
    const y = h * progress
    const glow = ctx.createLinearGradient(0, y - s * 0.08, 0, y)
    glow.addColorStop(0, '#ff432000')
    glow.addColorStop(1, '#ff794e44')
    ctx.fillStyle = glow
    ctx.fillRect(0, y - s * 0.08, w, s * 0.08)
  }
  ctx.restore()
}
export function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export async function render(project, index, kind, progress) {
  const canvas = document.createElement('canvas')
  canvas.width = project.width
  canvas.height = project.height
  const name = project.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Hellnet'
  async function png(i) {
    const p = project.pages[i],
      res = await resources(p, project.assets)
    draw(canvas, p, res)
    return new Promise((ok, fail) =>
      canvas.toBlob(
        (blob) => (blob ? ok(blob) : fail(Error('Reduce the pixel dimensions for this device.'))),
        'image/png'
      )
    )
  }
  if (kind === 'png') return download(await png(index), name + '-' + (index + 1) + '.png')
  if (kind === 'zip') {
    const zip = new JSZip()
    for (const [i] of project.pages.entries()) {
      progress('Rendering ' + (i + 1) + ' / ' + project.pages.length)
      zip.file(String(i + 1).padStart(2, '0') + '.png', await png(i))
    }
    return download(await zip.generateAsync({ type: 'blob' }), name + '.zip')
  }
  if (!window.MediaRecorder || !canvas.captureStream || !MediaRecorder.isTypeSupported('video/webm'))
    throw Error('Use a Chromium browser with WebM recording support.')
  const pages = kind === 'movie' ? project.pages : [project.pages[index]]
  const all = await Promise.all(pages.map((p) => resources(p, project.assets)))
  const stream = canvas.captureStream(30),
    chunks = []
  let audio, source
  try {
    if (project.soundtrack) {
      audio = new AudioContext()
      await audio.resume()
      const dest = audio.createMediaStreamDestination()
      source = audio.createBufferSource()
      const bytes = await fetch(project.soundtrack.src).then((r) => r.arrayBuffer())
      source.buffer = await audio.decodeAudioData(bytes)
      source.loop = true
      source.connect(dest)
      stream.addTrack(dest.stream.getAudioTracks()[0])
    }
    const codecs = 'video/webm;codecs=vp8' + (source ? ',opus' : '')
    const mimeType = MediaRecorder.isTypeSupported(codecs) ? codecs : 'video/webm'
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 12000000 })
    const done = new Promise((ok, fail) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onstop = ok
      recorder.onerror = () => fail(Error('Recording failed. Try smaller dimensions.'))
    })
    recorder.start()
    source?.start()
    for (const [i, p] of pages.entries()) {
      const { bg } = all[i]
      if (bg.play) {
        bg.currentTime = 0
        await bg.play()
      }
      const start = performance.now()
      await new Promise((resolve, reject) => {
        function frame(time) {
          try {
            const t = Math.max(0, (time - start) / 1000 / p.seconds)
            draw(canvas, p, all[i], Math.min(1, t))
            progress(
              'Recording ' + (i + 1) + ' / ' + pages.length + ' · ' + Math.min(100, Math.floor(t * 100)) + '%'
            )
            if (t < 1) requestAnimationFrame(frame)
            else resolve()
          } catch (e) {
            reject(e)
          }
        }
        requestAnimationFrame(frame)
      })
      if (bg.pause) {
        bg.pause()
        bg.currentTime = 0
      }
    }
    recorder.stop()
    await done
    if (chunks.reduce((total, chunk) => total + chunk.size, 0) < 500)
      throw Error(
        'The browser returned no recorded frames. Bring the studio to the front and retry in Edge or Chrome.'
      )
    download(new Blob(chunks, { type: 'video/webm' }), name + '.webm')
  } finally {
    if (audio) await audio.close()
    stream.getTracks().forEach((t) => t.stop())
    for (const r of all) r.bg.pause?.()
  }
}
