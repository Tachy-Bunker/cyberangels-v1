import { website, editWebsite } from './website.js'
import { clipCopy } from '../site/config.js'
import seal from '../../brand/cyberangels.svg'
import { stock, page, resources, draw, render, download, release } from './art.js'
import { create, validate, local, goodSize, id, phrases, teamFields } from './model.js'

const $ = (key) => document.getElementById(key)
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
const button = (key, text, cl = '') =>
  '<button type="button" class="btn ' + cl + '" id="' + key + '">' + text + '</button>'
const input = (key, label, value = '', type = 'text', extra = '') =>
  '<label>' +
  label +
  '<input id="' +
  key +
  '" type="' +
  type +
  '" value="' +
  esc(value) +
  '" ' +
  extra +
  '></label>'
const area = (key, label, value, rows = 3) =>
  '<label>' + label + '<textarea id="' + key + '" rows="' + rows + '">' + esc(value) + '</textarea></label>'
const select = (key, label, value, list) =>
  '<label>' +
  label +
  '<select id="' +
  key +
  '">' +
  list.map((t) => '<option ' + (value === t ? 'selected' : '') + '>' + esc(t) + '</option>').join('') +
  '</select></label>'
const grid = (...s) => '<div class="grid">' + s.join('') + '</div>'
const block = (...s) => '<div class="block">' + s.join('') + '</div>'
const tabs = (...s) => '<div class="tabs">' + s.join('') + '</div>'
const explain = (s) => '<p class="explain">' + s + '</p>'
const empty = (s) => '<p class="empty">' + s + '</p>'
const small = (s) => '<div class="label">' + esc(s) + '</div>'
const val = (key) => $(key).value.trim()
const fileData = (f) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(f)
  })
let data = create(),
  current = 0,
  section = 'Design',
  key = '',
  team = null,
  version = null,
  dirty = false,
  saveTimer,
  toastTimer,
  paintId = 0,
  frameId,
  clip,
  song,
  recording = false
