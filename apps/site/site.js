import { $, asset, config, copy, esc, h, isFile, offsets, readConfig, roman, send, shows } from './config.js'
import { receiver, sparks } from './receiver.js'
import { terminal } from './terminal.js'
import { newsletter } from './newsletter.js'
import { application } from './card.js'

const modal = $('modal')
let release = () => {},
  routeVersion = 0,
  returnFocus = null,
  photo = 0,
  alert = 0
const tuned = new Set()
try {
  for (const index of JSON.parse(sessionStorage.getItem('hellnet.tuned') || '[]'))
    if (Number.isInteger(index) && index >= 0 && index < roman.length) tuned.add(index)
} catch {
  /* The case still works when browser storage is disabled. */
}

function show(title, html) {
  $('modalName').textContent = title
  $('body').innerHTML = html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function inside(title, html) {
  show(title, '<section class="read">' + html + '</section>')
}
function link(path, key, button = false) {
  return '<a ' + (button ? 'class="btn" ' : '') + 'href="' + path + '">' + h(key) + '</a>'
}
function heading(key) {
  return '<h2>' + h(key) + '</h2>'
}
function paragraph(key) {
  return '<p>' + h(key) + '</p>'
}

function recover(index) {
  if (tuned.has(index)) return
  tuned.add(index)
  try {
    sessionStorage.setItem('hellnet.tuned', JSON.stringify([...tuned]))
  } catch {}
}
function gallery() {
  const sources = ['group', 'motion', 'circle']
  inside(
    copy('page.gallery'),
    `<img class="photo" src="${asset(sources[photo])}" alt="${h('page.photoAlt')}">
      <div class="row"><button id="prev" class="btn">${h('page.previous')}</button>
      ${roman[photo]} / III <button id="next" class="btn">${h('page.next')}</button></div>`
  )
  $('prev').onclick = () => {
    photo = (photo + 2) % 3
    gallery()
    $('prev').focus()
  }
  $('next').onclick = () => {
    photo = (photo + 1) % 3
    gallery()
    $('next').focus()
  }
}
function fileIndex() {
  inside(
    copy('page.files'),
    '<div class="suspects">' +
      config.artists
        .map(
          (artist, i) =>
            `<a href="#signal/${roman[i]}"><img src="${artist.portrait}" alt="" style="object-position:${artist.position} center">
      <span class="pin"><i></i> ${roman[i]} · ${esc(artist.name)}</span></a>`
        )
        .join('') +
      '</div>' +
      '<p>' +
      link('#case', 'puzzle.decode') +
      '</p>'
  )
}
function file(i) {
  const a = config.artists[i]
  recover(i)
  show(
    roman[i] + ' · ' + copy('page.wanted'),
    `<div class="record">
    <img alt="" src="${a.portrait}" style="object-position:${a.position} center">
    <div class="read"><small class="red">${h('page.charge')} · ${esc(a.charge)}</small>
    <h2>${esc(a.name)}</h2><p>${esc(a.genres)}</p><p id="bio">${esc(a.bio)}</p>
    <button id="lang" class="btn">${h('page.readFrench')}</button>
    <p class="trace">RX ${toRoman(offsets[i])} / ${esc(a.trace)}</p>
    <video class="crt" src="${a.clip}" controls muted loop playsinline preload="metadata"></video>
    <p>${link('#case', 'puzzle.decode')} ${tuned.size === 4 ? link('#report', 'puzzle.unseal') : ''}</p>
    </div></div>`
  )
  $('lang').onclick = () => {
    const fr = $('bio').lang !== 'fr'
    $('bio').lang = fr ? 'fr' : 'en'
    $('bio').textContent = fr ? a.fr : a.bio
    $('lang').textContent = copy(fr ? 'page.readEnglish' : 'page.readFrench')
  }
}
function toRoman(value) {
  const numbers = { 3: 'III', 6: 'VI', 8: 'VIII', 9: 'IX' }
  return numbers[value]
}
function caseFile(version) {
  const clues = config.artists
    .map(
      (artist, i) =>
        `<a href="#signal/${roman[i]}" class="trace">${roman[i]} · ${
          tuned.has(i) ? 'RX ' + toRoman(offsets[i]) + ' / ' + esc(artist.trace) : h('puzzle.missing')
        }</a>`
    )
    .reverse()
    .join('')
  inside(
    copy('puzzle.title'),
    `<small>${h('puzzle.kicker')}</small>${heading('puzzle.header')}${paragraph('puzzle.instructions')}
    <div id="traces">${clues}</div><form id="decode"><label for="answer">${h('puzzle.field')}</label>
    <div class="row"><input id="answer" required maxlength="40" autocomplete="off" spellcheck="false">
    <button class="btn primary">${h('puzzle.action')}</button></div></form><p id="verdict" role="status"></p><div id="reward"></div>`
  )
  let playback
  release = () => {
    if (playback) URL.revokeObjectURL(playback)
  }
  $('decode').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const button = form.querySelector('button')
    const answer = $('answer').value
    button.disabled = true
    try {
      const result = await send('puzzle', { answer })
      if (version !== routeVersion) return
      form.hidden = true
      $('verdict').textContent = result.title
      $('reward').textContent = result.note
      if (result.media) {
        const media = await send('puzzle', { answer, media: true }, true)
        if (version !== routeVersion) return
        const player = document.createElement(media.type.startsWith('audio/') ? 'audio' : 'video')
        playback = URL.createObjectURL(media)
        player.controls = player.playsInline = true
        player.src = playback
        $('reward').append(player)
      }
    } catch (error) {
      if (version === routeVersion) {
        $('verdict').textContent = error.message
        form.hidden = false
        button.disabled = false
      }
    }
  }
}

