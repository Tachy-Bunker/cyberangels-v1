import sealSource from '../../brand/cyberangels.svg'
import { terminal } from './terminal.js'
import artists from '../artists.json'

const $ = (id) => document.getElementById(id)
const modal = $('modal')
function show(title, html) {
  $('modalName').textContent = title
  $('body').innerHTML = html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
$('close').onclick = () => modal.close()
modal.onclick = (event) => {
  if (event.target === modal) modal.close()
}
modal.onclose = () => $('body').replaceChildren()
$('watch').onclick = () =>
  show(
    'Intercept 01 · zombyKlr',
    '<video class="film" controls autoplay playsinline src="media/transmission.mp4"></video><div class="controls mono">Recovered tape · performance test</div>'
  )
let photo = 0
function gallery() {
  show(
    'Group photography · Karakht',
    '<img class="photo" alt="The four Dark Sinners at night" src="media/' +
      [713, 716, 718][photo] +
      '.webp"><div class="controls mono"><button id="prev" class="btn">← Prev</button>0' +
      (photo + 1) +
      ' / 03<button id="next" class="btn">Next →</button></div>'
  )
  $('prev').onclick = () => {
    photo = (photo + 2) % 3
    gallery()
  }
  $('next').onclick = () => {
    photo = (photo + 1) % 3
    gallery()
  }
}
$('evidence').onclick = gallery
const alerts = PUBLIC_ALERTS
let active = 0
$('nextAlert').onclick = () => ($('alertText').textContent = alerts[++active % alerts.length])
const tuned = new Set()
let audio,
  enabled = false
function ping(index) {
  if (!enabled) return
  const t = audio.currentTime
  const freq = [65.41, 77.78, 98, 123.47][index]
  for (const [ratio, delay] of [
    [1, 0],
    [2, 0.08],
    [3, 0.19],
    [4, 0.3],
  ]) {
    const o = audio.createOscillator(),
      gain = audio.createGain()
    o.type = ratio === 1 ? 'triangle' : 'sine'
    o.frequency.value = freq * ratio
    gain.gain.setValueAtTime(0.0001, t + delay)
    gain.gain.exponentialRampToValueAtTime(0.07 / Math.sqrt(ratio), t + delay + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.75)
    o.connect(gain)
    gain.connect(audio.destination)
    o.start(t + delay)
    o.stop(t + delay + 0.8)
  }
}
$('sound').onclick = async () => {
  audio ??= new AudioContext()
  enabled = !enabled
  $('sound').setAttribute('aria-pressed', String(enabled))
  $('sound').querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off'
  if (enabled) {
    await audio.resume()
    ping(0)
  } else await audio.suspend()
}
function unlock() {
  if (tuned.size < 4) {
    $('hint').textContent =
      'Still missing signal ' +
      [0, 1, 2, 3]
        .filter((i) => !tuned.has(i))
        .map((i) => '0' + (i + 1))
        .join(' / ') +
      '.'
    const next = document.querySelector('.station:not(.found)')
    next?.focus()
    return
  }
  const note = SEALED_REPORT
  show(
    'Unsealed · Internal correspondence',
    '<div class="read"><small class="red">All four signals received</small><h2>For our eyes only</h2><p id="report"></p><button id="case" class="btn">Decode the hidden tape →</button><form id="badge"><label for="alias" class="mono">Your bounty hunter alias</label><div class="row"><input id="alias" maxlength="24" autocomplete="off" required placeholder="Night rider"><button class="btn primary">Print badge ↓</button></div></form><small>Generated on this device. No signup required.</small></div>'
  )
  $('report').textContent = note
  $('case').onclick = () => openPuzzle()
  $('badge').onsubmit = async (e) => {
    e.preventDefault()
    const alias = $('alias').value.trim()
    if (!alias) return
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 720
    const c = canvas.getContext('2d')
    const seal = new Image()
    seal.src = sealSource
    await Promise.all([seal.decode(), document.fonts.load('96px Fire')])
    c.fillStyle = '#160c08'
    c.fillRect(0, 0, 1200, 720)
    c.strokeStyle = '#ff492b'
    c.lineWidth = 4
    c.strokeRect(32, 32, 1136, 656)
    c.strokeRect(42, 42, 1116, 636)
    c.drawImage(seal, 80, 78, 228, 132)
    c.fillStyle = '#f1e7cf'
    c.font = '400 86px VT323'
    c.fillText('CYBERANGELS', 365, 155)
    c.fillStyle = '#ff6347'
    c.font = '800 32px VT323'
    c.fillText('HELL POLICE    /    BOUNTY HUNTER', 365, 208)
    c.fillRect(84, 266, 1032, 4)
    c.textAlign = 'center'
    c.font = '114px Fire'
    c.fillStyle = '#f1e7cf'
    c.fillText(alias, 600, 441, 1020)
    c.font = '700 31px VT323'
    c.fillText('FOUR SIGNALS RECOVERED     ✦     WARRANT 001', 600, 530, 1020)
    c.fillStyle = '#ff6347'
    c.font = '700 25px VT323'
    c.fillText('TALES OF THE DARK SINNERS    /    CYBERANGELS.RUN', 600, 630)
    const a = document.createElement('a')
    a.download = 'Hellnet-bounty-badge.png'
    a.href = canvas.toDataURL()
    a.click()
  }
}
$('sealed').onclick = unlock
const traces = ['Under review.', 'Return to the surface.', 'Suspect erased our tape.', 'All units, over.']
const channels = [artists[0], artists[3], artists[2], artists[1]]
channels.forEach((a, i) => {
  const mark = document.createElement('button'),
    button = document.createElement('button')
  const number = '0' + (i + 1),
    mhz = ['66.6', '73.3', '88.8', '99.9'][i]
  mark.className = 'signal'
  mark.innerHTML = '<span>' + number + '</span>'
  mark.setAttribute('aria-label', 'Open signal ' + number + ' · ' + a.name)
  button.className = 'station file'
  button.dataset.clue = mhz + ' MHz / ' + traces[i]
  button.setAttribute('aria-label', 'Tune ' + mhz + ' MHz · ' + a.name)
  const bars = Array.from({ length: 43 }, (_, j) => {
    const amp = 1 + Math.abs(Math.sin(j * 0.29 + i * 9) * Math.cos(j * 2.7 + i) * Math.sin(j * 0.075)) * 13
    return 'M' + (j * 4 + 1) + ' ' + (15 - amp) + 'v' + amp * 2
  }).join('')
  button.innerHTML =
    '<svg viewBox="0 0 170 30" aria-hidden="true"><path stroke="currentColor" stroke-width="2" d="' +
    bars +
    '"/></svg><small>' +
    number +
    ' · ' +
    mhz +
    ' MHz</small>'
  for (const el of [mark, button]) {
    function highlight(on) {
      mark.classList.toggle('on', on)
      button.classList.toggle('on', on)
      $('landscape').classList.toggle('live', on)
      button.querySelector('small').textContent = on || tuned.has(i) ? a.name : number + ' · ' + mhz + ' MHz'
    }
    el.onpointerenter = el.onfocus = () => highlight(true)
    el.onpointerleave = el.onblur = () => highlight(false)
  }
  function openFile() {
    tuned.add(i)
    ping(i)
    mark.classList.add('found')
    button.classList.add('found')
    $('count').textContent = tuned.size === 4 ? 'Unseal ↗' : tuned.size + ' / 4'
    if (tuned.size === 4) {
      $('hint').textContent = 'Report unlocked. Collect your bounty badge.'
      $('sealed').classList.add('ready')
      $('sealed').setAttribute('aria-label', 'Unseal report and collect badge')
    }

    show(
      'Signal 0' + (i + 1) + ' · At large',
      '<div class="record"><img style="object-position:' +
        a.position +
        ' center" src="media/artist/' +
        a.id +
        '.webp" alt="' +
        a.name +
        ' performing"><div class="read"><small class="red">Charge · ' +
        a.charge +
        '</small><h2>' +
        a.name +
        '</h2><small>' +
        a.genres +
        '</small><p id="bio">' +
        a.bio +
        '</p><button class="link" id="lang">Lire en français</button><div class="trace">RX ' +
        mhz +
        ' MHz / ' +
        traces[i] +
        '</div><video class="crt" controls muted loop playsinline src="media/artist/' +
        a.id +
        '.mp4"></video></div></div>'
    )
    if (tuned.size === 4) {
      const report = document.createElement('button')
      report.className = 'btn primary'
      report.textContent = 'Unseal our report ↗'
      report.onclick = unlock
      document.querySelector('.record .read').append(report)
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document
        .querySelector('.crt')
        .play()
        .catch(() => {})
    $('lang').onclick = () => {
      const fr = $('bio').lang !== 'fr'
      $('bio').lang = fr ? 'fr' : 'en'
      $('bio').textContent = fr ? a.fr : a.bio
      $('lang').textContent = fr ? 'Read in English' : 'Lire en français'
    }
  }
  button.onclick = openFile
  mark.onclick = openFile
  $('files').append(button)
  $('signals').append(mark)
})
const scene = $('landscape')
function locate() {
  const w = scene.offsetWidth,
    h = scene.offsetHeight
  const ratio = Math.max(w / 1860, h / 846)
  const origin = parseFloat(getComputedStyle(scene).backgroundPositionX) / 100
  const offset = (w - 1860 * ratio) * origin
  const positions = [
    [1101, 332],
    [1252, 319],
    [1405, 290],
    [1546, 278],
  ]
  Array.from($('signals').children).forEach((el, i) => {
    const [x, y] = positions[i]
    el.style.left = offset + x * ratio + 'px'
    el.style.top =
      Math.max(26, (h - 846 * ratio) / 2 + y * ratio - Math.min(60, Math.max(29, ratio * 70))) + 'px'
  })
}
new ResizeObserver(locate).observe(scene)
locate()
$('credits').onclick = () =>
  show(
    'Evidence log · credits',
    '<div class="read"><h2>Case credits</h2><p>We filed this warrant for Tales of the Dark Sinners, a live darksynth ensemble of zombyKlr, DuskDriver.xo, HYSTEN and Tachy Bunker.</p><p>Our road reconstruction uses AI artwork based on Karakht’s group photography. Artist photographs and CRT footage courtesy of the collective.</p><p>Firebunker by <a href="https://granderutai.github.io/">Grander</a> for Exomusica. VT323 is distributed under the SIL Open Font License.</p><button class="btn" id="proof">See the original photos</button></div>'
  )
$('body').addEventListener('click', (e) => {
  if (e.target.id === 'proof') gallery()
})
$('booking').onclick = () => show('Venue liaison · Booking', $('promoters').innerHTML)
$('join').onclick = () => {
  show('Hellnet · Bounty roster', $('recruit').innerHTML)
  $('signup').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget,
      send = form.querySelector('.btn'),
      result = form.querySelector('#result')
    send.disabled = true
    try {
      if (location.protocol === 'file:') throw Error()
      const res = await fetch('api.php?action=subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: $('email').value, consent: true }),
      })
      if (!res.ok || !(await res.json()).ok) throw Error()
      form.reset()
      result.textContent = 'Check your inbox for a confirmation link if you’re new to Hellnet.'
    } catch {
      result.textContent = 'Signup is offline. Please try again later or email darksynth@cyberangels.run.'
    } finally {
      send.disabled = false
    }
  }
}
$('sightings').onclick = async () => {
  show(
    'Hellnet · Sightings',
    '<div class="read"><small class="red">Earthquake forecast</small><h2>Live shows</h2><p><a href="calendar.php">Subscribe to our show calendar · ICS</a></p><div id="dates"><p>No sightings confirmed. We’ll send the next coordinates to our recruits.</p></div><button id="enlist" class="btn primary">Join the hunt ↗</button></div>'
  )
  $('enlist').onclick = $('join').onclick
  const dates = $('dates')
  if (location.protocol === 'file:') return
  try {
    const data = await fetch('api.php?action=shows').then((r) => r.json())
    for (const [i, s] of data.shows.entries()) {
      if (!i) dates.replaceChildren()
      const row = document.createElement('div')
      row.className = 'date'
      const when = document.createElement('small'),
        where = document.createElement('h3')
      when.textContent = s.when.replace('T', ' · ') + ' ' + s.zone
      where.textContent = s.city + ' / ' + s.venue
      const calendar = document.createElement('a')
      calendar.href = 'calendar.php?id=' + encodeURIComponent(s.uid)
      calendar.textContent = 'Add to calendar'
      row.append(when, where, calendar)
      if (s.url.startsWith('https://')) {
        const a = document.createElement('a')
        a.href = s.url
        a.textContent = 'Tickets ↗'
        row.append(a)
      }
      dates.append(row)
    }
  } catch {
    dates.textContent = 'Signal lost. Try again later.'
  }
}

const openPuzzle = terminal(show, tuned, unlock)
