const $ = (id) => document.getElementById(id)
const channels = ['lobby', 'music', 'shows', 'theories']
const prompts = [
  'Tell us what brought you to Hellnet.',
  'Trade darksynth finds. Paste an HTTPS music link.',
  'File a report from the last show.',
  'Compare clues. Leave the final passphrase off the air.',
]
async function send(action, payload, media = false) {
  if (location.protocol === 'file:') throw Error('Offline archive. Start the PHP edition to connect.')
  const r = await fetch('api.php?action=' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!r.ok) throw Error((await r.json()).error || 'Transmission failed.')
  return media ? r.blob() : r.json()
}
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
function storage(key, initial) {
  try {
    const v = localStorage.getItem('hellnet.' + key) || initial
    localStorage.setItem('hellnet.' + key, v)
    return v
  } catch {
    return initial
  }
}
export function terminal(show, tuned, unlock) {
  let room = 'lobby',
    timer,
    asset,
    run = 0
  function reset() {
    run++
    clearInterval(timer)
    if (asset) {
      URL.revokeObjectURL(asset)
      asset = null
    }
  }
  $('modal').addEventListener('close', reset)
  function puzzle() {
    reset()
    const active = run
    show(
      'Property room / Tape 00',
      '<div class="read terminal"><small>DECRYPT / HIGH → LOW</small><h2>The missing reel</h2><p>We logged a sentence on every artist’s CRT file. Read the frequencies from highest to lowest. In each RX sentence, the digit after the decimal tells you where to start. Count letters from 1, skip spaces and punctuation, and take two letters.</p><div id="traces"></div><form id="decode"><label for="answer">Eight-letter passphrase</label><div class="row"><input id="answer" required maxlength="40" autocomplete="off" spellcheck="false"><button class="btn primary">Decrypt</button></div></form><p id="verdict" role="status"></p><div id="reward"></div></div>'
    )
    for (const i of [3, 2, 1, 0]) {
      const row = document.createElement('button')
      row.className = 'trace'
      row.textContent = tuned.has(i)
        ? $('files').children[i].dataset.clue
        : '0' + (i + 1) + ' / Signal missing. Tune in →'
      row.onclick = () => $('files').children[i].click()
      $('traces').append(row)
    }
    $('decode').onsubmit = async (e) => {
      e.preventDefault()
      const answer = $('answer').value
      const verdict = $('verdict'),
        reward = $('reward'),
        form = e.target
      form.querySelector('button').disabled = true
      try {
        const info = await send('puzzle', { answer })
        if (active !== run) return
        verdict.textContent = info.title
        form.hidden = true
        const p = document.createElement('p')
        p.textContent = info.note
        reward.append(p)
        if (info.media) {
          const blob = await send('puzzle', { answer, media: true }, true)
          if (active !== run) return
          const player = document.createElement(blob.type.startsWith('audio/') ? 'audio' : 'video')
          asset = URL.createObjectURL(blob)
          player.controls = true
          player.playsInline = true
          player.src = asset
          player.className = 'film'
          reward.append(player)
        }
        reward.scrollIntoView({ block: 'nearest' })
      } catch (err) {
        verdict.textContent = err.message
        form.querySelector('button').disabled = false
      }
    }
  }
  $('chat').onclick = () => {
    reset()
    const active = run
    show(
      'Hell Police · Public radio',
      '<div class="terminal chatdesk"><div class="rooms" id="rooms"></div><div class="statusline"><span id="prompt"></span><button id="decrypt">/case ↗</button></div><div id="log" tabindex="0" role="log" aria-label="Recent messages"></div><div id="radioStatus" role="status"></div><form id="say" autocomplete="off"><label><span id="sender">Guest &gt;</span><input id="line" aria-label="Radio message or command" required maxlength="420" placeholder="/signup [nickname] [password]" spellcheck="false" autocapitalize="off" autocomplete="off"></label><button class="btn primary">Send</button></form><details><summary>Radio rules & privacy</summary><p>Public messages last up to seven days. Register a unique nickname with /signup. Use /login to return. Your nickname is public. Keep personal information off the air. No harassment, spam or real-world tracking. Share music links you trust. Use ! to flag a message for the four moderators.</p><p>We keep a password hash, an account tag and a 30-day session cookie. We use a keyed network identifier for moderation. /reset removes your account and posts. A moderator can erase a post or pause posting for 24 hours. /mute hides a callsign tag on this device.</p></details></div>'
    )
    const log = $('log'),
      status = $('radioStatus'),
      msg = $('line')
    const muted = new Set(storage('muted', '').split(',').filter(Boolean))

    let signature = '',
      request = 0,
      applied = 0
    function update(rows) {
      const ids = rows.map((r) => r.id).join(',')
      if (ids === signature && log.childElementCount) return
      const follow = !log.childElementCount || log.scrollHeight - log.scrollTop - log.clientHeight < 48
      const old = log.scrollTop
      signature = ids
      log.replaceChildren()
      for (const row of rows) {
        if (muted.has(row.tag)) continue
        const p = document.createElement('p'),
          who = document.createElement('b'),
          flag = document.createElement('button')
        who.textContent =
          '[' +
          new Date(row.stamp * 1000).toLocaleTimeString([], {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
          }) +
          '] ' +
          row.alias +
          '#' +
          row.tag +
          ' > '
        flag.className = 'flag'
        flag.textContent = '!'
        flag.setAttribute('aria-label', 'Report message from ' + row.alias)
        flag.onclick = async () => {
          if (!confirm('Flag this transmission for moderator review?')) return
          try {
            await send('chat', { cmd: 'flag', id: row.id, room })
            status.textContent = 'Report received.'
          } catch (e) {
            status.textContent = e.message
          }
        }
        p.append(flag, who)
        appendMusic(row.message, p)
        log.append(p)
      }
      if (!log.childElementCount) log.textContent = '[DISPATCH] Channel clear. You have the floor.'
      log.scrollTop = follow ? log.scrollHeight : old
    }
    async function refresh(payload = {}) {
      const channel = room,
        n = ++request
      try {
        const { messages, nickname: who } = await send('chat', { room, ...payload })
        if (active === run && room === channel && applied < n) {
          applied = n
          if (who !== nickname) {
            identify(who)
            status.textContent = who ? 'Type /help or /? for commands.' : help()
          }
          update(messages)
          if (status.dataset.offline === 'yes') {
            status.textContent = 'Connected.'
            delete status.dataset.offline
          }
        }
        return true
      } catch (err) {
        status.textContent = err.message
        if (!payload.cmd) status.dataset.offline = 'yes'
        return false
      }
    }
    function tune(name) {
      room = name
      log.replaceChildren()
      signature = ''
      $('prompt').textContent = prompts[channels.indexOf(name)]
      for (const el of $('rooms').children)
        el.setAttribute('aria-pressed', String(el.textContent === '#' + room))
      status.textContent = nickname
        ? 'Type /help or /? for commands.'
        : 'Returning? /login [nickname] [password] · /help'
      refresh()
    }
    for (const name of channels) {
      const b = document.createElement('button')
      b.textContent = '#' + name
      b.onclick = () => tune(name)
      $('rooms').append(b)
    }
    $('decrypt').onclick = puzzle
    let nickname = null,
      credentials = null,
      busy = false
    const form = $('say'),
      sender = $('sender'),
      submit = form.querySelector('button')
    function identify(name) {
      nickname = name || null
      if (credentials) return
      sender.textContent = nickname ? nickname + ' >' : 'Guest >'
      msg.placeholder = nickname ? 'Message or /help' : '/signup [nickname] [password]'
      msg.type = 'text'
      msg.autocomplete = 'off'
    }
    const help = () =>
      '/next · /shows or /gigs · /music · ' +
      (nickname
        ? '/reset deletes your account and posts · /logout signs out · /join music · /case · /badge · /mute tag · /unmute'
        : '/signup [nickname] [password] or /login [nickname] [password] · A–Z, 0–9, - or _ · 2–20 characters · password 8–72 bytes')
    async function dispatch(cmd) {
      status.textContent = 'Checking the public desk…'
      const link = (row, url, title) => {
        const a = document.createElement('a')
        a.href = url
        a.textContent = title
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        row.append(' · ', a)
      }
      try {
        if (location.protocol === 'file:') throw Error()
        const response = await fetch('api.php?action=shows')
        if (!response.ok) throw Error()
        const { shows, musicUrl } = await response.json()
        if (cmd === '/music') {
          status.textContent = musicUrl
            ? '[DISPATCH] Recovered recordings'
            : '[DISPATCH] Our music link has not been released yet.'
          if (musicUrl?.startsWith('https://'))
            link(status, musicUrl, 'Listen to Tales of the Dark Sinners ↗')
          return
        }
        const next = ['/next', '/nextgig', '/nextshow', '/gig', '/show'].includes(cmd)
        const list = next ? shows.filter((s) => s.stamp * 1000 >= Date.now()).slice(0, 1) : shows
        status.textContent = list.length
          ? next
            ? '[DISPATCH] Next show'
            : '[DISPATCH] Confirmed shows'
          : '[DISPATCH] No upcoming shows confirmed.'
        for (const s of list) {
          const row = document.createElement('div')
          row.textContent =
            s.when.replace('T', ' ') + ' · ' + s.city + ' / ' + s.venue + (next ? ' · ' + s.zone : '')
          if (s.url.startsWith('https://')) link(row, s.url, 'Tickets')
          link(row, 'calendar.php?id=' + encodeURIComponent(s.uid), 'ICS')
          status.append(row)
        }
        if (list.length > 1) link(status, 'calendar.php', 'Full calendar')
      } catch {
        status.textContent = '[DISPATCH] Public desk offline. Try again later.'
      }
    }
    function cancel() {
      const prev = credentials
      credentials = null
      msg.value = ''
      identify(nickname)
      submit.textContent = 'Send'
      return prev
    }
    function parse() {
      if (credentials) return
      const match = msg.value.match(/^\s*\/(signup|login)\s+(\S+)\s+(.*)$/i)
      if (!match) return
      const [_, cmd, name, password] = match
      credentials = { cmd: cmd.toLowerCase(), nickname: name }
      msg.type = 'password'
      msg.autocomplete = credentials.cmd === 'signup' ? 'new-password' : 'current-password'
      msg.value = password
      msg.placeholder = 'Password'
      sender.textContent = '/' + credentials.cmd + ' ' + name + ' >'
      status.textContent = 'Password masked · 8–72 bytes · Esc to cancel'
      submit.textContent = credentials.cmd === 'signup' ? 'Sign up' : 'Log in'
    }
    msg.addEventListener('input', parse)
    msg.addEventListener('keydown', (e) => {
      if (!credentials) return
      if (e.key === 'Escape' || (!msg.value && e.key === 'Backspace')) {
        e.preventDefault()
        e.stopPropagation()
        const previous = cancel()
        if (e.key === 'Backspace') msg.value = '/' + previous.cmd + ' ' + previous.nickname
        status.textContent = help()
      }
    })
    identify(null)
    async function command(payload, success) {
      busy = true
      msg.disabled = true
      submit.disabled = true
      try {
        const ok = await refresh(payload)
        if (ok) {
          msg.value = ''
          status.textContent = success || 'Connected as ' + nickname + '. Type /help or /?.'
        }
      } finally {
        busy = false
        msg.disabled = false
        submit.disabled = false
        msg.focus()
      }
    }
    form.noValidate = true
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (busy) return
      parse()
      if (credentials) {
        const password = msg.value
        const auth = cancel()
        if (nickname) {
          status.textContent = 'Already connected. Use /logout first.'
          return
        }
        return command({ ...auth, password })
      }
      const line = msg.value.trim()
      if (!line) return
      if (line.startsWith('/')) {
        const [cmd, arg] = line.toLowerCase().split(/\s+/)
        msg.value = ''
        if (['/next', '/nextshow', '/nextgig', '/gig', '/show', '/shows', '/gigs', '/music'].includes(cmd))
          return dispatch(cmd)
        if (cmd === '/case') return puzzle()
        if (cmd === '/badge')
          return tuned.size === 4
            ? (reset(), unlock())
            : (status.textContent = 'Collect all four signals first.')
        if (cmd === '/join' && channels.includes(arg?.replace('#', ''))) return tune(arg.replace('#', ''))
        if (cmd === '/reset' && nickname) {
          if (
            !confirm(
              'Delete ' +
                nickname +
                ', its chat history and all active sessions? You can register that nickname again immediately.'
            )
          )
            return
          return command(
            { cmd: 'reset', confirm: nickname },
            'Account deleted. Use /signup to register again.'
          )
        }
        if (cmd === '/logout' && nickname)
          return command({ cmd: 'logout' }, 'Signed out. Use /login [nickname] [password].')
        if (cmd === '/mute' && /^[a-f0-9]{8}$/i.test(arg)) {
          muted.add(arg.toLowerCase())
          signature = ''
          try {
            localStorage.setItem('hellnet.muted', [...muted].join(','))
          } catch {}
          return refresh()
        }
        if (cmd === '/unmute') {
          muted.clear()
          signature = ''
          try {
            localStorage.removeItem('hellnet.muted')
          } catch {}
          return refresh()
        }
        status.textContent = help()
        return
      }
      if (!nickname) {
        msg.value = ''
        status.textContent = help()
        return
      }
      return command({ cmd: 'say', message: line }, 'Transmitted.')
    }
    tune(room)
    timer = setInterval(() => {
      if (!busy && !document.hidden && active === run) refresh()
    }, 5500)
  }
  return puzzle
}