const offline = location.protocol === 'file:'
function toast(text) {
  clearTimeout(toastTimer)
  $('toast').hidden = false
  $('toast').textContent = text
  toastTimer = setTimeout(() => ($('toast').hidden = true), 5000)
}
function safe(fn) {
  return async (e) => {
    try {
      await fn(e)
    } catch (err) {
      console.error(err)
      if ($('dialog').open) $('dialog').close()
      toast(err.message)
    }
  }
}
function click(k, fn) {
  $(k).onclick = safe(fn)
}
function changed(shared = false) {
  if (shared) dirty = true
  clearTimeout(saveTimer)
  $('saved').textContent = 'Saving…'
  saveTimer = setTimeout(async () => {
    try {
      await local('readwrite', data)
      $('saved').textContent = dirty && team ? 'Local · push pending' : 'Saved locally'
    } catch {
      $('saved').textContent = 'Export to save'
      toast('Device storage unavailable. Export the project to keep your work.')
    }
  }, 300)
}
function modal(title, content) {
  $('dialogTitle').textContent = title
  $('dialogContent').innerHTML = content
  if (!$('dialog').open) $('dialog').showModal()
}
const close = () => $('dialog').close()
function desk(title, desc, content) {
  $('view').innerHTML =
    '<div class="desk"><div class="subhead"><div><h1>' +
    title +
    '</h1><p>' +
    desc +
    '</p></div>' +
    small(team ? team.operator + ' / ' + team.mode : 'Local workspace') +
    '</div>' +
    content +
    '</div>'
}
function stop() {
  cancelAnimationFrame(frameId)
  paintId++
  if (song) {
    song.pause()
    song = null
  }
  if (clip) {
    clip.pause?.()
    if (clip.pause) clip.currentTime = 0
    clip = null
  }
}
function move(name) {
  if (recording) return
  stop()
  section = name
  for (const el of $('nav').children) el.classList.toggle('active', el.dataset.name === name)
  screens[name]()
}
const icons = {
  Design: 'M3 3h18v18H3z M3 16l5-6 5 5 3-3 5 5 M15 7h1v1h-1z',
  Lore: 'M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
  Newsletters: 'M2 5h20v14H2z M2 6l10 8L22 6',
  Timeline: 'M12 3a9 9 0 1 1-0.01 0M12 6v6l4 2',
  Bookings: 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M12 11v4',
  Website: 'M2 3h20v18H2z M2 8h20 M6 13h8 M6 17h12',
  Radio: 'M2 5h20v13H9l-5 4v-4H2z M6 10h12 M6 14h6',
  Shows: 'M3 5h18v16H3z M3 10h18 M8 2v6 M16 2v6 M8 15h2 M14 15h2',
}
const screens = {
  Design: design,
  Lore: lore,
  Newsletters: mail,
  Timeline: timeline,
  Bookings: () => records('bookings'),
  Shows: () => records('shows'),
  Website: () => {
    desk(
      'Website',
      'Edit the public porch, notices, Minitel copy and media. Export site.json and the attached files when ready.',
      website()
    )
    editWebsite(data, changed)
  },
  Radio: radio,
}
function init() {
  $('seal').src = seal
  $('project').value = data.title
  $('project').oninput = (e) => {
    data.title = e.target.value
    changed()
  }
  $('nav').innerHTML = Object.entries(icons)
    .map(
      ([name, d]) =>
        '<button data-name="' +
        name +
        '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="' +
        d +
        '"/></svg>' +
        name +
        '</button>'
    )
    .join('')
  for (const el of $('nav').children) el.onclick = () => move(el.dataset.name)
  click('dismiss', close)
  click('save', () =>
    download(
      new Blob([JSON.stringify(data)], { type: 'application/json' }),
      (data.title.replace(/[^\p{L}\p{N} _-]/gu, '') || 'Project') + '.hellnet'
    )
  )
  click('open', () => $('projectFile').click())
  $('projectFile').onchange = safe(async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    const next = validate(JSON.parse(await f.text()))
    if (!confirm('Replace this local workspace? Export the current project first if you need to keep it.'))
      return
    stop()
    release()
    data = next
    current = 0
    version = team?.rev === 0 ? 0 : null
    dirty = true
    draft = null
    $('project').value = data.title
    changed()
    move('Design')
  })
  click('connect', connect)
  move('Design')
}
async function paint(play = false) {
  stop()
  const token = paintId,
    canvas = $('canvas'),
    p = data.pages[current]
  const scale = Math.min(1, 1500 / Math.max(data.width, data.height))
  const w = Math.round(data.width * scale),
    h = Math.round(data.height * scale)
  const res = await resources(p, data.assets)
  if (token !== paintId) return
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  draw(canvas, p, res)
  $('play').textContent = play ? 'Stop' : 'Preview'
  if (!play) return
  clip = res.bg
  if (clip.play) await clip.play()
  if (data.soundtrack) {
    song = new Audio(data.soundtrack.src)
    song.loop = true
    await song.play()
  }
  const start = performance.now()
  function frame(t) {
    if (token !== paintId) return
    const progress = (t - start) / (1000 * p.seconds)
    if (progress >= 1) {
      paint()
      return
    }
    draw(canvas, p, res, progress)
    frameId = requestAnimationFrame(frame)
  }
  frameId = requestAnimationFrame(frame)
}
const presets = {
  'Portrait · 4:5': [1080, 1350],
  'Story · 9:16': [1080, 1920],
  'Square · 1:1': [1080, 1080],
  'Wide · 16:9': [1920, 1080],
  'A3 · 300 dpi': [3508, 4961],
}
function design() {
  const p = data.pages[current],
    group = (title, ...items) =>
      '<section class="group"><h3>' + title + '</h3>' + block(...items) + '</section>'
  const fmt =
    Object.keys(presets).find((k) => presets[k].join() === data.width + ',' + data.height) || 'Custom'
  $('view').innerHTML =
    '<div class="board"><div class="art"><div class="bar spread"><h2>Artwork</h2>' +
    tabs(button('play', 'Preview'), button('export', 'Export artwork ↗', 'primary')) +
    '</div><div class="stage"><canvas aria-label="Live poster preview. Drag to reposition background." id="canvas"></canvas></div><div class="pages spread"><div class="tabs">' +
    data.pages
      .map((_, i) => button('page' + i, String(i + 1).padStart(2, '0'), i === current ? 'active' : ''))
      .join('') +
    button('add', '+ Page') +
    '</div>' +
    tabs(button('duplicate', 'Duplicate'), button('remove', 'Remove')) +
    '</div></div><aside class="inspector">' +
    group(
      '01 / Canvas',
      select('format', 'Format', fmt, [...Object.keys(presets), 'Custom']),
      grid(
        input('width', 'Width · px', data.width, 'number'),
        input('height', 'Height · px', data.height, 'number')
      )
    ) +
    group(
      '02 / Typography',
      grid(
        select('style', 'Type', p.style, ['Warrant', 'Signal', 'Bulletin']),
        select('mark', 'Seal', p.mark, ['CyberAngels', 'Sinners', 'None'])
      ),
      area('headline', 'Headline · up to four lines', p.headline, 2),
      input('scale', 'Type size', p.scale, 'range', 'min="50" max="140"'),
      input('sub', 'Dispatch', p.sub),
      input('info', 'Date, venue or link', p.info),
      button('line', 'Browse lore ↗')
    ) +
    group(
      '03 / Background',
      '<div class="swatch">' +
        Object.entries(stock)
          .map(
            ([k, url]) =>
              '<button title="' +
              k +
              '" id="bg' +
              k +
              '" class="' +
              (p.bg === k ? 'active' : '') +
              '"><img alt="' +
              k +
              '" src="' +
              url +
              '"></button>'
          )
          .join('') +
        '</div>',
      input(
        'importMedia',
        'Import photo or clip',
        '',
        'file',
        'accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"'
      ),
      input('zoom', 'Zoom', p.zoom, 'range', 'min="100" max="300"'),
      grid(input('x', 'Horizontal', p.x, 'range'), input('y', 'Vertical', p.y, 'range')),
      input('shade', 'Darken', p.shade, 'range', 'max="90"')
    ) +
    group(
      '04 / Motion',
      grid(
        select('motion', 'Background animation', p.motion, ['Push in', 'Scan', 'Still']),
        input('seconds', 'Seconds', p.seconds, 'number', 'min="1" max="60"')
      ),
      input(
        'music',
        'Soundtrack for all pages',
        '',
        'file',
        'accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/flac"'
      ),
      data.soundtrack ? button('clearMusic', 'Remove · ' + esc(data.soundtrack.name)) : '',
      explain('Soundtracks loop from the beginning. Source clips play muted and repeat to fill the page.')
    ) +
    '</aside></div>'
  const refresh = () => {
    changed()
    safe(() => paint())()
  }
  for (const field of Object.keys(p)) {
    if (!$(field)) continue
    $(field).oninput = () => {
      let v = $(field).value
      if (typeof p[field] === 'number') v = Number(v)
      if (field === 'seconds' && (v < 1 || v > 60)) return
      if (field === 'headline' && v.split('\n').length > 4)
        $(field).value = v = v.split('\n').slice(0, 4).join('\n')
      p[field] = v
      refresh()
    }
  }
  $('format').onchange = () => {
    if (val('format') === 'Custom') return $('width').focus()
    ;[data.width, data.height] = presets[val('format')]
    changed()
    design()
  }
  for (const k of ['width', 'height'])
    $(k).onchange = () => {
      const w = Number(val('width')),
        h = Number(val('height'))
      if (!goodSize(w, h)) {
        toast('Use 64–16,384 px per side and up to 48 megapixels.')
        $(k).value = data[k]
        return
      }
      data.width = w
      data.height = h
      $('format').value = 'Custom'
      refresh()
    }
  function background(bg) {
    p.bg = bg
    p.x = bg === 'road' ? 78 : 50
    p.y = 50
    p.zoom = 100
    for (const k of Object.keys(data.assets)) if (!data.pages.some((s) => s.bg === k)) delete data.assets[k]
    const scroll = document.querySelector('.inspector').scrollTop
    changed()
    design()
    document.querySelector('.inspector').scrollTop = scroll
  }
  for (const k of Object.keys(stock)) click('bg' + k, () => background(k))
  $('importMedia').onchange = safe(async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!/^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime))$/i.test(file.type))
      throw Error('Unsupported media type.')
    const k = id(),
      src = await fileData(file)
    await resources({ ...p, bg: k }, { [k]: src })
    data.assets[k] = src
    background(k)
  })
  $('music').onchange = safe(async (e) => {
    const f = e.target.files[0]
    if (!f) return
    const soundtrack = { name: f.name, src: await fileData(f) }
    validate({ ...data, soundtrack })
    const test = new Audio(soundtrack.src)
    await new Promise((ok, fail) => {
      test.onloadedmetadata = ok
      test.onerror = () => fail(Error('Audio could not be decoded. Try MP3 or WAV.'))
    })
    data.soundtrack = soundtrack
    changed()
    design()
    toast('Soundtrack added.')
  })
  if (data.soundtrack)
    click('clearMusic', () => {
      delete data.soundtrack
      changed()
      design()
    })
  let drag
  $('canvas').onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY, p.x, p.y]
  }
  $('canvas').onlostpointercapture = () => (drag = null)
  $('canvas').onpointermove = (e) => {
    if (!drag) return
    const clamp = (n) => Math.min(100, Math.max(0, Math.round(n)))
    $('x').value = p.x = clamp(drag[2] - ((e.clientX - drag[0]) * 100) / e.target.clientWidth)
    $('y').value = p.y = clamp(drag[3] - ((e.clientY - drag[1]) * 100) / e.target.clientHeight)
    refresh()
  }
  click('line', () => move('Lore'))
  data.pages.forEach((_, i) =>
    click('page' + i, () => {
      current = i
      design()
    })
  )
  for (const k of ['add', 'duplicate'])
    click(k, () => {
      data.pages.splice(++current, 0, k === 'add' ? page() : { ...p })
      changed()
      design()
    })
  $('remove').disabled = data.pages.length === 1
  click('remove', () => {
    if (!confirm('Remove this page?')) return
    data.pages.splice(current, 1)
    current = Math.max(0, current - 1)
    if (!data.pages.some((s) => s.bg === p.bg)) delete data.assets[p.bg]
    changed()
    design()
  })
  click('play', () => paint(!clip))
  click('export', () => {
    stop()
    $('play').textContent = 'Preview'
    modal(
      'Export artwork',
      block(
        explain(
          data.width +
            ' × ' +
            data.height +
            ' px · ' +
            data.pages.length +
            ' page(s). Keep the window in front during recording.'
        ),
        grid(
          button('png', 'Page PNG'),
          button('zip', 'Carousel ZIP'),
          button('video', 'Page WebM'),
          button('movie', 'All pages WebM')
        ),
        '<p id="progress" role="status"></p>'
      )
    )
    for (const k of ['png', 'zip', 'video', 'movie'])
      click(k, async () => {
        recording = true
        $('dismiss').disabled = true
        $('dialog').oncancel = (e) => e.preventDefault()
        document.querySelectorAll('#dialogContent button').forEach((el) => (el.disabled = true))
        try {
          await render(data, current, k, (t) => ($('progress').textContent = t))
          close()
          toast('Export ready.')
          await paint()
        } finally {
          recording = false
          $('dismiss').disabled = false
          $('dialog').oncancel = null
        }
      })
  })
  safe(() => paint())()
}
function lore() {
  desk(
    'Lore library',
    'Search the case files or add one or more Markdown documents. Apply a line to the current artwork or newsletter.',
    block(
      input('query', 'Search text or section'),
      input('importLore', 'Add Markdown files', '', 'file', 'accept=".md,.markdown,.txt" multiple'),
      '<div id="docs" class="tabs"></div><div id="results"></div>'
    )
  )
  function results() {
    const term = val('query').toLowerCase()
    const rows = phrases(data.lore).filter((r) => (r.source + ' ' + r.text).toLowerCase().includes(term))
    $('docs').innerHTML = data.lore.map((doc, i) => button('doc' + i, esc(doc.name) + ' ✎')).join('')
    data.lore.forEach((doc, i) =>
      click('doc' + i, () => {
        modal(
          doc.name,
          block(
            area('md', 'Markdown', doc.text, 14),
            tabs(
              button('update', 'Save changes', 'primary'),
              button('getmd', 'Download'),
              button('delmd', 'Remove', 'danger')
            )
          )
        )
        click('getmd', () => download(new Blob([$('md').value], { type: 'text/markdown' }), doc.name))
        click('update', () => {
          doc.text = $('md').value
          changed(true)
          close()
          results()
        })
        click('delmd', () => {
          if (confirm('Remove this document from the project?')) {
            data.lore.splice(i, 1)
            changed(true)
            close()
            results()
          }
        })
      })
    )
    $('results').innerHTML =
      rows
        .map(
          (r, i) =>
            '<div class="item">' +
            small(r.source) +
            '<p>' +
            esc(r.text) +
            '</p>' +
            tabs(
              button('use' + i, 'To artwork'),
              button('letter' + i, 'To newsletter'),
              button('copy' + i, 'Copy')
            ) +
            '</div>'
        )
        .join('') || empty('No matching lines.')
    rows.forEach((r, i) => {
      click('use' + i, () => {
        data.pages[current].sub = r.text
        changed()
        move('Design')
      })
      click('letter' + i, () => {
        if (!draft) draft = newDraft()
        draft.body += (draft.body ? '\n\n' : '') + r.text
        keepDraft()
        move('Newsletters')
      })
      click('copy' + i, async () => {
        await navigator.clipboard.writeText(r.text)
        toast('Copied.')
      })
    })
  }
  $('query').oninput = results
  $('importLore').onchange = safe(async (e) => {
    for (const file of e.target.files) {
      const text = await file.text()
      data.lore.push({ name: file.name, text })
    }
    changed(true)
    results()
    e.target.value = ''
  })
  results()
}
let draft = null
const newDraft = () => ({ uid: id(), kind: 'broadcast', subject: '', body: '', theme: 'Ember', link: '' })
function keepDraft() {
  const i = data.drafts.findIndex((d) => d.uid === draft.uid)
  if (i < 0) data.drafts.unshift(draft)
  else data.drafts[i] = draft
  changed(true)
}
function preview(d) {
  const [bg, ink, accent] = {
    Paper: ['#efe4cf', '#201710', '#ac2f17'],
    Midnight: ['#0c1026', '#f3f1ff', '#a89aff'],
  }[d.theme] || ['#110e0c', '#f1e7cf', '#ff6444']
  return (
    '<div style="background:' +
    bg +
    ';color:' +
    ink +
    ';font:18px/1.5 VT323,monospace;padding:32px;max-width:580px;margin:auto"><b style="color:' +
    accent +
    '">CYBERANGELS / HELLNET</b><h1 style="font:900 32px VT323,monospace;text-transform:none">' +
    esc(d.subject || 'Untitled dispatch') +
    '</h1><p style="margin:18px 0">' +
    esc(d.body || 'Write your message.').replaceAll('\n', '<br>') +
    '</p>' +
    (/^https:\/\//.test(d.link)
      ? '<p><a style="color:' +
        accent +
        '" href="' +
        esc(d.link) +
        '" rel="noopener" target="_blank">View dispatch ↗</a></p>'
      : '') +
    '<hr><p>Tales of the Dark Sinners · darksynth@cyberangels.run</p><span style="color:' +
    accent +
    '">Unsubscribe</span></div>'
  )
}
function mail() {
  if (!draft) draft = data.drafts[0] || newDraft()
  const d = draft
  desk(
    'Newsletters',
    'Drafts save locally. Story chapters replay for each new recruit, in queue order, at least 24 hours apart. Broadcasts go to current subscribers only.',
    '<div class="split"><div class="panel">' +
      block(
        '<div class="spread"><h2>Compose</h2>' + button('new', '+ New') + '</div>',
        '<label>Open draft<select id="choose">' +
          (data.drafts.some((x) => x.uid === d.uid) ? '' : '<option value="">New draft</option>') +
          data.drafts
            .map(
              (x, i) =>
                '<option value="' +
                i +
                '" ' +
                (x.uid === d.uid ? 'selected' : '') +
                '>' +
                esc(x.subject || 'Untitled') +
                '</option>'
            )
            .join('') +
          '</select></label>',
        input('subject', 'Subject', d.subject, 'text', 'maxlength="140"'),
        grid(
          select('theme', 'Design', d.theme, ['Ember', 'Paper', 'Midnight']),
          select('kind', 'Delivery', d.kind, ['story', 'broadcast'])
        ),
        area('body', 'Message', d.body, 7),
        input('link', 'Optional HTTPS link', d.link, 'url'),
        tabs(button('append', 'Lore'), button('html', 'HTML proof'), button('deleteDraft', 'Discard')),
        '<label class="check"><input type="checkbox" id="rss" ' +
          (d.rss !== false ? 'checked' : '') +
          '> Publish this issue in the public RSS feed</label>',
        button('queue', team ? 'Review & queue' : 'Connect to queue', 'primary'),
        explain(
          team
            ? team.readers + ' confirmed · ' + team.used + ' / 100 attempts in 24 h · ' + esc(team.mode)
            : 'Local drafts cannot send email. Open the hosted studio to use the queue.'
        )
      ) +
      '</div><div class="right"><h2>Inbox preview</h2><div class="mailPreview" id="proof"></div></div></div>'
  )
  $('rss').onchange = () => {
    d.rss = $('rss').checked
    keepDraft()
  }
  const update = () => {
    $('proof').innerHTML = preview(d)
  }
  update()
  for (const field of ['subject', 'theme', 'body', 'kind', 'link'])
    $(field).oninput = (e) => {
      d[field] = e.target.value
      keepDraft()
      update()
      if ($('choose').value === '') {
        $('choose').replaceChildren(
          ...data.drafts.map((item, i) => new Option(item.subject || 'Untitled', i))
        )
      }
      $('choose').selectedOptions[0].textContent = d.subject || 'Untitled'
    }
  $('choose').onchange = () => {
    draft = val('choose') === '' ? newDraft() : data.drafts[Number(val('choose'))]
    mail()
  }
  click('new', () => {
    draft = newDraft()
    mail()
  })
  click('append', () => move('Lore'))
  click('deleteDraft', () => {
    if (confirm('Discard this draft? Queued issues stay in the delivery history.')) {
      data.drafts = data.drafts.filter((x) => x.uid !== d.uid)
      draft = null
      changed(true)
      mail()
    }
  })
  click('html', () =>
    download(
      new Blob(['<!doctype html><meta charset="utf-8">' + preview(d)], { type: 'text/html' }),
      'newsletter-proof.html'
    )
  )
  click('queue', async () => {
    if (!team) return connect()
    if (!d.subject.trim() || !d.body.trim() || (d.link && !/^https:\/\//.test(d.link)))
      throw Error('Provide a subject, message and a valid HTTPS link if needed.')
    if (team.mode === 'off') throw Error('Mail is paused in the server configuration.')
    if (team.issues.some((r) => r.uid === d.uid))
      throw Error('Already queued. Start a new draft for a new dispatch.')
    const story = d.kind === 'story'
    const message =
      (team.mode === 'capture' ? 'TEST CAPTURE ONLY. ' : 'LIVE DELIVERY. ') +
      (story
        ? 'Append this chapter for current and future subscribers?'
        : 'Queue this broadcast for all current subscribers?') +
      (d.rss !== false ? ' Also publish to public RSS.' : ' Email only.') +
      '\n\n' +
      d.subject
    if (!confirm(message)) return
    $('queue').disabled = true
    try {
      team = await api('issue', { ...d, rss: d.rss !== false })
      move('Timeline')
      toast('Issue recorded in the queue.')
    } finally {
      if ($('queue')) $('queue').disabled = false
    }
  })
}
const dateValue = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const link = (url) =>
  /^https:\/\//.test(url) ? '<a target="_blank" rel="noopener" href="' + esc(url) + '">Open link ↗</a>' : ''
function timeline() {
  const live = (team?.issues || []).map((r) => ({
    when: new Date(r.created * 1000).toLocaleString(),
    stamp: r.created * 1000,
    kind: r.kind + ' / ' + r.author,
    title: r.subject,
    body: r.body,
    info: r.sent + ' of ' + r.total + ' handed off · ' + r.review + ' need review',
    url: r.link,
  }))
  const posts = data.posts.map((p, i) => ({ ...p, stamp: Date.parse(p.when), index: i }))
  const events = [...live, ...posts].sort((a, b) => b.stamp - a.stamp)
  desk(
    'Timeline',
    'Log social posts by hand. Connect to include the server’s newsletter history and delivery counts. Times are local to this device.',
    '<div class="split"><div class="panel" id="social"></div><div class="right"><div class="spread"><h2>Activity</h2>' +
      button('refresh', 'Refresh') +
      '</div><div id="events"></div></div></div>'
  )
  function edit(i) {
    const p = data.posts[i] || { when: dateValue(), kind: 'Instagram', title: '', body: '', url: '' }
    $('social').innerHTML =
      '<form class="block" id="socialForm"><h2>' +
      (i == null ? 'Log a post' : 'Edit post') +
      '</h2>' +
      input('kind', 'Platform', p.kind, 'text', 'required') +
      input('when', 'Posted at', p.when, 'datetime-local', 'required') +
      input('title', 'Post title', p.title, 'text', 'required') +
      area('body', 'Caption or notes', p.body) +
      input('url', 'Post URL', p.url, 'url', 'pattern="https://.*"') +
      '<button class="btn primary">Save post</button></form>'
    $('socialForm').onsubmit = (e) => {
      e.preventDefault()
      const v = Object.fromEntries(['when', 'kind', 'title', 'body', 'url'].map((k) => [k, val(k)]))
      data.posts[i ?? data.posts.length] = v
      changed(true)
      timeline()
    }
  }
  edit()
  $('events').innerHTML =
    events
      .map(
        (r, i) =>
          '<article class="item">' +
          small(r.kind + ' · ' + String(r.when).replace(/(\d)T/, '$1 ')) +
          '<strong>' +
          esc(r.title) +
          '</strong><p>' +
          esc(r.body) +
          '</p>' +
          link(r.url) +
          (r.index == null
            ? explain(esc(r.info))
            : tabs(button('edit' + i, 'Edit'), button('del' + i, 'Remove'))) +
          '</article>'
      )
      .join('') || empty('No posts or connected issues yet.')
  events.forEach((r, i) => {
    if (r.index == null) return
    click('edit' + i, () => edit(r.index))
    click('del' + i, () => {
      if (confirm('Remove this log entry?')) {
        data.posts.splice(r.index, 1)
        changed(true)
        timeline()
      }
    })
  })
  click('refresh', async () => {
    if (!team) return connect()
    team = await api('load')
    timeline()
  })
}
function records(kind) {
  const show = kind === 'shows',
    list = data[kind]
  desk(
    show ? 'Live shows' : 'Bookings',
    show
      ? 'Only confirmed entries marked public appear on the website after a team push. Times use the venue’s local time zone.'
      : 'Keep promoter conversations and internal notes here. Public listings are managed separately in Shows.',
    '<div class="split"><div class="panel" id="record"></div><div class="right"><h2>' +
      (show ? 'Show calendar' : 'Venue leads') +
      '</h2><div id="entries"></div>' +
      (show
        ? '<form class="panel block" id="musicForm"><h3>Public radio / music</h3>' +
          input(
            'musicUrl',
            'Collective music URL',
            data.musicUrl,
            'url',
            'placeholder="https://…" pattern="https://.*" maxlength="2048"'
          ) +
          explain('Leave blank until release. Save here, then push team records to update /music in chat.') +
          '<button class="btn">Save link</button></form>'
        : '') +
      '</div></div>'
  )
  if (show)
    $('musicForm').onsubmit = (e) => {
      e.preventDefault()
      data.musicUrl = val('musicUrl')
      changed(true)
      toast('Music link saved locally.')
    }
  function edit(i) {
    const d = list[i] || {}
    $('record').innerHTML =
      '<form id="recordForm" class="block"><h2>' +
      (i == null ? 'Add' : 'Edit') +
      (show ? ' show' : ' lead') +
      '</h2>' +
      grid(
        input('city', 'City', d.city, 'text', 'required'),
        input('venue', 'Venue', d.venue, 'text', 'required')
      ) +
      (show
        ? input('when', 'Doors / local date and time', d.when, 'datetime-local', 'required') +
          input('zone', 'IANA time zone', d.zone || 'Europe/Paris', 'text', 'required') +
          input('url', 'Ticket link', d.url, 'url', 'pattern="https://.*"') +
          '<label class="check"><input id="published" type="checkbox" ' +
          (d.published ? 'checked' : '') +
          '> Confirmed and cleared for publication</label>'
        : input('owner', 'Artist responsible', d.owner) +
          input('contact', 'Buyer / contact details', d.contact) +
          select('stage', 'Status', d.stage, [
            'Research',
            'Pitched',
            'Follow up',
            'Hold',
            'Confirmed',
            'Closed',
          ]) +
          input('next', 'Next follow-up', d.next, 'date') +
          area('notes', 'Offer, proposed date and next action', d.notes, 5)) +
      '<button class="btn primary">Save ' +
      (show ? 'show' : 'lead') +
      '</button></form>'
    $('recordForm').onsubmit = safe((e) => {
      e.preventDefault()
      const keys = show ? ['when', 'zone', 'url'] : ['owner', 'contact', 'stage', 'next', 'notes']
      const v = Object.fromEntries(['city', 'venue', ...keys].map((k) => [k, val(k)]))
      if (show) {
        v.uid = d.uid || id()
        v.sequence = (d.sequence ?? -1) + 1
        v.updated = Math.floor(Date.now() / 1000)
        new Intl.DateTimeFormat('en', { timeZone: v.zone })
        v.published = $('published').checked
      }
      list[i ?? list.length] = v
      changed(true)
      records(kind)
    })
  }
  edit()
  $('entries').innerHTML =
    list
      .map(
        (d, i) =>
          '<div class="item">' +
          small(
            show
              ? (d.published ? 'Public on push' : 'Draft') + ' · ' + d.when.replace('T', ' ') + ' ' + d.zone
              : d.stage + ' · ' + (d.next || 'No follow-up set')
          ) +
          '<strong>' +
          esc(d.venue) +
          ' / ' +
          esc(d.city) +
          '</strong>' +
          (show
            ? link(d.url)
            : '<p>' + esc([d.owner, d.contact, d.notes].filter(Boolean).join('\n')) + '</p>') +
          tabs(button('edit' + i, 'Edit'), button('del' + i, 'Remove')) +
          '</div>'
      )
      .join('') || empty(show ? 'No dates entered.' : 'Add your first venue lead.')
  list.forEach((_, i) => {
    click('edit' + i, () => edit(i))
    click('del' + i, () => {
      if (confirm('Remove this record?')) {
        list.splice(i, 1)
        changed(true)
        records(kind)
      }
    })
  })
}
async function api(action, payload = {}) {
  const res = await fetch('../api.php?action=' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hellnet-Key': key },
    body: JSON.stringify(payload),
  })
  const r = await res.json()
  if (!res.ok) throw Error(r.error || 'Workspace unavailable.')
  return r
}
function connect() {
  const description = explain(
    'Share lore, bookings, dates, newsletter drafts and social records with the four operators. Full project exports include private booking records. Images, video and artwork travel inside exported .hellnet projects. Keep them private.'
  )
  if (offline) {
    modal(
      'Team workspace',
      block(
        description,
        explain(
          'This is the offline edition. Export a project to transfer it to another device. For shared records and delivery, use the same studio on your configured server.'
        ),
        '<a class="btn" target="_blank" rel="noopener" href="https://cyberangels.run/hellnet/">Open hosted studio ↗</a>'
      )
    )
    return
  }
  if (!team) {
    modal(
      'Connect to Hellnet',
      block(
        description,
        input('operatorKey', 'Private operator key', '', 'password', 'autocomplete="off"'),
        button('signIn', 'Connect', 'primary')
      )
    )
    click('signIn', async () => {
      key = val('operatorKey')
      try {
        team = await api('load')
      } catch (e) {
        key = ''
        throw e
      }
      version = team.rev === 0 ? 0 : null
      $('connect').textContent = team.operator
      connect()
    })
    return
  }
  modal(
    'Team workspace',
    block(
      small(team.operator + ' / ' + team.mode),
      description,
      explain(
        'Server revision ' +
          team.rev +
          ' · ' +
          team.readers +
          ' confirmed · ' +
          team.used +
          ' of 100 attempts in 24 h. ' +
          (version === null
            ? 'Pull the server copy before pushing. Export your local records first.'
            : 'Your base revision is ' + version + '.')
      ),
      grid(button('pull', 'Pull records'), button('push', 'Push records', 'primary')),
      button('signOut', 'Disconnect')
    )
  )
  $('push').disabled = version === null
  click('pull', async () => {
    if (
      !confirm(
        'Replace local team records with the server copy? Export the local project first to preserve any changes.'
      )
    )
      return
    const next = await api('load')
    if (next.rev) {
      validate({ ...data, ...next.data })
      for (const field of teamFields) data[field] = next.data[field] ?? ''
      draft = null
      dirty = false
      changed()
    }
    team = next
    version = team.rev
    close()
    move(section)
    toast('Loaded revision ' + version + '.')
  })
  click('push', async () => {
    if (!confirm('Replace shared records and update public shows? This does not send any mail.')) return
    team = await api('save', { rev: version, data: Object.fromEntries(teamFields.map((k) => [k, data[k]])) })
    version = team.rev
    dirty = false
    changed()
    close()
    move(section)
    toast('Saved revision ' + version + '.')
  })
  click('signOut', () => {
    key = ''
    team = null
    version = null
    $('connect').textContent = 'Team'
    close()
    move(section)
    location.reload()
  })
}
async function boot() {
  if (window.hellnetCredential) {
    key = window.hellnetCredential
    delete window.hellnetCredential
    try {
      team = await api('load')
      version = team.rev === 0 ? 0 : null
      $('connect').textContent = team.operator
    } catch {
      key = ''
      toast('Server unavailable. Team records are offline.')
    }
  }
  try {
    const saved = await local('readonly')
    if (saved) data = validate(saved)
  } catch {
    toast('Could not restore a saved project. Use Open to import a backup.')
  }
  init()
}
boot()

function radio() {
  desk(
    'Radio desk',
    'Copy recent public transmissions. Operators can remove a transmission or pause posting for 24 hours.',
    team
      ? block(tabs(button('reloadRadio', 'Refresh')), '<div id="modQueue"></div>')
      : empty('Open the hosted studio to moderate the public channels.')
  )
  if (!team) return
  async function load(cmd = 'read', id = 0) {
    const { messages } = await api('moderate', { cmd, id })
    if (section !== 'Radio') return
    $('modQueue').innerHTML =
      messages
        .map(
          (m, i) =>
            '<div class="item">' +
            small('#' + m.room + ' · ' + new Date(m.stamp * 1000).toLocaleString()) +
            '<strong>' +
            esc(m.alias) +
            '</strong><p>' +
            esc(m.message) +
            '</p>' +
            tabs(
              button('copy' + i, 'Copy text'),
              button('delete' + i, 'Remove'),
              button('mute' + i, 'Mute 24 h', 'danger')
            ) +
            '</div>'
        )
        .join('') || empty('No recent transmissions.')
    messages.forEach((m, i) => {
      click('copy' + i, async () => {
        await clipCopy(m.message)
        toast('Text copied.')
      })
      for (const action of ['delete', 'mute']) {
        if ($(action + i))
          click(action + i, () => {
            if (
              confirm(
                action === 'mute' ? 'Remove this post and mute for 24 hours?' : 'Delete this public message?'
              )
            )
              return load(action, m.id)
          })
      }
    })
  }
  click('reloadRadio', () => load())
  safe(() => load())()
}
