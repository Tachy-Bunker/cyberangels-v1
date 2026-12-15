import ink from '../../brand/ink.png'
import { $, asset, config, copy, esc, h, isFile, readConfig, roman, shows } from './config.js'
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

function show(title, html, rss = false) {
  $('modalRss').hidden = !rss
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
      '</div>'
  )
}
function file(i) {
  const a = config.artists[i]
  show(
    roman[i] + ' · ' + copy('page.wanted'),
    `<div class="record">
    <img alt="" src="${a.portrait}" style="object-position:${a.position} center">
    <div class="read"><small class="red">${h('page.charge')} · ${esc(a.charge)}</small>
    <h2>${esc(a.name)}</h2><p>${esc(a.genres)}</p><p id="bio">${esc(a.bio)}</p>
    <button id="lang" class="btn">${h('page.readFrench')}</button>
    <video class="crt" src="${a.clip}" controls muted loop playsinline preload="metadata"></video>
    </div></div>`
  )
  $('lang').onclick = () => {
    const fr = $('bio').lang !== 'fr'
    $('bio').lang = fr ? 'fr' : 'en'
    $('bio').textContent = fr ? a.fr : a.bio
    $('lang').textContent = copy(fr ? 'page.readEnglish' : 'page.readFrench')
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
    show(copy('newsletter.title'), '<div class="read" id="newsletterRoute"></div>', true)
    newsletter($('newsletterRoute'), { header: false })
  } else if (route === 'badge') application(show)
  else if (route === 'files') fileIndex()
  else if (route === 'signal' && roman.includes(argument)) file(roman.indexOf(argument))
  else if (route === 'evidence') gallery()
  else if (route === 'credits') {
    inside(
      copy('credits.title'),
      heading('credits.heading') +
        ['band', 'photo', 'scene', 'stock', 'fonts', 'privacy']
          .map((key) => paragraph('credits.' + key))
          .join('') +
        link('#evidence', 'credits.original', true)
    )
  } else closeRoute()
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
  const portrait = matchMedia('(max-width: 760px)')
  function layout() {
    $('sceneArt').src = asset(portrait.matches ? 'tall' : 'wide')
  }
  $('contactEmail').href =
    'mailto:' + copy('booking.email') + '?subject=' + encodeURIComponent(copy('booking.subject'))
  portrait.addEventListener('change', layout)
  layout()
  document.documentElement.style.setProperty('--stone', 'url("' + asset('texture') + '")')
  const style = document.documentElement.style
  style.setProperty('--ink-print', 'url("' + ink + '")')
  style.setProperty('--air', 'url("' + asset('wide') + '")')
  $('miniAlert').textContent = config.splash[alert]
  setInterval(() => {
    if (!document.hidden && !modal.open)
      $('miniAlert').textContent = config.splash[++alert % config.splash.length]
  }, 7800)
  receiver()
  sparks(portrait)
  navigate()
}
start()
