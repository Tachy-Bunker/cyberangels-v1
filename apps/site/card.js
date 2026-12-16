import QRCode from 'qrcode'
import { $, asset, copy, h } from './config.js'

async function image(src) {
  const bitmap = new Image()
  bitmap.src = src
  await bitmap.decode()
  return bitmap
}
export function application(show) {
  show(
    copy('card.title'),
    `<div class="read card-desk">
    <div class="badge-card">
      <canvas id="cardPreview" aria-label="${h('card.issue')}"></canvas>
      <input id="alias" maxlength="24" autocomplete="off" spellcheck="false" aria-label="${h('card.name')}" placeholder="${h('card.placeholder')}">
    </div>
    <div class="card-controls"><p>${h('card.note')}</p>
    <button class="btn camera primary" id="camera" disabled><svg aria-hidden="true" viewBox="0 0 42 30" width="38"><path fill="none" stroke="currentColor" stroke-width="2" d="M1 7h8l4-6h14l4 6h10v22H1zM33 18a11 11 0 1 1-22 0 11 11 0 0 1 22 0Z"/></svg> ${h('card.take')}</button></div>
    <div id="flash" aria-hidden="true"></div></div>`
  )
  const alias = $('alias')
  const canvas = $('cardPreview')
  const button = $('camera')
  const flash = $('flash')
  if (matchMedia('(pointer: fine)').matches) alias.focus({ preventScroll: true })
  else $('close').focus({ preventScroll: true })
  let resources
  async function render() {
    const [badge, mark, texture, qr] = await resources
    const w = 1200,
      height = 750
    canvas.width = w
    canvas.height = height
    const c = canvas.getContext('2d')
    const tint = c.createLinearGradient(0, 0, w, height)
    tint.addColorStop(0, '#f2bfcd')
    tint.addColorStop(0.4, '#dfabbe')
    tint.addColorStop(1, '#995478')
    c.fillStyle = tint
    c.fillRect(0, 0, w, height)
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = 0.44
    c.drawImage(texture, 0, 0, w, height)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    c.strokeStyle = '#57163b'
    c.lineWidth = 3
    c.strokeRect(26, 26, 1148, 698)
    c.lineWidth = 10
    c.strokeRect(44, 44, 1112, 662)
    c.strokeStyle = '#b63c73'
    c.lineWidth = 3
    c.strokeRect(63, 63, 1074, 624)
    c.fillStyle = '#3b0d29'
    const badgeHeight = 108
    const badgeWidth = (badgeHeight * badge.naturalWidth) / badge.naturalHeight
    c.drawImage(badge, 83 + (181 - badgeWidth) / 2, 87, badgeWidth, badgeHeight)
    c.font = '74px VT323'
    c.fillText(copy('poster.issuer').toUpperCase(), 294, 151, 800)
    c.font = '34px VT323'
    c.fillText(copy('card.issue').toUpperCase(), 297, 196, 800)
    c.fillRect(88, 225, 1024, 3)
    c.font = '40px VT323'
    c.fillText(copy('card.alias').toUpperCase(), 89, 286, 600)
    c.fillRect(88, 440, 683, 3)
    c.font = '74px Fire'
    c.fillText(alias.value.trim(), 88, 410, 683)
    c.font = '39px VT323'
    c.fillText(copy('poster.act').toUpperCase(), 89, 523, 685)
    c.font = '34px VT323'
    c.fillText(
      copy('card.record') + ' · ' + copy('card.document') + ' ' + copy('poster.number'),
      89,
      596,
      680
    )
    c.fillText(copy('card.valid') + ' · ' + copy('card.site'), 89, 647, 680)
    c.fillStyle = '#57163b'
    c.fillRect(790, 327, 322, 322)
    c.fillStyle = '#b84078'
    c.fillRect(798, 335, 306, 306)
    c.drawImage(qr, 808, 345, 286, 286)
    c.fillStyle = '#fae2ea'
    c.fillRect(925, 462, 52, 52)
    const markHeight = (42 * mark.naturalHeight) / mark.naturalWidth
    c.drawImage(mark, 930, 488 - markHeight / 2, 42, markHeight)
  }
  const qr = document.createElement('canvas')
  resources = Promise.all([
    image(asset('authority')),
    image(asset('sinners')),
    image(asset('texture')),
    QRCode.toCanvas(qr, 'http://cyberangels.run', {
      errorCorrectionLevel: 'H',
      margin: 4,
      width: 286,
      color: { dark: '#28091b', light: '#fae2ea' },
    }).then(() => qr),
    document.fonts.load('74px Fire'),
    document.fonts.load('74px VT323'),
  ])
  alias.oninput = () => render().catch(() => {})
  button.onclick = async () => {
    await render()
    flash.animate([{ opacity: 0.86 }, { opacity: 0 }], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 220,
    })
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const download = document.createElement('a')
      download.download = 'cyberangels-hunter-card.png'
      download.href = url
      download.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    })
  }
  render()
    .then(() => {
      button.disabled = false
    })
    .catch(() => {
      button.textContent = copy('page.error')
    })
}