function booking(showNewsletter) {
  inside(
    copy('booking.contact'),
    `<div class="paper booking-slip"><small>${h('booking.label')}</small>
      ${heading('booking.contact')}${paragraph('booking.note')}
      <a class="btn primary" href="mailto:${h('booking.email')}?subject=${encodeURIComponent(copy('booking.subject'))}">${h('booking.email')} ↗</a>
    </div>${showNewsletter ? '<div id="newsletterRoute"></div>' : ''}`
  )
  if (showNewsletter) newsletter($('newsletterRoute'))
}

async function dates(version) {
  const { sightings } = config
  inside(
    sightings.title,
    `<div class="warrant-note">
      <img src="${asset('cinder')}" alt="">
      <span>${h('poster.warrant')} · ${h('poster.number')}<br>
      ${h('poster.reward')} · ${h('poster.price')} ${h('poster.coin')}</span>
    </div>${heading('sightings.header')}${paragraph('poster.notice')}${paragraph('poster.currency')}
    ${paragraph('sightings.intro')}
    <div class="row">${link('calendar.php', 'sightings.calendar', true)} ${link('#nw', 'sightings.enlist', true)}</div>
    <div id="dates"><p>${h('sightings.none')}</p></div>`
  )
  if (isFile) return
  try {
    const { shows: events } = await shows()
    if (version !== routeVersion || !events.length) return
    $('dates').replaceChildren()
    for (const event of events) {
      const section = document.createElement('section')
      section.className = 'date'
      const when = document.createElement('small')
      const where = document.createElement('h3')
      when.textContent = event.when.replace('T', ' · ') + ' ' + event.zone
      where.textContent = event.city + ' / ' + event.venue
      section.append(when, where)
      section.insertAdjacentHTML(
        'beforeend',
        link('calendar.php?id=' + encodeURIComponent(event.uid), 'sightings.add', true)
      )
      if (event.url.startsWith('https://'))
        section.insertAdjacentHTML('beforeend', link(esc(event.url), 'sightings.tickets', true))
      $('dates').append(section)
    }
  } catch {
    if (version === routeVersion) $('dates').textContent = copy('page.error')
  }
}

function closeRoute() {
  history.replaceState(null, '', location.pathname + location.search)
  navigate()
}
function navigate() {
  const version = ++routeVersion
  const [route, argument, id] = location.hash.slice(1).split('/')
  release()
  release = () => {}
  if (!route) {
    if (modal.open) modal.close()
    $('body').replaceChildren()
    returnFocus?.focus?.({ preventScroll: true })
    returnFocus = null
    return
  }
  if (!modal.open) returnFocus = document.activeElement
  if (route === 'chat') {
    release = terminal({ show, room: argument, focus: id, active: () => version === routeVersion })
  } else if (route === 'earthquakes' || route === 'sightings') dates(version)
  else if (route === 'booking' || route === 'bk' || route === 'nw-bk') booking(route === 'nw-bk')
  else if (route === 'nw') {
    inside(copy('newsletter.title'), '<div id="newsletterRoute"></div>')
    newsletter($('newsletterRoute'))
  } else if (route === 'badge') application(show)
  else if (route === 'case') caseFile(version)
  else if (route === 'report') {
    inside(
      copy('puzzle.report'),
      tuned.size < 4
        ? paragraph('radio.sealed') + link('#files', 'page.files', true)
        : heading('puzzle.heading') + paragraph('puzzle.note') + link('#case', 'puzzle.decode', true)
    )
  } else if (route === 'files') fileIndex()
  else if (route === 'signal' && roman.includes(argument)) file(roman.indexOf(argument))
  else if (route === 'evidence') gallery()
  else if (route === 'tape') {
    inside(
      copy('page.watch'),
      '<video controls playsinline preload="metadata" src="' +
        asset('film') +
        '"></video>' +
        paragraph('page.tape')
    )
  } else if (route === 'credits') {
    inside(
      copy('credits.title'),
      heading('credits.heading') +
        ['band', 'photo', 'scene', 'stock', 'fonts', 'privacy']
          .map((key) => paragraph('credits.' + key))
          .join('') +
        link('#evidence', 'credits.original', true)
    )
  } else if (modal.open) closeRoute()
}
$('close').onclick = closeRoute
modal.addEventListener('cancel', (event) => {
  event.preventDefault()
  closeRoute()
})
modal.addEventListener('click', (event) => {
  if (event.target === modal) closeRoute()
})
addEventListener('hashchange', navigate)

async function start() {
  await readConfig()
  const portrait = matchMedia('(max-aspect-ratio: 1/1)')
  function layout() {
    $('scene').classList.toggle('portrait', portrait.matches)
    $('sceneArt').src = asset(portrait.matches ? 'tall' : 'wide')
  }
  $('contactEmail').href =
    'mailto:' + copy('booking.email') + '?subject=' + encodeURIComponent(copy('booking.subject'))
  portrait.addEventListener('change', layout)
  layout()
  document.documentElement.style.setProperty('--stone', 'url("' + asset('texture') + '")')
  $('porchTitle').textContent =
    copy('poster.act') + ' · ' + copy('poster.line') + ' ' + copy('poster.headline')
  $('miniAlert').textContent = config.splash[alert]
  setInterval(() => {
    if (!document.hidden && !modal.open)
      $('miniAlert').textContent = config.splash[++alert % config.splash.length]
  }, 7800)
  receiver(recover)
  sparks(portrait)
  navigate()
}
start()
