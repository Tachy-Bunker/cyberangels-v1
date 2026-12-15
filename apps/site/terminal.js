import { $, clipCopy, config, copy, h, roman, send, shows, stamp, words } from './config.js'
import { newsletter } from './newsletter.js'

const channels = ['lobby', 'music']
const commands = [
  '/next',
  '/earthquakes',
  '/music',
  '/join',
  '/case',
  '/badge',
  '/help',
  '/?',
  '/mute',
  '/unmute',
]
const guests = ['/signup', '/login']
const recruits = ['/reset', '/logout']
const canonical = new Map([
  ['/nextshow', '/next'],
  ['/nextgig', '/next'],
])

function appendMusic(text, target) {
  for (const part of text.split(/(https:\/\/[^\s<>"']+)/gi)) {
    let link
    if (/^https:\/\//i.test(part)) {
      try {
        const url = new URL(part)
        if (url.protocol === 'https:' && !url.username && !url.password) {
          link = document.createElement('a')
          link.href = url.href
          link.rel = 'noopener noreferrer nofollow ugc'
          link.target = '_blank'
          link.textContent = part
        }
      } catch {}
    }
    target.append(link || document.createTextNode(part))
  }
}

function readMuted() {
  try {
    return new Set(JSON.parse(localStorage.getItem('hellnet.mutedNames') || '[]'))
  } catch {
    return new Set()
  }
}

export function terminal({ show, room, focus, active }) {
  room = channels.includes(room) ? room : 'lobby'
  show(
    copy('terminal.title'),
    `<div class="terminal chatdesk">
    <div class="rooms">${channels
      .map(
        (name) =>
          '<a href="#chat/' +
          name +
          '" aria-current="' +
          (room === name ? 'true' : 'false') +
          '">#' +
          name +
          '</a>'
      )
      .join('')}
      <a class="decrypt" href="#case">/case ↗</a></div>
    <div class="log-wrap"><div id="log" tabindex="0" role="log" aria-label="${h('terminal.messages')}"></div></div>
    <div id="radioStatus" role="status"></div>
    <div class="hint"><p id="prompt"></p><button id="completion" type="button" hidden></button></div>
    <form id="say" autocomplete="off" novalidate>
      <label><span id="sender"></span><input id="line" aria-label="${h('terminal.composer')}" maxlength="420" spellcheck="false" autocapitalize="off" autocomplete="off"></label>
      <button class="btn primary">${h('terminal.send')}</button>
    </form>
    <div id="radioNewsletter"></div>
  </div>`
  )
  newsletter($('radioNewsletter'), true)
  const log = $('log'),
    status = $('radioStatus'),
    input = $('line'),
    prompt = $('prompt')
  const complete = $('completion'),
    sender = $('sender'),
    form = $('say')
  const submit = form.querySelector('button')
  const muted = readMuted()
  let rows = [],
    nickname = null,
    guest = null,
    credentials = null,
    loading = false
  let older = false,
    newer = false,
    initialized = false,
    busy = false,
    prediction = '',
    disposed = false
  let focusId = focus && /^\d+$/.test(focus) ? Number(focus) : 0
  let initialFocus = focusId

  const help = () =>
    copy('terminal.help') + ' · ' + copy(nickname ? 'terminal.memberHelp' : 'terminal.guestHelp')
  function identify(name) {
    nickname = name || null
    if (credentials) return
    sender.textContent = (nickname || guest || copy('terminal.guest')) + ' >'
    input.type = 'text'
    input.autocomplete = 'off'
    input.placeholder = copy(nickname ? 'terminal.logged' : 'terminal.signup')
  }
  function applyMute() {
    try {
      localStorage.setItem('hellnet.mutedNames', JSON.stringify([...muted]))
    } catch {}
    render('stay')
  }
  function preview() {
    const mini = $('miniChat')
    mini.replaceChildren()
    const lines = rows.filter((m) => !muted.has(m.alias.toLowerCase())).slice(-3)
    for (const row of lines) {
      const line = document.createElement('div')
      line.textContent = row.alias + '> ' + row.message
      mini.append(line)
    }
    $('chat').href = '#chat/' + room
  }
  function addRow(row) {
    const message = document.createElement('p'),
      name = document.createElement('b')
    const anchor = document.createElement('a'),
      cp = document.createElement('button')
    const tools = document.createElement('span')
    message.id = 'message-' + row.id
    if (row.id === focusId) message.className = 'linked'
    name.textContent = '[' + stamp(row.stamp) + '] ' + row.alias + ' > '
    anchor.className = 'message-link'
    anchor.href = '#chat/' + room + '/' + row.id
    anchor.textContent = '↗'
    anchor.setAttribute('aria-label', copy('terminal.link'))
    anchor.title = copy('terminal.link')
    cp.type = 'button'
    cp.textContent = '⎘'
    cp.setAttribute('aria-label', copy('terminal.copy'))
    cp.title = copy('terminal.copy')
    cp.onclick = () =>
      clipCopy(row.message)
        .then(() => {
          status.textContent = copy('terminal.copied')
        })
        .catch(() => {
          status.textContent = copy('terminal.copyError')
        })
    tools.className = 'message-tools'
    tools.append(cp, anchor)
    message.append(tools, name)
    appendMusic(row.message, message)
    log.append(message)
  }
  function pagination(key, mode) {
    const button = document.createElement('button')
    button.className = 'page-chat'
    button.textContent = copy(key)
    button.onclick = () => read(mode)
    log.append(button)
  }
  function render(mode) {
    const atBottom = log.scrollHeight - log.clientHeight - log.scrollTop < 35
    const old = log.scrollTop
    const reference = [...log.querySelectorAll('p[id]')].find(
      (item) => item.offsetTop + item.offsetHeight >= old
    )
    const offset = reference ? reference.offsetTop - old : 0
    log.replaceChildren()
    if (older) pagination('terminal.older', 'before')
    const allowed = rows.filter((r) => !muted.has(r.alias.toLowerCase()))
    for (const entry of allowed) addRow(entry)
    if (!allowed.length) {
      const empty = document.createElement('p')
      empty.textContent = copy('terminal.prefix') + ' ' + copy('terminal.empty')
      log.append(empty)
    }
    if (newer) pagination('terminal.newer', 'after')
    if (mode === 'focus' && $('message-' + focusId)) {
      const target = $('message-' + focusId)
      log.scrollTop = target.offsetTop - log.clientHeight / 3
    } else if (mode === 'latest' || (mode === 'poll' && atBottom)) log.scrollTop = log.scrollHeight
    else if (reference && $(reference.id)) log.scrollTop = $(reference.id).offsetTop - offset
    else log.scrollTop = old
    preview()
  }
  function merge(group) {
    rows = [...new Map([...rows, ...group].map((row) => [row.id, row])).values()].sort((a, b) => a.id - b.id)
  }
  async function read(mode = 'poll') {
    if (loading || busy || disposed) return
    loading = true
    try {
      const query = { room }
      if (mode === 'before' && rows.length) query.before = rows[0].id
      if (mode === 'after' && rows.length) query.after = rows.at(-1).id
      if (mode === 'focus') query.focus = focusId
      const result = await send('chat', query)
      if (!active() || busy) return
      const authenticated = nickname !== result.nickname
      guest = result.guest || null
      identify(result.nickname)
      if (mode === 'before') {
        older = result.older
        merge(result.messages)
      } else if (mode === 'after') {
        newer = result.newer
        merge(result.messages)
      } else if (mode === 'poll' && rows.length) {
        const recent = result.messages
        // Reconcile edits in the current window without discarding earlier pages.
        const first = recent[0]?.id ?? 0
        if (!result.older || first <= (rows.at(-1)?.id ?? 0)) {
          rows = result.older ? rows.filter((r) => r.id < first) : []
          merge(recent)
          older = rows.length && rows[0].id < first ? older : result.older
        } else {
          newer = true
        }
      } else {
        older = result.older
        newer = result.newer
        rows = result.messages
      }
      initialized = true
      if (mode === 'focus' && !result.found) {
        initialFocus = 0
        focusId = 0
        status.textContent = copy('terminal.expired')
      } else if (status.dataset.offline || authenticated) {
        status.textContent = copy(nickname ? 'terminal.prompt' : 'terminal.returning')
      }
      delete status.dataset.offline
      render(mode)
    } catch (error) {
      if (active()) {
        status.textContent = error.message
        status.dataset.offline = 'yes'
      }
    } finally {
      loading = false
    }
  }
  log.addEventListener(
    'scroll',
    () => {
      if (older && !loading && log.scrollTop <= 6) read('before')
    },
    { passive: true }
  )
  function hint() {
    prediction = ''
    complete.hidden = true
    if (credentials) {
      prompt.textContent = copy('terminal.masked')
      return
    }
    const match = input.value.toLowerCase().match(/^\/[^\s]*/)
    const plain = copy('terminal.' + room)
    if (!match) {
      prompt.textContent = plain
      return
    }
    const options = [...(nickname ? recruits : guests), ...commands]
    const typed = match[0]
    const suggestion = options.includes(typed) ? typed : options.find((cmd) => cmd.startsWith(typed))
    if (!suggestion) {
      prompt.textContent = plain
      return
    }
    const desc = config.hints[suggestion.slice(1)]
    prompt.textContent = desc ? suggestion + ' · ' + desc : plain
    if (suggestion !== typed && !/\s/.test(input.value)) {
      prediction = suggestion
      complete.textContent = suggestion + ' · ' + copy('terminal.complete')
      complete.hidden = false
    }
  }
  function parse() {
    if (!credentials) {
      const match = input.value.match(/^\s*\/(signup|login)\s+(\S+)\s+(.*)$/i)
      if (match) {
        const [, cmd, name, password] = match
        credentials = { cmd: cmd.toLowerCase(), nickname: name }
        input.type = 'password'
        input.autocomplete = credentials.cmd === 'signup' ? 'new-password' : 'current-password'
        input.value = password
        input.placeholder = copy('terminal.password')
        sender.textContent = '/' + credentials.cmd + ' ' + name + ' >'
        submit.textContent = copy(credentials.cmd === 'signup' ? 'terminal.create' : 'terminal.login')
      }
    }
    hint()
  }
  function cancel() {
    const previous = credentials
    credentials = null
    input.value = ''
    identify(nickname)
    submit.textContent = copy('terminal.send')
    hint()
    return previous
  }
  function fillSuggestion() {
    input.value = prediction + ' '
    input.focus()
    hint()
  }
  complete.onclick = fillSuggestion
  input.addEventListener('input', parse)
  input.addEventListener('keydown', (event) => {
    if (prediction && !event.shiftKey && (event.key === 'Tab' || event.key === ' ')) {
      event.preventDefault()
      fillSuggestion()
    } else if (credentials && (event.key === 'Escape' || (!input.value && event.key === 'Backspace'))) {
      event.preventDefault()
      event.stopPropagation()
      const previous = cancel()
      if (event.key === 'Backspace') input.value = '/' + previous.cmd + ' ' + previous.nickname
      hint()
    }
  })
  async function command(payload, text) {
    if (busy) return
    busy = true
    submit.disabled = true
    input.disabled = true
    try {
      const result = await send('chat', { ...payload, room })
      if (!active()) return
      guest = result.guest || null
      identify(result.nickname)
      initialFocus = 0
      focusId = 0
      rows = result.messages
      older = result.older
      newer = false
      render('latest')
      status.textContent = text || words('terminal.success', { name: nickname })
    } catch (error) {
      if (active()) status.textContent = error.message
    } finally {
      submit.disabled = false
      input.disabled = false
      busy = false
      if (active()) input.focus()
    }
  }
  async function dispatch(cmd) {
    status.textContent = copy('sightings.checking')
    const label = (key) => copy('terminal.prefix') + ' ' + copy(key)
    const link = (parent, href, key) => {
      const a = document.createElement('a')
      a.href = href
      a.rel = 'noopener noreferrer'
      a.target = '_blank'
      a.textContent = copy(key)
      parent.append(' · ', a)
    }
    try {
      const data = await shows()
      if (cmd === '/music') {
        status.textContent = label(data.musicUrl ? 'sightings.music' : 'sightings.unreleased')
        if (data.musicUrl?.startsWith('https://')) link(status, data.musicUrl, 'sightings.listen')
        return
      }
      const next = cmd === '/next'
      const upcoming = next ? data.shows.filter((s) => s.stamp * 1000 >= Date.now()).slice(0, 1) : data.shows
      status.textContent = label(
        upcoming.length ? (next ? 'sightings.next' : 'sightings.all') : 'sightings.none'
      )
      for (const s of upcoming) {
        const row = document.createElement('div')
        row.textContent =
          s.when.replace('T', ' ') + ' · ' + s.city + ' / ' + s.venue + (next ? ' · ' + s.zone : '')
        if (s.url.startsWith('https://')) link(row, s.url, 'sightings.tickets')
        link(row, 'calendar.php?id=' + encodeURIComponent(s.uid), 'page.calendar')
        status.append(row)
      }
      if (upcoming.length > 1) link(status, 'calendar.php', 'sightings.full')
    } catch {
      status.textContent = label('sightings.offline')
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    if (busy) return
    parse()
    if (credentials) {
      const password = input.value
      const auth = cancel()
      if (nickname) {
        status.textContent = copy('terminal.already')
        return
      }
      return command({ ...auth, password })
    }
    const line = input.value.trim()
    if (!line) return
    input.value = ''
    hint()
    if (!line.startsWith('/')) {
      command({ cmd: 'say', message: line }, copy('terminal.sent'))
      return
    }
    let [cmd, argument] = line.toLowerCase().split(/\s+/)
    cmd = canonical.get(cmd) ?? cmd
    const channel = argument?.replace(/^#/, '')
    if (['/next', '/earthquakes', '/music'].includes(cmd)) return dispatch(cmd)
    if (cmd === '/case' || cmd === '/badge') {
      location.hash = cmd.slice(1)
      return
    }
    if (cmd === '/join' && channels.includes(channel)) {
      location.hash = 'chat/' + channel
      return
    }
    if (cmd === '/reset' && nickname && confirm(words('terminal.reset', { name: nickname })))
      return command({ cmd: 'reset', confirm: nickname }, copy('terminal.deleted'))
    if (cmd === '/logout' && nickname) return command({ cmd: 'logout' }, copy('terminal.bye'))
    if (cmd === '/mute' && argument) {
      muted.add(argument)
      applyMute()
      status.textContent = copy('terminal.muted')
      return
    }
    if (cmd === '/unmute') {
      muted.clear()
      applyMute()
      status.textContent = copy('terminal.unmute')
      return
    }
    status.textContent = help()
  }

  identify(null)
  hint()
  status.textContent = copy('terminal.returning')
  read(focusId ? 'focus' : 'latest')
  const interval = setInterval(() => {
    if (!document.hidden && !initialFocus) read(newer ? 'after' : initialized ? 'poll' : 'latest')
  }, 5500)
  return () => {
    disposed = true
    clearInterval(interval)
    if (initialized) $('tube').classList.add('peek')
  }
}
